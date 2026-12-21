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

        <!-- Cinematic Ensemble Stage: Iron Man + Spider-Man + GOD EMPEROR DOOM (Center) + Thor + Thanos -->
        <div class="hh-ensemble-stage">
          <div class="hh-member is-far-left" title="Spider-Man">
            ${svg("spider-man", 5, true)}
            <small>SPIDER-MAN</small>
          </div>
          <div class="hh-member is-near-left" title="Iron Man">
            ${svg("iron-man", 5, true)}
            <small>IRON MAN</small>
          </div>
          <div class="hh-member is-center-doom" title="God Emperor Doom (APEX)">
            <div class="hh-doom-center-glow"></div>
            ${svg("god-emperor-doom", 2, true)}
            <span class="hh-doom-crown-label">👑 GOD EMPEROR DOOM</span>
          </div>
          <div class="hh-member is-near-right" title="Thor">
            ${svg("thor", 5, true)}
            <small>THOR</small>
          </div>
          <div class="hh-member is-far-right" title="Thanos">
            ${svg("thanos", 5, true)}
            <small>THANOS</small>
          </div>
        </div>

        <div class="hh-doom-headline">
          <h1>AVENGERS: DOOMSDAY</h1>
          <p>ยุคแห่ง God Emperor Doom มาถึงแล้ว — ปลดล็อกร่างเทพสูงสุด แปลงร่างกลางศึก และสะสมการ์ดสัตว์เลี้ยงครบ 192 ใบ!</p>
        </div>

        <div class="hh-stats-row hh-doom-stats">
          <div class="hh-stat-pill"><span>✦</span><strong>${tokens.toLocaleString()}</strong><small>เหรียญสุ่ม</small></div>
          <div class="hh-stat-pill"><span>✧</span><strong>${stardust.toLocaleString()}</strong><small>เศษดาว</small></div>
          <div class="hh-stat-pill"><span>🐾</span><strong>${unlockedPets.length}/44</strong><small>สัตว์เลี้ยง</small></div>
          <div class="hh-stat-pill"><span>🃏</span><strong>${ownedCards}/${allCards.length || 192}</strong><small>การ์ดสะสม</small></div>
          <div class="hh-stat-pill"><span>🗼</span><strong>${bestTower}F</strong><small>หอคอยสูงสุด</small></div>
        </div>
      </section>

      <section class="hh-portals-grid" aria-label="เมนูลัดเข้าเล่น">
        <button type="button" class="hh-portal-card is-pet" data-hh-go="pet-room">
          <span class="hh-portal-ico">👑</span>
          <div class="hh-portal-copy">
            <strong>Pet Room &amp; Battle</strong>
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
            <strong>Pet Snap! &amp; Arcade</strong>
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
