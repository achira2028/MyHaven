/**
 * MyHaven — Hybrid Storage Adapters (Phase 4)
 * -------------------------------------------
 * แยกโครงสร้างการจัดเก็บออกเป็น 2 ชั้นอย่างชัดเจน เพื่อให้ต่อยอด/เปลี่ยนปลายทางได้โดยไม่รื้อ UI:
 *
 * 1. QuickDropAdapter (ไฟล์โยนชั่วคราว ขนาดเล็ก–กลาง <= 10 MB)
 *    - ปลายทางหลัก: Firebase Storage (โฟลเดอร์ fileDrops/)
 *    - Fallback อัตโนมัติ: กรณียังไม่เปิด Firebase Storage หรือออฟไลน์ จะรองรับไฟล์เล็ก (<= 350 KB)
 *      แบบ Inline Data URL เพื่อให้โยนข้ามเครื่องผ่าน RTDB ได้ทันที
 *
 * 2. LongTermMediaAdapter (คลังความทรงจำระยะยาว / ไฟล์รูป-วิดีโอขนาดใหญ่)
 *    - รองรับการสลับ provider เช่น "firebase-storage", "external-url" (Cloudflare R2 / Google Drive / NAS)
 *      หรือ "custom-endpoint" ในอนาคตจากไฟล์นี้ไฟล์เดียวโดยไม่ต้องแก้ไข UI ของหน้า Memories
 */
