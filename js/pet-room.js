/**
 * MyHaven — Pet & Idol Buddy Room
 * Combines 4 kawaii Chibi Pets (Mochi Cat, Boba Shiba, Star Fox, Cosmic Slime)
 * with Idol Card / Custom Photo Buddy support, Evolution Aura, Care Stats,
 * Treasure Hunt (Idle Stardust & Gacha Token Rewards), and Room Decor Shop.
 */
(function () {
  const { storage, escapeHtml, toast } = window.MyHaven;

  const PET_STATE_KEY = "myhaven_pet_room_state_v1";

  const CHIBI_PETS = [
    {
      id: "mochi-cat",
      name: "Mochi Cat",
      icon: "🐱",
      image: "assets/pets/mochi-cat.jpg",
      unlockCost: 0,
      passive: "โอกาสคาบเหรียญกาชา ✦ เพิ่มขึ้น +20%",
      lines: [
        "เมี๊ยว~ วันนี้สุ่มกาชาขอให้ติด SSR นะ! ✨",
        "ลูบหัวอีกนิดสิ กำลังฟินเลย~ 💖",
        "หิวขนมโมจิแล้วน้า~ 🍡",
        "พักสายตาสักแป๊บแล้วค่อยลุยต่อนะ 🐾"
      ]
    },
    {
      id: "boba-shiba",
      name: "Boba Shiba",
      icon: "🐶",
      image: "assets/pets/boba-shiba.jpg",
      unlockCost: 60,
      passive: "ขุด Stardust ✧ จากหาสมบัติ +25%",
      lines: [
        "โฮ่ง! ชานมไข่มุกหวานน้อยพร้อมลุย! 🧋",
        "ไปเดินหาสมบัติกันเถอะ เดี๋ยวขุดเศษดาวมาให้! ✧",
        "วันนี้ดวงดีแน่ๆ ชิบะรับประกัน! 🌟",
        "ขอกอดหน่อยได้มั้ย~ 💛"
      ]
    },
    {
      id: "star-fox",
      name: "Star Fox",
      icon: "🦊",
      image: "assets/pets/star-fox.jpg",
      unlockCost: 120,
      passive: "โอกาสเจอสมบัติ Critical ×2 สูงถึง 35%",
      lines: [
        "ดวงดาวบอกว่าวันนี้จะมีโชคใหญ่! 🌠",
        "หางฟูๆ นุ่มมากเลยนะ ลองแตะดูสิ~ ✨",
        "ส่งฉันไปหาสมบัติสิ เดี๋ยวจัดแจ็กพอตให้! 🦊",
        "คืนนี้อากาศดีจัง นั่งชิลด้วยกันนะ 🌙"
      ]
    },
    {
      id: "cosmic-slime",
      name: "Cosmic Slime",
      icon: "🫧",
      image: "assets/pets/cosmic-slime.jpg",
      unlockCost: 90,
      passive: "รับ EXP +35% วิวัฒนาการไวสุดๆ",
      lines: [
        "ดึ๋งดั๋ง~ สไลม์อวกาศพร้อมเด้งแล้ว! 🫧",
        "ข้างในตัวฉันมีเศษดาวลอยอยู่เต็มเลย ✧",
        "ให้อาหารเยอะๆ นะ อยากอัปเวลไวๆ! 🚀",
        "บลุ๊บๆ วันนี้สนุกจังเลย~ 💜"
      ]
    }
  ];

  const ACCESSORIES = [
    { id: "none", label: "ไม่ใส่", icon: "✕", cost: 0 },
    { id: "ribbon", label: "โบว์พาสเทล", icon: "🎀", cost: 50 },
    { id: "shades", label: "แว่นเท่", icon: "🕶️", cost: 60 },
    { id: "sakura", label: "ดอกซากุระ", icon: "🌸", cost: 70 },
    { id: "crown", label: "มงกุฎทอง", icon: "👑", cost: 90 },
    { id: "halo", label: "วงแหวนนางฟ้า", icon: "😇", cost: 120 }
  ];

  const ROOM_THEMES = [
    { id: "cozy", label: "🏠 ห้องอุ่น Cozy", cost: 0 },
    { id: "cafe", label: "☕ คาเฟ่ขนม", cost: 80 },
    { id: "starlight", label: "🌌 ห้องดูดาว", cost: 90 },
    { id: "sakura", label: "🌸 สวนซากุระ", cost: 100 },
    { id: "beach", label: "🏖️ ริมทะเลซัมเมอร์", cost: 110 }
  ];

  const HUNT_TIERS = [
    { id: "short", label: "เดินเล่น 5 นาที", durationSec: 300, minDust: 22, maxDust: 36, tokenChance: 0.25 },
    { id: "mid", label: "ผจญภัย 15 นาที", durationSec: 900, minDust: 58, maxDust: 88, tokenChance: 0.65 },
    { id: "long", label: "ล่าขุมทรัพย์ 30 นาที", durationSec: 1800, minDust: 115, maxDust: 165, tokenChance: 1.0 }
  ];

  function createDefaultState() {
    return {
      mode: "pet", // pet | card | custom
      activePetId: "mochi-cat",
      unlockedPets: ["mochi-cat"],
      customName: "",
      buddyCardId: "",
      customPhotoDataUrl: "",
      level: 1,
      exp: 0,
      hunger: 85,
      mood: 90,
      energy: 95,
      lastTickAt: Date.now(),
      lastFreeSnackAt: 0,
      totalPetsCount: 0,
      totalHuntsDone: 0,
      activeAccessory: "none",
      ownedAccessories: ["none"],
      activeRoom: "cozy",
      ownedRooms: ["cozy"],
      hunt: null // { tierId, startedAt, endsAt }
    };
  }

  let state = { ...createDefaultState(), ...(storage.get(PET_STATE_KEY, {}) || {}) };
  let speechText = "แตะตัวน้องเพื่อลูบหัวได้เลย~ 💖";
  let showBuddyPicker = false;
  let buddySearch = "";
  let huntTicker = null;

  function saveState() {
    storage.set(PET_STATE_KEY, state);
  }

  function getDust() {
    return Math.max(0, Math.floor(Number(window.MyHavenGacha?.getStardust?.() ?? 0)));
  }

  function spendDust(amount, reason = "") {
    return Boolean(window.MyHavenGacha?.spendStardust?.(amount, reason, { silent: true }));
  }

  function addDust(amount, reason = "", sfx = false) {
    return Boolean(window.MyHavenGacha?.addStardust?.(amount, reason, { sfx, silent: !reason }));
  }

  function playSfx(type) {
    window.MyHavenCardGames?.playSfx?.(type);
  }

  function getActivePetDef() {
    return CHIBI_PETS.find((p) => p.id === state.activePetId) || CHIBI_PETS[0];
  }

  function getExpNeeded(level) {
    return 60 + (level - 1) * 40;
  }

  function getEvolutionInfo(level) {
    if (level >= 10) return { stage: "royal", label: "👑 ร่างเทพมีออร่า", badge: "EVOLVED MAX" };
    if (level >= 5) return { stage: "star", label: "✨ วัยโตเปล่งประกาย", badge: "STAR STAGE" };
    if (level >= 2) return { stage: "junior", label: "🐣 วัยซนกำลังโต", badge: "JUNIOR" };
    return { stage: "baby", label: "🥚 น้องใหม่แกะกล่อง", badge: "BABY" };
  }

  function applyStatDecay() {
    const now = Date.now();
    const mins = Math.max(0, (now - (state.lastTickAt || now)) / 60000);
    if (mins >= 2) {
      state.hunger = Math.max(10, Math.round(state.hunger - mins * 0.28));
      state.mood = Math.max(15, Math.round(state.mood - mins * 0.22));
      state.energy = Math.min(100, Math.round(state.energy + mins * 0.35));
      state.lastTickAt = now;
      saveState();
    }
  }

  function gainExp(baseExp) {
    const mult = state.activePetId === "cosmic-slime" ? 1.35 : 1.0;
    const gained = Math.max(1, Math.round(baseExp * mult));
    state.exp += gained;
    let leveledUp = false;
    while (state.exp >= getExpNeeded(state.level)) {
      state.exp -= getExpNeeded(state.level);
      state.level += 1;
      leveledUp = true;
    }
    if (leveledUp) {
      const bonusDust = 25 + state.level * 5;
      addDust(bonusDust, `🎉 น้องเลเวลอัป Lv.${state.level}!`, "SSR");
      playSfx("win");
      speechText = `เย้!! เลเวลอัปเป็น Lv.${state.level} แล้ว! รับโบนัส +${bonusDust} ✧ 🎉`;
    }
    saveState();
  }

  function getDisplayIdentity() {
    const petDef = getActivePetDef();
    if (state.mode === "card" && state.buddyCardId) {
      const all = window.MyHavenGacha?.getAllCards?.() || [];
      const card = all.find((c) => c.id === state.buddyCardId);
      if (card) {
        return {
          name: state.customName || card.name.split("—")[0].trim(),
          image: card.image,
          subtitle: `🌟 Idol Buddy · ${card.rarity} (${card.set || "Collection"})`,
          isPortrait: true
        };
      }
    }
    if (state.mode === "custom" && state.customPhotoDataUrl) {
      return {
        name: state.customName || "My Buddy",
        image: state.customPhotoDataUrl,
        subtitle: "📸 Custom Photo Buddy",
        isPortrait: true
      };
    }
    return {
      name: state.customName || petDef.name,
      image: petDef.image,
      subtitle: `${petDef.icon} ${petDef.passive}`,
      isPortrait: false
    };
  }

  function spawnHeartFloat(container) {
    if (!container) return;
    const glyphs = ["💖", "✨", "💛", "🌟", "🐾"];
    const el = document.createElement("span");
    el.className = "pet-float-heart";
    el.textContent = glyphs[Math.floor(Math.random() * glyphs.length)];
    el.style.left = `${35 + Math.random() * 30}%`;
    container.appendChild(el);
    setTimeout(() => el.remove(), 950);
  }

  function handlePetTap() {
    applyStatDecay();
    state.mood = Math.min(100, state.mood + 6);
    state.totalPetsCount += 1;
    const petDef = getActivePetDef();
    speechText = petDef.lines[Math.floor(Math.random() * petDef.lines.length)];
    gainExp(5);
    playSfx("flip");

    const stage = document.getElementById("pet-avatar-stage");
    spawnHeartFloat(stage);
    const avatar = document.getElementById("pet-avatar-btn");
    if (avatar) {
      avatar.classList.remove("is-boing");
      void avatar.offsetWidth;
      avatar.classList.add("is-boing");
    }
    renderPetRoom();
  }

  function feedPet(tier) {
    applyStatDecay();
    const now = Date.now();
    if (tier === "free") {
      const cdLeft = Math.ceil((state.lastFreeSnackAt + 120000 - now) / 1000);
      if (cdLeft > 0) {
        toast(`ขนมฟรีพร้อมในอีก ${cdLeft} วินาที`, "info");
        return;
      }
      state.lastFreeSnackAt = now;
      state.hunger = Math.min(100, state.hunger + 20);
      state.mood = Math.min(100, state.mood + 5);
      speechText = "ง่ำๆ ขนมฟรีอร่อยจังเลย~ 🍪";
      gainExp(10);
      playSfx("flip");
      renderPetRoom();
      return;
    }

    if (tier === "premium") {
      if (!spendDust(15, "อาหารพรีเมียมให้น้อง")) return;
      state.hunger = Math.min(100, state.hunger + 48);
      state.mood = Math.min(100, state.mood + 15);
      speechText = "ว้าว! อาหารพรีเมียมหอมมาก อร่อยสุดๆ! 🍣✨";
      gainExp(30);
      playSfx("streak");
      renderPetRoom();
      return;
    }

    if (tier === "royal") {
      if (!spendDust(40, "Royal Feast ให้น้อง")) return;
      state.hunger = 100;
      state.mood = 100;
      state.energy = Math.min(100, state.energy + 30);
      speechText = "👑 Royal Feast! พลังเต็มเปี่ยมพร้อมลุยแล้ว!! ✨";
      gainExp(80);
      playSfx("win");
      renderPetRoom();
    }
  }

  function playWithPet() {
    applyStatDecay();
    if (state.energy < 12) {
      toast("น้องเหนื่อยแล้ว กด '😴 พักผ่อน' ให้ฟื้นพลังงานก่อนนะ!", "warn");
      return;
    }
    state.energy = Math.max(0, state.energy - 12);
    state.mood = Math.min(100, state.mood + 26);
    state.hunger = Math.max(5, state.hunger - 6);
    speechText = "เย้! เล่นด้วยกันสนุกจังเลย~ 🎾💖";
    gainExp(22);
    playSfx("streak");
    renderPetRoom();
  }

  function restPet() {
    applyStatDecay();
    state.energy = Math.min(100, state.energy + 45);
    state.mood = Math.min(100, state.mood + 8);
    speechText = "คร่อกฟี้... งีบหลับสบายจัง พลังกลับมาเต็มแล้ว! 😴⚡";
    saveState();
    playSfx("guard");
    renderPetRoom();
  }

  function startTreasureHunt(tierId) {
    if (state.hunt) return;
    const tier = HUNT_TIERS.find((t) => t.id === tierId);
    if (!tier) return;
    const now = Date.now();
    state.hunt = {
      tierId: tier.id,
      startedAt: now,
      endsAt: now + tier.durationSec * 1000
    };
    speechText = `🗺️ ออกเดินทาง "${tier.label}" แล้ว! เดี๋ยวคาบสมบัติมาฝากนะ!`;
    saveState();
    playSfx("flip");
    renderPetRoom();
  }

  function speedUpHunt() {
    if (!state.hunt) return;
    if (!spendDust(25, "เร่งเวลาหาสมบัติ")) return;
    state.hunt.endsAt = Date.now();
    saveState();
    claimTreasureHunt();
  }

  function claimTreasureHunt() {
    if (!state.hunt) return;
    const now = Date.now();
    if (now < state.hunt.endsAt) return;
    const tier = HUNT_TIERS.find((t) => t.id === state.hunt.tierId) || HUNT_TIERS[0];

    const baseDust = tier.minDust + Math.floor(Math.random() * (tier.maxDust - tier.minDust + 1));
    const levelMult = 1 + Math.min(0.8, (state.level - 1) * 0.06);
    const moodBonus = state.mood >= 80 ? 1.15 : 1.0;
    const shibaBonus = state.activePetId === "boba-shiba" ? 1.25 : 1.0;
    const critChance = state.activePetId === "star-fox" ? 0.35 : 0.14;
    const isCrit = Math.random() < critChance;

    const finalDust = Math.round(baseDust * levelMult * moodBonus * shibaBonus * (isCrit ? 2 : 1));
    const tokenChance = Math.min(1, tier.tokenChance + (state.activePetId === "mochi-cat" ? 0.2 : 0));
    const tokens = Math.random() < tokenChance ? (isCrit && tier.id === "long" ? 2 : 1) : 0;

    state.hunt = null;
    state.totalHuntsDone += 1;
    speechText = isCrit
      ? `🌟 CRITICAL TREASURE! คาบ +${finalDust} ✧${tokens ? ` และ +${tokens} ✦` : ""} กลับมาฝาก!!`
      : `🎁 กลับมาแล้ว! คาบ +${finalDust} ✧${tokens ? ` และ +${tokens} ✦` : ""} มาฝากด้วยนะ~`;
    gainExp(tier.id === "long" ? 55 : tier.id === "mid" ? 32 : 18);

    if (tokens > 0) {
      window.MyHavenGacha?.earnArcadeReward?.(tokens, finalDust, `Pet Treasure Hunt${isCrit ? " (CRIT ×2!)" : ""}`);
    } else {
      addDust(finalDust, `🐾 น้องคาบสมบัติมาฝาก${isCrit ? " (CRIT ×2!)" : ""}`, isCrit ? "SSR" : "SR");
    }
    playSfx("win");
    renderPetRoom();
  }

  function selectOrUnlockPet(petId) {
    const def = CHIBI_PETS.find((p) => p.id === petId);
    if (!def) return;
    if (!state.unlockedPets.includes(petId)) {
      if (!spendDust(def.unlockCost, `ปลดล็อกน้อง ${def.name}`)) return;
      state.unlockedPets.push(petId);
      toast(`🎉 ปลดล็อก ${def.icon} ${def.name} เข้าห้องแล้ว!`, "success");
      playSfx("win");
    }
    state.mode = "pet";
    state.activePetId = petId;
    speechText = def.lines[0];
    saveState();
    renderPetRoom();
  }

  function selectCardBuddy(cardId) {
    state.mode = "card";
    state.buddyCardId = cardId;
    showBuddyPicker = false;
    speechText = "🌟 เปลี่ยนมาเป็น Idol Buddy ประจำห้องแล้ว! ลูบหัวได้เหมือนเดิมเลยนะ~";
    saveState();
    playSfx("win");
    renderPetRoom();
  }

  function handleCustomPhotoUpload(file) {
    if (!file || !file.type.startsWith("image/")) {
      toast("กรุณาเลือกไฟล์รูปภาพ (.jpg, .png, .webp)", "warn");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 320;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        state.customPhotoDataUrl = canvas.toDataURL("image/jpeg", 0.85);
        state.mode = "custom";
        showBuddyPicker = false;
        speechText = "📸 อัปโหลดรูป Buddy ส่วนตัวเรียบร้อยแล้ว!";
        saveState();
        playSfx("win");
        renderPetRoom();
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  function buyOrEquipAccessory(accId) {
    const acc = ACCESSORIES.find((a) => a.id === accId);
    if (!acc) return;
    if (!state.ownedAccessories.includes(accId)) {
      if (!spendDust(acc.cost, `ซื้อเครื่องประดับ ${acc.label}`)) return;
      state.ownedAccessories.push(accId);
      toast(`✨ ซื้อ ${acc.icon} ${acc.label} ให้น้องแล้ว!`, "success");
      playSfx("win");
    }
    state.activeAccessory = accId;
    saveState();
    renderPetRoom();
  }

  function buyOrEquipRoom(roomId) {
    const rm = ROOM_THEMES.find((r) => r.id === roomId);
    if (!rm) return;
    if (!state.ownedRooms.includes(roomId)) {
      if (!spendDust(rm.cost, `ซื้อธีมห้อง ${rm.label}`)) return;
      state.ownedRooms.push(roomId);
      toast(`🏠 เปลี่ยนธีมห้องเป็น ${rm.label} แล้ว!`, "success");
      playSfx("win");
    }
    state.activeRoom = roomId;
    saveState();
    renderPetRoom();
  }

  function formatCountdown(ms) {
    const s = Math.max(0, Math.ceil(ms / 1000));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
  }

  function renderPetRoom() {
    const host = document.getElementById("pet-room-root");
    if (!host) return;
    applyStatDecay();

    const bal = getDust();
    const idMeta = getDisplayIdentity();
    const evo = getEvolutionInfo(state.level);
    const expNeed = getExpNeeded(state.level);
    const expPct = Math.min(100, Math.round((state.exp / expNeed) * 100));
    const accMeta = ACCESSORIES.find((a) => a.id === state.activeAccessory) || ACCESSORIES[0];
    const now = Date.now();
    const freeCd = Math.max(0, Math.ceil((state.lastFreeSnackAt + 120000 - now) / 1000));

    let huntHtml = "";
    if (state.hunt) {
      const tier = HUNT_TIERS.find((t) => t.id === state.hunt.tierId) || HUNT_TIERS[0];
      const leftMs = state.hunt.endsAt - now;
      const done = leftMs <= 0;
      huntHtml = `
        <div class="pet-hunt-active ${done ? "is-done" : ""}">
          <div>
            <strong>${done ? "🎁 สมบัติพร้อมรับแล้ว!" : `🗺️ กำลังออกเดินทาง: ${tier.label}`}</strong>
            <div class="quiet-meta">${done ? "กดปุ่มรับสมบัติจากน้องได้เลย!" : `เหลือเวลา <strong id="pet-hunt-timer">${formatCountdown(leftMs)}</strong>`}</div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            ${
              done
                ? `<button type="button" class="btn-pill cg-cashout-btn btn-sm" id="pet-hunt-claim-btn">🎁 รับสมบัติเลย!</button>`
                : `<button type="button" class="btn-pill btn-gacha-violet btn-sm" id="pet-hunt-speed-btn" ${bal < 25 ? "disabled" : ""}>⚡ เร่งเสร็จทันที (-25 ✧)</button>`
            }
          </div>
        </div>
      `;
    } else {
      huntHtml = `
        <div class="pet-hunt-grid">
          ${HUNT_TIERS.map(
            (t) => `
              <button type="button" class="pet-hunt-card" data-pet-hunt="${t.id}">
                <strong>🗺️ ${t.label}</strong>
                <small>✧ ${t.minDust}–${t.maxDust} · ✦ ${Math.round(t.tokenChance * 100)}%</small>
              </button>
            `
          ).join("")}
        </div>
      `;
    }

    const ownedCards = (window.MyHavenGacha?.getAllCards?.() || []).filter((c) => (c.ownedCount || 0) > 0);
    const filteredCards = buddySearch.trim()
      ? ownedCards.filter((c) => `${c.name} ${c.subtitle || ""} ${c.set || ""}`.toLowerCase().includes(buddySearch.toLowerCase()))
      : ownedCards;

    host.innerHTML = `
      <div class="view-header">
        <div>
          <h1 class="view-title">🐾 Pet &amp; Idol Buddy Room</h1>
          <p class="view-subtitle">เลี้ยงน้อง Chibi สุดคิวท์ หรือเลือกการ์ดไอดอล/รูปตัวเองมาเป็น Buddy คู่ใจ ลูบหัว ให้อาหาร และส่งเดินหาสมบัติรับ Stardust &amp; เหรียญกาชา!</p>
        </div>
        <div class="cg-top-controls">
          <span class="cg-dust-wallet-pill">✧ ${bal.toLocaleString()}</span>
          <span class="count-pill">Lv.${state.level} · ${evo.label}</span>
        </div>
      </div>

      <div class="pet-layout-grid">
        <!-- Main Interactive Stage -->
        <article class="bento-card pet-stage-card room-theme-${state.activeRoom}">
          <div class="pet-stage-top">
            <div>
              <span class="card-badge badge-violet">${evo.badge}</span>
              <h2 class="pet-name-heading">${escapeHtml(idMeta.name)}</h2>
              <div class="quiet-meta">${escapeHtml(idMeta.subtitle)}</div>
            </div>
            <button type="button" class="pill-chip" id="pet-rename-btn">✏️ ตั้งชื่อ</button>
          </div>

          <div class="pet-speech-bubble">${escapeHtml(speechText)}</div>

          <div class="pet-avatar-stage evo-${evo.stage}" id="pet-avatar-stage">
            <button type="button" class="pet-avatar-btn ${idMeta.isPortrait ? "is-portrait" : ""}" id="pet-avatar-btn" title="แตะเพื่อลูบหัวน้อง!">
              ${accMeta.id !== "none" ? `<span class="pet-acc-badge">${accMeta.icon}</span>` : ""}
              <img src="${escapeHtml(idMeta.image)}" alt="${escapeHtml(idMeta.name)}" />
            </button>
            <div class="pet-tap-hint">แตะตัวน้องเพื่อลูบหัว (+Mood &amp; +EXP)</div>
          </div>

          <!-- Level & EXP Bar -->
          <div class="pet-exp-row">
            <span>Lv.${state.level}</span>
            <div class="pet-bar-track"><div class="pet-bar-fill is-exp" style="width:${expPct}%;"></div></div>
            <span>${state.exp}/${expNeed} EXP</span>
          </div>

          <!-- 3 Care Stats -->
          <div class="pet-stats-grid">
            <div class="pet-stat-item">
              <div class="pet-stat-head"><span>🍖 ความอิ่ม</span><strong>${state.hunger}%</strong></div>
              <div class="pet-bar-track"><div class="pet-bar-fill is-hunger" style="width:${state.hunger}%;"></div></div>
            </div>
            <div class="pet-stat-item">
              <div class="pet-stat-head"><span>💖 ความสุข</span><strong>${state.mood}%</strong></div>
              <div class="pet-bar-track"><div class="pet-bar-fill is-mood" style="width:${state.mood}%;"></div></div>
            </div>
            <div class="pet-stat-item">
              <div class="pet-stat-head"><span>⚡ พลังงาน</span><strong>${state.energy}%</strong></div>
              <div class="pet-bar-track"><div class="pet-bar-fill is-energy" style="width:${state.energy}%;"></div></div>
            </div>
          </div>

          <!-- Care Action Buttons -->
          <div class="pet-care-actions">
            <button type="button" class="btn-pill btn-lime btn-sm" id="pet-feed-free" ${freeCd > 0 ? "disabled" : ""}>
              🍪 ขนมฟรี ${freeCd > 0 ? `(${freeCd}s)` : ""}
            </button>
            <button type="button" class="btn-pill btn-gacha-violet btn-sm" id="pet-feed-prem" ${bal < 15 ? "disabled" : ""}>
              🍣 พรีเมียม (-15 ✧)
            </button>
            <button type="button" class="btn-pill btn-gacha-gold btn-sm" id="pet-feed-royal" ${bal < 40 ? "disabled" : ""}>
              👑 Royal Feast (-40 ✧)
            </button>
            <button type="button" class="btn-pill btn-outline btn-sm" id="pet-play-btn">🎾 เล่นด้วยกัน</button>
            <button type="button" class="btn-pill btn-ghost btn-sm" id="pet-rest-btn">😴 พักผ่อน</button>
          </div>
        </article>

        <!-- Right Column: Treasure Hunt, Pets/Buddy Switcher, Decor Shop -->
        <div class="pet-side-col">
          <!-- Treasure Hunt -->
          <article class="bento-card">
            <div class="rm-panel-head">
              <strong>🗺️ ส่งน้องเดินหาสมบัติ (Idle Rewards)</strong>
              <span class="quiet-meta">ทำสำเร็จแล้ว ${state.totalHuntsDone} ครั้ง</span>
            </div>
            ${huntHtml}
          </article>

          <!-- Choose Chibi Pet OR Idol Card / Custom Photo Buddy -->
          <article class="bento-card">
            <div class="rm-panel-head">
              <strong>🐾 เลือกสัตว์เลี้ยง Chibi หรือ Idol Buddy</strong>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                <button type="button" class="pill-chip ${showBuddyPicker ? "is-active" : ""}" id="pet-toggle-buddy-btn">🌟 ใช้การ์ดไอดอล</button>
                <label class="pill-chip" style="cursor:pointer;">
                  📸 อัปโหลดรูปเอง
                  <input type="file" id="pet-upload-photo" accept="image/*" hidden />
                </label>
              </div>
            </div>

            <div class="pet-roster-grid">
              ${CHIBI_PETS.map((p) => {
                const unlocked = state.unlockedPets.includes(p.id);
                const active = state.mode === "pet" && state.activePetId === p.id;
                return `
                  <button type="button" class="pet-roster-card ${active ? "is-active" : ""} ${!unlocked ? "is-locked" : ""}" data-pet-pick="${p.id}">
                    <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" />
                    <strong>${p.icon} ${escapeHtml(p.name)}</strong>
                    <small>${active ? "กำลังเลี้ยง" : unlocked ? "เลือกตัวนี้" : `ปลดล็อก ${p.unlockCost} ✧`}</small>
                  </button>
                `;
              }).join("")}
            </div>

            ${
              showBuddyPicker
                ? `<div class="pet-buddy-picker">
                    <input type="text" id="pet-buddy-search" class="field-input" placeholder="ค้นหาการ์ดไอดอลในคลังของคุณ..." value="${escapeHtml(buddySearch)}" />
                    <div class="pet-buddy-grid">
                      ${
                        filteredCards.length
                          ? filteredCards
                              .slice(0, 24)
                              .map(
                                (c) => `
                                  <button type="button" class="pet-buddy-card ${state.mode === "card" && state.buddyCardId === c.id ? "is-active" : ""}" data-buddy-card="${escapeHtml(c.id)}">
                                    <img src="${escapeHtml(c.image)}" alt="${escapeHtml(c.name)}" loading="lazy" />
                                    <span>${escapeHtml(c.name.split("—")[0].trim())}</span>
                                  </button>
                                `
                              )
                              .join("")
                          : `<div class="quiet-meta" style="grid-column:1/-1;">ยังไม่มีการ์ดในคลัง — ไปสุ่มที่แท็บ Gacha ก่อนนะ!</div>`
                      }
                    </div>
                  </div>`
                : ""
            }
          </article>

          <!-- Accessories & Room Themes Shop -->
          <article class="bento-card">
            <div class="rm-panel-head">
              <strong>🎀 เครื่องประดับ &amp; แต่งห้อง</strong>
            </div>
            <div class="cg-chip-group" style="margin-bottom:10px;">
              ${ACCESSORIES.map((a) => {
                const owned = state.ownedAccessories.includes(a.id);
                const active = state.activeAccessory === a.id;
                return `
                  <button type="button" class="pill-chip ${active ? "is-active" : ""}" data-pet-acc="${a.id}">
                    ${a.icon} ${a.label}${owned ? "" : ` (${a.cost} ✧)`}
                  </button>
                `;
              }).join("")}
            </div>
            <div class="cg-chip-group">
              ${ROOM_THEMES.map((r) => {
                const owned = state.ownedRooms.includes(r.id);
                const active = state.activeRoom === r.id;
                return `
                  <button type="button" class="pill-chip ${active ? "is-active" : ""}" data-pet-room="${r.id}">
                    ${r.label}${owned ? "" : ` (${r.cost} ✧)`}
                  </button>
                `;
              }).join("")}
            </div>
          </article>
        </div>
      </div>
    `;

    host.querySelector("#pet-avatar-btn")?.addEventListener("click", handlePetTap);
    host.querySelector("#pet-rename-btn")?.addEventListener("click", () => {
      const next = window.prompt("ตั้งชื่อเล่นให้น้อง / Buddy ของคุณ:", state.customName || idMeta.name);
      if (next !== null) {
        state.customName = next.trim().slice(0, 24);
        saveState();
        renderPetRoom();
      }
    });
    host.querySelector("#pet-feed-free")?.addEventListener("click", () => feedPet("free"));
    host.querySelector("#pet-feed-prem")?.addEventListener("click", () => feedPet("premium"));
    host.querySelector("#pet-feed-royal")?.addEventListener("click", () => feedPet("royal"));
    host.querySelector("#pet-play-btn")?.addEventListener("click", playWithPet);
    host.querySelector("#pet-rest-btn")?.addEventListener("click", restPet);

    host.querySelectorAll("[data-pet-hunt]").forEach((b) =>
      b.addEventListener("click", () => startTreasureHunt(b.dataset.petHunt))
    );
    host.querySelector("#pet-hunt-claim-btn")?.addEventListener("click", claimTreasureHunt);
    host.querySelector("#pet-hunt-speed-btn")?.addEventListener("click", speedUpHunt);

    host.querySelectorAll("[data-pet-pick]").forEach((b) =>
      b.addEventListener("click", () => selectOrUnlockPet(b.dataset.petPick))
    );
    host.querySelector("#pet-toggle-buddy-btn")?.addEventListener("click", () => {
      showBuddyPicker = !showBuddyPicker;
      renderPetRoom();
    });
    host.querySelector("#pet-buddy-search")?.addEventListener("input", (e) => {
      buddySearch = e.target.value;
      renderPetRoom();
      const inp = document.getElementById("pet-buddy-search");
      if (inp) {
        inp.focus();
        inp.setSelectionRange(inp.value.length, inp.value.length);
      }
    });
    host.querySelectorAll("[data-buddy-card]").forEach((b) =>
      b.addEventListener("click", () => selectCardBuddy(b.dataset.buddyCard))
    );
    host.querySelector("#pet-upload-photo")?.addEventListener("change", (e) => {
      const f = e.target.files?.[0];
      if (f) handleCustomPhotoUpload(f);
    });

    host.querySelectorAll("[data-pet-acc]").forEach((b) =>
      b.addEventListener("click", () => buyOrEquipAccessory(b.dataset.petAcc))
    );
    host.querySelectorAll("[data-pet-room]").forEach((b) =>
      b.addEventListener("click", () => buyOrEquipRoom(b.dataset.petRoom))
    );
  }

  function startTicker() {
    if (huntTicker) return;
    huntTicker = setInterval(() => {
      if (!document.getElementById("view-pet-room")?.classList.contains("is-active")) return;
      if (state.hunt) {
        const left = state.hunt.endsAt - Date.now();
        const timerEl = document.getElementById("pet-hunt-timer");
        if (left <= 0) {
          renderPetRoom();
        } else if (timerEl) {
          timerEl.textContent = formatCountdown(left);
        }
      }
    }, 1000);
  }

  window.addEventListener("myhaven:walletchange", () => {
    if (document.getElementById("view-pet-room")?.classList.contains("is-active")) {
      renderPetRoom();
    }
  });

  window.MyHavenPetRoom = {
    render: renderPetRoom
  };

  document.addEventListener("DOMContentLoaded", () => {
    renderPetRoom();
    startTicker();
  });
})();
