/**
 * MyHaven — Fishing & Carnival Island (Replaces Vault)
 * ----------------------------------------------------
 * 1. Cozy Fishing & Live Animated Personal Aquarium (3 Spots, 16 Fish, Timing Bar)
 * 2. Lucky Spin Wheel (8 Segments, Daily Free Spin + Paid Spins)
 * 3. Interactive Claw Machine (Move Left/Right, Drop Claw, Plushie Collection)
 * 4. 3x3 Lucky Scratch Card (Match 3 to Win Stardust / Gacha Tokens)
 */
(function () {
  const { storage, escapeHtml, toast } = window.MyHaven;

  const STORAGE_KEY = "myhaven_island_carnival_v1";

  const FISHING_SPOTS = [
    { id: "sakura", name: "🌸 บึงซากุระ", cost: 0, rareMult: 1, desc: "ตกฟรีชิลๆ · ปลาสวยงาม & ปลาคราฟทอง", bg: "linear-gradient(180deg, #fbcfe8 0%, #38bdf8 48%, #0284c7 100%)" },
    { id: "deep", name: "🌊 ทะเลลึก", cost: 15, rareMult: 2.2, desc: "-15 ✧ / ครั้ง · โอกาสเจอปลา SR/SSR ×2!", bg: "linear-gradient(180deg, #0ea5e9 0%, #0369a1 48%, #1e1b4b 100%)" },
    { id: "cosmic", name: "🌌 ทะเลดวงดาว", cost: 40, rareMult: 4.2, desc: "-40 ✧ / ครั้ง · แหล่งปลา MYTHIC & วาฬดารา!", bg: "linear-gradient(180deg, #312e81 0%, #6d28d9 48%, #090617 100%)" }
  ];

  const FISH_DEX = [
    { id: "goldfish", name: "ปลาทองซากุระ", icon: "🐠", rarity: "N", price: 14, spots: ["sakura", "deep"] },
    { id: "guppy", name: "ปลาหางนกยูงสีรุ้ง", icon: "🐟", rarity: "N", price: 12, spots: ["sakura"] },
    { id: "shrimp", name: "กุ้งคริสตัล", icon: "🦐", rarity: "N", price: 15, spots: ["sakura", "deep"] },
    { id: "crab", name: "ปูเสฉวนเปลือกมุก", icon: "🦀", rarity: "N", price: 18, spots: ["sakura", "deep"] },
    { id: "puffer", name: "ปลาปักเป้าแก้มป่อง", icon: "🐡", rarity: "R", price: 32, spots: ["sakura", "deep", "cosmic"] },
    { id: "squid", name: "หมึกเรืองแสง", icon: "🦑", rarity: "R", price: 38, spots: ["deep", "cosmic"] },
    { id: "octopus", name: "หมึกยักษ์สายรุ้ง", icon: "🐙", rarity: "R", price: 42, spots: ["deep", "cosmic"] },
    { id: "turtle", name: "เต่าทะเลมรกต", icon: "🐢", rarity: "R", price: 46, spots: ["sakura", "deep"] },
    { id: "koi", name: "ปลาคราฟทองนำโชค", icon: "🎏", rarity: "SR", price: 85, spots: ["sakura", "deep", "cosmic"] },
    { id: "dolphin", name: "โลมาสีชมพู", icon: "🐬", rarity: "SR", price: 95, spots: ["deep", "cosmic"] },
    { id: "shark", name: "ฉลามคริสตัล", icon: "🦈", rarity: "SR", price: 110, spots: ["deep", "cosmic"] },
    { id: "jelly", name: "แมงกะพรุนกาแล็กซี", icon: "🪼", rarity: "SR", price: 115, spots: ["cosmic"] },
    { id: "whale", name: "วาฬสีน้ำเงินยักษ์", icon: "🐋", rarity: "SSR", price: 190, spots: ["deep", "cosmic"] },
    { id: "seadragon", name: "มังกรสมุทรสีทอง", icon: "🐉", rarity: "SSR", price: 240, spots: ["deep", "cosmic"] },
    { id: "starwhale", name: "วาฬดาราจักรนิรันดร์", icon: "🌌", rarity: "MYTHIC", price: 360, spots: ["cosmic"] },
    { id: "seaking", name: "เจ้าทะเลแห่งแกรนด์ไลน์", icon: "👑", rarity: "MYTHIC", price: 420, spots: ["cosmic"] }
  ];

  const WHEEL_SEGMENTS = [
    { label: "+25 ✧", color: "#38bdf8", dust: 25 },
    { label: "✦ +1 เหรียญ", color: "#a855f7", tokens: 1 },
    { label: "+60 ✧", color: "#34d399", dust: 60 },
    { label: "🎟️ ตั๋วคีบฟรี", color: "#f472b6", clawTicket: 1 },
    { label: "+150 ✧", color: "#fb923c", dust: 150 },
    { label: "🍬 +80 EXP", color: "#60a5fa", exp: 80 },
    { label: "✦ +3 เหรียญ", color: "#8b5cf6", tokens: 3 },
    { label: "👑 +500 ✧", color: "#facc15", dust: 500, isJackpot: true }
  ];

  const CLAW_PLUSHIES = [
    { id: "bear", icon: "🧸", name: "ตุ๊กตาหมีน้ำผึ้ง", dust: 35 },
    { id: "bunny", icon: "🐰", name: "ตุ๊กตากระต่ายโมจิ", dust: 40 },
    { id: "cat", icon: "🐱", name: "ตุ๊กตาแมวกวักทอง", dust: 55 },
    { id: "dino", icon: "🦖", name: "ตุ๊กตาไดโนน้อย", dust: 45 },
    { id: "unicorn", icon: "🦄", name: "ตุ๊กตายูนิคอร์นรุ้ง", dust: 75 },
    { id: "alien", icon: "👾", name: "ตุ๊กตาเอเลี่ยนอาร์เคด", dust: 65 },
    { id: "crown", icon: "👑", name: "แคปซูลมงกุฎทอง", tokens: 2, dust: 80 },
    { id: "dragon", icon: "🐲", name: "ตุ๊กตามังกรเทพ", tokens: 3, dust: 120 }
  ];

  const SCRATCH_SYMBOLS = [
    { sym: "👑", name: "JACKPOT +450 ✧", dust: 450, weight: 6 },
    { sym: "✦", name: "+4 เหรียญกาชา!", tokens: 4, weight: 10 },
    { sym: "💎", name: "+180 ✧", dust: 180, weight: 18 },
    { sym: "🐟", name: "+90 ✧ & ตั๋วคีบฟรี!", dust: 90, clawTicket: 1, weight: 24 },
    { sym: "⭐", name: "+55 ✧", dust: 55, weight: 32 },
    { sym: "🍀", name: "+40 ✧", dust: 40, weight: 36 }
  ];

  function loadState() {
    const def = {
      fishCaught: {}, // { fishId: count }
      fishBag: [], // [{ uid, fishId }] sellable caught fish
      aquarium: [], // [fishId] up to 10 swimming fish
      totalFishCaught: 0,
      lastFreeWheelDate: "",
      clawTickets: 2,
      plushiesOwned: {}, // { plushId: count }
      totalSpins: 0
    };
    const saved = storage.get(STORAGE_KEY, null);
    if (!saved || typeof saved !== "object") return def;
    return {
      ...def,
      ...saved,
      fishCaught: { ...(saved.fishCaught || {}) },
      fishBag: Array.isArray(saved.fishBag) ? saved.fishBag : [],
      aquarium: Array.isArray(saved.aquarium) ? saved.aquarium.slice(0, 10) : [],
      plushiesOwned: { ...(saved.plushiesOwned || {}) }
    };
  }

  let state = loadState();
  let activeSubtab = "fishing"; // fishing | wheel | claw | scratch
  let selectedSpotId = "sakura";

  // Fishing minigame transient state
  let fishPhase = "idle"; // idle | biting
  let barPos = 50;
  let barDir = 1;
  let barRaf = null;
  let lastCatch = null;

  // Wheel transient state
  let wheelAngle = 0;
  let wheelSpinning = false;
  let lastWheelResult = "";

  // Claw transient state
  let clawX = 50; // 10..90%
  let clawDropping = false;
  let clawGrabbedIcon = "";
  let lastClawMsg = "";

  // Scratch card transient state
  let scratchCard = null; // { cells: [{ sym, revealed }], resolved: false, prizeText: "" }

  function saveState() {
    storage.set(STORAGE_KEY, state);
  }

  function getDust() {
    return window.MyHavenGacha?.getStardust?.() ?? 0;
  }

  function spendDust(amount, reason) {
    if (amount <= 0) return true;
    if (!window.MyHavenGacha?.spendStardust) {
      toast("ระบบ Stardust ยังไม่พร้อมใช้งาน", "warn");
      return false;
    }
    return window.MyHavenGacha.spendStardust(amount, reason);
  }

  function rewardPlayer({ dust = 0, tokens = 0, exp = 0, clawTicket = 0, reason = "Carnival Island" } = {}) {
    if (clawTicket > 0) {
      state.clawTickets = (state.clawTickets || 0) + clawTicket;
      saveState();
    }
    if (exp > 0 && window.MyHavenPetRoom?.grantBattleExp) {
      window.MyHavenPetRoom.grantBattleExp(exp);
    }
    if (tokens > 0 && window.MyHavenGacha?.earnArcadeReward) {
      window.MyHavenGacha.earnArcadeReward(tokens, dust, reason);
    } else if (dust > 0 && window.MyHavenGacha?.addStardust) {
      window.MyHavenGacha.addStardust(dust, reason, dust >= 200 ? "SSR" : "SR");
    }
  }

  function todayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  }

  /* ==================== FISHING LOGIC ==================== */
  function stopBarLoop() {
    if (barRaf) {
      cancelAnimationFrame(barRaf);
      barRaf = null;
    }
  }

  function startFishingCast() {
    if (fishPhase === "biting") return;
    const spot = FISHING_SPOTS.find((s) => s.id === selectedSpotId) || FISHING_SPOTS[0];
    if (spot.cost > 0 && !spendDust(spot.cost, `🎣 ตกปลาที่ ${spot.name}`)) return;

    fishPhase = "biting";
    barPos = 10;
    barDir = 1;
    lastCatch = null;
    renderIslandView();

    const speed = spot.id === "cosmic" ? 2.4 : spot.id === "deep" ? 1.9 : 1.5;
    const tick = () => {
      if (fishPhase !== "biting") return;
      barPos += barDir * speed;
      if (barPos >= 96) {
        barPos = 96;
        barDir = -1;
      } else if (barPos <= 4) {
        barPos = 4;
        barDir = 1;
      }
      const cursor = document.getElementById("ic-fish-cursor");
      if (cursor) cursor.style.left = `${barPos.toFixed(1)}%`;
      barRaf = requestAnimationFrame(tick);
    };
    barRaf = requestAnimationFrame(tick);
  }

  function reelInFish() {
    if (fishPhase !== "biting") return;
    stopBarLoop();
    fishPhase = "idle";

    const spot = FISHING_SPOTS.find((s) => s.id === selectedSpotId) || FISHING_SPOTS[0];
    const distFromCenter = Math.abs(barPos - 50);
    const isPerfect = distFromCenter <= 12;
    const isGood = distFromCenter <= 25;

    const pool = FISH_DEX.filter((f) => f.spots.includes(spot.id));
    const weights = {
      N: 55,
      R: 28 * (isGood ? 1.15 : 1),
      SR: 13 * spot.rareMult * (isPerfect ? 1.6 : 1),
      SSR: 4.5 * spot.rareMult * (isPerfect ? 2.0 : 1),
      MYTHIC: 1.5 * spot.rareMult * (isPerfect ? 2.4 : 1)
    };

    const weighted = pool.map((f) => ({ fish: f, w: weights[f.rarity] || 10 }));
    const totalW = weighted.reduce((s, x) => s + x.w, 0);
    let r = Math.random() * totalW;
    let picked = pool[0];
    for (const item of weighted) {
      r -= item.w;
      if (r <= 0) {
        picked = item.fish;
        break;
      }
    }

    const isNew = !state.fishCaught[picked.id];
    state.fishCaught[picked.id] = (state.fishCaught[picked.id] || 0) + 1;
    state.totalFishCaught += 1;
    state.fishBag.unshift({ uid: `f_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`, fishId: picked.id });
    if (state.aquarium.length < 10 && !state.aquarium.includes(picked.id)) {
      state.aquarium.push(picked.id);
    }

    const bonusDust = isPerfect ? Math.round(picked.price * 0.4) : 0;
    if (bonusDust > 0) {
      rewardPlayer({ dust: bonusDust, reason: `🎣 PERFECT Catch ${picked.name}!` });
    }
    saveState();

    lastCatch = { fish: picked, isNew, isPerfect, isGood, bonusDust };
    toast(
      `${isPerfect ? "🌟 PERFECT! " : ""}ตกได้ ${picked.icon} ${picked.name} [${picked.rarity}]${isNew ? " (NEW!)" : ""}!`,
      picked.rarity === "MYTHIC" || picked.rarity === "SSR" ? "success" : "info"
    );
    renderIslandView();
  }

  function sellAllBagFish() {
    if (!state.fishBag.length) {
      toast("ยังไม่มีปลาในถังสำหรับขาย", "warn");
      return;
    }
    let total = 0;
    const count = state.fishBag.length;
    state.fishBag.forEach((b) => {
      const f = FISH_DEX.find((x) => x.id === b.fishId);
      if (f) total += f.price;
    });
    state.fishBag = [];
    saveState();
    rewardPlayer({ dust: total, reason: `🐟 ขายปลา ${count} ตัว` });
    toast(`💰 ขายปลาทั้งหมด ${count} ตัว รับ +${total.toLocaleString()} ✧!`, "success");
    renderIslandView();
  }

  function toggleFishInAquarium(fishId) {
    if (!state.fishCaught[fishId]) return;
    const idx = state.aquarium.indexOf(fishId);
    if (idx >= 0) {
      state.aquarium.splice(idx, 1);
    } else {
      if (state.aquarium.length >= 10) {
        toast("ตู้ปลาเต็มแล้ว (สูงสุด 10 ตัว) กดเอาตัวเดิมออกก่อนนะ", "warn");
        return;
      }
      state.aquarium.push(fishId);
    }
    saveState();
    renderIslandView();
  }

  /* ==================== LUCKY WHEEL LOGIC ==================== */
  function spinLuckyWheel() {
    if (wheelSpinning) return;
    const isFree = state.lastFreeWheelDate !== todayStr();
    if (!isFree && !spendDust(30, "🎡 หมุนวงล้อแจ็กพอต")) return;

    if (isFree) {
      state.lastFreeWheelDate = todayStr();
    }
    state.totalSpins = (state.totalSpins || 0) + 1;
    saveState();

    wheelSpinning = true;
    const chosenIdx = Math.floor(Math.random() * WHEEL_SEGMENTS.length);
    const segAngle = 360 / WHEEL_SEGMENTS.length;
    // Land pointer (top = 0deg) in the middle of chosenIdx
    const targetMod = (360 - (chosenIdx * segAngle + segAngle / 2) + 360) % 360;
    const curMod = ((wheelAngle % 360) + 360) % 360;
    const delta = (targetMod - curMod + 360) % 360;
    wheelAngle += 360 * 5 + delta;

    renderIslandView();

    setTimeout(() => {
      wheelSpinning = false;
      const prize = WHEEL_SEGMENTS[chosenIdx];
      lastWheelResult = `🎉 ยินดีด้วย! คุณหมุนได้ ${prize.label}!`;
      rewardPlayer({
        dust: prize.dust || 0,
        tokens: prize.tokens || 0,
        exp: prize.exp || 0,
        clawTicket: prize.clawTicket || 0,
        reason: `🎡 Lucky Wheel: ${prize.label}`
      });
      toast(lastWheelResult, prize.isJackpot ? "success" : "info");
      renderIslandView();
    }, 3600);
  }

  /* ==================== CLAW MACHINE LOGIC ==================== */
  function dropClaw() {
    if (clawDropping) return;
    const useTicket = (state.clawTickets || 0) > 0;
    if (useTicket) {
      state.clawTickets -= 1;
      saveState();
    } else if (!spendDust(25, "🕹️ เล่นตู้คีบตุ๊กตา")) {
      return;
    }

    clawDropping = true;
    clawGrabbedIcon = "";
    lastClawMsg = "⬇️ กำลังหย่อนขาคีบ...";
    renderIslandView();

    setTimeout(() => {
      const success = Math.random() < 0.72;
      if (success) {
        const idx = Math.min(CLAW_PLUSHIES.length - 1, Math.floor((clawX / 100) * CLAW_PLUSHIES.length));
        const plush = Math.random() < 0.65 ? CLAW_PLUSHIES[idx] : CLAW_PLUSHIES[Math.floor(Math.random() * CLAW_PLUSHIES.length)];
        clawGrabbedIcon = plush.icon;
        state.plushiesOwned[plush.id] = (state.plushiesOwned[plush.id] || 0) + 1;
        saveState();
        rewardPlayer({
          dust: plush.dust || 0,
          tokens: plush.tokens || 0,
          exp: 25,
          reason: `🕹️ คีบได้ ${plush.name}!`
        });
        lastClawMsg = `🎉 คีบติดแล้ว!! ได้ ${plush.icon} ${plush.name} (+${plush.dust || 0} ✧${plush.tokens ? ` · +${plush.tokens} ✦` : ""})!`;
        toast(lastClawMsg, "success");
      } else {
        clawGrabbedIcon = "";
        rewardPlayer({ dust: 10, reason: "🕹️ โบนัสปลอบใจตู้คีบ" });
        lastClawMsg = "😅 หลุดมือนิดเดียว! รับโบนัสปลอบใจ +10 ✧ ลองขยับขาคีบใหม่อีกทีนะ!";
      }
      clawDropping = false;
      renderIslandView();
    }, 1250);
  }

  /* ==================== SCRATCH CARD LOGIC ==================== */
  function buyScratchCard() {
    if (!spendDust(25, "🎫 ซื้อบัตรขูดลุ้นโชค")) return;

    const totalW = SCRATCH_SYMBOLS.reduce((s, x) => s + x.weight, 0);
    const pickSym = () => {
      let r = Math.random() * totalW;
      for (const s of SCRATCH_SYMBOLS) {
        r -= s.weight;
        if (r <= 0) return s.sym;
      }
      return "🍀";
    };

    const cells = Array.from({ length: 9 }, () => ({ sym: pickSym(), revealed: false }));
    // 55% chance to ensure at least one winning triple for fun pacing!
    if (Math.random() < 0.55) {
      const winSym = pickSym();
      const idxs = [0, 1, 2, 3, 4, 5, 6, 7, 8].sort(() => Math.random() - 0.5).slice(0, 3);
      idxs.forEach((i) => {
        cells[i].sym = winSym;
      });
    }

    scratchCard = { cells, resolved: false, prizeText: "" };
    renderIslandView();
  }

  function revealScratchCell(idx) {
    if (!scratchCard || scratchCard.resolved) return;
    if (idx === "all") {
      scratchCard.cells.forEach((c) => {
        c.revealed = true;
      });
    } else if (scratchCard.cells[idx]) {
      scratchCard.cells[idx].revealed = true;
    }

    const allOpen = scratchCard.cells.every((c) => c.revealed);
    if (allOpen && !scratchCard.resolved) {
      scratchCard.resolved = true;
      const counts = {};
      scratchCard.cells.forEach((c) => {
        counts[c.sym] = (counts[c.sym] || 0) + 1;
      });
      // Find best triple match
      let bestWin = null;
      for (const s of SCRATCH_SYMBOLS) {
        if ((counts[s.sym] || 0) >= 3) {
          bestWin = s;
          break;
        }
      }
      if (bestWin) {
        scratchCard.prizeText = `🎉 ชนะแล้ว! เรียง ${bestWin.sym}${bestWin.sym}${bestWin.sym} รับ ${bestWin.name}!`;
        rewardPlayer({
          dust: bestWin.dust || 0,
          tokens: bestWin.tokens || 0,
          clawTicket: bestWin.clawTicket || 0,
          reason: `🎫 บัตรขูด: ${bestWin.name}`
        });
        toast(scratchCard.prizeText, "success");
      } else {
        scratchCard.prizeText = "😅 ยังไม่ครบ 3 ช่องเหมือน — รับโบนัสปลอบใจ +8 ✧!";
        rewardPlayer({ dust: 8, reason: "🎫 โบนัสปลอบใจบัตรขูด" });
      }
    }
    renderIslandView();
  }

  /* ==================== RENDERERS ==================== */
  function renderFishingSubtab() {
    const spot = FISHING_SPOTS.find((s) => s.id === selectedSpotId) || FISHING_SPOTS[0];
    const caughtUnique = Object.keys(state.fishCaught).length;
    const bagValue = state.fishBag.reduce((sum, b) => sum + (FISH_DEX.find((f) => f.id === b.fishId)?.price || 0), 0);

    const aquariumHtml = state.aquarium.length
      ? state.aquarium
          .map((fid, i) => {
            const f = FISH_DEX.find((x) => x.id === fid);
            if (!f) return "";
            const top = 16 + ((i * 19) % 66);
            const dur = 6 + (i % 5) * 2.2;
            const rev = i % 2 === 1 ? "is-rev" : "";
            return `<span class="ic-swim-fish ${rev}" style="top:${top}%;animation-duration:${dur}s;animation-delay:-${i * 1.1}s;" title="${escapeHtml(f.name)}">${f.icon}</span>`;
          })
          .join("")
      : `<div class="ic-tank-empty">🐟 ตู้ปลายังว่างอยู่ — ลองโยนเบ็ดตกปลาตัวแรกเลย!</div>`;

    return `
      <div class="ic-two-col">
        <!-- Left: Fishing Pond & Timing Minigame -->
        <article class="bento-card">
          <div class="rm-panel-head">
            <strong>🎣 เลือกบ่อตกปลา</strong>
            <span class="count-pill">จับแล้ว ${state.totalFishCaught} ตัว</span>
          </div>
          <div class="cg-chip-group" style="margin-bottom:12px;">
            ${FISHING_SPOTS.map(
              (s) =>
                `<button type="button" class="pill-chip ${s.id === selectedSpotId ? "is-active" : ""}" data-ic-spot="${s.id}" ${fishPhase === "biting" ? "disabled" : ""}>${s.name}${s.cost ? ` (-${s.cost} ✧)` : " (ฟรี)"}</button>`
            ).join("")}
          </div>

          <div class="ic-pond-stage" style="background:${spot.bg};">
            <div class="ic-pond-sky-label">${spot.name} · ${spot.desc}</div>
            <div class="ic-bobber ${fishPhase === "biting" ? "is-biting" : ""}">
              ${fishPhase === "biting" ? "❗🎣" : "🎣"}
            </div>
            ${
              lastCatch
                ? `<div class="ic-catch-toast is-${lastCatch.fish.rarity.toLowerCase()}">
                    <span>${lastCatch.fish.icon}</span>
                    <div>
                      <strong>${lastCatch.isPerfect ? "🌟 PERFECT! " : ""}${escapeHtml(lastCatch.fish.name)} [${lastCatch.fish.rarity}]</strong>
                      <small>มูลค่า ${lastCatch.fish.price} ✧${lastCatch.bonusDust ? ` (+${lastCatch.bonusDust} ✧ โบนัส!)` : ""}</small>
                    </div>
                  </div>`
                : ""
            }
          </div>

          ${
            fishPhase === "biting"
              ? `<div class="ic-timing-wrap">
                  <div class="ic-timing-track">
                    <div class="ic-timing-good"></div>
                    <div class="ic-timing-perfect"></div>
                    <div class="ic-timing-cursor" id="ic-fish-cursor" style="left:${barPos}%;"></div>
                  </div>
                  <button type="button" class="btn-pill btn-gacha-gold btn-full pet-evo-pulse" id="ic-fish-reel-btn">⚡ ดึงเบ็ดตอนนี้เลย!! (กดตรงกลางได้ PERFECT)</button>
                </div>`
              : `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;">
                  <button type="button" class="btn-pill btn-gacha-violet" id="ic-fish-cast-btn">🎣 โยนเบ็ดตกปลา${spot.cost ? ` (-${spot.cost} ✧)` : " (ฟรี!)"}</button>
                  <button type="button" class="btn-pill btn-lime" id="ic-fish-sell-btn" ${state.fishBag.length === 0 ? "disabled" : ""}>💰 ขายปลาในถัง ${state.fishBag.length} ตัว (+${bagValue.toLocaleString()} ✧)</button>
                </div>`
          }
        </article>

        <!-- Right: Live Animated Personal Aquarium -->
        <article class="bento-card">
          <div class="rm-panel-head">
            <strong>🐠 ตู้ปลาส่วนตัว (Live Aquarium)</strong>
            <span class="count-pill">${state.aquarium.length}/10 ตัว</span>
          </div>
          <div class="ic-aquarium-tank">
            <div class="ic-tank-bubbles" aria-hidden="true"><span></span><span></span><span></span><span></span></div>
            ${aquariumHtml}
            <div class="ic-tank-sand" aria-hidden="true">🌿 🪨 🪸 🐚 🌿</div>
          </div>

          <div class="rm-panel-head" style="margin-top:14px;">
            <strong>📖 สมุดสะสมปลา (กดเพื่อปล่อย/นำออกจากตู้)</strong>
            <span class="count-pill">${caughtUnique}/${FISH_DEX.length} ชนิด</span>
          </div>
          <div class="ic-fish-dex-grid">
            ${FISH_DEX.map((f) => {
              const cnt = state.fishCaught[f.id] || 0;
              const inTank = state.aquarium.includes(f.id);
              return `
                <button type="button" class="ic-fish-dex-card is-${f.rarity.toLowerCase()} ${cnt ? "is-caught" : "is-locked"} ${inTank ? "is-in-tank" : ""}" data-ic-tank-fish="${f.id}" ${cnt ? "" : "disabled"}>
                  <span class="ic-fish-ico">${cnt ? f.icon : "❓"}</span>
                  <strong>${cnt ? escapeHtml(f.name) : "???"}</strong>
                  <small>${cnt ? `${f.rarity} · ×${cnt}${inTank ? " · 🐠 ในตู้" : ""}` : `${f.rarity} · ${f.price} ✧`}</small>
                </button>
              `;
            }).join("")}
          </div>
        </article>
      </div>
    `;
  }

  function renderWheelSubtab() {
    const isFree = state.lastFreeWheelDate !== todayStr();
    const bal = getDust();
    const segAngle = 360 / WHEEL_SEGMENTS.length;
    const gradStops = WHEEL_SEGMENTS.map((s, i) => `${s.color} ${i * segAngle}deg ${(i + 1) * segAngle}deg`).join(", ");

    return `
      <div class="ic-two-col">
        <article class="bento-card" style="display:flex;flex-direction:column;align-items:center;gap:14px;">
          <div class="rm-panel-head" style="width:100%;">
            <strong>🎡 วงล้อแจ็กพอตงานวัด (Lucky Wheel)</strong>
            <span class="count-pill">หมุนไปแล้ว ${state.totalSpins || 0} ครั้ง</span>
          </div>

          <div class="ic-wheel-stage">
            <div class="ic-wheel-pointer">▼</div>
            <div class="ic-wheel-disc" style="background:conic-gradient(${gradStops});transform:rotate(${wheelAngle}deg);">
              ${WHEEL_SEGMENTS.map((s, i) => {
                const mid = i * segAngle + segAngle / 2;
                return `<span class="ic-wheel-label" style="transform:rotate(${mid}deg) translateY(-92px);">${escapeHtml(s.label)}</span>`;
              }).join("")}
              <div class="ic-wheel-hub">★</div>
            </div>
          </div>

          ${lastWheelResult ? `<div class="pet-speech-bubble" style="text-align:center;">${escapeHtml(lastWheelResult)}</div>` : ""}

          <button type="button" class="btn-pill btn-gacha-gold" id="ic-wheel-spin-btn" ${wheelSpinning || (!isFree && bal < 30) ? "disabled" : ""}>
            ${wheelSpinning ? "🎡 กำลังหมุนวงล้อ..." : isFree ? "🎁 หมุนฟรีประจำวัน! (ฟรี)" : "🎡 หมุนวงล้อแจ็กพอต (-30 ✧)"}
          </button>
        </article>

        <article class="bento-card">
          <div class="rm-panel-head">
            <strong>🎁 รางวัลบนวงล้อทั้ง 8 ช่อง</strong>
          </div>
          <div class="ic-prize-list">
            ${WHEEL_SEGMENTS.map(
              (s) =>
                `<div class="ic-prize-row"><span class="ic-prize-dot" style="background:${s.color};"></span><strong>${escapeHtml(s.label)}</strong><span class="quiet-meta">12.5%</span></div>`
            ).join("")}
          </div>
        </article>
      </div>
    `;
  }

  function renderClawSubtab() {
    const bal = getDust();
    const tickets = state.clawTickets || 0;
    const ownedUnique = Object.keys(state.plushiesOwned).length;

    return `
      <div class="ic-two-col">
        <article class="bento-card">
          <div class="rm-panel-head">
            <strong>🕹️ ตู้คีบตุ๊กตางานวัด (Claw Machine)</strong>
            <span class="count-pill">🎟️ ตั๋วคีบฟรี: ${tickets}</span>
          </div>

          <div class="ic-claw-cabinet">
            <div class="ic-claw-rail"></div>
            <div class="ic-claw-arm ${clawDropping ? "is-dropping" : ""}" style="left:${clawX}%;">
              <div class="ic-claw-cable"></div>
              <div class="ic-claw-head">🪝${clawGrabbedIcon ? `<span class="ic-claw-prize">${clawGrabbedIcon}</span>` : ""}</div>
            </div>
            <div class="ic-claw-floor">
              ${CLAW_PLUSHIES.map(
                (p, idx) =>
                  `<button type="button" class="ic-claw-doll" data-ic-claw-pos="${Math.round(10 + idx * 11.4)}" title="คลิกเพื่อเลื่อนขาคีบมาตรง ${escapeHtml(p.name)}">${p.icon}</button>`
              ).join("")}
            </div>
          </div>

          ${lastClawMsg ? `<div class="pet-speech-bubble" style="margin-top:10px;">${escapeHtml(lastClawMsg)}</div>` : ""}

          <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:12px;">
            <button type="button" class="btn-pill btn-outline btn-sm" id="ic-claw-left" ${clawDropping ? "disabled" : ""}>⬅️ เลื่อนซ้าย</button>
            <button type="button" class="btn-pill btn-gacha-gold" id="ic-claw-drop" ${clawDropping || (tickets === 0 && bal < 25) ? "disabled" : ""}>
              ${clawDropping ? "🪝 กำลังคีบ..." : tickets > 0 ? "⬇️ หย่อนขาคีบ (ใช้ 🎟️ ตั๋วฟรี!)" : "⬇️ หย่อนขาคีบ (-25 ✧)"}
            </button>
            <button type="button" class="btn-pill btn-outline btn-sm" id="ic-claw-right" ${clawDropping ? "disabled" : ""}>เลื่อนขวา ➡️</button>
          </div>
        </article>

        <article class="bento-card">
          <div class="rm-panel-head">
            <strong>🧸 หิ้งสะสมตุ๊กตาที่คีบได้</strong>
            <span class="count-pill">${ownedUnique}/${CLAW_PLUSHIES.length} แบบ</span>
          </div>
          <div class="ic-fish-dex-grid">
            ${CLAW_PLUSHIES.map((p) => {
              const cnt = state.plushiesOwned[p.id] || 0;
              return `
                <div class="ic-fish-dex-card ${cnt ? "is-caught is-sr" : "is-locked"}">
                  <span class="ic-fish-ico">${p.icon}</span>
                  <strong>${escapeHtml(p.name)}</strong>
                  <small>${cnt ? `มีแล้ว ×${cnt}` : `รางวัล ${p.dust} ✧${p.tokens ? ` + ${p.tokens} ✦` : ""}`}</small>
                </div>
              `;
            }).join("")}
          </div>
        </article>
      </div>
    `;
  }

  function renderScratchSubtab() {
    const bal = getDust();
    return `
      <div class="ic-two-col">
        <article class="bento-card" style="display:flex;flex-direction:column;align-items:center;gap:12px;">
          <div class="rm-panel-head" style="width:100%;">
            <strong>🎫 บัตรขูดลุ้นโชค (3×3 Scratch Card)</strong>
            <span class="count-pill">25 ✧ / ใบ</span>
          </div>

          ${
            scratchCard
              ? `<div class="ic-scratch-grid">
                  ${scratchCard.cells
                    .map(
                      (c, i) =>
                        `<button type="button" class="ic-scratch-cell ${c.revealed ? "is-open" : ""}" data-ic-scratch="${i}" ${c.revealed ? "disabled" : ""}>
                          ${c.revealed ? `<span>${c.sym}</span>` : `<span>?</span>`}
                        </button>`
                    )
                    .join("")}
                </div>
                ${scratchCard.prizeText ? `<div class="pet-speech-bubble" style="text-align:center;">${escapeHtml(scratchCard.prizeText)}</div>` : ""}
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  ${
                    !scratchCard.resolved
                      ? `<button type="button" class="btn-pill btn-gacha-violet btn-sm" id="ic-scratch-all">✨ ขูดทั้งหมดทีเดียว</button>`
                      : `<button type="button" class="btn-pill btn-gacha-gold" id="ic-scratch-buy" ${bal < 25 ? "disabled" : ""}>🎫 ซื้อใบใหม่ (-25 ✧)</button>`
                  }
                </div>`
              : `<div style="text-align:center;padding:24px 10px;">
                  <div style="font-size:3rem;margin-bottom:8px;">🎫✨</div>
                  <p class="view-subtitle" style="margin:0 0 14px;">ขูดให้เจอสัญลักษณ์เหมือนกัน <strong>3 ช่อง</strong> รับสูงสุด <strong>+450 ✧</strong> หรือ <strong>+4 เหรียญกาชา!</strong></p>
                  <button type="button" class="btn-pill btn-gacha-gold" id="ic-scratch-buy" ${bal < 25 ? "disabled" : ""}>🎫 ซื้อบัตรขูด (-25 ✧)</button>
                </div>`
          }
        </article>

        <article class="bento-card">
          <div class="rm-panel-head"><strong>🏆 ตารางรางวัลบัตรขูด (เรียงครบ 3 ช่อง)</strong></div>
          <div class="ic-prize-list">
            ${SCRATCH_SYMBOLS.map(
              (s) => `<div class="ic-prize-row"><span style="font-size:1.2rem;">${s.sym}${s.sym}${s.sym}</span><strong>${escapeHtml(s.name)}</strong></div>`
            ).join("")}
          </div>
        </article>
      </div>
    `;
  }

  function renderIslandView() {
    const root = document.getElementById("island-root");
    if (!root) return;
    const bal = getDust();

    const bodyHtml =
      activeSubtab === "wheel"
        ? renderWheelSubtab()
        : activeSubtab === "claw"
        ? renderClawSubtab()
        : activeSubtab === "scratch"
        ? renderScratchSubtab()
        : renderFishingSubtab();

    root.innerHTML = `
      <div class="view-header">
        <div>
          <h1 class="view-title">🏝️ Fishing &amp; Carnival Island</h1>
          <p class="view-subtitle">ตกปลาสะสมลงตู้ปลาส่วนตัว หมุนวงล้อแจ็กพอต คีบตุ๊กตา และขูดบัตรลุ้น Stardust &amp; เหรียญกาชา!</p>
        </div>
        <div class="cg-top-controls">
          <button type="button" class="pill-chip ${activeSubtab === "fishing" ? "is-active" : ""}" data-ic-tab="fishing">🎣 ตกปลา &amp; ตู้ปลา</button>
          <button type="button" class="pill-chip ${activeSubtab === "wheel" ? "is-active" : ""}" data-ic-tab="wheel">🎡 วงล้อแจ็กพอต</button>
          <button type="button" class="pill-chip ${activeSubtab === "claw" ? "is-active" : ""}" data-ic-tab="claw">🕹️ ตู้คีบตุ๊กตา</button>
          <button type="button" class="pill-chip ${activeSubtab === "scratch" ? "is-active" : ""}" data-ic-tab="scratch">🎫 บัตรขูด</button>
          <span class="cg-dust-wallet-pill">✧ ${bal.toLocaleString()}</span>
        </div>
      </div>
      ${bodyHtml}
    `;

    root.querySelectorAll("[data-ic-tab]").forEach((b) =>
      b.addEventListener("click", () => {
        stopBarLoop();
        fishPhase = "idle";
        activeSubtab = b.dataset.icTab;
        renderIslandView();
      })
    );

    // Fishing bindings
    root.querySelectorAll("[data-ic-spot]").forEach((b) =>
      b.addEventListener("click", () => {
        selectedSpotId = b.dataset.icSpot;
        renderIslandView();
      })
    );
    root.querySelector("#ic-fish-cast-btn")?.addEventListener("click", startFishingCast);
    root.querySelector("#ic-fish-reel-btn")?.addEventListener("click", reelInFish);
    root.querySelector("#ic-fish-sell-btn")?.addEventListener("click", sellAllBagFish);
    root.querySelectorAll("[data-ic-tank-fish]").forEach((b) =>
      b.addEventListener("click", () => toggleFishInAquarium(b.dataset.icTankFish))
    );

    // Wheel bindings
    root.querySelector("#ic-wheel-spin-btn")?.addEventListener("click", spinLuckyWheel);

    // Claw bindings
    root.querySelector("#ic-claw-left")?.addEventListener("click", () => {
      clawX = Math.max(10, clawX - 12);
      renderIslandView();
    });
    root.querySelector("#ic-claw-right")?.addEventListener("click", () => {
      clawX = Math.min(90, clawX + 12);
      renderIslandView();
    });
    root.querySelectorAll("[data-ic-claw-pos]").forEach((b) =>
      b.addEventListener("click", () => {
        if (clawDropping) return;
        clawX = Number(b.dataset.icClawPos) || 50;
        renderIslandView();
      })
    );
    root.querySelector("#ic-claw-drop")?.addEventListener("click", dropClaw);

    // Scratch bindings
    root.querySelector("#ic-scratch-buy")?.addEventListener("click", buyScratchCard);
    root.querySelector("#ic-scratch-all")?.addEventListener("click", () => revealScratchCell("all"));
    root.querySelectorAll("[data-ic-scratch]").forEach((b) =>
      b.addEventListener("click", () => revealScratchCell(Number(b.dataset.icScratch)))
    );
  }

  window.addEventListener("myhaven:walletchange", () => {
    if (document.getElementById("view-island")?.classList.contains("is-active")) {
      renderIslandView();
    }
  });

  window.MyHavenIsland = {
    render: renderIslandView
  };

  document.addEventListener("DOMContentLoaded", renderIslandView);
})();
