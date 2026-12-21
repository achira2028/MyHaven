/**
 * MyHaven — Card Skin / Holo Foil FX System (Feature 18)
 * Upgrade any owned card with Stardust to unlock:
 *   - Tier 1: ✨ Holo Rainbow Foil (120 ✧) -> +8% Raid Power + Rainbow 3D Tilt Sheen
 *   - Tier 2: 👑 Prismatic Gold Foil (300 ✧) -> +18% Raid Power + Gold Border + Prismatic Shimmer
 */
(function () {
  const { storage, escapeHtml, toast } = window.MyHaven;
  const HOLO_SKINS_KEY = "myhaven_holo_skins_v1";

  const FOIL_TIERS = {
    holo: {
      id: "holo",
      label: "✨ Holo Foil",
      cost: 120,
      powerMult: 1.08,
      className: "foil-skin-holo",
      desc: "เอฟเฟกต์สีรุ้งโฮโลแกรม 3D + พลัง Raid +8%"
    },
    gold: {
      id: "gold",
      label: "👑 Prismatic Gold",
      cost: 300,
      powerMult: 1.18,
      className: "foil-skin-gold",
      desc: "ขอบทองคำปริซึมวิบวับ 3D + พลัง Raid +18%"
    }
  };

  let skins = storage.get(HOLO_SKINS_KEY, {});
  if (!skins || typeof skins !== "object") skins = {};

  function getCardSkin(cardId) {
    if (!cardId) return null;
    const tier = skins[cardId];
    return FOIL_TIERS[tier] ? tier : null;
  }

  function getCardSkinMeta(cardId) {
    const tier = getCardSkin(cardId);
    return tier ? FOIL_TIERS[tier] : null;
  }

  function getCardSkinPowerMult(cardId) {
    const meta = getCardSkinMeta(cardId);
    return meta ? meta.powerMult : 1.0;
  }

  function upgradeCardSkin(cardId, tierId) {
    const meta = FOIL_TIERS[tierId];
    if (!cardId || !meta) return false;
    const current = getCardSkin(cardId);
    if (current === tierId) {
      toast(`การ์ดใบนี้มีสกิน ${meta.label} อยู่แล้ว!`, "info");
      return false;
    }
    if (current === "gold" && tierId === "holo") {
      toast("การ์ดใบนี้เป็นระดับสูงสุด 👑 Prismatic Gold แล้ว!", "info");
      return false;
    }

    const discount = current === "holo" && tierId === "gold" ? 80 : 0;
    const finalCost = Math.max(0, meta.cost - discount);

    if (!window.MyHavenGacha?.spendStardust?.(finalCost, `อัปเกรดสกิน ${meta.label}`, { silent: true })) {
      return false;
    }

    skins[cardId] = tierId;
    storage.set(HOLO_SKINS_KEY, skins);
    toast(`✨ อัปเกรดสกิน ${meta.label} สำเร็จ! (-${finalCost} ✧) ลองขยับเมาส์หรือเอียงการ์ดดูได้เลย!`, "success");
    window.MyHavenCardGames?.playSfx?.("win");

    window.dispatchEvent(new CustomEvent("myhaven:skinchange", { detail: { cardId, tier: tierId } }));
    return true;
  }

  function getSkinCount() {
    return Object.keys(skins).filter((k) => FOIL_TIERS[skins[k]]).length;
  }

  function renderModalSkinSection(cardId) {
    const current = getCardSkin(cardId);
    const dustBal = window.MyHavenGacha?.getStardust?.() ?? 0;

    if (current === "gold") {
      return `
        <div class="holo-skin-box is-gold">
          <div class="holo-skin-head">
            <span>👑 <strong>Prismatic Gold Foil</strong></span>
            <span class="count-pill">MAX SKIN · +18% PWR</span>
          </div>
          <div class="quiet-meta">ปลดล็อกเอฟเฟกต์ขอบทองคำปริซึม 3D แล้ว! ลองเลื่อนเมาส์บนการ์ดด้านบน</div>
        </div>
      `;
    }

    const goldCost = current === "holo" ? FOIL_TIERS.gold.cost - 80 : FOIL_TIERS.gold.cost;

    return `
      <div class="holo-skin-box ${current === "holo" ? "is-holo" : ""}">
        <div class="holo-skin-head">
          <span>${current === "holo" ? "✨ <strong>Holo Foil ปลดล็อกแล้ว</strong> (+8% PWR)" : "✨ <strong>Card Skin — Holo Foil FX</strong>"}</span>
          <span class="quiet-meta">✧ ${dustBal.toLocaleString()}</span>
        </div>
        <div class="holo-skin-actions">
          ${
            current !== "holo"
              ? `<button type="button" class="btn-pill btn-gacha-violet btn-sm" data-holo-upgrade="holo" data-holo-card="${escapeHtml(cardId)}" style="flex:1;" ${dustBal < FOIL_TIERS.holo.cost ? "disabled" : ""}>
                  ✨ ใส่ Holo Foil (-${FOIL_TIERS.holo.cost} ✧)
                </button>`
              : ""
          }
          <button type="button" class="btn-pill btn-gacha-gold btn-sm" data-holo-upgrade="gold" data-holo-card="${escapeHtml(cardId)}" style="flex:1;" ${dustBal < goldCost ? "disabled" : ""}>
            👑 อัป Prismatic Gold (-${goldCost} ✧)
          </button>
        </div>
      </div>
    `;
  }

  /* Pointer-tracked 3D tilt sheen for any .foil-skin-holo or .foil-skin-gold element */
  function bindInteractiveFoil(root = document) {
    root.querySelectorAll(".foil-skin-holo, .foil-skin-gold").forEach((el) => {
      if (el.dataset.foilBound === "1") return;
      el.dataset.foilBound = "1";
      el.addEventListener("pointermove", (e) => {
        const rect = el.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
        const rx = (0.5 - py) * 16;
        const ry = (px - 0.5) * 16;
        el.style.setProperty("--foil-x", `${Math.round(px * 100)}%`);
        el.style.setProperty("--foil-y", `${Math.round(py * 100)}%`);
        el.style.transform = `perspective(700px) rotateX(${rx.toFixed(1)}deg) rotateY(${ry.toFixed(1)}deg) scale(1.02)`;
      });
      el.addEventListener("pointerleave", () => {
        el.style.transform = "";
        el.style.removeProperty("--foil-x");
        el.style.removeProperty("--foil-y");
      });
    });
  }

  window.MyHavenHoloFoil = {
    FOIL_TIERS,
    getCardSkin,
    getCardSkinMeta,
    getCardSkinPowerMult,
    getSkinCount,
    upgradeCardSkin,
    renderModalSkinSection,
    bindInteractiveFoil
  };
})();
