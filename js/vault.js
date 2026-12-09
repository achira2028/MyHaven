/**
 * MyHaven — Vault View (Phase 1)
 * - Functional: คลังหนัง / Backlog (localStorage)
 * - Placeholder UI: Memories & File Drop (Phase 2)
 */
(function () {
  const { storage, escapeHtml, formatDateThai, toast, icon } = window.MyHaven;

  const BACKLOG_KEY = "myhaven_vault_backlog";
  const SUBTAB_KEY = "myhaven_vault_subtab";

  const FALLBACK_POSTER_SVG = "assets/images/vault-cinema.svg";

  const DEFAULT_BACKLOG = [
    {
      id: "v-1",
      category: "หนัง",
      title: "Past Lives",
      note: "เพื่อนแนะนำว่าซึ้งมาก เตรียมทิชชู่ไว้ด้วย",
      watchUrl: "https://www.netflix.com/",
      posterUrl: "",
      watched: false,
      watchedAt: null,
      createdAt: new Date().toISOString()
    },
    {
      id: "v-2",
      category: "ซีรีส์",
      title: "The Bear (Season 1)",
      note: "ดูตอนกินข้าว เผื่อหิวกว่าเดิม",
      watchUrl: "https://www.hotstar.com/",
      posterUrl: "",
      watched: true,
      watchedAt: new Date().toISOString(),
      createdAt: new Date().toISOString()
    }
  ];

  let backlogItems = storage.get(BACKLOG_KEY, DEFAULT_BACKLOG);
  let statusFilter = "all"; // all | unwatched | watched
  let randomPickId = null;
  let uploadedPosterDataUrl = "";

  function sanitizeExternalUrl(rawUrl) {
    const trimmed = String(rawUrl || "").trim();
    if (!trimmed) return "";
    if (/^javascript:/i.test(trimmed)) return "";
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    return `https://${trimmed}`;
  }

  function compressImageToDataUrl(file, maxWidth = 400, quality = 0.75) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const scale = img.width > maxWidth ? maxWidth / img.width : 1;
          const width = Math.round(img.width * scale);
          const height = Math.round(img.height * scale);

          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            reject(new Error("Canvas unavailable"));
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL("image/jpeg", quality));
        };
        img.onerror = () => reject(new Error("Invalid image"));
        img.src = reader.result;
      };
      reader.onerror = () => reject(new Error("Read failed"));
      reader.readAsDataURL(file);
    });
  }

  function saveBacklog() {
    return storage.set(BACKLOG_KEY, backlogItems);
  }

  function getFilteredItems() {
    if (statusFilter === "unwatched") return backlogItems.filter((i) => !i.watched);
    if (statusFilter === "watched") return backlogItems.filter((i) => i.watched);
    return backlogItems;
  }

  function copyLink(url) {
    if (!url) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(url)
        .then(() => toast("ก๊อปปี้ลิงก์แล้ว!", "success"))
        .catch(() => toast("ไม่สามารถก๊อปลิงก์อัตโนมัติได้", "warn"));
    } else {
      toast("เบราว์เซอร์ไม่รองรับ Clipboard API", "warn");
    }
  }

  function renderBacklogShell() {
    const panel = document.getElementById("vault-backlog-panel");
    if (!panel) return;

    panel.innerHTML = `
      <div class="vault-top-grid">
        <!-- Summary + Randomizer -->
        <article class="bento-card">
          <div class="card-accent-bar bar-violet"></div>
          <div class="card-header">
            <div class="card-title-group">
              <span class="card-badge badge-violet">Progress</span>
              <h2 class="card-title">สรุปคลังที่ดองไว้</h2>
            </div>
            <span class="count-pill" id="vault-summary-pill">ดูแล้ว 0 / 0 เรื่อง</span>
          </div>

          <div class="progress-track" aria-label="ความคืบหน้าการดู">
            <div class="progress-fill" id="vault-progress-fill"></div>
          </div>

          <p class="view-subtitle" style="margin-bottom: 14px;">
            คิดไม่ออกว่าจะดูอะไรดี? ให้สุ่มเฉพาะเรื่องที่ <strong>ยังไม่ดู</strong> ให้เลย
          </p>

          <button type="button" class="btn-pill btn-violet btn-full" id="vault-random-unwatched-btn">
            สุ่ม 1 เรื่อง (เฉพาะที่ยังไม่ดู)
          </button>
        </article>

        <!-- Add Item Form -->
        <article class="bento-card">
          <div class="card-accent-bar bar-lime"></div>
          <div class="card-header">
            <div class="card-title-group">
              <span class="card-badge badge-lime">Add Backlog</span>
              <h2 class="card-title">เพิ่มหนัง / ซีรีส์ / เกม / คลิป</h2>
            </div>
          </div>

          <form id="vault-add-form" class="vault-form-grid">
            <div class="form-field">
              <label for="vault-category">ประเภท</label>
              <select id="vault-category" class="pill-select">
                <option value="หนัง">🎬 หนัง</option>
                <option value="ซีรีส์">📺 ซีรีส์</option>
                <option value="เกม">🎮 เกม</option>
                <option value="คลิป">▶️ คลิป</option>
              </select>
            </div>

            <div class="form-field">
              <label for="vault-title">ชื่อเรื่อง / ชื่อรายการ *</label>
              <input id="vault-title" class="field-input" type="text" placeholder="เช่น Dune: Part Two" maxlength="100" required />
            </div>

            <div class="form-field full-span">
              <label for="vault-note">โน้ตสั้น ๆ</label>
              <input id="vault-note" class="field-input" type="text" placeholder="เช่น ดูกับเพื่อนวันเสาร์ / ภาคต่อสนุกมาก" maxlength="160" />
            </div>

            <div class="form-field">
              <label for="vault-watch-url">ลิงก์หนัง / แหล่งดู (Watch URL)</label>
              <input id="vault-watch-url" class="field-input" type="text" placeholder="https://www.netflix.com/..." />
            </div>

            <div class="form-field">
              <label for="vault-poster-url">ลิงก์รูปโปสเตอร์ (Poster URL)</label>
              <input id="vault-poster-url" class="field-input" type="text" placeholder="https://.../poster.jpg" />
            </div>

            <div class="form-field full-span">
              <label for="vault-poster-file">หรืออัปโหลดรูปจากเครื่อง (ย่อขนาดอัตโนมัติเพื่อเก็บใน localStorage)</label>
              <div class="upload-row">
                <input id="vault-poster-file" type="file" accept="image/*" />
                <img id="vault-poster-preview" class="poster-preview-mini" alt="ตัวอย่างโปสเตอร์" style="display:none;" />
                <button type="button" class="text-btn" id="vault-clear-upload-btn" style="display:none;">ล้างรูปที่อัปโหลด</button>
              </div>
            </div>

            <div class="full-span">
              <button type="submit" class="btn-pill btn-lime btn-full">+ เพิ่มลงคลัง Backlog</button>
            </div>
          </form>
        </article>
      </div>

      <div id="vault-random-callout"></div>

      <div class="vault-toolbar">
        <div class="vault-filter-group" role="group" aria-label="กรองสถานะ">
          <button type="button" class="pill-chip is-active" data-vault-filter="all">ทั้งหมด</button>
          <button type="button" class="pill-chip" data-vault-filter="unwatched">ยังไม่ดู</button>
          <button type="button" class="pill-chip" data-vault-filter="watched">ดูแล้ว</button>
        </div>
        <span class="count-pill" id="vault-visible-count">แสดง 0 รายการ</span>
      </div>

      <div class="backlog-grid" id="vault-backlog-grid"></div>
    `;

    bindBacklogEvents();
    renderBacklogList();
  }

  function bindBacklogEvents() {
    const form = document.getElementById("vault-add-form");
    const fileInput = document.getElementById("vault-poster-file");
    const previewImg = document.getElementById("vault-poster-preview");
    const clearUploadBtn = document.getElementById("vault-clear-upload-btn");
    const randomBtn = document.getElementById("vault-random-unwatched-btn");

    fileInput.addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        uploadedPosterDataUrl = await compressImageToDataUrl(file);
        previewImg.src = uploadedPosterDataUrl;
        previewImg.style.display = "block";
        clearUploadBtn.style.display = "inline-block";
        toast("เตรียมรูปโปสเตอร์เรียบร้อยแล้ว", "success");
      } catch {
        uploadedPosterDataUrl = "";
        toast("ไม่สามารถอ่านไฟล์รูปนี้ได้", "warn");
      }
    });

    clearUploadBtn.addEventListener("click", () => {
      uploadedPosterDataUrl = "";
      fileInput.value = "";
      previewImg.style.display = "none";
      clearUploadBtn.style.display = "none";
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const category = document.getElementById("vault-category").value;
      const title = document.getElementById("vault-title").value.trim();
      const note = document.getElementById("vault-note").value.trim();
      const watchUrl = sanitizeExternalUrl(document.getElementById("vault-watch-url").value);
      const posterUrlInput = sanitizeExternalUrl(document.getElementById("vault-poster-url").value);

      if (!title) return;

      const finalPoster = uploadedPosterDataUrl || posterUrlInput;
      const newItem = {
        id: `v-${Date.now()}`,
        category,
        title,
        note,
        watchUrl,
        posterUrl: finalPoster,
        watched: false,
        watchedAt: null,
        createdAt: new Date().toISOString()
      };

      backlogItems.unshift(newItem);
      if (!saveBacklog()) {
        // If localStorage quota failed with uploaded image, retry without embedded image
        if (uploadedPosterDataUrl) {
          newItem.posterUrl = posterUrlInput || "";
          backlogItems[0] = newItem;
          saveBacklog();
        }
      }

      form.reset();
      uploadedPosterDataUrl = "";
      previewImg.style.display = "none";
      clearUploadBtn.style.display = "none";
      toast(`เพิ่ม "${title}" ลงคลังแล้ว!`, "success");
      renderBacklogList();
    });

    document.querySelectorAll("[data-vault-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        statusFilter = btn.dataset.vaultFilter;
        renderBacklogList();
      });
    });

    randomBtn.addEventListener("click", () => {
      const unwatched = backlogItems.filter((item) => !item.watched);
      if (unwatched.length === 0) {
        randomPickId = null;
        renderRandomCallout();
        toast("ดูครบทุกเรื่องแล้ว! เพิ่มเรื่องใหม่เข้าคลังได้เลย 🎉", "success");
        return;
      }

      const picked = unwatched[Math.floor(Math.random() * unwatched.length)];
      randomPickId = picked.id;
      renderRandomCallout();
      toast(`สุ่มได้: ${picked.title}`, "success");
    });
  }

  function renderRandomCallout() {
    const callout = document.getElementById("vault-random-callout");
    if (!callout) return;

    if (!randomPickId) {
      callout.innerHTML = "";
      return;
    }

    const picked = backlogItems.find((i) => i.id === randomPickId && !i.watched);
    if (!picked) {
      callout.innerHTML = "";
      return;
    }

    callout.innerHTML = `
      <div class="vault-pick-callout">
        <div>
          <span class="card-badge badge-violet">สุ่มได้สำหรับคืนนี้</span>
          <h3 style="margin:6px 0 2px;">${escapeHtml(picked.category)} · ${escapeHtml(picked.title)}</h3>
          ${picked.note ? `<p class="view-subtitle" style="margin:0;">${escapeHtml(picked.note)}</p>` : ""}
        </div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
          ${
            picked.watchUrl
              ? `<a href="${escapeHtml(picked.watchUrl)}" target="_blank" rel="noopener noreferrer" class="btn-pill btn-violet btn-sm">เปิดลิงก์ดู ↗</a>`
              : ""
          }
          <button type="button" class="btn-pill btn-ghost btn-sm" id="vault-dismiss-pick">ปิด</button>
        </div>
      </div>
    `;

    const dismissBtn = document.getElementById("vault-dismiss-pick");
    if (dismissBtn) {
      dismissBtn.addEventListener("click", () => {
        randomPickId = null;
        renderRandomCallout();
      });
    }
  }

  function renderBacklogList() {
    const grid = document.getElementById("vault-backlog-grid");
    const summaryPill = document.getElementById("vault-summary-pill");
    const progressFill = document.getElementById("vault-progress-fill");
    const visibleCountEl = document.getElementById("vault-visible-count");
    if (!grid) return;

    const total = backlogItems.length;
    const watchedCount = backlogItems.filter((i) => i.watched).length;
    const pct = total > 0 ? Math.round((watchedCount / total) * 100) : 0;

    summaryPill.textContent = `ดูแล้ว ${watchedCount} / ${total} เรื่อง`;
    progressFill.style.width = `${pct}%`;

    document.querySelectorAll("[data-vault-filter]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.vaultFilter === statusFilter);
    });

    const filtered = getFilteredItems();
    visibleCountEl.textContent = `แสดง ${filtered.length} รายการ`;
    renderRandomCallout();

    if (filtered.length === 0) {
      grid.innerHTML = `
        <article class="bento-card" style="grid-column:1 / -1;">
          <div class="empty-state">ยังไม่มีรายการในหมวดนี้ ลองเพิ่มเรื่องโปรดด้านบนได้เลย 🎬</div>
        </article>
      `;
      return;
    }

    grid.innerHTML = filtered
      .map((item) => {
        const posterSrc = item.posterUrl ? item.posterUrl : FALLBACK_POSTER_SVG;
        const watchedDateText = item.watched && item.watchedAt ? `ดูเมื่อ ${formatDateThai(item.watchedAt)}` : "";

        return `
          <article class="backlog-card ${item.watched ? "is-watched" : ""}">
            <div class="backlog-poster-wrap">
              <img
                class="backlog-poster"
                src="${escapeHtml(posterSrc)}"
                alt="${escapeHtml(item.title)}"
                loading="lazy"
              />
              <span class="backlog-cat-badge">${escapeHtml(item.category)}</span>
              ${item.watched ? `<span class="backlog-watched-badge">✓ ดูแล้ว</span>` : ""}
            </div>

            <div class="backlog-body">
              <h3 class="backlog-title">${escapeHtml(item.title)}</h3>
              ${item.note ? `<p class="backlog-note">${escapeHtml(item.note)}</p>` : ""}

              ${
                item.watchUrl
                  ? `
                    <div class="backlog-url-actions">
                      <a
                        class="link-btn"
                        href="${escapeHtml(item.watchUrl)}"
                        target="_blank"
                        rel="noopener noreferrer"
                      >เปิดลิงก์ ↗</a>
                      <button
                        type="button"
                        class="link-btn is-copy"
                        data-copy-url="${escapeHtml(item.watchUrl)}"
                      >ก๊อปลิงก์</button>
                    </div>
                  `
                  : ""
              }

              <div class="backlog-footer">
                <div>
                  <label class="watched-toggle-label">
                    <input
                      type="checkbox"
                      data-toggle-watched="${escapeHtml(item.id)}"
                      ${item.watched ? "checked" : ""}
                    />
                    <span>ดูแล้ว</span>
                  </label>
                  ${watchedDateText ? `<div class="watched-date">${escapeHtml(watchedDateText)}</div>` : ""}
                </div>
                <button
                  type="button"
                  class="icon-del-btn"
                  data-delete-backlog="${escapeHtml(item.id)}"
                  title="ลบรายการ"
                >✕</button>
              </div>
            </div>
          </article>
        `;
      })
      .join("");

    // Automatic fallback if external image URL fails to load
    grid.querySelectorAll(".backlog-poster").forEach((img) => {
      img.addEventListener("error", () => {
        if (img.src !== FALLBACK_POSTER_SVG) {
          img.src = FALLBACK_POSTER_SVG;
        }
      });
    });

    grid.querySelectorAll("[data-copy-url]").forEach((btn) => {
      btn.addEventListener("click", () => copyLink(btn.dataset.copyUrl));
    });

    grid.querySelectorAll("[data-toggle-watched]").forEach((chk) => {
      chk.addEventListener("change", () => {
        const id = chk.dataset.toggleWatched;
        const nowIso = new Date().toISOString();
        backlogItems = backlogItems.map((item) =>
          item.id === id
            ? {
                ...item,
                watched: chk.checked,
                watchedAt: chk.checked ? nowIso : null
              }
            : item
        );
        saveBacklog();
        renderBacklogList();
      });
    });

    grid.querySelectorAll("[data-delete-backlog]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.deleteBacklog;
        backlogItems = backlogItems.filter((item) => item.id !== id);
        if (randomPickId === id) randomPickId = null;
        saveBacklog();
        renderBacklogList();
      });
    });
  }

  /* =========================================================
     PHASE 4 — FILE DROP & CROSS-DEVICE CLIPBOARD (HYBRID)
     ========================================================= */
  const FB = window.MyHavenFirebase || { isConfigured: false, db: null };
  const STORAGE_API = window.MyHavenStorage || null;
  const LOCAL_CLIPBOARD_KEY = "myhaven_local_clipboard";
  const LOCAL_FILEDROPS_KEY = "myhaven_local_filedrops";
  const LOCAL_MEMORIES_KEY = "myhaven_local_memories";

  let clipboardData = storage.get(LOCAL_CLIPBOARD_KEY, {
    currentText: "",
    updatedBy: "",
    updatedAt: 0,
    history: []
  });

  let fileDrops = storage.get(LOCAL_FILEDROPS_KEY, []);
  let selectedExpiryId = "24h";
  let isUploadingDrop = false;

  function getSenderName() {
    const user = FB.getCurrentUser ? FB.getCurrentUser() : null;
    if (user && (user.displayName || user.email)) {
      return user.displayName || user.email.split("@")[0];
    }
    return storage.get("myhaven_player_name", "Me");
  }

  function formatRemainingTime(expiresAt) {
    if (!expiresAt) return "ไม่หมดอายุ";
    const diff = expiresAt - Date.now();
    if (diff <= 0) return "หมดอายุแล้ว";
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    if (hours >= 24) {
      const days = Math.floor(hours / 24);
      return `เหลือ ${days} วัน ${hours % 24} ชม.`;
    }
    return hours > 0 ? `เหลือ ${hours} ชม. ${mins} นาที` : `เหลือ ${Math.max(1, mins)} นาที`;
  }

  function purgeExpiredFileDrops(items) {
    const now = Date.now();
    const active = [];
    const expired = [];
    items.forEach((item) => {
      if (item.expiresAt && item.expiresAt <= now) expired.push(item);
      else active.push(item);
    });

    if (expired.length > 0) {
      expired.forEach((item) => {
        if (STORAGE_API) STORAGE_API.QuickDropAdapter.remove(item);
        if (FB.isConfigured && FB.db) {
          FB.getVaultRef(`fileDrops/${item.id}`)?.remove();
        }
      });
    }
    return active;
  }

  function initFileDropSync() {
    if (FB.isConfigured && FB.db) {
      FB.getVaultRef("clipboard")?.on("value", (snap) => {
        const val = snap.val();
        if (val) {
          clipboardData = {
            currentText: val.currentText || "",
            updatedBy: val.updatedBy || "",
            updatedAt: val.updatedAt || 0,
            history: Array.isArray(val.history) ? val.history : []
          };
          updateClipboardDom();
        }
      });

      FB.getVaultRef("fileDrops")?.on("value", (snap) => {
        const val = snap.val() || {};
        const list = Object.keys(val)
          .map((k) => ({ id: k, ...val[k] }))
          .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        fileDrops = purgeExpiredFileDrops(list);
        renderFileDropList();
      });
    } else {
      fileDrops = purgeExpiredFileDrops(fileDrops);
      storage.set(LOCAL_FILEDROPS_KEY, fileDrops);
    }
  }

  function saveClipboardText(text) {
    const clean = String(text || "").trim();
    if (!clean) {
      toast("กรุณาวางข้อความหรือลิงก์ก่อนบันทึก", "warn");
      return;
    }

    const now = Date.now();
    const sender = getSenderName();
    const nextHistory = [
      { text: clean, sender, createdAt: now },
      ...(clipboardData.history || []).filter((h) => h.text !== clean)
    ].slice(0, 5);

    const payload = {
      currentText: clean,
      updatedBy: sender,
      updatedAt: now,
      history: nextHistory
    };

    clipboardData = payload;
    storage.set(LOCAL_CLIPBOARD_KEY, payload);
    if (FB.isConfigured && FB.db) {
      FB.getVaultRef("clipboard").set(payload);
    }
    updateClipboardDom();
    toast("ซิงก์ข้อความเข้า Cross-Device Clipboard แล้ว 📋", "success");
  }

  function updateClipboardDom() {
    const area = document.getElementById("fd-clipboard-input");
    const meta = document.getElementById("fd-clipboard-meta");
    const histEl = document.getElementById("fd-clipboard-history");
    if (!area || !meta || !histEl) return;

    if (document.activeElement !== area) {
      area.value = clipboardData.currentText || "";
    }
    meta.textContent = clipboardData.updatedAt
      ? `อัปเดตล่าสุดโดย ${clipboardData.updatedBy || "Me"} · ${formatDateThai(new Date(clipboardData.updatedAt).toISOString())}`
      : "วางข้อความหรือลิงก์เพื่อซิงก์ข้ามเครื่อง";

    const history = clipboardData.history || [];
    if (history.length === 0) {
      histEl.innerHTML = `<li class="empty-state" style="padding:10px;">ยังไม่มีประวัติคลิปบอร์ด</li>`;
    } else {
      histEl.innerHTML = history
        .map(
          (h, idx) => `
          <li class="clipboard-hist-item">
            <span class="clipboard-hist-text">${escapeHtml(h.text)}</span>
            <button type="button" class="pill-chip" data-copy-clip-idx="${idx}">Copy</button>
          </li>
        `
        )
        .join("");

      histEl.querySelectorAll("[data-copy-clip-idx]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const item = history[Number(btn.dataset.copyClipIdx)];
          if (item) copyLink(item.text);
        });
      });
    }
  }

  async function handleFileDropUpload(file) {
    if (!file || !STORAGE_API || isUploadingDrop) return;
    const preset =
      STORAGE_API.QuickDropAdapter.config.expiryPresets.find((p) => p.id === selectedExpiryId) ||
      STORAGE_API.QuickDropAdapter.config.expiryPresets[0];

    isUploadingDrop = true;
    const statusEl = document.getElementById("fd-upload-status");
    if (statusEl) statusEl.textContent = `กำลังอัปโหลด "${file.name}"...`;

    try {
      const uploaded = await STORAGE_API.QuickDropAdapter.upload(file, {
        expiryMs: preset.ms,
        expiryLabel: preset.label,
        sender: getSenderName()
      });

      const record = {
        ...uploaded,
        sender: getSenderName()
      };

      if (FB.isConfigured && FB.db) {
        await FB.getVaultRef(`fileDrops/${record.id}`).set(record);
      } else {
        fileDrops.unshift(record);
        storage.set(LOCAL_FILEDROPS_KEY, fileDrops);
        renderFileDropList();
      }
      toast(`โยนไฟล์ "${file.name}" สำเร็จ! (หมดอายุใน ${preset.label})`, "success");
    } catch (err) {
      toast(err.message || "อัปโหลดไฟล์ไม่สำเร็จ", "warn");
    } finally {
      isUploadingDrop = false;
      if (statusEl) statusEl.textContent = "";
    }
  }

  function renderFileDropList() {
    const listEl = document.getElementById("fd-files-list");
    const countEl = document.getElementById("fd-files-count");
    if (!listEl) return;

    const activeList = purgeExpiredFileDrops(fileDrops);
    if (countEl) countEl.textContent = `${activeList.length} ไฟล์`;

    if (activeList.length === 0) {
      listEl.innerHTML = `<li class="empty-state">ยังไม่มีไฟล์โยนชั่วคราว — ลากไฟล์มาวางด้านบนได้เลย 📦</li>`;
      return;
    }

    const formatBytes = STORAGE_API ? STORAGE_API.formatBytes : (b) => `${b} B`;

    listEl.innerHTML = activeList
      .map((item) => {
        const isInline = String(item.downloadUrl || "").startsWith("data:");
        return `
          <li class="filedrop-item">
            <div class="filedrop-meta">
              <strong class="filedrop-name">${escapeHtml(item.name)}</strong>
              <span class="filedrop-sub">
                ${escapeHtml(formatBytes(item.size))} · โดย ${escapeHtml(item.sender || "Me")} ·
                <span class="expiry-chip">⏳ ${escapeHtml(formatRemainingTime(item.expiresAt))}</span>
              </span>
            </div>
            <div class="filedrop-actions">
              <a
                class="btn-pill btn-lime btn-sm"
                style="text-decoration:none;"
                href="${escapeHtml(item.downloadUrl)}"
                ${isInline ? `download="${escapeHtml(item.name)}"` : `target="_blank" rel="noopener noreferrer"`}
              >ดาวน์โหลด ⬇</a>
              <button type="button" class="btn-pill btn-violet btn-sm" data-fd-send-chat="${escapeHtml(item.id)}">ส่งเข้าแชท 💬</button>
              <button type="button" class="icon-del-btn" data-fd-del="${escapeHtml(item.id)}" title="ลบไฟล์">✕</button>
            </div>
          </li>
        `;
      })
      .join("");

    listEl.querySelectorAll("[data-fd-send-chat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const found = fileDrops.find((f) => f.id === btn.dataset.fdSendChat);
        if (found && window.MyHavenHangout && typeof window.MyHavenHangout.sendFileToChat === "function") {
          window.MyHavenHangout.sendFileToChat(found);
        } else {
          toast("ไม่สามารถส่งเข้าแชทได้ในขณะนี้", "warn");
        }
      });
    });

    listEl.querySelectorAll("[data-fd-del]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const found = fileDrops.find((f) => f.id === btn.dataset.fdDel);
        if (!found) return;
        if (STORAGE_API) await STORAGE_API.QuickDropAdapter.remove(found);
        if (FB.isConfigured && FB.db) {
          FB.getVaultRef(`fileDrops/${found.id}`)?.remove();
        } else {
          fileDrops = fileDrops.filter((f) => f.id !== found.id);
          storage.set(LOCAL_FILEDROPS_KEY, fileDrops);
          renderFileDropList();
        }
        toast("ลบไฟล์แล้ว");
      });
    });
  }

  function renderFileDropPanel() {
    const panel = document.getElementById("vault-filedrop-panel");
    if (!panel) return;

    const maxLabel = STORAGE_API ? STORAGE_API.formatBytes(STORAGE_API.QuickDropAdapter.config.maxBytes) : "10 MB";
    const presets = STORAGE_API
      ? STORAGE_API.QuickDropAdapter.config.expiryPresets
      : [
          { id: "24h", label: "24 ชั่วโมง" },
          { id: "7d", label: "7 วัน" }
        ];

    panel.innerHTML = `
      <div class="vault-top-grid">
        <!-- Cross-Device Clipboard -->
        <article class="bento-card">
          <div class="card-accent-bar bar-lime"></div>
          <div class="card-header">
            <div class="card-title-group">
              <span class="card-badge badge-lime">Cross-Device</span>
              <h2 class="card-title">Clipboard</h2>
            </div>
            <button type="button" class="btn-pill btn-outline btn-sm" id="fd-copy-current-btn">Copy</button>
          </div>

          <textarea
            id="fd-clipboard-input"
            class="clipboard-textarea"
            placeholder="วางข้อความ ลิงก์ หรือโค้ดที่อยากเปิดก๊อปบนอีกเครื่อง..."
          ></textarea>

          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-top:10px;">
            <span class="helper-hint" id="fd-clipboard-meta" style="margin:0;">พร้อมซิงก์ข้ามเครื่อง</span>
            <button type="button" class="btn-pill btn-violet btn-sm" id="fd-save-clipboard-btn">ส่งขึ้น Clipboard</button>
          </div>

          <div class="meal-subpanel">
            <div class="subpanel-head"><h3>ประวัติคลิปบอร์ดล่าสุด</h3></div>
            <ul class="clipboard-hist-list" id="fd-clipboard-history"></ul>
          </div>
        </article>

        <!-- File Drop Zone -->
        <article class="bento-card">
          <div class="card-accent-bar bar-violet"></div>
          <div class="card-header">
            <div class="card-title-group">
              <span class="card-badge badge-violet">Quick Drop</span>
              <h2 class="card-title">File Drop</h2>
            </div>
            <span class="count-pill">สูงสุด ${maxLabel} / ไฟล์</span>
          </div>

          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
            <span style="font-size:0.82rem;font-weight:700;color:var(--text-muted);">ตั้งเวลาหมดอายุอัตโนมัติ:</span>
            <div style="display:flex;gap:6px;">
              ${presets
                .map(
                  (p) => `
                  <button type="button" class="pill-chip ${selectedExpiryId === p.id ? "is-active" : ""}" data-fd-expiry="${p.id}">
                    ⏳ ${escapeHtml(p.label)}
                  </button>
                `
                )
                .join("")}
            </div>
          </div>

          <div class="dropzone-box interactive-dropzone" id="fd-dropzone">
            <div style="margin-bottom:10px;">${icon("cloud", "is-xl")}</div>
            <strong style="display:block;margin-bottom:4px;">ลากไฟล์มาวางที่นี่ หรือกดเลือกไฟล์</strong>
            <p class="view-subtitle" style="margin:0 0 12px;font-size:0.84rem;">
              เก็บผ่าน QuickDropAdapter (Firebase Storage + Fallback อัตโนมัติ)
            </p>
            <input type="file" id="fd-file-input" style="display:none;" />
            <button type="button" class="btn-pill btn-violet btn-sm" id="fd-browse-btn">เลือกไฟล์จากเครื่อง</button>
            <div class="helper-hint" id="fd-upload-status" style="margin-top:8px;font-weight:700;color:var(--violet);"></div>
          </div>

          <div class="meal-subpanel">
            <div class="subpanel-head">
              <h3>ไฟล์ล่าสุด</h3>
              <span class="count-pill" id="fd-files-count">0 ไฟล์</span>
            </div>
            <ul class="filedrop-list" id="fd-files-list"></ul>
          </div>
        </article>
      </div>
    `;

    updateClipboardDom();
    renderFileDropList();

    panel.querySelector("#fd-save-clipboard-btn")?.addEventListener("click", () => {
      saveClipboardText(panel.querySelector("#fd-clipboard-input").value);
    });

    panel.querySelector("#fd-copy-current-btn")?.addEventListener("click", () => {
      const val = panel.querySelector("#fd-clipboard-input").value.trim() || clipboardData.currentText;
      if (!val) {
        toast("ยังไม่มีข้อความใน Clipboard", "warn");
        return;
      }
      copyLink(val);
    });

    panel.querySelectorAll("[data-fd-expiry]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedExpiryId = btn.dataset.fdExpiry;
        panel.querySelectorAll("[data-fd-expiry]").forEach((b) => {
          b.classList.toggle("is-active", b.dataset.fdExpiry === selectedExpiryId);
        });
      });
    });

    const dropzone = panel.querySelector("#fd-dropzone");
    const fileInput = panel.querySelector("#fd-file-input");

    panel.querySelector("#fd-browse-btn")?.addEventListener("click", () => fileInput.click());
    fileInput?.addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) handleFileDropUpload(file);
      fileInput.value = "";
    });

    dropzone?.addEventListener("dragover", (e) => {
      e.preventDefault();
      dropzone.classList.add("is-dragover");
    });
    dropzone?.addEventListener("dragleave", () => dropzone.classList.remove("is-dragover"));
    dropzone?.addEventListener("drop", (e) => {
      e.preventDefault();
      dropzone.classList.remove("is-dragover");
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) handleFileDropUpload(file);
    });
  }

  /* =========================================================
     PHASE 4 — MEMORIES GALLERY, ALBUMS, SEARCH & LIGHTBOX
     ========================================================= */
  const DEFAULT_ALBUMS = ["ทริปเที่ยว", "ของกิน", "ความทรงจำ"];

  let memoriesItems = storage.get(LOCAL_MEMORIES_KEY, [
    {
      id: "mem-sample-1",
      album: "ของกิน",
      title: "Afternoon Iced Coffee",
      caption: "กาแฟเย็นกับสมุดโน้ตบ่ายวันเสาร์",
      tags: ["cafe", "afternoon"],
      mediaType: "image",
      mediaUrl: "assets/images/memory-cafe.svg",
      storagePath: "",
      provider: "sample",
      createdAt: Date.now()
    },
    {
      id: "mem-sample-2",
      album: "ทริปเที่ยว",
      title: "Evening Hilltop",
      caption: "แสงเย็นก่อนพระอาทิตย์ตก",
      tags: ["trip", "sunset"],
      mediaType: "image",
      mediaUrl: "assets/images/memory-film.svg",
      storagePath: "",
      provider: "sample",
      createdAt: Date.now() - 3600000
    }
  ]);

  let memAlbumFilter = "all";
  let memSearchQuery = "";
  let lightboxIndex = -1;

  function initMemoriesSync() {
    if (FB.isConfigured && FB.db) {
      FB.getVaultRef("memories")?.on("value", (snap) => {
        const val = snap.val();
        if (!val) {
          memoriesItems = [];
        } else {
          memoriesItems = Object.keys(val)
            .map((k) => ({ id: k, ...val[k] }))
            .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        }
        renderMemoriesGrid();
      });
    }
  }

  function getFilteredMemories() {
    const q = memSearchQuery.trim().toLowerCase();
    return memoriesItems.filter((item) => {
      const matchAlbum = memAlbumFilter === "all" || item.album === memAlbumFilter;
      if (!matchAlbum) return false;
      if (!q) return true;
      const inTitle = String(item.title || "").toLowerCase().includes(q);
      const inCap = String(item.caption || "").toLowerCase().includes(q);
      const inAlbum = String(item.album || "").toLowerCase().includes(q);
      const inTags = Array.isArray(item.tags) && item.tags.some((t) => String(t).toLowerCase().includes(q));
      return inTitle || inCap || inAlbum || inTags;
    });
  }

  function getAllAlbums() {
    const set = new Set(DEFAULT_ALBUMS);
    memoriesItems.forEach((m) => {
      if (m.album) set.add(m.album);
    });
    return Array.from(set);
  }

  function openMemoriesLightbox(indexInFiltered) {
    const filtered = getFilteredMemories();
    if (filtered.length === 0) return;
    lightboxIndex = Math.max(0, Math.min(indexInFiltered, filtered.length - 1));
    renderMemoriesLightbox();
  }

  function closeMemoriesLightbox() {
    lightboxIndex = -1;
    const el = document.getElementById("memories-lightbox");
    if (el) {
      el.classList.remove("is-open");
      el.setAttribute("aria-hidden", "true");
      el.innerHTML = "";
    }
  }

  function renderMemoriesLightbox() {
    const el = document.getElementById("memories-lightbox");
    const filtered = getFilteredMemories();
    if (!el || lightboxIndex < 0 || !filtered[lightboxIndex]) return;

    const item = filtered[lightboxIndex];
    el.classList.add("is-open");
    el.setAttribute("aria-hidden", "false");

    const mediaHtml =
      item.mediaType === "video"
        ? `<video class="lightbox-media" src="${escapeHtml(item.mediaUrl)}" controls autoplay playsinline></video>`
        : `<img class="lightbox-media" src="${escapeHtml(item.mediaUrl)}" alt="${escapeHtml(item.title)}" />`;

    el.innerHTML = `
      <div class="lightbox-content">
        <div class="lightbox-topbar">
          <div>
            <strong>${escapeHtml(item.title)}</strong>
            <span style="opacity:0.75;font-size:0.84rem;margin-left:8px;">อัลบั้ม: ${escapeHtml(item.album || "ทั่วไป")} (${lightboxIndex + 1}/${filtered.length})</span>
          </div>
          <button type="button" class="btn-pill btn-ghost btn-sm" id="lb-close-btn">✕ ปิด</button>
        </div>

        <div class="lightbox-stage">
          <button type="button" class="lightbox-nav-btn" id="lb-prev-btn" aria-label="ก่อนหน้า">‹</button>
          ${mediaHtml}
          <button type="button" class="lightbox-nav-btn" id="lb-next-btn" aria-label="ถัดไป">›</button>
        </div>

        <div class="lightbox-footer">
          <p style="margin:0 0 6px;">${escapeHtml(item.caption || "")}</p>
          <div style="display:flex;flex-wrap:wrap;gap:6px;">
            ${(item.tags || []).map((t) => `<span class="tier-tag">#${escapeHtml(t)}</span>`).join("")}
          </div>
        </div>
      </div>
    `;

    el.querySelector("#lb-close-btn")?.addEventListener("click", closeMemoriesLightbox);
    el.querySelector("#lb-prev-btn")?.addEventListener("click", () => {
      lightboxIndex = (lightboxIndex - 1 + filtered.length) % filtered.length;
      renderMemoriesLightbox();
    });
    el.querySelector("#lb-next-btn")?.addEventListener("click", () => {
      lightboxIndex = (lightboxIndex + 1) % filtered.length;
      renderMemoriesLightbox();
    });
    el.onclick = (e) => {
      if (e.target === el) closeMemoriesLightbox();
    };
  }

  function renderMemoriesGrid() {
    const albumBar = document.getElementById("mem-album-filters");
    const grid = document.getElementById("mem-gallery-grid");
    const countEl = document.getElementById("mem-visible-count");
    if (!albumBar || !grid) return;

    const albums = getAllAlbums();
    albumBar.innerHTML = [
      `<button type="button" class="pill-chip ${memAlbumFilter === "all" ? "is-active" : ""}" data-mem-album="all">ทั้งหมด</button>`,
      ...albums.map(
        (al) =>
          `<button type="button" class="pill-chip ${memAlbumFilter === al ? "is-active" : ""}" data-mem-album="${escapeHtml(al)}">${escapeHtml(al)}</button>`
      )
    ].join("");

    albumBar.querySelectorAll("[data-mem-album]").forEach((btn) => {
      btn.addEventListener("click", () => {
        memAlbumFilter = btn.dataset.memAlbum;
        renderMemoriesGrid();
      });
    });

    const filtered = getFilteredMemories();
    if (countEl) countEl.textContent = `${filtered.length} รายการ`;

    if (filtered.length === 0) {
      grid.innerHTML = `<article class="bento-card" style="grid-column:1/-1;"><div class="empty-state">ไม่พบความทรงจำในอัลบั้มหรือคำค้นนี้ 📸</div></article>`;
      return;
    }

    grid.innerHTML = filtered
      .map((item, idx) => {
        const isVideo = item.mediaType === "video";
        return `
          <article class="polaroid-card memory-card">
            <div class="memory-thumb-wrap" data-open-lb="${idx}" role="button" tabindex="0">
              ${
                isVideo
                  ? `<video class="memory-thumb" src="${escapeHtml(item.mediaUrl)}" muted playsinline preload="metadata"></video><span class="memory-type-badge">🎬 วิดีโอ</span>`
                  : `<img class="memory-thumb" src="${escapeHtml(item.mediaUrl)}" alt="${escapeHtml(item.title)}" loading="lazy" />`
              }
              <span class="backlog-cat-badge">${escapeHtml(item.album || "ทั่วไป")}</span>
            </div>
            <div class="memory-card-body">
              <strong class="memory-title">${escapeHtml(item.title)}</strong>
              ${item.caption ? `<p class="backlog-note">${escapeHtml(item.caption)}</p>` : ""}
              <div class="memory-tags-row">
                ${(item.tags || []).map((t) => `<span class="tier-tag">#${escapeHtml(t)}</span>`).join("")}
              </div>
              <div class="backlog-footer" style="margin-top:8px;">
                <button type="button" class="pill-chip" data-open-lb="${idx}">🔍 ดูเต็มจอ</button>
                <button type="button" class="icon-del-btn" data-mem-del="${escapeHtml(item.id)}" title="ลบความทรงจำ">✕</button>
              </div>
            </div>
          </article>
        `;
      })
      .join("");

    grid.querySelectorAll(".memory-thumb").forEach((img) => {
      if (img.tagName === "IMG") {
        img.addEventListener("error", () => {
          if (img.src !== FALLBACK_POSTER_SVG) img.src = FALLBACK_POSTER_SVG;
        });
      }
    });

    grid.querySelectorAll("[data-open-lb]").forEach((el) => {
      el.addEventListener("click", () => openMemoriesLightbox(Number(el.dataset.openLb)));
    });

    grid.querySelectorAll("[data-mem-del]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const found = memoriesItems.find((m) => m.id === btn.dataset.memDel);
        if (!found) return;
        if (STORAGE_API) await STORAGE_API.LongTermMediaAdapter.removeMedia(found);
        if (FB.isConfigured && FB.db) {
          FB.getVaultRef(`memories/${found.id}`)?.remove();
        } else {
          memoriesItems = memoriesItems.filter((m) => m.id !== found.id);
          storage.set(LOCAL_MEMORIES_KEY, memoriesItems);
          renderMemoriesGrid();
        }
        toast("ลบรายการความทรงจำแล้ว");
      });
    });
  }

  function renderMemoriesPanel() {
    const panel = document.getElementById("vault-memories-panel");
    if (!panel) return;

    panel.innerHTML = `
      <article class="bento-card" style="margin-bottom:20px;">
        <div class="card-accent-bar bar-pink"></div>
        <div class="card-header">
          <div class="card-title-group">
            <span class="card-badge badge-pink">Archive</span>
            <h2 class="card-title">Memories</h2>
          </div>
          <span class="count-pill">Provider: ${escapeHtml(STORAGE_API?.LongTermMediaAdapter.config.activeProvider || "hybrid")}</span>
        </div>

        <form id="mem-add-form" class="vault-form-grid">
          <div class="form-field">
            <label for="mem-title">ชื่อความทรงจำ *</label>
            <input id="mem-title" class="field-input" type="text" placeholder="เช่น ทริปเชียงใหม่วันฝนตก" maxlength="100" required />
          </div>
          <div class="form-field">
            <label for="mem-album">อัลบั้ม (เลือกหรือพิมพ์ชื่อใหม่)</label>
            <input id="mem-album" class="field-input" list="mem-album-datalist" value="ความทรงจำ" maxlength="40" />
            <datalist id="mem-album-datalist">
              ${DEFAULT_ALBUMS.map((a) => `<option value="${escapeHtml(a)}"></option>`).join("")}
            </datalist>
          </div>
          <div class="form-field">
            <label for="mem-caption">คำบรรยายสั้น ๆ</label>
            <input id="mem-caption" class="field-input" type="text" placeholder="เก็บไว้ดูย้อนหลัง..." maxlength="160" />
          </div>
          <div class="form-field">
            <label for="mem-tags">แท็ก (คั่นด้วยลูกน้ำ ,)</label>
            <input id="mem-tags" class="field-input" type="text" placeholder="trip, cafe, 2026" maxlength="100" />
          </div>
          <div class="form-field">
            <label for="mem-url">วางลิงก์รูป/วิดีโอจาก Cloud Folder / R2 / CDN</label>
            <input id="mem-url" class="field-input" type="text" placeholder="https://.../photo.jpg หรือ video.mp4" />
          </div>
          <div class="form-field">
            <label for="mem-file">หรืออัปโหลดรูป/วิดีโอจากเครื่อง</label>
            <input id="mem-file" type="file" accept="image/*,video/*" />
          </div>
          <div class="full-span">
            <button type="submit" class="btn-pill btn-violet btn-full" id="mem-submit-btn">+ บันทึกลงคลัง Memories</button>
          </div>
        </form>
      </article>

      <div class="vault-toolbar">
        <div class="vault-filter-group" id="mem-album-filters"></div>
        <div style="display:flex;gap:8px;align-items:center;flex:1;max-width:340px;">
          <input id="mem-search-input" class="pill-input" type="search" placeholder="🔍 ค้นหาชื่อ / คำบรรยาย / #แท็ก..." />
          <span class="count-pill" id="mem-visible-count">0 รายการ</span>
        </div>
      </div>

      <div class="polaroid-grid" id="mem-gallery-grid"></div>
    `;

    renderMemoriesGrid();

    panel.querySelector("#mem-search-input")?.addEventListener("input", (e) => {
      memSearchQuery = e.target.value;
      renderMemoriesGrid();
    });

    panel.querySelector("#mem-add-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!STORAGE_API) return;

      const title = panel.querySelector("#mem-title").value.trim();
      const album = panel.querySelector("#mem-album").value.trim() || "ความทรงจำ";
      const caption = panel.querySelector("#mem-caption").value.trim();
      const rawTags = panel.querySelector("#mem-tags").value;
      const tags = rawTags
        .split(",")
        .map((t) => t.trim().replace(/^#/, ""))
        .filter(Boolean);
      const urlVal = panel.querySelector("#mem-url").value.trim();
      const fileInput = panel.querySelector("#mem-file");
      const file = fileInput.files && fileInput.files[0];

      if (!title) return;
      if (!file && !urlVal) {
        toast("กรุณาเลือกไฟล์รูป/วิดีโอ หรือวางลิงก์สื่ออย่างน้อย 1 อย่าง", "warn");
        return;
      }

      const submitBtn = panel.querySelector("#mem-submit-btn");
      submitBtn.disabled = true;
      submitBtn.textContent = "กำลังบันทึก...";

      try {
        const mediaObj = file
          ? await STORAGE_API.LongTermMediaAdapter.uploadMedia(file, { album })
          : STORAGE_API.LongTermMediaAdapter.createFromExternalUrl(urlVal);

        const record = {
          ...mediaObj,
          album,
          title,
          caption,
          tags,
          addedBy: getSenderName(),
          createdAt: Date.now()
        };

        if (FB.isConfigured && FB.db) {
          await FB.getVaultRef(`memories/${record.id}`).set(record);
        } else {
          memoriesItems.unshift(record);
          storage.set(LOCAL_MEMORIES_KEY, memoriesItems);
          renderMemoriesGrid();
        }

        panel.querySelector("#mem-add-form").reset();
        panel.querySelector("#mem-album").value = album;
        toast(`บันทึก "${title}" ลงอัลบั้ม ${album} แล้ว 📸`, "success");
      } catch (err) {
        toast(err.message || "ไม่สามารถบันทึกความทรงจำได้", "warn");
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = "+ บันทึกลงคลัง Memories";
      }
    });
  }

  document.addEventListener("keydown", (e) => {
    if (lightboxIndex < 0) return;
    const filtered = getFilteredMemories();
    if (e.key === "Escape") closeMemoriesLightbox();
    else if (e.key === "ArrowLeft" && filtered.length > 0) {
      lightboxIndex = (lightboxIndex - 1 + filtered.length) % filtered.length;
      renderMemoriesLightbox();
    } else if (e.key === "ArrowRight" && filtered.length > 0) {
      lightboxIndex = (lightboxIndex + 1) % filtered.length;
      renderMemoriesLightbox();
    }
  });

  function switchVaultSubtab(subtab) {
    const target = ["backlog", "memories", "file-drop"].includes(subtab) ? subtab : "backlog";
    document.querySelectorAll("[data-vault-subtab]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.vaultSubtab === target);
    });

    document.getElementById("vault-backlog-panel")?.classList.toggle("is-active", target === "backlog");
    document.getElementById("vault-memories-panel")?.classList.toggle("is-active", target === "memories");
    document.getElementById("vault-filedrop-panel")?.classList.toggle("is-active", target === "file-drop");

    storage.set(SUBTAB_KEY, target);
  }

  function initVault() {
    renderBacklogShell();
    renderMemoriesPanel();
    renderFileDropPanel();
    initFileDropSync();
    initMemoriesSync();

    document.querySelectorAll("[data-vault-subtab]").forEach((btn) => {
      btn.addEventListener("click", () => switchVaultSubtab(btn.dataset.vaultSubtab));
    });

    switchVaultSubtab(storage.get(SUBTAB_KEY, "backlog"));
  }

  document.addEventListener("DOMContentLoaded", initVault);
})();
