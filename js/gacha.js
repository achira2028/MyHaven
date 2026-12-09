/**
 * MyHaven — Photo Card Gacha & Collection Module
 * - Gacha Tokens (start with 5, +1 on To-Do done, +1 on Pomodoro Focus, +1 Daily Bonus)
 * - 8 Starter Photo Cards in assets/cards/ with automatic pastel rarity fallback (onerror)
 * - Weighted Pulls (N 50%, R 30%, SR 15%, SSR 5%), 1x & 5x pull with pack-opening reveal
 * - Collection Album (locked/blurred unowned, duplicate count badge, progress bar, full modal)
 * - Manage Pool (replace photo or add new card via compressed file upload or URL)
 * - Send card to MyHaven Chat + localStorage & Firebase RTDB sync
 */
(function () {
  const { storage, escapeHtml, toast, switchTab, icon } = window.MyHaven;
  const FB = window.MyHavenFirebase || { isConfigured: false, db: null };

  const STORAGE_KEY = "myhaven_gacha_state_v1";
  const SUBTAB_KEY = "myhaven_gacha_subtab";

  const RARITY_ORDER = ["SSR", "SR", "R", "N"];
  const RARITY_META = {
    SSR: { label: "SSR", rate: 5, weight: 5, title: "Super Super Rare" },
    SR: { label: "SR", rate: 15, weight: 15, title: "Super Rare" },
    R: { label: "R", rate: 30, weight: 30, title: "Rare" },
    N: { label: "N", rate: 50, weight: 50, title: "Normal" }
  };

  const DEFAULT_CARDS = [
    {
      id: "card-jennie-ssr",
      name: "Jennie — Chic & Aura",
      subtitle: "Spotlight Icon",
      rarity: "SSR",
      image: "assets/cards/jennie-ssr.jpg",
      isDefault: true
    },
    {
      id: "card-lisa-sr",
      name: "Lisa — Stage & Street",
      subtitle: "Electric Presence",
      rarity: "SR",
      image: "assets/cards/lisa-sr.jpg",
      isDefault: true
    },
    {
      id: "card-ryujin-sr",
      name: "Ryujin — Cool & Charisma",
      subtitle: "Effortless Edge",
      rarity: "SR",
      image: "assets/cards/ryujin-sr.jpg",
      isDefault: true
    },
    {
      id: "card-lia-r",
      name: "Lia — Sweet & Vocal",
      subtitle: "Velvet Melody",
      rarity: "R",
      image: "assets/cards/lia-r.jpg",
      isDefault: true
    },
    {
      id: "card-matcha-r",
      name: "Matcha Cafe Morning",
      subtitle: "Slow Morning Brew",
      rarity: "R",
      image: "assets/cards/matcha-r.jpg",
      isDefault: true
    },
    {
      id: "card-desk-n",
      name: "Cozy Desk Setup",
      subtitle: "Focus Corner",
      rarity: "N",
      image: "assets/cards/desk-n.jpg",
      isDefault: true
    },
    {
      id: "card-sunset-n",
      name: "Sunset Walk",
      subtitle: "Golden Hour Stroll",
      rarity: "N",
      image: "assets/cards/sunset-n.jpg",
      isDefault: true
    },
    {
      id: "card-lofi-n",
      name: "Midnight Lo-Fi",
      subtitle: "Late Night Beats",
      rarity: "N",
      image: "assets/cards/lofi-n.jpg",
      isDefault: true
    }
  ];

  function cloneDefaults() {
    return DEFAULT_CARDS.map((c) => ({ ...c }));
  }

  function getTodayKey() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function normalizeState(raw) {
    const base = raw && typeof raw === "object" ? raw : {};
    const cards = Array.isArray(base.cards) && base.cards.length > 0
      ? base.cards.filter((c) => c && c.id && c.name && RARITY_META[c.rarity])
      : cloneDefaults();

    return {
      tokens: typeof base.tokens === "number" && base.tokens >= 0 ? Math.floor(base.tokens) : 5,
      lastDailyClaim: typeof base.lastDailyClaim === "string" ? base.lastDailyClaim : null,
      cards,
      owned: base.owned && typeof base.owned === "object" ? { ...base.owned } : {},
      history: Array.isArray(base.history) ? base.history.slice(0, 40) : [],
      updatedAt: typeof base.updatedAt === "number" ? base.updatedAt : Date.now()
    };
  }

  let state = normalizeState(storage.get(STORAGE_KEY, null));
  let activeSubtab = storage.get(SUBTAB_KEY, "pull");
  if (!["pull", "album", "manage"].includes(activeSubtab)) activeSubtab = "pull";

  let albumFilter = "ALL";
  let lastPullResults = [];
  let isPullAnimating = false;
  let editingCardId = null;
  let newCardPendingImage = "";
  let firebaseSyncTimer = null;

  /* ==================== PERSISTENCE & FIREBASE SYNC ==================== */
  function syncToFirebase() {
    if (!FB || !FB.isConfigured || !FB.db) return;
    const user = FB.getCurrentUser ? FB.getCurrentUser() : null;
    if (!user || !user.uid) return;
    if (typeof FB.isAuthorizedUser === "function" && !FB.isAuthorizedUser(user)) return;

    clearTimeout(firebaseSyncTimer);
    firebaseSyncTimer = setTimeout(() => {
      try {
        FB.db.ref(`gacha/${user.uid}`).set({
          tokens: state.tokens,
          lastDailyClaim: state.lastDailyClaim || "",
          cards: state.cards,
          owned: state.owned,
          history: state.history.slice(0, 30),
          updatedAt: state.updatedAt
        }).catch(() => {});
      } catch {
        // localStorage remains source of truth offline
      }
    }, 350);
  }

  function loadFromFirebase(user) {
    if (!FB || !FB.isConfigured || !FB.db || !user || !user.uid) return;
    if (typeof FB.isAuthorizedUser === "function" && !FB.isAuthorizedUser(user)) return;

    FB.db
      .ref(`gacha/${user.uid}`)
      .once("value")
      .then((snap) => {
        const remote = snap.val();
        if (!remote) {
          syncToFirebase();
          return;
        }
        const normalized = normalizeState(remote);
        if (normalized.updatedAt > state.updatedAt) {
          state = normalized;
          storage.set(STORAGE_KEY, state);
          updateTopbarTokenBadge();
          renderGachaView();
        } else if (state.updatedAt > normalized.updatedAt) {
          syncToFirebase();
        }
      })
      .catch(() => {});
  }

  function saveState() {
    state.updatedAt = Date.now();
    storage.set(STORAGE_KEY, state);
    updateTopbarTokenBadge();
    syncToFirebase();
  }

  /* ==================== TOKEN SYSTEM ==================== */
  function updateTopbarTokenBadge(pop = false) {
    const countEl = document.getElementById("topbar-token-count");
    const pillBtn = document.getElementById("topbar-gacha-tokens");
    if (countEl) {
      countEl.textContent = String(state.tokens);
    }
    if (pillBtn && pop) {
      pillBtn.classList.remove("is-popping");
      void pillBtn.offsetWidth;
      pillBtn.classList.add("is-popping");
    }
  }

  function earnToken(reason = "", options = {}) {
    const amount = typeof options.amount === "number" && options.amount > 0 ? options.amount : 1;
    state.tokens += amount;
    saveState();
    updateTopbarTokenBadge(true);
    if (!options.silent) {
      const label = reason ? `${reason} ` : "";
      toast(`✦ ${label}ได้รับ +${amount} เหรียญกาชา (คงเหลือ ${state.tokens})`, "success");
    }
    if (document.getElementById("view-gacha")?.classList.contains("is-active")) {
      renderGachaView();
    } else {
      const inlineCount = document.getElementById("gacha-inline-token-count");
      if (inlineCount) inlineCount.textContent = String(state.tokens);
    }
  }

  function canClaimDailyBonus() {
    return state.lastDailyClaim !== getTodayKey();
  }

  function claimDailyBonus() {
    if (!canClaimDailyBonus()) {
      toast("วันนี้รับเหรียญโบนัสรายวันไปแล้วนะ กลับมาใหม่พรุ่งนี้ ✦");
      return;
    }
    state.lastDailyClaim = getTodayKey();
    state.tokens += 1;
    saveState();
    updateTopbarTokenBadge(true);
    toast("รับโบนัสรายวัน +1 เหรียญกาชาแล้ว! ✦", "success");
    renderGachaView();
  }

  /* ==================== WEIGHTED PULL ENGINE ==================== */
  function rollSingleCard() {
    const availableByRarity = {};
    RARITY_ORDER.forEach((r) => {
      availableByRarity[r] = state.cards.filter((c) => c.rarity === r);
    });

    const activeRarities = RARITY_ORDER.filter((r) => availableByRarity[r].length > 0);
    if (activeRarities.length === 0) return null;

    const totalWeight = activeRarities.reduce((sum, r) => sum + RARITY_META[r].weight, 0);
    let rand = Math.random() * totalWeight;
    let chosenRarity = activeRarities[activeRarities.length - 1];

    for (const r of activeRarities) {
      rand -= RARITY_META[r].weight;
      if (rand <= 0) {
        chosenRarity = r;
        break;
      }
    }

    const pool = availableByRarity[chosenRarity];
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function executePull(count) {
    if (isPullAnimating) return;
    if (state.cards.length === 0) {
      toast("ยังไม่มีการ์ดในตู้ ลองเพิ่มการ์ดในหน้าจัดการก่อนนะ", "warn");
      return;
    }
    if (state.tokens < count) {
      toast(`เหรียญไม่พอ (ต้องการ ${count} เหรียญ · มี ${state.tokens} เหรียญ) — ทำ To-Do หรือ Pomodoro เพื่อรับเพิ่ม!`, "warn");
      return;
    }

    state.tokens -= count;
    const pulls = [];
    for (let i = 0; i < count; i++) {
      const card = rollSingleCard();
      if (!card) continue;
      const prevCount = state.owned[card.id] || 0;
      state.owned[card.id] = prevCount + 1;
      const isNew = prevCount === 0;
      pulls.push({
        card,
        isNew,
        ownedCount: state.owned[card.id]
      });
      state.history.unshift({
        id: `pull_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`,
        cardId: card.id,
        name: card.name,
        rarity: card.rarity,
        isNew,
        pulledAt: new Date().toISOString()
      });
    }
    state.history = state.history.slice(0, 40);
    saveState();

    isPullAnimating = true;
    lastPullResults = [];
    renderGachaView();

    const highestRarity = pulls.some((p) => p.card.rarity === "SSR")
      ? "SSR"
      : pulls.some((p) => p.card.rarity === "SR")
        ? "SR"
        : pulls.some((p) => p.card.rarity === "R")
          ? "R"
          : "N";

    setTimeout(() => {
      isPullAnimating = false;
      lastPullResults = pulls;
      renderGachaView();
      if (highestRarity === "SSR") {
        toast("✨ JACKPOT!! คุณสุ่มได้การ์ดระดับ SSR!", "success");
      } else if (highestRarity === "SR") {
        toast("💜 ยินดีด้วย! สุ่มได้การ์ดระดับ SR!", "success");
      }
    }, 680);
  }

  /* ==================== IMAGE COMPRESSION HELPER ==================== */
  function compressImageFile(file, maxDim = 540, quality = 0.78) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith("image/")) {
        reject(new Error("กรุณาเลือกไฟล์รูปภาพ (.jpg, .png, .webp)"));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("อ่านไฟล์รูปไม่สำเร็จ"));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("ไม่สามารถโหลดรูปภาพนี้ได้"));
        img.onload = () => {
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            if (width >= height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, width, height);

          let dataUrl = "";
          try {
            dataUrl = canvas.toDataURL("image/webp", quality);
            if (!dataUrl.startsWith("data:image/webp")) {
              dataUrl = canvas.toDataURL("image/jpeg", quality);
            }
          } catch {
            dataUrl = canvas.toDataURL("image/jpeg", quality);
          }
          resolve(dataUrl);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  /* ==================== SHARE TO CHAT ==================== */
  function sendCardToChat(cardId) {
    const card = state.cards.find((c) => c.id === cardId);
    if (!card) return;

    if (window.MyHavenHangout && typeof window.MyHavenHangout.sendGachaCardToChat === "function") {
      window.MyHavenHangout.sendGachaCardToChat({
        id: card.id,
        name: card.name,
        subtitle: card.subtitle || "",
        rarity: card.rarity,
        image: card.image,
        ownedCount: state.owned[card.id] || 1
      });
    } else {
      toast("ไม่พบโมดูลห้องแชท", "warn");
    }
  }

  /* ==================== CARD ART MARKUP (WITH ONERROR FALLBACK) ==================== */
  function renderCardArtHtml(card, locked = false) {
    const rLower = (card.rarity || "N").toLowerCase();
    const safeImg = escapeHtml(card.image || "");
    const safeName = escapeHtml(card.name || "Photo Card");
    const safeSub = escapeHtml(card.subtitle || "");

    return `
      <div class="gacha-art-frame rarity-${rLower} ${locked ? "is-locked" : ""} ${!safeImg ? "is-fallback" : ""}">
        <div class="gacha-card-fallback rarity-${rLower}" aria-hidden="true">
          <span class="gacha-fb-sparkle">✦</span>
          <span class="gacha-fb-rarity">${escapeHtml(card.rarity)}</span>
          <strong class="gacha-fb-title">${safeName}</strong>
          ${safeSub ? `<span class="gacha-fb-sub">${safeSub}</span>` : ""}
        </div>
        ${
          safeImg
            ? `<img
                src="${safeImg}"
                alt="${safeName}"
                class="gacha-card-img"
                loading="lazy"
                onerror="this.classList.add('is-broken');this.parentElement.classList.add('is-fallback');"
              />`
            : ""
        }
        ${locked ? `<div class="gacha-lock-overlay"><span class="gacha-lock-pill">🔒 ล็อกอยู่</span></div>` : ""}
        <span class="gacha-rarity-badge rarity-${rLower}">${escapeHtml(card.rarity)}</span>
      </div>
    `;
  }

  /* ==================== FULLSCREEN CARD PREVIEW MODAL ==================== */
  function openCardModal(cardId) {
    const card = state.cards.find((c) => c.id === cardId);
    const modal = document.getElementById("gacha-card-modal");
    if (!card || !modal) return;

    const count = state.owned[card.id] || 0;
    const rLower = card.rarity.toLowerCase();

    modal.innerHTML = `
      <div class="modal-card gacha-preview-modal rarity-${rLower}" role="dialog" aria-modal="true" aria-label="${escapeHtml(card.name)}">
        <div class="gacha-preview-head">
          <span class="gacha-rarity-badge rarity-${rLower}" style="position:static;">${escapeHtml(card.rarity)} · ${escapeHtml(RARITY_META[card.rarity]?.title || "")}</span>
          <button type="button" class="icon-del-btn" id="gacha-modal-close" title="ปิด">✕</button>
        </div>

        <div class="gacha-preview-stage">
          ${renderCardArtHtml(card, false)}
        </div>

        <div class="gacha-preview-info">
          <h3 class="gacha-preview-name">${escapeHtml(card.name)}</h3>
          ${card.subtitle ? `<p class="gacha-preview-sub">${escapeHtml(card.subtitle)}</p>` : ""}
          <div class="gacha-preview-meta">
            <span class="count-pill">ครอบครองแล้ว ×${count}</span>
            <span class="count-pill">เรตสุ่ม ${RARITY_META[card.rarity]?.rate || 0}%</span>
          </div>
        </div>

        <div class="gacha-preview-actions">
          <button type="button" class="btn-pill btn-violet" id="gacha-modal-share-btn" style="flex:1;">ส่งเข้าแชท 💬</button>
          <button type="button" class="btn-pill btn-ghost" id="gacha-modal-done-btn">ปิด</button>
        </div>
      </div>
    `;

    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");

    const close = () => {
      modal.classList.remove("is-open");
      modal.setAttribute("aria-hidden", "true");
    };

    modal.querySelector("#gacha-modal-close")?.addEventListener("click", close);
    modal.querySelector("#gacha-modal-done-btn")?.addEventListener("click", close);
    modal.querySelector("#gacha-modal-share-btn")?.addEventListener("click", () => {
      close();
      sendCardToChat(card.id);
    });
    modal.onclick = (e) => {
      if (e.target === modal) close();
    };
  }

  /* ==================== SUBTAB 1: PULL MACHINE ==================== */
  function renderPullPanel() {
    const dailyReady = canClaimDailyBonus();
    const totalOwnedUnique = state.cards.filter((c) => (state.owned[c.id] || 0) > 0).length;

    let stageContent = "";
    if (isPullAnimating) {
      stageContent = `
        <div class="gacha-opening-stage">
          <div class="gacha-pack-capsule is-opening">
            <span class="gacha-pack-star">✦</span>
            <span class="gacha-pack-label">MYHAVEN PACK</span>
          </div>
          <p class="gacha-opening-text">กำลังเปิดซองการ์ด...</p>
        </div>
      `;
    } else if (lastPullResults.length > 0) {
      const isSingle = lastPullResults.length === 1;
      stageContent = `
        <div class="gacha-results-grid ${isSingle ? "is-single" : "is-multi"}">
          ${lastPullResults
            .map((res, idx) => {
              const rLower = res.card.rarity.toLowerCase();
              return `
                <article class="gacha-result-card rarity-${rLower}" style="animation-delay:${idx * 90}ms;">
                  <div class="gacha-card-click" data-gacha-preview="${escapeHtml(res.card.id)}" title="คลิกเพื่อดูการ์ดเต็มใบ">
                    ${renderCardArtHtml(res.card, false)}
                    ${res.isNew ? `<span class="gacha-new-badge">NEW</span>` : `<span class="gacha-dup-badge">×${res.ownedCount}</span>`}
                  </div>
                  <div class="gacha-card-foot">
                    <div class="gacha-card-name">${escapeHtml(res.card.name)}</div>
                    <button type="button" class="btn-pill btn-ghost btn-sm gacha-send-btn" data-gacha-share="${escapeHtml(res.card.id)}">
                      ส่งเข้าแชท
                    </button>
                  </div>
                </article>
              `;
            })
            .join("")}
        </div>
      `;
    } else {
      stageContent = `
        <div class="gacha-idle-stage">
          <div class="gacha-pack-capsule">
            <span class="gacha-pack-star">✦</span>
            <span class="gacha-pack-label">PHOTO CARD</span>
            <span class="gacha-pack-sub">SERIES 01</span>
          </div>
          <div class="gacha-idle-copy">
            <h3>พร้อมเปิดซองการ์ดแล้วหรือยัง?</h3>
            <p>สะสมการ์ดไอดอลและมุมโปรดสุดโคซี่ — รับเหรียญฟรีได้จาก To-Do List, Pomodoro และโบนัสรายวัน</p>
          </div>
        </div>
      `;
    }

    const historyHtml = state.history.length
      ? state.history
          .slice(0, 10)
          .map((h) => {
            const rLower = (h.rarity || "N").toLowerCase();
            return `
              <li class="gacha-history-item">
                <span class="gacha-rarity-chip rarity-${rLower}">${escapeHtml(h.rarity)}</span>
                <span class="gacha-history-name">${escapeHtml(h.name)}</span>
                ${h.isNew ? `<span class="gacha-history-new">NEW</span>` : ""}
              </li>
            `;
          })
          .join("")
      : `<li class="empty-state" style="padding:12px;">ยังไม่มีประวัติการสุ่ม ลองสุ่มใบแรกได้เลย!</li>`;

    return `
      <div class="gacha-pull-layout">
        <article class="bento-card gacha-machine-card">
          <div class="gacha-top-strip">
            <div class="gacha-token-wallet">
              <span class="gacha-wallet-coin">✦</span>
              <div>
                <div class="gacha-wallet-label">เหรียญสุ่มของคุณ</div>
                <div class="gacha-wallet-val"><span id="gacha-inline-token-count">${state.tokens}</span> เหรียญ</div>
              </div>
            </div>

            <div class="gacha-wallet-actions">
              <button
                type="button"
                class="btn-pill ${dailyReady ? "btn-gacha-lime" : "btn-ghost"} btn-sm"
                id="gacha-daily-btn"
                ${dailyReady ? "" : "disabled"}
              >
                ${dailyReady ? "🎁 รับโบนัสรายวัน (+1)" : "✓ รับโบนัสวันนี้แล้ว"}
              </button>
              <span class="count-pill">สะสม ${totalOwnedUnique} / ${state.cards.length} ใบ</span>
            </div>
          </div>

          <div class="gacha-rates-bar" aria-label="อัตราการสุ่ม">
            <span class="gacha-rate-pill rarity-ssr">SSR 5%</span>
            <span class="gacha-rate-pill rarity-sr">SR 15%</span>
            <span class="gacha-rate-pill rarity-r">R 30%</span>
            <span class="gacha-rate-pill rarity-n">N 50%</span>
          </div>

          <div class="gacha-stage-box">
            ${stageContent}
          </div>

          <div class="gacha-pull-buttons">
            <button
              type="button"
              class="btn-pill btn-gacha-violet gacha-pull-cta"
              id="gacha-pull-1"
              ${isPullAnimating ? "disabled" : ""}
            >
              ✦ สุ่ม 1 ครั้ง (1 เหรียญ)
            </button>
            <button
              type="button"
              class="btn-pill btn-gacha-peach gacha-pull-cta"
              id="gacha-pull-5"
              ${isPullAnimating ? "disabled" : ""}
            >
              ✦ สุ่ม 5 ครั้ง (5 เหรียญ)
            </button>
          </div>
        </article>

        <article class="bento-card gacha-side-card">
          <div class="card-header" style="margin-bottom:12px;">
            <div class="card-title-group">
              <span class="card-badge badge-violet">HOW TO EARN</span>
              <h2 class="card-title">วิธีรับเหรียญสุ่มฟรี</h2>
            </div>
          </div>
          <ul class="gacha-earn-list">
            <li><span class="gacha-earn-dot tone-sage">✓</span><span>ติ๊กงานใน <strong>To-Do List</strong> หน้า Home เสร็จ (+1 เหรียญ/งาน)</span></li>
            <li><span class="gacha-earn-dot tone-violet">⏱</span><span>จับเวลา <strong>Pomodoro Focus</strong> จบ 1 รอบ (+1 เหรียญ)</span></li>
            <li><span class="gacha-earn-dot tone-peach">★</span><span>กดรับ <strong>โบนัสรายวัน</strong> ได้วันละ 1 ครั้ง (+1 เหรียญ)</span></li>
          </ul>

          <div class="meal-subpanel" style="margin-top:18px;">
            <div class="subpanel-head">
              <h3>ประวัติการสุ่มล่าสุด</h3>
              <span class="quiet-meta">${state.history.length} ครั้ง</span>
            </div>
            <ul class="gacha-history-list">${historyHtml}</ul>
          </div>
        </article>
      </div>
    `;
  }

  /* ==================== SUBTAB 2: COLLECTION ALBUM ==================== */
  function renderAlbumPanel() {
    const totalCards = state.cards.length;
    const ownedUnique = state.cards.filter((c) => (state.owned[c.id] || 0) > 0).length;
    const pct = totalCards > 0 ? Math.round((ownedUnique / totalCards) * 100) : 0;

    const filtered = albumFilter === "ALL"
      ? state.cards
      : state.cards.filter((c) => c.rarity === albumFilter);

    const cardsHtml = filtered.length
      ? filtered
          .map((card) => {
            const count = state.owned[card.id] || 0;
            const owned = count > 0;
            const rLower = card.rarity.toLowerCase();
            return `
              <article class="gacha-album-card rarity-${rLower} ${owned ? "is-owned" : "is-unowned"}">
                <div class="gacha-card-click" ${owned ? `data-gacha-preview="${escapeHtml(card.id)}" title="คลิกเพื่อดูเต็มใบ"` : ""}>
                  ${renderCardArtHtml(card, !owned)}
                  ${owned && count > 1 ? `<span class="gacha-dup-badge">×${count}</span>` : ""}
                </div>
                <div class="gacha-album-meta">
                  <div class="gacha-card-name">${owned ? escapeHtml(card.name) : "??? (ยังไม่ปลดล็อก)"}</div>
                  <div class="gacha-album-subrow">
                    <span class="quiet-meta">${owned ? escapeHtml(card.subtitle || `มีแล้ว ${count} ใบ`) : `ระดับ ${escapeHtml(card.rarity)}`}</span>
                    ${
                      owned
                        ? `<button type="button" class="text-btn" data-gacha-share="${escapeHtml(card.id)}" title="ส่งเข้าแชท">ส่งเข้าแชท</button>`
                        : ""
                    }
                  </div>
                </div>
              </article>
            `;
          })
          .join("")
      : `<div class="empty-state" style="grid-column:1/-1;">ไม่มีการ์ดในหมวดความหายากนี้</div>`;

    return `
      <article class="bento-card" style="margin-bottom:20px;">
        <div class="gacha-album-head">
          <div>
            <h2 class="card-title" style="margin-bottom:4px;">สมุดสะสม Photo Card</h2>
            <p class="view-subtitle" style="margin:0;">สะสมครบ <strong>${ownedUnique} / ${totalCards}</strong> ใบ (${pct}%) — คลิกที่การ์ดที่ปลดล็อกแล้วเพื่อดูเต็มใบ</p>
          </div>
          <div class="gacha-filter-row" role="group" aria-label="กรองระดับความหายาก">
            ${["ALL", "SSR", "SR", "R", "N"]
              .map(
                (f) => `
                  <button type="button" class="pill-chip ${albumFilter === f ? "is-active" : ""}" data-album-filter="${f}">
                    ${f === "ALL" ? "ทั้งหมด" : f}
                  </button>
                `
              )
              .join("")}
          </div>
        </div>
        <div class="progress-bar-track" style="margin-top:14px;">
          <div class="progress-fill gacha-progress-fill" style="width:${pct}%;"></div>
        </div>
      </article>

      <div class="gacha-album-grid">${cardsHtml}</div>
    `;
  }

  /* ==================== SUBTAB 3: MANAGE POOL ==================== */
  function renderManagePanel() {
    const cardsListHtml = state.cards
      .map((card) => {
        const isEditing = editingCardId === card.id;
        const rLower = card.rarity.toLowerCase();
        return `
          <article class="bento-card gacha-manage-item">
            <div class="gacha-manage-row">
              <div class="gacha-manage-thumb">
                ${renderCardArtHtml(card, false)}
              </div>
              <div class="gacha-manage-info">
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <span class="gacha-rarity-chip rarity-${rLower}">${escapeHtml(card.rarity)}</span>
                  <strong>${escapeHtml(card.name)}</strong>
                </div>
                <div class="quiet-meta" style="margin-top:4px;">${escapeHtml(card.subtitle || "ไม่มีคำอธิบายย่อย")}</div>
                <div class="gacha-manage-actions">
                  <button type="button" class="btn-pill btn-ghost btn-sm" data-manage-edit="${escapeHtml(card.id)}">
                    ${isEditing ? "ปิดหน้าต่างแก้ไข" : "เปลี่ยนรูป"}
                  </button>
                  ${
                    !card.isDefault
                      ? `<button type="button" class="btn-pill btn-ghost btn-sm" data-manage-delete="${escapeHtml(card.id)}" style="color:var(--pink);">ลบการ์ด</button>`
                      : ""
                  }
                </div>
              </div>
            </div>

            ${
              isEditing
                ? `
                  <div class="gacha-edit-drawer">
                    <div class="gacha-edit-grid">
                      <div>
                        <label class="gacha-field-label">อัปโหลดรูปจากเครื่อง (บีบอัดอัตโนมัติ)</label>
                        <input type="file" accept="image/*" class="field-input" data-replace-file="${escapeHtml(card.id)}" />
                      </div>
                      <form class="gacha-url-form" data-replace-url-form="${escapeHtml(card.id)}">
                        <label class="gacha-field-label">หรือวางลิงก์ URL รูปภาพ</label>
                        <div style="display:flex;gap:8px;">
                          <input type="url" class="pill-input" placeholder="https://..." value="${card.image && !card.image.startsWith("data:") ? escapeHtml(card.image) : ""}" required />
                          <button type="submit" class="btn-pill btn-violet btn-sm">บันทึก URL</button>
                        </div>
                      </form>
                    </div>
                  </div>
                `
                : ""
            }
          </article>
        `;
      })
      .join("");

    return `
      <div class="gacha-manage-layout">
        <article class="bento-card">
          <div class="card-header" style="margin-bottom:14px;">
            <div class="card-title-group">
              <span class="card-badge badge-lime">ADD CARD</span>
              <h2 class="card-title">เพิ่มการ์ดใหม่เข้าตู้กาชา</h2>
            </div>
          </div>

          <form id="gacha-add-card-form" class="gacha-add-form">
            <div class="form-field">
              <label for="gacha-new-name">ชื่อการ์ด</label>
              <input id="gacha-new-name" class="field-input" type="text" placeholder="เช่น Winter — Snow Glow" maxlength="60" required />
            </div>

            <div class="gacha-form-2col">
              <div class="form-field">
                <label for="gacha-new-sub">คำโปรยสั้นๆ (ไม่บังคับ)</label>
                <input id="gacha-new-sub" class="field-input" type="text" placeholder="เช่น Special Edition" maxlength="40" />
              </div>
              <div class="form-field">
                <label for="gacha-new-rarity">ระดับความหายาก</label>
                <select id="gacha-new-rarity" class="pill-select">
                  <option value="N">N (50%)</option>
                  <option value="R">R (30%)</option>
                  <option value="SR">SR (15%)</option>
                  <option value="SSR">SSR (5%)</option>
                </select>
              </div>
            </div>

            <div class="form-field">
              <label for="gacha-new-file">อัปโหลดรูปจากเครื่อง (ย่อและบีบอัดอัตโนมัติ)</label>
              <input id="gacha-new-file" class="field-input" type="file" accept="image/*" />
              <div class="quiet-meta" id="gacha-new-file-status" style="margin-top:4px;">
                ${newCardPendingImage ? "✓ เตรียมรูปที่บีบอัดแล้วพร้อมบันทึก" : "รองรับ JPG, PNG, WebP"}
              </div>
            </div>

            <div class="form-field">
              <label for="gacha-new-url">หรือวางลิงก์ URL รูปภาพ</label>
              <input id="gacha-new-url" class="field-input" type="url" placeholder="https://example.com/photo.jpg" />
            </div>

            <button type="submit" class="btn-pill btn-gacha-violet btn-full">+ เพิ่มการ์ดเข้าตู้</button>
          </form>

          <div style="margin-top:16px;padding-top:14px;border-top:1px dashed var(--border-soft);display:flex;justify-content:space-between;align-items:center;gap:10px;">
            <span class="quiet-meta">มีทั้งหมด ${state.cards.length} ใบในตู้</span>
            <button type="button" class="text-btn" id="gacha-reset-defaults-btn">รีเซ็ตชุดการ์ดเริ่มต้น 8 ใบ</button>
          </div>
        </article>

        <div class="gacha-manage-list">
          ${cardsListHtml}
        </div>
      </div>
    `;
  }

  /* ==================== MAIN RENDER & EVENT BINDING ==================== */
  function renderGachaView() {
    const root = document.getElementById("gacha-root");
    if (!root) return;

    const panelHtml =
      activeSubtab === "album"
        ? renderAlbumPanel()
        : activeSubtab === "manage"
          ? renderManagePanel()
          : renderPullPanel();

    root.innerHTML = `
      <div class="view-header">
        <div>
          <h1 class="view-title">${icon("gacha", "is-lg")}Photo Card Gacha</h1>
          <p class="view-subtitle">สุ่มสะสมการ์ดรูปภาพ อวดเพื่อนลงแชท หรืออัปโหลดรูปเพิ่มเข้าตู้ได้เอง</p>
        </div>
        <div class="vault-subtabs" role="tablist" aria-label="แท็บย่อย Gacha">
          <button type="button" class="pill-chip ${activeSubtab === "pull" ? "is-active" : ""}" data-gacha-subtab="pull">ตู้สุ่ม</button>
          <button type="button" class="pill-chip ${activeSubtab === "album" ? "is-active" : ""}" data-gacha-subtab="album">สมุดสะสม</button>
          <button type="button" class="pill-chip ${activeSubtab === "manage" ? "is-active" : ""}" data-gacha-subtab="manage">จัดการตู้การ์ด</button>
        </div>
      </div>

      ${panelHtml}
    `;

    // Subtab switcher
    root.querySelectorAll("[data-gacha-subtab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeSubtab = btn.dataset.gachaSubtab;
        storage.set(SUBTAB_KEY, activeSubtab);
        renderGachaView();
      });
    });

    // Pull actions
    root.querySelector("#gacha-pull-1")?.addEventListener("click", () => executePull(1));
    root.querySelector("#gacha-pull-5")?.addEventListener("click", () => executePull(5));
    root.querySelector("#gacha-daily-btn")?.addEventListener("click", claimDailyBonus);

    // Card preview modal & Share to chat
    root.querySelectorAll("[data-gacha-preview]").forEach((el) => {
      el.addEventListener("click", () => openCardModal(el.dataset.gachaPreview));
    });
    root.querySelectorAll("[data-gacha-share]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        sendCardToChat(btn.dataset.gachaShare);
      });
    });

    // Album filter
    root.querySelectorAll("[data-album-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        albumFilter = btn.dataset.albumFilter;
        renderGachaView();
      });
    });

    // Manage: edit toggle
    root.querySelectorAll("[data-manage-edit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.manageEdit;
        editingCardId = editingCardId === id ? null : id;
        renderGachaView();
      });
    });

    // Manage: delete custom card
    root.querySelectorAll("[data-manage-delete]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.manageDelete;
        state.cards = state.cards.filter((c) => c.id !== id);
        if (editingCardId === id) editingCardId = null;
        saveState();
        toast("ลบการ์ดออกจากตู้แล้ว");
        renderGachaView();
      });
    });

    // Manage: replace image by file upload (compressed)
    root.querySelectorAll("[data-replace-file]").forEach((input) => {
      input.addEventListener("change", async () => {
        const file = input.files && input.files[0];
        if (!file) return;
        const id = input.dataset.replaceFile;
        try {
          const dataUrl = await compressImageFile(file);
          state.cards = state.cards.map((c) => (c.id === id ? { ...c, image: dataUrl } : c));
          editingCardId = null;
          saveState();
          toast("เปลี่ยนรูปการ์ดเรียบร้อยแล้ว ✨", "success");
          renderGachaView();
        } catch (err) {
          toast(err.message || "อัปโหลดรูปไม่สำเร็จ", "warn");
        }
      });
    });

    // Manage: replace image by URL
    root.querySelectorAll("[data-replace-url-form]").forEach((form) => {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const id = form.dataset.replaceUrlForm;
        const url = form.querySelector("input[type='url']")?.value.trim();
        if (!url) return;
        state.cards = state.cards.map((c) => (c.id === id ? { ...c, image: url } : c));
        editingCardId = null;
        saveState();
        toast("อัปเดตลิงก์รูปการ์ดแล้ว ✨", "success");
        renderGachaView();
      });
    });

    // Manage: new card file upload compression
    const newFileInput = root.querySelector("#gacha-new-file");
    const newFileStatus = root.querySelector("#gacha-new-file-status");
    newFileInput?.addEventListener("change", async () => {
      const file = newFileInput.files && newFileInput.files[0];
      if (!file) return;
      if (newFileStatus) newFileStatus.textContent = "กำลังบีบอัดรูปภาพ...";
      try {
        newCardPendingImage = await compressImageFile(file);
        if (newFileStatus) newFileStatus.textContent = "✓ บีบอัดรูปพร้อมใช้งานแล้ว";
      } catch (err) {
        newCardPendingImage = "";
        if (newFileStatus) newFileStatus.textContent = err.message || "โหลดรูปไม่สำเร็จ";
        toast(err.message || "โหลดรูปไม่สำเร็จ", "warn");
      }
    });

    // Manage: add new card submit
    root.querySelector("#gacha-add-card-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = root.querySelector("#gacha-new-name").value.trim();
      const subtitle = root.querySelector("#gacha-new-sub").value.trim();
      const rarity = root.querySelector("#gacha-new-rarity").value;
      const urlVal = root.querySelector("#gacha-new-url").value.trim();
      if (!name || !RARITY_META[rarity]) return;

      const image = newCardPendingImage || urlVal || "";
      state.cards.unshift({
        id: `card-custom-${Date.now()}`,
        name,
        subtitle,
        rarity,
        image,
        isDefault: false
      });
      newCardPendingImage = "";
      saveState();
      toast(`เพิ่มการ์ด "${name}" (${rarity}) เข้าตู้แล้ว ✨`, "success");
      renderGachaView();
    });

    // Manage: reset starter defaults
    root.querySelector("#gacha-reset-defaults-btn")?.addEventListener("click", () => {
      const customCards = state.cards.filter((c) => !c.isDefault);
      state.cards = [...cloneDefaults(), ...customCards];
      editingCardId = null;
      saveState();
      toast("รีเซ็ตรูปการ์ดเริ่มต้น 8 ใบกลับเป็นค่าตั้งต้นแล้ว", "success");
      renderGachaView();
    });
  }

  /* ==================== PUBLIC API & INIT ==================== */
  window.MyHavenGacha = {
    earnToken,
    getTokens: () => state.tokens,
    render: renderGachaView
  };

  document.addEventListener("DOMContentLoaded", () => {
    updateTopbarTokenBadge();
    renderGachaView();

    document.getElementById("topbar-gacha-tokens")?.addEventListener("click", () => {
      switchTab("gacha");
    });

    if (FB && typeof FB.onAuthStateChanged === "function") {
      FB.onAuthStateChanged((user) => {
        if (user) loadFromFirebase(user);
      });
    }
  });
})();
