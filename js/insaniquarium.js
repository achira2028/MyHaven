/**
 * MyHaven — Insaniquarium! Mini-Game inside Island
 * ------------------------------------------------
 * - Click water to drop sinking food pellets; fish steer to eat & grow (Baby -> Adult -> King 👑)
 * - Fish drop sinking Silver Coins (+15✧), Gold Coins (+35✧), & Diamonds (+90✧) to click & collect!
 * - Buy Guppies (🐠), Diamond Sharks (🦈), Food & Laser Upgrades
 * - Unlock Helper Pets: 🐌 Stinky Snail (auto-collects bottom coins), 🦀 Crab Defender (attacks aliens), 🧜‍♀️ Mermaid (triggers coin showers!)
 * - 👾 Alien Boss Invasions: click the Alien rapidly to laser-zap & defeat for 3x Diamonds + bonus Gacha Token!
 */
(function () {
  const { storage, escapeHtml, toast } = window.MyHaven;

  const SAVE_KEY = "myhaven_insaniquarium_v1";

  function loadSave() {
    const def = {
      fish: [
        { id: "f1", type: "guppy", stage: 1, x: 30, y: 45, vx: 0.25, vy: 0.05, fed: 0, dropTimer: 6, icon: "🐠" },
        { id: "f2", type: "guppy", stage: 2, x: 68, y: 52, vx: -0.22, vy: -0.04, fed: 0, dropTimer: 4, icon: "🐟" }
      ],
      foodLevel: 1, // 1..3
      laserLevel: 1, // 1..5
      hasSnail: false,
      hasCrab: false,
      hasMermaid: false,
      aliensDefeated: 0,
      coinsCollected: 0
    };
    const saved = storage.get(SAVE_KEY, null);
    if (!saved || typeof saved !== "object") return def;
    return {
      ...def,
      ...saved,
      fish: Array.isArray(saved.fish) && saved.fish.length ? saved.fish : def.fish
    };
  }

  let save = loadSave();

  // Live simulation entities
  let pellets = []; // { id, x, y }
  let coins = []; // { id, x, y, kind, val, icon, life }
  let floats = []; // { id, x, y, text, color, life }
  let alien = null; // { x, y, hp, maxHp, vx, vy, atkCd, hitFlash }
  let snailX = 50;
  let snailDir = 1;
  let crabX = 30;
  let crabAtkCd = 0;
  let mermaidTimer = 14;
  let alienCountdown = 55;
  let rafId = null;
  let lastTs = 0;
  let domDirtyTimer = 0;

  function persist() {
    storage.set(SAVE_KEY, save);
  }

  function getDust() {
    return window.MyHavenGacha?.getStardust?.() ?? 0;
  }

  function spendDust(amount, reason) {
    if (amount <= 0) return true;
    return window.MyHavenGacha?.spendStardust?.(amount, reason) ?? false;
  }

  function addDustQuiet(amount, reason) {
    if (amount <= 0) return;
    window.MyHavenGacha?.addStardust?.(amount, reason, amount >= 80 ? "SSR" : "SR");
  }

  function playSfx(kind) {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!window.__myhavenIslandAudio) window.__myhavenIslandAudio = new Ctx();
      const ctx = window.__myhavenIslandAudio;
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      const now = ctx.currentTime;
      const tone = (f, d, delay = 0, type = "sine", v = 0.08) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = type;
        o.frequency.setValueAtTime(f, now + delay);
        g.gain.setValueAtTime(0.001, now + delay);
        g.gain.linearRampToValueAtTime(v, now + delay + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, now + delay + d);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(now + delay);
        o.stop(now + delay + d + 0.02);
      };
      if (kind === "drop") tone(420, 0.07, 0, "sine", 0.05);
      else if (kind === "eat") { tone(560, 0.06, 0, "triangle", 0.06); tone(760, 0.08, 0.05, "triangle", 0.06); }
      else if (kind === "coin") { tone(987, 0.08, 0, "sine", 0.08); tone(1318, 0.16, 0.06, "sine", 0.08); }
      else if (kind === "laser") { tone(880, 0.09, 0, "sawtooth", 0.07); tone(320, 0.1, 0.04, "sawtooth", 0.06); }
      else if (kind === "alarm") { tone(440, 0.14, 0, "square", 0.06); tone(330, 0.14, 0.16, "square", 0.06); }
      else if (kind === "win") { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, i * 0.06, "triangle", 0.1)); }
    } catch {
      // ignore
    }
  }

  function addFloat(x, y, text, color = "#fde047") {
    floats.push({ id: `fl_${Date.now()}_${Math.random()}`, x, y, text, color, life: 1.0 });
  }

  function spawnCoin(x, y, kind = "silver") {
    const meta =
      kind === "diamond"
        ? { val: 90, icon: "💎" }
        : kind === "gold"
        ? { val: 35, icon: "🪙" }
        : { val: 15, icon: "⚪" };
    coins.push({
      id: `c_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      x: Math.max(6, Math.min(94, x)),
      y: Math.max(10, Math.min(82, y)),
      kind,
      val: meta.val,
      icon: meta.icon,
      life: 14
    });
  }

  function collectCoin(coinId) {
    const idx = coins.findIndex((c) => c.id === coinId);
    if (idx < 0) return;
    const c = coins[idx];
    coins.splice(idx, 1);
    save.coinsCollected += 1;
    playSfx("coin");
    addFloat(c.x, c.y, `+${c.val} ✧`, c.kind === "diamond" ? "#38bdf8" : "#fde047");
    addDustQuiet(c.val, "");
    persist();
    syncTankEntitiesDom();
  }

  function dropFoodAt(xPct, yPct) {
    if (pellets.length >= 12) return;
    const cost = save.foodLevel >= 3 ? 0 : 2;
    if (cost > 0 && !spendDust(cost, "")) return;
    playSfx("drop");
    pellets.push({
      id: `p_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      x: Math.max(6, Math.min(94, xPct)),
      y: Math.max(8, Math.min(84, yPct)),
      power: save.foodLevel
    });
    syncTankEntitiesDom();
  }

  function spawnAlien(manual = false) {
    if (alien) {
      if (manual) toast("👾 เอเลี่ยนอยู่ในตู้แล้ว! คลิกที่ตัวเอเลี่ยนเพื่อยิงเลเซอร์เลย!", "warn");
      return;
    }
    const maxHp = 80 + save.aliensDefeated * 20;
    alien = {
      x: Math.random() < 0.5 ? 16 : 84,
      y: 26,
      hp: maxHp,
      maxHp,
      vx: 0.28,
      vy: 0.14,
      hitFlash: 0
    };
    playSfx("alarm");
    toast("🚨 เอเลี่ยนบุกตู้ปลา!! รีบคลิกยิงเลเซอร์ที่ตัวเอเลี่ยนรัวๆ!", "warn");
    renderHeaderStats();
    syncTankEntitiesDom();
  }

  function zapAlien(damageOverride = null) {
    if (!alien) return;
    const dmg = damageOverride ?? 14 + (save.laserLevel - 1) * 9;
    alien.hp -= dmg;
    alien.hitFlash = 0.2;
    // Knockback slightly
    alien.x = Math.max(10, Math.min(90, alien.x + (Math.random() - 0.5) * 14));
    alien.y = Math.max(14, Math.min(76, alien.y + (Math.random() - 0.5) * 10));
    playSfx("laser");
    addFloat(alien.x, alien.y - 6, `⚡-${dmg}`, "#f43f5e");

    if (alien.hp <= 0) {
      const ax = alien.x;
      const ay = alien.y;
      alien = null;
      save.aliensDefeated += 1;
      alienCountdown = 65;
      persist();
      playSfx("win");
      spawnCoin(ax - 8, ay, "diamond");
      spawnCoin(ax, ay - 4, "diamond");
      spawnCoin(ax + 8, ay, "diamond");
      if (Math.random() < 0.45 && window.MyHavenGacha?.earnArcadeReward) {
        window.MyHavenGacha.earnArcadeReward(1, 0, "👾 ปราบเอเลี่ยน Insaniquarium!");
      }
      toast("💥 ปราบเอเลี่ยนสำเร็จ! ดรอปเพชร 3 เม็ด 💎💎💎 รีบกดเก็บเลย!", "success");
      renderHeaderStats();
    }
    syncTankEntitiesDom();
  }

  /* ==================== SHOP ACTIONS ==================== */
  function buyFish(type) {
    if (save.fish.length >= 16) {
      toast("ตู้ปลาเต็มแล้ว (สูงสุด 16 ตัว)", "warn");
      return;
    }
    const cost = type === "shark" ? 120 : 25;
    if (!spendDust(cost, type === "shark" ? "🦈 ซื้อปลาฉลามดรอปเพชร" : "🐠 ซื้อปลาหางนกยูง")) return;
    save.fish.push({
      id: `f_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      type,
      stage: type === "shark" ? 3 : 1,
      x: 25 + Math.random() * 50,
      y: 24 + Math.random() * 44,
      vx: (Math.random() < 0.5 ? -1 : 1) * (type === "shark" ? 0.34 : 0.24),
      vy: (Math.random() - 0.5) * 0.08,
      fed: 0,
      dropTimer: type === "shark" ? 8 : 7,
      icon: type === "shark" ? "🦈" : "🐠"
    });
    persist();
    playSfx("eat");
    toast(type === "shark" ? "🦈 ปล่อยปลาฉลามลงตู้แล้ว! (ดรอป 💎 เพชร)" : "🐠 ปล่อยปลาน้อยลงตู้แล้ว! คลิกในน้ำเพื่อให้อาหารได้เลย", "success");
    renderInsaniquarium();
  }

  function upgradeFood() {
    if (save.foodLevel >= 3) return;
    const cost = save.foodLevel === 1 ? 80 : 180;
    if (!spendDust(cost, "🍖 อัปเกรดอาหารปลา")) return;
    save.foodLevel += 1;
    persist();
    playSfx("win");
    toast(save.foodLevel === 3 ? "🍖 อัปเกรดอาหาร Lv.3 สูงสุด! หย่อนอาหารฟรีไม่อั้น!" : "🍖 อัปเกรดอาหาร Lv.2 แล้ว! ปลาโตไวขึ้น ×2!", "success");
    renderInsaniquarium();
  }

  function upgradeLaser() {
    if (save.laserLevel >= 5) return;
    const cost = 70 * save.laserLevel;
    if (!spendDust(cost, "🔫 อัปเกรดปืนเลเซอร์")) return;
    save.laserLevel += 1;
    persist();
    playSfx("win");
    toast(`🔫 อัปเกรดปืนเลเซอร์ Lv.${save.laserLevel} แล้ว! ยิงเอเลี่ยนแรงขึ้น!`, "success");
    renderInsaniquarium();
  }

  function buyHelper(which) {
    const prices = { snail: 120, crab: 180, mermaid: 260 };
    const key = which === "snail" ? "hasSnail" : which === "crab" ? "hasCrab" : "hasMermaid";
    if (save[key]) return;
    if (!spendDust(prices[which], `ซื้อสัตว์ช่วยเล่น ${which}`)) return;
    save[key] = true;
    persist();
    playSfx("win");
    toast(
      which === "snail"
        ? "🐌 หอยทาก Stinky พร้อมเดินเก็บเหรียญให้อัตโนมัติแล้ว!"
        : which === "crab"
        ? "🦀 ปูนักสู้พร้อมช่วยโจมตีเอเลี่ยนแล้ว!"
        : "🧜‍♀️ นางเงือกเมโลดี้พร้อมร้องเพลงเสกเหรียญให้ปลาทั้งตู้!",
      "success"
    );
    renderInsaniquarium();
  }

  /* ==================== 60FPS SIMULATION LOOP ==================== */
  function stepSim(dt) {
    // 1. Update food pellets sinking
    for (let i = pellets.length - 1; i >= 0; i--) {
      pellets[i].y += dt * 11;
      if (pellets[i].y >= 88) pellets.splice(i, 1);
    }

    // 2. Update fish movement, eating & coin dropping
    save.fish.forEach((f) => {
      // Seek nearest food pellet if any
      if (pellets.length > 0 && f.type !== "shark") {
        let nearest = pellets[0];
        let bestD = 9999;
        pellets.forEach((p) => {
          const d = Math.hypot(p.x - f.x, p.y - f.y);
          if (d < bestD) {
            bestD = d;
            nearest = p;
          }
        });
        const dx = nearest.x - f.x;
        const dy = nearest.y - f.y;
        const dist = Math.max(0.1, Math.hypot(dx, dy));
        const spd = 28;
        f.vx = (dx / dist) * spd * dt;
        f.vy = (dy / dist) * spd * dt;
        f.x += f.vx;
        f.y += f.vy;

        if (dist < 5.5) {
          const pidx = pellets.findIndex((p) => p.id === nearest.id);
          if (pidx >= 0) {
            const pwr = pellets[pidx].power || 1;
            pellets.splice(pidx, 1);
            f.fed = (f.fed || 0) + pwr;
            playSfx("eat");
            if (f.stage === 1 && f.fed >= 3) {
              f.stage = 2;
              f.fed = 0;
              f.icon = "🐟";
              addFloat(f.x, f.y - 6, "✨ โตแล้ว!", "#86efac");
              persist();
            } else if (f.stage === 2 && f.fed >= 5) {
              f.stage = 3;
              f.fed = 0;
              f.icon = "🐡";
              addFloat(f.x, f.y - 6, "👑 ปลาราชา!", "#fde047");
              persist();
            } else {
              addFloat(f.x, f.y - 5, "😋", "#ffffff");
            }
          }
        }
      } else {
        // Gentle wandering
        if (Math.random() < 0.012) f.vy = (Math.random() - 0.5) * 0.14;
        f.x += f.vx * (dt * 60);
        f.y += f.vy * (dt * 60);
        if (f.x < 7) { f.x = 7; f.vx = Math.abs(f.vx); }
        if (f.x > 93) { f.x = 93; f.vx = -Math.abs(f.vx); }
        if (f.y < 14) { f.y = 14; f.vy = Math.abs(f.vy); }
        if (f.y > 78) { f.y = 78; f.vy = -Math.abs(f.vy); }
      }

      // Coin drop timer
      f.dropTimer = (f.dropTimer ?? 8) - dt;
      if (f.dropTimer <= 0) {
        if (f.type === "shark") {
          f.dropTimer = 11 + Math.random() * 4;
          spawnCoin(f.x, f.y + 4, "diamond");
        } else if (f.stage >= 3) {
          f.dropTimer = 8 + Math.random() * 3;
          spawnCoin(f.x, f.y + 4, Math.random() < 0.25 ? "diamond" : "gold");
        } else if (f.stage === 2) {
          f.dropTimer = 9 + Math.random() * 3;
          spawnCoin(f.x, f.y + 4, Math.random() < 0.35 ? "gold" : "silver");
        } else {
          f.dropTimer = 11 + Math.random() * 3;
          spawnCoin(f.x, f.y + 4, "silver");
        }
      }
    });

    // 3. Update coins sinking & snail auto-collect
    for (let i = coins.length - 1; i >= 0; i--) {
      const c = coins[i];
      if (c.y < 86) c.y += dt * 13;
      c.life -= dt;
      if (save.hasSnail && c.y >= 78 && Math.abs(c.x - snailX) < 9) {
        collectCoin(c.id);
        continue;
      }
      if (c.life <= 0) coins.splice(i, 1);
    }

    // 4. Stinky Snail helper movement
    if (save.hasSnail) {
      const bottomCoin = coins.find((c) => c.y >= 65);
      if (bottomCoin) {
        const dir = bottomCoin.x > snailX ? 1 : -1;
        snailDir = dir;
        snailX += dir * dt * 22;
      } else {
        snailX += snailDir * dt * 8;
        if (snailX < 8) { snailX = 8; snailDir = 1; }
        if (snailX > 92) { snailX = 92; snailDir = -1; }
      }
    }

    // 5. Mermaid helper coin shower
    if (save.hasMermaid) {
      mermaidTimer -= dt;
      if (mermaidTimer <= 0) {
        mermaidTimer = 16;
        addFloat(86, 26, "🎵 เสียงเพลงนางเงือก!", "#f472b6");
        save.fish.slice(0, 6).forEach((f) => {
          spawnCoin(f.x, f.y + 3, f.stage >= 3 || f.type === "shark" ? "gold" : "silver");
        });
      }
    }

    // 6. Alien Invasion & Crab defender
    if (!alien) {
      alienCountdown -= dt;
      if (alienCountdown <= 0) {
        spawnAlien(false);
      }
    } else {
      alien.x += alien.vx * (dt * 60);
      alien.y += alien.vy * (dt * 60);
      if (alien.x < 10) { alien.x = 10; alien.vx = Math.abs(alien.vx); }
      if (alien.x > 90) { alien.x = 90; alien.vx = -Math.abs(alien.vx); }
      if (alien.y < 14) { alien.y = 14; alien.vy = Math.abs(alien.vy); }
      if (alien.y > 74) { alien.y = 74; alien.vy = -Math.abs(alien.vy); }
      if (alien.hitFlash > 0) alien.hitFlash -= dt;

      if (save.hasCrab) {
        crabX += (alien.x > crabX ? 1 : -1) * dt * 24;
        crabAtkCd -= dt;
        if (crabAtkCd <= 0) {
          crabAtkCd = 1.6;
          zapAlien(12);
        }
      }
    }

    // 7. Floating text fade
    for (let i = floats.length - 1; i >= 0; i--) {
      floats[i].y -= dt * 16;
      floats[i].life -= dt * 1.1;
      if (floats[i].life <= 0) floats.splice(i, 1);
    }
  }

  function syncTankEntitiesDom() {
    const layer = document.getElementById("inq-entities-layer");
    const tank = document.getElementById("inq-tank-box");
    if (!layer || !tank) return;
    tank.classList.toggle("is-alien-alert", Boolean(alien));

    const fishHtml = save.fish
      .map((f) => {
        const flip = f.vx >= 0 ? "scaleX(-1)" : "scaleX(1)";
        const sz = f.type === "shark" ? 2.55 : f.stage >= 3 ? 2.15 : f.stage === 2 ? 1.75 : 1.35;
        return `<div class="inq-entity inq-fish" style="left:${f.x.toFixed(1)}%;top:${f.y.toFixed(1)}%;font-size:${sz}rem;transform:translate(-50%,-50%) ${flip};">${f.icon}${f.stage >= 3 && f.type !== "shark" ? `<span class="inq-king-crown">👑</span>` : ""}</div>`;
      })
      .join("");

    const pelletHtml = pellets
      .map((p) => `<div class="inq-entity inq-pellet" style="left:${p.x.toFixed(1)}%;top:${p.y.toFixed(1)}%;">🟠</div>`)
      .join("");

    const coinHtml = coins
      .map(
        (c) =>
          `<button type="button" class="inq-entity inq-coin is-${c.kind}" data-inq-coin="${c.id}" style="left:${c.x.toFixed(1)}%;top:${c.y.toFixed(1)}%;" title="คลิกเก็บ +${c.val} ✧">${c.icon}</button>`
      )
      .join("");

    const helpersHtml = `
      ${save.hasSnail ? `<div class="inq-entity inq-helper" style="left:${snailX.toFixed(1)}%;top:88%;transform:translate(-50%,-50%) ${snailDir > 0 ? "scaleX(-1)" : "scaleX(1)"};" title="Stinky หอยทากเก็บเหรียญ">🐌</div>` : ""}
      ${save.hasCrab ? `<div class="inq-entity inq-helper" style="left:${crabX.toFixed(1)}%;top:88%;" title="ปูนักสู้ช่วยยิงเอเลี่ยน">🦀</div>` : ""}
      ${save.hasMermaid ? `<div class="inq-entity inq-helper inq-mermaid" style="left:88%;top:32%;" title="นางเงือกเมโลดี้">🧜‍♀️</div>` : ""}
    `;

    const alienHtml = alien
      ? `<button type="button" class="inq-entity inq-alien ${alien.hitFlash > 0 ? "is-hit" : ""}" id="inq-alien-btn" style="left:${alien.x.toFixed(1)}%;top:${alien.y.toFixed(1)}%;" title="คลิกยิงเลเซอร์รัวๆ!">
          <span class="inq-alien-hp"><span style="width:${Math.max(0, Math.round((alien.hp / alien.maxHp) * 100))}%;"></span></span>
          <span class="inq-alien-ico">👾</span>
        </button>`
      : "";

    const floatHtml = floats
      .map(
        (fl) =>
          `<div class="inq-entity inq-float" style="left:${fl.x.toFixed(1)}%;top:${fl.y.toFixed(1)}%;color:${fl.color};opacity:${Math.max(0, fl.life).toFixed(2)};">${escapeHtml(fl.text)}</div>`
      )
      .join("");

    layer.innerHTML = fishHtml + pelletHtml + helpersHtml + coinHtml + alienHtml + floatHtml;
  }

  function renderHeaderStats() {
    const el = document.getElementById("inq-status-pill");
    if (!el) return;
    el.textContent = alien
      ? `🚨 เอเลี่ยนบุก!! HP ${Math.max(0, Math.ceil(alien.hp))}/${alien.maxHp}`
      : `🐠 ปลา ${save.fish.length}/16 · 👾 ปราบแล้ว ${save.aliensDefeated} ตัว`;
  }

  function startLoop() {
    if (rafId) return;
    lastTs = performance.now();
    const loop = (ts) => {
      const dt = Math.min(0.08, (ts - lastTs) / 1000);
      lastTs = ts;
      const active = document.getElementById("inq-tank-box") && document.getElementById("view-island")?.classList.contains("is-active");
      if (active) {
        stepSim(dt);
        domDirtyTimer += dt;
        if (domDirtyTimer >= 0.045) {
          domDirtyTimer = 0;
          syncTankEntitiesDom();
        }
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
  }

  function renderInsaniquarium() {
    const host = document.getElementById("island-insaniquarium-root");
    if (!host) return;
    const bal = getDust();
    const foodCost = save.foodLevel === 1 ? 80 : save.foodLevel === 2 ? 180 : 0;
    const laserCost = save.laserLevel < 5 ? 70 * save.laserLevel : 0;

    host.innerHTML = `
      <article class="bento-card inq-shell">
        <div class="rm-panel-head" style="margin-bottom:10px;">
          <div>
            <strong>🐠 Insaniquarium! — ตู้ปลาเลี้ยงจริง เก็บเหรียญ &amp; ยิงเอเลี่ยน</strong>
            <div class="quiet-meta">คลิกในน้ำเพื่อหย่อนอาหาร (${save.foodLevel >= 3 ? "ฟรี!" : "-2 ✧"}) · คลิกเหรียญ/เพชรที่ตกมาเพื่อเก็บ · คลิกเอเลี่ยนเพื่อยิงเลเซอร์!</div>
          </div>
          <span class="count-pill" id="inq-status-pill">🐠 ปลา ${save.fish.length}/16 · 👾 ปราบแล้ว ${save.aliensDefeated} ตัว</span>
        </div>

        <!-- Shop & Upgrades Top Bar -->
        <div class="inq-shop-bar">
          <button type="button" class="btn-pill btn-gacha-violet btn-sm" id="inq-buy-guppy" ${bal < 25 || save.fish.length >= 16 ? "disabled" : ""}>🐠 ซื้อปลาน้อย (-25 ✧)</button>
          <button type="button" class="btn-pill btn-gacha-gold btn-sm" id="inq-buy-shark" ${bal < 120 || save.fish.length >= 16 ? "disabled" : ""}>🦈 ฉลามดรอปเพชร (-120 ✧)</button>
          <button type="button" class="btn-pill btn-outline btn-sm" id="inq-up-food" ${save.foodLevel >= 3 || bal < foodCost ? "disabled" : ""}>
            🍖 อาหาร Lv.${save.foodLevel}${save.foodLevel >= 3 ? " (MAX ฟรี!)" : ` (-${foodCost} ✧)`}
          </button>
          <button type="button" class="btn-pill btn-outline btn-sm" id="inq-up-laser" ${save.laserLevel >= 5 || bal < laserCost ? "disabled" : ""}>
            🔫 เลเซอร์ Lv.${save.laserLevel}${save.laserLevel >= 5 ? " (MAX)" : ` (-${laserCost} ✧)`}
          </button>
          <button type="button" class="btn-pill btn-lime btn-sm" id="inq-spawn-alien" ${alien ? "disabled" : ""}>👾 เรียกเอเลี่ยนล่าเพชร!</button>
        </div>

        <!-- Main Interactive 60fps Aquarium Tank -->
        <div class="inq-tank-box ${alien ? "is-alien-alert" : ""}" id="inq-tank-box">
          <div class="ic-tank-caustics" aria-hidden="true"></div>
          <div class="ic-tank-bubbles" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></div>
          <div class="inq-entities-layer" id="inq-entities-layer"></div>
          <div class="ic-tank-sand" aria-hidden="true">🌿 🪨 🪸 🐚 🌿 🪸 🪨 🌿</div>
        </div>

        <!-- Helper Pets Bar (Stinky Snail, Crab Defender, Mermaid) -->
        <div class="inq-helpers-bar">
          <button type="button" class="pill-chip ${save.hasSnail ? "is-active" : ""}" id="inq-buy-snail" ${save.hasSnail || bal < 120 ? "disabled" : ""}>
            🐌 หอยทากเก็บเหรียญ ${save.hasSnail ? "(ทำงานอยู่!)" : "(-120 ✧)"}
          </button>
          <button type="button" class="pill-chip ${save.hasCrab ? "is-active" : ""}" id="inq-buy-crab" ${save.hasCrab || bal < 180 ? "disabled" : ""}>
            🦀 ปูนักสู้ยิงเอเลี่ยน ${save.hasCrab ? "(ทำงานอยู่!)" : "(-180 ✧)"}
          </button>
          <button type="button" class="pill-chip ${save.hasMermaid ? "is-active" : ""}" id="inq-buy-mermaid" ${save.hasMermaid || bal < 260 ? "disabled" : ""}>
            🧜‍♀️ นางเงือกเสกเหรียญ ${save.hasMermaid ? "(ทำงานอยู่!)" : "(-260 ✧)"}
          </button>
          <span class="quiet-meta" style="margin-left:auto;">🪙 เก็บเหรียญไปแล้ว ${save.coinsCollected} ชิ้น</span>
        </div>
      </article>
    `;

    const tank = host.querySelector("#inq-tank-box");
    tank?.addEventListener("pointerdown", (e) => {
      const coinBtn = e.target.closest("[data-inq-coin]");
      if (coinBtn) {
        e.stopPropagation();
        collectCoin(coinBtn.dataset.inqCoin);
        return;
      }
      if (e.target.closest("#inq-alien-btn")) {
        e.stopPropagation();
        zapAlien();
        return;
      }
      const rect = tank.getBoundingClientRect();
      const xPct = ((e.clientX - rect.left) / rect.width) * 100;
      const yPct = ((e.clientY - rect.top) / rect.height) * 100;
      dropFoodAt(xPct, yPct);
    });

    host.querySelector("#inq-buy-guppy")?.addEventListener("click", () => buyFish("guppy"));
    host.querySelector("#inq-buy-shark")?.addEventListener("click", () => buyFish("shark"));
    host.querySelector("#inq-up-food")?.addEventListener("click", upgradeFood);
    host.querySelector("#inq-up-laser")?.addEventListener("click", upgradeLaser);
    host.querySelector("#inq-spawn-alien")?.addEventListener("click", () => spawnAlien(true));
    host.querySelector("#inq-buy-snail")?.addEventListener("click", () => buyHelper("snail"));
    host.querySelector("#inq-buy-crab")?.addEventListener("click", () => buyHelper("crab"));
    host.querySelector("#inq-buy-mermaid")?.addEventListener("click", () => buyHelper("mermaid"));

    syncTankEntitiesDom();
    startLoop();
  }

  window.MyHavenInsaniquarium = {
    render: renderInsaniquarium
  };
})();
