/**
 * MyHaven — Core App Shell & Shared Utilities (Phase 1)
 */
(function () {
  const ACTIVE_TAB_KEY = "myhaven_active_tab";
  const VALID_TABS = ["home", "watch-party", "chat", "arcade", "vault", "gacha", "admin"];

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
    let target = VALID_TABS.includes(tabName) ? tabName : "home";
    if (target === "admin" && !(window.MyHavenAdmin && window.MyHavenAdmin.isAdmin())) {
      target = "home";
    }

    document.querySelectorAll(".nav-pill[data-tab], .mob-nav-item[data-tab]").forEach((btn) => {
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
    document.querySelectorAll(".nav-pill[data-tab], .mob-nav-item[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        switchTab(btn.dataset.tab);
        if (window.innerWidth <= 768) {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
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

  const THEME_KEY = "myhaven_theme";

  function getPreferredTheme() {
    const saved = storage.get(THEME_KEY, null);
    if (saved === "dark" || saved === "light") return saved;
    if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
      return "dark";
    }
    return "light";
  }

  function applyTheme(theme, persist = false) {
    const next = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", next);
    if (persist) {
      storage.set(THEME_KEY, next);
    }
    const btn = document.getElementById("theme-toggle-btn");
    if (btn) {
      const isDark = next === "dark";
      btn.setAttribute("aria-pressed", String(isDark));
      btn.setAttribute("aria-label", isDark ? "สลับเป็นโหมดสว่าง" : "สลับเป็นโหมดมืด");
      btn.title = isDark ? "สลับเป็นโหมดสว่าง" : "สลับเป็นโหมดมืด";
    }
    window.dispatchEvent(new CustomEvent("myhaven:themechange", { detail: { theme: next } }));
    return next;
  }

  function initThemeToggle() {
    const initial = document.documentElement.getAttribute("data-theme") || getPreferredTheme();
    applyTheme(initial, false);

    const btn = document.getElementById("theme-toggle-btn");
    if (btn) {
      btn.addEventListener("click", () => {
        const current = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
        const next = current === "dark" ? "light" : "dark";
        applyTheme(next, true);
      });
    }

    if (window.matchMedia) {
      const mq = window.matchMedia("(prefers-color-scheme: dark)");
      const onChange = (e) => {
        const saved = storage.get(THEME_KEY, null);
        if (saved !== "dark" && saved !== "light") {
          applyTheme(e.matches ? "dark" : "light", false);
        }
      };
      if (typeof mq.addEventListener === "function") {
        mq.addEventListener("change", onChange);
      }
    }
  }

  const ICON_DEFS = {
    rain: {
      tone: "tone-sky",
      svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 15a4 4 0 0 1-.4-7.98A5.5 5.5 0 0 1 17.4 8.5 3.5 3.5 0 0 1 17 15H7Z" fill="currentColor" fill-opacity="0.18"/><path d="M8.5 18.2l-.9 2M12.5 18.2l-.9 2M16.5 18.2l-.9 2"/></svg>`
    },
    cafe: {
      tone: "tone-amber",
      svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 10h11v4.5A4.5 4.5 0 0 1 11.5 19h-2A4.5 4.5 0 0 1 5 14.5V10Z" fill="currentColor" fill-opacity="0.18"/><path d="M16 11h1.8a2.2 2.2 0 0 1 0 4.4H16M8.5 6.8c0-.9.6-1.3.6-2.2M12 6.8c0-.9.6-1.3.6-2.2"/></svg>`
    },
    lofi: {
      tone: "tone-peach",
      svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5" fill="currentColor" fill-opacity="0.16"/><circle cx="12" cy="12" r="2.8" fill="currentColor" fill-opacity="0.32"/><path d="M12 7.2a4.8 4.8 0 0 1 4.8 4.8"/></svg>`
    },
    cinema: {
      tone: "tone-rose",
      svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="6" width="17" height="13" rx="3" fill="currentColor" fill-opacity="0.16"/><path d="M3.5 10.5h17M8.5 6l2 4.5M14 6l2 4.5"/><path d="M10.8 13.3l3.4 2-3.4 2v-4Z" fill="currentColor"/></svg>`
    },
    chat: {
      tone: "tone-violet",
      svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5v6A2.5 2.5 0 0 1 16.5 15H11l-4 3.5V15H7.5A2.5 2.5 0 0 1 5 12.5v-6Z" fill="currentColor" fill-opacity="0.18"/><path d="M9 9.5h6M9 12h3.5"/></svg>`
    },
    arcade: {
      tone: "tone-sage",
      svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7.5" width="18" height="10" rx="4.5" fill="currentColor" fill-opacity="0.16"/><path d="M8.5 10.5v4M6.5 12.5h4"/><circle cx="15.5" cy="11.3" r="0.9" fill="currentColor"/><circle cx="17.5" cy="13.5" r="0.9" fill="currentColor"/></svg>`
    },
    cloud: {
      tone: "tone-sky",
      svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7.5 17.5h9.2a3.8 3.8 0 0 0 .5-7.56A5.6 5.6 0 0 0 6.3 8.8 4 4 0 0 0 7.5 17.5Z" fill="currentColor" fill-opacity="0.18"/><path d="M12 11v6M9.5 13.5L12 11l2.5 2.5"/></svg>`
    },
    gacha: {
      tone: "tone-violet",
      svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="3.5" width="15" height="17" rx="3" fill="currentColor" fill-opacity="0.16"/><path d="M12 8l1.3 2.7L16 12l-2.7 1.3L12 16l-1.3-2.7L8 12l2.7-1.3L12 8Z" fill="currentColor" stroke="none"/></svg>`
    }
  };

  function icon(name, sizeClass = "") {
    const def = ICON_DEFS[name];
    if (!def) return "";
    const cls = ["ico-badge", def.tone, sizeClass].filter(Boolean).join(" ");
    return `<span class="${cls}" aria-hidden="true">${def.svg}</span>`;
  }

  window.MyHaven = {
    storage,
    escapeHtml,
    formatDateThai,
    toast,
    switchTab,
    getInviteUrl,
    icon,
    theme: {
      get: () => (document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light"),
      set: (t) => applyTheme(t, true),
      toggle: () => applyTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark", true)
    },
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
        const adminApi = window.MyHavenAdmin;
        const isAdminUser = Boolean(adminApi && adminApi.isAdmin(user));
        const canBootstrap = Boolean(adminApi && adminApi.canBootstrapAdmin(user));

        body.innerHTML = `
          <div class="auth-user-box">
            <div style="font-weight:800;font-size:1rem;">${escapeHtml(user.displayName || user.email || "ผู้ใช้โหมด Guest")}</div>
            <div class="view-subtitle" style="font-size:0.8rem;margin:2px 0 8px;">UID: <code>${escapeHtml(user.uid)}</code></div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
              <span class="count-pill" style="background:${authorized ? "var(--lime-soft)" : "var(--peach-soft)"};color:${authorized ? "var(--lime)" : "var(--peach)"};">
                ${authorized ? "✓ ได้รับสิทธิ์เข้าถึงพื้นที่ส่วนตัว" : "⚠️ ไม่อยู่ใน Allowlist"}
              </span>
              ${isAdminUser ? `<span class="count-pill" style="background:rgba(244,63,94,0.14);color:#e11d48;">🛡️ Admin</span>` : ""}
            </div>
          </div>
          ${
            isAdminUser
              ? `<div style="margin:12px 0;"><button type="button" class="btn-pill btn-violet btn-full btn-sm" id="auth-open-admin-btn">🛡️ เปิดหน้า Admin Control Center</button></div>`
              : canBootstrap
                ? `<div class="admin-bootstrap-box">
                    <div style="font-weight:700;font-size:0.86rem;margin-bottom:4px;">🛡️ ยังไม่มีแอดมินในระบบ</div>
                    <p class="helper-hint" style="margin:0 0 10px;">คุณสามารถตั้งค่าบัญชีนี้เป็น Admin คนแรกได้ทันที (หลังตั้งแล้วจะมีเพียงแอดมินที่เพิ่มสิทธิ์ให้คนอื่นได้)</p>
                    <button type="button" class="btn-pill btn-ink btn-full btn-sm" id="auth-bootstrap-admin-btn">ตั้งบัญชีนี้เป็น Admin คนแรก</button>
                  </div>`
                : ""
          }
          <p class="helper-hint" style="margin:10px 0 14px;">
            คัดลอก UID ด้านบนไปใส่ใน <code>database.rules.json</code> / <code>storage.rules</code> เพื่อล็อกสิทธิ์เฉพาะบัญชีของคุณได้
          </p>
          <button type="button" class="btn-pill btn-ghost btn-full" id="auth-signout-btn">ออกจากระบบ</button>
        `;
        body.querySelector("#auth-open-admin-btn")?.addEventListener("click", () => {
          closeModal();
          switchTab("admin");
          window.MyHavenAdmin?.render?.();
        });
        body.querySelector("#auth-bootstrap-admin-btn")?.addEventListener("click", async () => {
          const ok = await window.MyHavenAdmin?.bootstrapFirstAdmin?.();
          if (ok) renderAuthBody(user);
        });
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
    window.addEventListener("myhaven:adminchange", () => {
      if (backdrop.classList.contains("is-open")) {
        renderAuthBody(FB && FB.getCurrentUser ? FB.getCurrentUser() : null);
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initThemeToggle();
    initNavigation();
    initHeaderDate();
    initAuthModal();
  });
})();
