/**
 * MyHaven — Fishing & Carnival Island v2 (Deluxe UX/UI & Systems)
 * ----------------------------------------------------------------
 * 1. Cozy Fishing & Live Animated Personal Aquarium:
 *    - 3 Illustrated Scenic Spots (Sakura Pond, Deep Ocean, Cosmic Sea)
 *    - Timing Bar Minigame (Spacebar supported) + PERFECT Streak Multiplier
 *    - 5-Level Fishing Rod Upgrades (wider sweet spot, rarer fish, higher sell price)
 *    - Fish Weight (kg) & King Size (1.8x value)
 *    - Live Aquarium with swaying kelp, caustics, clickable fish & Passive Stardust Income!
 * 2. Neon Carnival Lucky Wheel:
 *    - 16 blinking LED rim bulbs, 8 segments, Daily Free Spin, & 5-Spin 2x FEVER Boost!
 * 3. Arcade Claw Machine:
 *    - Neon marquee cabinet, smooth live claw movement (Arrow keys + Space),
 *      4-Play SUPER GRIP 100% guarantee, & 8 Collectible Plushies!
 * 4. Metallic Scratch Cards:
 *    - Classic Gold Card (25 ✧) & VIP Diamond Card (75 ✧, 3x Prizes up to +1,500 ✧ / +12 ✦)!
 */
