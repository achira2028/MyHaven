/**
 * MyHaven — Avengers: Doomsday Cinematic Game Hub Home Dashboard
 * Features God Emperor Doom centerpiece + flanking Avengers roster (Iron Man, Spider-Man, Thor, Thanos),
 * Live Wallet & Collection Stats, and 1-Click Game Portals.
 */
(function () {
  const { storage, escapeHtml, switchTab } = window.MyHaven;

  function renderHomeHub() {
    const host = document.getElementById("home-hub-root");
    if (!host) return;

    const petRaw = storage.get("myhaven_pet_room_state_v1", {}) || {};
    const unlockedPets = Array.isArray(petRaw.unlockedPets) ? petRaw.unlockedPets : ["mochi-cat"];
    const tokens = window.MyHavenGacha?.getTokens?.() ?? 0;
    const stardust = window.MyHavenGacha?.getStardust?.() ?? 0;
    const allCards = window.MyHavenGacha?.getAllCards?.() || [];
    const ownedCards = allCards.filter((c) => (c.ownedCount || 0) > 0).length;
    const battleStats = storage.get("myhaven_pet_battle_stats_v2", {}) || {};
    const bestTower = Number(battleStats.bestTowerFloor) || 0;

    const svg = (id, stage, shiny = false) =>
      window.MyHavenPetSvg?.renderPetSvg(id, "none", stage, shiny) || "";

    host.innerHTML = `
      <section class="hh-doomsday-hero">
        <div class="hh-doom-bg-rays" aria-hidden="true"></div>
        <div class="hh-doom-mandala" aria-hidden="true">
          <svg viewBox="0 0 200 200">
            <circle cx="100" cy="100" r="90" fill="none" stroke="#22c55e" stroke-width="2.5" stroke-dasharray="12 6" />
            <circle cx="100" cy="100" r="72" fill="none" stroke="#fde047" stroke-width="2" />
            <polygon points="100,12 176,144 24,144" fill="none" stroke="#4ade80" stroke-width="2" />
            <polygon points="100,188 24,56 176,56" fill="none" stroke="#fde047" stroke-width="2" />
          </svg>
        </div>

        <div class="hh-doom-badge-row">
          <span class="hh-doom-kicker">👑💚 AVENGERS: DOOMSDAY · SPECIAL EDITION</span>
        </div>

        <!-- Cinematic 5-APEX Ensemble Stage: Worthy Cap · Cosmic Spider-Man · GOD EMPEROR DOOM · Scarlet Witch · Rune King Thor -->
        <div class="hh-ensemble-stage is-apex-5">
          <div class="hh-member is-far-left is-aura-blue" title="Worthy Captain America (APEX)">
            ${svg("apex-cap", 2, true)}
            <small>WORTHY CAP</small>
          </div>
          <div class="hh-member is-near-left is-aura-cyan" title="Cosmic Spider-Man (APEX)">
            ${svg("cosmic-spider-man", 2, true)}
            <small>COSMIC SPIDER-MAN</small>
          </div>
          <div class="hh-member is-center-doom" title="God Emperor Doom (APEX)">
            <div class="hh-doom-center-glow"></div>
            ${svg("god-emperor-doom", 2, true)}
            <span class="hh-doom-crown-label">👑 GOD EMPEROR DOOM</span>
          </div>
          <div class="hh-member is-near-right is-aura-crimson" title="Chaos Nexus Scarlet Witch (APEX)">
            ${svg("apex-wanda", 2, true)}
            <small>SCARLET WITCH</small>
          </div>
          <div class="hh-member is-far-right is-aura-gold" title="Rune King Thor (APEX)">
            ${svg("apex-thor", 2, true)}
            <small>RUNE KING THOR</small>
          </div>
        </div>

        <div class="hh-doom-headline">
          <h1>AVENGERS: DOOMSDAY</h1>
          <p>ยุคแห่ง God Emperor Doom มาถึงแล้ว — ปลดล็อกร่างเทพสูงสุด แปลงร่างกลางศึก และสะสมการ์ดฮีโร่ครบ 192 ใบ!</p>
        </div>

        <div class="hh-stats-row hh-doom-stats">
          <div class="hh-stat-pill"><span>✦</span><strong>${tokens.toLocaleString()}</strong><small>เหรียญสุ่ม</small></div>
          <div class="hh-stat-pill"><span>✧</span><strong>${stardust.toLocaleString()}</strong><small>เศษดาว</small></div>
          <div class="hh-stat-pill"><span>🐾</span><strong>${unlockedPets.length}/44</strong><small>ฮีโร่</small></div>
          <div class="hh-stat-pill"><span>🃏</span><strong>${ownedCards}/${allCards.length || 192}</strong><small>การ์ดสะสม</small></div>
          <div class="hh-stat-pill"><span>🗼</span><strong>${bestTower}F</strong><small>หอคอยสูงสุด</small></div>
        </div>
      </section>

      <section class="hh-portals-grid" aria-label="เมนูลัดเข้าเล่น">
        <button type="button" class="hh-portal-card is-pet" data-hh-go="pet-room">
          <span class="hh-portal-ico">👑</span>
          <div class="hh-portal-copy">
            <strong>Hero Base &amp; Battle</strong>
            <small>สุ่ม God Emperor Doom · จัดทีม 3 ตัว · ไต่หอคอย &amp; ตี 8 บอส</small>
          </div>
          <span class="hh-portal-arrow">→</span>
        </button>

        <button type="button" class="hh-portal-card is-gacha" data-hh-go="gacha">
          <span class="hh-portal-ico">🃏</span>
          <div class="hh-portal-copy">
            <strong>Gacha Studio (192 ใบ)</strong>
            <small>สุ่มการ์ด Avengers: Doomsday / Endgame &amp; 16 คอลเลกชัน</small>
          </div>
          <span class="hh-portal-arrow">→</span>
        </button>

        <button type="button" class="hh-portal-card is-arcade" data-hh-go="arcade">
          <span class="hh-portal-ico">⚡</span>
          <div class="hh-portal-copy">
            <strong>Hero Snap! &amp; Arcade</strong>
            <small>การ์ดเกม 3 เลนสไตล์ Marvel Snap · จัดเด็ค 12 ใบเอง!</small>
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
