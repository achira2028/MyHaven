/**
 * MyHaven — Lucky Claw Machine (Poki-Style 2D Physics Claw Machine)
 * -----------------------------------------------------------------
 * - Real 60fps 2D rigid-body physics pile on <canvas> (gravity, stacking,
 *   rolling, wall & chute divider collisions, claw nudging!)
 * - Articulated 2-prong mechanical steel claw with pendulum swing physics
 * - Realistic grab / wobble / slip physics & full Prize Chute drop!
 * - 2 Arcade Themes: Kawaii Plush (20✧) & Golden Capsule VIP (35✧)
 * - Tactile Arcade Control Deck (tilting red joystick + glossy DROP button + keyboard)
 */
(function () {
  const { storage, escapeHtml, toast } = window.MyHaven;

  const SAVE_KEY = "myhaven_lucky_claw_v1";

  const PRIZE_CATALOG = [
    { id: "bear", name: "หมีน้ำผึ้ง", kind: "bear", color: "#d97706", accent: "#fef3c7", r: 23, dust: 35, rarity: "N", machine: "plush" },
    { id: "bunny", name: "กระต่ายโมจิ", kind: "bunny", color: "#f9a8d4", accent: "#ffffff", r: 22, dust: 40, rarity: "N", machine: "plush" },
    { id: "dino", name: "ไดโนมินต์", kind: "dino", color: "#4ade80", accent: "#fef08a", r: 23, dust: 48, rarity: "R", machine: "plush" },
    { id: "cat", name: "แมวกวักทอง", kind: "cat", color: "#facc15", accent: "#ef4444", r: 22, dust: 58, rarity: "R", machine: "plush" },
    { id: "panda", name: "แพนด้าปุย", kind: "panda", color: "#f8fafc", accent: "#1e293b", r: 24, dust: 62, rarity: "R", machine: "plush" },
    { id: "unicorn", name: "ยูนิคอร์นรุ้ง", kind: "unicorn", color: "#e0e7ff", accent: "#f472b6", r: 24, dust: 88, rarity: "SR", machine: "both" },
    { id: "alien", name: "เอเลี่ยนอาร์เคด", kind: "alien", color: "#a855f7", accent: "#22d3ee", r: 22, dust: 78, rarity: "SR", machine: "both" },
    { id: "cap_pink", name: "แคปซูลชมพู", kind: "capsule", color: "#ec4899", accent: "#fbcfe8", r: 20, dust: 65, rarity: "R", machine: "capsule" },
    { id: "cap_blue", name: "แคปซูลฟ้า", kind: "capsule", color: "#0ea5e9", accent: "#bae6fd", r: 20, dust: 75, rarity: "SR", machine: "capsule" },
    { id: "cap_gold", name: "แคปซูลมงกุฎทอง", kind: "goldcap", color: "#f59e0b", accent: "#fef08a", r: 22, dust: 140, tokens: 2, rarity: "SSR", machine: "capsule" },
    { id: "dragon", name: "มังกรเทพงานวัด", kind: "dragon", color: "#10b981", accent: "#fde047", r: 25, dust: 170, tokens: 3, rarity: "SSR", machine: "both" }
  ];

  function loadSave() {
    const def = { owned: {}, totalWon: 0, pity: 0, tickets: 2 };
    const s = storage.get(SAVE_KEY, null);
    if (!s || typeof s !== "object") return def;
    return { ...def, ...s, owned: { ...(s.owned || {}) } };
  }

  let save = loadSave();
  let machineMode = "plush"; // plush | capsule
  let lastBanner = "🕹️ เลื่อนจอยสติ๊กเล็งให้ตรงตัวที่ชอบ แล้วกด DROP!";

  // Canvas & Physics World Dimensions
  const W = 540;
  const H = 370;
  const CHUTE_W = 104; // Left side x = 0..104 is Prize Chute!
  const WALL_TOP = H - 108; // Glass divider wall height
  const FLOOR_Y = H - 12;

  let items = []; // Physics plushies/capsules: { uid, def, x, y, vx, vy, ang, vang, grabbed, won }
  let particles = []; // Confetti/sparkles on canvas
  let claw = {
    x: 290,
    y: 52,
    vx: 0,
    sway: 0,
    prongOpen: 0.25, // 0 = closed, 1 = wide open
    state: "idle", // idle | descending | clamping | lifting | carrying | releasing | returning
    stateTimer: 0,
    grabbedItem: null,
    gripStrength: 1,
    willSlip: false,
    slipAtY: 140
  };
  let inputDir = 0; // -1, 0, +1
  let rafId = null;
  let lastTs = 0;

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
      if (kind === "drop") { tone(260, 0.14, 0, "sawtooth", 0.05); tone(210, 0.14, 0.12, "sawtooth", 0.04); }
      else if (kind === "clamp") { tone(420, 0.07, 0, "square", 0.06); tone(620, 0.09, 0.05, "triangle", 0.07); }
      else if (kind === "slip") { tone(360, 0.1, 0, "sine", 0.07); tone(220, 0.16, 0.08, "sine", 0.07); }
      else if (kind === "win") { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.22, i * 0.06, "triangle", 0.1)); }
    } catch {
      // ignore
    }
  }

  function spawnConfetti(x, y, count = 28) {
    const cols = ["#fde047", "#f472b6", "#38bdf8", "#a855f7", "#34d399", "#fb923c"];
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 90 + Math.random() * 210;
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 90,
        size: 4 + Math.random() * 5,
        color: cols[i % cols.length],
        life: 1.0
      });
    }
  }

  function spawnPile() {
    const pool = PRIZE_CATALOG.filter((p) => p.machine === machineMode || p.machine === "both");
    items = [];
    for (let i = 0; i < 15; i++) {
      const def = pool[i % pool.length];
      items.push({
        uid: `it_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 5)}`,
        def,
        x: CHUTE_W + 40 + (i % 5) * 78 + (Math.random() - 0.5) * 26,
        y: 110 + Math.floor(i / 5) * 44 + (Math.random() - 0.5) * 18,
        vx: (Math.random() - 0.5) * 30,
        vy: 0,
        ang: (Math.random() - 0.5) * 0.6,
        vang: (Math.random() - 0.5) * 1.2,
        grabbed: false,
        won: false
      });
    }
  }

  function triggerDrop() {
    if (claw.state !== "idle") return;
    const cost = machineMode === "capsule" ? 35 : 20;
    const useTicket = (save.tickets || 0) > 0;
    if (useTicket) {
      save.tickets -= 1;
    } else if (!spendDust(cost, machineMode === "capsule" ? "👑 คีบตู้แคปซูลทอง" : "🧸 คีบตู้ตุ๊กตา")) {
      return;
    }

    const isSuperGrip = (save.pity || 0) >= 3;
    save.pity = isSuperGrip ? 0 : (save.pity || 0) + 1;
    persist();

    playSfx("drop");
    claw.state = "descending";
    claw.stateTimer = 0;
    claw.grabbedItem = null;
    claw.gripStrength = isSuperGrip ? 1.5 : 1.0;
    claw.willSlip = false;
    lastBanner = isSuperGrip ? "⚡ SUPER GRIP!! แรงหนีบเต็ม 100%!" : "⬇️ กำลังหย่อนขาคีบลงกองตุ๊กตา...";
    updateHudDom();
  }

  function awardWonItem(item) {
    const def = item.def;
    save.owned[def.id] = (save.owned[def.id] || 0) + 1;
    save.totalWon = (save.totalWon || 0) + 1;
    persist();

    playSfx("win");
    spawnConfetti(CHUTE_W / 2, H - 60, 36);
    if (def.tokens && window.MyHavenGacha?.earnArcadeReward) {
      window.MyHavenGacha.earnArcadeReward(def.tokens, def.dust || 0, `🕹️ คีบได้ ${def.name}!`);
    } else if (def.dust && window.MyHavenGacha?.addStardust) {
      window.MyHavenGacha.addStardust(def.dust, `🕹️ คีบได้ ${def.name}!`, def.rarity === "SSR" ? "SSR" : "SR");
    }
    if (window.MyHavenPetRoom?.grantBattleExp) window.MyHavenPetRoom.grantBattleExp(25);

    lastBanner = `🎉 คีบสำเร็จ!! ได้ "${def.name}" (+${def.dust} ✧${def.tokens ? ` · +${def.tokens} ✦` : ""})!`;
    toast(lastBanner, "success");

    // Refill pile if running low
    const remaining = items.filter((x) => !x.won).length;
    if (remaining <= 5) {
      setTimeout(() => spawnPile(), 700);
    }
    updateHudDom();
    renderShelfDom();
  }

  /* ==================== 60FPS PHYSICS STEP ==================== */
  function stepPhysics(dt) {
    // 1. Claw state machine
    if (claw.state === "idle") {
      const targetVx = inputDir * 210;
      claw.vx += (targetVx - claw.vx) * Math.min(1, dt * 14);
      claw.x += claw.vx * dt;
      if (claw.x < CHUTE_W + 24) { claw.x = CHUTE_W + 24; claw.vx = 0; }
      if (claw.x > W - 34) { claw.x = W - 34; claw.vx = 0; }
      claw.y += (52 - claw.y) * Math.min(1, dt * 10);
      claw.prongOpen += (0.28 - claw.prongOpen) * Math.min(1, dt * 8);
      const targetSway = -claw.vx * 0.0014;
      claw.sway += (targetSway - claw.sway) * Math.min(1, dt * 8);
    } else if (claw.state === "descending") {
      claw.vx = 0;
      claw.sway *= Math.pow(0.15, dt);
      claw.prongOpen += (1.0 - claw.prongOpen) * Math.min(1, dt * 10);
      claw.y += 185 * dt;

      // Check if claw tips hit an item or near floor
      const tipY = claw.y + 42;
      let hitItem = null;
      for (const it of items) {
        if (it.won) continue;
        const d = Math.hypot(it.x - claw.x, it.y - tipY);
        if (d < it.def.r + 16) {
          // Gently nudge nearby items for realistic pile shift
          it.vx += (it.x - claw.x) * 1.4;
          if (Math.abs(it.x - claw.x) < it.def.r + 8) {
            hitItem = it;
            break;
          }
        }
      }
      if (hitItem || claw.y >= FLOOR_Y - 56) {
        claw.state = "clamping";
        claw.stateTimer = 0.36;
        playSfx("clamp");
      }
    } else if (claw.state === "clamping") {
      claw.prongOpen += (0.08 - claw.prongOpen) * Math.min(1, dt * 14);
      claw.stateTimer -= dt;
      if (claw.stateTimer <= 0) {
        // Pick closest item inside claw jaws!
        const jawY = claw.y + 42;
        let best = null;
        let bestD = 999;
        for (const it of items) {
          if (it.won) continue;
          const d = Math.hypot(it.x - claw.x, it.y - jawY);
          if (d < it.def.r + 22 && d < bestD) {
            bestD = d;
            best = it;
          }
        }
        if (best) {
          claw.grabbedItem = best;
          best.grabbed = true;
          const offCenter = Math.abs(best.x - claw.x);
          const holdChance = claw.gripStrength > 1.2 ? 1.0 : offCenter < 10 ? 0.86 : offCenter < 18 ? 0.65 : 0.35;
          claw.willSlip = Math.random() > holdChance;
          claw.slipAtY = 95 + Math.random() * 90;
          lastBanner = `🪝 จับตัว "${best.def.name}" ได้แล้ว! กำลังดึงขึ้น...`;
          updateHudDom();
        } else {
          lastBanner = "😅 ไม่โดนตัวตุ๊กตา ลองเล็งใหม่นะ!";
          updateHudDom();
        }
        claw.state = "lifting";
      }
    } else if (claw.state === "lifting") {
      claw.y -= 145 * dt;
      if (claw.grabbedItem) {
        const it = claw.grabbedItem;
        if (claw.willSlip && claw.y <= claw.slipAtY) {
          // Physically slips out of the jaws and tumbles back down!
          it.grabbed = false;
          it.vx = (Math.random() - 0.5) * 90;
          it.vy = 20;
          it.vang = (Math.random() - 0.5) * 6;
          claw.grabbedItem = null;
          playSfx("slip");
          lastBanner = `😅 "${it.def.name}" หลุดจากขาคีบ! ลองเล็งกลางตัวเป๊ะๆ นะ`;
          updateHudDom();
        } else {
          it.x = claw.x + Math.sin(performance.now() * 0.025) * (claw.willSlip ? 3.5 : 1);
          it.y = claw.y + 44;
          it.vx = 0;
          it.vy = 0;
          it.ang *= 0.9;
        }
      }
      if (claw.y <= 52) {
        claw.y = 52;
        if (claw.grabbedItem) {
          claw.state = "carrying";
        } else {
          claw.state = "idle";
        }
      }
    } else if (claw.state === "carrying") {
      const targetX = CHUTE_W / 2;
      claw.x -= 175 * dt;
      claw.sway += (0.14 - claw.sway) * Math.min(1, dt * 8);
      if (claw.grabbedItem) {
        claw.grabbedItem.x = claw.x;
        claw.grabbedItem.y = claw.y + 44;
      }
      if (claw.x <= targetX) {
        claw.x = targetX;
        claw.state = "releasing";
        claw.stateTimer = 0.45;
      }
    } else if (claw.state === "releasing") {
      claw.sway *= Math.pow(0.1, dt);
      claw.prongOpen += (1.0 - claw.prongOpen) * Math.min(1, dt * 12);
      if (claw.grabbedItem) {
        // Release into the Prize Chute!
        claw.grabbedItem.grabbed = false;
        claw.grabbedItem.vx = (Math.random() - 0.5) * 20;
        claw.grabbedItem.vy = 40;
        claw.grabbedItem = null;
      }
      claw.stateTimer -= dt;
      if (claw.stateTimer <= 0) {
        claw.state = "returning";
      }
    } else if (claw.state === "returning") {
      claw.prongOpen += (0.28 - claw.prongOpen) * Math.min(1, dt * 8);
      claw.x += 200 * dt;
      if (claw.x >= 290) {
        claw.x = 290;
        claw.state = "idle";
      }
    }

    // 2. Rigid-body gravity & collisions for all plushies
    const GRAV = 540;
    for (const it of items) {
      if (it.grabbed || it.won) continue;
      it.vy += GRAV * dt;
      it.x += it.vx * dt;
      it.y += it.vy * dt;
      it.ang += it.vang * dt;
      it.vx *= Math.pow(0.65, dt);
      it.vang *= Math.pow(0.4, dt);

      const r = it.def.r;
      // Right wall
      if (it.x > W - r - 8) {
        it.x = W - r - 8;
        it.vx = -Math.abs(it.vx) * 0.45;
      }
      // Left outer wall
      if (it.x < r + 6) {
        it.x = r + 6;
        it.vx = Math.abs(it.vx) * 0.45;
      }

      // Chute glass divider wall at x = CHUTE_W, from y = WALL_TOP..H
      if (it.y + r > WALL_TOP) {
        if (it.x > CHUTE_W && it.x - r < CHUTE_W + 4) {
          it.x = CHUTE_W + 4 + r;
          it.vx = Math.abs(it.vx) * 0.4;
        } else if (it.x < CHUTE_W && it.x + r > CHUTE_W - 4) {
          it.x = CHUTE_W - 4 - r;
          it.vx = -Math.abs(it.vx) * 0.4;
        }
      }

      // Check if fallen into Prize Chute!
      if (it.x < CHUTE_W - 4 && it.y > H - 30) {
        it.won = true;
        awardWonItem(it);
        continue;
      }

      // Cabinet floor (only right of chute)
      if (it.x >= CHUTE_W - 2 && it.y > FLOOR_Y - r) {
        it.y = FLOOR_Y - r;
        if (Math.abs(it.vy) > 45) it.vy = -it.vy * 0.3;
        else it.vy = 0;
        it.vx *= 0.85;
      }
    }

    // 3. Plushie-to-plushie circle stacking collisions (3 solver passes for firm piling!)
    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i < items.length; i++) {
        const a = items[i];
        if (a.grabbed || a.won) continue;
        for (let j = i + 1; j < items.length; j++) {
          const b = items[j];
          if (b.grabbed || b.won) continue;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const minDist = a.def.r + b.def.r - 2;
          const d2 = dx * dx + dy * dy;
          if (d2 > 0.001 && d2 < minDist * minDist) {
            const d = Math.sqrt(d2);
            const overlap = (minDist - d) * 0.5;
            const nx = dx / d;
            const ny = dy / d;
            a.x -= nx * overlap;
            a.y -= ny * overlap;
            b.x += nx * overlap;
            b.y += ny * overlap;

            const rvx = b.vx - a.vx;
            const rvy = b.vy - a.vy;
            const vn = rvx * nx + rvy * ny;
            if (vn < 0) {
              const imp = -vn * 0.58;
              a.vx -= imp * nx;
              a.vy -= imp * ny;
              b.vx += imp * nx;
              b.vy += imp * ny;
              a.vang -= nx * 0.04;
              b.vang += nx * 0.04;
            }
          }
        }
      }
    }

    // 4. Particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.vy += 320 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt * 1.1;
      if (p.life <= 0) particles.splice(i, 1);
    }
  }

  /* ==================== HIGH-CRAFT CANVAS RENDERER ==================== */
  function drawPlushie(ctx, it) {
    const { def, x, y, ang } = it;
    const r = def.r;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);

    // Soft ambient shadow
    ctx.beginPath();
    ctx.arc(2, 4, r, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(15,23,42,0.22)";
    ctx.fill();

    // Ears / Horns depending on kind
    if (def.kind === "bear" || def.kind === "panda") {
      ctx.fillStyle = def.kind === "panda" ? "#1e293b" : "#92400e";
      [-r * 0.65, r * 0.65].forEach((ex) => {
        ctx.beginPath();
        ctx.arc(ex, -r * 0.72, r * 0.36, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (def.kind === "bunny") {
      ctx.fillStyle = def.color;
      ctx.strokeStyle = "#db2777";
      ctx.lineWidth = 2;
      [-r * 0.45, r * 0.45].forEach((ex, i) => {
        ctx.save();
        ctx.translate(ex, -r * 0.85);
        ctx.rotate(i === 0 ? -0.25 : 0.25);
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.25, r * 0.62, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });
    } else if (def.kind === "cat" || def.kind === "dragon") {
      ctx.fillStyle = def.kind === "dragon" ? "#fde047" : def.color;
      [-1, 1].forEach((dir) => {
        ctx.beginPath();
        ctx.moveTo(dir * r * 0.3, -r * 0.85);
        ctx.lineTo(dir * r * 0.82, -r * 1.18);
        ctx.lineTo(dir * r * 0.82, -r * 0.45);
        ctx.closePath();
        ctx.fill();
      });
    } else if (def.kind === "unicorn") {
      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.38);
      ctx.lineTo(-r * 0.22, -r * 0.78);
      ctx.lineTo(r * 0.22, -r * 0.78);
      ctx.closePath();
      ctx.fill();
    } else if (def.kind === "alien") {
      ctx.strokeStyle = "#a855f7";
      ctx.lineWidth = 2.5;
      [-1, 1].forEach((dir) => {
        ctx.beginPath();
        ctx.moveTo(dir * r * 0.4, -r * 0.8);
        ctx.lineTo(dir * r * 0.68, -r * 1.22);
        ctx.stroke();
        ctx.fillStyle = "#22d3ee";
        ctx.beginPath();
        ctx.arc(dir * r * 0.68, -r * 1.22, 4, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // 3D Shaded Plush Body
    const grad = ctx.createRadialGradient(-r * 0.32, -r * 0.32, r * 0.12, 0, 0, r);
    grad.addColorStop(0, "#ffffff");
    grad.addColorStop(0.28, def.color);
    grad.addColorStop(1, def.color);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(15,23,42,0.32)";
    ctx.stroke();

    if (def.kind === "capsule" || def.kind === "goldcap") {
      // Glossy Gashapon Capsule seam + inner crown
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI);
      ctx.fillStyle = def.accent;
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-r, 0);
      ctx.lineTo(r, 0);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 3;
      ctx.stroke();
      if (def.kind === "goldcap") {
        ctx.fillStyle = "#fde047";
        ctx.font = "bold 16px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("👑", 0, 6);
      }
      // Glass highlight
      ctx.fillStyle = "rgba(255,255,255,0.65)";
      ctx.beginPath();
      ctx.ellipse(-r * 0.35, -r * 0.38, r * 0.28, r * 0.14, -0.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Cute Plush Face
      if (def.kind === "panda") {
        ctx.fillStyle = "#1e293b";
        ctx.beginPath(); ctx.ellipse(-r * 0.34, -r * 0.08, 6.5, 5, -0.3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(r * 0.34, -r * 0.08, 6.5, 5, 0.3, 0, Math.PI * 2); ctx.fill();
      }
      // Eyes
      ctx.fillStyle = def.kind === "dragon" ? "#fde047" : "#18181b";
      ctx.beginPath(); ctx.arc(-r * 0.34, -r * 0.08, 3.3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(r * 0.34, -r * 0.08, 3.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.arc(-r * 0.31, -r * 0.12, 1.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(r * 0.37, -r * 0.12, 1.2, 0, Math.PI * 2); ctx.fill();

      // Rosy cheeks
      ctx.fillStyle = "rgba(244,114,182,0.55)";
      ctx.beginPath(); ctx.ellipse(-r * 0.52, r * 0.14, 4, 2.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(r * 0.52, r * 0.14, 4, 2.5, 0, 0, Math.PI * 2); ctx.fill();

      // Snout / Smile
      ctx.fillStyle = def.accent;
      ctx.beginPath(); ctx.ellipse(0, r * 0.22, r * 0.3, r * 0.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#451a03";
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(0, r * 0.2, 4, 0.2, Math.PI - 0.2); ctx.stroke();
    }

    ctx.restore();
  }

  function drawCanvas() {
    const canvas = document.getElementById("lc-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    // 1. Pastel Arcade Interior Backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    if (machineMode === "capsule") {
      bg.addColorStop(0, "#1e1b4b");
      bg.addColorStop(0.65, "#4c1d95");
      bg.addColorStop(1, "#312e81");
    } else {
      bg.addColorStop(0, "#fdf2f8");
      bg.addColorStop(0.55, "#ede9fe");
      bg.addColorStop(1, "#ddd6fe");
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle polka dots / arcade stars
    ctx.fillStyle = machineMode === "capsule" ? "rgba(253,224,71,0.12)" : "rgba(236,72,153,0.08)";
    for (let gx = 32; gx < W; gx += 46) {
      for (let gy = 38; gy < H - 40; gy += 46) {
        ctx.beginPath();
        ctx.arc(gx, gy, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 2. Overhead Steel Rail
    ctx.fillStyle = "#475569";
    ctx.fillRect(0, 14, W, 8);
    ctx.fillStyle = "#94a3b8";
    ctx.fillRect(0, 15, W, 3);

    // 3. Laser Aim Guide (when idle)
    if (claw.state === "idle") {
      ctx.save();
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = "rgba(239, 68, 68, 0.45)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(claw.x, claw.y + 38);
      ctx.lineTo(claw.x, FLOOR_Y);
      ctx.stroke();
      ctx.restore();
    }

    // 4. Prize Chute (Left Side)
    ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
    ctx.fillRect(0, WALL_TOP, CHUTE_W, H - WALL_TOP);
    ctx.fillStyle = "#fde047";
    ctx.font = "bold 12px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("🎁 DROP", CHUTE_W / 2, WALL_TOP + 24);
    ctx.fillText("CHUTE", CHUTE_W / 2, WALL_TOP + 40);

    // 5. All Plushies in the Pile
    for (const it of items) {
      if (!it.won) drawPlushie(ctx, it);
    }

    // 6. Chute Glass Divider Wall
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.fillRect(CHUTE_W - 4, WALL_TOP, 8, H - WALL_TOP);
    ctx.strokeStyle = "#ec4899";
    ctx.lineWidth = 2;
    ctx.strokeRect(CHUTE_W - 4, WALL_TOP, 8, H - WALL_TOP);

    // 7. Steel Cable + Articulated Mechanical Claw
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(claw.x, 22);
    ctx.lineTo(claw.x, claw.y);
    ctx.stroke();

    // Trolley Carriage
    ctx.fillStyle = "#64748b";
    ctx.fillRect(claw.x - 18, 10, 36, 15);
    ctx.fillStyle = claw.state === "idle" ? "#22c55e" : "#ef4444";
    ctx.beginPath();
    ctx.arc(claw.x, 17, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Articulated Prongs (with Pendulum Sway)
    ctx.save();
    ctx.translate(claw.x, claw.y);
    ctx.rotate(claw.sway);

    // Center motor hub
    ctx.fillStyle = "#94a3b8";
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-13, 0, 26, 16, 5);
    ctx.fill();
    ctx.stroke();

    const angle = 0.12 + claw.prongOpen * 0.56;
    // Left steel prong
    ctx.save();
    ctx.translate(-9, 13);
    ctx.rotate(angle);
    ctx.fillStyle = "#e2e8f0";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-16, 18);
    ctx.lineTo(-6, 36);
    ctx.lineTo(-1, 33);
    ctx.lineTo(-9, 18);
    ctx.lineTo(5, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Right steel prong
    ctx.save();
    ctx.translate(9, 13);
    ctx.rotate(-angle);
    ctx.fillStyle = "#e2e8f0";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(16, 18);
    ctx.lineTo(6, 36);
    ctx.lineTo(1, 33);
    ctx.lineTo(9, 18);
    ctx.lineTo(-5, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.restore();

    // 8. Floor ledge
    ctx.fillStyle = "#ec4899";
    ctx.fillRect(CHUTE_W, FLOOR_Y, W - CHUTE_W, 12);

    // 9. Confetti Particles
    for (const p of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.size, p.size);
      ctx.restore();
    }
  }

  function startLoop() {
    if (rafId) return;
    lastTs = performance.now();
    const tick = (ts) => {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      const canvas = document.getElementById("lc-canvas");
      if (canvas && document.getElementById("view-island")?.classList.contains("is-active")) {
        stepPhysics(dt);
        drawCanvas();
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
  }

  function updateHudDom() {
    const msg = document.getElementById("lc-status-msg");
    if (msg) msg.textContent = lastBanner;
    const grip = document.getElementById("lc-grip-pill");
    if (grip) {
      const sg = (save.pity || 0) >= 3;
      grip.textContent = sg ? "⚡ SUPER GRIP 100%!" : `⚡ Grip ${save.pity || 0}/3`;
      grip.classList.toggle("ic-fever-pill", sg);
    }
    const tickPill = document.getElementById("lc-ticket-pill");
    if (tickPill) tickPill.textContent = `🎟️ ตั๋วฟรี: ${save.tickets || 0}`;
  }

  function renderShelfDom() {
    const shelf = document.getElementById("lc-shelf-grid");
    if (!shelf) return;
    shelf.innerHTML = PRIZE_CATALOG.map((p) => {
      const cnt = save.owned[p.id] || 0;
      return `
        <div class="ic-fish-dex-card is-${p.rarity.toLowerCase()} ${cnt ? "is-caught" : "is-locked"}">
          <span class="lc-dot-swatch" style="background:${p.color};border-color:${p.accent};">${p.rarity === "SSR" ? "👑" : "🧸"}</span>
          <strong>${escapeHtml(p.name)}</strong>
          <small>${cnt ? `มีแล้ว ×${cnt}` : `${p.dust} ✧${p.tokens ? ` + ${p.tokens} ✦` : ""}`}</small>
        </div>
      `;
    }).join("");
  }

  function renderLuckyClaw() {
    const host = document.getElementById("island-lucky-claw-root");
    if (!host) return;
    if (!items.length) spawnPile();

    const cost = machineMode === "capsule" ? 35 : 20;
    const superGrip = (save.pity || 0) >= 3;
    const ownedUnique = Object.keys(save.owned).length;

    host.innerHTML = `
      <div class="ic-two-col">
        <article class="bento-card lc-arcade-shell">
          <div class="rm-panel-head" style="margin-bottom:10px;">
            <div class="cg-chip-group">
              <button type="button" class="pill-chip ${machineMode === "plush" ? "is-active" : ""}" data-lc-mode="plush">🧸 ตู้ตุ๊กตาน่ารัก (20 ✧)</button>
              <button type="button" class="pill-chip ${machineMode === "capsule" ? "is-active" : ""}" data-lc-mode="capsule">👑 ตู้แคปซูลทอง VIP (35 ✧)</button>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <span class="count-pill ${superGrip ? "ic-fever-pill" : ""}" id="lc-grip-pill">${superGrip ? "⚡ SUPER GRIP 100%!" : `⚡ Grip ${save.pity || 0}/3`}</span>
              <span class="count-pill" id="lc-ticket-pill">🎟️ ตั๋วฟรี: ${save.tickets || 0}</span>
            </div>
          </div>

          <div class="lc-cabinet-frame">
            <div class="lc-marquee">★ LUCKY CLAW MACHINE · PHYSICS ARCADE ★</div>
            <canvas id="lc-canvas" width="${W}" height="${H}" class="lc-canvas"></canvas>

            <!-- Tactile Arcade Control Deck -->
            <div class="lc-control-deck">
              <div class="lc-joystick-group">
                <button type="button" class="lc-joy-btn" id="lc-btn-left">◀</button>
                <div class="lc-joy-stick" id="lc-joy-stick"><div class="lc-joy-ball"></div></div>
                <button type="button" class="lc-joy-btn" id="lc-btn-right">▶</button>
              </div>
              <button type="button" class="lc-drop-btn" id="lc-btn-drop">
                <strong>DROP!</strong>
                <small>${(save.tickets || 0) > 0 ? "🎟️ ฟรี" : `${cost} ✧`}</small>
              </button>
              <button type="button" class="btn-pill btn-ghost btn-sm" id="lc-btn-refill" title="เติมและเขย่ากองตุ๊กตาใหม่">🔄 เติมตุ๊กตา</button>
            </div>
          </div>

          <div class="pet-speech-bubble" id="lc-status-msg" style="margin-top:10px;text-align:center;">${escapeHtml(lastBanner)}</div>
        </article>

        <article class="bento-card ic-glass-card">
          <div class="rm-panel-head">
            <strong>🧸 สมุดสะสมตุ๊กตา Lucky Claw</strong>
            <span class="count-pill">${ownedUnique}/${PRIZE_CATALOG.length} แบบ · ชนะ ${save.totalWon || 0} ครั้ง</span>
          </div>
          <div class="ic-fish-dex-grid" id="lc-shelf-grid"></div>
        </article>
      </div>
    `;

    renderShelfDom();

    const stick = host.querySelector("#lc-joy-stick");
    const setDir = (d) => {
      inputDir = d;
      if (stick) stick.style.transform = `rotate(${d * 20}deg)`;
    };

    const btnL = host.querySelector("#lc-btn-left");
    const btnR = host.querySelector("#lc-btn-right");
    btnL?.addEventListener("pointerdown", () => setDir(-1));
    btnR?.addEventListener("pointerdown", () => setDir(1));
    ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => {
      btnL?.addEventListener(ev, () => setDir(0));
      btnR?.addEventListener(ev, () => setDir(0));
    });

    host.querySelector("#lc-btn-drop")?.addEventListener("click", triggerDrop);
    host.querySelector("#lc-btn-refill")?.addEventListener("click", () => {
      if (claw.state !== "idle") return;
      spawnPile();
      toast("🔄 เติมกองตุ๊กตาชุดใหม่ลงตู้แล้ว!", "info");
    });

    host.querySelectorAll("[data-lc-mode]").forEach((b) =>
      b.addEventListener("click", () => {
        if (claw.state !== "idle") return;
        machineMode = b.dataset.lcMode;
        spawnPile();
        renderLuckyClaw();
      })
    );

    drawCanvas();
    startLoop();
  }

  // Keyboard support for Lucky Claw
  document.addEventListener("keydown", (e) => {
    if (!document.getElementById("lc-canvas") || !document.getElementById("view-island")?.classList.contains("is-active")) return;
    if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) return;
    if (e.key === "ArrowLeft") { e.preventDefault(); inputDir = -1; }
    else if (e.key === "ArrowRight") { e.preventDefault(); inputDir = 1; }
    else if (e.code === "Space" || e.key === "ArrowDown") { e.preventDefault(); triggerDrop(); }
  });
  document.addEventListener("keyup", (e) => {
    if (e.key === "ArrowLeft" && inputDir === -1) inputDir = 0;
    if (e.key === "ArrowRight" && inputDir === 1) inputDir = 0;
  });

  window.MyHavenLuckyClaw = {
    render: renderLuckyClaw
  };
})();
