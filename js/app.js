/**
 * MyHaven — Core App Shell & Shared Utilities (Phase 1)
 */
(function () {
  const ACTIVE_TAB_KEY = "myhaven_active_tab";
  const VALID_TABS = ["home", "watch-party", "chat", "arcade", "vault"];

  const storage = {
    get(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        if (raw === null) return fallback;
        return JSON.parse(raw);
      } catch (err) {
        return fallback;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
      } catch (err) {
        toast("พื้นที่จัดเก็บ localStorage เต็มหรือไม่สามารถบันทึกได้", "warn");
        return false;
      }
    }
  };

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatDateThai(isoString) {
    if (!isoString) return "";
    try {
      const date = new Date(isoString);
      return date.toLocaleDateString("th-TH", {
        day: "numeric",
        month: "short",
        year: "2-digit"
      });
    } catch {
      return "";
    }
  }

  function toast(message, type = "default") {
    const container = document.getElementById("toast-container");
    if (!container) return;

    const item = document.createElement("div");
    item.className = `toast-item${type === "success" ? " is-success" : type === "warn" ? " is-warn" : ""}`;
    item.textContent = message;
    container.appendChild(item);

    setTimeout(() => {
      item.remove();
    }, 2600);
  }

  function switchTab(tabName) {
    const target = VALID_TABS.includes(tabName) ? tabName : "home";

    document.querySelectorAll(".nav-pill[data-tab]").forEach((btn) => {
      const isMatch = btn.dataset.tab === target;
      btn.classList.toggle("is-active", isMatch);
      btn.setAttribute("aria-selected", String(isMatch));
    });

    document.querySelectorAll(".view-section[data-view]").forEach((section) => {
      section.classList.toggle("is-active", section.dataset.view === target);
    });

    storage.set(ACTIVE_TAB_KEY, target);
  }

  function getUrlParams() {
    try {
      const params = new URLSearchParams(window.location.search);
      const tab = params.get("tab");
      const rawRoom = params.get("room");
      const room = rawRoom && /^\d{4}$/.test(rawRoom.trim()) ? rawRoom.trim() : null;
      const rawChannel = params.get("channel");
      const channel = rawChannel ? rawChannel.trim().replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 32) : null;
      return { tab, room, channel };
    } catch {
      return { tab: null, room: null, channel: null };
    }
  }

  function getInviteUrl(roomCode, targetTab = "arcade") {
    const safeTab = VALID_TABS.includes(targetTab) ? targetTab : "arcade";
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", safeTab);
      url.searchParams.set("room", String(roomCode));
      url.searchParams.delete("channel");
      return url.toString();
    } catch {
      return `${window.location.pathname}?tab=${safeTab}&room=${encodeURIComponent(roomCode)}`;
    }
  }

  function initNavigation() {
    document.querySelectorAll(".nav-pill[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        switchTab(btn.dataset.tab);
      });
    });

    const { tab, room, channel } = getUrlParams();
    if (room && tab === "watch-party") {
      window.MyHaven.initialWatchRoomCode = room;
      switchTab("watch-party");
      return;
    }

    if (room) {
      window.MyHaven.initialRoomCode = room;
      switchTab("arcade");
      return;
    }

    if (channel && tab === "chat") {
      window.MyHaven.initialChatChannel = channel;
      switchTab("chat");
      return;
    }

    if (tab && VALID_TABS.includes(tab)) {
      switchTab(tab);
      return;
    }

    const savedTab = storage.get(ACTIVE_TAB_KEY, "home");
    switchTab(savedTab);
  }

  function initHeaderDate() {
    const clockEl = document.getElementById("topbar-clock");
    if (clockEl) {
      const updateClock = () => {
        const now = new Date();
        const hh = String(now.getHours()).padStart(2, "0");
        const mm = String(now.getMinutes()).padStart(2, "0");
        clockEl.textContent = `${hh}:${mm}`;
      };
      updateClock();
      setInterval(updateClock, 10000);
    }

    const syncPill = document.getElementById("sync-status-pill");
    const syncText = document.getElementById("sync-status-text");
    const FB = window.MyHavenFirebase;
    if (syncPill && syncText) {
      const live = Boolean(FB && FB.isConfigured);
      syncPill.classList.toggle("is-offline", !live);
      syncText.textContent = live ? "Live" : "Local";
    }
  }

  window.MyHaven = {
    storage,
    escapeHtml,
    formatDateThai,
    toast,
    switchTab,
    getInviteUrl,
    initialRoomCode: null,
    initialWatchRoomCode: null,
    initialChatChannel: null
  };

  function initAuthModal() {
    const openBtn = document.getElementById("auth-open-btn");
    const closeBtn = document.getElementById("auth-close-btn");
    const backdrop = document.getElementById("auth-modal-backdrop");
    const body = document.getElementById("auth-modal-body");
    const navLabel = document.getElementById("auth-nav-label");
    const FB = window.MyHavenFirebase;
    if (!openBtn || !backdrop || !body) return;

    function closeModal() {
      backdrop.classList.remove("is-open");
      backdrop.setAttribute("aria-hidden", "true");
    }

    function renderAuthBody(user) {
      if (navLabel) {
        if (user) {
          const shortName = user.displayName || (user.email ? user.email.split("@")[0] : "Guest");
          navLabel.textContent = shortName.slice(0, 12);
        } else {
          navLabel.textContent = "Account";
        }
      }

      if (!FB || !FB.auth) {
        body.innerHTML = `
          <p class="view-subtitle" style="margin-bottom:10px;">
            ยังไม่ได้เชื่อมต่อ Firebase Auth หรืออยู่ในโหมดออฟไลน์ — สามารถใช้งานฟีเจอร์ localStorage ได้ตามปกติ
          </p>
        `;
        return;
      }

      if (user) {
        const authorized = FB.isAuthorizedUser(user);
        body.innerHTML = `
          <div class="auth-user-box">
            <div style="font-weight:800;font-size:1rem;">${escapeHtml(user.displayName || user.email || "ผู้ใช้โหมด Guest")}</div>
            <div class="view-subtitle" style="font-size:0.8rem;margin:2px 0 8px;">UID: <code>${escapeHtml(user.uid)}</code></div>
            <span class="count-pill" style="background:${authorized ? "var(--lime-soft)" : "var(--peach-soft)"};color:${authorized ? "var(--lime)" : "var(--peach)"};">
              ${authorized ? "✓ ได้รับสิทธิ์เข้าถึงพื้นที่ส่วนตัว" : "⚠️ ไม่อยู่ใน Allowlist"}
            </span>
          </div>
          <p class="helper-hint" style="margin:10px 0 14px;">
            คัดลอก UID ด้านบนไปใส่ใน <code>database.rules.json</code> / <code>storage.rules</code> เพื่อล็อกสิทธิ์เฉพาะบัญชีของคุณได้
          </p>
          <button type="button" class="btn-pill btn-ghost btn-full" id="auth-signout-btn">ออกจากระบบ</button>
        `;
        body.querySelector("#auth-signout-btn")?.addEventListener("click", async () => {
          await FB.signOut();
          toast("ออกจากระบบแล้ว");
        });
        return;
      }

      body.innerHTML = `
        <p class="view-subtitle" style="margin-bottom:12px;">
          เข้าสู่ระบบเพื่อยืนยันตัวตนตาม Security Rules ของ Firebase (Realtime Database & Storage)
        </p>
        <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:14px;">
          <button type="button" class="btn-pill btn-violet btn-full" id="auth-google-btn">เข้าสู่ระบบด้วย Google</button>
          <button type="button" class="btn-pill btn-lime btn-full" id="auth-anon-btn">เข้าสู่ระบบแบบ Guest (Anonymous)</button>
        </div>
        <form id="auth-email-form" style="display:flex;flex-direction:column;gap:8px;padding-top:12px;border-top:1px dashed var(--border-soft);">
          <input id="auth-email" class="field-input" type="email" placeholder="อีเมล" required />
          <input id="auth-pass" class="field-input" type="password" placeholder="รหัสผ่าน (อย่างน้อย 6 ตัว)" minlength="6" required />
          <div style="display:flex;gap:8px;">
            <button type="submit" class="btn-pill btn-dark btn-sm" style="flex:1;">ล็อกอิน Email</button>
            <button type="button" class="btn-pill btn-ghost btn-sm" id="auth-signup-btn" style="flex:1;">สมัครใหม่</button>
          </div>
        </form>
      `;

      body.querySelector("#auth-google-btn")?.addEventListener("click", async () => {
        try {
          await FB.signInWithGoogle();
          toast("เข้าสู่ระบบด้วย Google สำเร็จ!", "success");
          closeModal();
        } catch (err) {
          toast(`ล็อกอินไม่สำเร็จ: ${err.code || err.message} (ต้องเปิด Google Provider ใน Firebase Auth)`, "warn");
        }
      });

      body.querySelector("#auth-anon-btn")?.addEventListener("click", async () => {
        try {
          await FB.signInAnonymously();
          toast("เข้าสู่ระบบแบบ Guest สำเร็จ!", "success");
          closeModal();
        } catch (err) {
          toast(`ไม่สำเร็จ: ${err.code || err.message} (ต้องเปิด Anonymous ใน Firebase Auth)`, "warn");
        }
      });

      body.querySelector("#auth-email-form")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const email = body.querySelector("#auth-email").value.trim();
        const pass = body.querySelector("#auth-pass").value;
        try {
          await FB.signInWithEmail(email, pass);
          toast("เข้าสู่ระบบสำเร็จ!", "success");
          closeModal();
        } catch (err) {
          toast(`ล็อกอินไม่สำเร็จ: ${err.code || err.message}`, "warn");
        }
      });

      body.querySelector("#auth-signup-btn")?.addEventListener("click", async () => {
        const email = body.querySelector("#auth-email").value.trim();
        const pass = body.querySelector("#auth-pass").value;
        if (!email || pass.length < 6) {
          toast("กรุณากรอกอีเมลและรหัสผ่านอย่างน้อย 6 ตัวอักษร", "warn");
          return;
        }
        try {
          await FB.signUpWithEmail(email, pass);
          toast("สมัครสมาชิกและเข้าสู่ระบบแล้ว!", "success");
          closeModal();
        } catch (err) {
          toast(`สมัครไม่สำเร็จ: ${err.code || err.message}`, "warn");
        }
      });
    }

    openBtn.addEventListener("click", () => {
      backdrop.classList.add("is-open");
      backdrop.setAttribute("aria-hidden", "false");
      renderAuthBody(FB && FB.getCurrentUser ? FB.getCurrentUser() : null);
    });

    closeBtn?.addEventListener("click", closeModal);
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) closeModal();
    });

    if (FB && typeof FB.onAuthStateChanged === "function") {
      FB.onAuthStateChanged((user) => renderAuthBody(user));
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    initNavigation();
    initHeaderDate();
    initAuthModal();
  });
})();
