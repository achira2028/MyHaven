/**
 * MyHaven — Personal PIN Lock & Seamless Cloud Sync
 * Replaces the old multi-form login modal with a sleek 4/6-digit PIN Lock Screen.
 * - First visit: Create a personal 4-digit or 6-digit PIN + nickname.
 * - Returning visits: Unlock with tactile keypad or keyboard (0-9, Backspace).
 * - Keeps Firebase Auth synced silently in the background (auto Anonymous if not signed in,
 *   or keeps existing Google/Email session intact so you never lose Gacha data or Admin rights).
 */
(function () {
  const { storage, escapeHtml, toast } = window.MyHaven;

  const PIN_CONFIG_KEY = "myhaven_pin_auth_v1";
  const SESSION_UNLOCK_KEY = "myhaven_pin_unlocked_session";

  function loadPinConfig() {
    return storage.get(PIN_CONFIG_KEY, null);
  }

  function savePinConfig(cfg) {
    storage.set(PIN_CONFIG_KEY, cfg);
  }

  async function hashPin(pin) {
    const raw = `myhaven_pin_salt_2026::${String(pin)}`;
    if (window.crypto && window.crypto.subtle && window.TextEncoder) {
      const buf = await window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw));
      return Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    }
    // Simple deterministic fallback for non-HTTPS file:// contexts
    let h = 2166136261;
    for (let i = 0; i < raw.length; i++) {
      h ^= raw.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return `fb_${(h >>> 0).toString(16)}`;
  }

  function isSessionUnlocked() {
    try {
      return sessionStorage.getItem(SESSION_UNLOCK_KEY) === "1";
    } catch {
      return false;
    }
  }

  function setSessionUnlocked(val) {
    try {
      if (val) sessionStorage.setItem(SESSION_UNLOCK_KEY, "1");
      else sessionStorage.removeItem(SESSION_UNLOCK_KEY);
    } catch {}
  }

  async function ensureBackgroundFirebaseSync() {
    const FB = window.MyHavenFirebase;
    if (!FB || !FB.auth) return;
    if (FB.getCurrentUser && FB.getCurrentUser()) return;
    // Wait briefly for Firebase Auth persistence to restore an existing user before signing in anonymously
    await new Promise((resolve) => setTimeout(resolve, 650));
    if (FB.getCurrentUser && FB.getCurrentUser()) return;
    try {
      await FB.signInAnonymously();
    } catch {
      // Offline or Anonymous provider disabled — local mode still works cleanly
    }
  }

  /* ==================== LOCK SCREEN OVERLAY STATE ==================== */
  let overlayEl = null;
  let mode = "unlock"; // unlock | setup | setup_confirm | change_old | change_new | change_confirm
  let pinLength = 4;
  let buffer = "";
  let tempFirstPin = "";
  let statusMsg = "";
  let isError = false;
  let canCancel = false;
  let draftName = "";

  function ensureOverlay() {
    if (overlayEl) return overlayEl;
    overlayEl = document.createElement("div");
    overlayEl.id = "myhaven-pin-overlay";
    overlayEl.className = "pin-lock-overlay";
    overlayEl.setAttribute("role", "dialog");
    overlayEl.setAttribute("aria-modal", "true");
    overlayEl.setAttribute("aria-label", "ปลดล็อก MyHaven");
    document.body.appendChild(overlayEl);
    return overlayEl;
  }

  function hideOverlay() {
    if (!overlayEl) return;
    overlayEl.classList.remove("is-open");
    document.body.classList.remove("is-pin-locked");
    setTimeout(() => {
      if (overlayEl && !overlayEl.classList.contains("is-open")) {
        overlayEl.innerHTML = "";
      }
    }, 240);
  }

  function getTitleAndSubtitle() {
    const cfg = loadPinConfig();
    const displayName = cfg?.nickname || storage.get("myhaven_player_name", "MyHaven");
    if (mode === "setup") {
      return {
        badge: "FIRST-TIME SETUP",
        title: "ตั้งรหัส PIN ส่วนตัว",
        sub: `เลือกรหัสลับ ${pinLength} หลักสำหรับเข้าพื้นที่ส่วนตัวของคุณ`
      };
    }
    if (mode === "setup_confirm") {
      return {
        badge: "CONFIRM PIN",
        title: "ยืนยันรหัส PIN อีกครั้ง",
        sub: `กรอกรหัส ${pinLength} หลักเดิมซ้ำเพื่อยืนยัน`
      };
    }
    if (mode === "change_old") {
      return {
        badge: "CHANGE PIN",
        title: "กรอกรหัส PIN เดิม",
        sub: "ยืนยันรหัสปัจจุบันก่อนตั้งรหัสใหม่"
      };
    }
    if (mode === "change_new") {
      return {
        badge: "NEW PIN",
        title: "ตั้งรหัส PIN ใหม่",
        sub: `กรอกรหัสใหม่ ${pinLength} หลัก`
      };
    }
    if (mode === "change_confirm") {
      return {
        badge: "CONFIRM NEW PIN",
        title: "ยืนยันรหัส PIN ใหม่",
        sub: `กรอกรหัสใหม่ ${pinLength} หลักอีกครั้ง`
      };
    }
    return {
      badge: "PRIVATE SPACE",
      title: `ยินดีต้อนรับกลับ, ${displayName}`,
      sub: `กรอกรหัส PIN ${pinLength} หลักเพื่อปลดล็อก MyHaven`
    };
  }

  function renderOverlay() {
    const el = ensureOverlay();
    const { badge, title, sub } = getTitleAndSubtitle();
    const showLenPicker = mode === "setup" || mode === "change_new";
    const showNameInput = mode === "setup";

    const dotsHtml = Array.from({ length: pinLength }, (_, i) => {
      const filled = i < buffer.length;
      return `<span class="pin-dot ${filled ? "is-filled" : ""} ${isError ? "is-error" : ""}"></span>`;
    }).join("");

    el.innerHTML = `
      <div class="pin-lock-card ${isError ? "is-shaking" : ""}">
        <div class="pin-brand-mark">
          <span class="pin-brand-ico">🔐</span>
          <span class="pin-badge">${escapeHtml(badge)}</span>
        </div>

        <h1 class="pin-title">${escapeHtml(title)}</h1>
        <p class="pin-subtitle">${escapeHtml(sub)}</p>

        ${
          showNameInput
            ? `<div class="pin-name-wrap">
                 <input type="text" id="pin-nickname-input" class="field-input pin-name-input" placeholder="ตั้งชื่อเล่นของคุณ (เช่น Fight)" maxlength="24" value="${escapeHtml(draftName)}" />
               </div>`
            : ""
        }

        ${
          showLenPicker
            ? `<div class="pin-len-toggle">
                 <button type="button" class="pill-chip ${pinLength === 4 ? "is-active" : ""}" data-pin-len="4">4 หลัก</button>
                 <button type="button" class="pill-chip ${pinLength === 6 ? "is-active" : ""}" data-pin-len="6">6 หลัก</button>
               </div>`
            : ""
        }

        <div class="pin-dots-row" aria-label="รหัส PIN">${dotsHtml}</div>

        <div class="pin-status ${isError ? "is-error" : ""}">${escapeHtml(statusMsg)}</div>

        <div class="pin-keypad">
          ${["1", "2", "3", "4", "5", "6", "7", "8", "9"]
            .map((d) => `<button type="button" class="pin-key" data-pin-digit="${d}">${d}</button>`)
            .join("")}
          <button type="button" class="pin-key is-util" id="pin-clear-btn" title="ล้างทั้งหมด">ล้าง</button>
          <button type="button" class="pin-key" data-pin-digit="0">0</button>
          <button type="button" class="pin-key is-util" id="pin-back-btn" title="ลบทีละตัว">⌫</button>
        </div>

        <div class="pin-footer-links">
          ${
            canCancel
              ? `<button type="button" class="text-btn" id="pin-cancel-btn">ยกเลิก</button>`
              : mode === "unlock"
              ? `<button type="button" class="text-btn" id="pin-forgot-btn">ลืมรหัส PIN?</button>`
              : mode === "setup_confirm"
              ? `<button type="button" class="text-btn" id="pin-back-setup-btn">← กลับไปตั้งใหม่</button>`
              : ""
          }
        </div>
      </div>
    `;

    el.querySelector("#pin-nickname-input")?.addEventListener("input", (e) => {
      draftName = e.target.value;
    });

    el.querySelectorAll("[data-pin-len]").forEach((btn) => {
      btn.addEventListener("click", () => {
        pinLength = Number(btn.dataset.pinLen) || 4;
        buffer = "";
        statusMsg = "";
        isError = false;
        renderOverlay();
      });
    });

    el.querySelectorAll("[data-pin-digit]").forEach((btn) => {
      btn.addEventListener("click", () => pushDigit(btn.dataset.pinDigit));
    });
    el.querySelector("#pin-clear-btn")?.addEventListener("click", () => {
      buffer = "";
      isError = false;
      statusMsg = "";
      renderOverlay();
    });
    el.querySelector("#pin-back-btn")?.addEventListener("click", popDigit);
    el.querySelector("#pin-cancel-btn")?.addEventListener("click", () => hideOverlay());
    el.querySelector("#pin-back-setup-btn")?.addEventListener("click", () => {
      mode = "setup";
      buffer = "";
      tempFirstPin = "";
      statusMsg = "";
      isError = false;
      renderOverlay();
    });
    el.querySelector("#pin-forgot-btn")?.addEventListener("click", () => {
      const ok = window.confirm(
        "ต้องการรีเซ็ตรหัส PIN เพื่อตั้งรหัสใหม่หรือไม่? (ข้อมูลการ์ดและไฟล์ของคุณจะไม่หาย)"
      );
      if (!ok) return;
      const oldCfg = loadPinConfig();
      draftName = oldCfg?.nickname || storage.get("myhaven_player_name", "Fight");
      storage.set(PIN_CONFIG_KEY, null);
      mode = "setup";
      pinLength = 4;
      buffer = "";
      tempFirstPin = "";
      statusMsg = "ตั้งรหัส PIN ใหม่ได้เลยครับ";
      isError = false;
      renderOverlay();
    });
  }

  function triggerError(msg) {
    isError = true;
    statusMsg = msg;
    window.MyHavenCardGames?.playSfx?.("lose");
    renderOverlay();
    setTimeout(() => {
      buffer = "";
      isError = false;
      renderOverlay();
    }, 520);
  }

  async function handleCompletePin(entered) {
    const cfg = loadPinConfig();

    if (mode === "unlock") {
      const hashed = await hashPin(entered);
      if (cfg && hashed === cfg.hash) {
        setSessionUnlocked(true);
        window.MyHavenCardGames?.playSfx?.("win");
        hideOverlay();
        ensureBackgroundFirebaseSync();
        window.dispatchEvent(new CustomEvent("myhaven:pinchange"));
        toast("🔓 ปลดล็อก MyHaven เรียบร้อย!", "success");
      } else {
        triggerError("รหัส PIN ไม่ถูกต้อง ลองใหม่อีกครั้ง");
      }
      return;
    }

    if (mode === "setup") {
      tempFirstPin = entered;
      mode = "setup_confirm";
      buffer = "";
      statusMsg = "";
      isError = false;
      window.MyHavenCardGames?.playSfx?.("flip");
      renderOverlay();
      return;
    }

    if (mode === "setup_confirm") {
      if (entered !== tempFirstPin) {
        triggerError("รหัสยืนยันไม่ตรงกัน ลองกรอกอีกครั้ง");
        return;
      }
      const hashed = await hashPin(entered);
      const cleanName = (draftName || "").trim() || storage.get("myhaven_player_name", "Fight");
      storage.set("myhaven_player_name", cleanName);
      savePinConfig({
        hash: hashed,
        length: pinLength,
        nickname: cleanName,
        updatedAt: Date.now()
      });
      setSessionUnlocked(true);
      window.MyHavenCardGames?.playSfx?.("win");
      hideOverlay();
      ensureBackgroundFirebaseSync();
      window.dispatchEvent(new CustomEvent("myhaven:pinchange"));
      toast("🔐 ตั้งรหัส PIN ส่วนตัวเรียบร้อยแล้ว!", "success");
      return;
    }

    if (mode === "change_old") {
      const hashed = await hashPin(entered);
      if (cfg && hashed === cfg.hash) {
        mode = "change_new";
        buffer = "";
        statusMsg = "";
        isError = false;
        window.MyHavenCardGames?.playSfx?.("flip");
        renderOverlay();
      } else {
        triggerError("รหัส PIN เดิมไม่ถูกต้อง");
      }
      return;
    }

    if (mode === "change_new") {
      tempFirstPin = entered;
      mode = "change_confirm";
      buffer = "";
      statusMsg = "";
      isError = false;
      window.MyHavenCardGames?.playSfx?.("flip");
      renderOverlay();
      return;
    }

    if (mode === "change_confirm") {
      if (entered !== tempFirstPin) {
        triggerError("รหัสยืนยันไม่ตรงกัน ลองกรอกอีกครั้ง");
        return;
      }
      const hashed = await hashPin(entered);
      savePinConfig({
        ...(cfg || {}),
        hash: hashed,
        length: pinLength,
        updatedAt: Date.now()
      });
      window.MyHavenCardGames?.playSfx?.("win");
      hideOverlay();
      window.dispatchEvent(new CustomEvent("myhaven:pinchange"));
      toast("🔑 เปลี่ยนรหัส PIN เรียบร้อยแล้ว!", "success");
    }
  }

  function pushDigit(digit) {
    if (isError) return;
    if (buffer.length >= pinLength) return;
    buffer += String(digit);
    window.MyHavenCardGames?.playSfx?.("flip");
    renderOverlay();
    if (buffer.length === pinLength) {
      const entered = buffer;
      setTimeout(() => handleCompletePin(entered), 120);
    }
  }

  function popDigit() {
    if (isError || buffer.length === 0) return;
    buffer = buffer.slice(0, -1);
    renderOverlay();
  }

  function openLockScreen(nextMode = "unlock", allowCancel = false) {
    const cfg = loadPinConfig();
    mode = nextMode;
    canCancel = allowCancel;
    pinLength = cfg?.length === 6 ? 6 : 4;
    buffer = "";
    tempFirstPin = "";
    statusMsg = "";
    isError = false;
    draftName = cfg?.nickname || storage.get("myhaven_player_name", "Fight");

    const el = ensureOverlay();
    renderOverlay();
    el.classList.add("is-open");
    document.body.classList.add("is-pin-locked");
  }

  function lockNow() {
    setSessionUnlocked(false);
    const cfg = loadPinConfig();
    openLockScreen(cfg ? "unlock" : "setup", false);
  }

  function startChangePin() {
    const cfg = loadPinConfig();
    if (!cfg) {
      openLockScreen("setup", true);
    } else {
      openLockScreen("change_old", true);
    }
  }

  function updateNickname(newName) {
    const clean = String(newName || "").trim().slice(0, 24);
    if (!clean) return false;
    storage.set("myhaven_player_name", clean);
    const cfg = loadPinConfig();
    if (cfg) {
      savePinConfig({ ...cfg, nickname: clean, updatedAt: Date.now() });
    }
    window.dispatchEvent(new CustomEvent("myhaven:pinchange"));
    return true;
  }

  function getNickname() {
    const cfg = loadPinConfig();
    return cfg?.nickname || storage.get("myhaven_player_name", "MyHaven");
  }

  // Keyboard support when PIN screen is open
  document.addEventListener("keydown", (e) => {
    if (!overlayEl || !overlayEl.classList.contains("is-open")) return;
    if (document.activeElement && document.activeElement.id === "pin-nickname-input") return;
    if (/^[0-9]$/.test(e.key)) {
      e.preventDefault();
      pushDigit(e.key);
    } else if (e.key === "Backspace") {
      e.preventDefault();
      popDigit();
    } else if (e.key === "Escape" && canCancel) {
      e.preventDefault();
      hideOverlay();
    }
  });

  window.MyHavenPinAuth = {
    hasPin: () => Boolean(loadPinConfig()),
    getNickname,
    updateNickname,
    lockNow,
    startChangePin,
    ensureBackgroundFirebaseSync
  };

  document.addEventListener("DOMContentLoaded", () => {
    const cfg = loadPinConfig();
    if (!cfg) {
      openLockScreen("setup", false);
    } else if (!isSessionUnlocked()) {
      openLockScreen("unlock", false);
    } else {
      ensureBackgroundFirebaseSync();
    }
  });
})();
