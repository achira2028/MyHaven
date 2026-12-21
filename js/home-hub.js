/**
 * MyHaven — Game Hub Home Dashboard
 * Clean, zero-clutter home screen featuring your Active Pet Partner,
 * Live Wallet & Collection Stats, and 1-Click Game Portals.
 */
(function () {
  const { storage, escapeHtml, switchTab } = window.MyHaven;

  function renderHomeHub() {
    const host = document.getElementById("home-hub-root");
    if (!host) return;

    const petRaw = storage.get("myhaven_pet_room_state_v1", {}) || {};
    const activePetId = petRaw.activePetId || "mochi-cat";
    const unlockedPets = Array.isArray(petRaw.unlockedPets) ? petRaw.unlockedPets : ["mochi-cat"];
    const petLvl = Math.max(1, Number(petRaw.level) || 1);
    const petStage = Math.max(1, Math.min(5, Number(petRaw.petEvoStages?.[activePetId]) || 1));
    const petAcc = petRaw.activeAccessory || "none";
    const petShiny = Boolean(petRaw.shinyActive?.[activePetId]);
    const evoLine = window.MyHavenPetSvg?.getEvoLine?.(activePetId) || [];
    const petForm = evoLine[Math.min(evoLine.length - 1, petStage - 1)] || { name: activePetId, title: "Partner" };

    const tokens = window.MyHavenGacha?.getTokens?.() ?? 0;
    const stardust = window.MyHavenGacha?.getStardust?.() ?? 0;
    const allCards = window.MyHavenGacha?.getAllCards?.() || [];
    const ownedCards = allCards.filter((c) => (c.ownedCount || 0) > 0).length;
    const battleStats = storage.get("myhaven_pet_battle_stats_v2", {}) || {};
    const bestTower = Number(battleStats.bestTowerFloor) || 0;

    const hour = new Date().getHours();
    const greeting = hour < 12 ? "สวัสดีตอนเช้า ☀️" : hour < 18 ? "สวัสดีตอนบ่าย 🌤️" : "สวัสดีตอนค่ำ 🌙";

    host.innerHTML = `
      <section class="hh-hero">
        <div class="hh-hero-pet">
          <div class="hh-pet-glow"></div>
          <div class="hh-pet-svg">
            ${window.MyHavenPetSvg?.renderPetSvg(activePetId, petAcc, petStage, petShiny) || ""}
          </div>
          <span class="hh-pet-lvl-pill">Lv.${petLvl} · Stage ${petStage}</span>
        </div>

        <div class="hh-hero-info">
          <span class="hh-kicker">${greeting} · MYHAVEN GAME HUB</span>
          <h1 class="hh-title">${escapeHtml(petForm.name)} พร้อมลุยแล้ว!</h1>
          <p class="hh-sub">${escapeHtml(petForm.title || "คู่หูสัตว์เลี้ยงของคุณ")} — เลือกโหมดที่อยากเล่นด้านล่างได้เลย</p>

          <div class="hh-stats-row">
            <div class="hh-stat-pill"><span>✦</span><strong>${tokens.toLocaleString()}</strong><small>เหรียญสุ่ม</small></div>
            <div class="hh-stat-pill"><span>✧</span><strong>${stardust.toLocaleString()}</strong><small>เศษดาว</small></div>
            <div class="hh-stat-pill"><span>🐾</span><strong>${unlockedPets.length}/38</strong><small>สัตว์เลี้ยง</small></div>
            <div class="hh-stat-pill"><span>🃏</span><strong>${ownedCards}/${allCards.length || 168}</strong><small>การ์ดสะสม</small></div>
            <div class="hh-stat-pill"><span>🗼</span><strong>${bestTower}F</strong><small>หอคอยสูงสุด</small></div>
          </div>
        </div>
      </section>

      <section class="hh-portals-grid" aria-label="เมนูลัดเข้าเล่น">
        <button type="button" class="hh-portal-card is-pet" data-hh-go="pet-room">
          <span class="hh-portal-ico">🐾</span>
          <div class="hh-portal-copy">
            <strong>Pet Room &amp; Battle</strong>
            <small>เลี้ยงสัตว์ 38 ตัว · Evo 5 ขั้น · ไต่หอคอย Battle Tower &amp; ตีบอส</small>
          </div>
          <span class="hh-portal-arrow">→</span>
        </button>

        <button type="button" class="hh-portal-card is-gacha" data-hh-go="gacha">
          <span class="hh-portal-ico">🃏</span>
          <div class="hh-portal-copy">
            <strong>Gacha Studio (168 ใบ)</strong>
            <small>สุ่มการ์ดสัตว์เลี้ยง 14 คอลเลกชันไม่ซ้ำ + ภารกิจสะสมครบเซ็ต</small>
          </div>
          <span class="hh-portal-arrow">→</span>
        </button>

        <button type="button" class="hh-portal-card is-arcade" data-hh-go="arcade">
          <span class="hh-portal-ico">⚡</span>
          <div class="hh-portal-copy">
            <strong>Pet Snap! &amp; Arcade</strong>
            <small>การ์ดเกม 3 เลนสไตล์ Marvel Snap · Card Clash · Pet Slot</small>
          </div>
          <span class="hh-portal-arrow">→</span>
        </button>

        <button type="button" class="hh-portal-card is-island" data-hh-go="island">
          <span class="hh-portal-ico">🏝️</span>
          <div class="hh-portal-copy">
            <strong>Island &amp; Carnival</strong>
            <small>ตู้ปลา Insaniquarium · ตู้คีบตุ๊กตาฟิสิกส์ · ตกปลา &amp; วงล้อ</small>
          </div>
          <span class="hh-portal-arrow">→</span>
        </button>
      </section>
    `;

    host.querySelectorAll("[data-hh-go]").forEach((btn) =>
      btn.addEventListener("click", () => switchTab(btn.dataset.hhGo))
    );
  }

  document.addEventListener("DOMContentLoaded", () => {
    setTimeout(renderHomeHub, 60);
  });
  document.addEventListener("myhaven:tabchange", (e) => {
    if (e.detail?.tab === "home") renderHomeHub();
  });

  window.MyHavenHomeHub = { render: renderHomeHub };
})();
