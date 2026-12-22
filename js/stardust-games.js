/**
 * MyHaven — Stardust Mini-Games Suite
 * Features:
 *   6.  Crash / Rocket Stardust (Real-time flight multiplier + Auto Cash Out)
 *   7.  Idol Card Slot Machine (3-Reel real photo card jackpot slots)
 *   19. Hi-Lo / Sic Bo Dice (3-dice Stardust betting: Low/High/Even/Odd/Triple/Single)
 *   20. Idol Derby (5-lane photo card race with live odds, turbo bursts & commentary)
 *   24. Rhythm Beat (4-lane D/F/J/K + mobile tap rhythm game with Web Audio beat)
 */
(function () {
  const { storage, escapeHtml, toast } = window.MyHaven;

  function getDust() {
    return Math.max(0, Math.floor(Number(window.MyHavenGacha?.getStardust?.() ?? 0)));
  }

  function spendDust(amount, reason = "") {
    if (!window.MyHavenGacha?.spendStardust) {
      toast("ระบบกระเป๋า Stardust ยังไม่พร้อมใช้งาน", "warn");
      return false;
    }
    return window.MyHavenGacha.spendStardust(amount, reason, { silent: true });
  }

  function addDust(amount, reason = "", sfx = false) {
    if (!window.MyHavenGacha?.addStardust) return false;
    return window.MyHavenGacha.addStardust(amount, reason, { sfx, silent: !reason });
  }

  function playSfx(type) {
    window.MyHavenCardGames?.playSfx?.(type);
  }

  function getCardPool() {
    return window.MyHavenCardGames?.getCardPool?.() || [];
  }

  function shortName(card) {
    return window.MyHavenCardGames?.shortCardName?.(card) || card?.name || "Idol";
  }

  /* =====================================================================
     GAME 6: CRASH / ROCKET STARDUST
     ===================================================================== */
  const CRASH_HIST_KEY = "myhaven_crash_history_v1";
  let crashHistory = storage.get(CRASH_HIST_KEY, [2.14, 1.38, 4.72, 1.09, 6.25]);

  let crashState = {
    phase: "idle", // idle | flying | cashed | crashed
    bet: 25,
    autoCashOut: 0, // 0 = off
    multiplier: 1.0,
    crashPoint: 2.0,
    startTime: 0,
    payout: 0,
    rafId: null
  };

  function generateCrashPoint() {
    // Fair house-edge exponential curve: ~4% instant crash, occasional 10x-30x rockets!
    const r = Math.random();
    if (r < 0.04) return 1.0;
    const raw = 0.96 / (1 - r);
    return Math.min(30, Math.max(1.03, Number(raw.toFixed(2))));
  }

  function drawCrashCanvas() {
    const canvas = document.getElementById("sg-crash-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Subtle grid
    ctx.strokeStyle = "rgba(148, 163, 184, 0.14)";
    ctx.lineWidth = 1;
    for (let i = 1; i <= 4; i++) {
      const y = (h / 5) * i;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    const elapsed = crashState.phase === "idle" ? 0 : Math.min(1, (crashState.multiplier - 1) / 5);
    const endX = 36 + elapsed * (w - 86);
    const endY = h - 26 - Math.pow(elapsed, 0.85) * (h - 62);

    if (crashState.phase !== "idle") {
      // Gradient area under curve
      const grad = ctx.createLinearGradient(0, endY, 0, h);
      if (crashState.phase === "crashed") {
        grad.addColorStop(0, "rgba(239, 68, 68, 0.35)");
        grad.addColorStop(1, "rgba(239, 68, 68, 0.02)");
      } else if (crashState.phase === "cashed") {
        grad.addColorStop(0, "rgba(16, 185, 129, 0.35)");
        grad.addColorStop(1, "rgba(16, 185, 129, 0.02)");
      } else {
        grad.addColorStop(0, "rgba(245, 158, 11, 0.38)");
        grad.addColorStop(1, "rgba(139, 92, 246, 0.04)");
      }

      ctx.beginPath();
      ctx.moveTo(36, h - 26);
      ctx.quadraticCurveTo(36 + (endX - 36) * 0.55, h - 26, endX, endY);
      ctx.lineTo(endX, h - 26);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      // Flight curve stroke
      ctx.beginPath();
      ctx.moveTo(36, h - 26);
      ctx.quadraticCurveTo(36 + (endX - 36) * 0.55, h - 26, endX, endY);
      ctx.strokeStyle =
        crashState.phase === "crashed" ? "#ef4444" : crashState.phase === "cashed" ? "#10b981" : "#f59e0b";
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.stroke();

      // Rocket / Explosion emoji at tip
      ctx.font = "28px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(crashState.phase === "crashed" ? "💥" : crashState.phase === "cashed" ? "💸" : "🚀", endX, endY - 6);
    } else {
      ctx.font = "34px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("🚀", w / 2, h / 2);
    }
  }

  function stopCrashLoop() {
    if (crashState.rafId) {
      cancelAnimationFrame(crashState.rafId);
      crashState.rafId = null;
    }
  }

  function finishCrashRound(didCashOut) {
    stopCrashLoop();
    if (didCashOut) {
      const payout = Math.round(crashState.bet * crashState.multiplier);
      crashState.phase = "cashed";
      crashState.payout = payout;
      addDust(payout, `🚀 โดดออกทันที่ ×${crashState.multiplier.toFixed(2)}`, "SSR");
      playSfx("win");
    } else {
      crashState.phase = "crashed";
      crashState.multiplier = crashState.crashPoint;
      crashState.payout = 0;
      toast(`💥 จรวดระเบิดที่ ×${crashState.crashPoint.toFixed(2)}! เสียเดิมพัน -${crashState.bet} ✧`, "warn");
      playSfx("lose");
    }
    crashHistory = [crashState.crashPoint, ...crashHistory].slice(0, 10);
    storage.set(CRASH_HIST_KEY, crashHistory);
    renderCrashGame();
  }

  function tickCrash() {
    if (crashState.phase !== "flying") return;
    const sec = (performance.now() - crashState.startTime) / 1000;
    const mult = Math.max(1.0, Number(Math.exp(0.145 * sec).toFixed(2)));
    crashState.multiplier = mult;

    if (crashState.autoCashOut > 1 && mult >= crashState.autoCashOut && crashState.autoCashOut < crashState.crashPoint) {
      crashState.multiplier = crashState.autoCashOut;
      finishCrashRound(true);
      return;
    }

    if (mult >= crashState.crashPoint) {
      finishCrashRound(false);
      return;
    }

    const multEl = document.getElementById("sg-crash-mult");
    const potEl = document.getElementById("sg-crash-cashout-val");
    if (multEl) multEl.textContent = `${mult.toFixed(2)}×`;
    if (potEl) potEl.textContent = `${Math.round(crashState.bet * mult).toLocaleString()} ✧`;
    drawCrashCanvas();

    crashState.rafId = requestAnimationFrame(tickCrash);
  }

  function launchCrashRocket() {
    if (crashState.phase === "flying") return;
    if (getDust() < crashState.bet) {
      toast(`✧ เศษดาวไม่พอสำหรับเดิมพัน ${crashState.bet} ✧`, "warn");
      return;
    }
    if (!spendDust(crashState.bet, "เดิมพัน Rocket Crash")) return;

    crashState.phase = "flying";
    crashState.multiplier = 1.0;
    crashState.crashPoint = generateCrashPoint();
    crashState.payout = 0;
    crashState.startTime = performance.now();
    playSfx("flip");
    renderCrashGame();
    crashState.rafId = requestAnimationFrame(tickCrash);
  }

  function renderCrashGame() {
    const host = document.getElementById("sg-crash-root");
    if (!host) return;
    const bal = getDust();
    const isFlying = crashState.phase === "flying";

    host.innerHTML = `
      <article class="bento-card cg-arena-card">
        <div class="cg-top-bar">
          <div class="card-title-group">
            <span class="card-badge badge-peach">HIGH-RISK ROCKET</span>
            <h2 class="card-title">🚀 Rocket Crash — จรวดวัดใจ Stardust</h2>
            <p class="view-subtitle" style="margin:2px 0 0;">วางเดิมพันแล้วปล่อยจรวด! กด <strong>โดดออก (Cash Out)</strong> ให้ทันก่อนจรวดระเบิด</p>
          </div>
          <div class="cg-top-controls">
            <span class="cg-dust-wallet-pill">✧ ${bal.toLocaleString()}</span>
          </div>
        </div>

        <div class="sg-crash-history">
          <span class="quiet-meta">รอบล่าสุด:</span>
          ${crashHistory
            .map(
              (v) =>
                `<span class="sg-crash-pill ${v >= 5 ? "is-mega" : v >= 2 ? "is-good" : "is-low"}">${Number(v).toFixed(2)}×</span>`
            )
            .join("")}
        </div>

        <div class="sg-crash-stage is-${crashState.phase}">
          <canvas id="sg-crash-canvas" width="680" height="230"></canvas>
          <div class="sg-crash-overlay">
            <div class="sg-crash-mult" id="sg-crash-mult">${crashState.multiplier.toFixed(2)}×</div>
            <div class="sg-crash-sub">
              ${
                crashState.phase === "idle"
                  ? "พร้อมปล่อยจรวด! เลือกเดิมพันด้านล่าง"
                  : crashState.phase === "flying"
                  ? "กำลังทะยานขึ้น... กดโดดออกให้ทัน!"
                  : crashState.phase === "cashed"
                  ? `💸 โดดออกสำเร็จ! รับ +${crashState.payout.toLocaleString()} ✧ (ระเบิดจริงที่ ${crashState.crashPoint.toFixed(2)}×)`
                  : `💥 BOOM! ระเบิดที่ ${crashState.crashPoint.toFixed(2)}× (-${crashState.bet} ✧)`
              }
            </div>
          </div>
        </div>

        <div class="sg-controls-bar">
          <div class="cg-chip-group">
            <span class="cg-strip-label">เดิมพัน:</span>
            ${[10, 25, 50, 100, 250]
              .map(
                (amt) =>
                  `<button type="button" class="pill-chip cg-bet-chip ${crashState.bet === amt ? "is-active" : ""}" data-crash-bet="${amt}" ${isFlying || bal < amt ? "disabled" : ""}>${amt} ✧</button>`
              )
              .join("")}
          </div>
          <div class="cg-chip-group">
            <span class="cg-strip-label">โดดออกอัตโนมัติ:</span>
            ${[0, 1.5, 2.0, 3.0, 5.0]
              .map(
                (m) =>
                  `<button type="button" class="pill-chip ${crashState.autoCashOut === m ? "is-active" : ""}" data-crash-auto="${m}" ${isFlying ? "disabled" : ""}>${m === 0 ? "ปิด" : `${m}×`}</button>`
              )
              .join("")}
          </div>
          ${
            isFlying
              ? `<button type="button" class="btn-pill cg-cashout-btn sg-big-cta" id="sg-crash-cashout-btn">💸 โดดออก! รับ <span id="sg-crash-cashout-val">${Math.round(crashState.bet * crashState.multiplier).toLocaleString()} ✧</span></button>`
              : `<button type="button" class="btn-pill btn-gacha-gold sg-big-cta" id="sg-crash-launch-btn" ${bal < crashState.bet ? "disabled" : ""}>🚀 ปล่อยจรวด (${crashState.bet} ✧)</button>`
          }
        </div>
      </article>
    `;

    drawCrashCanvas();

    host.querySelectorAll("[data-crash-bet]").forEach((b) =>
      b.addEventListener("click", () => {
        if (isFlying) return;
        crashState.bet = Number(b.dataset.crashBet);
        renderCrashGame();
      })
    );
    host.querySelectorAll("[data-crash-auto]").forEach((b) =>
      b.addEventListener("click", () => {
        if (isFlying) return;
        crashState.autoCashOut = Number(b.dataset.crashAuto);
        renderCrashGame();
      })
    );
    host.querySelector("#sg-crash-launch-btn")?.addEventListener("click", launchCrashRocket);
    host.querySelector("#sg-crash-cashout-btn")?.addEventListener("click", () => finishCrashRound(true));
  }

  /* =====================================================================
     GAME 7: IDOL CARD SLOT MACHINE
     ===================================================================== */
  let slotState = {
    bet: 25,
    spinning: false,
    reels: [null, null, null],
    message: "กดหมุนสล็อตการ์ดฮีโร่! ออก 3 ใบเหมือนกันรับแจ็กพอต ×15 ✧",
    outcome: "",
    lastWin: 0
  };

  function pickSlotPool() {
    const pool = getCardPool();
    // Pick a focused 12-card reel set so 2-of-a-kind and 3-of-a-kind hits happen excitingly!
    if (pool.length <= 12) return pool;
    const ssr = pool.filter((c) => c.rarity === "SSR").slice(0, 3);
    const sr = pool.filter((c) => c.rarity === "SR").slice(0, 4);
    const r = pool.filter((c) => c.rarity === "R").slice(0, 3);
    const n = pool.filter((c) => c.rarity === "N").slice(0, 2);
    const combined = [...ssr, ...sr, ...r, ...n];
    return combined.length >= 6 ? combined : pool.slice(0, 12);
  }

  function spinSlots() {
    if (slotState.spinning) return;
    if (getDust() < slotState.bet) {
      toast(`✧ เศษดาวไม่พอสำหรับหมุน ${slotState.bet} ✧`, "warn");
      return;
    }
    if (!spendDust(slotState.bet, "หมุนสล็อตการ์ดฮีโร่")) return;

    const reelPool = pickSlotPool();
    slotState.spinning = true;
    slotState.outcome = "";
    slotState.message = "🎰 กำลังหมุนวงล้อ...";
    playSfx("flip");
    renderSlotGame();

    let ticks = 0;
    const spinTimer = setInterval(() => {
      ticks += 1;
      slotState.reels = [
        reelPool[Math.floor(Math.random() * reelPool.length)],
        reelPool[Math.floor(Math.random() * reelPool.length)],
        reelPool[Math.floor(Math.random() * reelPool.length)]
      ];
      renderSlotGame();
      if (ticks >= 10) {
        clearInterval(spinTimer);
        finishSlotSpin();
      }
    }, 95);
  }

  function finishSlotSpin() {
    slotState.spinning = false;
    const [a, b, c] = slotState.reels;
    let mult = 0;
    let title = "";

    if (a && b && c) {
      if (a.id === b.id && b.id === c.id) {
        mult = 15;
        title = `👑 MEGA JACKPOT! 3× ${shortName(a)} (×15)`;
      } else if (a.rarity === "SSR" && b.rarity === "SSR" && c.rarity === "SSR") {
        mult = 8;
        title = "🌟 TRIPLE SSR! (×8)";
      } else if (a.rarity === "SR" && b.rarity === "SR" && c.rarity === "SR") {
        mult = 4;
        title = "✨ TRIPLE SR! (×4)";
      } else if (a.id === b.id || b.id === c.id || a.id === c.id) {
        mult = 2.5;
        title = "💫 คู่การ์ดเหมือนกัน! (×2.5)";
      } else if (a.rarity === b.rarity && b.rarity === c.rarity) {
        mult = 2;
        title = `🎯 ระดับ ${a.rarity} เรียง 3 ใบ! (×2)`;
      }
    }

    if (mult > 0) {
      const payout = Math.round(slotState.bet * mult);
      slotState.lastWin = payout;
      slotState.outcome = "win";
      slotState.message = `${title} — รับ +${payout.toLocaleString()} ✧!`;
      addDust(payout, title, mult >= 8 ? "SSR" : "SR");
      playSfx("win");
    } else {
      slotState.lastWin = 0;
      slotState.outcome = "lose";
      slotState.message = `😅 ยังไม่ตรงไลน์ (-${slotState.bet} ✧) — ลองหมุนอีกครั้ง!`;
      playSfx("lose");
    }
    renderSlotGame();
  }

  function renderSlotGame() {
    const host = document.getElementById("sg-slot-root");
    if (!host) return;
    const pool = pickSlotPool();
    if (!slotState.reels[0] && pool.length >= 3) {
      slotState.reels = [pool[0], pool[1], pool[2]];
    }
    const bal = getDust();

    host.innerHTML = `
      <article class="bento-card cg-arena-card">
        <div class="cg-top-bar">
          <div class="card-title-group">
            <span class="card-badge badge-violet">IDOL JACKPOT</span>
            <h2 class="card-title">🎰 Idol Card Slot Machine</h2>
            <p class="view-subtitle" style="margin:2px 0 0;">สล็อต 3 ช่องใช้การ์ดฮีโร่จริง! ลุ้นแจ็กพอตสูงสุด <strong>×15 ✧</strong></p>
          </div>
          <div class="cg-top-controls">
            <span class="cg-dust-wallet-pill">✧ ${bal.toLocaleString()}</span>
          </div>
        </div>

        <div class="sg-slot-paytable">
          <span>👑 3 ใบเหมือนกัน: <strong>×15</strong></span>
          <span>🌟 3× SSR: <strong>×8</strong></span>
          <span>✨ 3× SR: <strong>×4</strong></span>
          <span>💫 2 ใบเหมือนกัน: <strong>×2.5</strong></span>
          <span>🎯 ระดับเดียวกัน 3 ใบ: <strong>×2</strong></span>
        </div>

        <div class="sg-slot-machine ${slotState.spinning ? "is-spinning" : ""} ${slotState.outcome ? `is-${slotState.outcome}` : ""}">
          ${slotState.reels
            .map((card, i) => {
              if (!card) return `<div class="sg-slot-reel">?</div>`;
              const r = String(card.rarity || "N").toLowerCase();
              return `
                <div class="sg-slot-reel rarity-${r}" data-reel="${i}">
                  ${
                    card.petId && window.MyHavenPetSvg?.renderPetSvg
                      ? `<div class="gacha-pet-mini-thumb" style="background:${escapeHtml(card.bg || "#6366f1")};padding:6px;">${window.MyHavenPetSvg.renderPetSvg(card.petId, "none", card.stage || 1, Boolean(card.isShiny))}</div>`
                      : `<img src="${escapeHtml(card.image || "")}" alt="${escapeHtml(card.name)}" loading="lazy" decoding="async" />`
                  }
                  <span class="sg-slot-rarity rarity-${r}">${escapeHtml(card.rarity)}</span>
                  <div class="sg-slot-name">${escapeHtml(shortName(card))}</div>
                </div>
              `;
            })
            .join("")}
        </div>

        <div class="cg-bj-banner ${slotState.outcome ? `is-${slotState.outcome}` : ""}">${escapeHtml(slotState.message)}</div>

        <div class="sg-controls-bar">
          <div class="cg-chip-group">
            <span class="cg-strip-label">เดิมพันต่อรอบ:</span>
            ${[10, 25, 50, 100]
              .map(
                (amt) =>
                  `<button type="button" class="pill-chip cg-bet-chip ${slotState.bet === amt ? "is-active" : ""}" data-slot-bet="${amt}" ${slotState.spinning || bal < amt ? "disabled" : ""}>${amt} ✧</button>`
              )
              .join("")}
          </div>
          <button type="button" class="btn-pill btn-gacha-gold sg-big-cta" id="sg-slot-spin-btn" ${slotState.spinning || bal < slotState.bet ? "disabled" : ""}>
            ${slotState.spinning ? "🎰 กำลังหมุน..." : `🎰 หมุนสล็อต (${slotState.bet} ✧)`}
          </button>
        </div>
      </article>
    `;

    host.querySelectorAll("[data-slot-bet]").forEach((b) =>
      b.addEventListener("click", () => {
        if (slotState.spinning) return;
        slotState.bet = Number(b.dataset.slotBet);
        renderSlotGame();
      })
    );
    host.querySelector("#sg-slot-spin-btn")?.addEventListener("click", spinSlots);
  }

  /* =====================================================================
     GAME 19: HI-LO / SIC BO DICE STARDUST
     ===================================================================== */
  let sicboState = {
    bet: 25,
    pick: "high", // low | high | even | odd | triple | num1..num6
    rolling: false,
    dice: [3, 4, 5],
    message: "เลือกฝั่งเดิมพันแล้วกดเขย่าลูกเต๋า 3 ลูกได้เลย!",
    outcome: ""
  };

  const SICBO_PICKS = [
    { id: "low", label: "⬇️ ต่ำ (4–10)", mult: "×2" },
    { id: "high", label: "⬆️ สูง (11–17)", mult: "×2" },
    { id: "even", label: "⚪ คู่ (Even)", mult: "×2" },
    { id: "odd", label: "⚫ คี่ (Odd)", mult: "×2" },
    { id: "triple", label: "👑 ตองใดๆ", mult: "×25" },
    { id: "num1", label: "🎲 เต็ง 1", mult: "×2–4" },
    { id: "num2", label: "🎲 เต็ง 2", mult: "×2–4" },
    { id: "num3", label: "🎲 เต็ง 3", mult: "×2–4" },
    { id: "num4", label: "🎲 เต็ง 4", mult: "×2–4" },
    { id: "num5", label: "🎲 เต็ง 5", mult: "×2–4" },
    { id: "num6", label: "🎲 เต็ง 6", mult: "×2–4" }
  ];

  const DICE_FACES = ["", "⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];

  function rollSicBo() {
    if (sicboState.rolling) return;
    if (getDust() < sicboState.bet) {
      toast(`✧ เศษดาวไม่พอสำหรับแทง ${sicboState.bet} ✧`, "warn");
      return;
    }
    if (!spendDust(sicboState.bet, "เดิมพัน Hi-Lo ลูกเต๋า")) return;

    sicboState.rolling = true;
    sicboState.outcome = "";
    sicboState.message = "🎲 กำลังเขย่าลูกเต๋า...";
    playSfx("flip");
    renderSicBoGame();

    let ticks = 0;
    const t = setInterval(() => {
      ticks += 1;
      sicboState.dice = [
        1 + Math.floor(Math.random() * 6),
        1 + Math.floor(Math.random() * 6),
        1 + Math.floor(Math.random() * 6)
      ];
      renderSicBoGame();
      if (ticks >= 8) {
        clearInterval(t);
        finishSicBo();
      }
    }, 85);
  }

  function finishSicBo() {
    sicboState.rolling = false;
    const [d1, d2, d3] = sicboState.dice;
    const sum = d1 + d2 + d3;
    const isTriple = d1 === d2 && d2 === d3;
    let mult = 0;

    if (sicboState.pick === "low" && !isTriple && sum >= 4 && sum <= 10) mult = 2;
    else if (sicboState.pick === "high" && !isTriple && sum >= 11 && sum <= 17) mult = 2;
    else if (sicboState.pick === "even" && !isTriple && sum % 2 === 0) mult = 2;
    else if (sicboState.pick === "odd" && !isTriple && sum % 2 === 1) mult = 2;
    else if (sicboState.pick === "triple" && isTriple) mult = 25;
    else if (sicboState.pick.startsWith("num")) {
      const target = Number(sicboState.pick.slice(3));
      const hits = sicboState.dice.filter((v) => v === target).length;
      if (hits === 1) mult = 2;
      else if (hits === 2) mult = 3;
      else if (hits === 3) mult = 4;
    }

    const sumNote = `ออก [${d1}, ${d2}, ${d3}] รวม ${sum}${isTriple ? " (ตอง!)" : ""}`;
    if (mult > 0) {
      const payout = Math.round(sicboState.bet * mult);
      sicboState.outcome = "win";
      sicboState.message = `🎉 ${sumNote} — แทงถูก (×${mult}) รับ +${payout.toLocaleString()} ✧!`;
      addDust(payout, `ชนะ Hi-Lo ลูกเต๋า (${sumNote})`, mult >= 4 ? "SSR" : "SR");
      playSfx("win");
    } else {
      sicboState.outcome = "lose";
      sicboState.message = `😅 ${sumNote} — พลาดรอบนี้ (-${sicboState.bet} ✧)`;
      playSfx("lose");
    }
    renderSicBoGame();
  }

  function renderSicBoGame() {
    const host = document.getElementById("sg-sicbo-root");
    if (!host) return;
    const bal = getDust();
    const sum = sicboState.dice[0] + sicboState.dice[1] + sicboState.dice[2];

    host.innerHTML = `
      <article class="bento-card cg-arena-card">
        <div class="cg-top-bar">
          <div class="card-title-group">
            <span class="card-badge badge-amber">3-DICE HI-LO</span>
            <h2 class="card-title">🎯 Hi-Lo / Sic Bo ลูกเต๋า Stardust</h2>
            <p class="view-subtitle" style="margin:2px 0 0;">ทอยลูกเต๋า 3 ลูก แทงสูง/ต่ำ/คู่/คี่/ตอง (×25) หรือเต็งเลขเดี่ยว!</p>
          </div>
          <div class="cg-top-controls">
            <span class="cg-dust-wallet-pill">✧ ${bal.toLocaleString()}</span>
            <span class="count-pill">แต้มรวม: ${sum}</span>
          </div>
        </div>

        <div class="sg-dice-stage ${sicboState.rolling ? "is-rolling" : ""}">
          ${sicboState.dice
            .map((v) => `<div class="sg-die-box"><span class="sg-die-glyph">${DICE_FACES[v]}</span><small>${v}</small></div>`)
            .join("")}
        </div>

        <div class="cg-bj-banner ${sicboState.outcome ? `is-${sicboState.outcome}` : ""}">${escapeHtml(sicboState.message)}</div>

        <div class="sg-sicbo-grid">
          ${SICBO_PICKS.map(
            (p) => `
              <button type="button" class="sg-sicbo-btn ${sicboState.pick === p.id ? "is-active" : ""}" data-sicbo-pick="${p.id}" ${sicboState.rolling ? "disabled" : ""}>
                <span>${p.label}</span>
                <small>${p.mult}</small>
              </button>
            `
          ).join("")}
        </div>

        <div class="sg-controls-bar">
          <div class="cg-chip-group">
            <span class="cg-strip-label">เดิมพัน:</span>
            ${[10, 25, 50, 100, 250]
              .map(
                (amt) =>
                  `<button type="button" class="pill-chip cg-bet-chip ${sicboState.bet === amt ? "is-active" : ""}" data-sicbo-bet="${amt}" ${sicboState.rolling || bal < amt ? "disabled" : ""}>${amt} ✧</button>`
              )
              .join("")}
          </div>
          <button type="button" class="btn-pill btn-gacha-gold sg-big-cta" id="sg-sicbo-roll-btn" ${sicboState.rolling || bal < sicboState.bet ? "disabled" : ""}>
            ${sicboState.rolling ? "🎲 กำลังเขย่า..." : `🎲 ทอยลูกเต๋า (${sicboState.bet} ✧)`}
          </button>
        </div>
      </article>
    `;

    host.querySelectorAll("[data-sicbo-pick]").forEach((b) =>
      b.addEventListener("click", () => {
        if (sicboState.rolling) return;
        sicboState.pick = b.dataset.sicboPick;
        playSfx("flip");
        renderSicBoGame();
      })
    );
    host.querySelectorAll("[data-sicbo-bet]").forEach((b) =>
      b.addEventListener("click", () => {
        if (sicboState.rolling) return;
        sicboState.bet = Number(b.dataset.sicboBet);
        renderSicBoGame();
      })
    );
    host.querySelector("#sg-sicbo-roll-btn")?.addEventListener("click", rollSicBo);
  }

  /* =====================================================================
     GAME 20: IDOL DERBY — 5-LANE PHOTO CARD RACE
     ===================================================================== */
  let derbyState = {
    bet: 30,
    selectedLane: 0,
    racing: false,
    finished: false,
    winnerLane: -1,
    racers: [],
    commentary: "เลือกฮีโร่ตัวเก็ง 1 ใน 5 ลู่ แล้วกดปล่อยตัว!",
    timer: null
  };

  function setupDerbyRacers() {
    const pool = getCardPool();
    const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, 5);
    const oddsTable = [2.6, 3.2, 3.8, 4.6, 5.8];
    derbyState.racers = shuffled.map((card, i) => ({
      card,
      lane: i,
      odds: oddsTable[i],
      speedBias: 1.08 - i * 0.035,
      progress: 0,
      bursting: false
    }));
    derbyState.selectedLane = 0;
    derbyState.racing = false;
    derbyState.finished = false;
    derbyState.winnerLane = -1;
    derbyState.commentary = "เลือกฮีโร่ตัวเก็ง 1 ใน 5 ลู่ แล้วกดปล่อยตัว!";
  }

  function startDerbyRace() {
    if (derbyState.racing) return;
    if (derbyState.finished) {
      setupDerbyRacers();
    }
    if (getDust() < derbyState.bet) {
      toast(`✧ เศษดาวไม่พอสำหรับเชียร์ ${derbyState.bet} ✧`, "warn");
      return;
    }
    if (!spendDust(derbyState.bet, "เดิมพัน Idol Derby")) return;

    derbyState.racing = true;
    derbyState.finished = false;
    derbyState.winnerLane = -1;
    derbyState.racers.forEach((r) => {
      r.progress = 0;
      r.bursting = false;
    });
    derbyState.commentary = "🏁 ปัง! ปล่อยตัวแล้ว ทั้ง 5 ลู่ออกตัวสุดแรง!";
    playSfx("flip");
    renderDerbyGame();

    derbyState.timer = setInterval(() => {
      let leader = derbyState.racers[0];
      let winner = null;

      derbyState.racers.forEach((r) => {
        const burst = Math.random() < 0.14;
        r.bursting = burst;
        const step = (1.6 + Math.random() * 3.4) * r.speedBias * (burst ? 1.85 : 1);
        r.progress = Math.min(100, r.progress + step);
        if (r.progress > leader.progress) leader = r;
        if (r.progress >= 100 && !winner) winner = r;
      });

      if (leader.bursting) {
        derbyState.commentary = `⚡ ลู่ ${leader.lane + 1} ${shortName(leader.card)} เร่งเครื่อง Turbo Burst แซงขึ้นนำ!`;
      } else {
        derbyState.commentary = `🏃 ลู่ ${leader.lane + 1} ${shortName(leader.card)} กำลังนำอยู่ที่ ${Math.round(leader.progress)}%!`;
      }

      if (winner) {
        clearInterval(derbyState.timer);
        derbyState.timer = null;
        derbyState.racing = false;
        derbyState.finished = true;
        derbyState.winnerLane = winner.lane;

        if (winner.lane === derbyState.selectedLane) {
          const payout = Math.round(derbyState.bet * winner.odds);
          derbyState.commentary = `🏆 ลู่ ${winner.lane + 1} ${shortName(winner.card)} เข้าเส้นชัยที่ 1! คุณทายถูกรับ +${payout.toLocaleString()} ✧ (×${winner.odds})`;
          addDust(payout, `🏆 ชนะ Idol Derby (${shortName(winner.card)})`, "SSR");
          playSfx("win");
        } else {
          derbyState.commentary = `🏁 ลู่ ${winner.lane + 1} ${shortName(winner.card)} คว้าแชมป์! เสียเดิมพัน -${derbyState.bet} ✧`;
          playSfx("lose");
        }
      }
      renderDerbyGame();
    }, 110);
  }

  function renderDerbyGame() {
    const host = document.getElementById("sg-derby-root");
    if (!host) return;
    if (derbyState.racers.length === 0) setupDerbyRacers();
    const bal = getDust();
    const chosen = derbyState.racers[derbyState.selectedLane];

    host.innerHTML = `
      <article class="bento-card cg-arena-card">
        <div class="cg-top-bar">
          <div class="card-title-group">
            <span class="card-badge badge-lime">IDOL DERBY</span>
            <h2 class="card-title">🏇 Idol Derby — แข่งวิ่งการ์ดฮีโร่ 5 ลู่</h2>
            <p class="view-subtitle" style="margin:2px 0 0;">เลือกฮีโร่ที่คุณเชียร์ วางเดิมพัน Stardust แล้วลุ้น Turbo Burst เข้าเส้นชัย!</p>
          </div>
          <div class="cg-top-controls">
            <span class="cg-dust-wallet-pill">✧ ${bal.toLocaleString()}</span>
            <button type="button" class="btn-pill btn-outline btn-sm" id="sg-derby-shuffle" ${derbyState.racing ? "disabled" : ""}>🔄 สุ่มนักแข่งใหม่</button>
          </div>
        </div>

        <div class="cg-bj-banner ${derbyState.finished ? (derbyState.winnerLane === derbyState.selectedLane ? "is-win" : "is-lose") : ""}">
          ${escapeHtml(derbyState.commentary)}
        </div>

        <div class="sg-derby-track">
          ${derbyState.racers
            .map(
              (r) => `
              <div class="sg-derby-lane ${derbyState.selectedLane === r.lane ? "is-selected" : ""} ${derbyState.winnerLane === r.lane ? "is-winner" : ""}" data-derby-lane="${r.lane}">
                <div class="sg-derby-meta">
                  <strong>#${r.lane + 1} ${escapeHtml(shortName(r.card))}</strong>
                  <span class="sg-derby-odds">×${r.odds}</span>
                </div>
                <div class="sg-derby-rail">
                  <div class="sg-derby-runner ${r.bursting ? "is-burst" : ""}" style="left:calc(${Math.min(92, r.progress)}% );">
                    ${
                      r.card.petId && window.MyHavenPetSvg?.renderPetSvg
                        ? `<div class="gacha-pet-mini-thumb" style="background:${escapeHtml(r.card.bg || "#6366f1")};">${window.MyHavenPetSvg.renderPetSvg(r.card.petId, "none", r.card.stage || 1, Boolean(r.card.isShiny))}</div>`
                        : `<img src="${escapeHtml(r.card.image || "")}" alt="${escapeHtml(shortName(r.card))}" loading="lazy" decoding="async" />`
                    }
                    ${r.bursting ? `<span class="sg-burst-spark">⚡</span>` : ""}
                  </div>
                  <div class="sg-derby-finish">🏁</div>
                </div>
              </div>
            `
            )
            .join("")}
        </div>

        <div class="sg-controls-bar">
          <div class="cg-chip-group">
            <span class="cg-strip-label">เดิมพัน:</span>
            ${[15, 30, 75, 150]
              .map(
                (amt) =>
                  `<button type="button" class="pill-chip cg-bet-chip ${derbyState.bet === amt ? "is-active" : ""}" data-derby-bet="${amt}" ${derbyState.racing || bal < amt ? "disabled" : ""}>${amt} ✧</button>`
              )
              .join("")}
          </div>
          <button type="button" class="btn-pill btn-gacha-gold sg-big-cta" id="sg-derby-start" ${derbyState.racing || bal < derbyState.bet ? "disabled" : ""}>
            ${
              derbyState.racing
                ? "🏇 กำลังแข่งขัน..."
                : derbyState.finished
                ? `🏁 แข่งรอบใหม่ (${derbyState.bet} ✧)`
                : `🏁 ปล่อยตัว! เชียร์ #${derbyState.selectedLane + 1} ${chosen ? shortName(chosen.card) : ""} (${derbyState.bet} ✧)`
            }
          </button>
        </div>
      </article>
    `;

    host.querySelectorAll("[data-derby-lane]").forEach((el) =>
      el.addEventListener("click", () => {
        if (derbyState.racing) return;
        derbyState.selectedLane = Number(el.dataset.derbyLane);
        playSfx("flip");
        renderDerbyGame();
      })
    );
    host.querySelectorAll("[data-derby-bet]").forEach((b) =>
      b.addEventListener("click", () => {
        if (derbyState.racing) return;
        derbyState.bet = Number(b.dataset.derbyBet);
        renderDerbyGame();
      })
    );
    host.querySelector("#sg-derby-shuffle")?.addEventListener("click", () => {
      if (derbyState.racing) return;
      setupDerbyRacers();
      renderDerbyGame();
    });
    host.querySelector("#sg-derby-start")?.addEventListener("click", startDerbyRace);
  }

  /* =====================================================================
     GAME 24: RHYTHM BEAT — 4-LANE RHYTHM GAME (D / F / J / K + MOBILE TAP)
     ===================================================================== */
  const RHYTHM_STATS_KEY = "myhaven_rhythm_stats_v1";
  let rhythmStats = storage.get(RHYTHM_STATS_KEY, { bestScore: 0, bestCombo: 0, plays: 0 });

  const RHYTHM_MODES = {
    chill: { label: "Chill 105 BPM", bpm: 105, speed: 240, rewardDust: 25, rewardTokens: 1 },
    pop: { label: "Pop 130 BPM", bpm: 130, speed: 310, rewardDust: 45, rewardTokens: 1 },
    hyper: { label: "Hyper 156 BPM 🔥", bpm: 156, speed: 390, rewardDust: 75, rewardTokens: 2 }
  };

  const LANE_KEYS = ["d", "f", "j", "k"];
  const LANE_LABELS = ["D", "F", "J", "K"];
  const LANE_COLORS = ["#a855f7", "#ec4899", "#38bdf8", "#f59e0b"];
  const LANE_FREQS = [261.63, 329.63, 392.0, 523.25];

  let rhythmState = {
    mode: "pop",
    playing: false,
    finished: false,
    score: 0,
    combo: 0,
    maxCombo: 0,
    perfect: 0,
    great: 0,
    miss: 0,
    judgement: "",
    timeLeft: 25,
    notes: [],
    startTime: 0,
    lastFrame: 0,
    nextSpawnAt: 0,
    rafId: null,
    flashLanes: [0, 0, 0, 0]
  };

  let rhythmAudioCtx = null;
  function playLaneNote(laneIdx, hit = true) {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!rhythmAudioCtx) rhythmAudioCtx = new Ctx();
      if (rhythmAudioCtx.state === "suspended") rhythmAudioCtx.resume().catch(() => {});
      const now = rhythmAudioCtx.currentTime;
      const osc = rhythmAudioCtx.createOscillator();
      const g = rhythmAudioCtx.createGain();
      osc.type = hit ? "triangle" : "sawtooth";
      osc.frequency.setValueAtTime(hit ? LANE_FREQS[laneIdx] : 120, now);
      g.gain.setValueAtTime(hit ? 0.11 : 0.05, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + (hit ? 0.14 : 0.1));
      osc.connect(g);
      g.connect(rhythmAudioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    } catch {}
  }

  function stopRhythmLoop() {
    if (rhythmState.rafId) {
      cancelAnimationFrame(rhythmState.rafId);
      rhythmState.rafId = null;
    }
  }

  function startRhythmGame() {
    stopRhythmLoop();
    const cfg = RHYTHM_MODES[rhythmState.mode] || RHYTHM_MODES.pop;
    rhythmState = {
      ...rhythmState,
      playing: true,
      finished: false,
      score: 0,
      combo: 0,
      maxCombo: 0,
      perfect: 0,
      great: 0,
      miss: 0,
      judgement: "🎵 กดตามจังหวะ!",
      timeLeft: 25,
      notes: [],
      startTime: performance.now(),
      lastFrame: performance.now(),
      nextSpawnAt: performance.now() + 300,
      flashLanes: [0, 0, 0, 0],
      beatMs: Math.round(60000 / cfg.bpm)
    };
    renderRhythmGame();
    rhythmState.rafId = requestAnimationFrame(tickRhythm);
  }

  function hitRhythmLane(laneIdx) {
    if (!rhythmState.playing) return;
    rhythmState.flashLanes[laneIdx] = 1;

    const canvas = document.getElementById("sg-rhythm-canvas");
    const hitY = canvas ? canvas.height - 46 : 294;
    let bestIdx = -1;
    let bestDist = Infinity;

    rhythmState.notes.forEach((n, idx) => {
      if (n.lane !== laneIdx || n.hit) return;
      const dist = Math.abs(n.y - hitY);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = idx;
      }
    });

    if (bestIdx >= 0 && bestDist <= 52) {
      rhythmState.notes[bestIdx].hit = true;
      rhythmState.combo += 1;
      rhythmState.maxCombo = Math.max(rhythmState.maxCombo, rhythmState.combo);
      const comboMult = 1 + Math.min(2, rhythmState.combo * 0.04);

      if (bestDist <= 22) {
        rhythmState.perfect += 1;
        rhythmState.score += Math.round(300 * comboMult);
        rhythmState.judgement = `✨ PERFECT! (${rhythmState.combo} Combo)`;
      } else {
        rhythmState.great += 1;
        rhythmState.score += Math.round(180 * comboMult);
        rhythmState.judgement = `💫 GREAT! (${rhythmState.combo} Combo)`;
      }
      playLaneNote(laneIdx, true);
    } else {
      rhythmState.combo = 0;
      rhythmState.miss += 1;
      rhythmState.judgement = "❌ MISS";
      playLaneNote(laneIdx, false);
    }
    updateRhythmHud();
  }

  function updateRhythmHud() {
    const sEl = document.getElementById("sg-rhy-score");
    const cEl = document.getElementById("sg-rhy-combo");
    const tEl = document.getElementById("sg-rhy-time");
    const jEl = document.getElementById("sg-rhy-judge");
    if (sEl) sEl.textContent = rhythmState.score.toLocaleString();
    if (cEl) cEl.textContent = `${rhythmState.combo}×`;
    if (tEl) tEl.textContent = `${Math.max(0, Math.ceil(rhythmState.timeLeft))}s`;
    if (jEl) jEl.textContent = rhythmState.judgement;
  }

  function finishRhythmSong() {
    stopRhythmLoop();
    rhythmState.playing = false;
    rhythmState.finished = true;
    rhythmStats.plays += 1;
    rhythmStats.bestScore = Math.max(rhythmStats.bestScore, rhythmState.score);
    rhythmStats.bestCombo = Math.max(rhythmStats.bestCombo, rhythmState.maxCombo);
    storage.set(RHYTHM_STATS_KEY, rhythmStats);

    const total = rhythmState.perfect + rhythmState.great + rhythmState.miss;
    const acc = total > 0 ? Math.round(((rhythmState.perfect + rhythmState.great * 0.7) / total) * 100) : 0;
    const cfg = RHYTHM_MODES[rhythmState.mode] || RHYTHM_MODES.pop;
    const dustEarned = Math.max(5, Math.round(cfg.rewardDust * (acc / 100)));
    const tokensEarned = acc >= 75 ? cfg.rewardTokens : 0;

    if (acc >= 50) {
      window.MyHavenGacha?.earnArcadeReward?.(tokensEarned, dustEarned, `Rhythm Beat (${acc}%)`);
      playSfx("win");
    } else {
      addDust(dustEarned, `ปลอบใจ Rhythm Beat (${acc}%)`);
      playSfx("guard");
    }
    renderRhythmGame();
  }

  function tickRhythm(now) {
    if (!rhythmState.playing) return;
    const dt = Math.min(0.05, (now - rhythmState.lastFrame) / 1000);
    rhythmState.lastFrame = now;

    const elapsedSec = (now - rhythmState.startTime) / 1000;
    rhythmState.timeLeft = 25 - elapsedSec;
    if (rhythmState.timeLeft <= 0) {
      finishRhythmSong();
      return;
    }

    const cfg = RHYTHM_MODES[rhythmState.mode] || RHYTHM_MODES.pop;
    if (now >= rhythmState.nextSpawnAt && rhythmState.timeLeft > 1.2) {
      const lane = Math.floor(Math.random() * 4);
      rhythmState.notes.push({ lane, y: -16, hit: false });
      // Occasional chord on Hyper
      if (rhythmState.mode === "hyper" && Math.random() < 0.22) {
        rhythmState.notes.push({ lane: (lane + 2) % 4, y: -16, hit: false });
      }
      rhythmState.nextSpawnAt = now + rhythmState.beatMs * (Math.random() < 0.25 ? 0.5 : 1);
    }

    const canvas = document.getElementById("sg-rhythm-canvas");
    if (canvas) {
      const ctx = canvas.getContext("2d");
      const w = canvas.width;
      const h = canvas.height;
      const laneW = w / 4;
      const hitY = h - 46;

      ctx.clearRect(0, 0, w, h);

      // Draw 4 lanes
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = i % 2 === 0 ? "rgba(15, 23, 42, 0.72)" : "rgba(30, 41, 59, 0.72)";
        ctx.fillRect(i * laneW, 0, laneW, h);

        if (rhythmState.flashLanes[i] > 0) {
          ctx.fillStyle = `${LANE_COLORS[i]}44`;
          ctx.fillRect(i * laneW, 0, laneW, h);
          rhythmState.flashLanes[i] = Math.max(0, rhythmState.flashLanes[i] - dt * 5);
        }

        // Hit receptor ring
        ctx.strokeStyle = LANE_COLORS[i];
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(i * laneW + 10, hitY - 14, laneW - 20, 28, 10);
        ctx.stroke();

        ctx.fillStyle = "#e2e8f0";
        ctx.font = "bold 13px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(LANE_LABELS[i], i * laneW + laneW / 2, hitY);
      }

      // Advance & draw notes
      rhythmState.notes.forEach((n) => {
        if (n.hit) return;
        n.y += cfg.speed * dt;
        if (n.y > h + 18) {
          n.hit = true;
          rhythmState.combo = 0;
          rhythmState.miss += 1;
          rhythmState.judgement = "❌ MISS";
        } else {
          ctx.fillStyle = LANE_COLORS[n.lane];
          ctx.shadowColor = LANE_COLORS[n.lane];
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.roundRect(n.lane * laneW + 12, n.y - 12, laneW - 24, 24, 9);
          ctx.fill();
          ctx.shadowBlur = 0;
        }
      });

      rhythmState.notes = rhythmState.notes.filter((n) => !n.hit);
    }

    updateRhythmHud();
    rhythmState.rafId = requestAnimationFrame(tickRhythm);
  }

  function renderRhythmGame() {
    const host = document.getElementById("sg-rhythm-root");
    if (!host) return;
    const total = rhythmState.perfect + rhythmState.great + rhythmState.miss;
    const acc = total > 0 ? Math.round(((rhythmState.perfect + rhythmState.great * 0.7) / total) * 100) : 100;

    host.innerHTML = `
      <article class="bento-card cg-arena-card">
        <div class="cg-top-bar">
          <div class="card-title-group">
            <span class="card-badge badge-violet">4-LANE RHYTHM</span>
            <h2 class="card-title">🕹️ Rhythm Beat — กดตามจังหวะรับ Stardust</h2>
            <p class="view-subtitle" style="margin:2px 0 0;">กดปุ่ม <strong>D · F · J · K</strong> บนคีย์บอร์ด หรือแตะปุ่ม 4 สีด้านล่างให้ตรงจังหวะ!</p>
          </div>
          <div class="cg-top-controls">
            <span class="count-pill">🏆 Best ${rhythmStats.bestScore.toLocaleString()}</span>
            <span class="count-pill">🔥 Max Combo ${rhythmStats.bestCombo}×</span>
          </div>
        </div>

        <div class="sg-rhythm-hud">
          <span>Score: <strong id="sg-rhy-score">${rhythmState.score.toLocaleString()}</strong></span>
          <span>Combo: <strong id="sg-rhy-combo">${rhythmState.combo}×</strong></span>
          <span id="sg-rhy-judge" class="sg-rhy-judge">${escapeHtml(rhythmState.judgement || "พร้อมเล่น!")}</span>
          <span>⏱️ <strong id="sg-rhy-time">${Math.max(0, Math.ceil(rhythmState.timeLeft))}s</strong></span>
        </div>

        <div class="sg-rhythm-wrap">
          <canvas id="sg-rhythm-canvas" width="420" height="340"></canvas>
          <div class="sg-rhythm-pads">
            ${LANE_LABELS.map(
              (lbl, i) => `
                <button type="button" class="sg-rhythm-pad" style="--pad-color:${LANE_COLORS[i]};" data-rhythm-pad="${i}">
                  ${lbl}
                </button>
              `
            ).join("")}
          </div>
        </div>

        ${
          rhythmState.finished
            ? `<div class="cg-bj-banner is-win">🎉 จบเพลง! Score ${rhythmState.score.toLocaleString()} · Accuracy ${acc}% (Perfect ${rhythmState.perfect} · Great ${rhythmState.great} · Miss ${rhythmState.miss})</div>`
            : ""
        }

        <div class="sg-controls-bar">
          <div class="cg-chip-group">
            <span class="cg-strip-label">ความเร็ว:</span>
            ${Object.entries(RHYTHM_MODES)
              .map(
                ([k, m]) =>
                  `<button type="button" class="pill-chip ${rhythmState.mode === k ? "is-active" : ""}" data-rhy-mode="${k}" ${rhythmState.playing ? "disabled" : ""}>${m.label}</button>`
              )
              .join("")}
          </div>
          <button type="button" class="btn-pill btn-gacha-violet sg-big-cta" id="sg-rhy-start" ${rhythmState.playing ? "disabled" : ""}>
            ${rhythmState.playing ? "🎵 กำลังเล่น..." : "▶️ เริ่มเพลง (25 วิ)"}
          </button>
        </div>
      </article>
    `;

    host.querySelectorAll("[data-rhy-mode]").forEach((b) =>
      b.addEventListener("click", () => {
        if (rhythmState.playing) return;
        rhythmState.mode = b.dataset.rhyMode;
        renderRhythmGame();
      })
    );
    host.querySelector("#sg-rhy-start")?.addEventListener("click", startRhythmGame);
    host.querySelectorAll("[data-rhythm-pad]").forEach((pad) => {
      pad.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        hitRhythmLane(Number(pad.dataset.rhythmPad));
      });
    });
  }

  document.addEventListener("keydown", (e) => {
    if (!rhythmState.playing) return;
    if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) return;
    const idx = LANE_KEYS.indexOf(String(e.key || "").toLowerCase());
    if (idx >= 0) {
      e.preventDefault();
      hitRhythmLane(idx);
    }
  });

  window.addEventListener("myhaven:walletchange", () => {
    if (!document.getElementById("view-arcade")?.classList.contains("is-active")) return;
    if (document.getElementById("arcade-panel-crash")?.classList.contains("is-active") && crashState.phase !== "flying") renderCrashGame();
    if (document.getElementById("arcade-panel-slot")?.classList.contains("is-active") && !slotState.spinning) renderSlotGame();
    if (document.getElementById("arcade-panel-sicbo")?.classList.contains("is-active") && !sicboState.rolling) renderSicBoGame();
    if (document.getElementById("arcade-panel-derby")?.classList.contains("is-active") && !derbyState.racing) renderDerbyGame();
  });

  window.MyHavenStardustGames = {
    renderCrash: renderCrashGame,
    renderSlot: renderSlotGame,
    renderSicBo: renderSicBoGame,
    renderDerby: renderDerbyGame,
    renderRhythm: renderRhythmGame
  };
})();
