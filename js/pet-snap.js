/**
 * MyHaven — Hero Snap! (Marvel Snap-Style 3-Lane Pet Card Battle)
 * - 6 Turns, Energy 1 -> 6
 * - 3 Locations that reveal on Turn 1, Turn 2, Turn 3 with real gameplay effects
 * - Pet Trading Cards with Cost (1-6), Power, & On Reveal Abilities
 * - SNAP! mechanic (2 -> 4 -> 8 Cubes) for double Stardust & Gacha Token rewards!
 */
(function () {
  const { storage, escapeHtml, toast } = window.MyHaven;

  const SNAP_STATS_KEY = "myhaven_pet_snap_stats_v1";
  const SNAP_DECK_KEY = "myhaven_pet_snap_deck_v1";

  let customDeckIds = storage.get(SNAP_DECK_KEY, []);
  if (!Array.isArray(customDeckIds)) customDeckIds = [];
  let showDeckBuilder = false;

  function getDeterministicCardStats(rawCard) {
    const r = rawCard.rarity || "N";
    let h = 0;
    const s = String(rawCard.id || "");
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    const cost =
      r === "SSR" ? (h % 2 === 0 ? 5 : 6)
      : r === "SR" ? (h % 2 === 0 ? 3 : 4)
      : r === "R" ? (h % 2 === 0 ? 2 : 3)
      : (h % 2 === 0 ? 1 : 2);
    const basePower =
      r === "SSR" ? cost * 2 + 2
      : r === "SR" ? cost * 2 + 1
      : r === "R" ? cost * 2
      : cost * 2 + 1;
    return { cost, basePower };
  }

  const LOCATIONS = [
    { id: "sakura", name: "🌸 Sakura Shrine", desc: "การ์ดใบแรกที่ลงที่นี่ได้ +3 Power", bg: "linear-gradient(135deg,#f472b6,#fbcfe8)" },
    { id: "cyber", name: "⚡ Cyber Grid", desc: "การ์ดทุกใบในเลนนี้ได้ +2 Power", bg: "linear-gradient(135deg,#06b6d4,#6366f1)" },
    { id: "volcano", name: "🔥 Volcano Peak", desc: "ฝั่งที่ลงครบ 3 ใบก่อนได้ +5 Power", bg: "linear-gradient(135deg,#dc2626,#f97316)" },
    { id: "starlight", name: "🌌 Starlight Nexus", desc: "พลังรวมในเลนนี้คูณ ×1.5!", bg: "linear-gradient(135deg,#3b0764,#a855f7)" },
    { id: "frost", name: "❄️ Frozen Cavern", desc: "การ์ดราคา 4+ ได้ +4 Power", bg: "linear-gradient(135deg,#0284c7,#7dd3fc)" },
    { id: "throne", name: "👑 Golden Throne", desc: "การ์ด SSR ที่นี่ได้ +4 Power", bg: "linear-gradient(135deg,#b45309,#facc15)" }
  ];

  let snapStats = storage.get(SNAP_STATS_KEY, { wins: 0, losses: 0, cubes: 0, streak: 0 });

  let game = null;

  function playSfx(type) {
    window.MyHavenCardGames?.playSfx?.(type);
  }

  function buildSnapCard(rawCard, uid) {
    const r = rawCard.rarity || "N";
    const { cost, basePower } = getDeterministicCardStats(rawCard);
    const ability =
      r === "SSR" ? { type: "buff_allies", val: 3, text: "🔥 On Reveal: เพื่อนในเลนนี้ +3 Power" }
      : r === "SR" ? { type: "debuff_enemy", val: 2, text: "⚡ On Reveal: ศัตรูในเลนนี้ -2 Power" }
      : r === "R" ? { type: "combo", val: 2, text: "✨ On Reveal: +2 Power ถ้ามีเพื่อนอยู่แล้ว" }
      : { type: "none", val: 0, text: "🐾 ลงไวคุ้มราคา!" };
    return {
      uid,
      id: rawCard.id,
      name: String(rawCard.name || "Pet").split("—")[0].trim(),
      rarity: r,
      petId: rawCard.petId || "mochi-cat",
      stage: rawCard.stage || 1,
      isShiny: Boolean(rawCard.isShiny),
      bg: rawCard.bg || "linear-gradient(135deg,#6366f1,#a855f7)",
      cost,
      basePower,
      bonusPower: 0,
      ability
    };
  }

  function createDeck(prefix) {
    const pool = (window.MyHavenGacha?.getAllCards?.() || []).filter((c) => c && c.petId);
    const fallback = [
      { id: "p1", name: "Mochi Cat", rarity: "SSR", petId: "mochi-cat", stage: 5, isShiny: true, bg: "linear-gradient(135deg,#f472b6,#c084fc)" },
      { id: "p2", name: "Solar Phoenix", rarity: "SSR", petId: "solar-phoenix", stage: 5, isShiny: true, bg: "linear-gradient(135deg,#dc2626,#f59e0b)" },
      { id: "p3", name: "Goku", rarity: "SR", petId: "goku", stage: 4, isShiny: false, bg: "linear-gradient(135deg,#0284c7,#38bdf8)" },
      { id: "p4", name: "Luffy", rarity: "SR", petId: "luffy", stage: 4, isShiny: false, bg: "linear-gradient(135deg,#991b1b,#fbbf24)" },
      { id: "p5", name: "Pikachu", rarity: "R", petId: "pikachu", stage: 3, isShiny: false, bg: "linear-gradient(135deg,#eab308,#fde047)" },
      { id: "p6", name: "Star Fox", rarity: "N", petId: "star-fox", stage: 1, isShiny: false, bg: "linear-gradient(135deg,#4f46e5,#22d3ee)" }
    ];
    const src = pool.length >= 12 ? pool : fallback;
    if (prefix === "p" && customDeckIds.length === 12) {
      const byId = Object.fromEntries(src.map((c) => [c.id, c]));
      const chosen = customDeckIds.map((id) => byId[id]).filter(Boolean);
      if (chosen.length === 12) {
        return [...chosen]
          .sort(() => Math.random() - 0.5)
          .map((c, i) => buildSnapCard(c, `${prefix}_${i}_${Date.now()}`));
      }
    }
    const shuffled = [...src].sort(() => Math.random() - 0.5);
    const deck = [];
    for (let i = 0; i < 12; i++) {
      deck.push(buildSnapCard(shuffled[i % shuffled.length], `${prefix}_${i}_${Date.now()}`));
    }
    return deck;
  }

  function startNewMatch() {
    const locs = [...LOCATIONS].sort(() => Math.random() - 0.5).slice(0, 3);
    const pDeck = createDeck("p");
    const aiDeck = createDeck("ai");
    game = {
      turn: 1,
      maxTurns: 6,
      energy: 1,
      maxEnergy: 1,
      cubes: 2,
      playerSnapped: false,
      aiSnapped: false,
      selectedCardUid: null,
      finished: false,
      winner: null,
      locations: locs.map((l, idx) => ({
        ...l,
        revealed: idx === 0,
        playerCards: [],
        aiCards: []
      })),
      playerDeck: pDeck.slice(4),
      playerHand: pDeck.slice(0, 4),
      aiDeck: aiDeck.slice(4),
      aiHand: aiDeck.slice(0, 4),
      log: "⚡ Turn 1: เลือกการ์ดในมือแล้วคลิกลง 1 ใน 3 เลน จากนั้นกด END TURN!"
    };
    playSfx("flip");
    renderSnap();
  }

  function getLanePower(loc, side) {
    const list = side === "player" ? loc.playerCards : loc.aiCards;
    let total = 0;
    list.forEach((c, idx) => {
      let p = c.basePower + (c.bonusPower || 0);
      if (loc.revealed) {
        if (loc.id === "sakura" && idx === 0) p += 3;
        if (loc.id === "cyber") p += 2;
        if (loc.id === "frost" && c.cost >= 4) p += 4;
        if (loc.id === "throne" && c.rarity === "SSR") p += 4;
      }
      total += Math.max(0, p);
    });
    if (loc.revealed && loc.id === "volcano" && list.length >= 3) total += 5;
    if (loc.revealed && loc.id === "starlight") total = Math.round(total * 1.5);
    return total;
  }

  function applyOnReveal(card, loc, side) {
    const allies = side === "player" ? loc.playerCards : loc.aiCards;
    const enemies = side === "player" ? loc.aiCards : loc.playerCards;
    if (card.ability.type === "buff_allies") {
      allies.forEach((a) => { if (a.uid !== card.uid) a.bonusPower += card.ability.val; });
    } else if (card.ability.type === "debuff_enemy") {
      enemies.forEach((e) => { e.bonusPower -= card.ability.val; });
    } else if (card.ability.type === "combo" && allies.length > 1) {
      card.bonusPower += card.ability.val;
    }
  }

  function playCardToLane(laneIdx) {
    if (!game || game.finished || !game.selectedCardUid) return;
    const loc = game.locations[laneIdx];
    if (!loc || loc.playerCards.length >= 4) {
      toast("เลนนี้เต็มแล้ว (สูงสุด 4 ใบ)!", "warn");
      return;
    }
    const idx = game.playerHand.findIndex((c) => c.uid === game.selectedCardUid);
    if (idx < 0) return;
    const card = game.playerHand[idx];
    if (card.cost > game.energy) {
      toast(`Energy ไม่พอ! ต้องใช้ ⚡${card.cost} (มี ⚡${game.energy})`, "warn");
      return;
    }
    game.energy -= card.cost;
    game.playerHand.splice(idx, 1);
    loc.playerCards.push(card);
    applyOnReveal(card, loc, "player");
    game.selectedCardUid = null;
    game.log = `🃏 ลง ${card.name} (⚡${card.cost} / 💪${card.basePower}) ที่ ${loc.revealed ? loc.name : `เลน ${laneIdx + 1}`}!`;
    playSfx("hit");
    renderSnap();
  }

  function triggerSnap() {
    if (!game || game.finished || game.playerSnapped) return;
    game.playerSnapped = true;
    game.cubes = Math.min(8, game.cubes * 2);
    game.log = `🫰 SNAP!! เดิมพันพุ่งเป็น ${game.cubes} CUBES!!`;
    playSfx("crit");
    toast(`🫰 SNAP! เดิมพัน ×2 เป็น ${game.cubes} Cubes!`, "success");
    renderSnap();
  }

  function runAiTurn() {
    let aiEnergy = game.turn;
    // AI plays highest cost affordable cards into best lanes
    const playable = [...game.aiHand].sort((a, b) => b.cost - a.cost);
    for (const c of playable) {
      if (c.cost <= aiEnergy) {
        const openLanes = [0, 1, 2].filter((i) => game.locations[i].aiCards.length < 4);
        if (!openLanes.length) break;
        // Prefer lane where AI is close to winning
        openLanes.sort((a, b) => {
          const diffA = Math.abs(getLanePower(game.locations[a], "player") - getLanePower(game.locations[a], "ai"));
          const diffB = Math.abs(getLanePower(game.locations[b], "player") - getLanePower(game.locations[b], "ai"));
          return diffA - diffB;
        });
        const laneIdx = openLanes[0];
        const handIdx = game.aiHand.findIndex((x) => x.uid === c.uid);
        if (handIdx >= 0) {
          game.aiHand.splice(handIdx, 1);
          game.locations[laneIdx].aiCards.push(c);
          applyOnReveal(c, game.locations[laneIdx], "ai");
          aiEnergy -= c.cost;
        }
      }
    }
    // AI occasionally snaps on Turn 4-5 if winning 2 lanes
    if (!game.aiSnapped && game.turn >= 4 && game.turn <= 5) {
      const aiWins = game.locations.filter((l) => getLanePower(l, "ai") > getLanePower(l, "player")).length;
      if (aiWins >= 2 && Math.random() < 0.45) {
        game.aiSnapped = true;
        game.cubes = Math.min(8, game.cubes * 2);
        toast(`🤖 คู่แข่งกด SNAP!! เดิมพันเป็น ${game.cubes} Cubes!`, "warn");
      }
    }
  }

  function endTurn() {
    if (!game || game.finished) return;
    runAiTurn();

    if (game.turn >= game.maxTurns) {
      finishMatch();
      return;
    }

    game.turn += 1;
    game.maxEnergy = game.turn;
    game.energy = game.turn;
    game.selectedCardUid = null;

    // Reveal location on Turn 2 & Turn 3
    if (game.turn <= 3 && game.locations[game.turn - 1]) {
      game.locations[game.turn - 1].revealed = true;
    }
    // Draw 1 card each
    if (game.playerDeck.length && game.playerHand.length < 7) {
      game.playerHand.push(game.playerDeck.shift());
    }
    if (game.aiDeck.length && game.aiHand.length < 7) {
      game.aiHand.push(game.aiDeck.shift());
    }

    game.log = `⚡ Turn ${game.turn}/6 — ได้รับ ⚡${game.energy} Energy!`;
    playSfx("flip");
    renderSnap();
  }

  function finishMatch() {
    game.finished = true;
    let pLanes = 0;
    let aiLanes = 0;
    let pTotal = 0;
    let aiTotal = 0;
    game.locations.forEach((l) => {
      const p = getLanePower(l, "player");
      const a = getLanePower(l, "ai");
      pTotal += p;
      aiTotal += a;
      if (p > a) pLanes += 1;
      else if (a > p) aiLanes += 1;
    });

    const won = pLanes > aiLanes || (pLanes === aiLanes && pTotal > aiTotal);
    const draw = pLanes === aiLanes && pTotal === aiTotal;

    if (won) {
      game.winner = "player";
      snapStats.wins += 1;
      snapStats.streak += 1;
      snapStats.cubes += game.cubes;
      const dust = game.cubes * 25;
      const tokens = game.cubes >= 4 ? 2 : 1;
      window.MyHavenGacha?.earnArcadeReward?.(tokens, dust, `⚡ Hero Snap! (+${game.cubes} Cubes)`);
      game.log = `🏆 VICTORY! ชนะ ${pLanes}-${aiLanes} เลน! รับ +${game.cubes} Cubes · +${dust} ✧ · +${tokens} ✦`;
      playSfx("win");
    } else if (draw) {
      game.winner = "draw";
      game.log = `🤝 เสมอ! (${pLanes}-${aiLanes} เลน · พลังรวม ${pTotal})`;
    } else {
      game.winner = "ai";
      snapStats.losses += 1;
      snapStats.streak = 0;
      snapStats.cubes = Math.max(0, snapStats.cubes - Math.floor(game.cubes / 2));
      game.log = `💥 DEFEAT! แพ้ ${pLanes}-${aiLanes} เลน — กดเล่นใหม่เพื่อแก้มือ!`;
      playSfx("lose");
    }
    storage.set(SNAP_STATS_KEY, snapStats);
    renderSnap();
  }

  function renderMiniSnapCard(c) {
    return `
      <div class="ps-board-card rarity-${c.rarity.toLowerCase()}" title="${escapeHtml(c.name)} — ${escapeHtml(c.ability.text)}">
        <div class="ps-bc-art" style="background:${escapeHtml(c.bg)};">
          ${window.MyHavenPetSvg?.renderPetSvg(c.petId, "none", c.stage, c.isShiny) || ""}
        </div>
        <span class="ps-bc-pwr">${Math.max(0, c.basePower + (c.bonusPower || 0))}</span>
      </div>
    `;
  }

  function renderDeckBuilder(host) {
    const allPool = (window.MyHavenGacha?.getAllCards?.() || []).filter((c) => c && c.petId);
    const ownedPool = allPool.filter((c) => (c.ownedCount || 0) > 0);
    const catalog = ownedPool.length >= 12 ? ownedPool : allPool;
    const selectedSet = new Set(customDeckIds);

    // Energy curve 1..6
    const curve = [0, 0, 0, 0, 0, 0];
    catalog.forEach((c) => {
      if (selectedSet.has(c.id)) {
        const st = getDeterministicCardStats(c);
        curve[Math.min(5, Math.max(0, st.cost - 1))] += 1;
      }
    });

    host.innerHTML = `
      <article class="bento-card ps-shell">
        <div class="ps-topbar">
          <div class="ps-title-grp">
            <strong>🃏 จัดเด็ค Hero Snap! (${customDeckIds.length}/12 ใบ)</strong>
            <span class="ps-stat-pill">${ownedPool.length >= 12 ? "ใช้การ์ดที่คุณสะสมไว้" : "ปลดล็อกโหมดทดลองใช้การ์ดทั้งหมด"}</span>
          </div>
          <div class="ps-actions-top">
            <button type="button" class="btn-pill btn-outline btn-sm" id="ps-db-auto">✨ จัดอัตโนมัติ</button>
            <button type="button" class="btn-pill btn-outline btn-sm" id="ps-db-clear">🗑️ ล้างเด็ค</button>
            <button type="button" class="btn-pill btn-gacha-gold btn-sm" id="ps-db-play">⚡ บันทึก &amp; ลงสนาม</button>
          </div>
        </div>

        <div class="ps-curve-bar">
          ${curve
            .map(
              (cnt, idx) => `
              <div class="ps-curve-col">
                <div class="ps-curve-track"><div class="ps-curve-fill" style="height:${Math.min(100, cnt * 25)}%;"></div></div>
                <small>⚡${idx + 1} (${cnt})</small>
              </div>
            `
            )
            .join("")}
        </div>

        <div class="ps-deck-grid">
          ${catalog
            .slice(0, 60)
            .map((c) => {
              const st = getDeterministicCardStats(c);
              const picked = selectedSet.has(c.id);
              return `
                <button type="button" class="ps-hand-card rarity-${(c.rarity || "n").toLowerCase()} ${picked ? "is-selected" : ""}" data-ps-pick="${escapeHtml(c.id)}">
                  <span class="ps-hc-cost">${st.cost}</span>
                  <span class="ps-hc-pwr">${st.basePower}</span>
                  <div class="ps-hc-art" style="background:${escapeHtml(c.bg || "#6366f1")};">
                    ${window.MyHavenPetSvg?.renderPetSvg(c.petId, c.acc || "none", c.stage || 1, Boolean(c.isShiny)) || ""}
                  </div>
                  <strong class="ps-hc-name">${escapeHtml(String(c.name || "").split("—")[0].trim())}</strong>
                  <small class="ps-hc-ab">${picked ? "✅ อยู่ในเด็ค" : "+ เลือกเข้าเด็ค"}</small>
                </button>
              `;
            })
            .join("")}
        </div>
      </article>
    `;

    host.querySelector("#ps-db-auto")?.addEventListener("click", () => {
      customDeckIds = [...catalog].sort(() => Math.random() - 0.5).slice(0, 12).map((c) => c.id);
      storage.set(SNAP_DECK_KEY, customDeckIds);
      renderSnap();
    });
    host.querySelector("#ps-db-clear")?.addEventListener("click", () => {
      customDeckIds = [];
      storage.set(SNAP_DECK_KEY, customDeckIds);
      renderSnap();
    });
    host.querySelector("#ps-db-play")?.addEventListener("click", () => {
      if (customDeckIds.length > 0 && customDeckIds.length < 12) {
        toast("กรุณาเลือกให้ครบ 12 ใบ (หรือกดจัดอัตโนมัติ)!", "warn");
        return;
      }
      storage.set(SNAP_DECK_KEY, customDeckIds);
      showDeckBuilder = false;
      startNewMatch();
    });
    host.querySelectorAll("[data-ps-pick]").forEach((btn) =>
      btn.addEventListener("click", () => {
        const id = btn.dataset.psPick;
        if (customDeckIds.includes(id)) {
          customDeckIds = customDeckIds.filter((x) => x !== id);
        } else {
          if (customDeckIds.length >= 12) {
            toast("เด็คเต็ม 12 ใบแล้ว! กดใบที่เลือกไว้เพื่อเอาออกก่อน", "warn");
            return;
          }
          customDeckIds.push(id);
        }
        storage.set(SNAP_DECK_KEY, customDeckIds);
        renderSnap();
      })
    );
  }

  function renderSnap() {
    const host = document.getElementById("arcade-panel-snap");
    if (!host) return;
    if (showDeckBuilder) {
      renderDeckBuilder(host);
      return;
    }
    if (!game) {
      startNewMatch();
      return;
    }

    host.innerHTML = `
      <article class="bento-card ps-shell">
        <div class="ps-topbar">
          <div class="ps-title-grp">
            <strong>⚡ PET SNAP!</strong>
            <span class="ps-cube-pill">🧊 ${game.cubes} CUBES</span>
            <span class="ps-stat-pill">🏆 ชนะ ${snapStats.wins} · 🧊 รวม ${snapStats.cubes}</span>
          </div>
          <div class="ps-actions-top">
            <button type="button" class="btn-pill btn-outline btn-sm" id="ps-deck-btn">🃏 จัดเด็ค (${customDeckIds.length === 12 ? "Custom" : "สุ่ม"})</button>
            <button type="button" class="btn-pill btn-gacha-gold btn-sm" id="ps-snap-btn" ${game.playerSnapped || game.finished ? "disabled" : ""}>
              ${game.playerSnapped ? "🫰 SNAPPED!" : "🫰 SNAP! (×2)"}
            </button>
            <button type="button" class="btn-pill btn-outline btn-sm" id="ps-new-btn">🔄 เกมใหม่</button>
          </div>
        </div>

        <div class="ps-log-strip">${escapeHtml(game.log)}</div>

        <!-- 3 Marvel Snap Lanes -->
        <div class="ps-lanes-grid">
          ${game.locations
            .map((loc, i) => {
              const pPwr = getLanePower(loc, "player");
              const aPwr = getLanePower(loc, "ai");
              const pWin = pPwr > aPwr;
              const aWin = aPwr > pPwr;
              const canDrop = Boolean(game.selectedCardUid && !game.finished && loc.playerCards.length < 4);
              return `
                <div class="ps-lane ${canDrop ? "is-droppable" : ""}" data-ps-lane="${i}">
                  <div class="ps-lane-side is-ai">
                    <div class="ps-lane-cards">${loc.aiCards.map(renderMiniSnapCard).join("")}</div>
                    <span class="ps-lane-score ${aWin ? "is-winning" : ""}">${aPwr}</span>
                  </div>

                  <div class="ps-location-banner" style="${loc.revealed ? `background:${loc.bg};` : ""}">
                    <strong>${loc.revealed ? escapeHtml(loc.name) : `❓ เปิดใน Turn ${i + 1}`}</strong>
                    <small>${loc.revealed ? escapeHtml(loc.desc) : "ยังไม่เปิดเผย"}</small>
                  </div>

                  <div class="ps-lane-side is-player">
                    <span class="ps-lane-score ${pWin ? "is-winning" : ""}">${pPwr}</span>
                    <div class="ps-lane-cards">${loc.playerCards.map(renderMiniSnapCard).join("")}</div>
                  </div>
                </div>
              `;
            })
            .join("")}
        </div>

        <!-- Player Hand + Energy + End Turn Bar -->
        <div class="ps-bottom-bar">
          <div class="ps-energy-orb">
            <span>⚡</span>
            <strong>${game.energy}</strong>
            <small>TURN ${game.turn}/${game.maxTurns}</small>
          </div>

          <div class="ps-hand-row">
            ${game.playerHand
              .map((c) => {
                const sel = game.selectedCardUid === c.uid;
                const afford = c.cost <= game.energy && !game.finished;
                return `
                  <button type="button" class="ps-hand-card rarity-${c.rarity.toLowerCase()} ${sel ? "is-selected" : ""} ${!afford ? "is-unaffordable" : ""}" data-ps-card="${c.uid}" ${!afford ? "disabled" : ""}>
                    <span class="ps-hc-cost">${c.cost}</span>
                    <span class="ps-hc-pwr">${c.basePower}</span>
                    <div class="ps-hc-art" style="background:${escapeHtml(c.bg)};">
                      ${window.MyHavenPetSvg?.renderPetSvg(c.petId, "none", c.stage, c.isShiny) || ""}
                    </div>
                    <strong class="ps-hc-name">${escapeHtml(c.name)}</strong>
                    <small class="ps-hc-ab">${escapeHtml(c.ability.text)}</small>
                  </button>
                `;
              })
              .join("")}
          </div>

          ${
            game.finished
              ? `<button type="button" class="btn-pill btn-gacha-gold ps-end-btn" id="ps-rematch-btn">⚡ เล่นตาต่อไป</button>`
              : `<button type="button" class="btn-pill btn-ink ps-end-btn" id="ps-end-btn">END TURN ${game.turn}/6 →</button>`
          }
        </div>
      </article>
    `;

    host.querySelector("#ps-deck-btn")?.addEventListener("click", () => {
      showDeckBuilder = true;
      renderSnap();
    });
    host.querySelector("#ps-snap-btn")?.addEventListener("click", triggerSnap);
    host.querySelector("#ps-new-btn")?.addEventListener("click", startNewMatch);
    host.querySelector("#ps-rematch-btn")?.addEventListener("click", startNewMatch);
    host.querySelector("#ps-end-btn")?.addEventListener("click", endTurn);
    host.querySelectorAll("[data-ps-card]").forEach((btn) =>
      btn.addEventListener("click", () => {
        const uid = btn.dataset.psCard;
        game.selectedCardUid = game.selectedCardUid === uid ? null : uid;
        renderSnap();
      })
    );
    host.querySelectorAll("[data-ps-lane]").forEach((el) =>
      el.addEventListener("click", () => playCardToLane(Number(el.dataset.psLane)))
    );
  }

  window.MyHavenPetSnap = {
    render: renderSnap,
    startNewMatch
  };
})();