(function () {
  const FB = window.MyHavenFirebase || { isConfigured: false, storage: null };

  const QUICK_DROP_CONFIG = {
    maxBytes: 10 * 1024 * 1024, // 10 MB ต่อไฟล์
    inlineFallbackMaxBytes: 350 * 1024, // 350 KB กรณี fallback เมื่อยังไม่ได้เปิด Firebase Storage
    expiryPresets: [
      { id: "24h", label: "24 ชั่วโมง", ms: 24 * 60 * 60 * 1000 },
      { id: "7d", label: "7 วัน", ms: 7 * 24 * 60 * 60 * 1000 }
    ]
  };

  const LONG_TERM_CONFIG = {
    activeProvider: "firebase-storage", // "firebase-storage" | "external-url" | "custom-endpoint"
    maxUploadBytes: 50 * 1024 * 1024, // 50 MB สำหรับอัปโหลดตรงผ่าน Storage
    customUploadEndpoint: "", // ตั้ง URL สำหรับ Cloudflare R2 Worker / NAS API ในอนาคตได้ตรงนี้
    externalFolderHint: "รองรับลิงก์รูป/วิดีโอจาก Cloudflare R2, Google Drive (Direct), CDN หรือ NAS"
  };

  function formatBytes(bytes) {
    const n = Number(bytes) || 0;
    if (n < 1024) return `${n} B`;
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
    return `${(n / (1024 * 1024)).toFixed(2)} MB`;
  }

  function sanitizeFilename(name) {
    return String(name || "file")
      .replace(/[^a-zA-Z0-9ก-๙._-]/g, "_")
      .slice(0, 80);
  }

  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("ไม่สามารถอ่านไฟล์ได้"));
      reader.readAsDataURL(file);
    });
  }

  function compressImageForFallback(file, maxWidth = 720, quality = 0.78) {
    return new Promise((resolve, reject) => {
      readFileAsDataUrl(file)
        .then((dataUrl) => {
          const img = new Image();
          img.onload = () => {
            const scale = img.width > maxWidth ? maxWidth / img.width : 1;
            const canvas = document.createElement("canvas");
            canvas.width = Math.round(img.width * scale);
            canvas.height = Math.round(img.height * scale);
            const ctx = canvas.getContext("2d");
            if (!ctx) return reject(new Error("Canvas unavailable"));
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            resolve(canvas.toDataURL("image/jpeg", quality));
          };
          img.onerror = () => reject(new Error("Invalid image"));
          img.src = dataUrl;
        })
        .catch(reject);
    });
  }

  /* ==================== 1. QUICK DROP ADAPTER ==================== */
  const QuickDropAdapter = {
    config: QUICK_DROP_CONFIG,

    validate(file) {
      if (!file) return { ok: false, reason: "ไม่พบไฟล์ที่เลือก" };
      if (file.size > QUICK_DROP_CONFIG.maxBytes) {
        return {
          ok: false,
          reason: `ไฟล์ใหญ่เกินขีดจำกัด (${formatBytes(file.size)} / สูงสุด ${formatBytes(QUICK_DROP_CONFIG.maxBytes)})`
        };
      }
      return { ok: true };
    },

    async upload(file, options = {}) {
      const check = this.validate(file);
      if (!check.ok) throw new Error(check.reason);

      const id = `fd_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const safeName = sanitizeFilename(file.name);
      const expiryMs = Number(options.expiryMs) || QUICK_DROP_CONFIG.expiryPresets[0].ms;
      const now = Date.now();
      const expiresAt = now + expiryMs;

      // Primary path: Firebase Storage
      if (FB.isConfigured && FB.storage) {
        try {
          const storagePath = `fileDrops/${id}_${safeName}`;
          const ref = FB.storage.ref(storagePath);
          const taskSnap = await ref.put(file, {
            contentType: file.type || "application/octet-stream",
            customMetadata: {
              expiresAt: String(expiresAt),
              uploadedBy: String(options.sender || "Guest")
            }
          });
          const downloadUrl = await taskSnap.ref.getDownloadURL();
          return {
            id,
            name: file.name,
            size: file.size,
            mimeType: file.type || "application/octet-stream",
            downloadUrl,
            storagePath,
            provider: "firebase-storage",
            createdAt: now,
            expiresAt,
            expiryLabel: options.expiryLabel || "24 ชั่วโมง"
          };
        } catch (err) {
          // Fall through to small-file inline fallback if Storage bucket isn't enabled yet
          if (file.size > QUICK_DROP_CONFIG.inlineFallbackMaxBytes) {
            throw new Error(
              `อัปโหลดขึ้น Firebase Storage ไม่สำเร็จ (${err.code || err.message}) — กรุณาเปิดใช้ Firebase Storage ใน Console หรือทดสอบด้วยไฟล์ขนาด <= 350 KB`
            );
          }
        }
      }

      // Fallback path for small files when Storage is not enabled/offline
      if (file.size > QUICK_DROP_CONFIG.inlineFallbackMaxBytes) {
        throw new Error(
          `ยังไม่พบ Firebase Storage ที่พร้อมใช้งาน (โหมดสำรองรับไฟล์ชั่วคราวได้ไม่เกิน ${formatBytes(QUICK_DROP_CONFIG.inlineFallbackMaxBytes)})`
        );
      }

      const dataUrl = await readFileAsDataUrl(file);
      return {
        id,
        name: file.name,
        size: file.size,
        mimeType: file.type || "application/octet-stream",
        downloadUrl: dataUrl,
        storagePath: "",
        provider: "inline-fallback",
        createdAt: now,
        expiresAt,
        expiryLabel: options.expiryLabel || "24 ชั่วโมง"
      };
    },

    async remove(item) {
      if (!item || !item.storagePath || !FB.storage) return;
      try {
        await FB.storage.ref(item.storagePath).delete();
      } catch {
        // ignore if already removed
      }
    }
  };

  /* ==================== 2. LONG-TERM MEDIA ADAPTER ==================== */
  const LongTermMediaAdapter = {
    config: LONG_TERM_CONFIG,

    detectMediaType(fileOrUrl) {
      if (typeof fileOrUrl === "string") {
        if (/\.(mp4|webm|mov|m4v|ogg)(\?.*)?$/i.test(fileOrUrl)) return "video";
        return "image";
      }
      if (fileOrUrl && fileOrUrl.type && fileOrUrl.type.startsWith("video/")) return "video";
      return "image";
    },

    normalizeExternalUrl(rawUrl) {
      const trimmed = String(rawUrl || "").trim();
      if (!trimmed || /^javascript:/i.test(trimmed)) return "";
      return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    },

    async uploadMedia(file, options = {}) {
      if (!file) throw new Error("ไม่พบไฟล์รูปหรือวิดีโอ");
      if (file.size > LONG_TERM_CONFIG.maxUploadBytes) {
        throw new Error(`ไฟล์ใหญ่เกิน ${formatBytes(LONG_TERM_CONFIG.maxUploadBytes)} — แนะนำวางเป็นลิงก์จาก Cloud Folder / R2 แทน`);
      }

      const id = `mem_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const mediaType = this.detectMediaType(file);
      const safeAlbum = sanitizeFilename(options.album || "general");
      const safeName = sanitizeFilename(file.name);

      // Provider 1: Firebase Storage (default ready-to-use)
      if (LONG_TERM_CONFIG.activeProvider === "firebase-storage" && FB.isConfigured && FB.storage) {
        try {
          const storagePath = `memories/${safeAlbum}/${id}_${safeName}`;
          const snap = await FB.storage.ref(storagePath).put(file, {
            contentType: file.type || (mediaType === "video" ? "video/mp4" : "image/jpeg")
          });
          const mediaUrl = await snap.ref.getDownloadURL();
          return {
            id,
            mediaType,
            mediaUrl,
            storagePath,
            provider: "firebase-storage"
          };
        } catch (err) {
          if (mediaType === "video") {
            throw new Error(`อัปโหลดวิดีโอขึ้น Storage ไม่สำเร็จ (${err.code || err.message}) — แนะนำวางลิงก์วิดีโอภายนอกแทน`);
          }
        }
      }

      // Fallback for images if Storage isn't enabled yet
      if (mediaType === "image") {
        const compressed = await compressImageForFallback(file, 720, 0.78);
        return {
          id,
          mediaType: "image",
          mediaUrl: compressed,
          storagePath: "",
          provider: "inline-image-fallback"
        };
      }

      throw new Error("กรุณาเปิดใช้ Firebase Storage หรือวางลิงก์วิดีโอจาก Cloud Folder ภายนอก");
    },

    createFromExternalUrl(rawUrl, preferredType) {
      const mediaUrl = this.normalizeExternalUrl(rawUrl);
      if (!mediaUrl) throw new Error("ลิงก์รูป/วิดีโอไม่ถูกต้อง");
      return {
        id: `mem_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        mediaType: preferredType === "video" || preferredType === "image" ? preferredType : this.detectMediaType(mediaUrl),
        mediaUrl,
        storagePath: "",
        provider: "external-url"
      };
    },

    async removeMedia(item) {
      if (!item || !item.storagePath || !FB.storage) return;
      try {
        await FB.storage.ref(item.storagePath).delete();
      } catch {
        // ignore
      }
    }
  };

  window.MyHavenStorage = {
    QuickDropAdapter,
    LongTermMediaAdapter,
    formatBytes
  };
})();
