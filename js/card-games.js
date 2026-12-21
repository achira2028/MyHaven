/**
 * MyHaven — Photo Card Games Engine
 * Uses photo cards from MyHavenGacha (200+ real card images + custom cards)
 * Games:
 *   1. Card Clash 3v3 — Tactical Photo Card Battle (ATK/DEF/SPD, Elements, Strike/Guard/Burst, SFX)
 *   2. Higher or Lower — Endless Photo Card Power Streak Showdown
 *   3. Card Blackjack 21 — Collector Photo Card 21 (Hit / Stand / Double)
 *   4. Memory Flip Pro — Photo Card Matching (6-pair Chill / 8-pair Pro + Combo)
 */
(function () {
  const { storage, escapeHtml, toast } = window.MyHaven;

  const CLASH_STATS_KEY = "myhaven_card_clash_stats_v1";
  const HILO_STATS_KEY = "myhaven_card_hilo_stats_v1";
  const BJ_STATS_KEY = "myhaven_card_bj_stats_v1";
  const MEMORY_STATS_KEY = "myhaven_arcade_memory_stats";
  const WAGER_STATS_KEY = "myhaven_stardust_wager_stats_v1";
  const SFX_MUTE_KEY = "myhaven_card_sfx_muted";

  /* ==================== STARDUST WAGER WALLET BRIDGE ==================== */
  let wagerStats = storage.get(WAGER_STATS_KEY, {
    totalWagered: 0,
    totalReturned: 0,
    wins: 0,
    losses: 0,
    biggestWin: 0
  });

  function getStardustBalance() {
    return Math.max(0, Math.floor(Number(window.MyHavenGacha?.getStardust?.() ?? 0)));
  }

  function spendStardust(amount, reason = "", options = {}) {
    if (!window.MyHavenGacha?.spendStardust) {
      toast("ระบบกระเป๋า Stardust ยังไม่พร้อมใช้งาน", "warn");
      return false;
    }
    return window.MyHavenGacha.spendStardust(amount, reason, options);
  }

  function addStardust(amount, reason = "", options = {}) {
    if (!window.MyHavenGacha?.addStardust) return false;
    return window.MyHavenGacha.addStardust(amount, reason, options);
  }

  function recordWagerResult(stake, payout) {
    const s = Math.max(0, Math.floor(Number(stake) || 0));
    const p = Math.max(0, Math.floor(Number(payout) || 0));
    if (s <= 0) return;
    wagerStats.totalWagered += s;
    wagerStats.totalReturned += p;
    const net = p - s;
    if (net > 0) {
      wagerStats.wins += 1;
      wagerStats.biggestWin = Math.max(wagerStats.biggestWin, net);
    } else if (net < 0) {
      wagerStats.losses += 1;
    }
    storage.set(WAGER_STATS_KEY, wagerStats);
  }

  function renderWagerWalletSummary() {
    const bal = getStardustBalance();
    const net = (wagerStats.totalReturned || 0) - (wagerStats.totalWagered || 0);
    const netClass = net > 0 ? "is-profit" : net < 0 ? "is-loss" : "";
    const netLabel = net > 0 ? `+${net.toLocaleString()} ✧` : `${net.toLocaleString()} ✧`;
    return `
      <span class="cg-dust-wallet-pill" title="เศษดาวในกระเป๋าปัจจุบัน">✧ ${bal.toLocaleString()}</span>
      ${
        wagerStats.totalWagered > 0
          ? `<span class="cg-dust-net-pill ${netClass}" title="กำไร/ขาดทุนสุทธิจากการเดิมพันทั้งหมด">สุทธิ ${netLabel}</span>`
          : ""
      }
    `;
  }

  /* ==================== FALLBACK PET CARDS ==================== */
  const FALLBACK_CARDS = [
    { id: "petcard-cozy-01-ssr", name: "Mochi Cat — Celestial Empress", subtitle: "Cozy Classic", set: "Cozy Classic", rarity: "SSR", petId: "mochi-cat", stage: 5, isShiny: true, bg: "linear-gradient(135deg,#f472b6,#c084fc,#fde047)", ownedCount: 1 },
    { id: "petcard-deity-01-ssr", name: "Solar Phoenix — Sunburst Supreme", subtitle: "Divine Deities", set: "Divine Deities", rarity: "SSR", petId: "solar-phoenix", stage: 5, isShiny: true, bg: "linear-gradient(135deg,#991b1b,#f97316,#fde047)", ownedCount: 1 },
    { id: "petcard-poke-04-ssr", name: "Rayquaza — Dragon Ascent", subtitle: "Pokémon Legends", set: "Pokémon Legends", rarity: "SSR", petId: "rayquaza", stage: 4, isShiny: true, bg: "linear-gradient(135deg,#064e3b,#10b981,#fde047)", ownedCount: 1 },
    { id: "petcard-anime-01-ssr", name: "Goku — Ultra Instinct", subtitle: "Anime Heroes", set: "Anime Heroes", rarity: "SSR", petId: "goku", stage: 5, isShiny: true, bg: "linear-gradient(135deg,#0f172a,#38bdf8,#e2e8f0)", ownedCount: 1 },
    { id: "petcard-av-01-ssr", name: "Doctor Doom — God Emperor", subtitle: "Avengers: Doomsday", set: "Avengers: Doomsday", rarity: "SSR", petId: "doctor-doom", stage: 5, isShiny: true, bg: "linear-gradient(135deg,#052e16,#16a34a,#fde047)", ownedCount: 1 },
    { id: "petcard-cozy-05-sr", name: "Cosmic Slime — Nebula Core", subtitle: "Cozy Classic", set: "Cozy Classic", rarity: "SR", petId: "cosmic-slime", stage: 4, isShiny: false, bg: "linear-gradient(135deg,#3b0764,#7c3aed,#22d3ee)", ownedCount: 1 },
    { id: "petcard-mystic-05-sr", name: "Zen Panda — Jade Grandmaster", subtitle: "Mystic Fantasy", set: "Mystic Fantasy", rarity: "SR", petId: "zen-panda", stage: 4, isShiny: false, bg: "linear-gradient(135deg,#065f46,#10b981,#a7f3d0)", ownedCount: 1 },
    { id: "petcard-wood-01-ssr", name: "Sakura Deer — Eternal Spring", subtitle: "Woodland & Sky", set: "Woodland & Sky", rarity: "SSR", petId: "sakura-deer", stage: 5, isShiny: true, bg: "linear-gradient(135deg,#f472b6,#fbcfe8,#fde047)", ownedCount: 1 },
    { id: "petcard-deity2-01-ssr", name: "Chrono Dragon — Infinity God", subtitle: "Mythic Deities II", set: "Mythic Deities II", rarity: "SSR", petId: "chrono-dragon", stage: 5, isShiny: true, bg: "linear-gradient(135deg,#0f172a,#0284c7,#fde047)", ownedCount: 1 },
    { id: "petcard-cozy-09-r", name: "Star Fox — Neon Dash", subtitle: "Cozy Classic", set: "Cozy Classic", rarity: "R", petId: "star-fox", stage: 2, isShiny: false, bg: "linear-gradient(135deg,#312e81,#4f46e5,#22d3ee)", ownedCount: 1 }
  ];

  /* ==================== WEB AUDIO SYNTH SFX ==================== */
  let sfxMuted = storage.get(SFX_MUTE_KEY, false);
  let audioCtx = null;

  function getAudioCtx() {
    if (sfxMuted) return null;
    try {
      if (!audioCtx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (Ctx) audioCtx = new Ctx();
      }
      if (audioCtx && audioCtx.state === "suspended") {
        audioCtx.resume().catch(() => {});
      }
      return audioCtx;
    } catch {
      return null;
    }
  }

  function triggerArcadeVisualFx(type) {
    const arcadeView = document.getElementById("view-arcade");
    if (!arcadeView || !arcadeView.classList.contains("is-active")) return;
    if (!["win", "crit", "streak", "hit", "lose"].includes(type)) return;

    const host =
      arcadeView.querySelector(".cg-arena-card") ||
      arcadeView.querySelector(".bento-card") ||
      document.getElementById("arcade-root");
    if (!host) return;

    // Trigger arena pulse / shake class
    host.classList.remove("ag-fx-win-glow", "ag-fx-shake", "ag-fx-lose-flash");
    void host.offsetWidth;
    if (type === "win") host.classList.add("ag-fx-win-glow");
    else if (type === "crit" || type === "hit") host.classList.add("ag-fx-shake");
    else if (type === "lose") host.classList.add("ag-fx-lose-flash", "ag-fx-shake");

    // Particle burst + floating callout overlay
    let layer = document.getElementById("ag-global-fx-layer");
    if (!layer) {
      layer = document.createElement("div");
      layer.id = "ag-global-fx-layer";
      layer.className = "ag-global-fx-layer";
      document.body.appendChild(layer);
    }

    const burst = document.createElement("div");
    burst.className = `ag-fx-burst is-${type}`;
    const count = type === "win" ? 26 : type === "crit" ? 18 : type === "streak" ? 12 : 0;
    const colors =
      type === "crit"
        ? ["#facc15", "#f97316", "#ef4444", "#ffffff"]
        : type === "streak"
        ? ["#c084fc", "#38bdf8", "#fde047"]
        : ["#fde047", "#f472b6", "#38bdf8", "#34d399", "#a855f7"];

    const sparksHtml = Array.from({ length: count }, (_, i) => {
      const ang = (360 / Math.max(1, count)) * i + (i % 3) * 5;
      const dist = (type === "win" ? 120 : 85) + (i % 5) * 34;
      const sym = i % 3 === 0 ? "✦" : i % 3 === 1 ? "★" : "•";
      return `<span class="ag-fx-spark" style="--ang:${ang}deg;--dist:${dist}px;color:${colors[i % colors.length]};">${sym}</span>`;
    }).join("");

    const slashHtml = type === "crit" ? `<div class="ag-fx-slash"></div>` : "";
    const bannerText =
      type === "win"
        ? "✨ VICTORY!! ✨"
        : type === "crit"
        ? "⚡ CRITICAL HIT!!"
        : type === "streak"
        ? "🔥 COMBO STREAK!!"
        : "";
    const bannerHtml = bannerText ? `<div class="ag-fx-callout is-${type}">${bannerText}</div>` : "";

    burst.innerHTML = slashHtml + sparksHtml + bannerHtml;
    layer.appendChild(burst);
    setTimeout(() => burst.remove(), 1100);
  }

  function playSfx(type) {
    triggerArcadeVisualFx(type);
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const beep = (freq, dur, wave = "triangle", gainVal = 0.08, delay = 0) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, now + delay);
      gain.gain.setValueAtTime(gainVal, now + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + dur);
    };

    if (type === "flip") {
      beep(520, 0.07, "sine", 0.06, 0);
      beep(740, 0.08, "triangle", 0.05, 0.04);
    } else if (type === "hit") {
      beep(190, 0.14, "sawtooth", 0.09, 0);
      beep(110, 0.16, "square", 0.07, 0.05);
    } else if (type === "crit") {
      beep(240, 0.12, "sawtooth", 0.11, 0);
      beep(480, 0.14, "triangle", 0.1, 0.05);
      beep(880, 0.22, "sine", 0.1, 0.1);
    } else if (type === "guard") {
      beep(340, 0.12, "sine", 0.07, 0);
      beep(510, 0.14, "sine", 0.06, 0.06);
    } else if (type === "win") {
      beep(523.25, 0.12, "triangle", 0.09, 0);
      beep(659.25, 0.12, "triangle", 0.09, 0.1);
      beep(783.99, 0.14, "triangle", 0.1, 0.2);
      beep(1046.5, 0.28, "sine", 0.11, 0.32);
    } else if (type === "lose") {
      beep(330, 0.15, "sawtooth", 0.07, 0);
      beep(262, 0.18, "sawtooth", 0.07, 0.14);
      beep(196, 0.26, "triangle", 0.08, 0.28);
    } else if (type === "streak") {
      beep(660, 0.09, "triangle", 0.08, 0);
      beep(990, 0.14, "sine", 0.08, 0.07);
    }
  }

  /* ==================== CARD POOL & COMBAT STAT ENGINE ==================== */
  const SET_ELEMENT_MAP = {
    Sirens: { key: "flame", label: "Flame", icon: "🔥", beats: "breeze" },
    Glam: { key: "flame", label: "Flame", icon: "🔥", beats: "breeze" },
    Beach: { key: "wave", label: "Wave", icon: "🌊", beats: "flame" },
    Summer: { key: "wave", label: "Wave", icon: "🌊", beats: "flame" },
    Idol: { key: "breeze", label: "Spark", icon: "⚡", beats: "wave" },
    Chill: { key: "breeze", label: "Spark", icon: "⚡", beats: "wave" },
    Luxe: { key: "royal", label: "Royal", icon: "💎", beats: "shadow" },
    Angel: { key: "royal", label: "Royal", icon: "💎", beats: "shadow" },
    Noir: { key: "shadow", label: "Noir", icon: "🌙", beats: "royal" }
  };

  function hashString(str) {
    let h = 2166136261;
    const s = String(str || "");
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return Math.abs(h);
  }

  function getCardPool() {
    const raw = window.MyHavenGacha?.getAllCards?.() || [];
    const usable = raw.filter((c) => c && (c.petId || c.image));
    return usable.length >= 6 ? usable : FALLBACK_CARDS;
  }

  function getCardElement(card) {
    return SET_ELEMENT_MAP[card?.set] || { key: "breeze", label: "Spark", icon: "⚡", beats: "wave" };
  }

  function getElementMultiplier(attackerCard, defenderCard) {
    const a = getCardElement(attackerCard);
    const d = getCardElement(defenderCard);
    if (a.beats === d.key) return 1.25;
    if (d.beats === a.key) return 0.85;
    return 1.0;
  }

  function getCardCombatStats(card, useOwnedLevel = true) {
    if (!card) return { atk: 100, def: 80, spd: 50, hp: 300, power: 230, level: 1, element: getCardElement(null) };
    const rarity = String(card.rarity || "N").toUpperCase();
    const h = hashString(card.id || card.name);

    const baseByRarity = {
      SSR: { atk: 245, def: 195, spd: 82, hp: 560 },
      SR: { atk: 195, def: 158, spd: 68, hp: 460 },
      R: { atk: 152, def: 125, spd: 55, hp: 380 },
      N: { atk: 120, def: 100, spd: 44, hp: 320 }
    };
    const base = baseByRarity[rarity] || baseByRarity.N;

    // Deterministic per-card variation so every card feels unique!
    const atkVar = (h % 38) - 14;
    const defVar = ((h >> 4) % 34) - 12;
    const spdVar = ((h >> 8) % 22) - 8;

    const ownedCount = useOwnedLevel ? Math.max(1, card.ownedCount || 1) : 1;
    const lvlBonus = Math.min(8, ownedCount - 1);
    const mult = 1 + lvlBonus * 0.06;

    const atk = Math.round((base.atk + atkVar) * mult);
    const def = Math.round((base.def + defVar) * mult);
    const spd = Math.min(99, Math.round(base.spd + spdVar + lvlBonus * 2));
    const hp = Math.round((base.hp + (atkVar + defVar)) * mult);
    const power = Math.round(atk * 2.4 + def * 1.9 + spd * 3.1);

    return {
      atk,
      def,
      spd,
      hp,
      power,
      level: ownedCount,
      element: getCardElement(card)
    };
  }

  function shuffleArray(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function shortCardName(card) {
    if (!card || !card.name) return "Unknown Card";
    return card.name.split("—")[0].trim();
  }

  const PASSIVE_SKILLS = [
    { id: "first_strike", icon: "👑", name: "First Strike", desc: "รอบแรกพลัง +15%" },
    { id: "comeback", icon: "🔥", name: "Comeback", desc: "แต้มตามหลัง พลัง +22%" },
    { id: "crit_master", icon: "⚡", name: "Crit Master", desc: "โอกาส CRIT x1.8" },
    { id: "iron_guard", icon: "🛡️", name: "Iron Counter", desc: "Guard สวนกลับ +20%" },
    { id: "aura_surge", icon: "✨", name: "Aura Surge", desc: "เก็บ Aura +20% เพิ่ม" },
    { id: "final_encore", icon: "🌟", name: "Final Encore", desc: "รอบตัดสินพลัง +18%" }
  ];

  function getCardPassiveSkill(card) {
    if (!card) return PASSIVE_SKILLS[0];
    const h = hashString((card.id || "") + "|" + (card.name || ""));
    return PASSIVE_SKILLS[h % PASSIVE_SKILLS.length];
  }

  function getCardGroupTag(card) {
    const sub = String(card?.subtitle || "");
    const parts = sub.split("·").map((s) => s.trim()).filter(Boolean);
    return parts[0] || card?.set || "Idol";
  }

  function getHandSynergy(hand) {
    if (!Array.isArray(hand) || hand.length === 0) return { label: "", bonusPct: 0 };
    const groupCounts = {};
    let ssrCount = 0;
    hand.forEach((c) => {
      if (c.rarity === "SSR") ssrCount++;
      const g = getCardGroupTag(c);
      if (g && !g.includes("Solo")) {
        groupCounts[g] = (groupCounts[g] || 0) + 1;
      }
    });
    const topGroup = Object.entries(groupCounts).sort((a, b) => b[1] - a[1])[0];
    if (topGroup && topGroup[1] >= 2) {
      return { label: `✨ ${topGroup[0]} Duo/Squad (+12% พลัง)`, bonusPct: 12 };
    }
    if (ssrCount >= 2) {
      return { label: `👑 All-Star SSR (${ssrCount} ใบ · +10% พลัง)`, bonusPct: 10 };
    }
    return { label: `🎵 Idol Harmony (+5% พลัง)`, bonusPct: 5 };
  }

  function renderPhotoCardVisual(card, opts = {}) {
    const {
      compact = false,
      showStats = true,
      showSkill = false,
      hidden = false,
      selected = false,
      used = false,
      overdrive = false,
      badgeText = "",
      cornerRank = "",
      cornerSuit = "",
      isRedSuit = false
    } = opts;

    const rLower = String(card?.rarity || "N").toLowerCase();
    const stats = getCardCombatStats(card, opts.useOwnedLevel !== false);
    const skill = getCardPassiveSkill(card);

    if (hidden) {
      return `
        <div class="cg-photo-card is-facedown ${compact ? "is-compact" : ""}">
          <div class="cg-card-back-art">
            <span class="cg-back-emblem">✦</span>
            <span class="cg-back-label">MYHAVEN</span>
            <span class="cg-back-sub">PHOTO CARD</span>
          </div>
        </div>
      `;
    }

    return `
      <div class="cg-photo-card rarity-${rLower} ${compact ? "is-compact" : ""} ${selected ? "is-selected" : ""} ${used ? "is-used" : ""} ${overdrive ? "is-overdrive" : ""}">
        <div class="cg-photo-media">
          ${
            card.petId && window.MyHavenPetSvg?.renderPetSvg
              ? `<div class="gacha-pet-mini-thumb" style="background:${escapeHtml(card.bg || "linear-gradient(135deg,#6366f1,#a855f7)")};padding:8px;">${window.MyHavenPetSvg.renderPetSvg(card.petId, "none", card.stage || 1, Boolean(card.isShiny))}</div>`
              : `<img src="${escapeHtml(card.image || "")}" alt="${escapeHtml(card.name)}" loading="lazy" decoding="async" onerror="this.style.opacity='0.15';" />`
          }
          <div class="cg-photo-scrim"></div>
          ${
            cornerRank
              ? `<span class="cg-bj-corner ${isRedSuit ? "is-red" : ""}">${escapeHtml(cornerRank)}<small>${escapeHtml(cornerSuit)}</small></span>`
              : `<span class="cg-rarity-tag rarity-${rLower}">${escapeHtml(card.rarity || "N")}</span>`
          }
          ${
            showStats
              ? `<span class="cg-power-pill" title="พลังรวม (Total Power)">⚡ ${stats.power}</span>`
              : `<span class="cg-elem-tag" title="${escapeHtml(stats.element.label)}">${stats.element.icon}</span>`
          }
          ${badgeText ? `<span class="cg-float-badge">${escapeHtml(badgeText)}</span>` : ""}
        </div>
        <div class="cg-photo-footer">
          <div class="cg-photo-name" title="${escapeHtml(card.name)}">${escapeHtml(shortCardName(card))}</div>
          ${
            showStats
              ? `<div class="cg-stat-row">
                   <span title="Attack">⚔️ ${stats.atk}</span>
                   <span title="Defense">🛡️ ${stats.def}</span>
                   <span title="Speed / Crit">💨 ${stats.spd}</span>
                 </div>`
              : `<div class="cg-photo-set">${escapeHtml(card.set || "Collection")}</div>`
          }
          ${
            showSkill
              ? `<div class="cg-skill-tag" title="${escapeHtml(skill.desc)}">${skill.icon} ${escapeHtml(skill.name)}: ${escapeHtml(skill.desc)}</div>`
              : ""
          }
        </div>
      </div>
    `;
  }

  /* =====================================================================
     GAME 1: CARD CLASH 3v3 — TACTICAL PHOTO CARD BATTLE
     ===================================================================== */
  let clashStats = storage.get(CLASH_STATS_KEY, {
    wins: 0,
    losses: 0,
    draws: 0,
    streak: 0,
    bestStreak: 0
  });

  const CLASH_DIFFICULTY = {
    chill: { label: "โหมดชิล", mult: 0.88, rewardTokens: 1, rewardDust: 20, payoutMult: 1.7 },
    pro: { label: "โหมดโปร", mult: 1.0, rewardTokens: 1, rewardDust: 30, payoutMult: 2.0 },
    boss: { label: "โหมดบอส 🔥", mult: 1.12, rewardTokens: 2, rewardDust: 45, payoutMult: 2.6 }
  };

  const CLASH_BET_PRESETS = [0, 20, 50, 100, 250];

  let clashState = {
    deckMode: "draft", // draft | owned
    difficulty: "pro", // chill | pro | boss
    betAmount: 0,
    betLocked: false,
    betPayout: 0,
    round: 1,
    maxRounds: 3,
    playerScore: 0,
    aiScore: 0,
    playerAura: 50,
    aiAura: 50,
    overdriveLeft: 1,
    overdriveArmed: false,
    playerHand: [],
    aiHand: [],
    usedPlayerIds: [],
    usedAiIds: [],
    selectedCardIdx: 0,
    selectedStance: "strike", // strike | guard | burst
    previewAiIdx: 0,
    resolving: false,
    lastClash: null,
    finished: false,
    matchResult: null, // win | lose | draw
    logs: []
  };

  function pickBalancedHand(pool, count = 5, preferOwned = false) {
    let source = pool;
    if (preferOwned) {
      const owned = pool.filter((c) => (c.ownedCount || 0) > 0);
      if (owned.length >= count) source = owned;
    }

    const ssr = shuffleArray(source.filter((c) => c.rarity === "SSR"));
    const sr = shuffleArray(source.filter((c) => c.rarity === "SR"));
    const rn = shuffleArray(source.filter((c) => c.rarity === "R" || c.rarity === "N"));

    const hand = [];
    const pushUnique = (list, n) => {
      for (const c of list) {
        if (hand.length >= count || n <= 0) break;
        if (!hand.some((x) => x.id === c.id)) {
          hand.push(c);
          n--;
        }
      }
    };

    pushUnique(ssr, 2);
    pushUnique(sr, 2);
    pushUnique(rn, 1);
    pushUnique(shuffleArray(source), count - hand.length);
    return shuffleArray(hand);
  }

  function startNewClashMatch(force = false) {
    if (!force && clashState.betLocked && !clashState.finished && clashState.betAmount > 0) {
      const ok = window.confirm(
        `คุณวางเดิมพันไว้ ${clashState.betAmount.toLocaleString()} ✧ ในแมตช์นี้ หากเริ่มใหม่กลางคันจะเสียเงินเดิมพันทันที ยืนยันหรือไม่?`
      );
      if (!ok) return;
      recordWagerResult(clashState.betAmount, 0);
    }

    const pool = getCardPool();
    const useOwned = clashState.deckMode === "owned";
    const ownedCount = pool.filter((c) => (c.ownedCount || 0) > 0).length;

    if (useOwned && ownedCount < 5) {
      clashState.deckMode = "draft";
      toast("การ์ดในคลังยังมีไม่ครบ 5 ใบ — สลับเป็นโหมดสุ่มดราฟต์ให้อัตโนมัติ", "warn");
    }

    const pHand = pickBalancedHand(pool, 5, clashState.deckMode === "owned");
    const aiPool = pool.filter((c) => !pHand.some((p) => p.id === c.id));
    const aHand = pickBalancedHand(aiPool.length >= 5 ? aiPool : pool, 5, false);

    const safeBet = getStardustBalance() >= clashState.betAmount ? clashState.betAmount : 0;

    clashState = {
      ...clashState,
      betAmount: safeBet,
      betLocked: false,
      betPayout: 0,
      round: 1,
      playerScore: 0,
      aiScore: 0,
      playerAura: 50,
      aiAura: 50,
      overdriveLeft: 1,
      overdriveArmed: false,
      playerHand: pHand,
      aiHand: aHand,
      usedPlayerIds: [],
      usedAiIds: [],
      selectedCardIdx: 0,
      selectedStance: "strike",
      previewAiIdx: 0,
      resolving: false,
      lastClash: null,
      finished: false,
      matchResult: null,
      logs: ["เริ่มดวลพลังการ์ด 3 รอบ! แตะเลือกการ์ดแล้วกดท่าปะทะได้เลย (มี Overdrive +25% ให้ใช้ 1 ครั้ง!)"]
    };
    renderClashGame();
  }

  function resolveClashRound(stanceOverride) {
    if (clashState.resolving || clashState.finished) return;
    const pCard = clashState.playerHand[clashState.selectedCardIdx];
    const aCard = clashState.aiHand[clashState.previewAiIdx];
    if (!pCard || !aCard) return;

    const stance = stanceOverride || clashState.selectedStance || "strike";
    clashState.selectedStance = stance;
    if (stance === "burst" && clashState.playerAura < 100) {
      toast("เกจ Aura ยังไม่เต็ม 100% — ใช้ โจมตี หรือ สวนกลับ เพื่อชาร์จก่อนนะ!", "warn");
      return;
    }

    // Lock Stardust stake on first round
    if (!clashState.betLocked && clashState.betAmount > 0) {
      if (!spendStardust(clashState.betAmount, "เดิมพัน Card Clash 3v3", { silent: true })) {
        return;
      }
      clashState.betLocked = true;
    }

    clashState.resolving = true;

    // AI picks stance smartly
    let aiStance = "strike";
    if (clashState.aiAura >= 100 && Math.random() < 0.72) {
      aiStance = "burst";
    } else if (clashState.difficulty === "boss" && stance === "strike" && Math.random() < 0.36) {
      aiStance = "guard";
    } else if (Math.random() < 0.32) {
      aiStance = "guard";
    }

    const diffMeta = CLASH_DIFFICULTY[clashState.difficulty] || CLASH_DIFFICULTY.pro;
    const pStats = getCardCombatStats(pCard, clashState.deckMode === "owned");
    const aRawStats = getCardCombatStats(aCard, false);
    const aStats = {
      ...aRawStats,
      atk: Math.round(aRawStats.atk * diffMeta.mult),
      def: Math.round(aRawStats.def * diffMeta.mult),
      power: Math.round(aRawStats.power * diffMeta.mult)
    };

    const pSkill = getCardPassiveSkill(pCard);
    const synergy = getHandSynergy(clashState.playerHand);
    const pElemMult = getElementMultiplier(pCard, aCard);
    const aElemMult = getElementMultiplier(aCard, pCard);

    let pMult = 1 + (synergy.bonusPct || 0) / 100;
    let aMult = 1.0;
    const notes = [];

    // Overdrive Boost (+25% one-time)
    let usedOverdrive = false;
    if (clashState.overdriveArmed && clashState.overdriveLeft > 0) {
      pMult *= 1.25;
      clashState.overdriveLeft -= 1;
      clashState.overdriveArmed = false;
      usedOverdrive = true;
      notes.push("⚡ Overdrive +25% พลัง!");
    }

    // Passive Skill triggers
    if (pSkill.id === "first_strike" && clashState.round === 1) {
      pMult *= 1.15;
      notes.push("👑 First Strike +15%");
    } else if (pSkill.id === "comeback" && clashState.playerScore < clashState.aiScore) {
      pMult *= 1.22;
      notes.push("🔥 Comeback Spirit +22%");
    } else if (pSkill.id === "final_encore" && clashState.round >= clashState.maxRounds) {
      pMult *= 1.18;
      notes.push("🌟 Final Encore +18%");
    }

    // Stance effects
    if (stance === "burst") {
      pMult *= 1.6;
      clashState.playerAura = 0;
      notes.push("🔥 MAX BURST x1.60!");
    } else if (stance === "guard") {
      if (aiStance === "strike") {
        const guardBoost = pSkill.id === "iron_guard" ? 1.48 : 1.3;
        pMult *= guardBoost;
        aMult *= 0.78;
        notes.push(pSkill.id === "iron_guard" ? "🛡️ Iron Counter สวนกลับสุดแรง!" : "🛡️ สวนกลับสำเร็จ +30%!");
      } else if (aiStance === "burst") {
        pMult *= 0.96;
        aMult *= 0.85;
        notes.push("🛡️ ตั้งการ์ดลดดาเมจ Burst!");
      } else {
        notes.push("🛡️ ทั้งสองฝ่ายตั้งการ์ดวัดพลัง DEF!");
      }
    }

    if (aiStance === "burst") {
      aMult *= 1.5;
      clashState.aiAura = 0;
    } else if (aiStance === "guard" && stance === "strike") {
      aMult *= 1.24;
      pMult *= 0.82;
      notes.push("⚠️ AI ตั้งการ์ดสวนกลับได้!");
    }

    const baseCritChance = Math.min(0.45, pStats.spd / 200);
    const finalCritChance = pSkill.id === "crit_master" ? Math.min(0.75, baseCritChance * 1.8) : baseCritChance;
    const pCrit = stance === "burst" || Math.random() < finalCritChance;
    const aCrit = Math.random() < Math.min(0.36, aStats.spd / 240);

    const pBasePower = stance === "guard"
      ? pStats.def * 2.2 + pStats.atk * 1.1 + pStats.spd * 1.5
      : pStats.power;
    const aBasePower = aiStance === "guard"
      ? aStats.def * 2.2 + aStats.atk * 1.1 + aStats.spd * 1.5
      : aStats.power;

    const pDamage = Math.round(pBasePower * pMult * pElemMult * (pCrit ? 1.25 : 1) * (0.95 + Math.random() * 0.1));
    const aDamage = Math.round(aBasePower * aMult * aElemMult * (aCrit ? 1.22 : 1) * (0.95 + Math.random() * 0.1));

    let roundWinner = "draw";
    if (pDamage > aDamage) {
      roundWinner = "player";
      clashState.playerScore += 1;
      playSfx(pCrit || stance === "burst" || usedOverdrive ? "crit" : "hit");
    } else if (aDamage > pDamage) {
      roundWinner = "ai";
      clashState.aiScore += 1;
      playSfx("hit");
    } else {
      playSfx("guard");
    }

    // Build Aura for next round
    if (stance !== "burst") {
      const auraGain = (stance === "guard" ? 50 : 40) + (pSkill.id === "aura_surge" ? 20 : 0);
      clashState.playerAura = Math.min(100, clashState.playerAura + auraGain);
    }
    if (aiStance !== "burst") {
      clashState.aiAura = Math.min(100, clashState.aiAura + (aiStance === "guard" ? 45 : 35));
    }

    clashState.usedPlayerIds.push(pCard.id);
    clashState.usedAiIds.push(aCard.id);

    const stanceLabel = { strike: "⚔️ โจมตี", guard: "🛡️ สวนกลับ", burst: "🔥 ไม้ตาย" };
    const stanceNote = notes.join(" · ");
    clashState.lastClash = {
      round: clashState.round,
      pCard,
      aCard,
      pDamage,
      aDamage,
      pCrit,
      aCrit,
      pElemMult,
      aElemMult,
      pStance: stanceLabel[stance],
      aStance: stanceLabel[aiStance],
      stanceNote,
      roundWinner
    };

    const roundMsg =
      roundWinner === "player"
        ? `รอบ ${clashState.round}: ${shortCardName(pCard)} (${pDamage}${pCrit ? " CRIT!" : ""}) ชนะ ${shortCardName(aCard)} (${aDamage})!`
        : roundWinner === "ai"
        ? `รอบ ${clashState.round}: ${shortCardName(aCard)} (${aDamage}) เฉือนชนะ ${shortCardName(pCard)} (${pDamage})`
        : `รอบ ${clashState.round}: เสมอกันที่ ${pDamage} พลัง!`;

    clashState.logs = [roundMsg, ...(stanceNote ? [stanceNote] : []), ...clashState.logs].slice(0, 6);

    // Check match completion (best of 3 or 3 rounds done)
    const isOver = clashState.playerScore >= 2 || clashState.aiScore >= 2 || clashState.round >= clashState.maxRounds;

    if (isOver) {
      clashState.finished = true;
      const stake = clashState.betLocked ? clashState.betAmount : 0;
      if (clashState.playerScore > clashState.aiScore) {
        clashState.matchResult = "win";
        clashStats.wins += 1;
        clashStats.streak += 1;
        clashStats.bestStreak = Math.max(clashStats.bestStreak, clashStats.streak);
        const streakBonusDust = Math.min(30, (clashStats.streak - 1) * 5);
        window.MyHavenGacha?.earnArcadeReward?.(
          diffMeta.rewardTokens,
          diffMeta.rewardDust + streakBonusDust,
          `Card Clash 3v3 (${diffMeta.label})`
        );
        if (stake > 0) {
          const payout = Math.round(stake * (diffMeta.payoutMult || 2));
          clashState.betPayout = payout;
          addStardust(payout, `ชนะเดิมพัน Card Clash (${diffMeta.label})`, { sfx: "SSR" });
          recordWagerResult(stake, payout);
        }
        setTimeout(() => playSfx("win"), 260);
      } else if (clashState.aiScore > clashState.playerScore) {
        clashState.matchResult = "lose";
        clashStats.losses += 1;
        clashStats.streak = 0;
        if (stake > 0) {
          clashState.betPayout = 0;
          recordWagerResult(stake, 0);
          toast(`💸 เสียเดิมพัน -${stake.toLocaleString()} ✧ ใน Card Clash`, "warn");
        }
        setTimeout(() => playSfx("lose"), 260);
      } else {
        clashState.matchResult = "draw";
        clashStats.draws += 1;
        window.MyHavenGacha?.earnArcadeReward?.(0, 10, "Card Clash 3v3 (เสมอ)");
        if (stake > 0) {
          clashState.betPayout = stake;
          addStardust(stake, "คืนเดิมพัน Card Clash (เสมอ)", { silent: false });
          recordWagerResult(stake, stake);
        }
      }
      storage.set(CLASH_STATS_KEY, clashStats);
    } else {
      clashState.round += 1;
      // Pick next unused cards
      const nextP = clashState.playerHand.findIndex((c) => !clashState.usedPlayerIds.includes(c.id));
      const nextA = clashState.aiHand.findIndex((c) => !clashState.usedAiIds.includes(c.id));
      clashState.selectedCardIdx = nextP >= 0 ? nextP : 0;
      clashState.previewAiIdx = nextA >= 0 ? nextA : 0;
      if (clashState.selectedStance === "burst" && clashState.playerAura < 100) {
        clashState.selectedStance = "strike";
      }
    }

    clashState.resolving = false;
    renderClashGame();
  }

  function renderClashGame() {
    const host = document.getElementById("cg-clash-root");
    if (!host) return;
    if (clashState.playerHand.length === 0) {
      startNewClashMatch();
      return;
    }

    const pCard = clashState.playerHand[clashState.selectedCardIdx] || clashState.playerHand[0];
    const aCard = clashState.aiHand[clashState.previewAiIdx] || clashState.aiHand[0];
    const diffMeta = CLASH_DIFFICULTY[clashState.difficulty] || CLASH_DIFFICULTY.pro;
    const synergy = getHandSynergy(clashState.playerHand);
    const pStats = getCardCombatStats(pCard, clashState.deckMode === "owned");
    const aStats = getCardCombatStats(aCard, false);
    const elemMult = getElementMultiplier(pCard, aCard);
    const estPlayerPower = Math.round(
      pStats.power * (1 + synergy.bonusPct / 100) * (clashState.overdriveArmed ? 1.25 : 1) * elemMult
    );
    const estAiPower = Math.round(aStats.power * diffMeta.mult);
    const pBarPct = Math.max(18, Math.min(82, Math.round((estPlayerPower / Math.max(1, estPlayerPower + estAiPower)) * 100)));
    const powerOutlook =
      estPlayerPower >= estAiPower * 1.06
        ? `<span class="cg-adv-pill is-good">⚡ พลังนำ +${estPlayerPower - estAiPower} ได้เปรียบ!</span>`
        : estPlayerPower <= estAiPower * 0.94
        ? `<span class="cg-adv-pill is-bad">⚡ ตามอยู่ ${estAiPower - estPlayerPower} — ลอง Guard หรือ Overdrive!</span>`
        : `<span class="cg-adv-pill">⚡ พลังสูสี! วัดกันที่ท่า &amp; CRIT</span>`;

    const last = clashState.lastClash;
    const lastTotal = last ? Math.max(1, last.pDamage + last.aDamage) : 1;
    const lastPlayerPct = last ? Math.max(15, Math.min(85, Math.round((last.pDamage / lastTotal) * 100))) : 50;

    host.innerHTML = `
      <article class="bento-card cg-arena-card">
        <div class="cg-top-bar">
          <div class="card-title-group">
            <span class="card-badge badge-violet">IDOL POWER BATTLE</span>
            <h2 class="card-title">⚔️ Card Clash — ดวลพลังไอดอล 3 รอบ</h2>
            <p class="view-subtitle" style="margin:2px 0 0;">เลือกการ์ดพลังสูง + กดท่าปะทะในคลิกเดียว! ชนะ 2 ใน 3 รอบรับเหรียญกาชา</p>
          </div>
          <div class="cg-top-controls">
            <span class="count-pill">🔥 Streak ${clashStats.streak} (Best ${clashStats.bestStreak})</span>
            <span class="count-pill">W ${clashStats.wins} · L ${clashStats.losses}</span>
            <button type="button" class="pill-chip" id="cg-sfx-toggle">${sfxMuted ? "🔇 ปิดเสียง" : "🔊 เสียง FX"}</button>
            <button type="button" class="btn-pill btn-gacha-violet btn-sm" id="cg-clash-new-btn">🔄 สุ่มเด็คใหม่</button>
          </div>
        </div>

        <div class="cg-mode-strip">
          <div class="cg-chip-group">
            <span class="cg-strip-label">เด็ค:</span>
            <button type="button" class="pill-chip ${clashState.deckMode === "draft" ? "is-active" : ""}" data-clash-deck="draft">🎲 สุ่มดราฟต์ 5 ใบ</button>
            <button type="button" class="pill-chip ${clashState.deckMode === "owned" ? "is-active" : ""}" data-clash-deck="owned">💎 การ์ดในคลังฉัน</button>
            <span class="cg-synergy-pill">${escapeHtml(synergy.label)}</span>
          </div>
          <div class="cg-chip-group">
            <span class="cg-strip-label">ระดับ:</span>
            ${Object.entries(CLASH_DIFFICULTY)
              .map(
                ([k, meta]) =>
                  `<button type="button" class="pill-chip ${clashState.difficulty === k ? "is-active" : ""}" data-clash-diff="${k}" ${clashState.betLocked && !clashState.finished ? "disabled" : ""}>${meta.label}</button>`
              )
              .join("")}
          </div>
        </div>

        <!-- Stardust Betting Strip -->
        <div class="cg-bet-strip ${clashState.betAmount > 0 ? "is-wager-active" : ""}">
          <div class="cg-bet-strip-left">
            <span class="cg-bet-badge">✧ เดิมพัน Stardust</span>
            <div class="cg-chip-group">
              ${CLASH_BET_PRESETS.map((amt) => {
                const cantAfford = amt > 0 && !clashState.betLocked && getStardustBalance() < amt;
                const locked = clashState.betLocked && !clashState.finished;
                return `<button type="button" class="pill-chip cg-bet-chip ${clashState.betAmount === amt ? "is-active" : ""}" data-clash-bet="${amt}" ${locked || cantAfford ? "disabled" : ""}>${amt === 0 ? "เล่นฟรี" : `${amt} ✧`}</button>`;
              }).join("")}
            </div>
          </div>
          <div class="cg-bet-strip-right">
            ${
              clashState.betAmount > 0
                ? `<span class="cg-bet-payout-note">${
                    clashState.betLocked && !clashState.finished ? "🔒 วางเดิมพันแล้ว" : "ชนะรับ"
                  } <strong>${Math.round(clashState.betAmount * (diffMeta.payoutMult || 2)).toLocaleString()} ✧</strong> (×${diffMeta.payoutMult})</span>`
                : `<span class="cg-bet-payout-note">เลือกเดิมพันเพื่อลุ้นรับสูงสุด ×${diffMeta.payoutMult} ✧</span>`
            }
            ${renderWagerWalletSummary()}
          </div>
        </div>

        <!-- Scoreboard & Aura -->
        <div class="cg-scoreboard">
          <div class="cg-score-side is-player">
            <div class="cg-score-label">คุณ (YOU)</div>
            <div class="cg-score-dots">
              ${[0, 1].map((i) => `<span class="cg-score-dot ${clashState.playerScore > i ? "is-filled" : ""}"></span>`).join("")}
            </div>
            <div class="cg-aura-wrap">
              <span>✨ Aura ${clashState.playerAura}%</span>
              <div class="cg-aura-bar"><div class="cg-aura-fill" style="width:${clashState.playerAura}%"></div></div>
            </div>
          </div>

          <div class="cg-round-center">
            <span class="cg-round-pill">${clashState.finished ? "MATCH END" : `ROUND ${clashState.round} / ${clashState.maxRounds}`}</span>
            <div class="cg-score-big">${clashState.playerScore} — ${clashState.aiScore}</div>
            <small>รางวัลชนะ: +${diffMeta.rewardTokens} ✦ · +${diffMeta.rewardDust} ✧</small>
          </div>

          <div class="cg-score-side is-ai">
            <div class="cg-score-label">AI CHALLENGER</div>
            <div class="cg-score-dots">
              ${[0, 1].map((i) => `<span class="cg-score-dot is-ai-dot ${clashState.aiScore > i ? "is-filled" : ""}"></span>`).join("")}
            </div>
            <div class="cg-aura-wrap">
              <span>✨ Aura ${clashState.aiAura}%</span>
              <div class="cg-aura-bar"><div class="cg-aura-fill is-ai-fill" style="width:${clashState.aiAura}%"></div></div>
            </div>
          </div>
        </div>

        ${
          clashState.finished
            ? `<div class="cg-result-banner is-${clashState.matchResult}">
                <div>
                  <strong>${
                    clashState.matchResult === "win"
                      ? `🏆 ชัยชนะ! คุณคว้าชัย ${clashState.playerScore}–${clashState.aiScore} (Win Streak ${clashStats.streak})${
                          clashState.betLocked && clashState.betAmount > 0
                            ? ` · ✧ ชนะเดิมพันรับ +${clashState.betPayout.toLocaleString()} ✧ (กำไร +${(clashState.betPayout - clashState.betAmount).toLocaleString()} ✧)`
                            : ""
                        }`
                      : clashState.matchResult === "lose"
                      ? `💥 พ่ายแพ้ ${clashState.playerScore}–${clashState.aiScore}${
                          clashState.betLocked && clashState.betAmount > 0
                            ? ` · 💸 เสียเดิมพัน -${clashState.betAmount.toLocaleString()} ✧`
                            : " — ลองจัดการ์ดแก้ทางธาตุใหม่!"
                        }`
                      : `🤝 เสมอกัน ${clashState.playerScore}–${clashState.aiScore}! รับปลอบใจ +10 ✧${
                          clashState.betLocked && clashState.betAmount > 0
                            ? ` · คืนเดิมพัน ${clashState.betAmount.toLocaleString()} ✧`
                            : ""
                        }`
                  }</strong>
                </div>
                <button type="button" class="btn-pill btn-ink btn-sm" id="cg-clash-rematch-btn">⚔️ ดวลรอบต่อไป</button>
              </div>`
            : ""
        }

        <!-- Battle Stage -->
        <div class="cg-battle-stage">
          <div class="cg-fighter-slot is-player ${last && last.roundWinner === "player" ? "is-winner-pop" : last && last.roundWinner === "ai" ? "is-hit-shake" : ""}">
            <span class="cg-fighter-tag">การ์ดที่คุณส่งลงสนาม</span>
            ${renderPhotoCardVisual(clashState.finished && last ? last.pCard : pCard, {
              useOwnedLevel: clashState.deckMode === "owned",
              showSkill: true,
              overdrive: !clashState.finished && clashState.overdriveArmed,
              badgeText: last ? `⚡ ${last.pDamage}${last.pCrit ? " CRIT!" : ""}` : ""
            })}
          </div>

          <div class="cg-vs-column">
            <div class="cg-vs-badge">VS</div>

            ${
              !clashState.finished
                ? `<div class="cg-power-meter-box">
                    <div class="cg-power-meter-nums">
                      <strong class="is-player-pwr">⚡ ${estPlayerPower}</strong>
                      <span class="quiet-meta">พลังปะทะ</span>
                      <strong class="is-ai-pwr">${estAiPower} ⚡</strong>
                    </div>
                    <div class="cg-power-meter-track">
                      <div class="cg-power-meter-fill" style="width:${pBarPct}%;"></div>
                    </div>
                    ${powerOutlook}
                  </div>`
                : ""
            }

            ${
              last
                ? `<div class="cg-last-clash-box">
                    <div class="cg-last-clash-nums">
                      <span class="${last.roundWinner === "player" ? "is-win-num" : ""}">${last.pStance} · ⚡${last.pDamage}${last.pCrit ? " 💥" : ""}</span>
                      <span>vs</span>
                      <span class="${last.roundWinner === "ai" ? "is-win-num" : ""}">${last.aStance} · ⚡${last.aDamage}${last.aCrit ? " 💥" : ""}</span>
                    </div>
                    <div class="cg-power-meter-track is-result">
                      <div class="cg-power-meter-fill ${last.roundWinner === "player" ? "is-win" : "is-lose"}" style="width:${lastPlayerPct}%;"></div>
                    </div>
                    ${last.stanceNote ? `<div class="cg-stance-note">${escapeHtml(last.stanceNote)}</div>` : ""}
                  </div>`
                : `<div class="cg-last-clash-box">แตะเลือกการ์ดด้านล่าง แล้วกดปุ่มท่าเพื่อปะทะทันที!</div>`
            }

            ${
              !clashState.finished
                ? `<div class="cg-quick-moves">
                    <button type="button" class="cg-move-btn is-strike" data-clash-move="strike">
                      <span>⚔️ โจมตี</span>
                      <small>วัดพลังตรงๆ (+40% Aura)</small>
                    </button>
                    <button type="button" class="cg-move-btn is-guard" data-clash-move="guard">
                      <span>🛡️ สวนกลับ</span>
                      <small>ชนะทางโจมตี +30% (+50% Aura)</small>
                    </button>
                    <button type="button" class="cg-move-btn is-burst" data-clash-move="burst" ${clashState.playerAura < 100 ? "disabled" : ""}>
                      <span>🔥 ไม้ตาย MAX BURST</span>
                      <small>${clashState.playerAura >= 100 ? "พลัง x1.60 + การันตี CRIT!" : `สะสม Aura ${clashState.playerAura}/100%`}</small>
                    </button>
                  </div>
                  <button type="button" class="btn-pill ${clashState.overdriveArmed ? "btn-gacha-gold" : "btn-ghost"} btn-sm cg-overdrive-btn" id="cg-overdrive-btn" ${clashState.overdriveLeft <= 0 ? "disabled" : ""}>
                    ${
                      clashState.overdriveLeft <= 0
                        ? "⚡ ใช้ Overdrive ในเกมนี้แล้ว"
                        : clashState.overdriveArmed
                        ? "⚡ Overdrive เปิดอยู่! (+25% พลังรอบนี้ — กดยกเลิก)"
                        : "⚡ เปิด Overdrive (+25% พลัง · ใช้ได้ 1 ครั้ง/เกม)"
                    }
                  </button>`
                : ""
            }
          </div>

          <div class="cg-fighter-slot is-ai ${last && last.roundWinner === "ai" ? "is-winner-pop" : last && last.roundWinner === "player" ? "is-hit-shake" : ""}">
            <span class="cg-fighter-tag is-ai-tag">คู่แข่งรอบนี้ (AI)</span>
            ${renderPhotoCardVisual(clashState.finished && last ? last.aCard : aCard, {
              useOwnedLevel: false,
              showSkill: false,
              badgeText: last ? `⚡ ${last.aDamage}${last.aCrit ? " CRIT!" : ""}` : ""
            })}
          </div>
        </div>

        <!-- Player Hand -->
        <div class="cg-hand-section">
          <div class="cg-hand-head">
            <span class="section-mini-title">มือของคุณ (เลือกการ์ดลงสนาม)</span>
            <span class="quiet-meta">เหลือ ${clashState.playerHand.length - clashState.usedPlayerIds.length} ใบ</span>
          </div>
          <div class="cg-hand-grid">
            ${clashState.playerHand
              .map((card, idx) => {
                const used = clashState.usedPlayerIds.includes(card.id);
                const selected = !clashState.finished && idx === clashState.selectedCardIdx && !used;
                return `
                  <button type="button" class="cg-hand-btn" data-clash-card="${idx}" ${used || clashState.finished ? "disabled" : ""}>
                    ${renderPhotoCardVisual(card, { compact: true, selected, used, useOwnedLevel: clashState.deckMode === "owned" })}
                  </button>
                `;
              })
              .join("")}
          </div>
        </div>

        <!-- Battle Log -->
        <div class="cg-log-box">
          ${clashState.logs.map((line) => `<div class="cg-log-line">• ${escapeHtml(line)}</div>`).join("")}
        </div>
      </article>
    `;

    host.querySelector("#cg-sfx-toggle")?.addEventListener("click", () => {
      sfxMuted = !sfxMuted;
      storage.set(SFX_MUTE_KEY, sfxMuted);
      renderClashGame();
    });
    host.querySelector("#cg-clash-new-btn")?.addEventListener("click", () => startNewClashMatch(false));
    host.querySelector("#cg-clash-rematch-btn")?.addEventListener("click", () => startNewClashMatch(true));
    host.querySelectorAll("[data-clash-bet]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (btn.disabled) return;
        if (clashState.betLocked && !clashState.finished) return;
        const amt = Number(btn.dataset.clashBet) || 0;
        if (amt > 0 && getStardustBalance() < amt) {
          toast(`✧ เศษดาวไม่พอสำหรับเดิมพัน ${amt} ✧`, "warn");
          return;
        }
        clashState.betAmount = amt;
        playSfx("flip");
        renderClashGame();
      });
    });
    host.querySelector("#cg-overdrive-btn")?.addEventListener("click", () => {
      if (clashState.overdriveLeft <= 0) return;
      clashState.overdriveArmed = !clashState.overdriveArmed;
      playSfx(clashState.overdriveArmed ? "crit" : "flip");
      renderClashGame();
    });

    host.querySelectorAll("[data-clash-move]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (btn.disabled) return;
        resolveClashRound(btn.dataset.clashMove);
      });
    });

    host.querySelectorAll("[data-clash-deck]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (clashState.betLocked && !clashState.finished) {
          toast("ไม่สามารถเปลี่ยนเด็คระหว่างวางเดิมพันได้", "warn");
          return;
        }
        clashState.deckMode = btn.dataset.clashDeck;
        startNewClashMatch(true);
      });
    });

    host.querySelectorAll("[data-clash-diff]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (clashState.betLocked && !clashState.finished) return;
        clashState.difficulty = btn.dataset.clashDiff;
        startNewClashMatch(true);
      });
    });

    host.querySelectorAll("[data-clash-stance]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (btn.disabled) return;
        clashState.selectedStance = btn.dataset.clashStance;
        renderClashGame();
      });
    });

    host.querySelectorAll("[data-clash-card]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.clashCard);
        if (clashState.usedPlayerIds.includes(clashState.playerHand[idx]?.id)) return;
        clashState.selectedCardIdx = idx;
        playSfx("flip");
        renderClashGame();
      });
    });
  }

  /* =====================================================================
     GAME 2: HIGHER OR LOWER — PHOTO CARD POWER SHOWDOWN
     ===================================================================== */
  let hiloStats = storage.get(HILO_STATS_KEY, {
    bestStreak: 0,
    totalCorrect: 0,
    gamesPlayed: 0
  });

  const HILO_BET_PRESETS = [0, 15, 30, 75, 150];

  function getHiloMultiplier(streak) {
    if (streak <= 0) return 1.0;
    const table = [1.0, 1.35, 1.8, 2.4, 3.2];
    if (streak < table.length) return table[streak];
    return Math.min(10, Number((3.2 + (streak - 4) * 1.0).toFixed(2)));
  }

  let hiloState = {
    leftCard: null,
    rightCard: null,
    streak: 0,
    lives: 3,
    betAmount: 0,
    betLocked: false,
    cashedOut: false,
    payout: 0,
    hintUsed: false,
    hintRevealed: false,
    phase: "guess", // guess | revealed | gameover
    lastOutcome: null, // correct | wrong
    seenIds: []
  };

  function pickNextHiloCard(excludeIds = []) {
    const pool = getCardPool();
    const candidates = pool.filter((c) => !excludeIds.includes(c.id));
    const list = candidates.length > 0 ? candidates : pool;
    return list[Math.floor(Math.random() * list.length)];
  }

  function startNewHiloRun(force = false) {
    if (!force && hiloState.betLocked && hiloState.phase !== "gameover" && hiloState.betAmount > 0) {
      const pot = hiloState.streak > 0 ? Math.round(hiloState.betAmount * getHiloMultiplier(hiloState.streak)) : 0;
      const msg = pot > 0
        ? `คุณมีเงินกองกลางอยู่ ${pot.toLocaleString()} ✧ แนะนำกด "ถอนกำไร" ก่อน! หากเริ่มใหม่เลยจะเสียเงินเดิมพัน ยืนยันหรือไม่?`
        : `คุณวางเดิมพันไว้ ${hiloState.betAmount.toLocaleString()} ✧ หากเริ่มใหม่เลยจะเสียเดิมพัน ยืนยันหรือไม่?`;
      if (!window.confirm(msg)) return;
      recordWagerResult(hiloState.betAmount, 0);
    }
    const first = pickNextHiloCard([]);
    const second = pickNextHiloCard([first.id]);
    const safeBet = getStardustBalance() >= hiloState.betAmount ? hiloState.betAmount : 0;
    hiloState = {
      leftCard: first,
      rightCard: second,
      streak: 0,
      lives: safeBet > 0 ? 1 : 3,
      betAmount: safeBet,
      betLocked: false,
      cashedOut: false,
      payout: 0,
      hintUsed: false,
      hintRevealed: false,
      phase: "guess",
      lastOutcome: null,
      seenIds: [first.id, second.id]
    };
    renderHiloGame();
  }

  function cashOutHilo() {
    if (!hiloState.betLocked || hiloState.betAmount <= 0 || hiloState.streak <= 0 || hiloState.phase === "gameover") return;
    const pot = Math.round(hiloState.betAmount * getHiloMultiplier(hiloState.streak));
    hiloState.cashedOut = true;
    hiloState.payout = pot;
    hiloState.phase = "gameover";
    hiloStats.gamesPlayed += 1;
    storage.set(HILO_STATS_KEY, hiloStats);
    addStardust(pot, `ถอนกำไร Higher/Lower (${hiloState.streak} Streak)`, { sfx: "SSR" });
    recordWagerResult(hiloState.betAmount, pot);
    playSfx("win");
    renderHiloGame();
  }

  function handleHiloGuess(direction) {
    if (hiloState.phase !== "guess") return;

    // Lock Stardust stake on first guess
    if (!hiloState.betLocked && hiloState.betAmount > 0) {
      if (!spendStardust(hiloState.betAmount, "เดิมพัน Higher or Lower", { silent: true })) {
        return;
      }
      hiloState.betLocked = true;
      hiloState.lives = 1;
    }

    const leftPwr = getCardCombatStats(hiloState.leftCard, false).power;
    const rightPwr = getCardCombatStats(hiloState.rightCard, false).power;

    const isCorrect =
      (direction === "higher" && rightPwr >= leftPwr) ||
      (direction === "lower" && rightPwr <= leftPwr);

    hiloState.phase = "revealed";
    hiloState.lastOutcome = isCorrect ? "correct" : "wrong";

    if (isCorrect) {
      hiloState.streak += 1;
      hiloStats.totalCorrect += 1;
      if (hiloState.streak > hiloStats.bestStreak) {
        hiloStats.bestStreak = hiloState.streak;
      }
      playSfx("streak");

      // Milestone reward every 5 streak!
      if (hiloState.streak % 5 === 0) {
        window.MyHavenGacha?.earnArcadeReward?.(1, 20, `Higher/Lower Streak ${hiloState.streak}`);
        playSfx("win");
      }
    } else {
      hiloState.lives -= 1;
      playSfx("lose");
      if (hiloState.lives <= 0) {
        hiloState.phase = "gameover";
        hiloStats.gamesPlayed += 1;
        if (hiloState.betLocked && hiloState.betAmount > 0) {
          recordWagerResult(hiloState.betAmount, 0);
          toast(`💸 ทายพลาด! เสียเดิมพัน -${hiloState.betAmount.toLocaleString()} ✧`, "warn");
        } else if (hiloState.streak >= 3) {
          window.MyHavenGacha?.earnArcadeReward?.(0, hiloState.streak * 3, `Higher/Lower (${hiloState.streak} Streak)`);
        }
      }
    }
    storage.set(HILO_STATS_KEY, hiloStats);
    renderHiloGame();
  }

  function advanceHiloRound() {
    if (hiloState.phase !== "revealed") return;
    const nextLeft = hiloState.rightCard;
    const recent = hiloState.seenIds.slice(-24);
    const nextRight = pickNextHiloCard([...recent, nextLeft.id]);
    hiloState.leftCard = nextLeft;
    hiloState.rightCard = nextRight;
    hiloState.seenIds = [...recent, nextRight.id];
    hiloState.phase = "guess";
    hiloState.hintRevealed = false;
    hiloState.lastOutcome = null;
    playSfx("flip");
    renderHiloGame();
  }

  function renderHiloGame() {
    const host = document.getElementById("cg-hilo-root");
    if (!host) return;
    if (!hiloState.leftCard || !hiloState.rightCard) {
      startNewHiloRun();
      return;
    }

    const leftStats = getCardCombatStats(hiloState.leftCard, false);
    const rightStats = getCardCombatStats(hiloState.rightCard, false);
    const isRevealed = hiloState.phase === "revealed" || hiloState.phase === "gameover";
    const rRightLower = String(hiloState.rightCard.rarity || "N").toLowerCase();
    const isBetMode = hiloState.betAmount > 0;
    const maxLives = isBetMode ? 1 : 3;
    const curMult = getHiloMultiplier(hiloState.streak);
    const nextMult = getHiloMultiplier(hiloState.streak + 1);
    const curPot = isBetMode && hiloState.streak > 0 ? Math.round(hiloState.betAmount * curMult) : 0;
    const nextPot = isBetMode ? Math.round(hiloState.betAmount * nextMult) : 0;

    host.innerHTML = `
      <article class="bento-card cg-arena-card">
        <div class="cg-top-bar">
          <div class="card-title-group">
            <span class="card-badge badge-peach">STREAK RUSH</span>
            <h2 class="card-title">🔥 Higher or Lower — ทายพลังการ์ด</h2>
            <p class="view-subtitle" style="margin:2px 0 0;">ทายพลังการ์ดฝั่งขวา! โหมดเดิมพัน ✧ ตัวคูณพุ่งทุกครั้งที่ทายถูก กด <strong>ถอนกำไร</strong> ได้ตลอดเวลา</p>
          </div>
          <div class="cg-top-controls">
            <span class="count-pill">🔥 Streak ${hiloState.streak}</span>
            <span class="count-pill">🏆 Best ${hiloStats.bestStreak}</span>
            <span class="count-pill">${"❤️".repeat(Math.max(0, hiloState.lives))}${"🖤".repeat(Math.max(0, maxLives - hiloState.lives))}</span>
            <button type="button" class="btn-pill btn-outline btn-sm" id="cg-hilo-restart">🔄 เริ่มใหม่</button>
          </div>
        </div>

        <!-- Stardust Bet & Cash Out Strip -->
        <div class="cg-bet-strip ${isBetMode ? "is-wager-active" : ""}">
          <div class="cg-bet-strip-left">
            <span class="cg-bet-badge">✧ เดิมพัน Stardust</span>
            <div class="cg-chip-group">
              ${HILO_BET_PRESETS.map((amt) => {
                const locked = hiloState.betLocked && hiloState.phase !== "gameover";
                const cantAfford = amt > 0 && !hiloState.betLocked && getStardustBalance() < amt;
                return `<button type="button" class="pill-chip cg-bet-chip ${hiloState.betAmount === amt ? "is-active" : ""}" data-hilo-bet="${amt}" ${locked || cantAfford ? "disabled" : ""}>${amt === 0 ? "ฟรี (3 ❤️)" : `${amt} ✧`}</button>`;
              }).join("")}
            </div>
          </div>
          <div class="cg-bet-strip-right">
            ${
              isBetMode
                ? `<span class="cg-bet-payout-note">${
                    hiloState.streak > 0
                      ? `💰 กองกลาง <strong>${curPot.toLocaleString()} ✧</strong> (×${curMult}) · ถัดไป ×${nextMult}`
                      : `โหมดวัดใจ 1 ❤️ · ทายถูกใบแรกได้ <strong>${nextPot.toLocaleString()} ✧</strong> (×${nextMult})`
                  }</span>`
                : `<span class="cg-bet-payout-note">เลือกเดิมพัน ✧ เพื่อเปิดโหมดทวีคูณ &amp; ถอนกำไรได้ทุกตา!</span>`
            }
            ${renderWagerWalletSummary()}
          </div>
        </div>

        <div class="cg-hilo-stage">
          <!-- Left Card (Known) -->
          <div class="cg-hilo-side">
            <span class="cg-fighter-tag">การ์ดแชมป์ปัจจุบัน</span>
            ${renderPhotoCardVisual(hiloState.leftCard, { useOwnedLevel: false, showStats: true })}
            <div class="cg-hilo-power-pill is-known">⚡ ${leftStats.power.toLocaleString()} PWR</div>
          </div>

          <!-- Center Action -->
          <div class="cg-hilo-center">
            <div class="cg-vs-badge is-warm">VS</div>

            ${
              hiloState.phase === "guess"
                ? `<div class="cg-hilo-actions">
                    <button type="button" class="btn-pill cg-hilo-btn is-up" id="cg-hilo-higher">⬆️ สูงกว่า (Higher)</button>
                    <button type="button" class="btn-pill cg-hilo-btn is-down" id="cg-hilo-lower">⬇️ ต่ำกว่า (Lower)</button>
                    ${
                      isBetMode && hiloState.betLocked && hiloState.streak > 0
                        ? `<button type="button" class="btn-pill cg-cashout-btn" id="cg-hilo-cashout">💸 ถอนกำไร +${curPot.toLocaleString()} ✧ (×${curMult})</button>`
                        : ""
                    }
                    <button type="button" class="pill-chip" id="cg-hilo-hint" ${hiloState.hintUsed ? "disabled" : ""}>
                      ${hiloState.hintUsed ? "💡 ใช้ตัวช่วยไปแล้ว" : "💡 แอบดูระดับ Rarity (1 ครั้ง)"}
                    </button>
                  </div>`
                : hiloState.phase === "revealed"
                ? `<div class="cg-hilo-feedback ${hiloState.lastOutcome === "correct" ? "is-ok" : "is-no"}">
                    <strong>${hiloState.lastOutcome === "correct" ? "✅ ทายถูก! +1 Streak 🔥" : "❌ พลาดไปนิดเดียว! เสีย 1 หัวใจ"}</strong>
                    ${
                      isBetMode && hiloState.betLocked && hiloState.streak > 0
                        ? `<button type="button" class="btn-pill cg-cashout-btn" id="cg-hilo-cashout">💸 ถอนกำไร +${curPot.toLocaleString()} ✧ (×${curMult})</button>`
                        : ""
                    }
                    <button type="button" class="btn-pill btn-violet" id="cg-hilo-next">${
                      isBetMode && hiloState.streak > 0 ? `🔥 ลุยต่อ (ลุ้น ×${nextMult} = ${nextPot.toLocaleString()} ✧) →` : "การ์ดใบต่อไป →"
                    }</button>
                  </div>`
                : hiloState.cashedOut
                ? `<div class="cg-hilo-feedback is-ok">
                    <strong>💸 ถอนกำไรสำเร็จ! รับ +${hiloState.payout.toLocaleString()} ✧</strong>
                    <small>ทำได้ ${hiloState.streak} Streak · กำไรสุทธิ +${(hiloState.payout - hiloState.betAmount).toLocaleString()} ✧</small>
                    <button type="button" class="btn-pill btn-ink" id="cg-hilo-playagain">🔥 เล่นรอบใหม่</button>
                  </div>`
                : `<div class="cg-hilo-feedback is-no">
                    <strong>💀 จบรอบ! ทำได้ ${hiloState.streak} Streak${
                      isBetMode && hiloState.betLocked ? ` · เสียเดิมพัน -${hiloState.betAmount.toLocaleString()} ✧` : ""
                    }</strong>
                    <small>${hiloState.streak >= hiloStats.bestStreak && hiloState.streak > 0 ? "🎉 สถิติสูงสุดใหม่!" : `สถิติสูงสุดของคุณคือ ${hiloStats.bestStreak}`}</small>
                    <button type="button" class="btn-pill btn-ink" id="cg-hilo-playagain">🔥 เล่นรอบใหม่</button>
                  </div>`
            }
          </div>

          <!-- Right Card (Mystery Power) -->
          <div class="cg-hilo-side">
            <span class="cg-fighter-tag is-ai-tag">ผู้ท้าชิงใบใหม่</span>
            <div class="cg-photo-card ${isRevealed || hiloState.hintRevealed ? `rarity-${rRightLower}` : "rarity-mystery"}">
              <div class="cg-photo-media">
                ${
                  hiloState.rightCard.petId && window.MyHavenPetSvg?.renderPetSvg
                    ? `<div class="gacha-pet-mini-thumb" style="background:${escapeHtml(hiloState.rightCard.bg || "#6366f1")};padding:8px;">${window.MyHavenPetSvg.renderPetSvg(hiloState.rightCard.petId, "none", hiloState.rightCard.stage || 1, Boolean(hiloState.rightCard.isShiny))}</div>`
                    : `<img src="${escapeHtml(hiloState.rightCard.image || "")}" alt="${escapeHtml(hiloState.rightCard.name)}" loading="lazy" decoding="async" onerror="this.style.opacity='0.15';" />`
                }
                <div class="cg-photo-scrim"></div>
                <span class="cg-rarity-tag ${isRevealed || hiloState.hintRevealed ? `rarity-${rRightLower}` : "rarity-mystery"}">
                  ${isRevealed || hiloState.hintRevealed ? escapeHtml(hiloState.rightCard.rarity) : "???"}
                </span>
                <span class="cg-elem-tag">${rightStats.element.icon}</span>
              </div>
              <div class="cg-photo-footer">
                <div class="cg-photo-name">${escapeHtml(shortCardName(hiloState.rightCard))}</div>
                ${
                  isRevealed
                    ? `<div class="cg-stat-row"><span>⚔️ ${rightStats.atk}</span><span>🛡️ ${rightStats.def}</span><span>⚡ ${rightStats.spd}</span></div>`
                    : `<div class="cg-photo-set">${escapeHtml(hiloState.rightCard.set || "Collection")} · พลังซ่อนอยู่</div>`
                }
              </div>
            </div>
            <div class="cg-hilo-power-pill ${isRevealed ? (hiloState.lastOutcome === "correct" ? "is-win-pill" : "is-lose-pill") : "is-mystery"}">
              ${isRevealed ? `⚡ ${rightStats.power.toLocaleString()} PWR` : "⚡ ??? PWR"}
            </div>
          </div>
        </div>
      </article>
    `;

    host.querySelector("#cg-hilo-higher")?.addEventListener("click", () => handleHiloGuess("higher"));
    host.querySelector("#cg-hilo-lower")?.addEventListener("click", () => handleHiloGuess("lower"));
    host.querySelector("#cg-hilo-cashout")?.addEventListener("click", cashOutHilo);
    host.querySelector("#cg-hilo-next")?.addEventListener("click", advanceHiloRound);
    host.querySelector("#cg-hilo-restart")?.addEventListener("click", () => startNewHiloRun(false));
    host.querySelector("#cg-hilo-playagain")?.addEventListener("click", () => startNewHiloRun(true));
    host.querySelectorAll("[data-hilo-bet]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (btn.disabled) return;
        if (hiloState.betLocked && hiloState.phase !== "gameover") return;
        const amt = Number(btn.dataset.hiloBet) || 0;
        if (amt > 0 && getStardustBalance() < amt) {
          toast(`✧ เศษดาวไม่พอสำหรับเดิมพัน ${amt} ✧`, "warn");
          return;
        }
        hiloState.betAmount = amt;
        hiloState.lives = amt > 0 ? 1 : 3;
        playSfx("flip");
        renderHiloGame();
      });
    });
    host.querySelector("#cg-hilo-hint")?.addEventListener("click", () => {
      if (hiloState.hintUsed || hiloState.phase !== "guess") return;
      hiloState.hintUsed = true;
      hiloState.hintRevealed = true;
      playSfx("flip");
      renderHiloGame();
    });
  }

  /* =====================================================================
     GAME 3: CARD BLACKJACK 21 — PHOTO CARD 21
     ===================================================================== */
  let bjStats = storage.get(BJ_STATS_KEY, {
    chips: 500,
    wins: 0,
    blackjacks: 0,
    bestChips: 500
  });

  const SUITS = ["♠", "♥", "♦", "♣"];
  const RANKS_BY_RARITY = {
    SSR: ["A", "K", "Q"],
    SR: ["10", "J", "9"],
    R: ["8", "7", "6"],
    N: ["5", "4", "3", "2"]
  };

  const BJ_DUST_PRESETS = [10, 25, 50, 100, 250];

  let bjState = {
    phase: "bet", // bet | play | done
    currency: "stardust", // stardust | chips
    bet: 50,
    dustBet: 25,
    activeBet: 0,
    playerCards: [],
    dealerCards: [],
    outcome: "", // win | blackjack | lose | push
    message: "เลือกโหมดเดิมพัน (✧ เศษดาว หรือ 🪙 ชิปฟรี) แล้วกดแจกการ์ดได้เลย!"
  };

  function drawBjPhotoCard(excludeIds = []) {
    const pool = getCardPool();
    const list = pool.filter((c) => !excludeIds.includes(c.id));
    const card = (list.length ? list : pool)[Math.floor(Math.random() * (list.length || pool.length))];
    const ranks = RANKS_BY_RARITY[card.rarity] || RANKS_BY_RARITY.N;
    const rank = ranks[Math.floor(Math.random() * ranks.length)];
    const suit = SUITS[Math.floor(Math.random() * SUITS.length)];
    return {
      ...card,
      rank,
      suit,
      isRed: suit === "♥" || suit === "♦"
    };
  }

  function calcBjHand(cards) {
    let total = 0;
    let aces = 0;
    cards.forEach((c) => {
      if (c.rank === "A") {
        total += 11;
        aces += 1;
      } else if (["K", "Q", "J"].includes(c.rank)) {
        total += 10;
      } else {
        total += Number(c.rank) || 0;
      }
    });
    while (total > 21 && aces > 0) {
      total -= 10;
      aces -= 1;
    }
    return total;
  }

  function dealBlackjack() {
    const isDust = bjState.currency === "stardust";
    if (isDust) {
      const bal = getStardustBalance();
      if (bal < 10) {
        toast("✧ เศษดาวมีไม่ถึง 10 ✧ — สลับไปโหมดชิปฟรีหรือหาเศษดาวจาก Gacha ก่อนนะ!", "warn");
        return;
      }
      const bet = Math.min(bjState.dustBet, bal);
      if (!spendStardust(bet, "เดิมพัน Card Blackjack 21", { silent: true })) {
        return;
      }
      bjState.activeBet = bet;
    } else {
      if (bjStats.chips < 25) {
        bjStats.chips = 250;
        toast("เติมชิปฟรี +250 ชิปให้แล้ว! เล่นต่อได้เลย 🃏", "success");
      }
      const bet = Math.min(bjState.bet, bjStats.chips);
      bjState.bet = bet;
      bjState.activeBet = bet;
      bjStats.chips -= bet;
    }

    const used = [];
    const draw = () => {
      const c = drawBjPhotoCard(used);
      used.push(c.id);
      return c;
    };

    bjState.playerCards = [draw(), draw()];
    bjState.dealerCards = [draw(), draw()];
    bjState.phase = "play";
    bjState.outcome = "";
    bjState.message = isDust
      ? `วางเดิมพัน ${bjState.activeBet.toLocaleString()} ✧ แล้ว! เลือก จั่วการ์ด (Hit), อยู่ (Stand), หรือ เบิ้ล x2!`
      : "เลือก จั่วการ์ด (Hit), อยู่ (Stand), หรือ เบิ้ล x2!";
    playSfx("flip");

    if (calcBjHand(bjState.playerCards) === 21) {
      finishBlackjack("blackjack");
      return;
    }

    storage.set(BJ_STATS_KEY, bjStats);
    renderBlackjackGame();
  }

  function hitBlackjack() {
    if (bjState.phase !== "play") return;
    const used = [...bjState.playerCards, ...bjState.dealerCards].map((c) => c.id);
    bjState.playerCards.push(drawBjPhotoCard(used));
    playSfx("flip");
    const total = calcBjHand(bjState.playerCards);
    if (total > 21) {
      finishBlackjack("bust");
      return;
    }
    if (total === 21) {
      standBlackjack();
      return;
    }
    renderBlackjackGame();
  }

  function doubleBlackjack() {
    if (bjState.phase !== "play" || bjState.playerCards.length !== 2) return;
    const isDust = bjState.currency === "stardust";
    if (isDust) {
      if (getStardustBalance() < bjState.activeBet) {
        toast("✧ เศษดาวไม่พอสำหรับ Double Down", "warn");
        return;
      }
      if (!spendStardust(bjState.activeBet, "Double Down Blackjack 21", { silent: true })) return;
      bjState.activeBet *= 2;
    } else {
      if (bjStats.chips < bjState.activeBet) {
        toast("ชิปไม่พอสำหรับ Double Down", "warn");
        return;
      }
      bjStats.chips -= bjState.activeBet;
      bjState.activeBet *= 2;
    }
    const used = [...bjState.playerCards, ...bjState.dealerCards].map((c) => c.id);
    bjState.playerCards.push(drawBjPhotoCard(used));
    playSfx("flip");
    if (calcBjHand(bjState.playerCards) > 21) {
      finishBlackjack("bust");
      return;
    }
    standBlackjack();
  }

  function standBlackjack() {
    if (bjState.phase !== "play") return;
    const used = [...bjState.playerCards, ...bjState.dealerCards].map((c) => c.id);
    while (calcBjHand(bjState.dealerCards) < 17) {
      const c = drawBjPhotoCard(used);
      used.push(c.id);
      bjState.dealerCards.push(c);
    }
    finishBlackjack("compare");
  }

  function finishBlackjack(mode) {
    const pTotal = calcBjHand(bjState.playerCards);
    const dTotal = calcBjHand(bjState.dealerCards);
    const isDust = bjState.currency === "stardust";
    const stake = bjState.activeBet || (isDust ? bjState.dustBet : bjState.bet);
    const unit = isDust ? "✧" : "ชิป";
    bjState.phase = "done";

    if (mode === "blackjack" && dTotal !== 21) {
      const payout = Math.round(stake * 2.5);
      if (isDust) {
        addStardust(payout, "BLACKJACK 21!", { sfx: "SSR" });
        recordWagerResult(stake, payout);
      } else {
        bjStats.chips += payout;
      }
      bjStats.wins += 1;
      bjStats.blackjacks += 1;
      bjState.outcome = "blackjack";
      bjState.message = `✨ BLACKJACK 21! รับ +${payout.toLocaleString()} ${unit} และโบนัส +1 ✦ +20 ✧!`;
      window.MyHavenGacha?.earnArcadeReward?.(1, 20, "Card 21 Blackjack!");
      playSfx("win");
    } else if (mode === "bust") {
      bjState.outcome = "lose";
      if (isDust) {
        recordWagerResult(stake, 0);
        bjState.message = `💥 แต้มเกิน 21 (${pTotal}) — เสียเดิมพัน -${stake.toLocaleString()} ✧`;
      } else {
        bjState.message = `💥 แต้มเกิน 21 (${pTotal}) — ลองแก้มือรอบหน้า!`;
      }
      playSfx("lose");
    } else if (dTotal > 21 || pTotal > dTotal) {
      const payout = stake * 2;
      if (isDust) {
        addStardust(payout, "ชนะ Card Blackjack 21", { sfx: "SR" });
        recordWagerResult(stake, payout);
      } else {
        bjStats.chips += payout;
      }
      bjStats.wins += 1;
      bjState.outcome = "win";
      bjState.message = `🎉 ชนะเจ้ามือ! (${pTotal} vs ${dTotal}) รับ +${payout.toLocaleString()} ${unit}!`;
      if (bjStats.wins % 2 === 0) {
        window.MyHavenGacha?.earnArcadeReward?.(1, 15, "Card Blackjack 21");
      }
      playSfx("win");
    } else if (pTotal === dTotal) {
      if (isDust) {
        addStardust(stake, "คืนเดิมพัน Blackjack 21 (เสมอ)", { silent: true });
        recordWagerResult(stake, stake);
      } else {
        bjStats.chips += stake;
      }
      bjState.outcome = "push";
      bjState.message = `🤝 เสมอกันที่ ${pTotal} — คืนเดิมพัน ${stake.toLocaleString()} ${unit}!`;
      playSfx("guard");
    } else {
      bjState.outcome = "lose";
      if (isDust) {
        recordWagerResult(stake, 0);
        bjState.message = `😅 เจ้ามือชนะ (${dTotal} vs ${pTotal}) — เสียเดิมพัน -${stake.toLocaleString()} ✧`;
      } else {
        bjState.message = `😅 เจ้ามือชนะ (${dTotal} vs ${pTotal}) — ลองรอบใหม่!`;
      }
      playSfx("lose");
    }

    bjStats.bestChips = Math.max(bjStats.bestChips, bjStats.chips);
    storage.set(BJ_STATS_KEY, bjStats);
    renderBlackjackGame();
  }

  function renderBlackjackGame() {
    const host = document.getElementById("cg-bj-root");
    if (!host) return;

    const pTotal = calcBjHand(bjState.playerCards);
    const dTotal =
      bjState.phase === "play" && bjState.dealerCards.length > 0
        ? calcBjHand([bjState.dealerCards[0]])
        : calcBjHand(bjState.dealerCards);
    const isDust = bjState.currency === "stardust";
    const dustBal = getStardustBalance();
    const canDouble =
      bjState.playerCards.length === 2 &&
      (isDust ? dustBal >= bjState.activeBet : bjStats.chips >= bjState.activeBet);
    const allInAmt = Math.min(500, dustBal);

    host.innerHTML = `
      <article class="bento-card cg-arena-card">
        <div class="cg-top-bar">
          <div class="card-title-group">
            <span class="card-badge badge-lime">PHOTO CARD 21</span>
            <h2 class="card-title">🃏 Card Blackjack 21</h2>
            <p class="view-subtitle" style="margin:2px 0 0;">แบล็คแจ็คการ์ดรูป (SSR = A/K/Q · SR = 9/10/J · R = 6–8 · N = 2–5) · เดิมพันได้ทั้ง <strong>✧ เศษดาวจริง</strong> และ <strong>🪙 ชิปฟรี</strong></p>
          </div>
          <div class="cg-top-controls">
            ${isDust ? renderWagerWalletSummary() : `<span class="count-pill">🪙 ชิป ${bjStats.chips.toLocaleString()}</span>`}
            <span class="count-pill">🏆 ชนะ ${bjStats.wins} (BJ ${bjStats.blackjacks})</span>
          </div>
        </div>

        <!-- Currency Mode Toggle Strip -->
        <div class="cg-bet-strip ${isDust ? "is-wager-active" : ""}">
          <div class="cg-bet-strip-left">
            <span class="cg-bet-badge">โหมดเดิมพัน</span>
            <div class="cg-chip-group">
              <button type="button" class="pill-chip cg-bet-chip ${isDust ? "is-active" : ""}" data-bj-currency="stardust" ${bjState.phase === "play" ? "disabled" : ""}>✧ เดิมพัน Stardust</button>
              <button type="button" class="pill-chip ${!isDust ? "is-active" : ""}" data-bj-currency="chips" ${bjState.phase === "play" ? "disabled" : ""}>🪙 ชิปฟรี (${bjStats.chips.toLocaleString()})</button>
            </div>
          </div>
          <div class="cg-bet-strip-right">
            <span class="cg-bet-payout-note">${
              isDust
                ? "ชนะจ่าย <strong>×2.0 ✧</strong> · Blackjack <strong>×2.5 ✧</strong> · เสมอคืนเต็ม"
                : "โหมดซ้อมมือด้วยชิปฟรี (ชนะทุก 2 รอบยังได้ +1 ✦!)"
            }</span>
          </div>
        </div>

        <div class="cg-bj-table">
          <div class="cg-bj-zone">
            <div class="cg-bj-zone-head">
              <span>เจ้ามือ (Dealer)</span>
              <span class="count-pill">${bjState.dealerCards.length ? (bjState.phase === "play" ? `${dTotal} + ?` : `${dTotal} แต้ม`) : "-"}</span>
            </div>
            <div class="cg-bj-cards">
              ${
                bjState.dealerCards.length
                  ? bjState.dealerCards
                      .map((c, idx) =>
                        renderPhotoCardVisual(c, {
                          compact: true,
                          showStats: false,
                          hidden: bjState.phase === "play" && idx === 1,
                          cornerRank: c.rank,
                          cornerSuit: c.suit,
                          isRedSuit: c.isRed
                        })
                      )
                      .join("")
                  : `<div class="cg-bj-empty">กด "แจกการ์ด" เพื่อเริ่มรอบ</div>`
              }
            </div>
          </div>

          <div class="cg-bj-banner ${bjState.outcome ? `is-${bjState.outcome}` : ""}">${escapeHtml(bjState.message)}</div>

          <div class="cg-bj-zone">
            <div class="cg-bj-zone-head">
              <span>มือของคุณ (You)</span>
              <span class="count-pill">${bjState.playerCards.length ? `${pTotal} แต้ม` : "-"}</span>
            </div>
            <div class="cg-bj-cards">
              ${
                bjState.playerCards.length
                  ? bjState.playerCards
                      .map((c) =>
                        renderPhotoCardVisual(c, {
                          compact: true,
                          showStats: false,
                          cornerRank: c.rank,
                          cornerSuit: c.suit,
                          isRedSuit: c.isRed
                        })
                      )
                      .join("")
                  : `<div class="cg-bj-empty">การ์ดรูปของคุณจะปรากฏที่นี่</div>`
              }
            </div>
          </div>
        </div>

        <div class="cg-bj-controls">
          ${
            bjState.phase === "play"
              ? `<button type="button" class="btn-pill btn-violet" id="cg-bj-hit">🃏 จั่วการ์ด (Hit)</button>
                 <button type="button" class="btn-pill btn-ink" id="cg-bj-stand">✋ อยู่ (Stand)</button>
                 <button type="button" class="btn-pill btn-outline" id="cg-bj-double" ${!canDouble ? "disabled" : ""}>⚡ เบิ้ล x2 (${bjState.activeBet.toLocaleString()} ${isDust ? "✧" : "ชิป"})</button>`
              : isDust
              ? `<div class="cg-chip-group">
                   <span class="cg-strip-label">แทง ✧:</span>
                   ${BJ_DUST_PRESETS.map(
                     (amt) =>
                       `<button type="button" class="pill-chip cg-bet-chip ${bjState.dustBet === amt ? "is-active" : ""}" data-bj-dust-bet="${amt}" ${dustBal < amt ? "disabled" : ""}>✧ ${amt}</button>`
                   ).join("")}
                   ${
                     allInAmt >= 10
                       ? `<button type="button" class="pill-chip cg-bet-chip ${bjState.dustBet === allInAmt && !BJ_DUST_PRESETS.includes(allInAmt) ? "is-active" : ""}" data-bj-dust-bet="${allInAmt}">🔥 All-in (${allInAmt} ✧)</button>`
                       : ""
                   }
                 </div>
                 <button type="button" class="btn-pill btn-gacha-gold" id="cg-bj-deal" ${dustBal < 10 ? "disabled" : ""}>🃏 แจกการ์ด (${Math.min(bjState.dustBet, dustBal).toLocaleString()} ✧)</button>`
              : `<div class="cg-chip-group">
                   <span class="cg-strip-label">เดิมพัน:</span>
                   ${[25, 50, 100, 200]
                     .map(
                       (amt) =>
                         `<button type="button" class="pill-chip ${bjState.bet === amt ? "is-active" : ""}" data-bj-bet="${amt}">🪙 ${amt}</button>`
                     )
                     .join("")}
                 </div>
                 <button type="button" class="btn-pill btn-violet" id="cg-bj-deal">🃏 แจกการ์ด (${bjState.bet} ชิป)</button>`
          }
        </div>
      </article>
    `;

    host.querySelectorAll("[data-bj-currency]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (bjState.phase === "play") return;
        bjState.currency = btn.dataset.bjCurrency;
        playSfx("flip");
        renderBlackjackGame();
      });
    });
    host.querySelectorAll("[data-bj-dust-bet]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (btn.disabled) return;
        bjState.dustBet = Number(btn.dataset.bjDustBet);
        renderBlackjackGame();
      });
    });
    host.querySelectorAll("[data-bj-bet]").forEach((btn) => {
      btn.addEventListener("click", () => {
        bjState.bet = Number(btn.dataset.bjBet);
        renderBlackjackGame();
      });
    });
    host.querySelector("#cg-bj-deal")?.addEventListener("click", dealBlackjack);
    host.querySelector("#cg-bj-hit")?.addEventListener("click", hitBlackjack);
    host.querySelector("#cg-bj-stand")?.addEventListener("click", standBlackjack);
    host.querySelector("#cg-bj-double")?.addEventListener("click", doubleBlackjack);
  }

  /* =====================================================================
     GAME 4: MEMORY FLIP PRO — UPGRADED PHOTO CARD MATCHING
     ===================================================================== */
  let memoryStats = storage.get(MEMORY_STATS_KEY, {
    wins: 0,
    bestMoves: null
  });

  let memoryState = {
    mode: "chill", // chill (6 pairs) | pro (8 pairs)
    deck: [],
    flipped: [],
    matchedIds: new Set(),
    moves: 0,
    combo: 0,
    maxCombo: 0,
    locked: false,
    won: false
  };

  function buildMemoryDeck() {
    const pairCount = memoryState.mode === "pro" ? 8 : 6;
    const pool = shuffleArray(getCardPool());
    const chosen = pool.slice(0, pairCount);
    const pairs = [];
    chosen.forEach((c) => {
      pairs.push({ uid: `${c.id}-a`, pairId: c.id, name: c.name, rarity: c.rarity, image: c.image });
      pairs.push({ uid: `${c.id}-b`, pairId: c.id, name: c.name, rarity: c.rarity, image: c.image });
    });

    memoryState = {
      ...memoryState,
      deck: shuffleArray(pairs),
      flipped: [],
      matchedIds: new Set(),
      moves: 0,
      combo: 0,
      maxCombo: 0,
      locked: false,
      won: false
    };
  }

  function handleMemoryFlip(index) {
    if (memoryState.locked || memoryState.won) return;
    const item = memoryState.deck[index];
    if (!item) return;
    if (memoryState.matchedIds.has(item.pairId) || memoryState.flipped.includes(index)) return;

    memoryState.flipped.push(index);
    playSfx("flip");
    renderMemoryGame();

    if (memoryState.flipped.length < 2) return;

    memoryState.moves += 1;
    const [idxA, idxB] = memoryState.flipped;
    const cardA = memoryState.deck[idxA];
    const cardB = memoryState.deck[idxB];
    const totalPairs = memoryState.mode === "pro" ? 8 : 6;

    if (cardA.pairId === cardB.pairId) {
      memoryState.matchedIds.add(cardA.pairId);
      memoryState.flipped = [];
      memoryState.combo += 1;
      memoryState.maxCombo = Math.max(memoryState.maxCombo, memoryState.combo);
      playSfx("streak");

      if (memoryState.matchedIds.size >= totalPairs) {
        memoryState.won = true;
        memoryStats.wins += 1;
        if (memoryStats.bestMoves === null || memoryState.moves < memoryStats.bestMoves) {
          memoryStats.bestMoves = memoryState.moves;
        }
        storage.set(MEMORY_STATS_KEY, memoryStats);
        const tokens = memoryState.mode === "pro" ? 2 : 1;
        const dust = memoryState.mode === "pro" ? 30 : 15;
        window.MyHavenGacha?.earnArcadeReward?.(tokens, dust, `Card Memory Flip (${memoryState.mode === "pro" ? "Pro" : "Chill"})`);
        playSfx("win");
      }
      renderMemoryGame();
      return;
    }

    memoryState.combo = 0;
    memoryState.locked = true;
    setTimeout(() => {
      memoryState.flipped = [];
      memoryState.locked = false;
      renderMemoryGame();
    }, 680);
  }

  function renderMemoryGame() {
    const cardEl = document.getElementById("cg-memory-root");
    if (!cardEl) return;
    const totalPairs = memoryState.mode === "pro" ? 8 : 6;
    if (memoryState.deck.length !== totalPairs * 2) buildMemoryDeck();

    const matchedPairs = memoryState.matchedIds.size;

    cardEl.innerHTML = `
      <article class="bento-card cg-arena-card">
        <div class="cg-top-bar">
          <div class="card-title-group">
            <span class="card-badge badge-violet">MEMORY FLIP PRO</span>
            <h2 class="card-title">🧠 Card Memory &amp; Mystery Flip</h2>
            <p class="view-subtitle" style="margin:2px 0 0;">จับคู่การ์ดรูปภาพให้ครบ ${totalPairs} คู่ รับ <strong>+${memoryState.mode === "pro" ? 2 : 1} เหรียญ ✦</strong> และ <strong>+${memoryState.mode === "pro" ? 30 : 15} เศษดาว ✧</strong></p>
          </div>
          <div class="cg-top-controls">
            <button type="button" class="pill-chip ${memoryState.mode === "chill" ? "is-active" : ""}" data-mem-mode="chill">ชิล (6 คู่)</button>
            <button type="button" class="pill-chip ${memoryState.mode === "pro" ? "is-active" : ""}" data-mem-mode="pro">มันส์ (8 คู่ · 2× รางวัล)</button>
            <span class="count-pill">คู่ ${matchedPairs}/${totalPairs}</span>
            <span class="count-pill">เปิด ${memoryState.moves} ครั้ง</span>
            ${memoryState.combo >= 2 ? `<span class="count-pill">🔥 Combo x${memoryState.combo}</span>` : ""}
            <button type="button" class="btn-pill btn-gacha-violet btn-sm" id="memory-reset-btn">🔄 สุ่มกระดานใหม่</button>
          </div>
        </div>

        ${
          memoryState.won
            ? `<div class="mp-winner-banner" style="margin-bottom:14px;">🎉 จับคู่ครบทั้ง ${totalPairs} คู่ใน ${memoryState.moves} ครั้ง (Max Combo x${memoryState.maxCombo})! รับรางวัลกาชาแล้ว</div>`
            : ""
        }

        <div class="memory-flip-grid ${memoryState.mode === "pro" ? "is-pro-grid" : ""}">
          ${memoryState.deck
            .map((item, idx) => {
              const isMatched = memoryState.matchedIds.has(item.pairId);
              const isOpen = isMatched || memoryState.flipped.includes(idx);
              const rLower = String(item.rarity || "N").toLowerCase();
              return `
                <button
                  type="button"
                  class="memory-tile ${isOpen ? "is-open" : ""} ${isMatched ? "is-matched" : ""} rarity-${rLower}"
                  data-memory-idx="${idx}"
                  aria-label="${isOpen ? escapeHtml(item.name) : "ป้ายการ์ดลับ"}"
                >
                  <div class="memory-tile-inner">
                    <div class="memory-face memory-back">
                      <span class="memory-back-star">✦</span>
                      <small>MYHAVEN</small>
                    </div>
                    <div class="memory-face memory-front rarity-${rLower}">
                      ${
                        item.petId && window.MyHavenPetSvg?.renderPetSvg
                          ? `<div class="gacha-pet-mini-thumb" style="background:${escapeHtml(item.bg || "#6366f1")};">${window.MyHavenPetSvg.renderPetSvg(item.petId, "none", item.stage || 1, Boolean(item.isShiny))}</div>`
                          : `<img src="${escapeHtml(item.image || "")}" alt="${escapeHtml(item.name)}" loading="lazy" decoding="async" onerror="this.style.display='none';" />`
                      }
                      <span class="memory-front-label">${escapeHtml(item.name.split("—")[0].trim())}</span>
                    </div>
                  </div>
                </button>
              `;
            })
            .join("")}
        </div>
      </article>
    `;

    cardEl.querySelectorAll("[data-mem-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        memoryState.mode = btn.dataset.memMode;
        buildMemoryDeck();
        renderMemoryGame();
      });
    });
    cardEl.querySelector("#memory-reset-btn")?.addEventListener("click", () => {
      buildMemoryDeck();
      renderMemoryGame();
    });
    cardEl.querySelectorAll("[data-memory-idx]").forEach((btn) => {
      btn.addEventListener("click", () => handleMemoryFlip(Number(btn.dataset.memoryIdx)));
    });
  }

  /* ==================== LIVE WALLET SYNC ==================== */
  window.addEventListener("myhaven:walletchange", () => {
    if (!document.getElementById("view-arcade")?.classList.contains("is-active")) return;
    if (document.getElementById("cg-clash-root")) renderClashGame();
    if (document.getElementById("cg-hilo-root")) renderHiloGame();
    if (document.getElementById("cg-bj-root")) renderBlackjackGame();
  });

  /* ==================== EXPORT PUBLIC API ==================== */
  window.MyHavenCardGames = {
    getCardPool,
    getCardCombatStats,
    getElementMultiplier,
    shortCardName,
    renderPhotoCardVisual,
    playSfx,
    renderClash: renderClashGame,
    renderHilo: renderHiloGame,
    renderBlackjack: renderBlackjackGame,
    renderMemory: renderMemoryGame
  };
})();
