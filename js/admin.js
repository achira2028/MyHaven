/**
 * MyHaven — Admin System, Global Config, Mailbox & Moderation
 * -----------------------------------------------------------
 * - Role & Bootstrap (admins/{uid}: true + Firebase RTDB rules)
 * - Global Announcement Banner (adminConfig/announcement)
 * - Event & Rate-Up Control (adminConfig/events)
 * - Global Redeem Codes & Claim Logs (adminConfig/globalCodes & codeClaims)
 * - User Directory, Role Management & Gift Mailbox (users/{uid}/gifts & globalGifts)
 * - Moderation for Chats, Watch Parties & Card Trades
 */
(function () {
  const { storage, escapeHtml, toast, switchTab } = window.MyHaven;
  const FB = window.MyHavenFirebase;

  const DISMISSED_ANN_KEY = "myhaven_dismissed_announcement_ts";
  const LOCAL_CLAIMED_GLOBAL_GIFTS_KEY = "myhaven_claimed_global_gifts_v1";
  const ADMIN_SUBTAB_KEY = "myhaven_admin_subtab";

  const DEFAULT_EVENT_CONFIG = {
    eventLabel: "",
    ssrRateBoost: 0,
    tokenMultiplier: 1,
    disabledBanners: {},
    updatedAt: 0
  };

  let currentUser = null;
  let adminsMap = {};
  let adminsLoaded = false;
  let announcement = null;
  let eventConfig = { ...DEFAULT_EVENT_CONFIG };
  let globalCodesMap = {};
  let codeClaimsMap = {};
  let usersMap = {};
  let personalGiftsMap = {};
  let globalGiftsMap = {};
  let claimedGlobalGiftsMap = storage.get(LOCAL_CLAIMED_GLOBAL_GIFTS_KEY, {});
  let modChats = {};
  let modWatchParties = {};
  let modTrades = {};
  let modLoading = false;

  let activeAdminSubtab = storage.get(ADMIN_SUBTAB_KEY, "overview");
  let codeCreateType = "bundle";
  let expandedClaimsCode = "";
  let giftTargetUid = "__ALL__";
  let conjureTargetUid = "__SELF__";
  let conjureCardSearch = "";

  // Active Firebase listener refs for clean teardown
  let activeListeners = [];
  let adminOnlyListenersAttached = false;

  function attachListener(ref, eventType, handler) {
    if (!ref) return;
    ref.on(eventType, handler);
    activeListeners.push({ ref, eventType, handler });
  }

  function detachAllListeners() {
    activeListeners.forEach(({ ref, eventType, handler }) => {
      try {
        ref.off(eventType, handler);
      } catch {
        // ignore
      }
    });
    activeListeners = [];
    adminOnlyListenersAttached = false;
  }

  function isConfiguredAdminUser(user) {
    if (!user || !FB || !FB.accessControl) return false;
    const { adminEmails = [], adminUids = [] } = FB.accessControl;
    const emailMatch = user.email && adminEmails.map((e) => String(e).toLowerCase()).includes(user.email.toLowerCase());
    const uidMatch = adminUids.includes(user.uid);
    return Boolean(emailMatch || uidMatch);
  }

  function isAdmin(user = currentUser) {
    if (!user) return false;
    if (adminsMap && adminsMap[user.uid] === true) return true;
    return isConfiguredAdminUser(user);
  }

  function hasAnyAdmin() {
    return Object.keys(adminsMap || {}).some((uid) => adminsMap[uid] === true);
  }

  function canBootstrapAdmin(user = currentUser) {
    return Boolean(FB && FB.isConfigured && user && adminsLoaded && !hasAnyAdmin());
  }

  function notifyAdminChange() {
    const adminFlag = isAdmin();
    document.querySelectorAll('.nav-pill[data-tab="admin"], .mob-nav-item[data-tab="admin"]').forEach((navBtn) => {
      if (adminFlag) {
        navBtn.removeAttribute("hidden");
        navBtn.style.display = navBtn.classList.contains("mob-nav-item") ? "flex" : "inline-flex";
      } else {
        navBtn.setAttribute("hidden", "");
        navBtn.style.display = "none";
      }
    });

    const adminSection = document.getElementById("view-admin");
    if (!adminFlag && adminSection && adminSection.classList.contains("is-active")) {
      switchTab("home");
    }

    window.dispatchEvent(
      new CustomEvent("myhaven:adminchange", {
        detail: { isAdmin: adminFlag, hasAnyAdmin: hasAnyAdmin() }
      })
    );

    if (adminFlag && adminSection && adminSection.classList.contains("is-active")) {
      renderAdminView();
    }
  }

  function notifyConfigChange() {
    window.dispatchEvent(
      new CustomEvent("myhaven:adminconfig", {
        detail: {
          eventConfig: getEventConfig(),
          globalCodesCount: Object.keys(globalCodesMap || {}).length
        }
      })
    );
  }

  async function bootstrapFirstAdmin() {
    if (!FB || !FB.db || !currentUser) {
      toast("กรุณาเข้าสู่ระบบ Firebase ก่อนตั้งค่าแอดมิน", "warn");
      return false;
    }
    if (hasAnyAdmin()) {
      toast("ระบบมีแอดมินอยู่แล้ว กรุณาให้แอดมินปัจจุบันเพิ่มสิทธิ์ให้คุณ", "warn");
      return false;
    }
    try {
      await FB.getAdminsRef(currentUser.uid).set(true);
      await syncUserProfile();
      toast("ตั้งค่าบัญชีของคุณเป็น Admin คนแรกสำเร็จ! 🛡️", "success");
      return true;
    } catch (err) {
      toast(`ไม่สามารถตั้งค่า Admin ได้: ${err?.message || "Permission denied"} (อย่าลืม Deploy database.rules.json)`, "warn");
      return false;
    }
  }

  async function setAdminRole(targetUid, grant) {
    if (!isAdmin()) {
      toast("เฉพาะแอดมินเท่านั้นที่จัดการสิทธิ์ได้", "warn");
      return false;
    }
    if (!targetUid || !FB || !FB.db) return false;
    const activeAdmins = Object.keys(adminsMap || {}).filter((uid) => adminsMap[uid] === true);
    if (!grant && activeAdmins.length <= 1 && activeAdmins.includes(targetUid)) {
      toast("ไม่สามารถปลดแอดมินคนสุดท้ายของระบบได้", "warn");
      return false;
    }
    try {
      if (grant) {
        await FB.getAdminsRef(targetUid).set(true);
        toast("เพิ่มสิทธิ์แอดมินเรียบร้อยแล้ว 🛡️", "success");
      } else {
        await FB.getAdminsRef(targetUid).remove();
        toast("ปลดสิทธิ์แอดมินแล้ว");
      }
      return true;
    } catch (err) {
      toast(`อัปเดตสิทธิ์ไม่สำเร็จ: ${err?.message || err}`, "warn");
      return false;
    }
  }

  async function syncUserProfile(extra = {}) {
    if (!FB || !FB.db || !currentUser) return;
    const gacha = window.MyHavenGacha;
    const allCards = gacha && typeof gacha.getAllCards === "function" ? gacha.getAllCards() : [];
    const ownedCount = allCards.filter((c) => (c.ownedCount || 0) > 0).length;
    const profilePayload = {
      uid: currentUser.uid,
      displayName: currentUser.displayName || (currentUser.email ? currentUser.email.split("@")[0] : "Guest"),
      email: currentUser.email || "",
      isAnonymous: Boolean(currentUser.isAnonymous),
      tokens: gacha && typeof gacha.getTokens === "function" ? gacha.getTokens() : 0,
      stardust: gacha && typeof gacha.getStardust === "function" ? gacha.getStardust() : 0,
      ownedUniqueCards: ownedCount,
      lastSeen: Date.now(),
      ...extra
    };
    try {
      await FB.getUserRef(currentUser.uid, "profile").update(profilePayload);
    } catch {
      // silent if rules not deployed yet
    }
  }

  /* ==================== ANNOUNCEMENT BANNER ==================== */
  function renderAnnouncementBanner() {
    const bar = document.getElementById("global-announcement-bar");
    if (!bar) return;

    if (!announcement || !announcement.enabled || !String(announcement.text || "").trim()) {
      bar.hidden = true;
      bar.innerHTML = "";
      return;
    }

    const dismissedTs = Number(storage.get(DISMISSED_ANN_KEY, 0));
    const annTs = Number(announcement.updatedAt || 1);
    if (dismissedTs && dismissedTs === annTs) {
      bar.hidden = true;
      bar.innerHTML = "";
      return;
    }

    const tone = ["info", "event", "warn"].includes(announcement.tone) ? announcement.tone : "info";
    const iconTxt = tone === "event" ? "✨" : tone === "warn" ? "⚠️" : "📣";

    bar.hidden = false;
    bar.className = `global-announcement-bar is-${tone}`;
    bar.innerHTML = `
      <div class="global-announcement-inner">
        <span class="global-announcement-icon" aria-hidden="true">${iconTxt}</span>
        <span class="global-announcement-text">${escapeHtml(announcement.text)}</span>
        <button type="button" class="global-announcement-close" id="dismiss-announcement-btn" title="ซ่อนประกาศนี้" aria-label="ซ่อนประกาศนี้">✕</button>
      </div>
    `;

    bar.querySelector("#dismiss-announcement-btn")?.addEventListener("click", () => {
      storage.set(DISMISSED_ANN_KEY, annTs);
      bar.hidden = true;
    });
  }

  /* ==================== GLOBAL CONFIG GETTERS ==================== */
  function getEventConfig() {
    const raw = eventConfig || DEFAULT_EVENT_CONFIG;
    return {
      eventLabel: String(raw.eventLabel || "").trim(),
      ssrRateBoost: Math.max(0, Math.min(40, Number(raw.ssrRateBoost) || 0)),
      tokenMultiplier: Math.max(1, Math.min(5, Math.floor(Number(raw.tokenMultiplier) || 1))),
      disabledBanners: raw.disabledBanners && typeof raw.disabledBanners === "object" ? { ...raw.disabledBanners } : {},
      updatedAt: Number(raw.updatedAt) || 0
    };
  }

  function getGlobalCodes() {
    return Object.values(globalCodesMap || {})
      .filter((c) => c && c.code && c.active !== false)
      .map((c) => ({
        code: String(c.code).toUpperCase(),
        label: c.label || "",
        type: c.type || "stardust",
        amount: Math.max(0, Math.floor(Number(c.amount) || 0)),
        tokens: Math.max(0, Math.floor(Number(c.tokens) || 0)),
        stardust: Math.max(0, Math.floor(Number(c.stardust) || 0)),
        cardRarity: c.cardRarity || "R",
        cardId: c.cardId || "",
        maxUses: c.maxUses === 0 ? 0 : Math.max(1, Math.floor(Number(c.maxUses) || 1)),
        globalMaxUses: Math.max(0, Math.floor(Number(c.globalMaxUses) || 0)),
        usedCount: Math.max(0, Math.floor(Number(c.usedCount) || 0)),
        expiresAt: c.expiresAt || "",
        isBuiltin: false,
        isGlobal: true
      }));
  }

  async function recordGlobalCodeClaim(codeKey) {
    if (!FB || !FB.db || !currentUser || !codeKey) return;
    const key = String(codeKey).trim().toUpperCase();
    try {
      const countRef = FB.getAdminConfigRef(`globalCodes/${key}/usedCount`);
      if (countRef) {
        await countRef.transaction((cur) => (Number(cur) || 0) + 1);
      }
      const claimRef = FB.getAdminConfigRef(`codeClaims/${key}/${currentUser.uid}`);
      if (claimRef) {
        const snap = await claimRef.once("value");
        const prev = snap.val() || {};
        await claimRef.set({
          uid: currentUser.uid,
          displayName: currentUser.displayName || (currentUser.email ? currentUser.email.split("@")[0] : "Guest"),
          email: currentUser.email || "",
          count: (Number(prev.count) || 0) + 1,
          lastClaimedAt: Date.now()
        });
      }
    } catch {
      // ignore if offline or rules not deployed
    }
  }

  /* ==================== PLAYER MAILBOX (GIFTS) ==================== */
  function getAllMailboxGifts() {
    const list = [];
    Object.values(personalGiftsMap || {}).forEach((g) => {
      if (!g || !g.id) return;
      list.push({
        ...g,
        scope: "personal",
        isClaimed: Boolean(g.claimed)
      });
    });

    Object.values(globalGiftsMap || {}).forEach((g) => {
      if (!g || !g.id) return;
      list.push({
        ...g,
        scope: "global",
        isClaimed: Boolean(claimedGlobalGiftsMap && claimedGlobalGiftsMap[g.id])
      });
    });

    return list.sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0));
  }

  function getUnreadGiftsCount() {
    return getAllMailboxGifts().filter((g) => !g.isClaimed).length;
  }

  function updateMailboxBadge() {
    const btn = document.getElementById("topbar-mailbox-btn");
    const badge = document.getElementById("topbar-mailbox-badge");
    if (!btn || !badge) return;
    const count = getUnreadGiftsCount();
    badge.textContent = count > 9 ? "9+" : String(count);
    badge.hidden = count === 0;
    btn.classList.toggle("has-unread", count > 0);
  }

  function formatGiftRewardSummary(gift) {
    const parts = [];
    if (Number(gift.tokens) > 0) parts.push(`+${Number(gift.tokens).toLocaleString()} เหรียญ ✦`);
    if (Number(gift.stardust) > 0) parts.push(`+${Number(gift.stardust).toLocaleString()} เศษดาว ✧`);
    if (gift.unlockAllCards) {
      parts.push("🃏 ปลดล็อกการ์ดทั้งหมดทุกใบ!");
    } else if (gift.cardId || gift.cardName) {
      parts.push(`การ์ด [${gift.cardRarity || "SR"}] ${gift.cardName || gift.cardId}`);
    }
    if (gift.petId === "__ALL__") {
      parts.push(`🐾 สัตว์เลี้ยงทั้งหมด 21 ตัว (Stage ${gift.petStage || 5}${gift.petShiny ? " + Shiny ✨" : ""})`);
    } else if (gift.petId) {
      parts.push(`🐾 ${gift.petName || gift.petId} (Stage ${gift.petStage || 1}${gift.petShiny ? " + Shiny ✨" : ""})`);
    }
    if (gift.accessoryId === "__ALL__") {
      parts.push("🎀 ของแต่งสัตว์เลี้ยงทั้งหมด");
    } else if (gift.accessoryId) {
      parts.push(`🎀 ของแต่ง: ${gift.accessoryName || gift.accessoryId}`);
    }
    if (gift.roomId === "__ALL__") {
      parts.push("🏠 ธีมห้องทั้งหมด");
    } else if (gift.roomId) {
      parts.push(`🏠 ธีมห้อง: ${gift.roomName || gift.roomId}`);
    }
    if (Number(gift.petExp) > 0) parts.push(`⭐ +${Number(gift.petExp).toLocaleString()} Pet EXP`);
    if (gift.unlockAllBadges) parts.push("🏅 เข็มกลัดยิมครบทั้ง 8 ยิม");
    if (gift.pityReady) parts.push("🎯 การันตี Pity รอบถัดไป");
    return parts.join(" · ") || "ของขวัญพิเศษ";
  }

  function applyConjurePayloadLocally(payload, sourceTitle = "ของขวัญจากแอดมิน") {
    const gacha = window.MyHavenGacha;
    const petRoom = window.MyHavenPetRoom;
    const petBattle = window.MyHavenPetBattle;
    const extraParts = [];

    if (
      gacha &&
      typeof gacha.grantAdminReward === "function" &&
      (Number(payload.tokens) > 0 || Number(payload.stardust) > 0 || payload.cardId || payload.cardRarity || payload.unlockAllCards || payload.pityReady)
    ) {
      gacha.grantAdminReward({
        tokens: Number(payload.tokens) || 0,
        stardust: Number(payload.stardust) || 0,
        cardId: payload.cardId || "",
        cardRarity: payload.cardRarity || "",
        unlockAllCards: Boolean(payload.unlockAllCards),
        pityReady: Boolean(payload.pityReady),
        sourceTitle
      });
    }

    if (payload.petId === "__ALL__" && petRoom?.grantAdminAllPets) {
      petRoom.grantAdminAllPets(Number(payload.petStage) || 5, Boolean(payload.petShiny));
      extraParts.push(`🐾 ปลดล็อกสัตว์ครบ 21 ตัว (Stage ${payload.petStage || 5}${payload.petShiny ? " ✨" : ""})`);
    } else if (payload.petId && petRoom?.grantAdminPet) {
      petRoom.grantAdminPet(payload.petId, Number(payload.petStage) || 1, Boolean(payload.petShiny));
      extraParts.push(`🐾 ${payload.petName || payload.petId}`);
    }

    if (payload.accessoryId && petRoom?.grantAdminAccessory) {
      petRoom.grantAdminAccessory(payload.accessoryId);
      extraParts.push(payload.accessoryId === "__ALL__" ? "🎀 ของแต่งทั้งหมด" : `🎀 ${payload.accessoryName || payload.accessoryId}`);
    }

    if (payload.roomId && petRoom?.grantAdminRoom) {
      petRoom.grantAdminRoom(payload.roomId);
      extraParts.push(payload.roomId === "__ALL__" ? "🏠 ธีมห้องทั้งหมด" : `🏠 ${payload.roomName || payload.roomId}`);
    }

    if (Number(payload.petExp) > 0 && petRoom?.grantBattleExp) {
      petRoom.grantBattleExp(Number(payload.petExp));
      extraParts.push(`⭐ +${Number(payload.petExp).toLocaleString()} Pet EXP`);
    }

    if (payload.unlockAllBadges && petBattle?.grantAdminAllBadges) {
      petBattle.grantAdminAllBadges();
      extraParts.push("🏅 เข็มกลัด 8 ยิมครบ!");
    }

    if (extraParts.length > 0) {
      toast(`🪄 เสกสำเร็จ! ${extraParts.join(" · ")}`, "success");
    }
    syncUserProfile();
  }

  async function claimGift(gift) {
    if (!gift || gift.isClaimed) return;

    if (gift.scope === "personal") {
      if (FB && FB.db && currentUser) {
        try {
          await FB.getUserRef(currentUser.uid, `gifts/${gift.id}`).update({
            claimed: true,
            claimedAt: Date.now()
          });
        } catch (err) {
          toast(`รับของขวัญไม่สำเร็จ: ${err?.message || err}`, "warn");
          return;
        }
      }
      if (personalGiftsMap[gift.id]) personalGiftsMap[gift.id].claimed = true;
    } else {
      claimedGlobalGiftsMap[gift.id] = true;
      storage.set(LOCAL_CLAIMED_GLOBAL_GIFTS_KEY, claimedGlobalGiftsMap);
      if (FB && FB.db && currentUser) {
        try {
          await FB.getUserRef(currentUser.uid, `claimedGlobalGifts/${gift.id}`).set(true);
        } catch {
          // fallback saved in localStorage
        }
      }
    }

    applyConjurePayloadLocally(gift, gift.title || "ของขวัญจากแอดมิน");
    updateMailboxBadge();
    renderMailboxModal();
  }

  function renderMailboxModal() {
    const body = document.getElementById("mailbox-modal-body");
    if (!body) return;

    const gifts = getAllMailboxGifts();
    if (!currentUser) {
      body.innerHTML = `
        <p class="view-subtitle" style="margin-bottom:10px;">
          เข้าสู่ระบบ Firebase เพื่อรับของขวัญและรางวัลกิจกรรมจากแอดมินแบบ Realtime
        </p>
      `;
      return;
    }

    if (gifts.length === 0) {
      body.innerHTML = `
        <div class="admin-empty-box">
          <div style="font-size:1.8rem;margin-bottom:6px;">📭</div>
          <strong>ยังไม่มีจดหมายของขวัญ</strong>
          <p class="quiet-meta" style="margin-top:4px;">เมื่อแอดมินส่งเหรียญ เศษดาว หรือการ์ดมาให้ จะแสดงที่นี่ทันที</p>
        </div>
      `;
      return;
    }

    const itemsHtml = gifts
      .slice(0, 30)
      .map((g) => {
        const dt = g.createdAt ? new Date(g.createdAt).toLocaleString("th-TH", { dateStyle: "short", timeStyle: "short" }) : "";
        const scopeBadge = g.scope === "global" ? `<span class="admin-chip is-event">แจกทั้งห้อง</span>` : `<span class="admin-chip is-info">ส่งถึงคุณ</span>`;
        return `
          <div class="mailbox-item ${g.isClaimed ? "is-claimed" : ""}">
            <div style="flex:1;min-width:0;">
              <div class="mailbox-item-head">
                <strong>${escapeHtml(g.title || "ของขวัญจากแอดมิน")}</strong>
                ${scopeBadge}
              </div>
              ${g.message ? `<p class="mailbox-item-msg">${escapeHtml(g.message)}</p>` : ""}
              <div class="mailbox-item-reward">🎁 ${escapeHtml(formatGiftRewardSummary(g))}</div>
              <div class="quiet-meta" style="margin-top:4px;">จาก ${escapeHtml(g.fromName || "Admin")}${dt ? ` · ${escapeHtml(dt)}` : ""}</div>
            </div>
            <div>
              ${
                g.isClaimed
                  ? `<span class="admin-chip">✓ รับแล้ว</span>`
                  : `<button type="button" class="btn-pill btn-violet btn-sm" data-claim-gift-id="${escapeHtml(g.id)}" data-claim-gift-scope="${g.scope}">รับของขวัญ</button>`
              }
            </div>
          </div>
        `;
      })
      .join("");

    body.innerHTML = `<div class="mailbox-list">${itemsHtml}</div>`;

    body.querySelectorAll("[data-claim-gift-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.claimGiftId;
        const scope = btn.dataset.claimGiftScope;
        const target = gifts.find((g) => g.id === id && g.scope === scope);
        if (target) claimGift(target);
      });
    });
  }

  function initMailboxModal() {
    const openBtn = document.getElementById("topbar-mailbox-btn");
    const closeBtn = document.getElementById("mailbox-close-btn");
    const backdrop = document.getElementById("mailbox-modal-backdrop");
    if (!openBtn || !backdrop) return;

    function close() {
      backdrop.classList.remove("is-open");
      backdrop.setAttribute("aria-hidden", "true");
    }

    openBtn.addEventListener("click", () => {
      backdrop.classList.add("is-open");
      backdrop.setAttribute("aria-hidden", "false");
      renderMailboxModal();
    });
    closeBtn?.addEventListener("click", close);
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) close();
    });
  }

  /* ==================== ADMIN PANEL RENDERERS ==================== */
  function formatShortTime(ts) {
    if (!ts) return "-";
    try {
      return new Date(ts).toLocaleString("th-TH", { dateStyle: "short", timeStyle: "short" });
    } catch {
      return "-";
    }
  }

  function renderOverviewSubtab() {
    const totalUsers = Object.keys(usersMap || {}).length;
    const activeAdminsCount = Object.keys(adminsMap || {}).filter((u) => adminsMap[u] === true).length;
    const activeCodesCount = Object.values(globalCodesMap || {}).filter((c) => c && c.active !== false).length;
    const evt = getEventConfig();
    const ann = announcement || { enabled: false, text: "", tone: "info" };

    return `
      <div class="admin-stats-grid">
        <div class="bento-card admin-stat-card">
          <div class="quiet-meta">สมาชิกที่เคยเข้าใช้งาน</div>
          <div class="admin-stat-val">${totalUsers}</div>
          <div class="quiet-meta">แอดมิน ${activeAdminsCount} คน</div>
        </div>
        <div class="bento-card admin-stat-card">
          <div class="quiet-meta">โค้ดรางวัลกลาง (เปิดอยู่)</div>
          <div class="admin-stat-val">${activeCodesCount}</div>
          <div class="quiet-meta">ทั้งหมด ${Object.keys(globalCodesMap || {}).length} โค้ด</div>
        </div>
        <div class="bento-card admin-stat-card">
          <div class="quiet-meta">บัฟกิจกรรมปัจจุบัน</div>
          <div class="admin-stat-val">SSR +${evt.ssrRateBoost}%</div>
          <div class="quiet-meta">เหรียญ ×${evt.tokenMultiplier}${evt.eventLabel ? ` · ${escapeHtml(evt.eventLabel)}` : ""}</div>
        </div>
        <div class="bento-card admin-stat-card">
          <div class="quiet-meta">จัดการตู้ Gacha</div>
          <div style="margin-top:8px;">
            <button type="button" class="btn-pill btn-violet btn-sm" id="admin-jump-gacha-manage">เปิดหน้าจัดการตู้ &amp; การ์ด →</button>
          </div>
          <div class="quiet-meta" style="margin-top:6px;">ซ่อนจากผู้เล่นทั่วไปแล้ว</div>
        </div>
      </div>

      <article class="bento-card editorial-card" style="margin-top:16px;">
        <div class="editorial-card-head">
          <h2 class="editorial-card-title">📣 ประกาศแบนเนอร์ทั้งเว็บ (Announcement)</h2>
          <span class="admin-chip ${ann.enabled ? "is-event" : ""}">${ann.enabled ? "กำลังแสดงผล" : "ปิดอยู่"}</span>
        </div>
        <div class="editorial-card-body">
          <form id="admin-announcement-form" class="admin-form-stack">
            <div class="field-group">
              <label class="field-label" for="admin-ann-text">ข้อความประกาศ</label>
              <input type="text" id="admin-ann-text" class="field-input" maxlength="200" placeholder="เช่น 🎉 อีเวนต์สุดสัปดาห์! เรท SSR +10% และแจกโค้ด WEEKEND2026" value="${escapeHtml(ann.text || "")}" />
            </div>
            <div class="admin-form-row">
              <div class="field-group" style="flex:1;">
                <label class="field-label" for="admin-ann-tone">สไตล์แถบประกาศ</label>
                <select id="admin-ann-tone" class="field-input">
                  <option value="info" ${ann.tone === "info" ? "selected" : ""}>📣 ข่าวสารทั่วไป (Info)</option>
                  <option value="event" ${ann.tone === "event" ? "selected" : ""}>✨ กิจกรรมพิเศษ (Event)</option>
                  <option value="warn" ${ann.tone === "warn" ? "selected" : ""}>⚠️ แจ้งเตือน / ปิดปรับปรุง (Warning)</option>
                </select>
              </div>
              <label class="admin-toggle-label">
                <input type="checkbox" id="admin-ann-enabled" ${ann.enabled ? "checked" : ""} />
                <span>เปิดแสดงประกาศให้ทุกคนเห็น</span>
              </label>
            </div>
            <div style="display:flex;gap:10px;flex-wrap:wrap;">
              <button type="submit" class="btn-pill btn-ink btn-sm">บันทึกและอัปเดตประกาศทันที</button>
              ${ann.enabled ? `<button type="button" class="btn-pill btn-ghost btn-sm" id="admin-ann-disable-btn">ปิดประกาศ</button>` : ""}
            </div>
          </form>
        </div>
      </article>
    `;
  }

  function renderCodesSubtab() {
    const codes = Object.values(globalCodesMap || {}).sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0));

    let rewardFields = "";
    if (codeCreateType === "bundle") {
      rewardFields = `
        <div class="admin-form-row">
          <div class="field-group" style="flex:1;">
            <label class="field-label" for="adm-code-tokens">เหรียญสุ่ม (✦)</label>
            <input type="number" id="adm-code-tokens" class="field-input" min="0" max="999" value="10" />
          </div>
          <div class="field-group" style="flex:1;">
            <label class="field-label" for="adm-code-stardust">เศษดาว (✧)</label>
            <input type="number" id="adm-code-stardust" class="field-input" min="0" max="99999" value="300" />
          </div>
        </div>
      `;
    } else if (codeCreateType === "tokens") {
      rewardFields = `
        <div class="field-group">
          <label class="field-label" for="adm-code-amount">จำนวนเหรียญสุ่ม (✦)</label>
          <input type="number" id="adm-code-amount" class="field-input" min="1" max="999" value="15" />
        </div>
      `;
    } else if (codeCreateType === "stardust") {
      rewardFields = `
        <div class="field-group">
          <label class="field-label" for="adm-code-amount">จำนวนเศษดาว (✧)</label>
          <input type="number" id="adm-code-amount" class="field-input" min="1" max="99999" value="500" />
        </div>
      `;
    } else if (codeCreateType === "card") {
      rewardFields = `
        <div class="admin-form-row">
          <div class="field-group" style="flex:1;">
            <label class="field-label" for="adm-code-rarity">ระดับการ์ดสุ่ม</label>
            <select id="adm-code-rarity" class="field-input">
              <option value="SSR">SSR</option>
              <option value="SR" selected>SR</option>
              <option value="R">R</option>
              <option value="N">N</option>
            </select>
          </div>
          <div class="field-group" style="flex:1;">
            <label class="field-label" for="adm-code-stardust">แถมเศษดาว (✧)</label>
            <input type="number" id="adm-code-stardust" class="field-input" min="0" max="99999" value="100" />
          </div>
        </div>
      `;
    } else if (codeCreateType === "pity") {
      rewardFields = `
        <div class="field-group">
          <label class="field-label" for="adm-code-amount">ลดระยะ Pity (1–9)</label>
          <input type="number" id="adm-code-amount" class="field-input" min="1" max="9" value="5" />
        </div>
      `;
    }

    const listHtml = codes.length
      ? codes
          .map((c) => {
            const claimsObj = codeClaimsMap[c.code] || {};
            const claimers = Object.values(claimsObj);
            const totalClaims = Math.max(Number(c.usedCount) || 0, claimers.reduce((s, x) => s + (Number(x.count) || 1), 0));
            const globalLimitTxt = Number(c.globalMaxUses) > 0 ? `${totalClaims}/${c.globalMaxUses} สิทธิ์รวม` : `ใช้ไปแล้ว ${totalClaims} ครั้ง`;
            const perUserTxt = Number(c.maxUses) === 0 ? "ไม่จำกัด/คน" : `${c.maxUses} ครั้ง/คน`;
            const isExpanded = expandedClaimsCode === c.code;

            const claimersHtml = isExpanded
              ? `<div class="admin-claims-box">
                  ${
                    claimers.length
                      ? claimers
                          .map(
                            (cl) =>
                              `<div class="admin-claim-row"><span>${escapeHtml(cl.displayName || cl.uid)}</span><span class="quiet-meta">${cl.count || 1} ครั้ง · ${escapeHtml(formatShortTime(cl.lastClaimedAt))}</span></div>`
                          )
                          .join("")
                      : `<div class="quiet-meta">ยังไม่มีใครกดใช้โค้ดนี้</div>`
                  }
                </div>`
              : "";

            return `
              <div class="admin-list-item">
                <div style="flex:1;min-width:0;">
                  <div class="admin-item-head">
                    <strong class="admin-code-key">${escapeHtml(c.code)}</strong>
                    <span class="admin-chip ${c.active !== false ? "is-event" : ""}">${c.active !== false ? "เปิดใช้งาน" : "ปิดชั่วคราว"}</span>
                    <span class="quiet-meta">${escapeHtml(globalLimitTxt)} · ${escapeHtml(perUserTxt)}</span>
                    ${c.expiresAt ? `<span class="quiet-meta">· หมดอายุ ${escapeHtml(c.expiresAt)}</span>` : ""}
                  </div>
                  <div class="quiet-meta" style="margin-top:3px;">${escapeHtml(c.label || c.type)}</div>
                  ${claimersHtml}
                </div>
                <div class="admin-item-actions">
                  <button type="button" class="btn-pill btn-ghost btn-sm" data-view-claims="${escapeHtml(c.code)}">${isExpanded ? "ซ่อนผู้รับ" : `ผู้รับ (${claimers.length})`}</button>
                  <button type="button" class="btn-pill btn-ghost btn-sm" data-toggle-code="${escapeHtml(c.code)}">${c.active !== false ? "ปิด" : "เปิด"}</button>
                  <button type="button" class="btn-pill btn-ghost btn-sm" style="color:var(--accent-rose);" data-delete-code="${escapeHtml(c.code)}">ลบ</button>
                </div>
              </div>
            `;
          })
          .join("")
      : `<div class="admin-empty-box"><p class="quiet-meta">ยังไม่มี Global Redeem Code — สร้างโค้ดแรกด้านบนได้เลย</p></div>`;

    return `
      <div class="admin-two-col">
        <article class="bento-card editorial-card">
          <div class="editorial-card-head">
            <h2 class="editorial-card-title">🎟️ สร้าง Global Redeem Code</h2>
          </div>
          <div class="editorial-card-body">
            <form id="admin-create-code-form" class="admin-form-stack">
              <div class="admin-form-row">
                <div class="field-group" style="flex:1;">
                  <label class="field-label" for="adm-code-key">รหัสโค้ด (A-Z, 0-9, -, _)</label>
                  <input type="text" id="adm-code-key" class="field-input" placeholder="เช่น HAVEN2026" maxlength="24" required />
                </div>
                <div class="field-group" style="flex:1;">
                  <label class="field-label" for="adm-code-type">ประเภทรางวัล</label>
                  <select id="adm-code-type" class="field-input">
                    <option value="bundle" ${codeCreateType === "bundle" ? "selected" : ""}>แพ็กคู่ (เหรียญ + เศษดาว)</option>
                    <option value="tokens" ${codeCreateType === "tokens" ? "selected" : ""}>เหรียญสุ่ม (✦)</option>
                    <option value="stardust" ${codeCreateType === "stardust" ? "selected" : ""}>เศษดาว (✧)</option>
                    <option value="card" ${codeCreateType === "card" ? "selected" : ""}>การ์ดสุ่มตามระดับ</option>
                    <option value="pity" ${codeCreateType === "pity" ? "selected" : ""}>ลดระยะ Pity</option>
                  </select>
                </div>
              </div>
              ${rewardFields}
              <div class="admin-form-row">
                <div class="field-group" style="flex:1;">
                  <label class="field-label" for="adm-code-max-user">สิทธิ์ต่อคน (0 = ไม่จำกัด)</label>
                  <input type="number" id="adm-code-max-user" class="field-input" min="0" max="99" value="1" />
                </div>
                <div class="field-group" style="flex:1;">
                  <label class="field-label" for="adm-code-max-global">สิทธิ์รวมทั้งห้อง (0 = ไม่จำกัด)</label>
                  <input type="number" id="adm-code-max-global" class="field-input" min="0" max="9999" value="0" />
                </div>
                <div class="field-group" style="flex:1;">
                  <label class="field-label" for="adm-code-expires">วันหมดอายุ (ไม่บังคับ)</label>
                  <input type="date" id="adm-code-expires" class="field-input" />
                </div>
              </div>
              <button type="submit" class="btn-pill btn-ink btn-sm">สร้างโค้ดกลางทันที</button>
            </form>
          </div>
        </article>

        <article class="bento-card editorial-card">
          <div class="editorial-card-head">
            <h2 class="editorial-card-title">รายการโค้ดกลางทั้งหมด (${codes.length})</h2>
          </div>
          <div class="editorial-card-body">
            <div class="admin-list-stack">${listHtml}</div>
          </div>
        </article>
      </div>
    `;
  }

  function renderEventsSubtab() {
    const evt = getEventConfig();
    const gacha = window.MyHavenGacha;
    const builtinBanners = gacha && typeof gacha.getBuiltinBanners === "function" ? gacha.getBuiltinBanners() : [];

    const bannerTogglesHtml = builtinBanners.length
      ? builtinBanners
          .map((b) => {
            const isDisabled = Boolean(evt.disabledBanners[b.id]);
            return `
              <label class="admin-banner-toggle-row">
                <div>
                  <strong>${escapeHtml(b.name)}</strong>
                  <div class="quiet-meta">${escapeHtml(b.tag || "")} · ${escapeHtml(b.desc || "")}</div>
                </div>
                <input type="checkbox" class="admin-banner-cb" data-banner-id="${escapeHtml(b.id)}" ${isDisabled ? "" : "checked"} />
              </label>
            `;
          })
          .join("")
      : `<div class="quiet-meta">ไม่พบรายการตู้สุ่ม</div>`;

    return `
      <article class="bento-card editorial-card">
        <div class="editorial-card-head">
          <h2 class="editorial-card-title">⚡ ควบคุมกิจกรรม &amp; บัฟเรทสุ่มทั้งเซิร์ฟเวอร์</h2>
          <span class="quiet-meta">อัปเดตล่าสุด: ${escapeHtml(formatShortTime(evt.updatedAt))}</span>
        </div>
        <div class="editorial-card-body">
          <form id="admin-events-form" class="admin-form-stack">
            <div class="field-group">
              <label class="field-label" for="adm-evt-label">ชื่ออีเวนต์ (จะโชว์เป็นป้ายในหน้าตู้สุ่ม)</label>
              <input type="text" id="adm-evt-label" class="field-input" maxlength="60" placeholder="เช่น Weekend Fever · SSR Rate-Up!" value="${escapeHtml(evt.eventLabel)}" />
            </div>
            <div class="admin-form-row">
              <div class="field-group" style="flex:1;">
                <label class="field-label" for="adm-evt-ssr">บัฟโอกาสออก SSR เพิ่มเติม (+%)</label>
                <select id="adm-evt-ssr" class="field-input">
                  <option value="0" ${evt.ssrRateBoost === 0 ? "selected" : ""}>ปกติ (+0%)</option>
                  <option value="5" ${evt.ssrRateBoost === 5 ? "selected" : ""}>+5% (กิจกรรมเบาๆ)</option>
                  <option value="10" ${evt.ssrRateBoost === 10 ? "selected" : ""}>+10% (SSR Fever)</option>
                  <option value="15" ${evt.ssrRateBoost === 15 ? "selected" : ""}>+15% (Super Rate-Up)</option>
                  <option value="25" ${evt.ssrRateBoost === 25 ? "selected" : ""}>+25% (แจกหนัก!)</option>
                </select>
              </div>
              <div class="field-group" style="flex:1;">
                <label class="field-label" for="adm-evt-token-mult">ตัวคูณเหรียญรางวัล (To-Do / Pomodoro / Arcade)</label>
                <select id="adm-evt-token-mult" class="field-input">
                  <option value="1" ${evt.tokenMultiplier === 1 ? "selected" : ""}>ปกติ (×1)</option>
                  <option value="2" ${evt.tokenMultiplier === 2 ? "selected" : ""}>คูณสอง (×2)</option>
                  <option value="3" ${evt.tokenMultiplier === 3 ? "selected" : ""}>คูณสาม (×3)</option>
                </select>
              </div>
            </div>

            <div class="field-group">
              <label class="field-label">เปิด / ปิดตู้สุ่มมาตรฐาน (ต้องเปิดไว้อย่างน้อย 1 ตู้)</label>
              <div class="admin-banner-toggle-list">${bannerTogglesHtml}</div>
            </div>

            <div style="display:flex;gap:10px;flex-wrap:wrap;">
              <button type="submit" class="btn-pill btn-ink btn-sm">บันทึกการตั้งค่ากิจกรรม</button>
              <button type="button" class="btn-pill btn-ghost btn-sm" id="admin-events-reset-btn">รีเซ็ตกลับค่าปกติ</button>
            </div>
          </form>
        </div>
      </article>
    `;
  }

  function renderUsersSubtab() {
    const users = Object.values(usersMap || {})
      .map((u) => u && (u.profile || u))
      .filter((u) => u && u.uid)
      .sort((a, b) => (Number(b.lastSeen) || 0) - (Number(a.lastSeen) || 0));

    const gacha = window.MyHavenGacha;
    const allCards = gacha && typeof gacha.getAllCards === "function" ? gacha.getAllCards() : [];

    const userOptions = [
      `<option value="__ALL__" ${giftTargetUid === "__ALL__" ? "selected" : ""}>🌍 แจกทุกคนทั้งห้อง (Broadcast Gift)</option>`,
      ...users.map(
        (u) =>
          `<option value="${escapeHtml(u.uid)}" ${giftTargetUid === u.uid ? "selected" : ""}>👤 ${escapeHtml(u.displayName || u.email || u.uid)} (${escapeHtml(u.uid.slice(0, 6))}…)</option>`
      )
    ].join("");

    const cardOptions = [
      `<option value="">— ไม่แถมการ์ด —</option>`,
      `<option value="__RANDOM_SSR__">✨ สุ่มการ์ด SSR 1 ใบ</option>`,
      `<option value="__RANDOM_SR__">💜 สุ่มการ์ด SR 1 ใบ</option>`,
      ...allCards
        .slice(0, 120)
        .map((c) => `<option value="${escapeHtml(c.id)}">[${escapeHtml(c.rarity)}] ${escapeHtml(c.name)}</option>`)
    ].join("");

    const usersListHtml = users.length
      ? users
          .map((u) => {
            const isTargetAdmin = Boolean(adminsMap && adminsMap[u.uid] === true);
            const isSelf = currentUser && currentUser.uid === u.uid;
            return `
              <div class="admin-list-item">
                <div style="flex:1;min-width:0;">
                  <div class="admin-item-head">
                    <strong>${escapeHtml(u.displayName || "Guest")}</strong>
                    ${isTargetAdmin ? `<span class="admin-chip is-event">🛡️ ADMIN</span>` : ""}
                    ${isSelf ? `<span class="admin-chip is-info">คุณ</span>` : ""}
                  </div>
                  <div class="quiet-meta">${escapeHtml(u.email || "Anonymous")} · UID: <code>${escapeHtml(u.uid.slice(0, 12))}…</code></div>
                  <div class="quiet-meta" style="margin-top:2px;">
                    ✦ ${Number(u.tokens) || 0} · ✧ ${Number(u.stardust) || 0} · 🃏 ${Number(u.ownedUniqueCards) || 0} ใบ · ออนไลน์ล่าสุด ${escapeHtml(formatShortTime(u.lastSeen))}
                  </div>
                </div>
                <div class="admin-item-actions">
                  <button type="button" class="btn-pill btn-ghost btn-sm" data-pick-gift-user="${escapeHtml(u.uid)}">🎁 ส่งของ</button>
                  <button type="button" class="btn-pill btn-ghost btn-sm" data-toggle-admin-uid="${escapeHtml(u.uid)}" data-next-admin="${isTargetAdmin ? "0" : "1"}">
                    ${isTargetAdmin ? "ปลด Admin" : "ตั้งเป็น Admin"}
                  </button>
                </div>
              </div>
            `;
          })
          .join("")
      : `<div class="admin-empty-box"><p class="quiet-meta">ยังไม่มีข้อมูลสมาชิกในระบบ</p></div>`;

    return `
      <div class="admin-two-col">
        <article class="bento-card editorial-card">
          <div class="editorial-card-head">
            <h2 class="editorial-card-title">🎁 ส่งของขวัญเข้ากล่องจดหมาย</h2>
          </div>
          <div class="editorial-card-body">
            <form id="admin-send-gift-form" class="admin-form-stack">
              <div class="field-group">
                <label class="field-label" for="adm-gift-target">ผู้รับ</label>
                <select id="adm-gift-target" class="field-input">${userOptions}</select>
              </div>
              <div class="field-group">
                <label class="field-label" for="adm-gift-title">หัวข้อจดหมาย</label>
                <input type="text" id="adm-gift-title" class="field-input" maxlength="80" placeholder="เช่น ของขวัญต้อนรับ / ชดเชยกิจกรรม" value="ของขวัญพิเศษจากแอดมิน 🎁" required />
              </div>
              <div class="field-group">
                <label class="field-label" for="adm-gift-msg">ข้อความถึงผู้รับ (ไม่บังคับ)</label>
                <input type="text" id="adm-gift-msg" class="field-input" maxlength="160" placeholder="ขอบคุณที่มาร่วมสนุกด้วยกันนะ!" />
              </div>
              <div class="admin-form-row">
                <div class="field-group" style="flex:1;">
                  <label class="field-label" for="adm-gift-tokens">เหรียญสุ่ม (✦)</label>
                  <input type="number" id="adm-gift-tokens" class="field-input" min="0" max="999" value="10" />
                </div>
                <div class="field-group" style="flex:1;">
                  <label class="field-label" for="adm-gift-stardust">เศษดาว (✧)</label>
                  <input type="number" id="adm-gift-stardust" class="field-input" min="0" max="99999" value="200" />
                </div>
              </div>
              <div class="field-group">
                <label class="field-label" for="adm-gift-card">แถมการ์ด (ไม่บังคับ)</label>
                <select id="adm-gift-card" class="field-input">${cardOptions}</select>
              </div>
              <button type="submit" class="btn-pill btn-violet btn-sm">ส่งของขวัญทันที 🎁</button>
            </form>
          </div>
        </article>

        <article class="bento-card editorial-card">
          <div class="editorial-card-head">
            <h2 class="editorial-card-title">👥 รายชื่อสมาชิก (${users.length})</h2>
          </div>
          <div class="editorial-card-body">
            <div class="admin-list-stack">${usersListHtml}</div>
          </div>
        </article>
      </div>
    `;
  }

  function renderModerationSubtab() {
    const chatChannels = Object.entries(modChats || {});
    const watchRooms = Object.entries(modWatchParties || {});
    const openTrades = Object.values(modTrades || {}).filter((t) => t && t.status === "open");

    const chatsHtml = chatChannels.length
      ? chatChannels
          .map(([chId, chData]) => {
            const msgs = Object.values((chData && chData.messages) || {});
            return `
              <div class="admin-list-item">
                <div>
                  <strong>#${escapeHtml(chId)}</strong>
                  <div class="quiet-meta">${msgs.length} ข้อความ</div>
                </div>
                <button type="button" class="btn-pill btn-ghost btn-sm" style="color:var(--accent-rose);" data-clear-chat="${escapeHtml(chId)}">ล้างแชทห้องนี้</button>
              </div>
            `;
          })
          .join("")
      : `<div class="quiet-meta">ไม่พบห้องแชท</div>`;

    const watchHtml = watchRooms.length
      ? watchRooms
          .map(([roomId, r]) => `
            <div class="admin-list-item">
              <div>
                <strong>Room ${escapeHtml(roomId)}</strong>
                <div class="quiet-meta">${escapeHtml((r && r.videoTitle) || (r && r.videoId) || "Watch Party")}</div>
              </div>
              <button type="button" class="btn-pill btn-ghost btn-sm" style="color:var(--accent-rose);" data-delete-watch="${escapeHtml(roomId)}">ปิดห้อง</button>
            </div>
          `)
          .join("")
      : `<div class="quiet-meta">ไม่มีห้อง Watch Party ที่เปิดค้างอยู่</div>`;

    const tradesHtml = openTrades.length
      ? openTrades
          .map((t) => `
            <div class="admin-list-item">
              <div style="flex:1;min-width:0;">
                <strong>${escapeHtml(t.fromName || "Unknown")}</strong>
                <div class="quiet-meta">เสนอ ${escapeHtml(t.offerCardName || t.offerCardId)} ⇄ หา ${escapeHtml(t.wantCardName || t.wantCardId)}</div>
              </div>
              <button type="button" class="btn-pill btn-ghost btn-sm" style="color:var(--accent-rose);" data-cancel-trade="${escapeHtml(t.id)}">บังคับยกเลิก</button>
            </div>
          `)
          .join("")
      : `<div class="quiet-meta">ไม่มีรายการเทรดที่เปิดค้างอยู่</div>`;

    return `
      <div style="display:flex;justify-content:flex-end;margin-bottom:12px;">
        <button type="button" class="btn-pill btn-ghost btn-sm" id="admin-mod-refresh-btn">${modLoading ? "กำลังโหลด..." : "↻ รีเฟรชข้อมูลห้องทั้งหมด"}</button>
      </div>
      <div class="admin-three-col">
        <article class="bento-card editorial-card">
          <div class="editorial-card-head"><h2 class="editorial-card-title">💬 ห้องแชท (${chatChannels.length})</h2></div>
          <div class="editorial-card-body"><div class="admin-list-stack">${chatsHtml}</div></div>
        </article>
        <article class="bento-card editorial-card">
          <div class="editorial-card-head"><h2 class="editorial-card-title">🎬 Watch Party (${watchRooms.length})</h2></div>
          <div class="editorial-card-body"><div class="admin-list-stack">${watchHtml}</div></div>
        </article>
        <article class="bento-card editorial-card">
          <div class="editorial-card-head"><h2 class="editorial-card-title">🤝 เทรดที่เปิดอยู่ (${openTrades.length})</h2></div>
          <div class="editorial-card-body"><div class="admin-list-stack">${tradesHtml}</div></div>
        </article>
      </div>
    `;
  }

  async function loadModerationData() {
    if (!FB || !FB.db || !isAdmin()) return;
    modLoading = true;
    renderAdminView();
    try {
      const [chatsSnap, watchSnap, tradesSnap] = await Promise.all([
        FB.db.ref("chats").once("value").catch(() => null),
        FB.db.ref("watchParties").once("value").catch(() => null),
        FB.db.ref("trades").once("value").catch(() => null)
      ]);
      modChats = (chatsSnap && chatsSnap.val()) || {};
      modWatchParties = (watchSnap && watchSnap.val()) || {};
      modTrades = (tradesSnap && tradesSnap.val()) || {};
    } finally {
      modLoading = false;
      renderAdminView();
    }
  }

  function renderConjureSubtab() {
    const users = Object.values(usersMap || {})
      .map((u) => u && (u.profile || u))
      .filter((u) => u && u.uid)
      .sort((a, b) => (Number(b.lastSeen) || 0) - (Number(a.lastSeen) || 0));

    const gacha = window.MyHavenGacha;
    const allCards = gacha && typeof gacha.getAllCards === "function" ? gacha.getAllCards() : [];
    const filteredCards = conjureCardSearch.trim()
      ? allCards.filter((c) => `${c.name} ${c.subtitle || ""} ${c.set || ""} ${c.rarity || ""}`.toLowerCase().includes(conjureCardSearch.trim().toLowerCase()))
      : allCards;

    const catalog = window.MyHavenPetRoom?.getCatalog?.() || { pets: [], accessories: [], rooms: [] };

    const targetOptions = [
      `<option value="__SELF__" ${conjureTargetUid === "__SELF__" ? "selected" : ""}>⚡ ตัวเองทันที (Instant Self-Grant)</option>`,
      `<option value="__ALL__" ${conjureTargetUid === "__ALL__" ? "selected" : ""}>🌍 แจกทุกคนทั้งห้อง (Broadcast Mailbox)</option>`,
      ...users.map(
        (u) =>
          `<option value="${escapeHtml(u.uid)}" ${conjureTargetUid === u.uid ? "selected" : ""}>👤 ${escapeHtml(u.displayName || u.email || u.uid)} (${escapeHtml(u.uid.slice(0, 6))}…)</option>`
      )
    ].join("");

    const cardOptions = [
      `<option value="">— ไม่เสกการ์ด —</option>`,
      `<option value="__ALL_CARDS__">👑 ปลดล็อกการ์ดทั้งหมดทุกใบ (${allCards.length} ใบ!)</option>`,
      `<option value="__RANDOM_SSR__">✨ สุ่มการ์ด SSR 1 ใบ</option>`,
      `<option value="__RANDOM_SR__">💜 สุ่มการ์ด SR 1 ใบ</option>`,
      ...filteredCards.map((c) => `<option value="${escapeHtml(c.id)}">[${escapeHtml(c.rarity)}] ${escapeHtml(c.name)}</option>`)
    ].join("");

    const petOptions = [
      `<option value="">— ไม่เสกสัตว์เลี้ยง —</option>`,
      `<option value="__ALL__">🌟 ปลดล็อกสัตว์เลี้ยงทั้งหมดทุกตัว (${catalog.pets.length} ตัว!)</option>`,
      ...catalog.pets.map((p) => {
        const tag = p.bossOnly ? "👹 บอส" : p.adminOnly ? "🛡️ Exclusive" : p.isDeity ? "👑 เทพ" : "🐾";
        return `<option value="${escapeHtml(p.id)}">${tag} ${p.icon} ${escapeHtml(p.name)}</option>`;
      })
    ].join("");

    const accOptions = [
      `<option value="">— ไม่เสกของแต่ง —</option>`,
      `<option value="__ALL__">🎀 ปลดล็อกของแต่งทั้งหมด (${catalog.accessories.length - 1} ชิ้น!)</option>`,
      ...catalog.accessories
        .filter((a) => a.id !== "none")
        .map((a) => {
          const tag = a.bossOnly ? `👹 ${a.bossName}` : a.gachaOnly ? "🏛️ กาชา" : "ร้านค้า";
          return `<option value="${escapeHtml(a.id)}">${a.icon} ${escapeHtml(a.label)} (${tag})</option>`;
        })
    ].join("");

    const roomOptions = [
      `<option value="">— ไม่เสกธีมห้อง —</option>`,
      `<option value="__ALL__">🏠 ปลดล็อกธีมห้องทั้งหมด (${catalog.rooms.length} ธีม!)</option>`,
      ...catalog.rooms.map((r) => `<option value="${escapeHtml(r.id)}">${escapeHtml(r.label)}${r.gachaOnly ? " (🏛️ กาชา)" : ""}</option>`)
    ].join("");

    return `
      <article class="bento-card editorial-card" style="margin-bottom:16px;border:1.5px solid rgba(168,85,247,0.55);background:linear-gradient(135deg, rgba(139,92,246,0.12), rgba(245,158,11,0.08));">
        <div class="editorial-card-head">
          <h2 class="editorial-card-title">⚡ เสกด่วน 1 คลิก (Quick God Mode Presets)</h2>
          <span class="admin-chip is-event">ใช้กับผู้รับที่เลือกด้านล่าง</span>
        </div>
        <div class="editorial-card-body">
          <div class="field-group" style="margin-bottom:12px;">
            <label class="field-label" for="adm-conjure-target">🎯 เลือกเป้าหมายที่จะเสกให้ (ตัวเอง / คนอื่น / ทุกคน)</label>
            <select id="adm-conjure-target" class="field-input">${targetOptions}</select>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn-pill btn-gacha-gold btn-sm" data-conjure-preset="rich">💎 เศรษฐี (+500 ✦ · +50,000 ✧)</button>
            <button type="button" class="btn-pill btn-gacha-violet btn-sm" data-conjure-preset="all-pets">👑 สัตว์ครบ 24 ตัว (Stage 5 + Shiny ✨)</button>
            <button type="button" class="btn-pill btn-lime btn-sm" data-conjure-preset="all-decor">🎀 ของแต่ง + ธีมห้องทั้งหมด</button>
            <button type="button" class="btn-pill btn-outline btn-sm" data-conjure-preset="all-cards">🃏 การ์ดทั้งหมดทุกใบ (${allCards.length})</button>
            <button type="button" class="btn-pill btn-ink btn-sm" data-conjure-preset="god-mode">🏆 GOD MODE: ปลดล็อกทุกอย่าง 100%!</button>
          </div>
        </div>
      </article>

      <article class="bento-card editorial-card">
        <div class="editorial-card-head">
          <h2 class="editorial-card-title">🪄 เสกของแบบละเอียด (เลือกผสมได้ทุกอย่างในเกม!)</h2>
        </div>
        <div class="editorial-card-body">
          <form id="admin-conjure-form" class="admin-form-stack">
            <div class="admin-form-row">
              <div class="field-group" style="flex:1;">
                <label class="field-label" for="adm-cj-tokens">✦ เหรียญสุ่ม (Tokens)</label>
                <input type="number" id="adm-cj-tokens" class="field-input" min="0" max="999999" value="0" />
              </div>
              <div class="field-group" style="flex:1;">
                <label class="field-label" for="adm-cj-stardust">✧ เศษดาว (Stardust)</label>
                <input type="number" id="adm-cj-stardust" class="field-input" min="0" max="9999999" value="0" />
              </div>
              <div class="field-group" style="flex:1;">
                <label class="field-label" for="adm-cj-exp">⭐ Pet EXP</label>
                <input type="number" id="adm-cj-exp" class="field-input" min="0" max="999999" value="0" />
              </div>
            </div>

            <div class="admin-form-row">
              <div class="field-group" style="flex:1;">
                <label class="field-label" for="adm-cj-card-search">🔎 ค้นหาการ์ด (${filteredCards.length}/${allCards.length} ใบ)</label>
                <input type="text" id="adm-cj-card-search" class="field-input" placeholder="พิมพ์ชื่อไอดอล, วง, หรือ SSR..." value="${escapeHtml(conjureCardSearch)}" />
              </div>
              <div class="field-group" style="flex:2;">
                <label class="field-label" for="adm-cj-card">🃏 เสกการ์ดไอดอล</label>
                <select id="adm-cj-card" class="field-input">${cardOptions}</select>
              </div>
            </div>

            <div class="admin-form-row">
              <div class="field-group" style="flex:2;">
                <label class="field-label" for="adm-cj-pet">🐾 เสกสัตว์เลี้ยง (ครบ 24 ตัว · รวมเทพ, พิคาชู, โกคู, ลูฟี่, นารูโตะ, 4 บอส)</label>
                <select id="adm-cj-pet" class="field-input">${petOptions}</select>
              </div>
              <div class="field-group" style="flex:1;">
                <label class="field-label" for="adm-cj-stage">🧬 ร่างวิวัฒนาการ (Stage)</label>
                <select id="adm-cj-stage" class="field-input">
                  <option value="1">Stage 1 (ร่างต้น)</option>
                  <option value="2">Stage 2</option>
                  <option value="3">Stage 3</option>
                  <option value="4">Stage 4 (Mega)</option>
                  <option value="5" selected>Stage 5 (สูงสุด / เทพสูงสุด)</option>
                </select>
              </div>
            </div>

            <div class="admin-form-row">
              <div class="field-group" style="flex:1;">
                <label class="field-label" for="adm-cj-acc">🎀 เสกของแต่งสัตว์เลี้ยง</label>
                <select id="adm-cj-acc" class="field-input">${accOptions}</select>
              </div>
              <div class="field-group" style="flex:1;">
                <label class="field-label" for="adm-cj-room">🏠 เสกธีมห้องสัตว์เลี้ยง</label>
                <select id="adm-cj-room" class="field-input">${roomOptions}</select>
              </div>
            </div>

            <div style="display:flex;gap:16px;flex-wrap:wrap;padding:6px 0;">
              <label class="admin-toggle-label">
                <input type="checkbox" id="adm-cj-shiny" />
                <span>✨ ติดร่าง Shiny สีพิเศษ</span>
              </label>
              <label class="admin-toggle-label">
                <input type="checkbox" id="adm-cj-badges" />
                <span>🏅 ปลดล็อกเข็มกลัดยิมครบ 8 ยิม + เคลียร์บอส</span>
              </label>
              <label class="admin-toggle-label">
                <input type="checkbox" id="adm-cj-pity" />
                <span>🎯 ตั้งค่า Pity กาชาการันตีรอบหน้า</span>
              </label>
            </div>

            <div class="admin-form-row">
              <div class="field-group" style="flex:1;">
                <label class="field-label" for="adm-cj-title">หัวข้อจดหมาย (กรณีส่งให้คนอื่น)</label>
                <input type="text" id="adm-cj-title" class="field-input" maxlength="80" value="🪄 ของขวัญพิเศษจากแอดมิน!" />
              </div>
              <div class="field-group" style="flex:1;">
                <label class="field-label" for="adm-cj-msg">ข้อความแนบ (ไม่บังคับ)</label>
                <input type="text" id="adm-cj-msg" class="field-input" maxlength="160" placeholder="แอดมินเสกของพิเศษมาให้แล้ว!" />
              </div>
            </div>

            <div>
              <button type="submit" class="btn-pill btn-gacha-gold">🪄 เสกของเดี๋ยวนี้!</button>
            </div>
          </form>
        </div>
      </article>
    `;
  }

  function renderAdminView() {
    const root = document.getElementById("admin-root");
    if (!root) return;

    if (!isAdmin()) {
      root.innerHTML = `
        <div class="bento-card admin-empty-box" style="margin-top:20px;">
          <div style="font-size:2rem;margin-bottom:8px;">🔒</div>
          <h2>พื้นที่สำหรับแอดมินเท่านั้น</h2>
          <p class="view-subtitle" style="margin-top:6px;">
            บัญชีของคุณยังไม่มีสิทธิ์แอดมิน (หากยังไม่มีแอดมินในระบบ สามารถกดตั้งค่าได้ที่ปุ่ม Account มุมขวาบน)
          </p>
        </div>
      `;
      return;
    }

    const panelHtml =
      activeAdminSubtab === "conjure"
        ? renderConjureSubtab()
        : activeAdminSubtab === "codes"
          ? renderCodesSubtab()
          : activeAdminSubtab === "events"
            ? renderEventsSubtab()
            : activeAdminSubtab === "users"
              ? renderUsersSubtab()
              : activeAdminSubtab === "moderation"
                ? renderModerationSubtab()
                : renderOverviewSubtab();

    root.innerHTML = `
      <div class="view-header">
        <div>
          <h1 class="view-title">
            <span class="ico-badge is-lg tone-rose" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 3l7 3v6c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6l7-3Z" fill="currentColor" fill-opacity="0.18"/>
                <path d="M9.5 12l1.8 1.8 3.5-3.6"/>
              </svg>
            </span>
            Admin Control Center
          </h1>
          <p class="view-subtitle">เสกของทุกอย่างในเกม จัดการประกาศ โค้ดรางวัลกลาง บัฟกิจกรรม สมาชิก ส่งของขวัญ และดูแลห้องทั้งหมดแบบ Realtime</p>
        </div>
        <div class="vault-subtabs" role="tablist" aria-label="แท็บย่อย Admin">
          <button type="button" class="pill-chip ${activeAdminSubtab === "conjure" ? "is-active" : ""}" data-admin-subtab="conjure">🪄 เสกของทุกอย่าง</button>
          <button type="button" class="pill-chip ${activeAdminSubtab === "overview" ? "is-active" : ""}" data-admin-subtab="overview">ภาพรวม &amp; ประกาศ</button>
          <button type="button" class="pill-chip ${activeAdminSubtab === "codes" ? "is-active" : ""}" data-admin-subtab="codes">โค้ดกลาง</button>
          <button type="button" class="pill-chip ${activeAdminSubtab === "events" ? "is-active" : ""}" data-admin-subtab="events">กิจกรรม &amp; เรท</button>
          <button type="button" class="pill-chip ${activeAdminSubtab === "users" ? "is-active" : ""}" data-admin-subtab="users">สมาชิก &amp; แจกของ</button>
          <button type="button" class="pill-chip ${activeAdminSubtab === "moderation" ? "is-active" : ""}" data-admin-subtab="moderation">ดูแลห้อง &amp; เทรด</button>
        </div>
      </div>
      ${panelHtml}
      ${
        activeAdminSubtab === "overview" || activeAdminSubtab === "users" || activeAdminSubtab === "conjure"
          ? `<article class="bento-card" style="margin-top:16px;border:1.5px solid #facc15;background:linear-gradient(135deg, rgba(254,240,138,0.16), rgba(245,158,11,0.1));">
              <div class="card-header" style="margin-bottom:8px;">
                <div class="card-title-group">
                  <span class="card-badge badge-amber">ADMIN EXCLUSIVE LEGENDS</span>
                  <h2 class="card-title">⚡ แจกตัวพิเศษ Exclusive (พิคาชู · โกคู · ลูฟี่ · นารูโตะ)</h2>
                </div>
              </div>
              <p class="view-subtitle" style="margin:0 0 12px;">
                ตัวละคร Exclusive ทั้ง 4 ตัวไม่สามารถซื้อหรือสุ่มได้ — กดเสกให้ตัวเอง (ร่างสูงสุด Stage 5) หรือส่งเข้า Mailbox แจกผู้เล่นทุกคนได้ทันที!
              </p>
              <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
                <button type="button" class="btn-pill btn-gacha-gold btn-sm" data-admin-grant-excl="pikachu">⚡ เสกพิคาชู (Stage 5)</button>
                <button type="button" class="btn-pill btn-gacha-gold btn-sm" data-admin-grant-excl="goku">🥋 เสกโกคู (Ultra Instinct)</button>
                <button type="button" class="btn-pill btn-gacha-gold btn-sm" data-admin-grant-excl="luffy">👒 เสกลูฟี่ (Gear 5 นิกะ)</button>
                <button type="button" class="btn-pill btn-gacha-gold btn-sm" data-admin-grant-excl="naruto">🍥 เสกนารูโตะ (Baryon Mode)</button>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button type="button" class="btn-pill btn-lime btn-sm" data-admin-mail-excl="pikachu">🎁 แจกพิคาชูทั้งห้อง</button>
                <button type="button" class="btn-pill btn-lime btn-sm" data-admin-mail-excl="goku">🎁 แจกโกคูทั้งห้อง</button>
                <button type="button" class="btn-pill btn-lime btn-sm" data-admin-mail-excl="luffy">🎁 แจกลูฟี่ทั้งห้อง</button>
                <button type="button" class="btn-pill btn-lime btn-sm" data-admin-mail-excl="naruto">🎁 แจกนารูโตะทั้งห้อง</button>
              </div>
            </article>`
          : ""
      }
    `;

    bindAdminEvents(root);
  }

  function bindAdminEvents(root) {
    // Subtabs
    root.querySelectorAll("[data-admin-subtab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeAdminSubtab = btn.dataset.adminSubtab;
        storage.set(ADMIN_SUBTAB_KEY, activeAdminSubtab);
        renderAdminView();
        if (activeAdminSubtab === "moderation") {
          loadModerationData();
        }
      });
    });

    // Omnipotent Conjure Panel helper: dispatch to self OR Mailbox
    async function dispatchConjure(payload, title = "🪄 ของขวัญพิเศษจากแอดมิน!", message = "") {
      const target = root.querySelector("#adm-conjure-target")?.value || conjureTargetUid || "__SELF__";
      conjureTargetUid = target;

      const hasAnything =
        Number(payload.tokens) > 0 ||
        Number(payload.stardust) > 0 ||
        Number(payload.petExp) > 0 ||
        payload.cardId ||
        payload.cardRarity ||
        payload.unlockAllCards ||
        payload.petId ||
        payload.accessoryId ||
        payload.roomId ||
        payload.unlockAllBadges ||
        payload.pityReady;

      if (!hasAnything) {
        toast("กรุณาเลือกของที่จะเสกอย่างน้อย 1 อย่างครับ", "warn");
        return;
      }

      if (target === "__SELF__") {
        applyConjurePayloadLocally(payload, title);
        return;
      }

      if (!FB || !FB.db) {
        toast("ต้องเชื่อมต่อ Firebase เพื่อส่งของเข้า Mailbox ให้ผู้เล่นอื่น", "warn");
        return;
      }

      const giftId = `cj_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const giftDoc = {
        id: giftId,
        title,
        message,
        ...payload,
        fromName: currentUser?.displayName || currentUser?.email || "Admin",
        createdAt: Date.now(),
        claimed: false
      };

      try {
        if (target === "__ALL__") {
          await FB.getGlobalGiftsRef(giftId).set(giftDoc);
          toast("🌍🪄 เสกของส่งเข้า Mailbox ให้ทุกคนทั้งห้องเรียบร้อย!", "success");
        } else {
          await FB.getUserRef(target, `gifts/${giftId}`).set(giftDoc);
          toast("🎁🪄 เสกของส่งเข้า Mailbox ผู้เล่นที่เลือกเรียบร้อย!", "success");
        }
      } catch (err) {
        toast(`ส่งของไม่สำเร็จ: ${err?.message || err}`, "warn");
      }
    }

    root.querySelector("#adm-conjure-target")?.addEventListener("change", (e) => {
      conjureTargetUid = e.target.value;
    });

    root.querySelector("#adm-cj-card-search")?.addEventListener("input", (e) => {
      conjureCardSearch = e.target.value;
      renderAdminView();
      const inp = document.getElementById("adm-cj-card-search");
      if (inp) {
        inp.focus();
        inp.setSelectionRange(inp.value.length, inp.value.length);
      }
    });

    root.querySelectorAll("[data-conjure-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.conjurePreset;
        if (key === "rich") {
          dispatchConjure({ tokens: 500, stardust: 50000 }, "💎 แพ็กเศรษฐีจากแอดมิน!");
        } else if (key === "all-pets") {
          dispatchConjure({ petId: "__ALL__", petStage: 5, petShiny: true }, "👑 ปลดล็อกสัตว์เลี้ยงครบ 21 ตัว (Stage 5 + Shiny)!");
        } else if (key === "all-decor") {
          dispatchConjure({ accessoryId: "__ALL__", roomId: "__ALL__" }, "🎀 ปลดล็อกของแต่ง & ธีมห้องทั้งหมด!");
        } else if (key === "all-cards") {
          dispatchConjure({ unlockAllCards: true }, "🃏 ปลดล็อกการ์ดทั้งหมดทุกใบในเกม!");
        } else if (key === "god-mode") {
          dispatchConjure(
            {
              tokens: 999,
              stardust: 99999,
              petExp: 25000,
              unlockAllCards: true,
              petId: "__ALL__",
              petStage: 5,
              petShiny: true,
              accessoryId: "__ALL__",
              roomId: "__ALL__",
              unlockAllBadges: true,
              pityReady: true
            },
            "🏆 GOD MODE — ปลดล็อกทุกอย่างในเกม 100%!"
          );
        }
      });
    });

    root.querySelector("#admin-conjure-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const tokens = Math.max(0, Math.floor(Number(root.querySelector("#adm-cj-tokens")?.value) || 0));
      const stardust = Math.max(0, Math.floor(Number(root.querySelector("#adm-cj-stardust")?.value) || 0));
      const petExp = Math.max(0, Math.floor(Number(root.querySelector("#adm-cj-exp")?.value) || 0));
      const cardSel = root.querySelector("#adm-cj-card")?.value || "";
      const petSel = root.querySelector("#adm-cj-pet")?.value || "";
      const petStage = Number(root.querySelector("#adm-cj-stage")?.value) || 5;
      const petShiny = Boolean(root.querySelector("#adm-cj-shiny")?.checked);
      const accSel = root.querySelector("#adm-cj-acc")?.value || "";
      const roomSel = root.querySelector("#adm-cj-room")?.value || "";
      const unlockAllBadges = Boolean(root.querySelector("#adm-cj-badges")?.checked);
      const pityReady = Boolean(root.querySelector("#adm-cj-pity")?.checked);
      const title = root.querySelector("#adm-cj-title")?.value.trim() || "🪄 ของขวัญพิเศษจากแอดมิน!";
      const message = root.querySelector("#adm-cj-msg")?.value.trim() || "";

      const catalog = window.MyHavenPetRoom?.getCatalog?.() || { pets: [], accessories: [], rooms: [] };
      const payload = {
        tokens,
        stardust,
        petExp,
        unlockAllBadges,
        pityReady
      };

      if (cardSel === "__ALL_CARDS__") {
        payload.unlockAllCards = true;
      } else if (cardSel === "__RANDOM_SSR__") {
        payload.cardRarity = "SSR";
        payload.cardName = "การ์ดสุ่ม SSR";
      } else if (cardSel === "__RANDOM_SR__") {
        payload.cardRarity = "SR";
        payload.cardName = "การ์ดสุ่ม SR";
      } else if (cardSel) {
        const foundCard = window.MyHavenGacha?.getAllCards?.().find((c) => c.id === cardSel);
        if (foundCard) {
          payload.cardId = foundCard.id;
          payload.cardName = foundCard.name;
          payload.cardRarity = foundCard.rarity;
        }
      }

      if (petSel) {
        payload.petId = petSel;
        payload.petStage = petStage;
        payload.petShiny = petShiny;
        if (petSel !== "__ALL__") {
          const foundPet = catalog.pets.find((p) => p.id === petSel);
          if (foundPet) payload.petName = foundPet.name;
        }
      }

      if (accSel) {
        payload.accessoryId = accSel;
        if (accSel !== "__ALL__") {
          const foundAcc = catalog.accessories.find((a) => a.id === accSel);
          if (foundAcc) payload.accessoryName = foundAcc.label;
        }
      }

      if (roomSel) {
        payload.roomId = roomSel;
        if (roomSel !== "__ALL__") {
          const foundRm = catalog.rooms.find((r) => r.id === roomSel);
          if (foundRm) payload.roomName = foundRm.label;
        }
      }

      dispatchConjure(payload, title, message);
    });

    // Admin Exclusive Legends (Pikachu, Goku, Luffy, Naruto) Quick Grant & Broadcast
    const EXCL_LABELS = {
      pikachu: { icon: "⚡", name: "พิคาชู (Pikachu)" },
      goku: { icon: "🥋", name: "โกคู (Goku)" },
      luffy: { icon: "👒", name: "ลูฟี่ (Luffy)" },
      naruto: { icon: "🍥", name: "นารูโตะ (Naruto)" }
    };
    root.querySelectorAll("[data-admin-grant-excl]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pid = btn.dataset.adminGrantExcl;
        const meta = EXCL_LABELS[pid] || { icon: "⭐", name: pid };
        if (window.MyHavenPetRoom?.grantAdminPet?.(pid, 5, false)) {
          toast(`${meta.icon} เสก ${meta.name} ร่างสูงสุด Stage 5 เข้า Pet Room เรียบร้อย!`, "success");
        }
      });
    });
    root.querySelectorAll("[data-admin-mail-excl]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const pid = btn.dataset.adminMailExcl;
        const meta = EXCL_LABELS[pid] || { icon: "⭐", name: pid };
        if (!FB || !FB.db) {
          toast("ต้องเชื่อมต่อ Firebase เพื่อส่งของขวัญเข้า Mailbox", "warn");
          return;
        }
        try {
          const id = `excl_${pid}_${Date.now()}`;
          await FB.getGlobalGiftsRef(id).set({
            id,
            title: `${meta.icon} ของขวัญพิเศษจากแอดมิน: ${meta.name}!`,
            message: `ยินดีด้วย! แอดมินแจกตัวละคร Exclusive "${meta.name}" มาให้คุณแล้ว กดรับเพื่อพาเข้า Pet Room ได้เลย!`,
            tokens: 0,
            stardust: 50,
            petId: pid,
            petName: meta.name,
            petStage: 1,
            petShiny: false,
            fromName: currentUser?.displayName || currentUser?.email || "Admin",
            createdAt: Date.now(),
            createdBy: currentUser?.uid || "admin"
          });
          toast(`🎁 ส่ง ${meta.icon} ${meta.name} เข้า Mailbox ให้ทุกคนเรียบร้อย!`, "success");
        } catch (err) {
          toast(`ส่งไม่สำเร็จ: ${err?.message || err}`, "warn");
        }
      });
    });

    // Overview: jump to Gacha Manage
    root.querySelector("#admin-jump-gacha-manage")?.addEventListener("click", () => {
      switchTab("gacha");
      if (window.MyHavenGacha && typeof window.MyHavenGacha.openSubtab === "function") {
        window.MyHavenGacha.openSubtab("manage");
      }
    });

    // Overview: Announcement form
    root.querySelector("#admin-announcement-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const text = root.querySelector("#admin-ann-text").value.trim();
      const tone = root.querySelector("#admin-ann-tone").value;
      const enabled = root.querySelector("#admin-ann-enabled").checked && Boolean(text);
      try {
        await FB.getAdminConfigRef("announcement").set({
          enabled,
          text,
          tone,
          updatedAt: Date.now(),
          updatedBy: currentUser?.displayName || currentUser?.email || "Admin"
        });
        toast(enabled ? "เผยแพร่ประกาศให้ทุกคนเห็นแล้ว 📣" : "บันทึกประกาศ (ปิดแสดงผล) แล้ว", "success");
      } catch (err) {
        toast(`บันทึกประกาศไม่สำเร็จ: ${err?.message || err}`, "warn");
      }
    });

    root.querySelector("#admin-ann-disable-btn")?.addEventListener("click", async () => {
      try {
        await FB.getAdminConfigRef("announcement/enabled").set(false);
        toast("ปิดแถบประกาศแล้ว");
      } catch (err) {
        toast(`ปิดประกาศไม่สำเร็จ: ${err?.message || err}`, "warn");
      }
    });

    // Codes: type switcher
    root.querySelector("#adm-code-type")?.addEventListener("change", (e) => {
      codeCreateType = e.target.value;
      renderAdminView();
    });

    // Codes: create global code
    root.querySelector("#admin-create-code-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const rawKey = root.querySelector("#adm-code-key").value.trim().toUpperCase().replace(/\s+/g, "");
      if (!/^[A-Z0-9_-]{3,24}$/.test(rawKey)) {
        toast("รหัสโค้ดต้องยาว 3–24 ตัว (A-Z, 0-9, -, _ เท่านั้น)", "warn");
        return;
      }
      const type = codeCreateType;
      const amount = Math.max(0, Math.floor(Number(root.querySelector("#adm-code-amount")?.value) || 0));
      const tokens = Math.max(0, Math.floor(Number(root.querySelector("#adm-code-tokens")?.value) || 0));
      const stardust = Math.max(0, Math.floor(Number(root.querySelector("#adm-code-stardust")?.value) || 0));
      const cardRarity = root.querySelector("#adm-code-rarity")?.value || "SR";
      const maxUses = Math.max(0, Math.floor(Number(root.querySelector("#adm-code-max-user")?.value) || 0));
      const globalMaxUses = Math.max(0, Math.floor(Number(root.querySelector("#adm-code-max-global")?.value) || 0));
      const expiresAt = root.querySelector("#adm-code-expires")?.value || "";

      const parts = [];
      if (type === "bundle") {
        if (tokens > 0) parts.push(`+${tokens} เหรียญ ✦`);
        if (stardust > 0) parts.push(`+${stardust} เศษดาว ✧`);
      } else if (type === "tokens") parts.push(`+${amount} เหรียญสุ่ม ✦`);
      else if (type === "stardust") parts.push(`+${amount} เศษดาว ✧`);
      else if (type === "pity") parts.push(`ลด Pity ลง ${amount}`);
      else if (type === "card") parts.push(`การ์ด [${cardRarity}] 1 ใบ${stardust > 0 ? ` + ${stardust} ✧` : ""}`);

      const payload = {
        code: rawKey,
        type,
        amount,
        tokens,
        stardust,
        cardRarity,
        maxUses,
        globalMaxUses,
        usedCount: 0,
        expiresAt,
        label: parts.join(" & ") || "รางวัลกิจกรรม",
        active: true,
        createdAt: Date.now(),
        createdBy: currentUser?.displayName || currentUser?.email || "Admin"
      };

      try {
        await FB.getAdminConfigRef(`globalCodes/${rawKey}`).set(payload);
        toast(`สร้างโค้ดกลาง "${rawKey}" สำเร็จ! 🎟️`, "success");
      } catch (err) {
        toast(`สร้างโค้ดไม่สำเร็จ: ${err?.message || err}`, "warn");
      }
    });

    root.querySelectorAll("[data-view-claims]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.viewClaims;
        expandedClaimsCode = expandedClaimsCode === key ? "" : key;
        renderAdminView();
      });
    });

    root.querySelectorAll("[data-toggle-code]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const key = btn.dataset.toggleCode;
        const cur = globalCodesMap[key];
        if (!cur) return;
        try {
          await FB.getAdminConfigRef(`globalCodes/${key}/active`).set(cur.active === false);
          toast(cur.active === false ? `เปิดใช้งานโค้ด ${key} แล้ว` : `ปิดโค้ด ${key} ชั่วคราวแล้ว`);
        } catch (err) {
          toast(`อัปเดตไม่สำเร็จ: ${err?.message || err}`, "warn");
        }
      });
    });

    root.querySelectorAll("[data-delete-code]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const key = btn.dataset.deleteCode;
        try {
          await FB.getAdminConfigRef(`globalCodes/${key}`).remove();
          toast(`ลบโค้ดกลาง "${key}" แล้ว`);
        } catch (err) {
          toast(`ลบโค้ดไม่สำเร็จ: ${err?.message || err}`, "warn");
        }
      });
    });

    // Events: save
    root.querySelector("#admin-events-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const eventLabel = root.querySelector("#adm-evt-label").value.trim();
      const ssrRateBoost = Number(root.querySelector("#adm-evt-ssr").value) || 0;
      const tokenMultiplier = Number(root.querySelector("#adm-evt-token-mult").value) || 1;
      const checkboxes = Array.from(root.querySelectorAll(".admin-banner-cb"));
      const enabledCount = checkboxes.filter((cb) => cb.checked).length;
      if (checkboxes.length > 0 && enabledCount === 0) {
        toast("ต้องเปิดตู้อย่างน้อย 1 ตู้ครับ", "warn");
        return;
      }
      const disabledBanners = {};
      checkboxes.forEach((cb) => {
        if (!cb.checked && cb.dataset.bannerId) {
          disabledBanners[cb.dataset.bannerId] = true;
        }
      });

      try {
        await FB.getAdminConfigRef("events").set({
          eventLabel,
          ssrRateBoost,
          tokenMultiplier,
          disabledBanners,
          updatedAt: Date.now()
        });
        toast("อัปเดตบัฟกิจกรรมและตู้สุ่มทั้งเซิร์ฟเวอร์แล้ว ⚡", "success");
      } catch (err) {
        toast(`บันทึกกิจกรรมไม่สำเร็จ: ${err?.message || err}`, "warn");
      }
    });

    root.querySelector("#admin-events-reset-btn")?.addEventListener("click", async () => {
      try {
        await FB.getAdminConfigRef("events").set({ ...DEFAULT_EVENT_CONFIG, updatedAt: Date.now() });
        toast("รีเซ็ตค่ากิจกรรมกลับเป็นปกติแล้ว");
      } catch (err) {
        toast(`รีเซ็ตไม่สำเร็จ: ${err?.message || err}`, "warn");
      }
    });

    // Users: pick user for gift
    root.querySelectorAll("[data-pick-gift-user]").forEach((btn) => {
      btn.addEventListener("click", () => {
        giftTargetUid = btn.dataset.pickGiftUser;
        renderAdminView();
        root.querySelector("#adm-gift-title")?.focus();
      });
    });

    // Users: toggle admin role
    root.querySelectorAll("[data-toggle-admin-uid]").forEach((btn) => {
      btn.addEventListener("click", () => {
        setAdminRole(btn.dataset.toggleAdminUid, btn.dataset.nextAdmin === "1");
      });
    });

    // Users: send gift
    root.querySelector("#admin-send-gift-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const target = root.querySelector("#adm-gift-target").value;
      const title = root.querySelector("#adm-gift-title").value.trim() || "ของขวัญจากแอดมิน";
      const message = root.querySelector("#adm-gift-msg").value.trim();
      const tokens = Math.max(0, Math.floor(Number(root.querySelector("#adm-gift-tokens").value) || 0));
      const stardust = Math.max(0, Math.floor(Number(root.querySelector("#adm-gift-stardust").value) || 0));
      const cardSel = root.querySelector("#adm-gift-card").value;

      let cardId = "";
      let cardName = "";
      let cardRarity = "";
      if (cardSel === "__RANDOM_SSR__") {
        cardRarity = "SSR";
        cardName = "การ์ดสุ่ม SSR";
      } else if (cardSel === "__RANDOM_SR__") {
        cardRarity = "SR";
        cardName = "การ์ดสุ่ม SR";
      } else if (cardSel) {
        const gacha = window.MyHavenGacha;
        const found = gacha && typeof gacha.getAllCards === "function" ? gacha.getAllCards().find((c) => c.id === cardSel) : null;
        if (found) {
          cardId = found.id;
          cardName = found.name;
          cardRarity = found.rarity;
        }
      }

      if (tokens <= 0 && stardust <= 0 && !cardId && !cardRarity) {
        toast("กรุณาระบุรางวัลอย่างน้อย 1 อย่าง (เหรียญ เศษดาว หรือการ์ด)", "warn");
        return;
      }

      const giftId = `gift_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const payload = {
        id: giftId,
        title,
        message,
        tokens,
        stardust,
        cardId,
        cardName,
        cardRarity,
        fromName: currentUser?.displayName || currentUser?.email || "Admin",
        createdAt: Date.now(),
        claimed: false
      };

      try {
        if (target === "__ALL__") {
          await FB.getGlobalGiftsRef(giftId).set(payload);
          toast("ส่งของขวัญ Broadcast ให้สมาชิกทุกคนแล้ว! 🌍🎁", "success");
        } else {
          await FB.getUserRef(target, `gifts/${giftId}`).set(payload);
          toast("ส่งของขวัญเข้ากล่องจดหมายผู้เล่นเรียบร้อย! 🎁", "success");
        }
      } catch (err) {
        toast(`ส่งของขวัญไม่สำเร็จ: ${err?.message || err}`, "warn");
      }
    });

    // Moderation actions
    root.querySelector("#admin-mod-refresh-btn")?.addEventListener("click", loadModerationData);

    root.querySelectorAll("[data-clear-chat]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const chId = btn.dataset.clearChat;
        try {
          await FB.db.ref(`chats/${chId}/messages`).remove();
          toast(`ล้างข้อความในห้อง #${chId} แล้ว`);
          loadModerationData();
        } catch (err) {
          toast(`ล้างแชทไม่สำเร็จ: ${err?.message || err}`, "warn");
        }
      });
    });

    root.querySelectorAll("[data-delete-watch]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const roomId = btn.dataset.deleteWatch;
        try {
          await FB.db.ref(`watchParties/${roomId}`).remove();
          toast(`ปิดห้อง Watch Party ${roomId} แล้ว`);
          loadModerationData();
        } catch (err) {
          toast(`ปิดห้องไม่สำเร็จ: ${err?.message || err}`, "warn");
        }
      });
    });

    root.querySelectorAll("[data-cancel-trade]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const tradeId = btn.dataset.cancelTrade;
        try {
          await FB.db.ref(`trades/${tradeId}/status`).set("cancelled");
          toast("ยกเลิกรายการเทรดที่ค้างแล้ว");
          loadModerationData();
        } catch (err) {
          toast(`ยกเลิกไม่สำเร็จ: ${err?.message || err}`, "warn");
        }
      });
    });
  }

  /* ==================== FIREBASE SUBSCRIPTIONS ==================== */
  function attachAdminListeners(user) {
    detachAllListeners();
    adminsLoaded = false;

    if (!FB || !FB.db || !user) {
      adminsMap = {};
      personalGiftsMap = {};
      usersMap = {};
      notifyAdminChange();
      renderAnnouncementBanner();
      updateMailboxBadge();
      return;
    }

    syncUserProfile();
    // Apply immediately if user is in configured adminUids/adminEmails
    notifyAdminChange();

    // 1. Admins list
    attachListener(FB.getAdminsRef(), "value", (snap) => {
      adminsMap = snap.val() || {};
      adminsLoaded = true;
      notifyAdminChange();

      // Attach admin-only listeners once confirmed admin
      if (isAdmin(user) && !adminOnlyListenersAttached) {
        adminOnlyListenersAttached = true;
        attachListener(FB.db.ref("users"), "value", (uSnap) => {
          usersMap = uSnap.val() || {};
          if (document.getElementById("view-admin")?.classList.contains("is-active")) {
            renderAdminView();
          }
        });
        attachListener(FB.getAdminConfigRef("codeClaims"), "value", (cSnap) => {
          codeClaimsMap = cSnap.val() || {};
          if (document.getElementById("view-admin")?.classList.contains("is-active") && activeAdminSubtab === "codes") {
            renderAdminView();
          }
        });
      }
    });

    // If already confirmed admin via config allowlist, attach admin listeners right away
    if (isAdmin(user) && !adminOnlyListenersAttached) {
      adminOnlyListenersAttached = true;
      attachListener(FB.db.ref("users"), "value", (uSnap) => {
        usersMap = uSnap.val() || {};
        if (document.getElementById("view-admin")?.classList.contains("is-active")) {
          renderAdminView();
        }
      });
      attachListener(FB.getAdminConfigRef("codeClaims"), "value", (cSnap) => {
        codeClaimsMap = cSnap.val() || {};
        if (document.getElementById("view-admin")?.classList.contains("is-active") && activeAdminSubtab === "codes") {
          renderAdminView();
        }
      });
    }

    // 2. Announcement
    attachListener(FB.getAdminConfigRef("announcement"), "value", (snap) => {
      announcement = snap.val() || null;
      renderAnnouncementBanner();
      if (document.getElementById("view-admin")?.classList.contains("is-active") && activeAdminSubtab === "overview") {
        renderAdminView();
      }
    });

    // 3. Event Config
    attachListener(FB.getAdminConfigRef("events"), "value", (snap) => {
      eventConfig = { ...DEFAULT_EVENT_CONFIG, ...(snap.val() || {}) };
      notifyConfigChange();
      if (document.getElementById("view-admin")?.classList.contains("is-active")) {
        renderAdminView();
      }
    });

    // 4. Global Redeem Codes
    attachListener(FB.getAdminConfigRef("globalCodes"), "value", (snap) => {
      globalCodesMap = snap.val() || {};
      notifyConfigChange();
      if (document.getElementById("view-admin")?.classList.contains("is-active") && activeAdminSubtab === "codes") {
        renderAdminView();
      }
    });

    // 5. Personal Gifts & Global Gifts
    attachListener(FB.getUserRef(user.uid, "gifts"), "value", (snap) => {
      personalGiftsMap = snap.val() || {};
      updateMailboxBadge();
      if (document.getElementById("mailbox-modal-backdrop")?.classList.contains("is-open")) {
        renderMailboxModal();
      }
    });

    attachListener(FB.getGlobalGiftsRef(), "value", (snap) => {
      globalGiftsMap = snap.val() || {};
      updateMailboxBadge();
      if (document.getElementById("mailbox-modal-backdrop")?.classList.contains("is-open")) {
        renderMailboxModal();
      }
    });

    attachListener(FB.getUserRef(user.uid, "claimedGlobalGifts"), "value", (snap) => {
      const remote = snap.val() || {};
      claimedGlobalGiftsMap = { ...claimedGlobalGiftsMap, ...remote };
      storage.set(LOCAL_CLAIMED_GLOBAL_GIFTS_KEY, claimedGlobalGiftsMap);
      updateMailboxBadge();
      if (document.getElementById("mailbox-modal-backdrop")?.classList.contains("is-open")) {
        renderMailboxModal();
      }
    });
  }

  window.MyHavenAdmin = {
    isAdmin,
    hasAnyAdmin,
    canBootstrapAdmin,
    bootstrapFirstAdmin,
    setAdminRole,
    syncUserProfile,
    getEventConfig,
    getGlobalCodes,
    recordGlobalCodeClaim,
    getUnreadGiftsCount,
    render: renderAdminView
  };

  window.addEventListener("beforeunload", detachAllListeners);

  document.addEventListener("DOMContentLoaded", () => {
    initMailboxModal();
    notifyAdminChange();
    updateMailboxBadge();

    document.querySelectorAll('.nav-pill[data-tab="admin"], .mob-nav-item[data-tab="admin"]').forEach((btn) => {
      btn.addEventListener("click", () => {
        renderAdminView();
        if (activeAdminSubtab === "moderation") {
          loadModerationData();
        }
      });
    });

    if (FB && typeof FB.onAuthStateChanged === "function") {
      FB.onAuthStateChanged((user) => {
        currentUser = user || null;
        attachAdminListeners(currentUser);
      });
    }
  });
})();
