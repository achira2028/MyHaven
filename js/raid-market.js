/**
 * MyHaven — Daily World Raid Boss (Feature 8) & Stardust Card Stock Market (Feature 12)
 */
(function () {
  const { storage, escapeHtml, toast } = window.MyHaven;
  const FB = window.MyHavenFirebase || { isConfigured: false, db: null };

  function getDust() {
    return Math.max(0, Math.floor(Number(window.MyHavenGacha?.getStardust?.() ?? 0)));
  }

  function spendDust(amount, reason = "") {
    return Boolean(window.MyHavenGacha?.spendStardust?.(amount, reason, { silent: true }));
  }

  function addDust(amount, reason = "", sfx = false) {
    return Boolean(window.MyHavenGacha?.addStardust?.(amount, reason, { sfx, silent: !reason }));
  }

  function playSfx(type) {
    window.MyHavenCardGames?.playSfx?.(type);
  }

  function getTodayKey() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function getMyIdentity() {
    const user = FB?.auth?.currentUser;
    const profile = window.MyHavenGacha?.getProfileMeta?.() || {};
    const uid = user?.uid || storage.get("myhaven_player_id", "local_guest");
    const name = profile.displayName || user?.displayName || storage.get("myhaven_player_name", "Player");
    return { uid, name, isOnline: Boolean(user && FB?.isConfigured && FB?.db) };
  }

  /* =====================================================================
     FEATURE 8: DAILY WORLD RAID BOSS (SHARED RTDB + LOCAL FALLBACK)
     ===================================================================== */
  const RAID_LOCAL_KEY = "myhaven_raid_boss_local_v1";
  const RAID_USER_KEY = "myhaven_raid_user_state_v1";

  const RAID_BOSSES = [
    {
      name: "Neon Cyber Dragon",
      title: "มังกรไซเบอร์คลั่ง",
      icon: "🐉",
      maxHp: 50000,
      weakness: "Flame / Royal",
      accent: "#a855f7"
    },
    {
      name: "Eclipse Phantom Queen",
      title: "ราชินีเงาจันทรา",
      icon: "👑",
      maxHp: 60000,
      weakness: "Wave / Spark",
      accent: "#ec4899"
    },
    {
      name: "Crimson Star Leviathan",
      title: "จ้าวมหาสมุทรดาวแดง",
      icon: "🦖",
      maxHp: 55000,
      weakness: "Noir / Flame",
      accent: "#f59e0b"
    }
  ];

  const RAID_MILESTONES = [
    { pct: 25, label: "ลดเลือด 25%", dust: 35, tokens: 0 },
    { pct: 50, label: "ลดเลือด 50%", dust: 60, tokens: 1 },
    { pct: 75, label: "ลดเลือด 75%", dust: 90, tokens: 1 },
    { pct: 100, label: "พิชิตบอส 100%", dust: 180, tokens: 2 }
  ];

  function getTodayBossTemplate() {
    const key = getTodayKey();
    let hash = 0;
    for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) | 0;
    return RAID_BOSSES[Math.abs(hash) % RAID_BOSSES.length];
  }

  function getUserRaidState() {
    const key = getTodayKey();
    const saved = storage.get(RAID_USER_KEY, null);
    if (saved && saved.date === key) return saved;
    const fresh = { date: key, freeAttacksLeft: 3, claimedMilestones: [], lastDamage: 0 };
    storage.set(RAID_USER_KEY, fresh);
    return fresh;
  }

  function saveUserRaidState(st) {
    storage.set(RAID_USER_KEY, st);
  }

  function getTopRaidTeam() {
    const all = window.MyHavenGacha?.getAllCards?.() || [];
    const owned = all.filter((c) => (c.ownedCount || 0) > 0);
    const pool = owned.length > 0 ? owned : all.slice(0, 5);

    const scored = pool.map((card) => {
      const pwrObj = window.MyHavenGacha?.getCardPower?.(card);
      const basePwr = pwrObj?.total || (window.MyHavenCardGames?.getCardCombatStats?.(card, true)?.power || 400);
      const foilMult = window.MyHavenHoloFoil?.getCardSkinPowerMult?.(card.id) || 1.0;
      const effectivePower = Math.round(basePwr * foilMult);
      return { card, effectivePower, stars: pwrObj?.stars || 1, foil: window.MyHavenHoloFoil?.getCardSkin?.(card.id) };
    });

    scored.sort((a, b) => b.effectivePower - a.effectivePower);
    return scored.slice(0, 5);
  }

  let raidData = null;
  let raidRef = null;
  let raidListener = null;
  let raidAttacking = false;
  let raidHitFlash = false;

  function createInitialRaidDoc() {
    const tpl = getTodayBossTemplate();
    return {
      date: getTodayKey(),
      name: tpl.name,
      title: tpl.title,
      icon: tpl.icon,
      maxHp: tpl.maxHp,
      hp: tpl.maxHp,
      totalHits: 0,
      contributors: {},
      logs: [`🦖 ${tpl.name} ปรากฏตัวแล้ว! รวมพลังการ์ดฮีโร่ช่วยกันโค่นบอสประจำวัน!`]
    };
  }

  function loadLocalRaidDoc() {
    const key = getTodayKey();
    const saved = storage.get(RAID_LOCAL_KEY, null);
    if (saved && saved.date === key) return saved;
    const fresh = createInitialRaidDoc();
    storage.set(RAID_LOCAL_KEY, fresh);
    return fresh;
  }

  function attachRaidListener() {
    const { isOnline } = getMyIdentity();
    if (!isOnline) {
      raidData = loadLocalRaidDoc();
      return;
    }
    const path = `raidBoss/${getTodayKey()}`;
    if (raidRef && raidRef.toString().endsWith(path)) return;
    detachRaidListener();

    raidRef = FB.db.ref(path);
    raidListener = (snap) => {
      const val = snap.val();
      if (!val) {
        const init = createInitialRaidDoc();
        raidRef.set(init).catch(() => {});
        raidData = init;
      } else {
        raidData = val;
      }
      if (document.getElementById("arcade-panel-raid")?.classList.contains("is-active")) {
        renderRaidBoss();
      }
    };
    raidRef.on("value", raidListener, () => {
      raidData = loadLocalRaidDoc();
      renderRaidBoss();
    });
  }

  function detachRaidListener() {
    if (raidRef && raidListener) {
      raidRef.off("value", raidListener);
    }
    raidRef = null;
    raidListener = null;
  }

  async function attackRaidBoss(useExtraDust = false) {
    if (raidAttacking) return;
    const userSt = getUserRaidState();
    const doc = raidData || loadLocalRaidDoc();
    if ((doc.hp || 0) <= 0) {
      toast("🎉 บอสวันนี้ถูกพิชิตแล้ว! กดรับกล่องรางวัลด้านล่างได้เลย", "success");
      return;
    }

    if (userSt.freeAttacksLeft <= 0) {
      if (!useExtraDust) {
        toast("สิทธิ์ตีฟรีวันนี้หมดแล้ว — กดปุ่มตีเพิ่มด้วย 20 ✧ ได้เลย!", "warn");
        return;
      }
      if (!spendDust(20, "ตี Raid Boss เพิ่ม")) return;
    }

    raidAttacking = true;
    const team = getTopRaidTeam();
    const teamPower = team.reduce((acc, t) => acc + t.effectivePower, 0);
    const isCrit = Math.random() < 0.28;
    const variance = 0.92 + Math.random() * 0.22;
    const dmg = Math.max(250, Math.round(teamPower * 0.65 * variance * (isCrit ? 1.55 : 1)));

    const { uid, name, isOnline } = getMyIdentity();
    const logLine = `${isCrit ? "💥 CRIT! " : "⚔️ "}${name} โจมตีทำดาเมจ ${dmg.toLocaleString()} HP!`;

    if (userSt.freeAttacksLeft > 0) userSt.freeAttacksLeft -= 1;
    userSt.lastDamage = dmg;
    saveUserRaidState(userSt);

    if (isOnline && raidRef) {
      try {
        await raidRef.transaction((cur) => {
          const next = cur && cur.date === getTodayKey() ? { ...cur } : createInitialRaidDoc();
          next.hp = Math.max(0, (Number(next.hp) || 0) - dmg);
          next.totalHits = (Number(next.totalHits) || 0) + 1;
          next.contributors = next.contributors ? { ...next.contributors } : {};
          const prev = next.contributors[uid] || { name, damage: 0, hits: 0 };
          next.contributors[uid] = {
            name,
            damage: (Number(prev.damage) || 0) + dmg,
            hits: (Number(prev.hits) || 0) + 1
          };
          const prevLogs = Array.isArray(next.logs) ? next.logs : [];
          next.logs = [logLine, ...prevLogs].slice(0, 8);
          return next;
        });
      } catch {
        // fallback local update
      }
    } else {
      const next = loadLocalRaidDoc();
      next.hp = Math.max(0, next.hp - dmg);
      next.totalHits = (next.totalHits || 0) + 1;
      next.contributors = next.contributors || {};
      const prev = next.contributors[uid] || { name, damage: 0, hits: 0 };
      next.contributors[uid] = { name, damage: prev.damage + dmg, hits: prev.hits + 1 };
      next.logs = [logLine, ...(next.logs || [])].slice(0, 8);
      storage.set(RAID_LOCAL_KEY, next);
      raidData = next;
    }

    // Immediate participation stardust reward
    const hitDust = isCrit ? 18 : 12;
    addDust(hitDust, "", false);
    playSfx(isCrit ? "crit" : "hit");
    toast(`${isCrit ? "💥 CRITICAL! " : "⚔️ "}ทำดาเมจ ${dmg.toLocaleString()} HP! (+${hitDust} ✧)`, "success");

    raidHitFlash = true;
    raidAttacking = false;
    renderRaidBoss();
    setTimeout(() => {
      raidHitFlash = false;
      const bossCard = document.querySelector(".rm-boss-hero");
      bossCard?.classList.remove("is-hit-flash");
    }, 350);
  }

  function claimRaidMilestone(pct) {
    const userSt = getUserRaidState();
    const doc = raidData || loadLocalRaidDoc();
    const { uid } = getMyIdentity();
    const myDmg = doc.contributors?.[uid]?.damage || 0;
    if (myDmg <= 0) {
      toast("ต้องร่วมโจมตีบอสอย่างน้อย 1 ครั้งก่อนถึงจะรับรางวัลได้!", "warn");
      return;
    }
    if (userSt.claimedMilestones.includes(pct)) return;

    const dealtPct = Math.round(((doc.maxHp - doc.hp) / Math.max(1, doc.maxHp)) * 100);
    if (dealtPct < pct) return;

    const m = RAID_MILESTONES.find((x) => x.pct === pct);
    if (!m) return;

    userSt.claimedMilestones.push(pct);
    saveUserRaidState(userSt);
    if (m.tokens > 0) {
      window.MyHavenGacha?.earnArcadeReward?.(m.tokens, m.dust, `Raid Boss (${m.label})`);
    } else {
      addDust(m.dust, `🎁 รางวัล Raid Boss (${m.label})`, "SR");
    }
    playSfx("win");
    renderRaidBoss();
  }

  function renderRaidBoss() {
    const host = document.getElementById("rm-raid-root");
    if (!host) return;
    attachRaidListener();

    const doc = raidData || loadLocalRaidDoc();
    const tpl = getTodayBossTemplate();
    const userSt = getUserRaidState();
    const team = getTopRaidTeam();
    const teamPower = team.reduce((acc, t) => acc + t.effectivePower, 0);
    const { uid, isOnline } = getMyIdentity();

    const hpPct = Math.max(0, Math.min(100, Math.round((doc.hp / Math.max(1, doc.maxHp)) * 100)));
    const dealtPct = 100 - hpPct;
    const isDefeated = doc.hp <= 0;
    const myContrib = doc.contributors?.[uid]?.damage || 0;

    const rankings = Object.entries(doc.contributors || {})
      .map(([id, v]) => ({ id, name: v.name || "Player", damage: Number(v.damage) || 0, hits: Number(v.hits) || 0 }))
      .sort((a, b) => b.damage - a.damage)
      .slice(0, 6);

    host.innerHTML = `
      <article class="bento-card cg-arena-card">
        <div class="cg-top-bar">
          <div class="card-title-group">
            <span class="card-badge badge-peach">${isOnline ? "🌐 LIVE WORLD BOSS" : "⚡ DAILY RAID BOSS"}</span>
            <h2 class="card-title">${tpl.icon} Daily Raid Boss — ${escapeHtml(doc.name)}</h2>
            <p class="view-subtitle" style="margin:2px 0 0;">ช่วยกันทั้งเซิร์ฟเวอร์โค่นบอสประจำวัน! ใช้พลังจาก 5 การ์ดที่แกร่งที่สุด (รวมดาว Limit Break + สกิน Holo Foil)</p>
          </div>
          <div class="cg-top-controls">
            <span class="cg-dust-wallet-pill">✧ ${getDust().toLocaleString()}</span>
            <span class="count-pill">⚔️ ตีฟรีเหลือ ${userSt.freeAttacksLeft}/3</span>
          </div>
        </div>

        <div class="rm-boss-hero ${raidHitFlash ? "is-hit-flash" : ""} ${isDefeated ? "is-defeated" : ""}" style="--boss-accent:${tpl.accent};">
          <div class="rm-boss-avatar">${isDefeated ? "💀" : tpl.icon}</div>
          <div class="rm-boss-info">
            <div class="rm-boss-title-row">
              <h3>${escapeHtml(doc.name)} <small>(${escapeHtml(doc.title || tpl.title)})</small></h3>
              <span class="count-pill">${isDefeated ? "🏆 DEFEATED!" : `HP ${doc.hp.toLocaleString()} / ${doc.maxHp.toLocaleString()}`}</span>
            </div>
            <div class="rm-hp-track">
              <div class="rm-hp-fill" style="width:${hpPct}%;"></div>
            </div>
            <div class="rm-boss-sub">
              <span>ดาเมจรวมแล้ว: <strong>${dealtPct}%</strong> (${doc.totalHits || 0} ครั้ง)</span>
              <span>ดาเมจของคุณ: <strong>${myContrib.toLocaleString()} HP</strong></span>
            </div>
          </div>
          <div class="rm-boss-cta">
            ${
              isDefeated
                ? `<span class="btn-pill btn-lime btn-sm">🏆 พิชิตแล้ววันนี้!</span>`
                : userSt.freeAttacksLeft > 0
                ? `<button type="button" class="btn-pill btn-gacha-gold sg-big-cta" id="rm-raid-attack-btn">⚔️ โจมตีบอส! (ฟรี ${userSt.freeAttacksLeft})</button>`
                : `<button type="button" class="btn-pill btn-gacha-violet sg-big-cta" id="rm-raid-extra-btn" ${getDust() < 20 ? "disabled" : ""}>🔥 โจมตีเพิ่ม (-20 ✧)</button>`
            }
          </div>
        </div>

        <!-- Milestone Chests -->
        <div class="rm-milestones">
          ${RAID_MILESTONES.map((m) => {
            const unlocked = dealtPct >= m.pct && myContrib > 0;
            const claimed = userSt.claimedMilestones.includes(m.pct);
            return `
              <button type="button" class="rm-chest-card ${claimed ? "is-claimed" : unlocked ? "is-ready" : ""}" data-raid-claim="${m.pct}" ${!unlocked || claimed ? "disabled" : ""}>
                <span class="rm-chest-ico">${claimed ? "✅" : unlocked ? "🎁" : "🔒"}</span>
                <strong>${m.label}</strong>
                <small>+${m.dust} ✧${m.tokens ? ` · +${m.tokens} ✦` : ""}</small>
              </button>
            `;
          }).join("")}
        </div>

        <!-- Player's Auto Top-5 Team -->
        <div class="rm-raid-grid">
          <div class="rm-panel-box">
            <div class="rm-panel-head">
              <strong>🌟 ทีมโจมตี 5 ใบแกร่งสุดของคุณ</strong>
              <span class="count-pill">⚡ พลังรวม ${teamPower.toLocaleString()}</span>
            </div>
            <div class="rm-team-strip">
              ${team
                .map(
                  (t) => `
                  <div class="rm-mini-card">
                    ${
                      t.card.petId && window.MyHavenPetSvg?.renderPetSvg
                        ? `<div class="gacha-pet-mini-thumb" style="background:${escapeHtml(t.card.bg || "#6366f1")};">${window.MyHavenPetSvg.renderPetSvg(t.card.petId, "none", t.card.stage || 1, Boolean(t.card.isShiny))}</div>`
                        : `<img src="${escapeHtml(t.card.image || "")}" alt="${escapeHtml(t.card.name)}" loading="lazy" decoding="async" />`
                    }
                    <span class="rm-mini-pwr">⚡${t.effectivePower}</span>
                    ${t.foil ? `<span class="rm-mini-foil">${t.foil === "gold" ? "👑" : "✨"}</span>` : ""}
                  </div>
                `
                )
                .join("")}
            </div>
          </div>

          <div class="rm-panel-box">
            <div class="rm-panel-head">
              <strong>🏆 อันดับดาเมจวันนี้</strong>
              <span class="quiet-meta">${rankings.length} ผู้กล้า</span>
            </div>
            <div class="rm-rank-list">
              ${
                rankings.length
                  ? rankings
                      .map(
                        (r, i) => `
                        <div class="rm-rank-row ${r.id === uid ? "is-me" : ""}">
                          <span>${i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `#${i + 1}`} ${escapeHtml(r.name)}</span>
                          <strong>${r.damage.toLocaleString()} HP</strong>
                        </div>
                      `
                      )
                      .join("")
                  : `<div class="quiet-meta">ยังไม่มีใครเริ่มโจมตี — เป็นคนแรกเลย!</div>`
              }
            </div>
          </div>
        </div>

        <div class="cg-log-box">
          ${(doc.logs || []).slice(0, 5).map((l) => `<div class="cg-log-line">• ${escapeHtml(l)}</div>`).join("")}
        </div>
      </article>
    `;

    host.querySelector("#rm-raid-attack-btn")?.addEventListener("click", () => attackRaidBoss(false));
    host.querySelector("#rm-raid-extra-btn")?.addEventListener("click", () => attackRaidBoss(true));
    host.querySelectorAll("[data-raid-claim]").forEach((btn) =>
      btn.addEventListener("click", () => claimRaidMilestone(Number(btn.dataset.raidClaim)))
    );
  }

  /* =====================================================================
     FEATURE 12: STARDUST CARD STOCK MARKET INDEX
     ===================================================================== */
  const STOCK_PORTFOLIO_KEY = "myhaven_stardust_stocks_v1";

  const STOCK_DEFS = [
    { symbol: "JENNIE", name: "Jennie Exclusive", icon: "🖤", base: 140, vol: 0.085 },
    { symbol: "KPOP", name: "K-Pop Idol Index", icon: "🎤", base: 95, vol: 0.065 },
    { symbol: "TPOP", name: "T-Pop Swimwear", icon: "🌴", base: 72, vol: 0.075 },
    { symbol: "SWIM", name: "Summer Swimwear", icon: "🌊", base: 84, vol: 0.07 },
    { symbol: "ANGEL", name: "Angel Luxe Fund", icon: "👼", base: 110, vol: 0.055 },
    { symbol: "NOIR", name: "Noir Glam Tech", icon: "🌙", base: 64, vol: 0.095 }
  ];

  const MARKET_NEWS = [
    { symbol: "JENNIE", text: "🔥 JENNIE ขึ้นเทรนด์โลก! นักสะสมแห่ซื้อดันราคาพุ่ง", delta: 0.14 },
    { symbol: "KPOP", text: "🎤 KPOP คัมแบ็กสเตจสุดปัง! ดัชนีฮีโร่บวกแรง", delta: 0.11 },
    { symbol: "TPOP", text: "🌴 TPOP ซัมเมอร์ไวรัล! ความต้องการการ์ดพุ่งสูง", delta: 0.13 },
    { symbol: "SWIM", text: "🌊 SWIM หน้าร้อนมาแรง! วอลุ่มซื้อขายทะลุเป้า", delta: 0.12 },
    { symbol: "ANGEL", text: "👼 ANGEL ปรับฐานเล็กน้อย นักลงทุนรอช้อนซื้อ", delta: -0.09 },
    { symbol: "NOIR", text: "🌙 NOIR ลิมิเต็ดหลุดตลาด! ราคาผันผวนหนัก", delta: 0.16 },
    { symbol: "JENNIE", text: "📉 แรงเทขายทำกำไรระยะสั้นในหุ้น JENNIE", delta: -0.1 },
    { symbol: "NOIR", text: "📉 นักเทรดเทขาย NOIR โยกเงินเข้ากลุ่ม KPOP", delta: -0.11 }
  ];

  let portfolio = storage.get(STOCK_PORTFOLIO_KEY, {});
  if (!portfolio || typeof portfolio !== "object") portfolio = {};

  let marketStocks = STOCK_DEFS.map((s) => {
    const history = [];
    let p = s.base;
    for (let i = 0; i < 16; i++) {
      p = Math.max(15, Math.round(p * (1 + (Math.random() - 0.49) * s.vol)));
      history.push(p);
    }
    return { ...s, price: p, prevPrice: history[history.length - 2] || p, history };
  });

  let latestNews = "📈 ตลาดหุ้นการ์ด Stardust เปิดทำการแล้ว! ราคาอัปเดตทุก 4 วินาที — ซื้อถูกขายแพงเก็งกำไรได้เลย";
  let stockTickTimer = null;

  function tickMarketPrices() {
    let newsHit = null;
    if (Math.random() < 0.28) {
      newsHit = MARKET_NEWS[Math.floor(Math.random() * MARKET_NEWS.length)];
      latestNews = newsHit.text;
    }

    marketStocks.forEach((s) => {
      s.prevPrice = s.price;
      const meanPull = (s.base - s.price) * 0.035;
      const randShock = (Math.random() - 0.5) * 2 * s.vol * s.price;
      const newsShock = newsHit && newsHit.symbol === s.symbol ? newsHit.delta * s.price : 0;
      const next = Math.max(15, Math.min(s.base * 3.5, Math.round(s.price + meanPull + randShock + newsShock)));
      s.price = next;
      s.history = [...s.history.slice(-17), next];
    });

    if (document.getElementById("arcade-panel-stocks")?.classList.contains("is-active")) {
      renderStockMarket();
    }
  }

  function ensureStockTicker() {
    if (stockTickTimer) return;
    stockTickTimer = setInterval(tickMarketPrices, 4000);
  }

  function buyStock(symbol, qty = 1) {
    const stock = marketStocks.find((s) => s.symbol === symbol);
    if (!stock) return;
    const cost = stock.price * qty;
    if (!spendDust(cost, `ซื้อหุ้น ${symbol} ×${qty}`)) return;

    const cur = portfolio[symbol] || { shares: 0, totalCost: 0 };
    cur.shares += qty;
    cur.totalCost += cost;
    portfolio[symbol] = cur;
    storage.set(STOCK_PORTFOLIO_KEY, portfolio);
    playSfx("flip");
    toast(`📈 ซื้อ ${symbol} ×${qty} ที่ราคา ${stock.price} ✧/หุ้น (-${cost.toLocaleString()} ✧)`, "success");
    renderStockMarket();
  }

  function sellStock(symbol, qty = 1) {
    const stock = marketStocks.find((s) => s.symbol === symbol);
    const cur = portfolio[symbol];
    if (!stock || !cur || cur.shares <= 0) return;

    const sellQty = Math.min(qty, cur.shares);
    const avgCost = cur.totalCost / cur.shares;
    const revenue = stock.price * sellQty;
    const profit = Math.round(revenue - avgCost * sellQty);

    cur.shares -= sellQty;
    cur.totalCost = Math.max(0, Math.round(cur.totalCost - avgCost * sellQty));
    if (cur.shares <= 0) delete portfolio[symbol];
    else portfolio[symbol] = cur;
    storage.set(STOCK_PORTFOLIO_KEY, portfolio);

    addDust(revenue, `ขายหุ้น ${symbol} ×${sellQty} (${profit >= 0 ? `+${profit}` : profit} ✧)`, profit > 0 ? "SR" : false);
    playSfx(profit >= 0 ? "win" : "guard");
    renderStockMarket();
  }

  function renderSparklineSvg(history, isUp) {
    const w = 140;
    const h = 42;
    const min = Math.min(...history);
    const max = Math.max(...history);
    const range = Math.max(1, max - min);
    const pts = history
      .map((v, i) => {
        const x = (i / Math.max(1, history.length - 1)) * w;
        const y = h - 4 - ((v - min) / range) * (h - 8);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");
    const stroke = isUp ? "#10b981" : "#ef4444";
    return `
      <svg class="rm-sparkline" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
        <polyline fill="none" stroke="${stroke}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" points="${pts}" />
      </svg>
    `;
  }

  function renderStockMarket() {
    const host = document.getElementById("rm-stocks-root");
    if (!host) return;
    ensureStockTicker();

    const bal = getDust();
    let totalValue = 0;
    let totalCost = 0;
    marketStocks.forEach((s) => {
      const pos = portfolio[s.symbol];
      if (pos && pos.shares > 0) {
        totalValue += pos.shares * s.price;
        totalCost += pos.totalCost;
      }
    });
    const totalPnl = Math.round(totalValue - totalCost);
    const pnlPct = totalCost > 0 ? ((totalPnl / totalCost) * 100).toFixed(1) : "0.0";

    host.innerHTML = `
      <article class="bento-card cg-arena-card">
        <div class="cg-top-bar">
          <div class="card-title-group">
            <span class="card-badge badge-lime">LIVE INDEX · 4s TICK</span>
            <h2 class="card-title">📈 Stardust Card Stock Market</h2>
            <p class="view-subtitle" style="margin:2px 0 0;">ซื้อถูกขายแพง! เก็งกำไรดัชนีคอลเลกชันการ์ดด้วย Stardust จริงแบบเรียลไทม์</p>
          </div>
          <div class="cg-top-controls">
            <span class="cg-dust-wallet-pill">✧ ${bal.toLocaleString()}</span>
            <span class="count-pill">พอร์ต: ${totalValue.toLocaleString()} ✧</span>
            <span class="cg-dust-net-pill ${totalPnl > 0 ? "is-profit" : totalPnl < 0 ? "is-loss" : ""}">
              P&amp;L ${totalPnl >= 0 ? "+" : ""}${totalPnl.toLocaleString()} ✧ (${pnlPct}%)
            </span>
          </div>
        </div>

        <div class="rm-news-ticker">${escapeHtml(latestNews)}</div>

        <div class="rm-stock-grid">
          ${marketStocks
            .map((s) => {
              const diff = s.price - s.prevPrice;
              const diffPct = s.prevPrice > 0 ? ((diff / s.prevPrice) * 100).toFixed(1) : "0.0";
              const isUp = diff >= 0;
              const pos = portfolio[s.symbol];
              const shares = pos?.shares || 0;
              const avg = shares > 0 ? Math.round(pos.totalCost / shares) : 0;
              const posPnl = shares > 0 ? Math.round(shares * s.price - pos.totalCost) : 0;

              return `
                <div class="rm-stock-card">
                  <div class="rm-stock-top">
                    <div>
                      <div class="rm-stock-sym">${s.icon} <strong>${s.symbol}</strong></div>
                      <small class="quiet-meta">${escapeHtml(s.name)}</small>
                    </div>
                    <div class="rm-stock-price-col">
                      <strong class="rm-stock-price">${s.price} ✧</strong>
                      <span class="rm-stock-chg ${isUp ? "is-up" : "is-down"}">${isUp ? "▲" : "▼"} ${Math.abs(Number(diffPct))}%</span>
                    </div>
                  </div>

                  ${renderSparklineSvg(s.history, isUp)}

                  <div class="rm-stock-holding">
                    ${
                      shares > 0
                        ? `<span>ถืออยู่ <strong>${shares}</strong> หุ้น (ทุน ${avg} ✧)</span>
                           <strong class="${posPnl >= 0 ? "is-up" : "is-down"}">${posPnl >= 0 ? "+" : ""}${posPnl} ✧</strong>`
                        : `<span class="quiet-meta">ยังไม่มีหุ้นนี้ในพอร์ต</span>`
                    }
                  </div>

                  <div class="rm-stock-actions">
                    <button type="button" class="btn-pill btn-gacha-lime btn-sm" data-stock-buy="${s.symbol}" data-qty="1" ${bal < s.price ? "disabled" : ""}>ซื้อ 1</button>
                    <button type="button" class="btn-pill btn-gacha-violet btn-sm" data-stock-buy="${s.symbol}" data-qty="5" ${bal < s.price * 5 ? "disabled" : ""}>ซื้อ 5</button>
                    <button type="button" class="btn-pill btn-outline btn-sm" data-stock-sell="${s.symbol}" data-qty="1" ${shares < 1 ? "disabled" : ""}>ขาย 1</button>
                    <button type="button" class="btn-pill btn-ghost btn-sm" data-stock-sell="${s.symbol}" data-qty="${shares}" ${shares < 1 ? "disabled" : ""}>ขายหมด</button>
                  </div>
                </div>
              `;
            })
            .join("")}
        </div>
      </article>
    `;

    host.querySelectorAll("[data-stock-buy]").forEach((b) =>
      b.addEventListener("click", () => buyStock(b.dataset.stockBuy, Number(b.dataset.qty)))
    );
    host.querySelectorAll("[data-stock-sell]").forEach((b) =>
      b.addEventListener("click", () => sellStock(b.dataset.stockSell, Number(b.dataset.qty)))
    );
  }

  window.addEventListener("beforeunload", () => {
    detachRaidListener();
    if (stockTickTimer) clearInterval(stockTickTimer);
  });

  window.MyHavenRaidMarket = {
    renderRaid: renderRaidBoss,
    renderStocks: renderStockMarket
  };
})();
