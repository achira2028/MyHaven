/**
 * MyHaven — Phase 3 Hangout Modules
 * 1. Watch Party: YouTube IFrame Player API + Queue + Drift (~1.5s) & updatedBy Sync
 *    + Autoplay Unlock + Live Room Chat + Floating Reactions
 * 2. Main Realtime Chat: Channels / Private Rooms + Interactive Cards (Meal & Vault)
 */
(function () {
  const { storage, escapeHtml, toast, getInviteUrl, switchTab, icon } = window.MyHaven;
  const FB = window.MyHavenFirebase || { isConfigured: false, db: null };

  const PLAYER_ID_KEY = "myhaven_player_id";
  const PLAYER_NAME_KEY = "myhaven_player_name";
  const CHAT_CHANNEL_KEY = "myhaven_chat_channel";
  const WP_ROOM_KEY = "myhaven_wp_last_room";

  function getClientId() {
    let id = storage.get(PLAYER_ID_KEY, null);
    if (!id) {
      id = `u_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
      storage.set(PLAYER_ID_KEY, id);
    }
    return id;
  }

  const MY_CLIENT_ID = getClientId();

  function getNickname() {
    return storage.get(PLAYER_NAME_KEY, "Me");
  }

  function setNickname(name) {
    const clean = String(name || "").trim().slice(0, 20) || "Me";
    storage.set(PLAYER_NAME_KEY, clean);
    return clean;
  }

  function formatTimeShort(ts) {
    if (!ts) return "";
    try {
      return new Date(ts).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" });
    } catch {
      return "";
    }
  }

  function extractYouTubeId(rawInput) {
    const text = String(rawInput || "").trim();
    if (!text) return null;
    if (/^[a-zA-Z0-9_-]{11}$/.test(text)) return text;

    try {
      const url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
      const host = url.hostname.replace(/^www\./i, "").toLowerCase();
      if (host === "youtu.be") {
        const id = url.pathname.split("/").filter(Boolean)[0];
        return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
      }
      if (host.includes("youtube.com")) {
        const v = url.searchParams.get("v");
        if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
        const parts = url.pathname.split("/").filter(Boolean);
        if ((parts[0] === "shorts" || parts[0] === "embed" || parts[0] === "live") && parts[1]) {
          return /^[a-zA-Z0-9_-]{11}$/.test(parts[1]) ? parts[1] : null;
        }
      }
    } catch {
      return null;
    }
    return null;
  }

  /* =========================================================
     YOUTUBE IFRAME API LOADER BRIDGE
     ========================================================= */
  let ytApiReady = Boolean(window.YT && window.YT.Player);
  const ytReadyCallbacks = [];

  const prevYtCb = window.onYouTubeIframeAPIReady;
  window.onYouTubeIframeAPIReady = function () {
    ytApiReady = true;
    if (typeof prevYtCb === "function") {
      try {
        prevYtCb();
      } catch {
        // ignore
      }
    }
    while (ytReadyCallbacks.length > 0) {
      const fn = ytReadyCallbacks.shift();
      try {
        fn();
      } catch {
        // ignore
      }
    }
  };

  function whenYtReady(cb) {
    if (ytApiReady || (window.YT && window.YT.Player)) {
      ytApiReady = true;
      cb();
    } else {
      ytReadyCallbacks.push(cb);
    }
  }

  /* =========================================================
     1. WATCH PARTY MODULE
     ========================================================= */
  const DRIFT_THRESHOLD_SEC = 1.5;
  const REACTIONS = ["🔥", "🫶", "😂", "👏", "🍿", "✨"];

  const wp = {
    roomId: null,
    ytPlayer: null,
    ytReady: false,
    isApplyingRemoteSync: false,
    remoteSyncTimer: null,
    autoplayCheckTimer: null,
    needAutoplayUnlock: false,
    playerState: null, // { videoId, title, state, position, updatedAt, updatedBy }
    queue: [], // [{ id, videoId, title, addedBy }]
    messages: [], // [{ id, sender, senderId, text, createdAt }]
    refs: {
      player: null,
      queue: null,
      messages: null,
      reactions: null
    },
    cbs: {
      player: null,
      queue: null,
      messages: null,
      reactions: null
    },
    joinedAt: 0
  };

  function detachWatchPartyListeners() {
    if (wp.refs.player && wp.cbs.player) wp.refs.player.off("value", wp.cbs.player);
    if (wp.refs.queue && wp.cbs.queue) wp.refs.queue.off("value", wp.cbs.queue);
    if (wp.refs.messages && wp.cbs.messages) wp.refs.messages.off("value", wp.cbs.messages);
    if (wp.refs.reactions && wp.cbs.reactions) wp.refs.reactions.off("child_added", wp.cbs.reactions);
    wp.refs = { player: null, queue: null, messages: null, reactions: null };
    wp.cbs = { player: null, queue: null, messages: null, reactions: null };

    if (wp.remoteSyncTimer) {
      clearTimeout(wp.remoteSyncTimer);
      wp.remoteSyncTimer = null;
    }
    if (wp.autoplayCheckTimer) {
      clearTimeout(wp.autoplayCheckTimer);
      wp.autoplayCheckTimer = null;
    }
  }

  function destroyYtPlayer() {
    if (wp.ytPlayer && typeof wp.ytPlayer.destroy === "function") {
      try {
        wp.ytPlayer.destroy();
      } catch {
        // ignore
      }
    }
    wp.ytPlayer = null;
    wp.ytReady = false;
  }

  function leaveWatchParty(silent = false) {
    detachWatchPartyListeners();
    destroyYtPlayer();
    wp.roomId = null;
    wp.playerState = null;
    wp.queue = [];
    wp.messages = [];
    wp.needAutoplayUnlock = false;
    if (!silent) toast("ออกจากห้อง Watch Party แล้ว");
    renderWatchPartyShell();
  }

  function setAutoplayBanner(show) {
    wp.needAutoplayUnlock = show;
    const banner = document.getElementById("wp-autoplay-banner");
    if (banner) {
      banner.style.display = show ? "flex" : "none";
    }
  }

  function markApplyingRemote() {
    wp.isApplyingRemoteSync = true;
    clearTimeout(wp.remoteSyncTimer);
    wp.remoteSyncTimer = setTimeout(() => {
      wp.isApplyingRemoteSync = false;
    }, 750);
  }

  function computeTargetPosition(stateObj) {
    if (!stateObj) return 0;
    const base = Number(stateObj.position) || 0;
    if (stateObj.state === "playing" && stateObj.updatedAt) {
      const elapsedSec = Math.max(0, (Date.now() - Number(stateObj.updatedAt)) / 1000);
      return base + elapsedSec;
    }
    return base;
  }

  function pushPlayerState(patch) {
    if (!wp.roomId) return;
    const next = {
      videoId: patch.videoId !== undefined ? patch.videoId : wp.playerState?.videoId || "",
      title: patch.title !== undefined ? patch.title : wp.playerState?.title || "",
      state: patch.state || wp.playerState?.state || "paused",
      position: typeof patch.position === "number" ? Math.max(0, Number(patch.position.toFixed(2))) : 0,
      updatedAt: Date.now(),
      updatedBy: MY_CLIENT_ID
    };

    wp.playerState = next;
    if (FB.isConfigured && FB.db) {
      FB.getWatchPartyRef(wp.roomId).child("player").set(next);
    } else {
      applyRemotePlayerState(next, true);
    }
  }

  function ensureYtPlayer(initialVideoId) {
    const mount = document.getElementById("wp-yt-mount");
    if (!mount) return;

    const emptyOverlay = document.getElementById("wp-empty-stage");
    if (emptyOverlay) {
      emptyOverlay.style.display = initialVideoId ? "none" : "flex";
    }
    if (!initialVideoId) return;

    if (wp.ytPlayer) return;

    whenYtReady(() => {
      if (wp.ytPlayer || !document.getElementById("wp-yt-mount")) return;
      wp.ytPlayer = new window.YT.Player("wp-yt-mount", {
        videoId: initialVideoId,
        playerVars: {
          rel: 0,
          modestbranding: 1,
          playsinline: 1
        },
        events: {
          onReady: () => {
            wp.ytReady = true;
            if (wp.playerState && wp.playerState.videoId) {
              applyRemotePlayerState(wp.playerState, true);
            }
          },
          onStateChange: (event) => {
            if (!wp.ytReady || wp.isApplyingRemoteSync) return;
            const YTState = window.YT.PlayerState;
            const currentPos = typeof wp.ytPlayer.getCurrentTime === "function" ? wp.ytPlayer.getCurrentTime() : 0;

            if (event.data === YTState.PLAYING) {
              setAutoplayBanner(false);
              pushPlayerState({ state: "playing", position: currentPos });
            } else if (event.data === YTState.PAUSED) {
              pushPlayerState({ state: "paused", position: currentPos });
            } else if (event.data === YTState.ENDED) {
              playNextInQueue();
            }
          }
        }
      });
    });
  }

  function applyRemotePlayerState(remote, forceApply = false) {
    if (!remote || !remote.videoId) {
      const emptyOverlay = document.getElementById("wp-empty-stage");
      if (emptyOverlay) emptyOverlay.style.display = "flex";
      updateWpNowPlayingLabel();
      return;
    }

    wp.playerState = remote;
    updateWpNowPlayingLabel();

    const emptyOverlay = document.getElementById("wp-empty-stage");
    if (emptyOverlay) emptyOverlay.style.display = "none";

    // Prevent echo loop if we were the last updater (unless forceApply on initial ready/join)
    if (!forceApply && remote.updatedBy === MY_CLIENT_ID && wp.ytReady) {
      return;
    }

    if (!wp.ytPlayer) {
      ensureYtPlayer(remote.videoId);
      return;
    }
    if (!wp.ytReady) return;

    const targetPos = computeTargetPosition(remote);
    const currentVideoData = typeof wp.ytPlayer.getVideoData === "function" ? wp.ytPlayer.getVideoData() : null;
    const currentVideoId = currentVideoData ? currentVideoData.video_id : "";

    markApplyingRemote();

    if (currentVideoId !== remote.videoId) {
      if (remote.state === "playing") {
        wp.ytPlayer.loadVideoById({ videoId: remote.videoId, startSeconds: targetPos });
      } else {
        wp.ytPlayer.cueVideoById({ videoId: remote.videoId, startSeconds: targetPos });
      }
    } else {
      const localPos = typeof wp.ytPlayer.getCurrentTime === "function" ? wp.ytPlayer.getCurrentTime() : 0;
      if (Math.abs(localPos - targetPos) > DRIFT_THRESHOLD_SEC) {
        wp.ytPlayer.seekTo(targetPos, true);
      }

      const ytState = typeof wp.ytPlayer.getPlayerState === "function" ? wp.ytPlayer.getPlayerState() : -1;
      const YTState = window.YT ? window.YT.PlayerState : { PLAYING: 1, PAUSED: 2, BUFFERING: 3 };

      if (remote.state === "playing" && ytState !== YTState.PLAYING && ytState !== YTState.BUFFERING) {
        wp.ytPlayer.playVideo();
      } else if (remote.state === "paused" && ytState === YTState.PLAYING) {
        wp.ytPlayer.pauseVideo();
      }
    }

    // Check if browser blocked autoplay when remote is playing
    clearTimeout(wp.autoplayCheckTimer);
    if (remote.state === "playing") {
      wp.autoplayCheckTimer = setTimeout(() => {
        if (!wp.ytPlayer || !wp.ytReady || !wp.playerState || wp.playerState.state !== "playing") return;
        const st = typeof wp.ytPlayer.getPlayerState === "function" ? wp.ytPlayer.getPlayerState() : -1;
        if (st !== 1 && st !== 3) {
          setAutoplayBanner(true);
        } else {
          setAutoplayBanner(false);
        }
      }, 750);
    } else {
      setAutoplayBanner(false);
    }
  }

  function unlockAutoplayAndSync() {
    setAutoplayBanner(false);
    if (!wp.ytPlayer || !wp.ytReady || !wp.playerState) return;
    const targetPos = computeTargetPosition(wp.playerState);
    markApplyingRemote();
    try {
      if (typeof wp.ytPlayer.unMute === "function") wp.ytPlayer.unMute();
      wp.ytPlayer.seekTo(targetPos, true);
      wp.ytPlayer.playVideo();
    } catch {
      // ignore
    }
  }

  function addToWatchQueue(rawUrlOrId, customTitle = "") {
    const videoId = extractYouTubeId(rawUrlOrId);
    if (!videoId) {
      toast("ลิงก์ YouTube หรือ Video ID ไม่ถูกต้อง", "warn");
      return false;
    }

    const item = {
      id: `q_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      videoId,
      title: String(customTitle || "").trim() || `YouTube (${videoId})`,
      addedBy: getNickname(),
      createdAt: Date.now()
    };

    const shouldPlayImmediately = !wp.playerState || !wp.playerState.videoId;

    if (FB.isConfigured && FB.db && wp.roomId) {
      FB.getWatchPartyRef(wp.roomId).child(`queue/${item.id}`).set(item);
      if (shouldPlayImmediately) {
        pushPlayerState({ videoId: item.videoId, title: item.title, state: "playing", position: 0 });
      }
    } else {
      wp.queue.push(item);
      renderWpQueue();
      if (shouldPlayImmediately) {
        pushPlayerState({ videoId: item.videoId, title: item.title, state: "playing", position: 0 });
      }
    }

    toast(`เพิ่ม "${item.title}" เข้าคิวแล้ว 🎬`, "success");
    return true;
  }

  function playQueueItem(queueItemId) {
    const found = wp.queue.find((q) => q.id === queueItemId);
    if (!found) return;
    pushPlayerState({ videoId: found.videoId, title: found.title, state: "playing", position: 0 });
  }

  function removeQueueItem(queueItemId) {
    if (FB.isConfigured && FB.db && wp.roomId) {
      FB.getWatchPartyRef(wp.roomId).child(`queue/${queueItemId}`).remove();
    } else {
      wp.queue = wp.queue.filter((q) => q.id !== queueItemId);
      renderWpQueue();
    }
  }

  function playNextInQueue() {
    if (wp.queue.length === 0) {
      toast("ไม่มีคลิปถัดไปในคิวแล้ว");
      return;
    }
    const currentId = wp.playerState?.videoId;
    const currentIdx = wp.queue.findIndex((q) => q.videoId === currentId);
    const nextItem = currentIdx >= 0 && currentIdx + 1 < wp.queue.length
      ? wp.queue[currentIdx + 1]
      : wp.queue[0];

    if (nextItem) {
      pushPlayerState({ videoId: nextItem.videoId, title: nextItem.title, state: "playing", position: 0 });
      toast(`กำลังเล่นคิวถัดไป: ${nextItem.title}`, "success");
    }
  }

  function spawnFloatingReaction(emoji) {
    const layer = document.getElementById("wp-floating-layer");
    if (!layer) return;
    const el = document.createElement("span");
    el.className = "wp-floating-emoji";
    el.textContent = emoji;
    el.style.left = `${14 + Math.random() * 72}%`;
    layer.appendChild(el);
    setTimeout(() => el.remove(), 2200);
  }

  function sendWatchReaction(emoji) {
    if (!wp.roomId) return;
    const payload = {
      emoji,
      sender: getNickname(),
      senderId: MY_CLIENT_ID,
      createdAt: Date.now()
    };
    if (FB.isConfigured && FB.db) {
      FB.getWatchPartyRef(wp.roomId).child("reactions").push(payload);
    } else {
      spawnFloatingReaction(emoji);
    }
  }

  function sendWatchMessage(text) {
    const clean = String(text || "").trim();
    if (!clean || !wp.roomId) return;
    const payload = {
      sender: getNickname(),
      senderId: MY_CLIENT_ID,
      text: clean,
      createdAt: Date.now()
    };
    if (FB.isConfigured && FB.db) {
      FB.getWatchPartyRef(wp.roomId).child("messages").push(payload);
    } else {
      wp.messages.push({ id: `m_${Date.now()}`, ...payload });
      renderWpMessages();
    }
  }

  function joinWatchPartyRoom(rawCode) {
    const code = String(rawCode || "").trim();
    if (!/^\d{4}$/.test(code)) {
      toast("กรุณากรอกรหัสห้อง Watch Party 4 หลัก", "warn");
      return;
    }

    detachWatchPartyListeners();
    destroyYtPlayer();

    wp.roomId = code;
    wp.joinedAt = Date.now();
    wp.playerState = null;
    wp.queue = [];
    wp.messages = [];
    wp.needAutoplayUnlock = false;
    storage.set(WP_ROOM_KEY, code);

    renderWatchPartyShell();

    if (!FB.isConfigured || !FB.db) {
      toast(`เปิดห้อง Watch Party #${code} (โหมด Local)`, "success");
      return;
    }

    const roomRef = FB.getWatchPartyRef(code);

    const playerRef = roomRef.child("player");
    const playerCb = (snap) => {
      const val = snap.val();
      if (val && val.videoId) {
        applyRemotePlayerState(val, !wp.ytPlayer);
      } else {
        wp.playerState = null;
        updateWpNowPlayingLabel();
      }
      renderWpQueue();
    };
    playerRef.on("value", playerCb);

    const queueRef = roomRef.child("queue");
    const queueCb = (snap) => {
      const val = snap.val() || {};
      wp.queue = Object.keys(val)
        .map((k) => ({ id: k, ...val[k] }))
        .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
      renderWpQueue();
    };
    queueRef.on("value", queueCb);

    const msgRef = roomRef.child("messages").limitToLast(60);
    const msgCb = (snap) => {
      const val = snap.val() || {};
      wp.messages = Object.keys(val)
        .map((k) => ({ id: k, ...val[k] }))
        .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
      renderWpMessages();
    };
    msgRef.on("value", msgCb);

    const reactRef = roomRef.child("reactions").limitToLast(12);
    const reactCb = (snap) => {
      const val = snap.val();
      if (!val || !val.emoji) return;
      if ((val.createdAt || 0) >= wp.joinedAt - 2500) {
        spawnFloatingReaction(val.emoji);
      }
    };
    reactRef.on("child_added", reactCb);

    wp.refs = { player: playerRef, queue: queueRef, messages: msgRef, reactions: reactRef };
    wp.cbs = { player: playerCb, queue: queueCb, messages: msgCb, reactions: reactCb };

    toast(`เข้าห้อง Watch Party #${code} แล้ว 🍿`, "success");
  }

  function updateWpNowPlayingLabel() {
    const label = document.getElementById("wp-now-playing");
    const playPauseBtn = document.getElementById("wp-sync-toggle-btn");
    if (label) {
      label.textContent = wp.playerState?.videoId
        ? `กำลังเล่น: ${wp.playerState.title || wp.playerState.videoId} (${wp.playerState.state === "playing" ? "กำลังเล่น" : "หยุดชั่วคราว"})`
        : "ยังไม่มีคลิปในจอ — วางลิงก์ YouTube ด้านล่างเพื่อเริ่มได้เลย";
    }
    if (playPauseBtn) {
      playPauseBtn.textContent = wp.playerState?.state === "playing" ? "⏸ Pause (ซิงก์)" : "▶️ Play (ซิงก์)";
    }
  }

  function renderWpQueue() {
    const listEl = document.getElementById("wp-queue-list");
    const countEl = document.getElementById("wp-queue-count");
    if (!listEl) return;

    if (countEl) countEl.textContent = `${wp.queue.length} รายการ`;

    if (wp.queue.length === 0) {
      listEl.innerHTML = `<li class="empty-state" style="padding:14px;">คิวว่างอยู่ — วางลิงก์ YouTube ด้านบนเพื่อเพิ่มเพลง/คลิป 🎵</li>`;
      return;
    }

    listEl.innerHTML = wp.queue
      .map((item) => {
        const isCurrent = wp.playerState && wp.playerState.videoId === item.videoId;
        return `
          <li class="wp-queue-item ${isCurrent ? "is-current" : ""}">
            <div class="wp-queue-meta">
              <span class="wp-queue-title">${isCurrent ? "▶ " : ""}${escapeHtml(item.title)}</span>
              <span class="wp-queue-sub">ID: ${escapeHtml(item.videoId)} · โดย ${escapeHtml(item.addedBy || "เพื่อน")}</span>
            </div>
            <div style="display:flex;gap:6px;align-items:center;">
              <button type="button" class="pill-chip" data-wp-play-q="${escapeHtml(item.id)}">เล่น</button>
              <button type="button" class="icon-del-btn" data-wp-del-q="${escapeHtml(item.id)}" title="ลบออกจากคิว">✕</button>
            </div>
          </li>
        `;
      })
      .join("");

    listEl.querySelectorAll("[data-wp-play-q]").forEach((btn) => {
      btn.addEventListener("click", () => playQueueItem(btn.dataset.wpPlayQ));
    });
    listEl.querySelectorAll("[data-wp-del-q]").forEach((btn) => {
      btn.addEventListener("click", () => removeQueueItem(btn.dataset.wpDelQ));
    });
  }

  function renderWpMessages() {
    const box = document.getElementById("wp-chat-messages");
    if (!box) return;

    if (wp.messages.length === 0) {
      box.innerHTML = `<div class="empty-state">ยังไม่มีข้อความในห้องนี้ ทักทายหรือกดรีแอคชันได้เลย 🍿</div>`;
      return;
    }

    box.innerHTML = wp.messages
      .map((m) => {
        const isSelf = m.senderId === MY_CLIENT_ID;
        if (m.type === "file_card") {
          const isInline = String(m.downloadUrl || "").startsWith("data:");
          return `
            <div class="chat-msg-row ${isSelf ? "is-self" : ""}">
              <span class="chat-msg-meta">${escapeHtml(m.sender || "Guest")} · ${formatTimeShort(m.createdAt)}</span>
              <div class="chat-interactive-card is-file">
                <span class="card-badge badge-lime">📦 ไฟล์จาก File Drop</span>
                <h4 class="icard-title">${escapeHtml(m.fileName || "ไฟล์แนบ")}</h4>
                <p class="icard-note">ขนาด: ${escapeHtml(m.fileSizeText || "-")} ${m.expiryLabel ? `· หมดอายุ ${escapeHtml(m.expiryLabel)}` : ""}</p>
                <div class="icard-actions">
                  ${
                    m.downloadUrl
                      ? `<a class="btn-pill btn-lime btn-sm" style="text-decoration:none;" href="${escapeHtml(m.downloadUrl)}" ${isInline ? `download="${escapeHtml(m.fileName || "file")}"` : `target="_blank" rel="noopener noreferrer"`}>ดาวน์โหลด ⬇</a>`
                      : ""
                  }
                </div>
              </div>
            </div>
          `;
        }

        return `
          <div class="chat-msg-row ${isSelf ? "is-self" : ""}">
            <span class="chat-msg-meta">${escapeHtml(m.sender || "Guest")} · ${formatTimeShort(m.createdAt)}</span>
            <div class="chat-msg-bubble">${escapeHtml(m.text)}</div>
          </div>
        `;
      })
      .join("");

    box.scrollTop = box.scrollHeight;
  }

  function renderWatchPartyShell() {
    const root = document.getElementById("watch-party-root");
    if (!root) return;

    const statusBadge = FB.isConfigured
      ? `<span class="count-pill">Live Sync</span>`
      : `<span class="count-pill">Local Mode</span>`;

    // Lobby view if not in a Watch Party room
    if (!wp.roomId) {
      const prefill = window.MyHaven.initialWatchRoomCode || storage.get(WP_ROOM_KEY, "");
      root.innerHTML = `
        <div class="view-header">
          <div>
            <h1 class="view-title">${icon("cinema", "is-lg")}Watch Party</h1>
            <p class="view-subtitle">ดู YouTube และฟังเพลงพร้อมกันแบบซิงก์เวลา พร้อมคิวและแชทสด</p>
          </div>
          ${statusBadge}
        </div>

        <div class="mp-lobby-grid">
          <article class="bento-card">
            <div class="card-accent-bar bar-violet"></div>
            <div class="card-header">
              <div class="card-title-group">
                <span class="card-badge badge-violet">Create Room</span>
                <h2 class="card-title">สร้างห้องดูคลิปด้วยกัน</h2>
              </div>
            </div>
            <div class="form-field" style="margin-bottom:14px;">
              <label for="wp-nickname-input">ชื่อเล่นของคุณ</label>
              <input id="wp-nickname-input" class="field-input" type="text" value="${escapeHtml(getNickname())}" maxlength="20" />
            </div>
            <button type="button" class="btn-pill btn-violet btn-full" id="wp-create-room-btn">
              🍿 สร้างห้อง Watch Party 4 หลัก
            </button>
          </article>

          <article class="bento-card">
            <div class="card-accent-bar bar-pink"></div>
            <div class="card-header">
              <div class="card-title-group">
                <span class="card-badge badge-pink">Join Room</span>
                <h2 class="card-title">เข้าห้องด้วยรหัส 4 หลัก</h2>
              </div>
            </div>
            <p class="view-subtitle" style="margin-bottom:14px;">
              ใส่รหัสห้อง 4 หลักจากเพื่อน หรือกดผ่านลิงก์เชิญเพื่อซิงก์จอเดียวกันทันที
            </p>
            <form id="wp-join-form" class="inline-form">
              <input
                id="wp-join-code"
                class="pill-input"
                type="text"
                inputmode="numeric"
                maxlength="4"
                value="${escapeHtml(prefill)}"
                placeholder="รหัส 4 หลัก เช่น 2048"
                required
              />
              <button type="submit" class="btn-pill btn-peach">เข้าห้อง</button>
            </form>
          </article>
        </div>
      `;

      root.querySelector("#wp-nickname-input")?.addEventListener("input", (e) => setNickname(e.target.value));
      root.querySelector("#wp-create-room-btn")?.addEventListener("click", () => {
        const code = String(Math.floor(1000 + Math.random() * 9000));
        joinWatchPartyRoom(code);
      });
      root.querySelector("#wp-join-form")?.addEventListener("submit", (e) => {
        e.preventDefault();
        joinWatchPartyRoom(root.querySelector("#wp-join-code").value);
      });
      return;
    }

    // Active Watch Party Room UI
    root.innerHTML = `
      <div class="view-header">
        <div>
          <h1 class="view-title">${icon("cinema", "is-lg")}Watch Party #${escapeHtml(wp.roomId)}</h1>
          <p class="view-subtitle" id="wp-now-playing">กำลังเชื่อมต่อห้อง...</p>
        </div>
        <div class="wp-topbar-controls">
          ${statusBadge}
          <button type="button" class="btn-pill btn-lime btn-sm" id="wp-copy-invite-btn">🔗 Copy Link เชิญเพื่อน</button>
          <button type="button" class="btn-pill btn-ghost btn-sm" id="wp-leave-room-btn">ออกห้อง</button>
        </div>
      </div>

      <div class="wp-room-grid">
        <!-- Left: YouTube Player + Reactions + Queue -->
        <article class="bento-card">
          <div class="card-accent-bar bar-violet"></div>

          <div class="wp-stage-wrap">
            <div id="wp-yt-mount" class="wp-yt-mount"></div>
            <div id="wp-empty-stage" class="wp-empty-stage">
              <div style="margin-bottom:6px;">${icon("cinema", "is-xl")}</div>
              <strong>ยังไม่มีวิดีโอในจอ</strong>
              <span style="font-size:0.86rem;opacity:0.82;">วางลิงก์ YouTube หรือ Video ID ด้านล่างเพื่อเพิ่มเข้าคิวและเริ่มดูพร้อมกัน</span>
            </div>
            <div id="wp-floating-layer" class="wp-floating-layer" aria-hidden="true"></div>
            <div id="wp-autoplay-banner" class="wp-autoplay-banner" style="display:none;">
              <span>🔇 เบราว์เซอร์บล็อกการเล่นอัตโนมัติ</span>
              <button type="button" class="btn-pill btn-lime btn-sm" id="wp-unlock-autoplay-btn">🔊 ปลดล็อกเสียง & ซิงก์เล่นเลย</button>
            </div>
          </div>

          <div class="wp-control-strip">
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="btn-pill btn-violet btn-sm" id="wp-sync-toggle-btn">▶️ Play (ซิงก์)</button>
              <button type="button" class="btn-pill btn-ghost btn-sm" id="wp-next-queue-btn">⏭ คิวถัดไป</button>
              <button type="button" class="btn-pill btn-ghost btn-sm" id="wp-resync-btn">🔄 ซิงก์เวลา</button>
            </div>
            <div class="wp-reaction-bar" aria-label="ส่งรีแอคชันลอย">
              ${REACTIONS.map((e) => `<button type="button" class="reaction-btn" data-wp-react="${e}">${e}</button>`).join("")}
            </div>
          </div>

          <div class="wp-queue-panel">
            <div class="subpanel-head">
              <h3>🎵 คิวคลิป / เพลง (YouTube Queue)</h3>
              <span class="count-pill" id="wp-queue-count">0 รายการ</span>
            </div>
            <form id="wp-add-queue-form" class="vault-form-grid" style="margin-top:8px;">
              <input id="wp-yt-input" class="field-input" type="text" placeholder="วางลิงก์ YouTube หรือ Video ID (11 ตัว)" required />
              <div style="display:flex;gap:8px;">
                <input id="wp-yt-title" class="field-input" type="text" placeholder="ชื่อคลิป (ไม่บังคับ)" maxlength="80" />
                <button type="submit" class="btn-pill btn-lime btn-sm" style="white-space:nowrap;">+ เพิ่มคิว</button>
              </div>
            </form>
            <ul class="wp-queue-list" id="wp-queue-list"></ul>
          </div>
        </article>

        <!-- Right: Live Room Chat -->
        <article class="bento-card">
          <div class="card-accent-bar bar-pink"></div>
          <div class="card-header">
            <div class="card-title-group">
              <span class="card-badge badge-pink">Live Room Chat</span>
              <h2 class="card-title">แชทสดในห้องดูหนัง</h2>
            </div>
          </div>

          <div class="live-chat-scroll" id="wp-chat-messages"></div>

          <form id="wp-chat-form" class="inline-form" style="margin-bottom:0;">
            <input id="wp-chat-input" class="pill-input" type="text" placeholder="พิมพ์เม้าท์ระหว่างดู..." maxlength="240" required />
            <button type="submit" class="btn-pill btn-violet">ส่ง</button>
          </form>
        </article>
      </div>
    `;

    updateWpNowPlayingLabel();
    renderWpQueue();
    renderWpMessages();

    root.querySelector("#wp-leave-room-btn")?.addEventListener("click", () => leaveWatchParty(false));
    root.querySelector("#wp-copy-invite-btn")?.addEventListener("click", () => {
      const url = getInviteUrl(wp.roomId, "watch-party");
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard
          .writeText(url)
          .then(() => toast(`ก๊อปลิงก์เชิญ Watch Party #${wp.roomId} แล้ว!`, "success"))
          .catch(() => toast(url));
      } else {
        toast(`รหัสห้อง: ${wp.roomId}`, "success");
      }
    });

    root.querySelector("#wp-unlock-autoplay-btn")?.addEventListener("click", unlockAutoplayAndSync);

    root.querySelector("#wp-sync-toggle-btn")?.addEventListener("click", () => {
      if (!wp.playerState || !wp.playerState.videoId) {
        toast("เพิ่มลิงก์ YouTube เข้าคิวก่อนนะ!", "warn");
        return;
      }
      const nextState = wp.playerState.state === "playing" ? "paused" : "playing";
      const curPos =
        wp.ytPlayer && wp.ytReady && typeof wp.ytPlayer.getCurrentTime === "function"
          ? wp.ytPlayer.getCurrentTime()
          : computeTargetPosition(wp.playerState);
      pushPlayerState({ state: nextState, position: curPos });
      if (wp.ytPlayer && wp.ytReady) {
        markApplyingRemote();
        if (nextState === "playing") wp.ytPlayer.playVideo();
        else wp.ytPlayer.pauseVideo();
      }
      updateWpNowPlayingLabel();
    });

    root.querySelector("#wp-next-queue-btn")?.addEventListener("click", playNextInQueue);
    root.querySelector("#wp-resync-btn")?.addEventListener("click", () => {
      if (wp.playerState && wp.playerState.videoId) {
        applyRemotePlayerState(wp.playerState, true);
        toast("ซิงก์เวลาล่าสุดให้แล้ว 🔄", "success");
      }
    });

    root.querySelectorAll("[data-wp-react]").forEach((btn) => {
      btn.addEventListener("click", () => sendWatchReaction(btn.dataset.wpReact));
    });

    root.querySelector("#wp-add-queue-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const urlInput = root.querySelector("#wp-yt-input");
      const titleInput = root.querySelector("#wp-yt-title");
      if (addToWatchQueue(urlInput.value, titleInput.value)) {
        urlInput.value = "";
        titleInput.value = "";
      }
    });

    root.querySelector("#wp-chat-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const input = root.querySelector("#wp-chat-input");
      sendWatchMessage(input.value);
      input.value = "";
    });
  }

  /* =========================================================
     2. MAIN REALTIME CHAT + INTERACTIVE CARDS
     ========================================================= */
  const PRESET_CHANNELS = [
    { id: "general-vibes", label: "# general-vibes" },
    { id: "movie-talk", label: "# movie-talk" },
    { id: "food-diary", label: "# food-diary" }
  ];

  const FALLBACK_MEALS = [
    { name: "ข้าวกะเพราหมูกรอบไข่ดาว", budget: "ประหยัด" },
    { name: "ราเมนทงคตสึ", budget: "ปานกลาง" },
    { name: "ชาบู / หมูกระทะบุฟเฟต์", budget: "จัดเต็ม" }
  ];

  const chat = {
    channelId: window.MyHaven.initialChatChannel || storage.get(CHAT_CHANNEL_KEY, "general-vibes"),
    messages: [],
    activeRef: null,
    activeCb: null,
    openPicker: null // null | "vault"
  };

  function detachChatListener() {
    if (chat.activeRef && chat.activeCb) {
      chat.activeRef.off("value", chat.activeCb);
    }
    chat.activeRef = null;
    chat.activeCb = null;
  }

  function canUseLiveChat() {
    if (!FB.isConfigured || !FB.db) return false;
    const user = FB.getCurrentUser ? FB.getCurrentUser() : null;
    if (!user) return false;
    if (typeof FB.isAuthorizedUser === "function" && !FB.isAuthorizedUser(user)) return false;
    return true;
  }

  function getLocalChatKey(channelId) {
    return `myhaven_chat_local_${channelId || "general-vibes"}`;
  }

  function connectChatChannel(channelId) {
    const cleanId = String(channelId || "general-vibes")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, "")
      .slice(0, 32) || "general-vibes";

    detachChatListener();
    chat.channelId = cleanId;
    chat.messages = [];
    chat.openPicker = null;
    storage.set(CHAT_CHANNEL_KEY, cleanId);

    renderChatShell();

    if (!canUseLiveChat()) {
      const localSaved = storage.get(getLocalChatKey(cleanId), []);
      chat.messages = Array.isArray(localSaved) ? localSaved : [];
      renderChatMessages();
      return;
    }

    const ref = FB.getChatRef(cleanId).child("messages").limitToLast(80);
    const cb = (snap) => {
      const val = snap.val() || {};
      chat.messages = Object.keys(val)
        .map((k) => ({ id: k, ...val[k] }))
        .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
      renderChatMessages();
    };

    chat.activeRef = ref;
    chat.activeCb = cb;
    ref.on("value", cb, () => {
      const localSaved = storage.get(getLocalChatKey(cleanId), []);
      chat.messages = Array.isArray(localSaved) ? localSaved : [];
      renderChatMessages();
    });
  }

  function pushChatPayload(payload) {
    const profile = window.MyHavenGacha?.getProfileMeta?.() || {};
    const primaryBias = profile.primaryBias || null;
    const rawBiasImg = primaryBias && primaryBias.image ? String(primaryBias.image) : "";
    const safeBiasImg = rawBiasImg.startsWith("data:") && rawBiasImg.length > 60000 ? "" : rawBiasImg;

    const full = {
      sender: getNickname(),
      senderId: MY_CLIENT_ID,
      senderBadge: profile.equippedBadge || "",
      biasImage: safeBiasImg,
      biasName: primaryBias ? primaryBias.name : "",
      biasRarity: primaryBias ? primaryBias.rarity : "",
      createdAt: Date.now(),
      ...payload
    };

    if (canUseLiveChat()) {
      FB.getChatRef(chat.channelId).child("messages").push(full).catch(() => {
        chat.messages.push({ id: `c_${Date.now()}`, ...full });
        storage.set(getLocalChatKey(chat.channelId), chat.messages.slice(-80));
        renderChatMessages();
      });
    } else {
      chat.messages.push({ id: `c_${Date.now()}`, ...full });
      storage.set(getLocalChatKey(chat.channelId), chat.messages.slice(-80));
      renderChatMessages();
    }
  }

  function getMealPool() {
    const meals = storage.get("myhaven_meals", null);
    return Array.isArray(meals) && meals.length > 0 ? meals : FALLBACK_MEALS;
  }

  function sendMealActivityCard() {
    const history = storage.get("myhaven_meal_history", []);
    const pool = getMealPool();
    const picked =
      Array.isArray(history) && history.length > 0
        ? history[0]
        : pool[Math.floor(Math.random() * pool.length)];

    pushChatPayload({
      type: "meal_card",
      mealName: picked.name || "เมนูสุ่มประจำวัน",
      budget: picked.budget || "ปานกลาง",
      votes: {}
    });
    toast("ส่งการ์ดสุ่มเมนูอาหารลงแชทแล้ว 🍜", "success");
  }

  function rerollMealCard(msgId) {
    const pool = getMealPool();
    const picked = pool[Math.floor(Math.random() * pool.length)];

    if (FB.isConfigured && FB.db) {
      FB.getChatRef(chat.channelId)
        .child(`messages/${msgId}`)
        .update({
          mealName: picked.name,
          budget: picked.budget || "ปานกลาง",
          rerolledBy: getNickname(),
          votes: {}
        });
    } else {
      chat.messages = chat.messages.map((m) =>
        m.id === msgId
          ? { ...m, mealName: picked.name, budget: picked.budget || "ปานกลาง", rerolledBy: getNickname(), votes: {} }
          : m
      );
      renderChatMessages();
    }
    toast(`สุ่มเมนูใหม่เป็น "${picked.name}" 🎲`, "success");
  }

  function toggleCardVote(msgId) {
    const targetMsg = chat.messages.find((m) => m.id === msgId);
    if (!targetMsg) return;
    const currentVotes = targetMsg.votes || {};
    const alreadyVoted = Boolean(currentVotes[MY_CLIENT_ID]);

    if (FB.isConfigured && FB.db) {
      const voteRef = FB.getChatRef(chat.channelId).child(`messages/${msgId}/votes/${MY_CLIENT_ID}`);
      if (alreadyVoted) voteRef.remove();
      else voteRef.set(getNickname());
    } else {
      const nextVotes = { ...currentVotes };
      if (alreadyVoted) delete nextVotes[MY_CLIENT_ID];
      else nextVotes[MY_CLIENT_ID] = getNickname();
      chat.messages = chat.messages.map((m) => (m.id === msgId ? { ...m, votes: nextVotes } : m));
      renderChatMessages();
    }
  }

  function sendVaultInviteCard(item) {
    pushChatPayload({
      type: "vault_card",
      title: item.title,
      category: item.category || "หนัง",
      note: item.note || "",
      watchUrl: item.watchUrl || "",
      posterUrl: item.posterUrl && !item.posterUrl.startsWith("data:") ? item.posterUrl : "",
      votes: {}
    });
    chat.openPicker = null;
    renderChatPickerDrawer();
    toast(`ส่งการ์ดชวนดู "${item.title}" ลงแชทแล้ว 🎬`, "success");
  }

  function renderChatPickerDrawer() {
    const host = document.getElementById("chat-picker-host");
    if (!host) return;

    if (chat.openPicker !== "vault") {
      host.innerHTML = "";
      return;
    }

    const backlog = storage.get("myhaven_vault_backlog", []);
    const unwatched = Array.isArray(backlog) ? backlog.filter((i) => !i.watched) : [];

    host.innerHTML = `
      <div class="chat-picker-drawer">
        <div class="subpanel-head" style="margin-bottom:4px;">
          <h3>🎬 เลือกรายการที่ยังไม่ดูจาก Vault เพื่อส่งการ์ดชวน</h3>
          <button type="button" class="text-btn" id="chat-close-picker-btn">ปิด</button>
        </div>
        ${
          unwatched.length === 0
            ? `<p class="view-subtitle" style="font-size:0.84rem;margin:6px 0 0;">ไม่มีรายการค้างดูใน Vault — เพิ่มรายการใหม่ในแท็บ Vault ก่อนได้เลย</p>`
            : `
              <div class="chat-picker-list">
                ${unwatched
                  .map(
                    (item) => `
                    <div class="chat-picker-item">
                      <span><strong>${escapeHtml(item.category)}</strong> · ${escapeHtml(item.title)}</span>
                      <button type="button" class="btn-pill btn-violet btn-sm" data-send-vault-id="${escapeHtml(item.id)}">ส่งชวน</button>
                    </div>
                  `
                  )
                  .join("")}
              </div>
            `
        }
      </div>
    `;

    host.querySelector("#chat-close-picker-btn")?.addEventListener("click", () => {
      chat.openPicker = null;
      renderChatPickerDrawer();
    });

    host.querySelectorAll("[data-send-vault-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const found = unwatched.find((i) => i.id === btn.dataset.sendVaultId);
        if (found) sendVaultInviteCard(found);
      });
    });
  }

  function renderChatMessages() {
    const box = document.getElementById("main-chat-messages");
    if (!box) return;

    if (chat.messages.length === 0) {
      box.innerHTML = `<div class="empty-state">ห้อง #${escapeHtml(chat.channelId)} ยังเงียบอยู่ ลองส่งข้อความหรือการ์ดกิจกรรมด้านล่างได้เลย 💬</div>`;
      return;
    }

    box.innerHTML = chat.messages
      .map((m) => {
        const isSelf = m.senderId === MY_CLIENT_ID;
        const votesObj = m.votes || {};
        const voterNames = Object.values(votesObj);
        const iVoted = Boolean(votesObj[MY_CLIENT_ID]);

        if (m.type === "meal_card") {
          return `
            <div class="chat-msg-row ${isSelf ? "is-self" : ""}">
              <span class="chat-msg-meta">${escapeHtml(m.sender || "Guest")} · ${formatTimeShort(m.createdAt)}</span>
              <div class="chat-interactive-card is-meal">
                <span class="card-badge badge-peach">🍜 การ์ดสุ่มเมนูอาหาร</span>
                <h4 class="icard-title">${escapeHtml(m.mealName)}</h4>
                <p class="icard-note">ช่วงงบ: <strong>${escapeHtml(m.budget || "ปานกลาง")}</strong>${m.rerolledBy ? ` · สุ่มใหม่โดย ${escapeHtml(m.rerolledBy)}` : ""}</p>
                <div class="icard-actions">
                  <button type="button" class="btn-pill btn-peach btn-sm" data-chat-vote="${escapeHtml(m.id)}">
                    ${iVoted ? "✓ รับทราบแล้ว" : "👍 รับทราบ / กินด้วย"} (${voterNames.length})
                  </button>
                  <button type="button" class="btn-pill btn-ghost btn-sm" data-chat-reroll="${escapeHtml(m.id)}">🎲 สุ่มใหม่</button>
                </div>
                ${voterNames.length > 0 ? `<div class="icard-voters">โอเคแล้ว: ${escapeHtml(voterNames.join(", "))}</div>` : ""}
              </div>
            </div>
          `;
        }

        if (m.type === "vault_card") {
          const isYt = Boolean(extractYouTubeId(m.watchUrl));
          return `
            <div class="chat-msg-row ${isSelf ? "is-self" : ""}">
              <span class="chat-msg-meta">${escapeHtml(m.sender || "Guest")} · ${formatTimeShort(m.createdAt)}</span>
              <div class="chat-interactive-card is-vault">
                <span class="card-badge badge-violet">🎬 ชวนดูของดอง (${escapeHtml(m.category || "หนัง")})</span>
                ${m.posterUrl ? `<img class="icard-poster" src="${escapeHtml(m.posterUrl)}" alt="${escapeHtml(m.title)}" loading="lazy" />` : ""}
                <h4 class="icard-title">${escapeHtml(m.title)}</h4>
                ${m.note ? `<p class="icard-note">${escapeHtml(m.note)}</p>` : ""}
                <div class="icard-actions">
                  <button type="button" class="btn-pill btn-violet btn-sm" data-chat-vote="${escapeHtml(m.id)}">
                    ${iVoted ? "✓ ไปดูด้วยแล้ว" : "🍿 สนใจดูด้วย"} (${voterNames.length})
                  </button>
                  ${
                    m.watchUrl
                      ? `<a class="btn-pill btn-ghost btn-sm" style="text-decoration:none;" href="${escapeHtml(m.watchUrl)}" target="_blank" rel="noopener noreferrer">เปิดลิงก์ ↗</a>`
                      : ""
                  }
                  ${
                    isYt
                      ? `<button type="button" class="btn-pill btn-lime btn-sm" data-send-wp-url="${escapeHtml(m.watchUrl)}" data-send-wp-title="${escapeHtml(m.title)}">ส่งเข้า Watch Party</button>`
                      : ""
                  }
                </div>
                ${voterNames.length > 0 ? `<div class="icard-voters">สนใจดูด้วย: ${escapeHtml(voterNames.join(", "))}</div>` : ""}
              </div>
            </div>
          `;
        }

        if (m.type === "file_card") {
          const isInline = String(m.downloadUrl || "").startsWith("data:");
          return `
            <div class="chat-msg-row ${isSelf ? "is-self" : ""}">
              <span class="chat-msg-meta">${escapeHtml(m.sender || "Guest")} · ${formatTimeShort(m.createdAt)}</span>
              <div class="chat-interactive-card is-file">
                <span class="card-badge badge-lime">📦 ไฟล์จาก File Drop</span>
                <h4 class="icard-title">${escapeHtml(m.fileName || "ไฟล์แนบ")}</h4>
                <p class="icard-note">ขนาด: ${escapeHtml(m.fileSizeText || "-")} ${m.expiryLabel ? `· หมดอายุ ${escapeHtml(m.expiryLabel)}` : ""}</p>
                <div class="icard-actions">
                  ${
                    m.downloadUrl
                      ? `<a class="btn-pill btn-lime btn-sm" style="text-decoration:none;" href="${escapeHtml(m.downloadUrl)}" ${isInline ? `download="${escapeHtml(m.fileName || "file")}"` : `target="_blank" rel="noopener noreferrer"`}>ดาวน์โหลด ⬇</a>`
                      : ""
                  }
                </div>
              </div>
            </div>
          `;
        }

        const renderMeta = () => `
          <span class="chat-msg-meta">
            ${
              m.biasImage
                ? `<span class="chat-bias-wrap" title="Bias: ${escapeHtml(m.biasName || "")}"><img src="${escapeHtml(m.biasImage)}" alt="${escapeHtml(m.biasName || "Bias")}" class="chat-bias-ava rarity-${escapeHtml(String(m.biasRarity || "n").toLowerCase())}" onerror="this.style.display='none';this.nextElementSibling.style.display='inline-flex';" /><span class="chat-bias-dot" style="display:none;">★</span></span>`
                : m.biasName
                  ? `<span class="chat-bias-dot" title="Bias: ${escapeHtml(m.biasName)}">★</span>`
                  : ""
            }
            <span>${escapeHtml(m.sender || "Guest")}</span>
            ${m.senderBadge ? `<span class="chat-sender-badge">${escapeHtml(m.senderBadge)}</span>` : ""}
            <span>· ${formatTimeShort(m.createdAt)}</span>
          </span>
        `;

        if (m.type === "gacha_card") {
          const rLower = String(m.rarity || "N").toLowerCase();
          const safeImg = escapeHtml(m.image || "");
          const safeName = escapeHtml(m.cardName || "Photo Card");
          const isGift = m.mode === "gift";
          const claimedGifts = storage.get("myhaven_claimed_gifts", []);
          const alreadyClaimed = Array.isArray(claimedGifts) && claimedGifts.includes(m.id);

          return `
            <div class="chat-msg-row ${isSelf ? "is-self" : ""}">
              ${renderMeta()}
              <div class="chat-interactive-card is-gacha rarity-${rLower} is-clickable" data-chat-expand-gacha="${escapeHtml(m.id)}" title="คลิกเพื่อขยายดูการ์ดเต็มใบ">
                <div class="chat-gacha-flex">
                  <div class="chat-gacha-thumb rarity-${rLower} ${!safeImg ? "is-fallback" : ""}">
                    <div class="gacha-card-fallback rarity-${rLower}" aria-hidden="true">
                      <span class="gacha-fb-sparkle">✦</span>
                      <span class="gacha-fb-rarity">${escapeHtml(m.rarity || "N")}</span>
                    </div>
                    ${
                      safeImg
                        ? `<img src="${safeImg}" alt="${safeName}" class="gacha-card-img" loading="lazy" onerror="this.classList.add('is-broken');this.parentElement.classList.add('is-fallback');" />`
                        : ""
                    }
                  </div>
                  <div class="chat-gacha-body">
                    <span class="gacha-rarity-chip rarity-${rLower}">${isGift ? "🎁 GIFT CARD" : "✦ PHOTO CARD"} · ${escapeHtml(m.rarity || "N")}</span>
                    <h4 class="icard-title" style="margin:6px 0 2px;">${safeName}</h4>
                    ${m.subtitle ? `<p class="icard-note" style="margin:0 0 6px;">${escapeHtml(m.subtitle)}</p>` : ""}
                    ${
                      isGift
                        ? `<button type="button" class="btn-pill ${alreadyClaimed ? "btn-ghost" : "btn-gacha-lime"} btn-sm" data-claim-gift="${escapeHtml(m.id)}" ${alreadyClaimed ? "disabled" : ""}>
                            ${alreadyClaimed ? "✓ รับการ์ดแล้ว" : "🎁 รับการ์ดเข้าอัลบั้ม"}
                          </button>`
                        : `<span class="quiet-meta">สะสมแล้ว ×${escapeHtml(m.ownedCount || 1)} ใบ · คลิกเพื่อขยาย</span>`
                    }
                  </div>
                </div>
              </div>
            </div>
          `;
        }

        return `
          <div class="chat-msg-row ${isSelf ? "is-self" : ""}">
            ${renderMeta()}
            <div class="chat-msg-bubble">${escapeHtml(m.text)}</div>
          </div>
        `;
      })
      .join("");

    box.querySelectorAll("[data-chat-vote]").forEach((btn) => {
      btn.addEventListener("click", () => toggleCardVote(btn.dataset.chatVote));
    });

    box.querySelectorAll("[data-chat-reroll]").forEach((btn) => {
      btn.addEventListener("click", () => rerollMealCard(btn.dataset.chatReroll));
    });

    box.querySelectorAll("[data-claim-gift]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const msgId = btn.dataset.claimGift;
        const msg = chat.messages.find((x) => x.id === msgId);
        if (!msg) return;
        const claimed = storage.get("myhaven_claimed_gifts", []);
        if (Array.isArray(claimed) && claimed.includes(msgId)) return;
        if (window.MyHavenGacha?.receiveGiftCard?.(msg)) {
          storage.set("myhaven_claimed_gifts", [...(Array.isArray(claimed) ? claimed : []), msgId].slice(-60));
          renderChatMessages();
        }
      });
    });

    box.querySelectorAll("[data-chat-expand-gacha]").forEach((cardEl) => {
      cardEl.addEventListener("click", () => {
        const msg = chat.messages.find((x) => x.id === cardEl.dataset.chatExpandGacha);
        if (!msg) return;
        window.MyHavenGacha?.openCardModalByData?.({
          id: msg.cardId,
          name: msg.cardName,
          subtitle: msg.subtitle || "",
          set: msg.set || "Shared",
          rarity: msg.rarity || "N",
          image: msg.image || ""
        });
      });
    });

    box.querySelectorAll("[data-send-wp-url]").forEach((btn) => {
      btn.addEventListener("click", () => {
        sendYoutubeToWatchParty(btn.dataset.sendWpUrl, btn.dataset.sendWpTitle);
      });
    });

    box.scrollTop = box.scrollHeight;
  }

  function renderChatShell() {
    const root = document.getElementById("chat-root");
    if (!root) return;

    const statusBadge = FB.isConfigured
      ? `<span class="count-pill">Live Chat</span>`
      : `<span class="count-pill">Local Mode</span>`;

    root.innerHTML = `
      <div class="view-header">
        <div>
          <h1 class="view-title">${icon("chat", "is-lg")}Chat</h1>
          <p class="view-subtitle">ห้องแชทเรียลไทม์สำหรับคุยส่วนตัว พร้อมส่งการ์ดเมนูอาหารและลิสต์หนัง</p>
        </div>
        ${statusBadge}
      </div>

      <div class="chat-shell">
        <!-- Sidebar: Nickname & Channels -->
        <article class="bento-card">
          <div class="card-accent-bar bar-lime"></div>
          <div class="card-header">
            <div class="card-title-group">
              <span class="card-badge badge-lime">Channels</span>
              <h2 class="card-title">ห้องแชท</h2>
            </div>
          </div>

          <div class="form-field" style="margin-bottom:12px;">
            <label for="chat-nickname-input">ชื่อเล่นของคุณ</label>
            <input id="chat-nickname-input" class="field-input" type="text" value="${escapeHtml(getNickname())}" maxlength="20" />
          </div>

          <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:14px;">
            ${PRESET_CHANNELS.map(
              (ch) => `
              <button
                type="button"
                class="pill-chip ${chat.channelId === ch.id ? "is-active" : ""}"
                style="text-align:left;"
                data-chat-channel="${ch.id}"
              >${ch.label}</button>
            `
            ).join("")}
          </div>

          <form id="chat-custom-channel-form" style="display:flex;flex-direction:column;gap:8px;">
            <label for="chat-custom-channel" style="font-size:0.78rem;font-weight:700;color:var(--text-muted);">
              หรือเข้าห้องส่วนตัว (ชื่อ/รหัสห้อง)
            </label>
            <input id="chat-custom-channel" class="field-input" type="text" placeholder="เช่น duo-99" maxlength="24" />
            <button type="submit" class="btn-pill btn-ghost btn-sm">สลับไปห้องนี้</button>
          </form>
        </article>

        <!-- Main Realtime Chat Window -->
        <article class="bento-card">
          <div class="card-accent-bar bar-violet"></div>
          <div class="card-header">
            <div class="card-title-group">
              <span class="card-badge badge-violet"># ${escapeHtml(chat.channelId)}</span>
              <h2 class="card-title">ห้องแชทสด</h2>
            </div>
          </div>

          <div class="live-chat-scroll" id="main-chat-messages"></div>

          <div class="chat-action-bar">
            <button type="button" class="btn-pill btn-outline btn-sm" id="chat-send-meal-card-btn">
              ส่งการ์ดเมนูอาหาร
            </button>
            <button type="button" class="btn-pill btn-outline btn-sm" id="chat-open-vault-picker-btn">
              ส่งการ์ดชวนดูหนัง
            </button>
          </div>

          <div id="chat-picker-host"></div>

          <form id="main-chat-form" class="inline-form" style="margin-bottom:0;">
            <input id="main-chat-input" class="pill-input" type="text" placeholder="พิมพ์ข้อความใน #${escapeHtml(chat.channelId)}..." maxlength="300" required />
            <button type="submit" class="btn-pill btn-violet">ส่ง</button>
          </form>
        </article>
      </div>
    `;

    root.querySelector("#chat-nickname-input")?.addEventListener("input", (e) => setNickname(e.target.value));

    root.querySelectorAll("[data-chat-channel]").forEach((btn) => {
      btn.addEventListener("click", () => connectChatChannel(btn.dataset.chatChannel));
    });

    root.querySelector("#chat-custom-channel-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const input = root.querySelector("#chat-custom-channel");
      if (input.value.trim()) {
        connectChatChannel(input.value.trim());
        input.value = "";
      }
    });

    root.querySelector("#chat-send-meal-card-btn")?.addEventListener("click", sendMealActivityCard);
    root.querySelector("#chat-open-vault-picker-btn")?.addEventListener("click", () => {
      chat.openPicker = chat.openPicker === "vault" ? null : "vault";
      renderChatPickerDrawer();
    });

    root.querySelector("#main-chat-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const input = root.querySelector("#main-chat-input");
      const text = input.value.trim();
      if (!text) return;
      pushChatPayload({ type: "text", text });
      input.value = "";
    });
  }

  function sendYoutubeToWatchParty(url, title) {
    switchTab("watch-party");
    if (!wp.roomId) {
      const code = storage.get(WP_ROOM_KEY, null) || String(Math.floor(1000 + Math.random() * 9000));
      joinWatchPartyRoom(code);
    }
    addToWatchQueue(url, title);
  }

  function sendFileToChat(fileItem) {
    if (!fileItem) return;
    const formatBytes = window.MyHavenStorage?.formatBytes || ((b) => `${b} B`);
    pushChatPayload({
      type: "file_card",
      fileName: fileItem.name,
      fileSizeText: formatBytes(fileItem.size),
      downloadUrl: fileItem.downloadUrl || "",
      expiryLabel: fileItem.expiryLabel || ""
    });
    switchTab("chat");
    toast(`ส่งไฟล์ "${fileItem.name}" เข้าห้องแชท #${chat.channelId} แล้ว 📦`, "success");
  }

  function sendMealToChat(mealObj) {
    const mealName = mealObj && mealObj.name ? mealObj.name : "กะเพราหมูกรอบ + ไข่ดาว";
    const budget = mealObj && mealObj.budget ? mealObj.budget : "ปานกลาง";
    pushChatPayload({
      type: "meal_card",
      mealName,
      budget,
      votes: {}
    });
    switchTab("chat");
    toast(`ส่งเมนู "${mealName}" เข้าห้องแชท #${chat.channelId} แล้ว 🍜`, "success");
  }

  function sendGachaCardToChat(cardObj) {
    if (!cardObj) return;
    const cardName = cardObj.name || "Photo Card";
    const rarity = cardObj.rarity || "N";
    const mode = cardObj.mode === "gift" ? "gift" : "showcase";
    const rawImg = String(cardObj.image || "");
    const safeImg = rawImg.startsWith("data:") && rawImg.length > 120000 ? "" : rawImg;
    pushChatPayload({
      type: "gacha_card",
      cardId: cardObj.id || "",
      cardName,
      subtitle: cardObj.subtitle || "",
      set: cardObj.set || "Custom",
      rarity,
      image: safeImg,
      ownedCount: cardObj.ownedCount || 1,
      mode
    });
    switchTab("chat");
    toast(
      mode === "gift"
        ? `ส่งมอบการ์ด "${cardName}" (${rarity}) ให้เพื่อนในแชท #${chat.channelId} แล้ว 🎁`
        : `ส่งการ์ด "${cardName}" (${rarity}) อวดลงแชท #${chat.channelId} แล้ว ✦`,
      "success"
    );
  }

  window.MyHavenHangout = {
    sendYoutubeToWatchParty,
    sendFileToChat,
    sendMealToChat,
    sendGachaCardToChat
  };

  window.addEventListener("beforeunload", () => {
    detachWatchPartyListeners();
    detachChatListener();
  });

  document.addEventListener("DOMContentLoaded", () => {
    if (window.MyHaven.initialWatchRoomCode) {
      joinWatchPartyRoom(window.MyHaven.initialWatchRoomCode);
    } else {
      renderWatchPartyShell();
    }
    connectChatChannel(chat.channelId);
  });
})();