(function () {
  const { storage, escapeHtml, toast } = window.MyHaven;

  const STORAGE_KEY = "myhaven_island_carnival_v1";

  const ROD_LEVELS = [
    { lv: 1, name: "คันเบ็ดไม้ไผ่", icon: "🎋", cost: 0, sweetWidth: 20, rareBonus: 1.0, priceMult: 1.0 },
    { lv: 2, name: "คันเบ็ดคาร์บอนโปร", icon: "🎣", cost: 120, sweetWidth: 24, rareBonus: 1.35, priceMult: 1.15 },
    { lv: 3, name: "คันเบ็ดทองคำ", icon: "✨", cost: 280, sweetWidth: 28, rareBonus: 1.75, priceMult: 1.35 },
    { lv: 4, name: "คันเบ็ดดาราจักร", icon: "🌌", cost: 520, sweetWidth: 32, rareBonus: 2.3, priceMult: 1.6 },
    { lv: 5, name: "คันเบ็ดเทพโพไซดอน", icon: "🔱", cost: 900, sweetWidth: 38, rareBonus: 3.2, priceMult: 2.0 }
  ];

  const FISHING_SPOTS = [
    {
      id: "sakura",
      name: "🌸 บึงซากุระ",
      cost: 0,
      rareMult: 1,
      desc: "ตกฟรีชิลๆ · ปลาสวยงาม & ปลาคราฟทอง",
      speed: 1.45
    },
    {
      id: "deep",
      name: "🌊 ทะเลลึก",
      cost: 15,
      rareMult: 2.2,
      desc: "-15 ✧ / ครั้ง · โอกาสปลา SR/SSR ×2.2!",
      speed: 1.85
    },
    {
      id: "cosmic",
      name: "🌌 ทะเลดวงดาว",
      cost: 40,
      rareMult: 4.5,
      desc: "-40 ✧ / ครั้ง · แหล่งปลา MYTHIC & วาฬดารา!",
      speed: 2.25
    }
  ];

  const FISH_DEX = [
    { id: "goldfish", name: "ปลาทองซากุระ", icon: "🐠", rarity: "N", price: 14, minKg: 0.2, maxKg: 1.1, tankRate: 1, spots: ["sakura", "deep"] },
    { id: "guppy", name: "ปลาหางนกยูงสีรุ้ง", icon: "🐟", rarity: "N", price: 12, minKg: 0.1, maxKg: 0.6, tankRate: 1, spots: ["sakura"] },
    { id: "shrimp", name: "กุ้งคริสตัล", icon: "🦐", rarity: "N", price: 16, minKg: 0.2, maxKg: 0.9, tankRate: 1, spots: ["sakura", "deep"] },
    { id: "crab", name: "ปูเสฉวนเปลือกมุก", icon: "🦀", rarity: "N", price: 18, minKg: 0.5, maxKg: 2.2, tankRate: 1, spots: ["sakura", "deep"] },
    { id: "puffer", name: "ปลาปักเป้าแก้มป่อง", icon: "🐡", rarity: "R", price: 34, minKg: 1.0, maxKg: 4.5, tankRate: 2, spots: ["sakura", "deep", "cosmic"] },
    { id: "squid", name: "หมึกเรืองแสง", icon: "🦑", rarity: "R", price: 40, minKg: 1.5, maxKg: 6.0, tankRate: 2, spots: ["deep", "cosmic"] },
    { id: "octopus", name: "หมึกยักษ์สายรุ้ง", icon: "🐙", rarity: "R", price: 44, minKg: 2.0, maxKg: 9.0, tankRate: 2, spots: ["deep", "cosmic"] },
    { id: "turtle", name: "เต่าทะเลมรกต", icon: "🐢", rarity: "R", price: 48, minKg: 4.0, maxKg: 18.0, tankRate: 3, spots: ["sakura", "deep"] },
    { id: "koi", name: "ปลาคราฟทองนำโชค", icon: "🎏", rarity: "SR", price: 90, minKg: 3.0, maxKg: 12.0, tankRate: 5, spots: ["sakura", "deep", "cosmic"] },
    { id: "dolphin", name: "โลมาสีชมพู", icon: "🐬", rarity: "SR", price: 100, minKg: 35.0, maxKg: 120.0, tankRate: 5, spots: ["deep", "cosmic"] },
    { id: "shark", name: "ฉลามคริสตัล", icon: "🦈", rarity: "SR", price: 115, minKg: 80.0, maxKg: 340.0, tankRate: 6, spots: ["deep", "cosmic"] },
    { id: "jelly", name: "แมงกะพรุนกาแล็กซี", icon: "🪼", rarity: "SR", price: 120, minKg: 1.2, maxKg: 5.5, tankRate: 6, spots: ["cosmic"] },
    { id: "whale", name: "วาฬสีน้ำเงินยักษ์", icon: "🐋", rarity: "SSR", price: 200, minKg: 400.0, maxKg: 1800.0, tankRate: 10, spots: ["deep", "cosmic"] },
    { id: "seadragon", name: "มังกรสมุทรสีทอง", icon: "🐉", rarity: "SSR", price: 250, minKg: 120.0, maxKg: 680.0, tankRate: 12, spots: ["deep", "cosmic"] },
    { id: "starwhale", name: "วาฬดาราจักรนิรันดร์", icon: "🌌", rarity: "MYTHIC", price: 380, minKg: 900.0, maxKg: 4200.0, tankRate: 18, spots: ["cosmic"] },
    { id: "seaking", name: "เจ้าทะเลแห่งแกรนด์ไลน์", icon: "👑", rarity: "MYTHIC", price: 450, minKg: 1500.0, maxKg: 7500.0, tankRate: 22, spots: ["cosmic"] }
  ];

  const WHEEL_SEGMENTS = [
    { label: "+30 ✧", color: "#38bdf8", dust: 30 },
    { label: "✦ +1 เหรียญ", color: "#a855f7", tokens: 1 },
    { label: "+70 ✧", color: "#34d399", dust: 70 },
    { label: "🎟️ ตั๋วคีบฟรี", color: "#f472b6", clawTicket: 1 },
    { label: "+160 ✧", color: "#fb923c", dust: 160 },
    { label: "🍬 +90 EXP", color: "#60a5fa", exp: 90 },
    { label: "✦ +3 เหรียญ", color: "#7c3aed", tokens: 3 },
    { label: "👑 +500 ✧", color: "#facc15", dust: 500, isJackpot: true }
  ];

  const CLAW_PLUSHIES = [
    { id: "bear", icon: "🧸", name: "หมีน้ำผึ้ง", dust: 38, rarity: "N" },
    { id: "bunny", icon: "🐰", name: "กระต่ายโมจิ", dust: 42, rarity: "N" },
    { id: "dino", icon: "🦖", name: "ไดโนน้อย", dust: 48, rarity: "R" },
    { id: "cat", icon: "🐱", name: "แมวกวักทอง", dust: 58, rarity: "R" },
    { id: "alien", icon: "👾", name: "เอเลี่ยนอาร์เคด", dust: 70, rarity: "SR" },
    { id: "unicorn", icon: "🦄", name: "ยูนิคอร์นรุ้ง", dust: 85, rarity: "SR" },
    { id: "crown", icon: "👑", name: "แคปซูลมงกุฎ", tokens: 2, dust: 90, rarity: "SSR" },
    { id: "dragon", icon: "🐲", name: "มังกรเทพงานวัด", tokens: 3, dust: 140, rarity: "SSR" }
  ];

  const SCRATCH_SYMBOLS = [
    { sym: "👑", name: "JACKPOT", dust: 450, weight: 6 },
    { sym: "✦", name: "เหรียญกาชา", tokens: 4, weight: 10 },
    { sym: "💎", name: "เพชรประกาย", dust: 180, weight: 18 },
    { sym: "🐟", name: "ปลาทอง + ตั๋วคีบ", dust: 90, clawTicket: 1, weight: 24 },
    { sym: "⭐", name: "ดาวนำโชค", dust: 55, weight: 32 },
    { sym: "🍀", name: "ใบโคลเวอร์", dust: 40, weight: 36 }
  ];

  function loadState() {
    const def = {
      rodLevel: 1,
      fishCaught: {},
      fishBestKg: {},
      fishBag: [],
      aquarium: [],
      lastTankClaimAt: Date.now(),
      totalFishCaught: 0,
      perfectStreak: 0,
      lastFreeWheelDate: "",
      wheelFeverCount: 0,
      clawTickets: 2,
      clawPity: 0,
      plushiesOwned: {},
      totalSpins: 0,
      sfxEnabled: true
    };
    const saved = storage.get(STORAGE_KEY, null);
    if (!saved || typeof saved !== "object") return def;
    return {
      ...def,
      ...saved,
      fishCaught: { ...(saved.fishCaught || {}) },
      fishBestKg: { ...(saved.fishBestKg || {}) },
      fishBag: Array.isArray(saved.fishBag) ? saved.fishBag : [],
      aquarium: Array.isArray(saved.aquarium) ? saved.aquarium.slice(0, 10) : [],
      plushiesOwned: { ...(saved.plushiesOwned || {}) }
    };
  }

  let state = loadState();
  let activeSubtab = "insaniquarium"; // insaniquarium | fishing | wheel | claw | scratch
  let selectedSpotId = "sakura";

  // Fishing transient
  let fishPhase = "idle"; // idle | biting
  let barPos = 50;
  let barDir = 1;
  let barRaf = null;
  let lastCatch = null;

  // Wheel transient
  let wheelAngle = 0;
  let wheelSpinning = false;
  let lastWheelResult = "";

  // Claw transient
  let clawX = 50;
  let clawDropping = false;
  let clawGrabbedIcon = "";
  let lastClawMsg = "";

  // Scratch transient
  let scratchTier = "classic"; // classic (25) | vip (75)
  let scratchCard = null;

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

  function playIslandSfx(kind) {
    if (!state.sfxEnabled) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!window.__myhavenIslandAudio) window.__myhavenIslandAudio = new Ctx();
      const ctx = window.__myhavenIslandAudio;
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      const now = ctx.currentTime;

      const beep = (freq, dur, delay = 0, type = "sine", vol = 0.09) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now + delay);
        g.gain.setValueAtTime(0.001, now + delay);
        g.gain.linearRampToValueAtTime(vol, now + delay + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + delay);
        osc.stop(now + delay + dur + 0.02);
      };

      if (kind === "cast") {
        beep(360, 0.12, 0, "triangle");
        beep(520, 0.14, 0.09, "sine");
      } else if (kind === "perfect" || kind === "jackpot") {
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => beep(f, 0.25, i * 0.06, "triangle", 0.11));
      } else if (kind === "catch") {
        beep(440, 0.12, 0, "triangle");
        beep(659.25, 0.18, 0.08, "triangle");
      } else if (kind === "scratch" || kind === "tick") {
        beep(680 + Math.random() * 180, 0.05, 0, "square", 0.04);
      } else if (kind === "claw") {
        beep(240, 0.15, 0, "sawtooth", 0.05);
        beep(320, 0.15, 0.14, "sawtooth", 0.05);
      } else if (kind === "coin") {
        beep(987.77, 0.09, 0, "sine", 0.09);
        beep(1318.5, 0.2, 0.07, "sine", 0.09);
      }
    } catch {
      // ignore
    }
  }

  function todayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  }

  function getRodMeta() {
    return ROD_LEVELS.find((r) => r.lv === (state.rodLevel || 1)) || ROD_LEVELS[0];
  }

  function getAquariumPendingDust() {
    if (!state.aquarium.length) return { pending: 0, perMin: 0 };
    const perMin = state.aquarium.reduce((s, fid) => s + (FISH_DEX.find((f) => f.id === fid)?.tankRate || 1), 0);
    const elapsedMin = Math.max(0, (Date.now() - (state.lastTankClaimAt || Date.now())) / 60000);
    const pending = Math.min(400, Math.floor(elapsedMin * perMin));
    return { pending, perMin };
  }

  /* ==================== FISHING & AQUARIUM LOGIC ==================== */
  function stopBarLoop() {
    if (barRaf) {
      cancelAnimationFrame(barRaf);
      barRaf = null;
    }
  }

  function upgradeRod() {
    const curLv = state.rodLevel || 1;
    const next = ROD_LEVELS.find((r) => r.lv === curLv + 1);
    if (!next) return;
    if (!spendDust(next.cost, `อัปเกรด ${next.name}`)) return;
    state.rodLevel = next.lv;
    saveState();
    playIslandSfx("perfect");
    toast(`✨ อัปเกรดสำเร็จ! ได้รับ ${next.icon} ${next.name} (Lv.${next.lv})!`, "success");
    renderIslandView();
  }

  function claimAquariumIncome() {
    const { pending } = getAquariumPendingDust();
    if (pending <= 0) {
      toast("ยังไม่มีรายได้จากตู้ปลา รอปลาน้อยว่ายผลิต Stardust สักครู่นะ!", "warn");
      return;
    }
    state.lastTankClaimAt = Date.now();
    saveState();
    playIslandSfx("coin");
    rewardPlayer({ dust: pending, reason: "🐠 รายได้จากตู้ปลาส่วนตัว" });
    toast(`💧 เก็บรายได้จากตู้ปลาส่วนตัว +${pending.toLocaleString()} ✧!`, "success");
    renderIslandView();
  }

  function startFishingCast() {
    if (fishPhase === "biting") return;
    const spot = FISHING_SPOTS.find((s) => s.id === selectedSpotId) || FISHING_SPOTS[0];
    if (spot.cost > 0 && !spendDust(spot.cost, `🎣 ตกปลาที่ ${spot.name}`)) return;

    playIslandSfx("cast");
    fishPhase = "biting";
    barPos = 8;
    barDir = 1;
    lastCatch = null;
    renderIslandView();

    const tick = () => {
      if (fishPhase !== "biting") return;
      barPos += barDir * spot.speed;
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
    const rod = getRodMeta();
    const halfSweet = rod.sweetWidth / 2;
    const distFromCenter = Math.abs(barPos - 50);
    const isPerfect = distFromCenter <= halfSweet;
    const isGood = distFromCenter <= halfSweet + 16;

    if (isPerfect) {
      state.perfectStreak = (state.perfectStreak || 0) + 1;
    } else {
      state.perfectStreak = 0;
    }

    const pool = FISH_DEX.filter((f) => f.spots.includes(spot.id));
    const totalRareMult = spot.rareMult * rod.rareBonus * (isPerfect ? 1.75 : isGood ? 1.15 : 1);
    const weights = {
      N: 52,
      R: 28 * (isGood ? 1.2 : 1),
      SR: 13 * totalRareMult,
      SSR: 4.5 * totalRareMult,
      MYTHIC: 1.6 * totalRareMult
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

    // Weight & King Size roll
    const isKingSize = Math.random() < (isPerfect ? 0.28 : 0.1);
    const rawKg = picked.minKg + Math.random() * (picked.maxKg - picked.minKg) * (isKingSize ? 1.45 : 1);
    const weightKg = Number(rawKg.toFixed(2));
    const sellPrice = Math.round(picked.price * rod.priceMult * (isKingSize ? 1.8 : 1));

    const isNew = !state.fishCaught[picked.id];
    state.fishCaught[picked.id] = (state.fishCaught[picked.id] || 0) + 1;
    if (!state.fishBestKg[picked.id] || weightKg > state.fishBestKg[picked.id]) {
      state.fishBestKg[picked.id] = weightKg;
    }
    state.totalFishCaught += 1;
    state.fishBag.unshift({
      uid: `f_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      fishId: picked.id,
      price: sellPrice,
      weightKg,
      isKingSize
    });
    if (state.aquarium.length < 10 && !state.aquarium.includes(picked.id)) {
      state.aquarium.push(picked.id);
    }

    const streakMult = state.perfectStreak >= 5 ? 1.0 : state.perfectStreak >= 3 ? 0.65 : 0.4;
    const bonusDust = isPerfect ? Math.round(sellPrice * streakMult) : 0;
    if (bonusDust > 0) {
      rewardPlayer({ dust: bonusDust, reason: `🎣 PERFECT ×${state.perfectStreak} ${picked.name}!` });
    }
    saveState();

    playIslandSfx(isPerfect || picked.rarity === "MYTHIC" || picked.rarity === "SSR" ? "perfect" : "catch");
    lastCatch = { fish: picked, isNew, isPerfect, isKingSize, weightKg, sellPrice, bonusDust, streak: state.perfectStreak };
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
      total += Number(b.price) || FISH_DEX.find((x) => x.id === b.fishId)?.price || 12;
    });
    state.fishBag = [];
    saveState();
    playIslandSfx("coin");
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

  function triggerIslandBurstFx(containerEl, isBig = false) {
    if (!containerEl) return;
    const burst = document.createElement("div");
    burst.className = `ic-fx-burst ${isBig ? "is-big" : ""}`;
    const count = isBig ? 24 : 14;
    burst.innerHTML = Array.from({ length: count }, (_, i) => {
      const ang = (360 / count) * i + (i % 3) * 6;
      const dist = (isBig ? 90 : 60) + (i % 4) * 28;
      const sym = i % 3 === 0 ? "✦" : i % 3 === 1 ? "★" : "✨";
      const colors = ["#fde047", "#f472b6", "#38bdf8", "#a855f7", "#34d399"];
      const col = colors[i % colors.length];
      return `<span class="ic-fx-spark" style="--ang:${ang}deg;--dist:${dist}px;color:${col};">${sym}</span>`;
    }).join("");
    containerEl.appendChild(burst);
    setTimeout(() => burst.remove(), 1100);
  }

  /* ==================== LUCKY WHEEL LOGIC ==================== */
  function spinLuckyWheel() {
    if (wheelSpinning) return;
    const isFree = state.lastFreeWheelDate !== todayStr();
    if (!isFree && !spendDust(30, "🎡 หมุนวงล้อแจ็กพอต")) return;

    if (isFree) state.lastFreeWheelDate = todayStr();
    const isFeverSpin = (state.wheelFeverCount || 0) >= 4;
    state.wheelFeverCount = isFeverSpin ? 0 : (state.wheelFeverCount || 0) + 1;
    state.totalSpins = (state.totalSpins || 0) + 1;
    saveState();

    wheelSpinning = true;
    const chosenIdx = Math.floor(Math.random() * WHEEL_SEGMENTS.length);
    const segAngle = 360 / WHEEL_SEGMENTS.length;
    const targetMod = (360 - (chosenIdx * segAngle + segAngle / 2) + 360) % 360;
    const curMod = ((wheelAngle % 360) + 360) % 360;
    const delta = (targetMod - curMod + 360) % 360;
    wheelAngle += 360 * 6 + delta;

    // Animate EXISTING wheel DOM directly so CSS transition plays smoothly!
    const stageEl = document.getElementById("ic-wheel-stage");
    const discEl = document.getElementById("ic-wheel-disc");
    const spinBtn = document.getElementById("ic-wheel-spin-btn");
    if (stageEl) stageEl.classList.add("is-spinning");
    if (spinBtn) {
      spinBtn.disabled = true;
      spinBtn.textContent = "🎡 กำลังหมุนวงล้อ...";
    }
    if (discEl) {
      requestAnimationFrame(() => {
        discEl.style.transform = `rotate(${wheelAngle}deg)`;
      });
    }

    // Realistic decelerating tick SFX
    const tickTimes = [80, 170, 270, 380, 510, 660, 840, 1060, 1320, 1640, 2020, 2480, 2980, 3360];
    tickTimes.forEach((ms) => setTimeout(() => playIslandSfx("tick"), ms));

    setTimeout(() => {
      wheelSpinning = false;
      const prize = WHEEL_SEGMENTS[chosenIdx];
      const mult = isFeverSpin ? 2 : 1;
      const rewardDesc = isFeverSpin ? `🔥 FEVER ×2! ${prize.label} (คูณสอง!)` : prize.label;
      lastWheelResult = `🎉 ยินดีด้วย! คุณหมุนได้ ${rewardDesc}`;
      playIslandSfx(prize.isJackpot || isFeverSpin ? "jackpot" : "coin");
      if (stageEl) {
        stageEl.classList.remove("is-spinning");
        stageEl.classList.add("is-landed");
        triggerIslandBurstFx(stageEl, Boolean(prize.isJackpot || isFeverSpin));
      }
      rewardPlayer({
        dust: (prize.dust || 0) * mult,
        tokens: (prize.tokens || 0) * mult,
        exp: (prize.exp || 0) * mult,
        clawTicket: (prize.clawTicket || 0) * mult,
        reason: `🎡 Lucky Wheel: ${rewardDesc}`
      });
      toast(lastWheelResult, prize.isJackpot || isFeverSpin ? "success" : "info");
      setTimeout(() => renderIslandView(), 850);
    }, 3650);
  }

  function renderPlushieSvg(plushId) {
    if (plushId === "bear") {
      return `<svg class="ic-plush-svg" viewBox="0 0 80 80" aria-hidden="true">
        <defs><radialGradient id="plBear" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#92400e"/></radialGradient></defs>
        <circle cx="22" cy="20" r="10" fill="#b45309" stroke="#78350f" stroke-width="2"/><circle cx="22" cy="20" r="5" fill="#fde68a"/>
        <circle cx="58" cy="20" r="10" fill="#b45309" stroke="#78350f" stroke-width="2"/><circle cx="58" cy="20" r="5" fill="#fde68a"/>
        <ellipse cx="40" cy="56" rx="20" ry="18" fill="url(#plBear)" stroke="#78350f" stroke-width="2"/>
        <ellipse cx="40" cy="58" rx="11" ry="10" fill="#fef3c7" stroke="#d97706" stroke-dasharray="3 2" stroke-width="1.2"/>
        <ellipse cx="22" cy="54" rx="7" ry="10" fill="#b45309" stroke="#78350f" stroke-width="1.8" transform="rotate(20 22 54)"/>
        <ellipse cx="58" cy="54" rx="7" ry="10" fill="#b45309" stroke="#78350f" stroke-width="1.8" transform="rotate(-20 58 54)"/>
        <circle cx="40" cy="34" r="19" fill="url(#plBear)" stroke="#78350f" stroke-width="2"/>
        <ellipse cx="40" cy="39" rx="8" ry="6" fill="#fef3c7"/>
        <ellipse cx="40" cy="36" rx="3.2" ry="2.2" fill="#451a03"/>
        <circle cx="32" cy="31" r="3" fill="#18181b"/><circle cx="33" cy="30" r="1.1" fill="#fff"/>
        <circle cx="48" cy="31" r="3" fill="#18181b"/><circle cx="49" cy="30" r="1.1" fill="#fff"/>
        <ellipse cx="26" cy="36" rx="3.5" ry="2" fill="#fb7185" opacity="0.65"/>
        <ellipse cx="54" cy="36" rx="3.5" ry="2" fill="#fb7185" opacity="0.65"/>
        <path d="M32 49 L40 53 L48 49 L46 56 L40 53 L34 56 Z" fill="#ef4444" stroke="#991b1b" stroke-width="1.2"/>
      </svg>`;
    }
    if (plushId === "bunny") {
      return `<svg class="ic-plush-svg" viewBox="0 0 80 80" aria-hidden="true">
        <defs><radialGradient id="plBun" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#fdf2f8"/><stop offset="100%" stop-color="#f9a8d4"/></radialGradient></defs>
        <ellipse cx="26" cy="18" rx="6.5" ry="15" fill="url(#plBun)" stroke="#db2777" stroke-width="1.8" transform="rotate(-14 26 18)"/>
        <ellipse cx="26" cy="18" rx="3" ry="10" fill="#fbcfe8" transform="rotate(-14 26 18)"/>
        <ellipse cx="54" cy="18" rx="6.5" ry="15" fill="url(#plBun)" stroke="#db2777" stroke-width="1.8" transform="rotate(14 54 18)"/>
        <ellipse cx="54" cy="18" rx="3" ry="10" fill="#fbcfe8" transform="rotate(14 54 18)"/>
        <ellipse cx="40" cy="58" rx="18" ry="16" fill="url(#plBun)" stroke="#db2777" stroke-width="1.8"/>
        <ellipse cx="40" cy="60" rx="10" ry="9" fill="#ffffff"/>
        <circle cx="40" cy="38" r="18" fill="url(#plBun)" stroke="#db2777" stroke-width="1.8"/>
        <circle cx="33" cy="36" r="3" fill="#18181b"/><circle cx="34" cy="35" r="1.1" fill="#fff"/>
        <circle cx="47" cy="36" r="3" fill="#18181b"/><circle cx="48" cy="35" r="1.1" fill="#fff"/>
        <polygon points="38,40 42,40 40,43" fill="#ec4899"/>
        <ellipse cx="27" cy="41" rx="3.5" ry="2" fill="#f472b6" opacity="0.6"/>
        <ellipse cx="53" cy="41" rx="3.5" ry="2" fill="#f472b6" opacity="0.6"/>
      </svg>`;
    }
    if (plushId === "dino") {
      return `<svg class="ic-plush-svg" viewBox="0 0 80 80" aria-hidden="true">
        <defs><radialGradient id="plDino" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#86efac"/><stop offset="100%" stop-color="#16a34a"/></radialGradient></defs>
        <polygon points="32,12 37,22 27,22" fill="#fde047" stroke="#ca8a04" stroke-width="1.4"/>
        <polygon points="46,10 52,21 41,21" fill="#fde047" stroke="#ca8a04" stroke-width="1.4"/>
        <path d="M54 58 Q72 60 70 46 Q62 50 54 50 Z" fill="#22c55e" stroke="#15803d" stroke-width="1.8"/>
        <ellipse cx="38" cy="56" rx="19" ry="17" fill="url(#plDino)" stroke="#15803d" stroke-width="2"/>
        <ellipse cx="36" cy="58" rx="11" ry="11" fill="#fef9c3"/>
        <ellipse cx="38" cy="34" rx="19" ry="16" fill="url(#plDino)" stroke="#15803d" stroke-width="2"/>
        <circle cx="31" cy="32" r="3" fill="#18181b"/><circle cx="32" cy="31" r="1.1" fill="#fff"/>
        <circle cx="45" cy="32" r="3" fill="#18181b"/><circle cx="46" cy="31" r="1.1" fill="#fff"/>
        <path d="M33 40 Q38 44 43 40" fill="none" stroke="#14532d" stroke-width="2" stroke-linecap="round"/>
      </svg>`;
    }
    if (plushId === "cat") {
      return `<svg class="ic-plush-svg" viewBox="0 0 80 80" aria-hidden="true">
        <defs><radialGradient id="plCat" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#fef08a"/><stop offset="100%" stop-color="#eab308"/></radialGradient></defs>
        <polygon points="22,30 18,12 34,22" fill="url(#plCat)" stroke="#a16207" stroke-width="1.8"/>
        <polygon points="58,30 62,12 46,22" fill="url(#plCat)" stroke="#a16207" stroke-width="1.8"/>
        <ellipse cx="40" cy="56" rx="19" ry="18" fill="url(#plCat)" stroke="#a16207" stroke-width="2"/>
        <ellipse cx="58" cy="40" rx="6" ry="10" fill="url(#plCat)" stroke="#a16207" stroke-width="1.8" transform="rotate(24 58 40)"/>
        <circle cx="40" cy="35" r="18" fill="url(#plCat)" stroke="#a16207" stroke-width="2"/>
        <rect x="26" y="49" width="28" height="5" rx="2.5" fill="#dc2626"/>
        <circle cx="40" cy="54" r="4.5" fill="#fde047" stroke="#b45309" stroke-width="1.5"/>
        <path d="M30 34 Q33 30 36 34 M44 34 Q47 30 50 34" fill="none" stroke="#451a03" stroke-width="2.2" stroke-linecap="round"/>
        <ellipse cx="26" cy="39" rx="3.2" ry="2" fill="#fb7185" opacity="0.65"/>
        <ellipse cx="54" cy="39" rx="3.2" ry="2" fill="#fb7185" opacity="0.65"/>
      </svg>`;
    }
    if (plushId === "alien") {
      return `<svg class="ic-plush-svg" viewBox="0 0 80 80" aria-hidden="true">
        <defs><radialGradient id="plAl" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#c084fc"/><stop offset="100%" stop-color="#6d28d9"/></radialGradient></defs>
        <line x1="30" y1="22" x2="22" y2="10" stroke="#a855f7" stroke-width="2.5"/><circle cx="22" cy="10" r="4" fill="#22d3ee"/>
        <line x1="50" y1="22" x2="58" y2="10" stroke="#a855f7" stroke-width="2.5"/><circle cx="58" cy="10" r="4" fill="#22d3ee"/>
        <ellipse cx="40" cy="58" rx="17" ry="15" fill="url(#plAl)" stroke="#4c1d95" stroke-width="2"/>
        <text x="34" y="62" font-size="12" fill="#fde047">★</text>
        <ellipse cx="40" cy="36" rx="20" ry="17" fill="url(#plAl)" stroke="#4c1d95" stroke-width="2"/>
        <circle cx="30" cy="35" r="4" fill="#fff"/><circle cx="30" cy="35" r="2" fill="#0f172a"/>
        <circle cx="40" cy="31" r="4.2" fill="#fff"/><circle cx="40" cy="31" r="2.1" fill="#0f172a"/>
        <circle cx="50" cy="35" r="4" fill="#fff"/><circle cx="50" cy="35" r="2" fill="#0f172a"/>
        <path d="M35 44 Q40 48 45 44" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
      </svg>`;
    }
    if (plushId === "unicorn") {
      return `<svg class="ic-plush-svg" viewBox="0 0 80 80" aria-hidden="true">
        <defs><radialGradient id="plUni" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#ffffff"/><stop offset="100%" stop-color="#e0e7ff"/></radialGradient></defs>
        <polygon points="40,6 45,24 35,24" fill="#fde047" stroke="#d97706" stroke-width="1.6"/>
        <path d="M22 28 Q16 40 24 52" fill="none" stroke="#f472b6" stroke-width="7" stroke-linecap="round"/>
        <path d="M58 28 Q64 40 56 52" fill="none" stroke="#38bdf8" stroke-width="7" stroke-linecap="round"/>
        <ellipse cx="40" cy="58" rx="18" ry="15" fill="url(#plUni)" stroke="#818cf8" stroke-width="1.8"/>
        <circle cx="40" cy="37" r="18" fill="url(#plUni)" stroke="#818cf8" stroke-width="1.8"/>
        <circle cx="33" cy="35" r="3" fill="#312e81"/><circle cx="34" cy="34" r="1.1" fill="#fff"/>
        <circle cx="47" cy="35" r="3" fill="#312e81"/><circle cx="48" cy="34" r="1.1" fill="#fff"/>
        <ellipse cx="27" cy="40" rx="3.5" ry="2" fill="#f472b6" opacity="0.6"/>
        <ellipse cx="53" cy="40" rx="3.5" ry="2" fill="#f472b6" opacity="0.6"/>
      </svg>`;
    }
    if (plushId === "crown") {
      return `<svg class="ic-plush-svg" viewBox="0 0 80 80" aria-hidden="true">
        <defs><radialGradient id="plCap" cx="30%" cy="25%" r="70%"><stop offset="0%" stop-color="#ffffff" stop-opacity="0.9"/><stop offset="60%" stop-color="#fef08a" stop-opacity="0.45"/><stop offset="100%" stop-color="#f59e0b" stop-opacity="0.85"/></radialGradient></defs>
        <circle cx="40" cy="42" r="28" fill="url(#plCap)" stroke="#f59e0b" stroke-width="2.5"/>
        <path d="M12 42 A28 28 0 0 0 68 42 Z" fill="#f59e0b" opacity="0.45"/>
        <path d="M26 48 L29 30 L36 39 L40 26 L44 39 L51 30 L54 48 Z" fill="#fde047" stroke="#b45309" stroke-width="2" stroke-linejoin="round"/>
        <circle cx="40" cy="26" r="2.8" fill="#ef4444"/>
        <ellipse cx="28" cy="26" rx="7" ry="4" fill="#ffffff" opacity="0.7" transform="rotate(-30 28 26)"/>
      </svg>`;
    }
    return `<svg class="ic-plush-svg" viewBox="0 0 80 80" aria-hidden="true">
      <defs><radialGradient id="plDrag" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#34d399"/><stop offset="100%" stop-color="#065f46"/></radialGradient></defs>
      <path d="M22 44 L8 30 L18 52 Z" fill="#fde047" stroke="#b45309" stroke-width="1.6"/>
      <path d="M58 44 L72 30 L62 52 Z" fill="#fde047" stroke="#b45309" stroke-width="1.6"/>
      <polygon points="28,22 22,10 35,18" fill="#fde047" stroke="#b45309" stroke-width="1.6"/>
      <polygon points="52,22 58,10 45,18" fill="#fde047" stroke="#b45309" stroke-width="1.6"/>
      <ellipse cx="40" cy="57" rx="18" ry="16" fill="url(#plDrag)" stroke="#064e3b" stroke-width="2"/>
      <ellipse cx="40" cy="59" rx="10" ry="10" fill="#fef08a"/>
      <circle cx="40" cy="35" r="18" fill="url(#plDrag)" stroke="#064e3b" stroke-width="2"/>
      <circle cx="33" cy="34" r="3.2" fill="#fde047"/><circle cx="33" cy="34" r="1.5" fill="#18181b"/>
      <circle cx="47" cy="34" r="3.2" fill="#fde047"/><circle cx="47" cy="34" r="1.5" fill="#18181b"/>
    </svg>`;
  }

  /* ==================== REALISTIC UFO CATCHER CLAW MACHINE LOGIC ==================== */
  const CLAW_DOLL_SLOTS = CLAW_PLUSHIES.map((p, idx) => ({
    ...p,
    slotX: Math.round(25 + idx * 9.7), // 25%..93% (left 0..20% is the Prize Chute!)
    layerY: idx % 2 === 0 ? 0 : 12
  }));

  let clawMoveInterval = null;

  function moveClawLive(nextX) {
    if (clawDropping) return;
    const prevX = clawX;
    clawX = Math.max(22, Math.min(93, nextX));
    const arm = document.getElementById("ic-claw-arm");
    if (arm) {
      arm.style.left = `${clawX}%`;
      const tilt = clawX > prevX ? -9 : clawX < prevX ? 9 : 0;
      arm.style.setProperty("--sway", `${tilt}deg`);
      clearTimeout(arm._swayT);
      arm._swayT = setTimeout(() => arm.style.setProperty("--sway", "0deg"), 180);
    }
  }

  function startHoldMove(dir) {
    stopHoldMove();
    moveClawLive(clawX + dir * 4);
    clawMoveInterval = setInterval(() => moveClawLive(clawX + dir * 3.5), 55);
  }

  function stopHoldMove() {
    if (clawMoveInterval) {
      clearInterval(clawMoveInterval);
      clawMoveInterval = null;
    }
  }

  function dropClaw() {
    if (clawDropping) return;
    stopHoldMove();
    const useTicket = (state.clawTickets || 0) > 0;
    if (useTicket) {
      state.clawTickets -= 1;
    } else if (!spendDust(25, "🕹️ เล่นตู้คีบตุ๊กตา")) {
      return;
    }

    const isSuperGrip = (state.clawPity || 0) >= 3;
    state.clawPity = isSuperGrip ? 0 : (state.clawPity || 0) + 1;
    saveState();

    playIslandSfx("claw");
    clawDropping = true;
    clawGrabbedIcon = "";
    lastClawMsg = isSuperGrip ? "⚡ SUPER GRIP!! กำลังหย่อนขาคีบพลังสูงสุด!" : "⬇️ กำลังหย่อนขาคีบลง...";

    const arm = document.getElementById("ic-claw-arm");
    const cabinet = document.getElementById("ic-claw-cabinet");
    const prizeSlot = document.getElementById("ic-claw-prize-slot");
    const dropBtn = document.getElementById("ic-claw-drop");
    if (dropBtn) {
      dropBtn.disabled = true;
      dropBtn.textContent = "🪝 กำลังคีบตุ๊กตา...";
    }
    if (prizeSlot) {
      prizeSlot.textContent = "";
      prizeSlot.classList.remove("is-slipping", "is-chute-drop");
    }

    // Find the EXACT plushie closest to clawX!
    let nearest = CLAW_DOLL_SLOTS[0];
    let bestDist = 999;
    CLAW_DOLL_SLOTS.forEach((slot) => {
      const d = Math.abs(slot.slotX - clawX);
      if (d < bestDist) {
        bestDist = d;
        nearest = slot;
      }
    });

    // Dead-center aim gives high success chance (up to 84%); off-center is harder!
    const aimBonus = bestDist <= 4 ? 0.84 : bestDist <= 8 ? 0.68 : 0.45;
    const success = isSuperGrip || Math.random() < aimBonus;
    const targetDollBtn = cabinet?.querySelector(`[data-ic-doll-id="${nearest.id}"]`);

    // Stage 1 (0ms): Open steel prongs & lower cable to pile
    if (arm) {
      arm.classList.remove("is-clamping", "is-lifting", "is-carrying", "is-releasing");
      arm.classList.add("is-opening", "is-dropping");
    }

    // Stage 2 (680ms): Clamp prongs shut around the targeted plushie!
    setTimeout(() => {
      playIslandSfx("tick");
      if (arm) {
        arm.classList.remove("is-opening");
        arm.classList.add("is-clamping");
      }
      if (targetDollBtn) targetDollBtn.classList.add("is-lifted");
      if (prizeSlot) prizeSlot.innerHTML = renderPlushieSvg(nearest.id);
      if (cabinet) triggerIslandBurstFx(cabinet, false);
    }, 680);

    // Stage 3 (1050ms): Lift cable smoothly back UP
    setTimeout(() => {
      if (arm) {
        arm.classList.remove("is-dropping");
        arm.classList.add("is-lifting");
      }
      if (!success && prizeSlot) {
        setTimeout(() => {
          prizeSlot.classList.add("is-slipping");
          if (targetDollBtn) targetDollBtn.classList.remove("is-lifted");
        }, 280);
      }
    }, 1050);

    // Stage 4 (1720ms): If grabbed, carry horizontally to Prize Chute on the left (x = 11%)!
    setTimeout(() => {
      if (!success) {
        if (arm) arm.classList.remove("is-clamping", "is-lifting");
        if (prizeSlot) {
          prizeSlot.innerHTML = "";
          prizeSlot.classList.remove("is-slipping");
        }
        clawGrabbedIcon = "";
        rewardPlayer({ dust: 12, reason: "🕹️ โบนัสปลอบใจตู้คีบ" });
        lastClawMsg = `😅 ${nearest.icon} ${nearest.name} หลุดมือตอนยก! ลองเล็งให้ตรงกลางเป๊ะๆ นะ (+12 ✧ ปลอบใจ)`;
        clawDropping = false;
        setTimeout(() => renderIslandView(), 400);
        return;
      }

      if (arm) {
        arm.classList.add("is-carrying");
        arm.style.left = "11%";
        arm.style.setProperty("--sway", "8deg");
      }
    }, 1720);

    // Stage 5 (2450ms): Open prongs over Prize Chute & drop plushie into chute!
    setTimeout(() => {
      if (!success) return;
      if (arm) {
        arm.style.setProperty("--sway", "0deg");
        arm.classList.remove("is-clamping");
        arm.classList.add("is-opening", "is-releasing");
      }
      if (prizeSlot) prizeSlot.classList.add("is-chute-drop");
      playIslandSfx(nearest.rarity === "SSR" ? "jackpot" : "catch");
    }, 2450);

    // Stage 6 (2950ms): Celebrate & award prize!
    setTimeout(() => {
      if (!success) return;
      if (arm) {
        arm.classList.remove("is-opening", "is-lifting", "is-carrying", "is-releasing");
        arm.style.left = `${clawX}%`;
      }
      if (targetDollBtn) targetDollBtn.classList.remove("is-lifted");
      if (prizeSlot) {
        prizeSlot.innerHTML = "";
        prizeSlot.classList.remove("is-chute-drop");
      }

      state.plushiesOwned[nearest.id] = (state.plushiesOwned[nearest.id] || 0) + 1;
      saveState();
      if (cabinet) triggerIslandBurstFx(cabinet, nearest.rarity === "SSR" || isSuperGrip);
      rewardPlayer({
        dust: nearest.dust || 0,
        tokens: nearest.tokens || 0,
        exp: 30,
        reason: `🕹️ คีบได้ ${nearest.name}!`
      });
      lastClawMsg = `🎉 ลงช่องรับรางวัลแล้ว!! ได้ ${nearest.icon} ${nearest.name} (+${nearest.dust || 0} ✧${nearest.tokens ? ` · +${nearest.tokens} ✦` : ""})!`;
      toast(lastClawMsg, "success");
      clawDropping = false;
      setTimeout(() => renderIslandView(), 550);
    }, 2950);
  }

  /* ==================== SCRATCH CARD LOGIC ==================== */
  function buyScratchCard(tier = scratchTier) {
    scratchTier = tier;
    const isVip = tier === "vip";
    const cost = isVip ? 75 : 25;
    if (!spendDust(cost, isVip ? "💎 ซื้อบัตรขูด VIP Diamond" : "🎫 ซื้อบัตรขูด Classic")) return;

    playIslandSfx("cast");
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
    if (Math.random() < (isVip ? 0.65 : 0.58)) {
      const winSym = pickSym();
      const idxs = [0, 1, 2, 3, 4, 5, 6, 7, 8].sort(() => Math.random() - 0.5).slice(0, 3);
      idxs.forEach((i) => {
        cells[i].sym = winSym;
      });
    }

    scratchCard = { tier, mult: isVip ? 3 : 1, cells, resolved: false, winSym: "", prizeText: "" };
    renderIslandView();
  }

  function revealScratchCell(idx) {
    if (!scratchCard || scratchCard.resolved) return;
    playIslandSfx("scratch");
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
      let bestWin = null;
      for (const s of SCRATCH_SYMBOLS) {
        if ((counts[s.sym] || 0) >= 3) {
          bestWin = s;
          break;
        }
      }
      const mult = scratchCard.mult || 1;
      if (bestWin) {
        scratchCard.winSym = bestWin.sym;
        const winDust = (bestWin.dust || 0) * mult;
        const winTok = (bestWin.tokens || 0) * mult;
        const winTick = (bestWin.clawTicket || 0) * mult;
        const parts = [];
        if (winDust) parts.push(`+${winDust.toLocaleString()} ✧`);
        if (winTok) parts.push(`+${winTok} ✦ เหรียญกาชา`);
        if (winTick) parts.push(`+${winTick} 🎟️ ตั๋วคีบ`);
        scratchCard.prizeText = `🎉 ชนะแล้ว! เรียง ${bestWin.sym}${bestWin.sym}${bestWin.sym} รับ ${parts.join(" · ")}!`;
        playIslandSfx(bestWin.sym === "👑" || bestWin.sym === "✦" ? "jackpot" : "coin");
        rewardPlayer({ dust: winDust, tokens: winTok, clawTicket: winTick, reason: `🎫 บัตรขูด (${scratchCard.tier})` });
        toast(scratchCard.prizeText, "success");
      } else {
        const consolation = 10 * mult;
        scratchCard.prizeText = `😅 ยังไม่ครบ 3 ช่องเหมือน — รับโบนัสปลอบใจ +${consolation} ✧!`;
        rewardPlayer({ dust: consolation, reason: "🎫 โบนัสปลอบใจบัตรขูด" });
      }
    }
    renderIslandView();
  }

  /* ==================== SCENIC SVG BACKDROPS ==================== */
  function renderPondSceneSvg(spotId) {
    if (spotId === "cosmic") {
      return `
        <svg class="ic-pond-svg" viewBox="0 0 600 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="icCosSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#090617"/><stop offset="55%" stop-color="#3b0764"/><stop offset="100%" stop-color="#1e1b4b"/></linearGradient>
            <linearGradient id="icCosWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#4c1d95" stop-opacity="0.88"/><stop offset="100%" stop-color="#020617"/></linearGradient>
          </defs>
          <rect width="600" height="220" fill="url(#icCosSky)"/>
          <circle cx="480" cy="48" r="30" fill="#fef08a" opacity="0.9"/>
          <path d="M0 90 Q150 45 300 80 T600 65 L600 120 L0 120 Z" fill="#22d3ee" opacity="0.18"/>
          <g fill="#ffffff" opacity="0.85">
            <circle cx="70" cy="34" r="2"/><circle cx="150" cy="22" r="2.5"/><circle cx="240" cy="46" r="1.8"/><circle cx="340" cy="28" r="2.2"/><circle cx="410" cy="54" r="1.6"/><circle cx="550" cy="30" r="2"/>
          </g>
          <rect y="112" width="600" height="108" fill="url(#icCosWater)"/>
          <path d="M0 132 Q120 124 240 132 T480 132 T600 132" stroke="#c084fc" stroke-width="2" fill="none" opacity="0.45"/>
          <path d="M0 165 Q140 158 280 165 T600 165" stroke="#38bdf8" stroke-width="1.8" fill="none" opacity="0.35"/>
        </svg>
      `;
    }
    if (spotId === "deep") {
      return `
        <svg class="ic-pond-svg" viewBox="0 0 600 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="icDeepSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0284c7"/><stop offset="50%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#bae6fd"/></linearGradient>
            <linearGradient id="icDeepSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0369a1"/><stop offset="100%" stop-color="#0f172a"/></linearGradient>
          </defs>
          <rect width="600" height="118" fill="url(#icDeepSky)"/>
          <circle cx="110" cy="48" r="28" fill="#fef08a" opacity="0.92"/>
          <path d="M0 116 L70 86 L150 116 Z" fill="#0c4a6e" opacity="0.4"/>
          <path d="M430 116 L520 74 L600 116 Z" fill="#0c4a6e" opacity="0.5"/>
          <rect y="112" width="600" height="108" fill="url(#icDeepSea)"/>
          <path d="M0 128 Q100 120 200 128 T400 128 T600 128" stroke="#7dd3fc" stroke-width="2.2" fill="none" opacity="0.5"/>
          <path d="M0 162 Q130 154 260 162 T600 162" stroke="#38bdf8" stroke-width="1.6" fill="none" opacity="0.35"/>
        </svg>
      `;
    }
    return `
      <svg class="ic-pond-svg" viewBox="0 0 600 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="icSakSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#f472b6"/><stop offset="55%" stop-color="#fbcfe8"/><stop offset="100%" stop-color="#fef3c7"/></linearGradient>
          <linearGradient id="icSakWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#0284c7"/></linearGradient>
        </defs>
        <rect width="600" height="116" fill="url(#icSakSky)"/>
        <circle cx="300" cy="84" r="34" fill="#fffbeb" opacity="0.9"/>
        <path d="M160 116 L280 56 L320 56 L440 116 Z" fill="#a855f7" opacity="0.28"/>
        <circle cx="24" cy="24" r="44" fill="#f9a8d4" opacity="0.9"/>
        <circle cx="576" cy="26" r="46" fill="#f9a8d4" opacity="0.9"/>
        <rect y="112" width="600" height="108" fill="url(#icSakWater)"/>
        <ellipse cx="300" cy="142" rx="140" ry="12" fill="#fef08a" opacity="0.35"/>
        <path d="M0 156 Q120 148 240 156 T600 156" stroke="#ffffff" stroke-width="1.8" fill="none" opacity="0.45"/>
      </svg>
    `;
  }

  /* ==================== RENDERERS ==================== */
  function renderFishingSubtab() {
    const spot = FISHING_SPOTS.find((s) => s.id === selectedSpotId) || FISHING_SPOTS[0];
    const rod = getRodMeta();
    const nextRod = ROD_LEVELS.find((r) => r.lv === rod.lv + 1);
    const bal = getDust();
    const caughtUnique = Object.keys(state.fishCaught).length;
    const bagValue = state.fishBag.reduce((sum, b) => sum + (Number(b.price) || FISH_DEX.find((f) => f.id === b.fishId)?.price || 12), 0);
    const { pending: tankPending, perMin: tankPerMin } = getAquariumPendingDust();
    const sweetLeft = 50 - rod.sweetWidth / 2;

    const aquariumHtml = state.aquarium.length
      ? state.aquarium
          .map((fid, i) => {
            const f = FISH_DEX.find((x) => x.id === fid);
            if (!f) return "";
            const top = 14 + ((i * 19) % 62);
            const dur = 6.5 + (i % 5) * 2.1;
            const rev = i % 2 === 1 ? "is-rev" : "";
            return `<button type="button" class="ic-swim-fish ${rev}" data-ic-pet-fish="${escapeHtml(f.name)}" style="top:${top}%;animation-duration:${dur}s;animation-delay:-${i * 1.1}s;" title="คลิกทักทาย ${escapeHtml(f.name)}">${f.icon}</button>`;
          })
          .join("")
      : `<div class="ic-tank-empty">🐟 ตู้ปลายังว่างอยู่ — โยนเบ็ดตกปลาตัวแรกมาปล่อยลงตู้เลย!</div>`;

    return `
      <div class="ic-two-col">
        <!-- Left: Illustrated Pond + Timing Bar + Rod Upgrades -->
        <div style="display:flex;flex-direction:column;gap:14px;">
          <article class="bento-card ic-glass-card">
            <div class="rm-panel-head">
              <strong>🎣 บ่อตกปลา &amp; แถบจังหวะ</strong>
              <div style="display:flex;gap:6px;align-items:center;">
                ${state.perfectStreak > 0 ? `<span class="ic-streak-pill">🔥 PERFECT ×${state.perfectStreak}</span>` : ""}
                <span class="count-pill">จับแล้ว ${state.totalFishCaught} ตัว</span>
              </div>
            </div>

            <div class="cg-chip-group" style="margin-bottom:12px;">
              ${FISHING_SPOTS.map(
                (s) =>
                  `<button type="button" class="pill-chip ${s.id === selectedSpotId ? "is-active" : ""}" data-ic-spot="${s.id}" ${fishPhase === "biting" ? "disabled" : ""}>${s.name}${s.cost ? ` (-${s.cost} ✧)` : " (ฟรี)"}</button>`
              ).join("")}
            </div>

            <div class="ic-pond-stage">
              ${renderPondSceneSvg(spot.id)}
              <div class="ic-pond-sky-label">${spot.name} · ${spot.desc}</div>
              <div class="ic-bobber ${fishPhase === "biting" ? "is-biting" : ""}">
                ${fishPhase === "biting" ? "❗🎣" : "🎣"}
              </div>
              ${
                lastCatch
                  ? `<div class="ic-catch-toast is-${lastCatch.fish.rarity.toLowerCase()}">
                      <span class="ic-catch-ico">${lastCatch.fish.icon}</span>
                      <div style="flex:1;min-width:0;">
                        <strong>${lastCatch.isPerfect ? "🌟 PERFECT! " : ""}${lastCatch.isKingSize ? "👑 KING SIZE! " : ""}${escapeHtml(lastCatch.fish.name)} [${lastCatch.fish.rarity}]</strong>
                        <small>⚖️ ${lastCatch.weightKg} kg · มูลค่า ${lastCatch.sellPrice} ✧${lastCatch.bonusDust ? ` (+${lastCatch.bonusDust} ✧ โบนัส!)` : ""}${lastCatch.isNew ? " · ✨ NEW!" : ""}</small>
                      </div>
                    </div>`
                  : ""
              }
            </div>

            ${
              fishPhase === "biting"
                ? `<div class="ic-timing-wrap">
                    <div class="ic-timing-track">
                      <div class="ic-timing-good" style="left:${Math.max(0, sweetLeft - 16)}%;width:${Math.min(100, rod.sweetWidth + 32)}%;"></div>
                      <div class="ic-timing-perfect" style="left:${sweetLeft}%;width:${rod.sweetWidth}%;"></div>
                      <div class="ic-timing-cursor" id="ic-fish-cursor" style="left:${barPos}%;"></div>
                    </div>
                    <button type="button" class="btn-pill btn-gacha-gold btn-full pet-evo-pulse" id="ic-fish-reel-btn">⚡ ดึงเบ็ดตอนนี้เลย!! (หรือกด Space)</button>
                  </div>`
                : `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;">
                    <button type="button" class="btn-pill btn-gacha-violet" id="ic-fish-cast-btn">🎣 โยนเบ็ดตกปลา${spot.cost ? ` (-${spot.cost} ✧)` : " (ฟรี!)"} <kbd class="pb-kbd">Space</kbd></button>
                    <button type="button" class="btn-pill btn-lime" id="ic-fish-sell-btn" ${state.fishBag.length === 0 ? "disabled" : ""}>💰 ขายปลาในถัง ${state.fishBag.length} ตัว (+${bagValue.toLocaleString()} ✧)</button>
                  </div>`
            }
          </article>

          <!-- Fishing Rod Upgrade Bar -->
          <article class="bento-card ic-rod-card">
            <div class="rm-panel-head">
              <strong>${rod.icon} ${escapeHtml(rod.name)} (Lv.${rod.lv}/5)</strong>
              <span class="count-pill">เรทแรร์ ×${rod.rareBonus} · ราคาขาย ×${rod.priceMult}</span>
            </div>
            ${
              nextRod
                ? `<div class="ic-rod-upgrade-row">
                    <div class="quiet-meta">ขั้นถัดไป: <strong>${nextRod.icon} ${escapeHtml(nextRod.name)}</strong> (โซนทองกว้างขึ้น + เรทแรร์ ×${nextRod.rareBonus} + ขายแพงขึ้น ×${nextRod.priceMult})</div>
                    <button type="button" class="btn-pill btn-gacha-gold btn-sm" id="ic-rod-upgrade-btn" ${bal < nextRod.cost ? "disabled" : ""}>⬆️ อัปเกรด (-${nextRod.cost} ✧)</button>
                  </div>`
                : `<div class="quiet-meta">👑 อัปเกรดคันเบ็ดถึงระดับสูงสุด **โพไซดอน** แล้ว!</div>`
            }
          </article>
        </div>

        <!-- Right: Live Aquarium + Passive Income + Fish Dex -->
        <article class="bento-card ic-glass-card">
          <div class="rm-panel-head">
            <strong>🐠 ตู้ปลาส่วนตัว (Live Aquarium)</strong>
            <span class="count-pill">${state.aquarium.length}/10 ตัว · +${tankPerMin} ✧/นาที</span>
          </div>

          <div class="ic-aquarium-tank">
            <div class="ic-tank-caustics" aria-hidden="true"></div>
            <div class="ic-tank-bubbles" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></div>
            ${aquariumHtml}
            <div class="ic-tank-sand" aria-hidden="true">🌿 🪨 🪸 🐚 🌿 🪸</div>
          </div>

          <div class="ic-tank-income-bar">
            <span class="quiet-meta">💧 รายได้สะสมจากปลาในตู้: <strong>+${tankPending} ✧</strong></span>
            <button type="button" class="btn-pill btn-lime btn-sm" id="ic-tank-claim-btn" ${tankPending <= 0 ? "disabled" : ""}>💧 เก็บรายได้ (+${tankPending} ✧)</button>
          </div>

          <div class="rm-panel-head" style="margin-top:14px;">
            <strong>📖 สมุดสะสมปลา (กดปล่อย/เอาออกจากตู้)</strong>
            <span class="count-pill">${caughtUnique}/${FISH_DEX.length} ชนิด</span>
          </div>
          <div class="ic-fish-dex-grid">
            ${FISH_DEX.map((f) => {
              const cnt = state.fishCaught[f.id] || 0;
              const bestKg = state.fishBestKg[f.id] || 0;
              const inTank = state.aquarium.includes(f.id);
              return `
                <button type="button" class="ic-fish-dex-card is-${f.rarity.toLowerCase()} ${cnt ? "is-caught" : "is-locked"} ${inTank ? "is-in-tank" : ""}" data-ic-tank-fish="${f.id}" ${cnt ? "" : "disabled"}>
                  <span class="ic-fish-ico">${cnt ? f.icon : "❓"}</span>
                  <strong>${cnt ? escapeHtml(f.name) : "???"}</strong>
                  <small>${cnt ? `${f.rarity} · ${bestKg}kg${inTank ? " · 🐠" : ""}` : `${f.rarity} · ${f.price} ✧`}</small>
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
    const feverCount = state.wheelFeverCount || 0;
    const nextIsFever = feverCount >= 4;
    const segAngle = 360 / WHEEL_SEGMENTS.length;
    const gradStops = WHEEL_SEGMENTS.map((s, i) => `${s.color} ${i * segAngle}deg ${(i + 1) * segAngle}deg`).join(", ");
    const bulbsHtml = Array.from({ length: 16 }, (_, i) => `<span class="ic-led-bulb" style="--deg:${i * 22.5}deg;animation-delay:${(i % 2) * 0.35}s;"></span>`).join("");

    return `
      <div class="ic-two-col">
        <article class="bento-card ic-carnival-card" style="display:flex;flex-direction:column;align-items:center;gap:14px;">
          <div class="rm-panel-head" style="width:100%;">
            <strong>🎡 วงล้อแจ็กพอตงานวัด</strong>
            <span class="count-pill ${nextIsFever ? "ic-fever-pill" : ""}">${nextIsFever ? "🔥 รอบหน้า FEVER ×2!!" : `🔥 Fever ${feverCount}/4`}</span>
          </div>

          <div class="ic-wheel-stage" id="ic-wheel-stage">
            <div class="ic-wheel-pointer">▼</div>
            <div class="ic-wheel-rim-lights" aria-hidden="true">${bulbsHtml}</div>
            <div class="ic-wheel-disc" id="ic-wheel-disc" style="background:conic-gradient(${gradStops});transform:rotate(${wheelAngle}deg);">
              ${WHEEL_SEGMENTS.map((s, i) => {
                const mid = i * segAngle + segAngle / 2;
                return `<span class="ic-wheel-label" style="transform:rotate(${mid}deg) translateY(-90px);">${escapeHtml(s.label)}</span>`;
              }).join("")}
              <div class="ic-wheel-hub">★</div>
            </div>
          </div>

          ${lastWheelResult ? `<div class="pet-speech-bubble" style="text-align:center;">${escapeHtml(lastWheelResult)}</div>` : ""}

          <button type="button" class="btn-pill btn-gacha-gold ${nextIsFever ? "pet-evo-pulse" : ""}" id="ic-wheel-spin-btn" ${wheelSpinning || (!isFree && bal < 30) ? "disabled" : ""}>
            ${wheelSpinning ? "🎡 กำลังหมุนวงล้อ..." : isFree ? "🎁 หมุนฟรีประจำวัน! (ฟรี)" : nextIsFever ? "🔥 หมุน FEVER ×2 รางวัล! (-30 ✧)" : "🎡 หมุนวงล้อแจ็กพอต (-30 ✧)"}
          </button>
        </article>

        <article class="bento-card ic-glass-card">
          <div class="rm-panel-head">
            <strong>🎁 รางวัลบนวงล้อทั้ง 8 ช่อง</strong>
            <span class="quiet-meta">ทุกครั้งที่ 5 รางวัลคูณ 2!</span>
          </div>
          <div class="ic-prize-list">
            ${WHEEL_SEGMENTS.map(
              (s) =>
                `<div class="ic-prize-row ${s.isJackpot ? "is-jackpot-row" : ""}"><span class="ic-prize-dot" style="background:${s.color};"></span><strong>${escapeHtml(s.label)}</strong><span class="quiet-meta">12.5%</span></div>`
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
    const pity = state.clawPity || 0;
    const superGrip = pity >= 3;

    return `
      <div class="ic-two-col">
        <article class="bento-card ic-carnival-card">
          <div class="rm-panel-head">
            <strong>🕹️ ตู้คีบตุ๊กตาอาร์เคด</strong>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <span class="count-pill ${superGrip ? "ic-fever-pill" : ""}">${superGrip ? "⚡ SUPER GRIP 100%!" : `⚡ Grip ${pity}/3`}</span>
              <span class="count-pill">🎟️ ตั๋วฟรี: ${tickets}</span>
            </div>
          </div>

          <div class="ic-claw-cabinet is-realistic" id="ic-claw-cabinet">
            <div class="ic-claw-marquee">★ UFO CATCHER · MYHAVEN ARCADE ★</div>
            <div class="ic-claw-glass-sheen" aria-hidden="true"></div>
            <div class="ic-claw-rail"></div>

            <!-- Articulated Steel Mechanical Claw Trolley -->
            <div class="ic-claw-arm ${clawDropping ? "is-dropping" : ""}" id="ic-claw-arm" style="left:${Math.max(22, clawX)}%;--sway:0deg;">
              <div class="ic-claw-trolley"><span class="ic-trolley-led"></span></div>
              <div class="ic-claw-aim-laser" aria-hidden="true"></div>
              <div class="ic-claw-cable"></div>
              <div class="ic-claw-pendulum">
                <svg class="ic-mech-claw-svg" viewBox="0 0 80 64" aria-hidden="true">
                  <!-- Center Gear Housing -->
                  <rect x="28" y="2" width="24" height="16" rx="5" fill="#94a3b8" stroke="#334155" stroke-width="2.4" />
                  <circle cx="40" cy="10" r="4" fill="#fde047" />
                  <!-- Left Articulated Steel Prong -->
                  <g class="ic-prong-left">
                    <path d="M31 15 L12 34 L22 54 L27 51 L20 35 L35 19 Z" fill="#cbd5e1" stroke="#334155" stroke-width="2" stroke-linejoin="round" />
                  </g>
                  <!-- Right Articulated Steel Prong -->
                  <g class="ic-prong-right">
                    <path d="M49 15 L68 34 L58 54 L53 51 L60 35 L45 19 Z" fill="#cbd5e1" stroke="#334155" stroke-width="2" stroke-linejoin="round" />
                  </g>
                  <!-- Center Back Prong -->
                  <path d="M38 17 L40 48 L42 17 Z" fill="#64748b" opacity="0.65" />
                </svg>
                <span class="ic-claw-prize" id="ic-claw-prize-slot">${clawGrabbedIcon}</span>
              </div>
            </div>

            <!-- Realistic Prize Drop Chute (Left Side) -->
            <div class="ic-prize-chute">
              <span>🎁</span>
              <small>DROP</small>
            </div>
            <div class="ic-chute-wall" aria-hidden="true"></div>

            <!-- Layered Plushie Pile -->
            <div class="ic-claw-pile">
              ${CLAW_DOLL_SLOTS.map(
                (p) =>
                  `<button type="button" class="ic-claw-doll" data-ic-doll-id="${p.id}" data-ic-claw-pos="${p.slotX}" style="left:${p.slotX}%;bottom:${6 + p.layerY}px;" title="เล็งไปที่ ${escapeHtml(p.name)} (${p.dust} ✧)">${renderPlushieSvg(p.id)}</button>`
              ).join("")}
            </div>
          </div>

          ${lastClawMsg ? `<div class="pet-speech-bubble" style="margin-top:10px;">${escapeHtml(lastClawMsg)}</div>` : ""}

          <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:12px;">
            <button type="button" class="btn-pill btn-outline btn-sm" id="ic-claw-left" ${clawDropping ? "disabled" : ""}>⬅️ กดค้างซ้าย</button>
            <button type="button" class="btn-pill btn-gacha-gold ${superGrip ? "pet-evo-pulse" : ""}" id="ic-claw-drop" ${clawDropping || (tickets === 0 && bal < 25) ? "disabled" : ""}>
              ${clawDropping ? "🪝 กำลังคีบ..." : tickets > 0 ? "⬇️ หย่อนขาคีบ (ใช้ 🎟️ ฟรี!)" : "⬇️ หย่อนขาคีบ (-25 ✧)"}
            </button>
            <button type="button" class="btn-pill btn-outline btn-sm" id="ic-claw-right" ${clawDropping ? "disabled" : ""}>กดค้างขวา ➡️</button>
          </div>
          <div class="quiet-meta" style="text-align:center;margin-top:6px;">💡 กดค้างปุ่มซ้าย/ขวา หรือคลิกตัวตุ๊กตาเพื่อเล็งเส้นเลเซอร์ให้ตรงกลางเป๊ะ!</div>
        </article>

        <article class="bento-card ic-glass-card">
          <div class="rm-panel-head">
            <strong>🧸 หิ้งสะสมตุ๊กตาที่คีบได้</strong>
            <span class="count-pill">${ownedUnique}/${CLAW_PLUSHIES.length} แบบ</span>
          </div>
          <div class="ic-fish-dex-grid">
            ${CLAW_PLUSHIES.map((p) => {
              const cnt = state.plushiesOwned[p.id] || 0;
              return `
                <div class="ic-fish-dex-card is-${p.rarity.toLowerCase()} ${cnt ? "is-caught" : "is-locked"}">
                  <div class="ic-shelf-plush">${renderPlushieSvg(p.id)}</div>
                  <strong>${escapeHtml(p.name)}</strong>
                  <small>${cnt ? `มีแล้ว ×${cnt}` : `${p.dust} ✧${p.tokens ? ` + ${p.tokens} ✦` : ""}`}</small>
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
    const isVip = scratchTier === "vip";
    const mult = isVip ? 3 : 1;

    return `
      <div class="ic-two-col">
        <article class="bento-card ic-carnival-card" style="display:flex;flex-direction:column;align-items:center;gap:12px;">
          <div class="rm-panel-head" style="width:100%;">
            <strong>🎫 บัตรขูดลุ้นโชค (3×3)</strong>
            <div class="cg-chip-group">
              <button type="button" class="pill-chip ${!isVip ? "is-active" : ""}" data-ic-sc-tier="classic">🎫 Classic (25 ✧)</button>
              <button type="button" class="pill-chip ${isVip ? "is-active" : ""}" data-ic-sc-tier="vip">💎 VIP ×3 (75 ✧)</button>
            </div>
          </div>

          ${
            scratchCard
              ? `<div class="ic-scratch-grid ${scratchCard.tier === "vip" ? "is-vip" : ""}">
                  ${scratchCard.cells
                    .map((c, i) => {
                      const isWinnerCell = scratchCard.resolved && scratchCard.winSym && c.sym === scratchCard.winSym;
                      return `<button type="button" class="ic-scratch-cell ${c.revealed ? "is-open" : ""} ${isWinnerCell ? "is-winner" : ""}" data-ic-scratch="${i}" ${c.revealed ? "disabled" : ""}>
                        ${c.revealed ? `<span>${c.sym}</span>` : `<span>${scratchCard.tier === "vip" ? "💎" : "✦"}</span>`}
                      </button>`;
                    })
                    .join("")}
                </div>
                ${scratchCard.prizeText ? `<div class="pet-speech-bubble" style="text-align:center;">${escapeHtml(scratchCard.prizeText)}</div>` : ""}
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  ${
                    !scratchCard.resolved
                      ? `<button type="button" class="btn-pill btn-gacha-violet btn-sm" id="ic-scratch-all">✨ ขูดทั้งหมดทีเดียว</button>`
                      : `<button type="button" class="btn-pill btn-gacha-gold" id="ic-scratch-buy" ${bal < (isVip ? 75 : 25) ? "disabled" : ""}>${isVip ? "💎 ซื้อบัตร VIP ใหม่ (-75 ✧)" : "🎫 ซื้อบัตร Classic ใหม่ (-25 ✧)"}</button>`
                  }
                </div>`
              : `<div style="text-align:center;padding:22px 10px;">
                  <div style="font-size:3.2rem;margin-bottom:8px;">${isVip ? "💎✨" : "🎫✨"}</div>
                  <p class="view-subtitle" style="margin:0 0 14px;">
                    ขูดให้เจอสัญลักษณ์เหมือนกัน <strong>3 ช่อง</strong> รับสูงสุด
                    <strong>+${(450 * mult).toLocaleString()} ✧</strong> หรือ <strong>+${4 * mult} เหรียญกาชา!</strong>
                  </p>
                  <button type="button" class="btn-pill btn-gacha-gold" id="ic-scratch-buy" ${bal < (isVip ? 75 : 25) ? "disabled" : ""}>
                    ${isVip ? "💎 ซื้อบัตร VIP Diamond (-75 ✧)" : "🎫 ซื้อบัตร Classic Gold (-25 ✧)"}
                  </button>
                </div>`
          }
        </article>

        <article class="bento-card ic-glass-card">
          <div class="rm-panel-head">
            <strong>🏆 ตารางรางวัล (${isVip ? "💎 VIP ×3" : "🎫 Classic"})</strong>
          </div>
          <div class="ic-prize-list">
            ${SCRATCH_SYMBOLS.map((s) => {
              const parts = [];
              if (s.dust) parts.push(`+${(s.dust * mult).toLocaleString()} ✧`);
              if (s.tokens) parts.push(`+${s.tokens * mult} ✦ เหรียญ`);
              if (s.clawTicket) parts.push(`+${s.clawTicket * mult} 🎟️ ตั๋วคีบ`);
              return `<div class="ic-prize-row"><span style="font-size:1.2rem;">${s.sym}${s.sym}${s.sym}</span><strong>${parts.join(" · ")}</strong></div>`;
            }).join("")}
          </div>
        </article>
      </div>
    `;
  }

  function renderIslandView() {
    const root = document.getElementById("island-root");
    if (!root) return;
    const bal = getDust();
    const rod = getRodMeta();
    const freeWheelReady = state.lastFreeWheelDate !== todayStr();
    const caughtUnique = Object.keys(state.fishCaught).length;
    const plushUnique = Object.keys(state.plushiesOwned).length;

    const bodyHtml =
      activeSubtab === "insaniquarium"
        ? `<div id="island-insaniquarium-root"></div>`
        : activeSubtab === "wheel"
        ? renderWheelSubtab()
        : activeSubtab === "claw"
        ? `<div id="island-lucky-claw-root"></div>`
        : activeSubtab === "scratch"
        ? renderScratchSubtab()
        : renderFishingSubtab();

    root.innerHTML = `
      <div class="ic-hero-banner">
        <div class="ic-hero-top">
          <div>
            <span class="ic-hero-badge">🌴 MYHAVEN RESORT &amp; CARNIVAL</span>
            <h1 class="ic-hero-title">🏝️ Fishing &amp; Carnival Island</h1>
            <p class="ic-hero-sub">ตกปลาอัปเกรดคันเบ็ด เลี้ยงปลาสร้างรายได้ในตู้ปลา หมุนวงล้อแจ็กพอต คีบตุ๊กตา และขูดบัตร VIP!</p>
          </div>
          <div class="ic-hero-stats">
            <span class="ic-stat-chip">${rod.icon} คันเบ็ด Lv.${rod.lv}</span>
            <span class="ic-stat-chip">🐠 ปลา ${caughtUnique}/${FISH_DEX.length}</span>
            <span class="ic-stat-chip">🧸 ตุ๊กตา ${plushUnique}/${CLAW_PLUSHIES.length}</span>
            <span class="ic-stat-chip">🎟️ ตั๋ว ${state.clawTickets || 0}</span>
            <span class="cg-dust-wallet-pill">✧ ${bal.toLocaleString()}</span>
            <button type="button" class="pill-chip" id="ic-sfx-toggle">${state.sfxEnabled ? "🔊 เสียง" : "🔇 ปิดเสียง"}</button>
          </div>
        </div>

        <div class="ic-nav-pills" role="tablist">
          <button type="button" class="ic-nav-tab ${activeSubtab === "insaniquarium" ? "is-active" : ""}" data-ic-tab="insaniquarium">🐠 Insaniquarium (เลี้ยงปลา)</button>
          <button type="button" class="ic-nav-tab ${activeSubtab === "fishing" ? "is-active" : ""}" data-ic-tab="fishing">🎣 ตกปลา &amp; ตู้ปลา</button>
          <button type="button" class="ic-nav-tab ${activeSubtab === "wheel" ? "is-active" : ""}" data-ic-tab="wheel">🎡 วงล้อแจ็กพอต${freeWheelReady ? ` <span class="ic-free-dot">ฟรี!</span>` : ""}</button>
          <button type="button" class="ic-nav-tab ${activeSubtab === "claw" ? "is-active" : ""}" data-ic-tab="claw">🕹️ ตู้คีบตุ๊กตา</button>
          <button type="button" class="ic-nav-tab ${activeSubtab === "scratch" ? "is-active" : ""}" data-ic-tab="scratch">🎫 บัตรขูด VIP</button>
        </div>
      </div>

      ${bodyHtml}
    `;

    root.querySelector("#ic-sfx-toggle")?.addEventListener("click", () => {
      state.sfxEnabled = !state.sfxEnabled;
      saveState();
      renderIslandView();
    });

    root.querySelectorAll("[data-ic-tab]").forEach((b) =>
      b.addEventListener("click", () => {
        stopBarLoop();
        fishPhase = "idle";
        activeSubtab = b.dataset.icTab;
        renderIslandView();
      })
    );

    if (activeSubtab === "insaniquarium") {
      window.MyHavenInsaniquarium?.render?.();
      return;
    }
    if (activeSubtab === "claw") {
      window.MyHavenLuckyClaw?.render?.();
      return;
    }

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
    root.querySelector("#ic-rod-upgrade-btn")?.addEventListener("click", upgradeRod);
    root.querySelector("#ic-tank-claim-btn")?.addEventListener("click", claimAquariumIncome);
    root.querySelectorAll("[data-ic-tank-fish]").forEach((b) =>
      b.addEventListener("click", () => toggleFishInAquarium(b.dataset.icTankFish))
    );
    root.querySelectorAll("[data-ic-pet-fish]").forEach((b) =>
      b.addEventListener("click", () => {
        playIslandSfx("tick");
        toast(`🐠 ${b.dataset.icPetFish} ว่ายมาทักทายคุณ! 💖`, "info");
      })
    );

    // Wheel bindings
    root.querySelector("#ic-wheel-spin-btn")?.addEventListener("click", spinLuckyWheel);

    // Claw bindings (hold-to-glide + click plushie)
    const leftBtn = root.querySelector("#ic-claw-left");
    const rightBtn = root.querySelector("#ic-claw-right");
    leftBtn?.addEventListener("pointerdown", () => startHoldMove(-1));
    rightBtn?.addEventListener("pointerdown", () => startHoldMove(1));
    ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => {
      leftBtn?.addEventListener(ev, stopHoldMove);
      rightBtn?.addEventListener(ev, stopHoldMove);
    });
    root.querySelectorAll("[data-ic-claw-pos]").forEach((b) =>
      b.addEventListener("click", () => moveClawLive(Number(b.dataset.icClawPos) || 50))
    );
    root.querySelector("#ic-claw-drop")?.addEventListener("click", dropClaw);

    // Scratch bindings
    root.querySelectorAll("[data-ic-sc-tier]").forEach((b) =>
      b.addEventListener("click", () => {
        scratchTier = b.dataset.icScTier;
        if (scratchCard && scratchCard.resolved) scratchCard = null;
        renderIslandView();
      })
    );
    root.querySelector("#ic-scratch-buy")?.addEventListener("click", () => buyScratchCard(scratchTier));
    root.querySelector("#ic-scratch-all")?.addEventListener("click", () => revealScratchCell("all"));
    root.querySelectorAll("[data-ic-scratch]").forEach((b) =>
      b.addEventListener("click", () => revealScratchCell(Number(b.dataset.icScratch)))
    );
  }

  // Keyboard shortcuts when Island tab is active
  document.addEventListener("keydown", (e) => {
    if (!document.getElementById("view-island")?.classList.contains("is-active")) return;
    if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) return;

    if (activeSubtab === "fishing" && e.code === "Space") {
      e.preventDefault();
      if (fishPhase === "biting") reelInFish();
      else startFishingCast();
    } else if (activeSubtab === "claw") {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        moveClawLive(clawX - 10);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        moveClawLive(clawX + 10);
      } else if (e.code === "Space" || e.key === "ArrowDown") {
        e.preventDefault();
        dropClaw();
      }
    }
  });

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
