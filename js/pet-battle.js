/**
 * MyHaven — Ultimate Pokémon-Style Hero Battle Arena
 * Features:
 *   1. Elemental Type Chart (SUPER EFFECTIVE ×1.5 / RESIST ×0.75) + Status Effects (Burn, Stun, Freeze)
 *   2. Endless Battle Tower (Persistent HP across floors, Boss every 5F, Best Floor record)
 *   3. Supports all 6 Pets (Mochi Cat, Boba Shiba, Star Fox, Cosmic Slime, Sky Dragon, Frost Penguin) + Shiny FX
 *   4. Battle Items Bag (Potion, SP Elixir, Crit Candy) bought & used mid-battle with Stardust
 *   5. 8-bit Chiptune Battle BGM (Web Audio API toggleable synth soundtrack)
 *   6. 3v3 Team Battle with Mid-Battle Pet Switching (🔄 สลับตัว)
 *   8. 8 Gym Leaders & Collectible Pokémon Badge Case!
 */
(function () {
  const { storage, escapeHtml, toast } = window.MyHaven;

  const BATTLE_STATS_KEY = "myhaven_pet_battle_stats_v2";
  const BATTLE_SQUAD_KEY = "myhaven_pet_battle_squad_v1";

  let savedSquadIds = storage.get(BATTLE_SQUAD_KEY, []);
  if (!Array.isArray(savedSquadIds)) savedSquadIds = [];
  let showSquadPicker = true;

  const ARENAS = [
    { id: "sakura", name: "🌸 ศาลเจ้าซากุระ", badge: "SAKURA SHRINE" },
    { id: "cyber", name: "🌆 สนามไซเบอร์นีออน", badge: "CYBER STADIUM" },
    { id: "starlight", name: "🌌 ลานดูดาวคริสตัล", badge: "STARLIGHT ARENA" },
    { id: "sunset", name: "🏖️ โคลอสเซียมริมทะเล", badge: "SUNSET BEACH" }
  ];

  // Elemental Type Effectiveness Matrix
  const TYPE_BEATS = {
    fairy: ["void", "dragon"],
    shogun: ["frost", "fairy"],
    cyber: ["shogun", "frost"],
    void: ["cyber", "fairy"],
    dragon: ["shogun", "cyber"],
    frost: ["dragon", "void"]
  };

  function getTypeMultiplier(atkType, defType) {
    if (TYPE_BEATS[atkType]?.includes(defType)) return 1.5;
    if (TYPE_BEATS[defType]?.includes(atkType)) return 0.75;
    return 1.0;
  }

  const PET_SKILLS = {
    "mochi-cat": {
      typeKey: "fairy",
      type: "✨ Fairy",
      moves: [
        { id: "slap", name: "Mochi Slap", icon: "🐾", power: 1.0, spGain: 30, vfx: "slash", desc: "ตบอุ้งเท้ารัวๆ (+30 SP)" },
        { id: "moonbeam", name: "Moonbeam Ray", icon: "🌙", power: 1.35, critBonus: 0.25, spGain: 25, vfx: "beam", desc: "ลำแสงจันทรา CRIT สูง!" },
        { id: "heal", name: "Purr Blessing", icon: "💖", healPct: 0.35, buffDef: true, spGain: 20, vfx: "heal", desc: "ฮีล 35% + ตั้งเกราะ" },
        { id: "ult", name: "Celestial Starfall", icon: "🌟", power: 2.25, spCost: 100, vfx: "meteor", isUlt: true, desc: "ท่าไม้ตาย: ฝนดาวตกศักดิ์สิทธิ์!" }
      ]
    },
    "boba-shiba": {
      typeKey: "shogun",
      type: "🔥 Shogun",
      moves: [
        { id: "boba", name: "Boba Splash", icon: "🧋", power: 1.05, spGain: 30, vfx: "meteor", desc: "ปาไข่มุกระเบิด (+30 SP)" },
        { id: "slash", name: "Flame Katana", icon: "⚔️", power: 1.4, status: "burn", statusChance: 0.4, spGain: 25, vfx: "slash", desc: "ฟันดาบเพลิง (40% ติด 🔥Burn)" },
        { id: "guard", name: "Samurai Spirit", icon: "🛡️", healPct: 0.24, buffAtk: true, spGain: 25, vfx: "heal", desc: "ฮีล 24% + เพิ่ม ATK +30%" },
        { id: "ult", name: "Crimson Katana Storm", icon: "🔥", power: 2.38, status: "burn", statusChance: 0.85, spCost: 100, vfx: "slash", isUlt: true, desc: "ท่าไม้ตาย: พายุดาบเพลิง + Burn!" }
      ]
    },
    "star-fox": {
      typeKey: "cyber",
      type: "⚡ Cyber",
      moves: [
        { id: "dash", name: "Star Dash", icon: "✨", power: 1.05, spGain: 35, vfx: "slash", desc: "พุ่งชนความเร็วแสง (+35 SP)" },
        { id: "bolt", name: "Neon Plasma", icon: "⚡", power: 1.32, status: "stun", statusChance: 0.32, spGain: 25, vfx: "beam", desc: "สายฟ้าพลาสมา (32% ⚡Stun)" },
        { id: "mirage", name: "Astral Mirage", icon: "🌌", healPct: 0.26, buffDef: true, buffAtk: true, spGain: 20, vfx: "heal", desc: "ฮีล 26% + บัฟ ATK & DEF!" },
        { id: "ult", name: "Cyber Nova Beam", icon: "☄️", power: 2.32, status: "stun", statusChance: 0.55, spCost: 100, vfx: "beam", isUlt: true, desc: "ท่าไม้ตาย: เลเซอร์โนวาไซเบอร์!" }
      ]
    },
    "cosmic-slime": {
      typeKey: "void",
      type: "🌑 Void",
      moves: [
        { id: "bounce", name: "Jelly Drain", icon: "🫧", power: 1.0, lifesteal: 0.32, spGain: 30, vfx: "void", desc: "กระโดดดูดเลือด 32% (+30 SP)" },
        { id: "crush", name: "Gravity Crush", icon: "🌑", power: 1.42, spGain: 25, vfx: "void", desc: "แรงโน้มถ่วงบดขยี้ แรงจัด!" },
        { id: "barrier", name: "Nebula Barrier", icon: "🔮", healPct: 0.36, buffDef: true, spGain: 20, vfx: "heal", desc: "ฮีล 36% + โล่เนบิวลา" },
        { id: "ult", name: "Void Supernova", icon: "🕳️", power: 2.35, lifesteal: 0.28, spCost: 100, vfx: "void", isUlt: true, desc: "ท่าไม้ตาย: ระเบิดหลุมดำดูดเลือด!" }
      ]
    },
    "sky-dragon": {
      typeKey: "dragon",
      type: "🐉 Dragon",
      moves: [
        { id: "claw", name: "Sky Claw", icon: "🐉", power: 1.1, spGain: 30, vfx: "slash", desc: "กรงเล็บมังกร (+30 SP)" },
        { id: "breath", name: "Solar Breath", icon: "🔥", power: 1.42, status: "burn", statusChance: 0.38, spGain: 25, vfx: "beam", desc: "ลมหายใจสุริยัน (38% 🔥Burn)" },
        { id: "roar", name: "Dragon Roar", icon: "👑", healPct: 0.22, buffAtk: true, spGain: 28, vfx: "heal", desc: "คำรามฮีล 22% + ATK +30%" },
        { id: "ult", name: "Draco Meteor", icon: "☄️", power: 2.45, spCost: 100, vfx: "meteor", isUlt: true, desc: "ท่าไม้ตาย: อุกกาบาตมังกร!" }
      ]
    },
    "frost-penguin": {
      typeKey: "frost",
      type: "❄️ Frost",
      moves: [
        { id: "slide", name: "Ice Slide", icon: "🐧", power: 1.02, spGain: 30, vfx: "slash", desc: "สไลด์น้ำแข็ง (+30 SP)" },
        { id: "blizzard", name: "Blizzard Beam", icon: "❄️", power: 1.32, status: "freeze", statusChance: 0.34, spGain: 25, vfx: "beam", desc: "พายุหิมะ (34% ❄️Freeze)" },
        { id: "igloo", name: "Glacier Guard", icon: "🧊", healPct: 0.34, buffDef: true, spGain: 22, vfx: "heal", desc: "ฮีล 34% + เกราะน้ำแข็ง" },
        { id: "ult", name: "Absolute Zero", icon: "💎", power: 2.3, status: "freeze", statusChance: 0.65, spCost: 100, vfx: "void", isUlt: true, desc: "ท่าไม้ตาย: เยือกแข็งศูนย์องศา!" }
      ]
    },
    "moon-bunny": {
      typeKey: "fairy",
      type: "✨ Fairy",
      moves: [
        { id: "hop", name: "Lunar Kick", icon: "🐰", power: 1.04, spGain: 32, vfx: "slash", desc: "ลูกเตะแสงจันทร์ (+32 SP)" },
        { id: "crescent", name: "Crescent Lance", icon: "🌙", power: 1.38, critBonus: 0.24, spGain: 25, vfx: "slash", desc: "หอกพระจันทร์เสี้ยว CRIT สูง!" },
        { id: "moonlight", name: "Moonlight Wish", icon: "💖", healPct: 0.4, buffDef: true, spGain: 20, vfx: "heal", desc: "ฮีลแรง 40% + ตั้งเกราะ" },
        { id: "ult", name: "Eclipse Valkyrie", icon: "🌌", power: 2.34, spCost: 100, vfx: "meteor", isUlt: true, desc: "ท่าไม้ตาย: พิพากษาจันทรคราส!" }
      ]
    },
    "zen-panda": {
      typeKey: "shogun",
      type: "🔥 Shogun",
      moves: [
        { id: "palm", name: "Bamboo Palm", icon: "🐼", power: 1.08, spGain: 30, vfx: "slash", desc: "ฝ่ามือไผ่หยก (+30 SP)" },
        { id: "jade", name: "Jade Impact", icon: "💚", power: 1.4, status: "stun", statusChance: 0.3, spGain: 25, vfx: "void", desc: "คลื่นพลังหยก (30% ⚡Stun)" },
        { id: "meditate", name: "Zen Focus", icon: "🧘", healPct: 0.3, buffAtk: true, spGain: 25, vfx: "heal", desc: "ทำสมาธิฮีล 30% + ATK+30%" },
        { id: "ult", name: "Dragon Jade Fist", icon: "🔥", power: 2.4, spCost: 100, vfx: "meteor", isUlt: true, desc: "ท่าไม้ตาย: หมัดมังกรหยก!" }
      ]
    },
    "arcane-owl": {
      typeKey: "cyber",
      type: "⚡ Cyber",
      moves: [
        { id: "rune", name: "Rune Spark", icon: "🦉", power: 1.02, spGain: 38, vfx: "beam", desc: "ประกายรูน (+38 SP ไวมาก!)" },
        { id: "thunder", name: "Arcane Storm", icon: "⚡", power: 1.35, status: "stun", statusChance: 0.36, spGain: 25, vfx: "beam", desc: "พายุเวทสายฟ้า (36% ⚡Stun)" },
        { id: "ward", name: "Astral Ward", icon: "🔮", healPct: 0.28, buffDef: true, spGain: 25, vfx: "heal", desc: "เกราะเวทมนตร์ ฮีล 28%" },
        { id: "ult", name: "Grand Starfall", icon: "☄️", power: 2.38, status: "stun", statusChance: 0.5, spCost: 100, vfx: "meteor", isUlt: true, desc: "ท่าไม้ตาย: มหาเวทดาราถล่ม!" }
      ]
    },
    "star-unicorn": {
      typeKey: "dragon",
      type: "🐉 Dragon",
      moves: [
        { id: "horn", name: "Golden Horn", icon: "🦄", power: 1.08, critBonus: 0.18, spGain: 30, vfx: "slash", desc: "พุ่งแทงเขาทอง (+30 SP)" },
        { id: "prism", name: "Rainbow Beam", icon: "🌈", power: 1.4, critBonus: 0.25, spGain: 25, vfx: "beam", desc: "ลำแสงสายรุ้ง CRIT สูง!" },
        { id: "blessing", name: "Star Blessing", icon: "✨", healPct: 0.32, buffAtk: true, spGain: 22, vfx: "heal", desc: "พรแห่งดาว ฮีล 32% + ATK+" },
        { id: "ult", name: "Pegasus Supernova", icon: "🌟", power: 2.45, spCost: 100, vfx: "beam", isUlt: true, desc: "ท่าไม้ตาย: พุ่งชนเพกาซัสสายรุ้ง!" }
      ]
    },
    "coral-turtle": {
      typeKey: "frost",
      type: "❄️ Frost",
      moves: [
        { id: "wave", name: "Coral Wave", icon: "🐢", power: 1.02, spGain: 30, vfx: "void", desc: "คลื่นปะการัง (+30 SP)" },
        { id: "hydro", name: "Frost Tsunami", icon: "🌊", power: 1.34, status: "freeze", statusChance: 0.34, spGain: 25, vfx: "beam", desc: "สึนามิน้ำแข็ง (34% ❄️Freeze)" },
        { id: "fortress", name: "Atlantis Shell", icon: "🛡️", healPct: 0.42, buffDef: true, spGain: 20, vfx: "heal", desc: "กระดองแอตแลนติส ฮีล 42%!" },
        { id: "ult", name: "Tidal Titan", icon: "💎", power: 2.32, lifesteal: 0.25, spCost: 100, vfx: "void", isUlt: true, desc: "ท่าไม้ตาย: มหาสมุทรไททัน!" }
      ]
    },
    "sun-lion": {
      typeKey: "shogun",
      type: "🔥 Shogun",
      moves: [
        { id: "fang", name: "Solar Fang", icon: "🦁", power: 1.12, spGain: 30, vfx: "slash", desc: "เขี้ยวสุริยะ แรงจัด! (+30 SP)" },
        { id: "flare", name: "Blaze Roar", icon: "🔥", power: 1.44, status: "burn", statusChance: 0.45, spGain: 25, vfx: "meteor", desc: "คำรามเพลิง (45% 🔥Burn)" },
        { id: "sun", name: "Helios Pride", icon: "☀️", healPct: 0.24, buffAtk: true, spGain: 26, vfx: "heal", desc: "ฮีล 24% + เพิ่ม ATK+30%" },
        { id: "ult", name: "Supernova Corona", icon: "☀️", power: 2.5, status: "burn", statusChance: 0.9, spCost: 100, vfx: "meteor", isUlt: true, desc: "ท่าไม้ตาย: ระเบิดสุริยันโคโรนา!" }
      ]
    },
    "solar-phoenix": {
      typeKey: "shogun",
      type: "👑🔥 Deity Flame",
      moves: [
        { id: "wing", name: "Solar Wing", icon: "🐦‍🔥", power: 1.15, spGain: 32, vfx: "slash", desc: "ปีกเพลิงเทพ (+32 SP)" },
        { id: "flare", name: "Phoenix Flare", icon: "🔥", power: 1.48, status: "burn", statusChance: 0.5, spGain: 25, vfx: "beam", desc: "เปลวสุริยัน (50% 🔥Burn)" },
        { id: "rebirth", name: "Immortal Rebirth", icon: "✨", healPct: 0.48, buffAtk: true, spGain: 20, vfx: "heal", desc: "คืนชีพอมตะ ฮีล 48% + ATK+!" },
        { id: "ult", name: "Sunburst Ascension", icon: "☀️", power: 2.6, status: "burn", statusChance: 0.95, spCost: 100, vfx: "meteor", isUlt: true, desc: "ท่าไม้ตายเทพ: สุริยันอมตะ!" }
      ]
    },
    "celestial-qilin": {
      typeKey: "fairy",
      type: "👑✨ Deity Light",
      moves: [
        { id: "jade", name: "Jade Antler", icon: "🦌", power: 1.12, spGain: 34, vfx: "slash", desc: "เขาหยกสวรรค์ (+34 SP)" },
        { id: "ray", name: "Heavenly Ray", icon: "🌟", power: 1.46, critBonus: 0.28, spGain: 25, vfx: "beam", desc: "ลำแสงสวรรค์ CRIT สูง!" },
        { id: "bless", name: "Divine Blessing", icon: "💚", healPct: 0.46, buffDef: true, buffAtk: true, spGain: 22, vfx: "heal", desc: "พรสวรรค์ ฮีล 46% + บัฟคู่!" },
        { id: "ult", name: "Sovereign Judgement", icon: "👑", power: 2.55, spCost: 100, vfx: "meteor", isUlt: true, desc: "ท่าไม้ตายเทพ: พิพากษาสวรรค์!" }
      ]
    },
    "abyssal-fenrir": {
      typeKey: "void",
      type: "👑🌑 Deity Void",
      moves: [
        { id: "bite", name: "Abyssal Fang", icon: "🐺", power: 1.15, lifesteal: 0.28, spGain: 30, vfx: "slash", desc: "เขี้ยวทมิฬดูดเลือด 28%" },
        { id: "howl", name: "Ragnarok Frost", icon: "❄️", power: 1.46, status: "freeze", statusChance: 0.42, spGain: 25, vfx: "void", desc: "เหมันต์ทมิฬ (42% ❄️Freeze)" },
        { id: "chain", name: "Void Roar", icon: "⛓️", healPct: 0.3, buffAtk: true, spGain: 28, vfx: "heal", desc: "คำรามห้วงมิติ ฮีล 30% + ATK+" },
        { id: "ult", name: "Eclipse Ragnarok", icon: "🌑", power: 2.6, lifesteal: 0.3, spCost: 100, vfx: "void", isUlt: true, desc: "ท่าไม้ตายเทพ: วันสิ้นโลกแร็กนาร็อก!" }
      ]
    },
    "astral-leviathan": {
      typeKey: "frost",
      type: "👑❄️ Deity Frost",
      moves: [
        { id: "fin", name: "Starlight Surge", icon: "🐋", power: 1.12, spGain: 32, vfx: "void", desc: "คลื่นดารา (+32 SP)" },
        { id: "abyss", name: "Cosmic Deluge", icon: "🌊", power: 1.45, status: "freeze", statusChance: 0.44, spGain: 25, vfx: "beam", desc: "มหาสมุทรดารา (44% ❄️Freeze)" },
        { id: "tide", name: "Nebula Tide", icon: "💎", healPct: 0.44, buffDef: true, spGain: 22, vfx: "heal", desc: "คลื่นเนบิวลา ฮีล 44% + เกราะ" },
        { id: "ult", name: "Galactic Maelstrom", icon: "🌌", power: 2.58, status: "freeze", statusChance: 0.7, spCost: 100, vfx: "void", isUlt: true, desc: "ท่าไม้ตายเทพ: วังวนกาแล็กซี!" }
      ]
    },
    "pikachu": {
      typeKey: "cyber",
      type: "⚡ Admin Electric",
      moves: [
        { id: "quick", name: "Quick Attack", icon: "⚡", power: 1.16, spGain: 36, vfx: "slash", desc: "พุ่งสายฟ้าไว (+36 SP)" },
        { id: "bolt", name: "Thunderbolt", icon: "🌩️", power: 1.5, status: "stun", statusChance: 0.48, spGain: 26, vfx: "beam", desc: "แสนโวลต์! (48% ⚡Stun)" },
        { id: "charge", name: "Volt Charge", icon: "💛", healPct: 0.4, buffAtk: true, spGain: 25, vfx: "heal", desc: "ชาร์จไฟฟ้า ฮีล 40% + ATK+30%" },
        { id: "ult", name: "10,000,000 Volt Thunderbolt", icon: "⚡", power: 2.75, status: "stun", statusChance: 0.85, spCost: 100, vfx: "beam", isUlt: true, desc: "ท่าไม้ตาย: สายฟ้าสิบล้านโวลต์!!" }
      ]
    },
    "goku": {
      typeKey: "shogun",
      type: "🥋 Saiyan Ki",
      moves: [
        { id: "kaio", name: "Kaioken Rush", icon: "🥊", power: 1.18, spGain: 36, vfx: "slash", desc: "หมัดไคโอเคนรัว (+36 SP)" },
        { id: "kame", name: "Kamehameha!", icon: "💙", power: 1.54, status: "burn", statusChance: 0.45, spGain: 26, vfx: "beam", desc: "พลังคลื่นเต่า! (45% 🔥Burn)" },
        { id: "sen", name: "Senzu Focus", icon: "🫘", healPct: 0.42, buffAtk: true, spGain: 25, vfx: "heal", desc: "กินถั่วเซียน ฮีล 42% + ATK+30%" },
        { id: "ult", name: "Super Spirit Bomb", icon: "☄️", power: 2.8, status: "stun", statusChance: 0.75, spCost: 100, vfx: "meteor", isUlt: true, desc: "ท่าไม้ตาย: บอลเก็งกิถล่มจักรวาล!!" }
      ]
    },
    "luffy": {
      typeKey: "shogun",
      type: "☀️ Sun God Nika",
      moves: [
        { id: "gatling", name: "Gomu Gomu Gatling", icon: "👊", power: 1.16, spGain: 35, vfx: "slash", desc: "หมัดยางยืดปืนกล (+35 SP)" },
        { id: "redhawk", name: "Red Hawk!", icon: "🔥", power: 1.52, status: "burn", statusChance: 0.55, spGain: 26, vfx: "meteor", desc: "หมัดเพลิงเรดฮอว์ก (55% 🔥Burn)" },
        { id: "drums", name: "Drums of Liberation", icon: "🥁", healPct: 0.44, buffDef: true, spGain: 25, vfx: "heal", desc: "เสียงกลองเกียร์ 5 ฮีล 44% + เกราะ!" },
        { id: "ult", name: "Bajrang Gun", icon: "💥", power: 2.8, status: "stun", statusChance: 0.8, spCost: 100, vfx: "meteor", isUlt: true, desc: "ท่าไม้ตาย: หมัดยักษ์บารังกัน!!" }
      ]
    },
    "naruto": {
      typeKey: "cyber",
      type: "🦊 Kurama Chakra",
      moves: [
        { id: "clone", name: "Shadow Clone Combo", icon: "🍥", power: 1.17, spGain: 36, vfx: "slash", desc: "คาถาแยกเงาพันร่าง (+36 SP)" },
        { id: "rasen", name: "Rasengan!", icon: "🌀", power: 1.52, status: "stun", statusChance: 0.45, spGain: 26, vfx: "beam", desc: "กระสุนวงจักร! (45% ⚡Stun)" },
        { id: "kurama", name: "Kurama Cloak", icon: "🦊", healPct: 0.42, buffAtk: true, spGain: 25, vfx: "heal", desc: "จักระเก้าหาง ฮีล 42% + ATK+30%" },
        { id: "ult", name: "Baryon Rasenshuriken", icon: "🔥", power: 2.8, status: "burn", statusChance: 0.85, spCost: 100, vfx: "beam", isUlt: true, desc: "ท่าไม้ตาย: ดาวกระจายวงจักรแบริออน!!" }
      ]
    },
    "doctor-doom": {
      typeKey: "void",
      type: "💚 Doomsday Arcane",
      moves: [
        { id: "dbolt", name: "Doom Plasma Bolt", icon: "💚", power: 1.18, spGain: 36, vfx: "beam", desc: "ลำแสงพลาสม่าดูม (+36 SP)" },
        { id: "sorc", name: "Latverian Sorcery", icon: "🔮", power: 1.56, status: "stun", statusChance: 0.45, spGain: 26, vfx: "void", desc: "เวทมนตร์ต้องห้าม (45% ⚡Stun)" },
        { id: "bar", name: "Arcane Shield", icon: "🛡️", healPct: 0.42, buffDef: true, spGain: 24, vfx: "heal", desc: "เกราะเวทดูม ฮีล 42% + DEF!" },
        { id: "ult", name: "Doomsday Decree", icon: "☄️", power: 2.85, status: "burn", statusChance: 0.85, spCost: 100, vfx: "meteor", isUlt: true, desc: "ท่าไม้ตาย: คำพิพากษา Doomsday!!" }
      ]
    },
    "iron-man": {
      typeKey: "cyber",
      type: "🔴 Stark Nano-Tech",
      moves: [
        { id: "rep", name: "Repulsor Blast", icon: "🔵", power: 1.16, spGain: 36, vfx: "beam", desc: "ยิงรีพัลเซอร์ (+36 SP)" },
        { id: "uni", name: "Arc Unibeam!", icon: "⚡", power: 1.54, status: "burn", statusChance: 0.5, spGain: 26, vfx: "beam", desc: "ลำแสงหน้าอก Unibeam (50% 🔥Burn)" },
        { id: "nano", name: "Nano Repair", icon: "🔧", healPct: 0.42, buffAtk: true, spGain: 25, vfx: "heal", desc: "ซ่อมเกราะนาโน ฮีล 42% + ATK+30%" },
        { id: "ult", name: "Infinity Unibeam", icon: "💥", power: 2.8, status: "stun", statusChance: 0.75, spCost: 100, vfx: "beam", isUlt: true, desc: "ท่าไม้ตาย: ยูนิบีมอินฟินิตี้!!" }
      ]
    },
    "thor": {
      typeKey: "cyber",
      type: "⚡ Asgard Thunder",
      moves: [
        { id: "mjo", name: "Mjolnir Strike", icon: "🔨", power: 1.18, spGain: 35, vfx: "slash", desc: "ฟาดค้อนโยเนียร์ (+35 SP)" },
        { id: "bif", name: "Bifrost Lightning", icon: "🌩️", power: 1.54, status: "stun", statusChance: 0.52, spGain: 26, vfx: "beam", desc: "สายฟ้าไบฟรอสต์ (52% ⚡Stun)" },
        { id: "asg", name: "Asgardian Vigor", icon: "🛡️", healPct: 0.44, buffAtk: true, spGain: 24, vfx: "heal", desc: "พลังแอสการ์ด ฮีล 44% + ATK+30%" },
        { id: "ult", name: "Stormbreaker Wrath", icon: "🪓", power: 2.82, status: "stun", statusChance: 0.85, spCost: 100, vfx: "meteor", isUlt: true, desc: "ท่าไม้ตาย: ขวานสตอร์มเบรกเกอร์!!" }
      ]
    },
    "spider-man": {
      typeKey: "sakura",
      type: "🕷️ Iron Spider",
      moves: [
        { id: "web", name: "Web Barrage", icon: "🕸️", power: 1.15, status: "stun", statusChance: 0.3, spGain: 38, vfx: "slash", desc: "ยิงใยรัว (+38 SP · 30% Stun)" },
        { id: "ven", name: "Iron Spider Strike", icon: "🕷️", power: 1.5, critBonus: 0.3, spGain: 26, vfx: "slash", desc: "ขาเหล็กโจมตี CRIT สูง!" },
        { id: "sen", name: "Spider-Sense", icon: "✨", healPct: 0.4, buffDef: true, spGain: 26, vfx: "heal", desc: "หลบหลีกฮีล 40% + เกราะ!" },
        { id: "ult", name: "Maximum Web Slam", icon: "💥", power: 2.76, status: "stun", statusChance: 0.8, spCost: 100, vfx: "meteor", isUlt: true, desc: "ท่าไม้ตาย: พายุใยไอรอนสไปเดอร์!!" }
      ]
    },
    "charizard": {
      typeKey: "shogun",
      type: "🔥 Boss Fire",
      moves: [
        { id: "claw", name: "Dragon Claw", icon: "🔥", power: 1.14, spGain: 32, vfx: "slash", desc: "กรงเล็บมังกร (+32 SP)" },
        { id: "flame", name: "Flamethrower", icon: "🌋", power: 1.48, status: "burn", statusChance: 0.5, spGain: 25, vfx: "beam", desc: "พ่นไฟร้อนแรง (50% 🔥Burn)" },
        { id: "roost", name: "Blaze Roost", icon: "❤️‍🔥", healPct: 0.36, buffAtk: true, spGain: 22, vfx: "heal", desc: "ฟื้นเลือด 36% + ATK+30%" },
        { id: "ult", name: "Blast Burn", icon: "💥", power: 2.62, status: "burn", statusChance: 0.9, spCost: 100, vfx: "meteor", isUlt: true, desc: "ท่าไม้ตาย: ระเบิดเพลิง Blast Burn!" }
      ]
    },
    "gengar": {
      typeKey: "void",
      type: "👻 Boss Ghost",
      moves: [
        { id: "lick", name: "Shadow Lick", icon: "👻", power: 1.08, status: "stun", statusChance: 0.3, spGain: 34, vfx: "void", desc: "เลียเงาหลอน (30% ⚡Stun)" },
        { id: "ball", name: "Shadow Ball", icon: "🟣", power: 1.46, lifesteal: 0.25, spGain: 25, vfx: "void", desc: "บอลเงาดูดเลือด 25%!" },
        { id: "curse", name: "Phantom Veil", icon: "🌙", healPct: 0.38, buffDef: true, spGain: 22, vfx: "heal", desc: "ม่านเงา ฮีล 38% + เกราะ" },
        { id: "ult", name: "G-Max Terror", icon: "💀", power: 2.58, lifesteal: 0.3, spCost: 100, vfx: "void", isUlt: true, desc: "ท่าไม้ตาย: วิญญาณหลอนดูดเลือด!" }
      ]
    },
    "mewtwo": {
      typeKey: "void",
      type: "🟣 Boss Psychic",
      moves: [
        { id: "wave", name: "Psychic Wave", icon: "🟣", power: 1.15, spGain: 35, vfx: "beam", desc: "คลื่นพลังจิต (+35 SP)" },
        { id: "sball", name: "Aura Sphere", icon: "🔮", power: 1.5, critBonus: 0.28, spGain: 25, vfx: "beam", desc: "กระสุนออร่า CRIT สูง!" },
        { id: "rec", name: "Psychic Recover", icon: "✨", healPct: 0.45, buffDef: true, spGain: 20, vfx: "heal", desc: "ฟื้นฟูพลังจิต +45% HP!" },
        { id: "ult", name: "Psystrike", icon: "☄️", power: 2.68, status: "stun", statusChance: 0.65, spCost: 100, vfx: "meteor", isUlt: true, desc: "ท่าไม้ตาย: Psystrike ถล่มมิติ!" }
      ]
    },
    "rayquaza": {
      typeKey: "dragon",
      type: "🐉 Boss Sky",
      moves: [
        { id: "air", name: "Air Slash", icon: "🌪️", power: 1.16, spGain: 34, vfx: "slash", desc: "คลื่นลมเฉือน (+34 SP)" },
        { id: "out", name: "Outrage", icon: "🐉", power: 1.54, critBonus: 0.22, spGain: 26, vfx: "meteor", desc: "มังกรคลั่ง ดาเมจมหาศาล!" },
        { id: "dance", name: "Dragon Dance", icon: "✨", healPct: 0.34, buffAtk: true, buffDef: true, spGain: 24, vfx: "heal", desc: "ระบำมังกร ฮีล 34% + บัฟคู่!" },
        { id: "ult", name: "Dragon Ascent", icon: "☄️", power: 2.75, spCost: 100, vfx: "beam", isUlt: true, desc: "ท่าไม้ตาย: พุ่งทะยาน Dragon Ascent!" }
      ]
    },
    "sakura-deer": {
      typeKey: "fairy",
      type: "🌸 Fairy",
      moves: [
        { id: "petal", name: "Petal Dash", icon: "🌸", power: 1.05, spGain: 32, vfx: "slash", desc: "พุ่งกลีบซากุระ (+32 SP)" },
        { id: "bloom", name: "Blossom Beam", icon: "🌺", power: 1.38, critBonus: 0.22, spGain: 25, vfx: "beam", desc: "ลำแสงบุปผา CRIT สูง!" },
        { id: "spring", name: "Spring Blessing", icon: "💖", healPct: 0.42, buffDef: true, spGain: 22, vfx: "heal", desc: "ฮีล 42% + ตั้งเกราะ!" },
        { id: "ult", name: "Eternal Sakura Storm", icon: "🌸", power: 2.4, spCost: 100, vfx: "meteor", isUlt: true, desc: "ท่าไม้ตาย: พายุซากุระนิรันดร์!" }
      ]
    },
    "ember-fox": {
      typeKey: "shogun",
      type: "🔥 Shogun",
      moves: [
        { id: "spark", name: "Ember Tail", icon: "🔥", power: 1.08, spGain: 32, vfx: "slash", desc: "ฟาดหางไฟ (+32 SP)" },
        { id: "blaze", name: "Foxfire Barrage", icon: "🦊", power: 1.44, status: "burn", statusChance: 0.48, spGain: 25, vfx: "meteor", desc: "ลูกไฟจิ้งจอก (48% 🔥Burn)" },
        { id: "warm", name: "Flame Spirit", icon: "✨", healPct: 0.3, buffAtk: true, spGain: 25, vfx: "heal", desc: "ฮีล 30% + ATK+30%" },
        { id: "ult", name: "Nova Foxfire", icon: "☄️", power: 2.48, status: "burn", statusChance: 0.85, spCost: 100, vfx: "meteor", isUlt: true, desc: "ท่าไม้ตาย: เพลิงจิ้งจอกโนวา!" }
      ]
    },
    "cloud-sheep": {
      typeKey: "frost",
      type: "☁️ Frost",
      moves: [
        { id: "puff", name: "Cloud Ram", icon: "☁️", power: 1.04, spGain: 32, vfx: "slash", desc: "พุ่งชนปุยเมฆ (+32 SP)" },
        { id: "hail", name: "Nimbus Hail", icon: "❄️", power: 1.36, status: "freeze", statusChance: 0.36, spGain: 25, vfx: "beam", desc: "ลูกเห็บเมฆา (36% ❄️Freeze)" },
        { id: "fleece", name: "Heavenly Fleece", icon: "🛡️", healPct: 0.44, buffDef: true, spGain: 20, vfx: "heal", desc: "ฮีล 44% + เกราะเมฆา!" },
        { id: "ult", name: "Aurora Tempest", icon: "🌌", power: 2.38, status: "freeze", statusChance: 0.7, spCost: 100, vfx: "void", isUlt: true, desc: "ท่าไม้ตาย: พายุออโรรา!" }
      ]
    },
    "thunder-tiger": {
      typeKey: "cyber",
      type: "⚡ Cyber",
      moves: [
        { id: "claw", name: "Volt Claw", icon: "⚡", power: 1.12, spGain: 36, vfx: "slash", desc: "กรงเล็บสายฟ้า (+36 SP)" },
        { id: "roar", name: "Thunder Roar", icon: "🌩️", power: 1.46, status: "stun", statusChance: 0.42, spGain: 25, vfx: "beam", desc: "คำรามอัสนี (42% ⚡Stun)" },
        { id: "surge", name: "Raijin Charge", icon: "🔋", healPct: 0.28, buffAtk: true, spGain: 28, vfx: "heal", desc: "ฮีล 28% + ATK+30%" },
        { id: "ult", name: "Plasma Fang Strike", icon: "⚡", power: 2.52, status: "stun", statusChance: 0.75, spCost: 100, vfx: "beam", isUlt: true, desc: "ท่าไม้ตาย: เขี้ยวพลาสมาไรจิน!" }
      ]
    },
    "crystal-whale": {
      typeKey: "void",
      type: "💎 Void",
      moves: [
        { id: "prism", name: "Prism Fin", icon: "💎", power: 1.06, lifesteal: 0.28, spGain: 32, vfx: "void", desc: "ครีบผลึกดูดเลือด 28%" },
        { id: "pulse", name: "Diamond Pulse", icon: "🔮", power: 1.44, spGain: 25, vfx: "beam", desc: "คลื่นเพชรทะลวง!" },
        { id: "shell", name: "Crystal Sanctuary", icon: "✨", healPct: 0.4, buffDef: true, spGain: 22, vfx: "heal", desc: "ฮีล 40% + เกราะผลึก" },
        { id: "ult", name: "Starlight Tsunami", icon: "🌊", power: 2.46, lifesteal: 0.3, spCost: 100, vfx: "void", isUlt: true, desc: "ท่าไม้ตาย: สึนามิดารา!" }
      ]
    },
    "emerald-griffin": {
      typeKey: "dragon",
      type: "🦅 Dragon",
      moves: [
        { id: "talon", name: "Jade Talon", icon: "🦅", power: 1.12, critBonus: 0.2, spGain: 32, vfx: "slash", desc: "กรงเล็บมรกต CRIT สูง!" },
        { id: "gale", name: "Emerald Gale", icon: "🌪️", power: 1.46, critBonus: 0.26, spGain: 25, vfx: "beam", desc: "พายุมรกต CRIT แรง!" },
        { id: "soar", name: "Sky Sovereign", icon: "💚", healPct: 0.32, buffAtk: true, spGain: 24, vfx: "heal", desc: "ฮีล 32% + ATK+30%" },
        { id: "ult", name: "Emerald Dive Bomb", icon: "☄️", power: 2.54, spCost: 100, vfx: "meteor", isUlt: true, desc: "ท่าไม้ตาย: พุ่งชนมรกตเวหา!" }
      ]
    },
    "chrono-dragon": {
      typeKey: "dragon",
      type: "👑⏳ Deity Time",
      moves: [
        { id: "tick", name: "Chrono Fang", icon: "⏳", power: 1.18, spGain: 36, vfx: "slash", desc: "เขี้ยวกาลเวลา (+36 SP)" },
        { id: "warp", name: "Time Distortion", icon: "🌀", power: 1.54, status: "stun", statusChance: 0.48, spGain: 26, vfx: "void", desc: "บิดเบือนเวลา (48% ⚡Stun)" },
        { id: "rewind", name: "Temporal Rewind", icon: "✨", healPct: 0.48, buffDef: true, buffAtk: true, spGain: 22, vfx: "heal", desc: "ย้อนเวลา ฮีล 48% + บัฟคู่!" },
        { id: "ult", name: "Infinity Roar of Time", icon: "☄️", power: 2.78, status: "stun", statusChance: 0.85, spCost: 100, vfx: "beam", isUlt: true, desc: "ท่าไม้ตายเทพ: คำรามหยุดกาลเวลา!" }
      ]
    },
    "void-seraph": {
      typeKey: "void",
      type: "👑🪽 Deity Void",
      moves: [
        { id: "feather", name: "Eclipse Feather", icon: "🪽", power: 1.16, lifesteal: 0.3, spGain: 35, vfx: "void", desc: "ขนนกมืดดูดเลือด 30%" },
        { id: "judg", name: "Void Judgement", icon: "🔮", power: 1.54, status: "freeze", statusChance: 0.44, spGain: 26, vfx: "beam", desc: "พิพากษามิติ (44% ❄️Freeze)" },
        { id: "halo", name: "Seraphic Grace", icon: "💖", healPct: 0.5, buffDef: true, spGain: 22, vfx: "heal", desc: "พรเทวทูต ฮีล 50% + เกราะ!" },
        { id: "ult", name: "Abyssal Ascension", icon: "🌌", power: 2.78, lifesteal: 0.35, spCost: 100, vfx: "void", isUlt: true, desc: "ท่าไม้ตายเทพ: จุติห้วงมิติ!" }
      ]
    },
    "storm-pegasus": {
      typeKey: "cyber",
      type: "👑🌩️ Deity Storm",
      moves: [
        { id: "hoof", name: "Gale Hoof", icon: "🌩️", power: 1.18, spGain: 36, vfx: "slash", desc: "เกือกพายุ (+36 SP)" },
        { id: "zeus", name: "Zeus Thunderbolt", icon: "⚡", power: 1.55, status: "stun", statusChance: 0.52, spGain: 26, vfx: "beam", desc: "สายฟ้าซุส (52% ⚡Stun)" },
        { id: "sky", name: "Olympian Wind", icon: "✨", healPct: 0.44, buffAtk: true, spGain: 25, vfx: "heal", desc: "สายลมเทพ ฮีล 44% + ATK+!" },
        { id: "ult", name: "Celestial Tempest", icon: "☄️", power: 2.8, status: "stun", statusChance: 0.85, spCost: 100, vfx: "meteor", isUlt: true, desc: "ท่าไม้ตายเทพ: มหาพายุสวรรค์!" }
      ]
    },
    "crimson-kitsune": {
      typeKey: "shogun",
      type: "👑🦊 Deity Flame",
      moves: [
        { id: "tail", name: "Nine-Tail Lash", icon: "🦊", power: 1.18, spGain: 36, vfx: "slash", desc: "ฟาดเก้าหาง (+36 SP)" },
        { id: "ama", name: "Amaterasu Flame", icon: "🔥", power: 1.56, status: "burn", statusChance: 0.58, spGain: 26, vfx: "meteor", desc: "เพลิงสุริยเทพ (58% 🔥Burn)" },
        { id: "shrine", name: "Divine Fox Blessing", icon: "✨", healPct: 0.46, buffAtk: true, spGain: 24, vfx: "heal", desc: "พรจิ้งจอกเทพ ฮีล 46% + ATK+" },
        { id: "ult", name: "Crimson Sunburst", icon: "☀️", power: 2.82, status: "burn", statusChance: 0.95, spCost: 100, vfx: "meteor", isUlt: true, desc: "ท่าไม้ตายเทพ: สุริยันเก้าหาง!" }
      ]
    },
    "thanos": {
      typeKey: "void",
      type: "🟣 Boss Titan",
      moves: [
        { id: "punch", name: "Power Stone Smash", icon: "🟣", power: 1.2, spGain: 36, vfx: "void", desc: "หมัดมณีพลัง (+36 SP)" },
        { id: "reality", name: "Reality Warp", icon: "🔴", power: 1.56, status: "stun", statusChance: 0.48, spGain: 26, vfx: "beam", desc: "บิดเบือนความจริง (48% ⚡Stun)" },
        { id: "time", name: "Time Stone Heal", icon: "💚", healPct: 0.46, buffDef: true, spGain: 24, vfx: "heal", desc: "มณีเวลา ฮีล 46% + เกราะ!" },
        { id: "ult", name: "Infinity Snap", icon: "🧤", power: 2.88, status: "stun", statusChance: 0.85, spCost: 100, vfx: "meteor", isUlt: true, desc: "ท่าไม้ตาย: ดีดนิ้วอินฟินิตี้!!" }
      ]
    },
    "frieza": {
      typeKey: "cyber",
      type: "❄️ Boss Emperor",
      moves: [
        { id: "beam", name: "Death Beam", icon: "🟣", power: 1.18, critBonus: 0.25, spGain: 36, vfx: "beam", desc: "ลำแสงมรณะ CRIT สูง!" },
        { id: "saucer", name: "Death Saucer", icon: "💿", power: 1.54, status: "burn", statusChance: 0.45, spGain: 26, vfx: "slash", desc: "กงจักรสังหาร (45% 🔥Burn)" },
        { id: "gold", name: "Golden Evolution", icon: "💛", healPct: 0.42, buffAtk: true, spGain: 26, vfx: "heal", desc: "ร่างทอง ฮีล 42% + ATK+30%" },
        { id: "ult", name: "Supernova", icon: "☀️", power: 2.86, status: "burn", statusChance: 0.9, spCost: 100, vfx: "meteor", isUlt: true, desc: "ท่าไม้ตาย: ซูเปอร์โนวาทำลายดาว!!" }
      ]
    },
    "kaido": {
      typeKey: "dragon",
      type: "🐉 Boss Yonko",
      moves: [
        { id: "bagua", name: "Thunder Bagua", icon: "⚡", power: 1.2, status: "stun", statusChance: 0.35, spGain: 35, vfx: "slash", desc: "อัสนีแปดทิศ (35% ⚡Stun)" },
        { id: "bolo", name: "Bolo Breath", icon: "🔥", power: 1.56, status: "burn", statusChance: 0.55, spGain: 26, vfx: "beam", desc: "ลมหายใจมังกรเพลิง (55% 🔥Burn)" },
        { id: "scale", name: "Dragon Scales", icon: "🛡️", healPct: 0.44, buffDef: true, buffAtk: true, spGain: 24, vfx: "heal", desc: "เกล็ดมังกร ฮีล 44% + บัฟคู่!" },
        { id: "ult", name: "Flame Bagua", icon: "🐉", power: 2.88, status: "burn", statusChance: 0.9, spCost: 100, vfx: "meteor", isUlt: true, desc: "ท่าไม้ตาย: มังกรเพลิงถล่มเกาะ!!" }
      ]
    },
    "madara": {
      typeKey: "shogun",
      type: "🔥 Boss Uchiha",
      moves: [
        { id: "fire", name: "Majestic Destroyer Flame", icon: "🔥", power: 1.18, status: "burn", statusChance: 0.45, spGain: 36, vfx: "beam", desc: "คาถาเพลิงมหาประลัย (+36 SP)" },
        { id: "susa", name: "Perfect Susanoo", icon: "⚔️", power: 1.56, critBonus: 0.25, spGain: 26, vfx: "slash", desc: "ดาบซูซาโนะโอะ CRIT สูง!" },
        { id: "rinne", name: "Six Paths Regen", icon: "🟣", healPct: 0.46, buffDef: true, spGain: 24, vfx: "heal", desc: "ฟื้นฟูหกวิถี ฮีล 46% + เกราะ!" },
        { id: "ult", name: "Tengai Shinsei", icon: "☄️", power: 2.88, status: "stun", statusChance: 0.85, spCost: 100, vfx: "meteor", isUlt: true, desc: "ท่าไม้ตาย: อุกกาบาตคู่ถล่มฟ้า!!" }
      ]
    },
    "madara-uchiha": {
      typeKey: "void",
      type: "👑👁️ Mythic Madara",
      moves: [
        { id: "gunbai", name: "Gunbai Uchiha Return", icon: "🔥", power: 1.28, critBonus: 0.22, spGain: 38, vfx: "slash", desc: "สะท้อนพัดกุนไบ (+38 SP · CRIT สูง!)" },
        { id: "susaslash", name: "Perfect Susanoo Slash", icon: "💙", power: 1.68, status: "burn", statusChance: 0.55, spGain: 28, vfx: "beam", desc: "ดาบซูซาโนะโอะผ่าภูเขา (55% 🔥Burn)" },
        { id: "tsukuyomi", name: "Infinite Tsukuyomi", icon: "🌕", healPct: 0.55, buffAtk: true, buffDef: true, spGain: 25, vfx: "heal", desc: "อ่านจันทรานิรันดร์ ฮีล 55% + บัฟคู่!" },
        { id: "ult", name: "Ten-Tails Limbo Cataclysm", icon: "☄️", power: 3.15, status: "stun", statusChance: 0.95, spCost: 100, vfx: "meteor", isUlt: true, desc: "ท่าไม้ตายสูงสุด: สิบหางลิมโบถล่มโลก!!" }
      ]
    },
    "god-emperor-doom": {
      typeKey: "void",
      type: "👑💚 APEX GOD DOOM",
      moves: [
        { id: "ebolt", name: "Eldritch Doom Bolt", icon: "💚", power: 1.38, critBonus: 0.28, spGain: 40, vfx: "beam", desc: "ลำแสงเวทสูงสุด (+40 SP · CRIT สูงมาก!)" },
        { id: "collapse", name: "Multiverse Collapse", icon: "🌌", power: 1.82, status: "stun", statusChance: 0.65, spGain: 30, vfx: "void", desc: "ถล่มมัลติเวิร์ส (65% ⚡Stun)" },
        { id: "will", name: "God Emperor's Will", icon: "👑", healPct: 0.65, buffAtk: true, buffDef: true, spGain: 28, vfx: "heal", desc: "เจตจำนงเทพเจ้า ฮีล 65% + บัฟคู่!" },
        { id: "ult", name: "Secret Wars: Reality Erasure", icon: "💥", power: 3.6, status: "burn", statusChance: 1.0, spCost: 100, vfx: "meteor", isUlt: true, desc: "ท่าไม้ตายสูงสุดในเกม: ลบความเป็นจริงทั้งจักรวาล!!" }
      ]
    },
    "cosmic-spider-man": {
      typeKey: "cyber",
      type: "👑🌌 APEX SPIDER-MAN",
      moves: [
        { id: "cweb", name: "Cosmic Web Barrage", icon: "🕸️", power: 1.38, critBonus: 0.3, spGain: 40, vfx: "slash", desc: "ใยจักรวาล (+40 SP · CRIT สูงมาก!)" },
        { id: "enigma", name: "Enigma Force Impact", icon: "🌌", power: 1.82, status: "stun", statusChance: 0.65, spGain: 30, vfx: "beam", desc: "หมัดพลังจักรวาล (65% ⚡Stun)" },
        { id: "usense", name: "Universe Spider-Sense", icon: "✨", healPct: 0.65, buffAtk: true, buffDef: true, spGain: 28, vfx: "heal", desc: "สัมผัสจักรวาล ฮีล 65% + บัฟคู่!" },
        { id: "ult", name: "Captain Universe: Cosmic Web", icon: "💥", power: 3.6, status: "stun", statusChance: 1.0, spCost: 100, vfx: "meteor", isUlt: true, desc: "ท่าไม้ตายสูงสุดในเกม: พายุใยจักรวาล Enigma Force!!" }
      ]
    },
    "apex-cap": {
      typeKey: "shogun",
      type: "👑🛡️ APEX CAPTAIN",
      moves: [
        { id: "shield", name: "Vibranium Ricochet", icon: "🛡️", power: 1.38, critBonus: 0.28, spGain: 40, vfx: "slash", desc: "ปาโล่ไวเบรเนียม (+40 SP)" },
        { id: "worthy", name: "Worthy Mjolnir Combo", icon: "⚡", power: 1.82, status: "stun", statusChance: 0.65, spGain: 30, vfx: "beam", desc: "คอมโบโล่ + ค้อนโยเนียร์ (65% Stun)" },
        { id: "rally", name: "Avengers Assemble!", icon: "✨", healPct: 0.65, buffAtk: true, buffDef: true, spGain: 28, vfx: "heal", desc: "ปลุกใจฮีโร่ ฮีล 65% + บัฟคู่!" },
        { id: "ult", name: "Thunder Shield Impact", icon: "💥", power: 3.6, status: "stun", statusChance: 1.0, spCost: 100, vfx: "meteor", isUlt: true, desc: "ท่าไม้ตาย APEX: กระแทกค้อนสายฟ้าใส่โล่!!" }
      ]
    },
    "apex-thor": {
      typeKey: "cyber",
      type: "👑⚡ APEX RUNE THOR",
      moves: [
        { id: "axe", name: "Stormbreaker Cleave", icon: "🪓", power: 1.4, critBonus: 0.28, spGain: 40, vfx: "slash", desc: "ฟันขวานสตอร์มเบรกเกอร์ (+40 SP)" },
        { id: "bifrost", name: "Bifrost Rune Storm", icon: "🌩️", power: 1.84, status: "stun", statusChance: 0.68, spGain: 30, vfx: "beam", desc: "พายุรูนไบฟรอสต์ (68% Stun)" },
        { id: "odin", name: "All-Father Blessing", icon: "👑", healPct: 0.65, buffAtk: true, buffDef: true, spGain: 28, vfx: "heal", desc: "พรแห่งออลฟาเธอร์ ฮีล 65% + บัฟคู่!" },
        { id: "ult", name: "Rune King Godblast", icon: "💥", power: 3.62, status: "burn", statusChance: 1.0, spCost: 100, vfx: "meteor", isUlt: true, desc: "ท่าไม้ตาย APEX: ลำแสงเทพเจ้า Godblast!!" }
      ]
    },
    "apex-wanda": {
      typeKey: "void",
      type: "👑🔮 APEX SCARLET WITCH",
      moves: [
        { id: "hex", name: "Chaos Hex Bolt", icon: "🔮", power: 1.38, lifesteal: 0.3, spGain: 40, vfx: "void", desc: "บอลเคออสดูดเลือด 30% (+40 SP)" },
        { id: "warp", name: "Reality Hex Warp", icon: "❤️", power: 1.84, status: "stun", statusChance: 0.68, spGain: 30, vfx: "beam", desc: "บิดเบือนความจริง (68% Stun)" },
        { id: "darkhold", name: "Chaos Nexus Regen", icon: "✨", healPct: 0.68, buffAtk: true, buffDef: true, spGain: 28, vfx: "heal", desc: "ฟื้นฟูเคออส ฮีล 68% + บัฟคู่!" },
        { id: "ult", name: "House of M: Chaos Erasure", icon: "💥", power: 3.65, status: "burn", statusChance: 1.0, spCost: 100, vfx: "meteor", isUlt: true, desc: "ท่าไม้ตาย APEX: ลบความจริงด้วย Chaos Magic!!" }
      ]
    },
    "iron-man-infinity": {
      typeKey: "cyber",
      type: "👑🔴 ADMIN INFINITY",
      moves: [
        { id: "im_repulsor", name: "Twin Nano Repulsor", icon: "🔵", power: 1.5, critBonus: 0.35, spGain: 45, vfx: "beam", desc: "ลำแสงรีพัลเซอร์คู่ (+45 SP · CRIT สูงสุด!)" },
        { id: "im_missiles", name: "Mark 85 Missile Swarm", icon: "🚀", power: 1.98, status: "burn", statusChance: 0.75, spGain: 35, vfx: "meteor", desc: "มิสไซล์นาโน 6 ลูกถล่มเป้า (75% 🔥Burn)" },
        { id: "im_overclock", name: "JARVIS Nano-Overclock", icon: "🛡️", healPct: 0.75, buffAtk: true, buffDef: true, spGain: 35, vfx: "heal", desc: "ฮีล 75% + เกราะนาโน + บัฟ ATK/DEF!" },
        { id: "im_snap", name: "I AM IRON MAN (Infinity Snap)", icon: "🫰", power: 4.2, status: "stun", statusChance: 1.0, spCost: 100, vfx: "meteor", isUlt: true, desc: "ท่าไม้ตายสูงสุดในเกม: ดีดนิ้ว 6 มณีอินฟินิตี้!!" }
      ]
    }
  };

  const POKEMON_BOSSES = [
    { id: "charizard", name: "Charizard", title: "🔥 ลิซาร์ดอน", arena: "sunset", stage: 3, levelOffset: 2, mult: 1.25, dust: 120, tokens: 1 },
    { id: "gengar", name: "Gengar", title: "👻 เก็งการ์", arena: "starlight", stage: 3, levelOffset: 3, mult: 1.32, dust: 150, tokens: 1 },
    { id: "mewtwo", name: "Mewtwo", title: "🟣 มิวทู", arena: "cyber", stage: 4, levelOffset: 4, mult: 1.42, dust: 220, tokens: 2 },
    { id: "rayquaza", name: "Rayquaza", title: "🐉 เร็คควอซา", arena: "sakura", stage: 4, levelOffset: 5, mult: 1.52, dust: 300, tokens: 2 },
    { id: "thanos", name: "Thanos", title: "🟣 ธานอส", arena: "cyber", stage: 5, levelOffset: 6, mult: 1.6, dust: 350, tokens: 3 },
    { id: "frieza", name: "Frieza", title: "❄️ ฟรีสเซอร์", arena: "starlight", stage: 5, levelOffset: 6, mult: 1.65, dust: 380, tokens: 3 },
    { id: "kaido", name: "Kaido", title: "🐉 ไคโด", arena: "sunset", stage: 5, levelOffset: 6, mult: 1.65, dust: 380, tokens: 3 },
    { id: "madara", name: "Madara", title: "🔥 มาดาระ", arena: "sakura", stage: 5, levelOffset: 6, mult: 1.65, dust: 380, tokens: 3 }
  ];

  const BATTLE_ITEMS = [
    { id: "potion", icon: "🧪", name: "Super Potion", cost: 15, desc: "ฟื้นเลือด +50% HP ทันที" },
    { id: "elixir", icon: "⚡", name: "SP Elixir", cost: 25, desc: "เติมเกจ SP เต็ม 100% ทันที" },
    { id: "candy", icon: "💥", name: "Crit Candy", cost: 20, desc: "การันตี CRIT ×1.6 + ATK+ ตานี้" }
  ];

  const GYMS = [
    { id: "gym1", badge: "🌸", name: "Sakura Gym", leader: "Mina", arena: "sakura", team: ["mochi-cat", "frost-penguin"], stage: 1, mult: 0.9, dust: 50, tokens: 1 },
    { id: "gym2", badge: "🔥", name: "Shogun Dojo", leader: "Kenji", arena: "sunset", team: ["boba-shiba", "sky-dragon"], stage: 2, mult: 0.98, dust: 70, tokens: 1 },
    { id: "gym3", badge: "⚡", name: "Cyber Grid", leader: "Nova", arena: "cyber", team: ["star-fox", "cosmic-slime"], stage: 2, mult: 1.04, dust: 90, tokens: 1 },
    { id: "gym4", badge: "❄️", name: "Glacier Peak", leader: "Yuki", arena: "starlight", team: ["frost-penguin", "mochi-cat", "sky-dragon"], stage: 2, mult: 1.08, dust: 110, tokens: 1 },
    { id: "gym5", badge: "🌑", name: "Void Sanctum", leader: "Raven", arena: "starlight", team: ["cosmic-slime", "star-fox", "boba-shiba"], stage: 3, mult: 1.14, dust: 140, tokens: 2 },
    { id: "gym6", badge: "🐉", name: "Dragon Spire", leader: "Ryu", arena: "sunset", team: ["sky-dragon", "boba-shiba", "frost-penguin"], stage: 3, mult: 1.2, dust: 170, tokens: 2 },
    { id: "gym7", badge: "✨", name: "Celestial Hall", leader: "Luna", arena: "sakura", team: ["mochi-cat", "star-fox", "cosmic-slime"], stage: 4, mult: 1.26, dust: 220, tokens: 2 },
    { id: "gym8", badge: "👑", name: "Champion League", leader: "Grand Master", arena: "cyber", team: ["sky-dragon", "boba-shiba", "cosmic-slime"], stage: 4, mult: 1.35, dust: 350, tokens: 3 }
  ];

  const TOWER_RELICS = [
    { id: "atk", icon: "⚔️", name: "ดาบเพลิงหอคอย", desc: "ATK ทั้งทีม +18% ตลอดการไต่", apply: (t, r) => { r.atkPct += 18; } },
    { id: "def", icon: "🛡️", name: "โล่ไททัน", desc: "DEF ทั้งทีม +20% ตลอดการไต่", apply: (t, r) => { r.defPct += 20; } },
    { id: "heal", icon: "💖", name: "น้ำพุศักดิ์สิทธิ์", desc: "ฮีลทั้งทีม +60% HP & ชุบตัวหมดแรง 40%", apply: (t) => {
      t.forEach((p) => {
        if (p.hp <= 0) p.hp = Math.round(p.maxHp * 0.4);
        else p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.6));
        p.status = null;
      });
    }},
    { id: "crit", icon: "💥", name: "ตาเหยี่ยวสังหาร", desc: "โอกาส CRIT +20% ตลอดการไต่", apply: (t, r) => { r.critPct += 20; } },
    { id: "sp", icon: "⚡", name: "แกนพลังงาน SP", desc: "เริ่มชั้นหน้า SP 100% เต็มทุกตัว!", apply: (t) => { t.forEach((p) => { if (p.hp > 0) p.sp = 100; }); } },
    { id: "vamp", icon: "🩸", name: "เขี้ยวดูดเลือด", desc: "ทุกสกิลดูดเลือด +12% ตลอดการไต่", apply: (t, r) => { r.lifestealPct += 12; } }
  ];

  const TOWER_MILESTONES = [
    { floor: 5, tokens: 2, dust: 150, exp: 80, title: "ผู้พิชิตชั้น 5" },
    { floor: 10, tokens: 4, dust: 300, exp: 150, title: "ราชาหอคอยชั้น 10" },
    { floor: 15, tokens: 5, dust: 450, exp: 220, title: "จอมยุทธ์ชั้น 15" },
    { floor: 20, tokens: 8, dust: 650, exp: 320, title: "ตำนานชั้น 20" },
    { floor: 30, tokens: 12, dust: 1000, exp: 500, title: "มหาเทพชั้น 30" },
    { floor: 50, tokens: 20, dust: 2000, exp: 900, title: "จักรพรรดิหอคอย 50F" },
    { floor: 100, tokens: 50, dust: 5000, exp: 2000, title: "พระเจ้าแห่งหอคอย 100F" }
  ];

  const MEGA_BOSS_POOL = ["charizard", "gengar", "mewtwo", "rayquaza", "solar-phoenix", "abyssal-fenrir", "doctor-doom", "goku", "luffy", "naruto", "thor", "iron-man"];

  let stats = storage.get(BATTLE_STATS_KEY, {
    wins: 0,
    losses: 0,
    streak: 0,
    bestStreak: 0,
    bestTowerFloor: 0,
    badges: [],
    defeatedBosses: [],
    towerMilestonesClaimed: []
  });
  if (!Array.isArray(stats.badges)) stats.badges = [];
  if (!Array.isArray(stats.defeatedBosses)) stats.defeatedBosses = [];
  if (!Array.isArray(stats.towerMilestonesClaimed)) stats.towerMilestonesClaimed = [];

  /* ==================== 8-BIT CHIPTUNE BATTLE BGM ==================== */
  let bgmEnabled = false;
  let bgmTimer = null;
  let bgmCtx = null;
  let bgmStep = 0;

  const BGM_MELODY = [330, 392, 440, 523, 494, 440, 392, 330, 349, 440, 523, 587, 523, 494, 440, 392];
  const BGM_BASS = [165, 165, 220, 220, 196, 196, 165, 165, 175, 175, 220, 220, 196, 196, 247, 196];

  function stopBattleBgm() {
    if (bgmTimer) {
      clearInterval(bgmTimer);
      bgmTimer = null;
    }
  }

  function startBattleBgm() {
    stopBattleBgm();
    if (!bgmEnabled) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!bgmCtx) bgmCtx = new Ctx();
      if (bgmCtx.state === "suspended") bgmCtx.resume().catch(() => {});

      bgmTimer = setInterval(() => {
        const visible = document.getElementById("pet-battle-root") && document.getElementById("view-pet-room")?.classList.contains("is-active");
        if (!bgmEnabled || !visible || document.hidden) {
          if (!visible) stopBattleBgm();
          return;
        }
        const now = bgmCtx.currentTime;
        const mFreq = BGM_MELODY[bgmStep % BGM_MELODY.length];
        const bFreq = BGM_BASS[bgmStep % BGM_BASS.length];
        bgmStep += 1;

        const playCh = (freq, type, vol, dur) => {
          const o = bgmCtx.createOscillator();
          const g = bgmCtx.createGain();
          o.type = type;
          o.frequency.setValueAtTime(freq, now);
          g.gain.setValueAtTime(vol, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + dur);
          o.connect(g);
          g.connect(bgmCtx.destination);
          o.start(now);
          o.stop(now + dur);
        };
        playCh(mFreq, "square", 0.028, 0.14);
        playCh(bFreq, "triangle", 0.036, 0.16);
      }, 175);
    } catch {}
  }

  /* ==================== BATTLE STATE ==================== */
  let battle = {
    mode: "quick", // quick | tower | gym | boss
    consoleTab: "fight", // fight | party | bag
    autoBattle: false,
    towerAutoClimb: false,
    towerRelics: { atkPct: 0, defPct: 0, critPct: 0, lifestealPct: 0 },
    towerRelicChoices: [],
    arenaId: "sakura",
    gymId: "gym1",
    bossId: "charizard",
    towerFloor: 1,
    active: false,
    busy: false,
    finished: false,
    winner: null,
    turn: 1,
    playerTeam: [],
    playerIdx: 0,
    enemyTeam: [],
    enemyIdx: 0,
    logs: ["เลือกโหมด (⚔️ 3v3 · 🗼 Battle Tower · 🏅 8 ยิม) แล้วลุยเลย!"]
  };

  function playSfx(type) {
    window.MyHavenCardGames?.playSfx?.(type);
  }

  function buildFighter(petId, level, evoStage, mult = 1.0, isShiny = false, acc = "none", displayStage = null) {
    const line = window.MyHavenPetSvg?.getEvoLine?.(petId) || [];
    const visStage = Math.max(1, Math.min(line.length || 5, Number(displayStage) || evoStage));
    const form = line[Math.max(0, Math.min(line.length - 1, visStage - 1))] || { name: petId, title: "Pet" };
    const evoMult = 1 + (evoStage - 1) * 0.25;
    const shinyMult = isShiny ? 1.08 : 1.0;
    const isDeity = ["solar-phoenix", "celestial-qilin", "abyssal-fenrir", "astral-leviathan", "chrono-dragon", "void-seraph", "storm-pegasus", "crimson-kitsune"].includes(petId);
    const APEX_IDS = ["god-emperor-doom", "cosmic-spider-man", "apex-cap", "apex-thor", "apex-wanda"];
    const bossBonus = petId === "iron-man-infinity" ? 2.2 : APEX_IDS.includes(petId) ? 1.85 : petId === "madara-uchiha" ? 1.55 : petId === "rayquaza" ? 1.32 : petId === "mewtwo" ? 1.28 : ["charizard", "gengar", "thanos", "frieza", "kaido", "madara"].includes(petId) ? 1.3 : 1.0;
    const deityMult = petId === "pikachu" ? (evoStage >= 5 ? 1.42 : 1.25) : isDeity ? (evoStage >= 5 ? 1.38 : 1.15) : bossBonus;
    const speciesAtk = petId === "sky-dragon" ? 1.12 : 1.0;
    const speciesDef = petId === "frost-penguin" ? 1.15 : 1.0;
    const maxHp = Math.round((250 + level * 26) * evoMult * shinyMult * deityMult * mult);
    const atk = Math.round((48 + level * 6.6) * evoMult * shinyMult * deityMult * speciesAtk * mult);
    const def = Math.round((25 + level * 3.2) * evoMult * shinyMult * deityMult * speciesDef * mult);
    return {
      petId,
      name: form.name,
      title: form.title,
      level,
      evoStage: ["god-emperor-doom", "cosmic-spider-man", "apex-cap", "apex-thor", "apex-wanda"].includes(petId) ? 1 : visStage,
      powerStage: evoStage,
      isShiny,
      acc,
      maxHp,
      hp: maxHp,
      atk,
      def,
      sp: 25,
      atkBuff: false,
      defBuff: false,
      critGuaranteed: false,
      transformed: false,
      status: null // burn | stun | freeze
    };
  }

  function buildPlayerSquad() {
    const raw = storage.get("myhaven_pet_room_state_v1", {}) || {};
    const unlocked = window.MyHavenPetRoom?.getUnlockedPets?.() || raw.unlockedPets || ["mochi-cat"];
    const activeId = raw.activePetId || unlocked[0] || "mochi-cat";
    const level = Math.max(1, Number(raw.level) || 1);
    const acc = raw.activeAccessory || "none";

    // Use player's custom 3-pet squad if valid, else fill with unlocked pets
    const validCustom = savedSquadIds.filter((id) => unlocked.includes(id));
    const ordered = [...validCustom];
    if (!ordered.length) ordered.push(activeId);
    unlocked.forEach((id) => {
      if (ordered.length < 3 && !ordered.includes(id)) ordered.push(id);
    });
    return ordered.slice(0, 3).map((pid, idx) => {
      const stage = Math.max(1, Math.min(5, Number(raw.petEvoStages?.[pid]) || 1));
      const dispStage = window.MyHavenPetRoom?.getDisplayFormStage?.(pid) || stage;
      const shiny = Boolean(window.MyHavenPetRoom?.isPetShiny?.(pid));
      return buildFighter(pid, level, stage, 1.0, shiny, idx === 0 ? acc : "none", dispStage);
    });
  }

  function startBattle(modeOverride = null, keepTowerTeam = false, startFloorOverride = null) {
    if (modeOverride) battle.mode = modeOverride;
    const allIds = Object.keys(PET_SKILLS);
    const playerTeam = keepTowerTeam && battle.playerTeam.length > 0 ? battle.playerTeam : buildPlayerSquad();
    const baseLvl = playerTeam[0]?.level || 1;
    let enemyTeam = [];

    if (battle.mode === "tower") {
      if (!keepTowerTeam) {
        battle.towerFloor = Math.max(1, Number(startFloorOverride) || 1);
        battle.towerRelics = { atkPct: 0, defPct: 0, critPct: 0, lifestealPct: 0 };
      }
      battle.towerRelicChoices = [];
      const fl = battle.towerFloor;
      const isMegaBoss = fl % 10 === 0;
      const isBossFloor = fl % 5 === 0;
      const count = isMegaBoss ? 1 : isBossFloor ? 3 : fl >= 3 ? 2 : 1;
      const eStage = isMegaBoss ? Math.min(5, 3 + Math.floor(fl / 10)) : Math.min(4, 1 + Math.floor((fl - 1) / 3));
      const mult = 0.8 + fl * 0.08 + (isMegaBoss ? 0.25 : isBossFloor ? 0.14 : 0);
      battle.arenaId = ARENAS[(fl - 1) % ARENAS.length].id;
      if (isMegaBoss) {
        const bossId = MEGA_BOSS_POOL[Math.floor((fl / 10 - 1) % MEGA_BOSS_POOL.length)];
        const mega = buildFighter(bossId, Math.max(5, baseLvl + Math.floor(fl / 2)), eStage, mult, true);
        mega.maxHp = Math.round(mega.maxHp * 1.6);
        mega.hp = mega.maxHp;
        enemyTeam.push(mega);
      } else {
        for (let i = 0; i < count; i++) {
          const pid = allIds[Math.floor(Math.random() * allIds.length)];
          enemyTeam.push(buildFighter(pid, Math.max(1, baseLvl + Math.floor(fl / 2) - 1), eStage, mult, isBossFloor && i === 0));
        }
      }
    } else if (battle.mode === "boss") {
      const boss = POKEMON_BOSSES.find((b) => b.id === battle.bossId) || POKEMON_BOSSES[0];
      battle.arenaId = boss.arena;
      const bossFighter = buildFighter(boss.id, Math.max(5, baseLvl + boss.levelOffset), boss.stage, boss.mult, false);
      bossFighter.maxHp = Math.round(bossFighter.maxHp * 1.45);
      bossFighter.hp = bossFighter.maxHp;
      enemyTeam = [bossFighter];
    } else if (battle.mode === "gym") {
      const gym = GYMS.find((g) => g.id === battle.gymId) || GYMS[0];
      battle.arenaId = gym.arena;
      enemyTeam = gym.team.map((pid, i) =>
        buildFighter(pid, Math.max(2, baseLvl + gym.stage - 1), gym.stage, gym.mult, gym.stage === 4 && i === 0)
      );
    } else {
      // Quick 3v3 Battle!
      const enemyCount = Math.min(3, Math.max(2, playerTeam.length));
      const avgStage = Math.max(1, Math.round(playerTeam.reduce((a, p) => a + p.evoStage, 0) / playerTeam.length));
      const shuffled = [...allIds].sort(() => Math.random() - 0.5).slice(0, enemyCount);
      enemyTeam = shuffled.map((pid) => buildFighter(pid, baseLvl, avgStage, 0.96, Math.random() < 0.1));
    }

    const firstAliveIdx = Math.max(0, playerTeam.findIndex((p) => p.hp > 0));
    battle = {
      ...battle,
      active: true,
      busy: false,
      finished: false,
      winner: null,
      turn: 1,
      playerTeam,
      playerIdx: firstAliveIdx,
      enemyTeam,
      enemyIdx: 0,
      logs: [
        battle.mode === "boss"
          ? `👹 BOSS RAID! บอสโปเกมอน ${(POKEMON_BOSSES.find((b) => b.id === battle.bossId) || POKEMON_BOSSES[0]).name} ปรากฏตัว!! ชนะแล้วจับมาเล่นได้ทันที!`
          : battle.mode === "tower"
          ? `🗼 Battle Tower ชั้นที่ ${battle.towerFloor}! ศัตรู ${enemyTeam.length} ตัวปรากฏตัว!`
          : battle.mode === "gym"
          ? `🏅 ท้าชิง ${(GYMS.find((g) => g.id === battle.gymId) || GYMS[0]).name}!`
          : `⚔️ เริ่มศึกทีม ${playerTeam.length}v${enemyTeam.length}! กดสกิลหรือสลับตัวแก้ทางธาตุได้เลย!`
      ]
    };

    playSfx("flip");
    if (bgmEnabled) startBattleBgm();
    renderPetBattle();
  }

  function getActivePlayer() {
    return battle.playerTeam[battle.playerIdx];
  }

  function getActiveEnemy() {
    return battle.enemyTeam[battle.enemyIdx];
  }

  function spawnIronManUniqueVfx(moveId, targetSide) {
    const stage = document.getElementById("pb-arena-stage");
    if (!stage) return;
    stage.classList.remove("is-pb-shake", "is-pb-shake-hard");
    void stage.offsetWidth;
    stage.classList.add("is-pb-shake-hard");
    setTimeout(() => stage.classList.remove("is-pb-shake-hard"), 650);

    const el = document.createElement("div");
    el.className = `pb-im85-vfx is-${moveId} target-${targetSide}`;
    if (moveId === "im_repulsor") {
      el.innerHTML = `<div class="pb-im-laser is-l1"></div><div class="pb-im-laser is-l2"></div><div class="pb-im-ring"></div>`;
    } else if (moveId === "im_missiles") {
      el.innerHTML = `<span class="pb-im-mis m1">🚀</span><span class="pb-im-mis m2">🚀</span><span class="pb-im-mis m3">🚀</span><span class="pb-im-mis m4">💥</span><span class="pb-im-mis m5">🔥</span><span class="pb-im-mis m6">💥</span>`;
    } else if (moveId === "im_overclock") {
      el.innerHTML = `<div class="pb-im-hud-ring"></div><div class="pb-im-hud-txt">🤖 JARVIS: NANO-OVERCLOCK 500%</div>`;
    } else {
      el.innerHTML = `
        <div class="pb-im-snap-flash"></div>
        <div class="pb-im-stones"><span>🟣</span><span>🔵</span><span>🔴</span><span>🟠</span><span>🟢</span><span>🟡</span></div>
        <div class="pb-im-snap-banner">🫰⚡ I AM IRON MAN!!</div>
      `;
    }
    stage.appendChild(el);
    setTimeout(() => el.remove(), moveId === "im_snap" ? 1300 : 900);
  }

  function spawnDoomSignatureVfx(targetSide, isUlt = false) {
    const stage = document.getElementById("pb-arena-stage");
    if (!stage) return;

    stage.classList.remove("is-pb-shake", "is-pb-shake-hard");
    void stage.offsetWidth;
    stage.classList.add("is-pb-shake-hard");
    setTimeout(() => stage.classList.remove("is-pb-shake-hard"), 650);

    const layer = document.createElement("div");
    layer.className = `pb-doom-cinema ${isUlt ? "is-doom-ult" : ""} target-${targetSide}`;
    layer.innerHTML = `
      <div class="pb-doom-flash"></div>
      <div class="pb-doom-sigil">
        <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
          <circle cx="100" cy="100" r="88" fill="none" stroke="#4ade80" stroke-width="4" stroke-dasharray="14 6" />
          <circle cx="100" cy="100" r="68" fill="none" stroke="#fde047" stroke-width="3" />
          <polygon points="100,14 174,142 26,142" fill="none" stroke="#34d399" stroke-width="3.2" />
          <polygon points="100,186 26,58 174,58" fill="none" stroke="#fde047" stroke-width="3.2" />
          <circle cx="100" cy="100" r="24" fill="rgba(74,222,128,0.45)" stroke="#fff" stroke-width="2.5" />
        </svg>
      </div>
      <div class="pb-doom-bolt is-b1"></div>
      <div class="pb-doom-bolt is-b2"></div>
      ${isUlt ? `<div class="pb-doom-fracture"></div><div class="pb-doom-banner">👑💥 REALITY ERASURE!!</div>` : ""}
    `;
    stage.appendChild(layer);
    setTimeout(() => layer.remove(), isUlt ? 1150 : 880);
  }

  function spawnArenaVfx(vfxType, targetSide, isEpic = false) {
    const stage = document.getElementById("pb-arena-stage");
    if (!stage) return;

    // Trigger Arena Camera Shake + Impact Flash
    stage.classList.remove("is-pb-shake", "is-pb-shake-hard");
    void stage.offsetWidth;
    stage.classList.add(isEpic ? "is-pb-shake-hard" : "is-pb-shake");
    setTimeout(() => stage.classList.remove("is-pb-shake", "is-pb-shake-hard"), 480);

    if (vfxType !== "heal") {
      const flash = document.createElement("div");
      flash.className = `pb-epic-flash is-${vfxType} ${isEpic ? "is-mega-flash" : ""}`;
      stage.appendChild(flash);
      setTimeout(() => flash.remove(), 420);
    }

    const fx = document.createElement("div");
    fx.className = `pb-vfx pb-epic-vfx is-${vfxType} target-${targetSide} ${isEpic ? "is-epic-scale" : ""}`;
    if (vfxType === "slash") {
      fx.innerHTML = `
        <span class="pb-vfx-slash-line"></span>
        <span class="pb-vfx-slash-line is-s2"></span>
        <span class="pb-vfx-slash-line is-s3"></span>
        <span class="pb-epic-ring"></span>
        <span class="pb-epic-sparks"><i>✦</i><i>⚡</i><i>✨</i><i>💥</i><i>✦</i><i>✨</i></span>
      `;
    } else if (vfxType === "beam") {
      fx.innerHTML = `
        <span class="pb-vfx-beam-bar"></span>
        <span class="pb-vfx-beam-core"></span>
        <span class="pb-epic-ring is-beam-ring"></span>
        <span class="pb-epic-sparks"><i>⚡</i><i>✨</i><i>💥</i><i>🌟</i></span>
      `;
    } else if (vfxType === "meteor") {
      fx.innerHTML = `
        <span class="pb-epic-meteor is-m1">☄️</span>
        <span class="pb-epic-meteor is-m2">🔥</span>
        <span class="pb-epic-meteor is-m3">☄️</span>
        <span class="pb-epic-ring is-fire-ring"></span>
        <span class="pb-epic-sparks"><i>💥</i><i>🔥</i><i>🌟</i><i>✨</i></span>
      `;
    } else if (vfxType === "heal") {
      fx.innerHTML = `
        <span class="pb-epic-heal-pillar"></span>
        <span class="pb-epic-sparks is-heal-sparks"><i>💖</i><i>✨</i><i>💚</i><i>🌟</i><i>💖</i></span>
      `;
    } else if (vfxType === "void") {
      fx.innerHTML = `
        <span class="pb-vfx-void-ring"></span>
        <span class="pb-vfx-void-ring is-v2"></span>
        <span class="pb-epic-sparks"><i>🕳️</i><i>🟣</i><i>⚡</i><i>✨</i></span>
      `;
    }
    stage.appendChild(fx);
    setTimeout(() => fx.remove(), 820);
  }

  function spawnFloatText(side, text, cls = "is-dmg") {
    const slot = document.getElementById(side === "player" ? "pb-player-slot" : "pb-enemy-slot");
    if (!slot) return;
    const el = document.createElement("span");
    el.className = `pb-float-num ${cls}`;
    el.textContent = text;
    slot.appendChild(el);
    setTimeout(() => el.remove(), 950);
  }

  function pulseSlotAnim(side, animClass) {
    const slot = document.getElementById(side === "player" ? "pb-player-slot" : "pb-enemy-slot");
    if (!slot) return;
    slot.classList.remove("is-lunge-right", "is-lunge-left", "is-hurt", "is-heal-pop");
    void slot.offsetWidth;
    slot.classList.add(animClass);
    setTimeout(() => slot.classList.remove(animClass), 460);
  }

  function applyEndOfTurnBurn(fighter, side) {
    if (!fighter || fighter.hp <= 0 || fighter.status !== "burn") return;
    const burnDmg = Math.max(10, Math.round(fighter.maxHp * 0.08));
    fighter.hp = Math.max(0, fighter.hp - burnDmg);
    spawnFloatText(side, `🔥 -${burnDmg}`, "is-dmg");
    battle.logs = [`🔥 ${fighter.name} โดนไฟเผา -${burnDmg} HP!`, ...battle.logs].slice(0, 7);
  }

  function spawnUltCutIn(fighter, move) {
    const stage = document.getElementById("pb-arena-stage");
    if (!stage || !fighter || !move) return;
    const el = document.createElement("div");
    el.className = "pb-ult-cutin";
    el.innerHTML = `
      <div class="pb-ult-cutin-inner">
        <div class="pb-ult-cutin-art">${window.MyHavenPetSvg?.renderPetSvg(fighter.petId, fighter.acc, fighter.evoStage, fighter.isShiny) || ""}</div>
        <div class="pb-ult-cutin-text">
          <span>⚡ ULTIMATE MOVE!</span>
          <strong>${move.icon} ${escapeHtml(move.name)}</strong>
        </div>
      </div>
    `;
    stage.appendChild(el);
    setTimeout(() => el.remove(), 950);
  }

  function executeMove(attackerSide, move) {
    const atkF = attackerSide === "player" ? getActivePlayer() : getActiveEnemy();
    const defF = attackerSide === "player" ? getActiveEnemy() : getActivePlayer();
    const defSide = attackerSide === "player" ? "enemy" : "player";

    if (!atkF || !defF) return;

    if (move.isUlt) {
      spawnUltCutIn(atkF, move);
    }

    // Check Stun / Freeze skip turn
    if (atkF.status === "stun" || atkF.status === "freeze") {
      const stIcon = atkF.status === "freeze" ? "❄️ แช่แข็ง" : "⚡ ช็อตมึน";
      atkF.status = null;
      spawnFloatText(attackerSide, stIcon, "is-dmg");
      battle.logs = [`${stIcon}! ${atkF.name} ขยับไม่ได้ในเทิร์นนี้!`, ...battle.logs].slice(0, 7);
      return;
    }

    if (move.spCost) atkF.sp = Math.max(0, atkF.sp - move.spCost);
    else if (move.spGain) atkF.sp = Math.min(100, atkF.sp + move.spGain);

    if (move.healPct && !move.power) {
      const healAmt = Math.round(atkF.maxHp * move.healPct);
      atkF.hp = Math.min(atkF.maxHp, atkF.hp + healAmt);
      if (move.buffAtk) atkF.atkBuff = true;
      if (move.buffDef) atkF.defBuff = true;
      pulseSlotAnim(attackerSide, "is-heal-pop");
      spawnArenaVfx("heal", attackerSide);
      spawnFloatText(attackerSide, `+${healAmt} HP`, "is-heal");
      playSfx("guard");
      battle.logs = [`${move.icon} ${atkF.name} ใช้ ${move.name} ฟื้น +${healAmt} HP!`, ...battle.logs].slice(0, 7);
      return;
    }

    const atkType = PET_SKILLS[atkF.petId]?.typeKey || "fairy";
    const defType = PET_SKILLS[defF.petId]?.typeKey || "fairy";
    const typeMult = getTypeMultiplier(atkType, defType);
    const relicAtk = battle.mode === "tower" && attackerSide === "player" ? 1 + (battle.towerRelics.atkPct || 0) / 100 : 1;
    const relicDef = battle.mode === "tower" && defSide === "player" ? 1 + (battle.towerRelics.defPct || 0) / 100 : 1;
    const relicCrit = battle.mode === "tower" && attackerSide === "player" ? (battle.towerRelics.critPct || 0) / 100 : 0;
    const relicVamp = battle.mode === "tower" && attackerSide === "player" ? (battle.towerRelics.lifestealPct || 0) / 100 : 0;
    const atkVal = atkF.atk * relicAtk * (atkF.atkBuff ? 1.3 : 1.0);
    const defMit = defF.defBuff ? 0.65 : 1.0;
    const isCrit = atkF.critGuaranteed || Math.random() < 0.16 + relicCrit + (move.critBonus || 0) + (move.isUlt ? 0.25 : 0);
    const variance = 0.92 + Math.random() * 0.16;
    const rawDmg = Math.max(18, (atkVal * (move.power || 1) - defF.def * relicDef * 0.32) * defMit * typeMult * variance);
    const finalDmg = Math.max(14, Math.round(rawDmg * (isCrit ? 1.55 : 1.0)));

    defF.hp = Math.max(0, defF.hp - finalDmg);
    defF.defBuff = false;
    atkF.atkBuff = false;
    atkF.critGuaranteed = false;

    let statusNote = "";
    if (move.status && defF.hp > 0 && Math.random() < (move.statusChance || 0.35)) {
      defF.status = move.status;
      statusNote = move.status === "burn" ? " · ติด 🔥Burn!" : move.status === "freeze" ? " · ติด ❄️Freeze!" : " · ติด ⚡Stun!";
    }

    pulseSlotAnim(attackerSide, attackerSide === "player" ? "is-lunge-right" : "is-lunge-left");
    setTimeout(() => {
      pulseSlotAnim(defSide, "is-hurt");
      if (atkF.petId === "iron-man-infinity") {
        spawnIronManUniqueVfx(move.id, defSide);
      } else if (["god-emperor-doom", "cosmic-spider-man", "apex-cap", "apex-thor", "apex-wanda"].includes(atkF.petId) && (atkF.transformed || atkF.evoStage >= 2)) {
        spawnDoomSignatureVfx(defSide, Boolean(move.isUlt));
      } else {
        spawnArenaVfx(move.vfx || "slash", defSide, Boolean(move.isUlt || isCrit || typeMult > 1));
      }
      const effLabel = typeMult > 1 ? " SUPER!" : typeMult < 1 ? " (ต้าน)" : "";
      spawnFloatText(
        defSide,
        isCrit ? `💥 -${finalDmg} CRIT!${effLabel}` : `-${finalDmg}${effLabel}`,
        isCrit || typeMult > 1 ? "is-crit" : "is-dmg"
      );
    }, 130);

    const totalLifesteal = (move.lifesteal || 0) + relicVamp;
    if (totalLifesteal > 0) {
      const drain = Math.max(8, Math.round(finalDmg * totalLifesteal));
      atkF.hp = Math.min(atkF.maxHp, atkF.hp + drain);
      setTimeout(() => spawnFloatText(attackerSide, `+${drain}`, "is-heal"), 220);
    }

    playSfx(move.isUlt || isCrit || typeMult > 1 ? "crit" : "hit");
    const effLog = typeMult > 1 ? " [⚡ SUPER EFFECTIVE ×1.5!]" : typeMult < 1 ? " [🛡️ แพ้ทาง ×0.75]" : "";
    battle.logs = [`${move.icon} ${atkF.name} ใช้ ${move.name} ดาเมจ ${finalDmg}${isCrit ? " 💥CRIT" : ""}${effLog}${statusNote}`, ...battle.logs].slice(0, 7);
  }

  function handleEnemyTurn() {
    const enemy = getActiveEnemy();
    const player = getActivePlayer();
    if (!enemy || !player || enemy.hp <= 0) return;

    const eSet = PET_SKILLS[enemy.petId] || PET_SKILLS["mochi-cat"];
    let eMove = eSet.moves[0];
    if (enemy.sp >= 100 && Math.random() < 0.85) eMove = eSet.moves[3];
    else if (enemy.hp < enemy.maxHp * 0.4 && Math.random() < 0.42) eMove = eSet.moves[2];
    else eMove = Math.random() < 0.58 ? eSet.moves[1] : eSet.moves[0];

    executeMove("enemy", eMove);
    applyEndOfTurnBurn(player, "player");
    updateHudQuick();

    if (player.hp <= 0) {
      const nextAlive = battle.playerTeam.findIndex((p) => p.hp > 0);
      if (nextAlive >= 0) {
        battle.playerIdx = nextAlive;
        battle.logs = [`🔄 ${battle.playerTeam[nextAlive].name} ลงสนามแทน!`, ...battle.logs].slice(0, 7);
        setTimeout(() => {
          battle.busy = false;
          renderPetBattle();
        }, 620);
      } else {
        setTimeout(() => finishBattle("enemy"), 620);
      }
      return;
    }

    battle.turn += 1;
    setTimeout(() => {
      battle.busy = false;
      renderPetBattle();
      if (battle.autoBattle && !battle.finished) {
        setTimeout(runAutoBattleStep, 420);
      }
    }, 520);
  }

  function runAutoBattleStep() {
    if (!battle.autoBattle || battle.busy || battle.finished || !battle.active) return;
    const p = getActivePlayer();
    if (!p) return;
    const pSet = PET_SKILLS[p.petId] || PET_SKILLS["mochi-cat"];
    let pick = pSet.moves[0];
    if (p.sp >= 100) pick = pSet.moves[3];
    else if (p.hp < p.maxHp * 0.35) pick = pSet.moves[2];
    else pick = Math.random() < 0.65 ? pSet.moves[1] : pSet.moves[0];
    handlePlayerMove(pick.id);
  }

  function handlePlayerMove(moveId) {
    if (!battle.active || battle.busy || battle.finished) return;
    const p = getActivePlayer();
    const e = getActiveEnemy();
    if (!p || !e) return;

    const skillSet = PET_SKILLS[p.petId] || PET_SKILLS["mochi-cat"];
    const move = skillSet.moves.find((m) => m.id === moveId);
    if (!move) return;
    if (move.spCost && p.sp < move.spCost) {
      toast(`SP ยังไม่เต็ม (${p.sp}/100%)`, "warn");
      return;
    }

    battle.busy = true;
    executeMove("player", move);
    applyEndOfTurnBurn(e, "enemy");
    updateHudQuick();

    if (e.hp <= 0) {
      const nextE = battle.enemyTeam.findIndex((x) => x.hp > 0);
      if (nextE >= 0) {
        battle.enemyIdx = nextE;
        battle.logs = [`⚠️ ศัตรูส่ง ${battle.enemyTeam[nextE].name} ลงสนาม!`, ...battle.logs].slice(0, 7);
        setTimeout(() => {
          battle.busy = false;
          renderPetBattle();
        }, 650);
      } else {
        setTimeout(() => finishBattle("player"), 620);
      }
      return;
    }

    setTimeout(handleEnemyTurn, 760);
  }

  const APEX_TRANSFORM_META = {
    "god-emperor-doom": { name: "God Emperor Doom", label: "GOD EMPEROR DOOM", icon: "👑" },
    "cosmic-spider-man": { name: "Cosmic Spider-Man", label: "COSMIC SPIDER-MAN", icon: "🕷️" },
    "apex-cap": { name: "Worthy Captain America", label: "WORTHY CAPTAIN AMERICA", icon: "🛡️" },
    "apex-thor": { name: "Rune King Thor", label: "RUNE KING THOR", icon: "⚡" },
    "apex-wanda": { name: "Chaos Nexus Scarlet Witch", label: "CHAOS NEXUS SCARLET WITCH", icon: "🔮" }
  };

  function transformGodDoom() {
    if (!battle.active || battle.busy || battle.finished) return;
    const p = getActivePlayer();
    const meta = p ? APEX_TRANSFORM_META[p.petId] : null;
    if (!p || !meta || p.transformed) return;

    p.transformed = true;
    p.evoStage = 2;
    p.name = meta.name;
    p.isShiny = true;
    p.atk = Math.round(p.atk * 1.45);
    p.def = Math.round(p.def * 1.45);
    const hpBonus = Math.round(p.maxHp * 0.3);
    p.maxHp += hpBonus;
    p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.4));
    p.sp = Math.min(100, p.sp + 50);
    p.atkBuff = true;
    p.defBuff = true;
    p.status = null;

    playSfx("win");
    toast(`${meta.icon}⚡ แปลงร่างเป็น ${meta.label}! (+45% ATK/DEF · +40% HP · +50% SP)`, "success");
    battle.logs = [`${meta.icon}⚡ แปลงร่างเป็น ${meta.label}!! (+45% ATK/DEF · +30% MaxHP · +50% SP)`, ...battle.logs].slice(0, 7);
    renderPetBattle();

    spawnUltCutIn(p, { icon: meta.icon, name: `ASCENSION: ${meta.label}!` });
    spawnDoomSignatureVfx("player", true);
    const stage = document.getElementById("pb-arena-stage");
    if (stage) {
      const asc = document.createElement("div");
      asc.className = "pb-ascension-vfx";
      asc.innerHTML = `
        <div class="pb-asc-pillar"></div>
        <div class="pb-asc-ring is-r1"></div>
        <div class="pb-asc-ring is-r2"></div>
        <div class="pb-asc-text">${meta.icon}⚡ ${meta.label} ASCENSION!!</div>
      `;
      stage.appendChild(asc);
      setTimeout(() => asc.remove(), 1250);
    }
    spawnFloatText("player", `${meta.icon} APEX FORM! +45% STATS!`, "is-crit");
  }

  function switchPlayerPet(newIdx) {
    if (battle.busy || battle.finished) return;
    if (newIdx === battle.playerIdx) return;
    const target = battle.playerTeam[newIdx];
    if (!target || target.hp <= 0) return;

    battle.playerIdx = newIdx;
    battle.logs = [`🔄 สลับตัว! ส่ง ${target.name} ลงสนาม!`, ...battle.logs].slice(0, 7);
    playSfx("flip");
    renderPetBattle();
  }

  function useBattleItem(itemId) {
    if (battle.busy || battle.finished) return;
    const item = BATTLE_ITEMS.find((x) => x.id === itemId);
    const p = getActivePlayer();
    if (!item || !p || p.hp <= 0) return;
    if (!window.MyHavenGacha?.spendStardust?.(item.cost, `ใช้ไอเทม ${item.name}`, { silent: true })) return;

    if (item.id === "potion") {
      const heal = Math.round(p.maxHp * 0.5);
      p.hp = Math.min(p.maxHp, p.hp + heal);
      p.status = null;
      pulseSlotAnim("player", "is-heal-pop");
      spawnArenaVfx("heal", "player");
      spawnFloatText("player", `+${heal} HP`, "is-heal");
      battle.logs = [`🧪 ใช้ Super Potion! ฟื้น +${heal} HP และล้างสถานะผิดปกติ!`, ...battle.logs].slice(0, 7);
    } else if (item.id === "elixir") {
      p.sp = 100;
      pulseSlotAnim("player", "is-heal-pop");
      spawnFloatText("player", "⚡ SP 100%!", "is-crit");
      battle.logs = [`⚡ ใช้ SP Elixir! เกจท่าไม้ตายเต็ม 100% พร้อมปล่อย!`, ...battle.logs].slice(0, 7);
    } else if (item.id === "candy") {
      p.critGuaranteed = true;
      p.atkBuff = true;
      pulseSlotAnim("player", "is-heal-pop");
      spawnFloatText("player", "💥 CRIT READY!", "is-crit");
      battle.logs = [`💥 ใช้ Crit Candy! โจมตีครั้งถัดไปการันตี CRIT + ATK+30%!`, ...battle.logs].slice(0, 7);
    }
    playSfx("streak");
    renderPetBattle();
  }

  function finishBattle(winnerSide) {
    battle.finished = true;
    battle.busy = false;
    battle.winner = winnerSide;

    if (winnerSide === "player") {
      stats.wins += 1;
      stats.streak += 1;
      stats.bestStreak = Math.max(stats.bestStreak, stats.streak);

      if (battle.mode === "tower") {
        const fl = battle.towerFloor;
        stats.bestTowerFloor = Math.max(stats.bestTowerFloor || 0, fl);
        const dust = 30 + fl * 12;
        const tokens = fl % 10 === 0 ? 3 : fl % 5 === 0 ? 2 : fl % 2 === 0 ? 1 : 0;
        window.MyHavenPetRoom?.grantBattleExp?.(35 + fl * 8);
        if (tokens > 0) window.MyHavenGacha?.earnArcadeReward?.(tokens, dust, `Battle Tower ชั้น ${fl}`);
        else window.MyHavenGacha?.addStardust?.(dust, `🗼 ผ่าน Battle Tower ชั้น ${fl}`, { sfx: "SR" });

        // Check Milestone First-Clear Bonus
        const ms = TOWER_MILESTONES.find((m) => m.floor === fl);
        let msNote = "";
        if (ms && !stats.towerMilestonesClaimed.includes(fl)) {
          stats.towerMilestonesClaimed.push(fl);
          window.MyHavenPetRoom?.grantBattleExp?.(ms.exp);
          window.MyHavenGacha?.earnArcadeReward?.(ms.tokens, ms.dust, `🏆 Milestone ${ms.title}!`);
          toast(`🏆 ปลดล็อก Milestone ชั้น ${fl}! รับโบนัส +${ms.tokens} ✦ · +${ms.dust} ✧`, "success");
          msNote = ` · 🎁 โบนัส Milestone +${ms.tokens}✦ +${ms.dust}✧!`;
        }

        // Heal 25% HP between tower floors
        battle.playerTeam.forEach((p) => {
          if (p.hp > 0) p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.25));
          p.status = null;
        });

        // Roll 3 random Tower Relics to choose from!
        battle.towerRelicChoices = [...TOWER_RELICS].sort(() => Math.random() - 0.5).slice(0, 3);
        battle.logs = [`🏆 ผ่านหอคอยชั้น ${fl}! ทีมฟื้น 25% HP · รับ +${dust} ✧${tokens ? ` · +${tokens} ✦` : ""}${msNote}`, ...battle.logs].slice(0, 7);

        if (battle.autoBattle && battle.towerAutoClimb) {
          setTimeout(() => {
            if (battle.mode !== "tower" || !battle.finished || battle.winner !== "player" || !battle.towerAutoClimb) return;
            const lowHp = battle.playerTeam.some((p) => p.hp < p.maxHp * 0.55);
            const healChoice = battle.towerRelicChoices.find((r) => r.id === "heal");
            const picked = (lowHp && healChoice) ? healChoice : battle.towerRelicChoices[0];
            if (picked) pickTowerRelicAndClimb(picked.id);
          }, 950);
        }
      } else if (battle.mode === "boss") {
        const boss = POKEMON_BOSSES.find((b) => b.id === battle.bossId) || POKEMON_BOSSES[0];
        const firstClear = !stats.defeatedBosses.includes(boss.id);
        if (firstClear) stats.defeatedBosses.push(boss.id);
        window.MyHavenPetRoom?.grantBattleExp?.(100);
        window.MyHavenGacha?.earnArcadeReward?.(boss.tokens, boss.dust, `จับบอส ${boss.name}!`);
        window.MyHavenPetRoom?.unlockBossPet?.(boss.id);
        battle.logs = [
          `👹🏆 พิชิตบอส ${boss.name} สำเร็จ! ${firstClear ? `จับ ${boss.name} เข้า Hero Base แล้ว!` : `รับรางวัล +${boss.dust} ✧ · +${boss.tokens} ✦`}`,
          ...battle.logs
        ].slice(0, 7);
      } else if (battle.mode === "gym") {
        const gym = GYMS.find((g) => g.id === battle.gymId) || GYMS[0];
        const firstBadge = !stats.badges.includes(gym.id);
        if (firstBadge) stats.badges.push(gym.id);
        window.MyHavenPetRoom?.grantBattleExp?.(60 + gym.stage * 20);
        window.MyHavenGacha?.earnArcadeReward?.(gym.tokens, gym.dust, `${gym.name} Badge ${gym.badge}`);
        battle.logs = [
          `🏅 ชนะ ${gym.name}! ${firstBadge ? `ได้รับเข็มกลัด ${gym.badge} ใหม่!` : "ชนะซ้ำรับรางวัลเต็ม!"} (+${gym.dust} ✧ · +${gym.tokens} ✦)`,
          ...battle.logs
        ].slice(0, 7);
      } else {
        const dust = 45 + Math.min(35, (stats.streak - 1) * 5);
        window.MyHavenPetRoom?.grantBattleExp?.(50);
        window.MyHavenGacha?.earnArcadeReward?.(1, dust, "3v3 Hero Battle");
        battle.logs = [`🏆 ชัยชนะ 3v3! รับ +50 Pet EXP · +${dust} ✧ · +1 ✦`, ...battle.logs].slice(0, 7);
      }
      playSfx("win");
    } else {
      stats.losses += 1;
      stats.streak = 0;
      window.MyHavenPetRoom?.grantBattleExp?.(15);
      battle.logs = [`💥 ทีมพ่ายแพ้! รับปลอบใจ +15 Pet EXP — ลองใช้ไอเทมหรือวิวัฒนาการแล้วลุยใหม่!`, ...battle.logs].slice(0, 7);
      playSfx("lose");
    }

    storage.set(BATTLE_STATS_KEY, stats);
    renderPetBattle();
  }

  function updateHudQuick() {
    const p = getActivePlayer();
    const e = getActiveEnemy();
    if (!p || !e) return;
    const pPct = Math.max(0, Math.round((p.hp / p.maxHp) * 100));
    const ePct = Math.max(0, Math.round((e.hp / e.maxHp) * 100));
    const setFill = (id, pct) => {
      const el = document.getElementById(id);
      if (el) {
        el.style.width = `${pct}%`;
        el.dataset.tone = pct <= 25 ? "low" : pct <= 55 ? "mid" : "high";
      }
    };
    setFill("pb-p-hp-fill", pPct);
    setFill("pb-e-hp-fill", ePct);
    const pTxt = document.getElementById("pb-p-hp-txt");
    const eTxt = document.getElementById("pb-e-hp-txt");
    if (pTxt) pTxt.textContent = `${p.hp} / ${p.maxHp}`;
    if (eTxt) eTxt.textContent = `${e.hp} / ${e.maxHp}`;
    const pSp = document.getElementById("pb-p-sp-fill");
    const eSp = document.getElementById("pb-e-sp-fill");
    if (pSp) pSp.style.width = `${p.sp}%`;
    if (eSp) eSp.style.width = `${e.sp}%`;
    const logBox = document.getElementById("pb-log-box");
    if (logBox) logBox.innerHTML = battle.logs.map((l) => `<div class="cg-log-line">• ${escapeHtml(l)}</div>`).join("");
    const liveAnn = document.getElementById("pb-live-announcer");
    if (liveAnn && battle.logs[0]) liveAnn.textContent = battle.logs[0];
  }

  function pickTowerRelicAndClimb(relicId) {
    const relic = TOWER_RELICS.find((r) => r.id === relicId);
    if (relic) {
      relic.apply(battle.playerTeam, battle.towerRelics);
      toast(`✨ รับพร: ${relic.icon} ${relic.name}!`, "success");
    }
    battle.towerFloor += 1;
    startBattle("tower", true);
    if (battle.autoBattle) {
      setTimeout(runAutoBattleStep, 520);
    }
  }

  function renderTeamBalls(team, activeIdx) {
    return team
      .map(
        (m, i) =>
          `<span class="pb-ball-dot ${m.hp <= 0 ? "is-fainted" : i === activeIdx ? "is-active-ball" : "is-alive"}" title="${escapeHtml(m.name)}"></span>`
      )
      .join("");
  }

  function renderArenaSceneSvg(arenaId) {
    if (arenaId === "cyber") {
      return `
        <svg class="pb-scene-svg" viewBox="0 0 800 380" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="cySky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#05081a" />
              <stop offset="55%" stop-color="#1e1145" />
              <stop offset="100%" stop-color="#4c1d95" />
            </linearGradient>
            <linearGradient id="cySun" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#fde047" />
              <stop offset="50%" stop-color="#ec4899" />
              <stop offset="100%" stop-color="#7c3aed" />
            </linearGradient>
          </defs>
          <rect width="800" height="380" fill="url(#cySky)" />
          <!-- Giant Synthwave Neon Sun -->
          <circle cx="400" cy="175" r="78" fill="url(#cySun)" opacity="0.88" />
          <g fill="#1e1145" opacity="0.55">
            <rect x="310" y="182" width="180" height="4" />
            <rect x="310" y="194" width="180" height="6" />
            <rect x="310" y="208" width="180" height="8" />
          </g>
          <!-- Neon City Skyline -->
          <g fill="#090d24" stroke="#22d3ee" stroke-width="1.2" opacity="0.92">
            <rect x="18" y="110" width="54" height="125" /><rect x="82" y="84" width="46" height="151" />
            <rect x="140" y="132" width="60" height="103" /><rect x="215" y="150" width="42" height="85" />
            <rect x="542" y="144" width="48" height="91" /><rect x="602" y="112" width="58" height="123" />
            <rect x="674" y="76" width="50" height="159" /><rect x="736" y="118" width="50" height="117" />
          </g>
          <!-- Glowing Laser Floor Grid -->
          <rect x="0" y="232" width="800" height="148" fill="#0b0920" />
          <g stroke="#22d3ee" stroke-width="1.3" opacity="0.38">
            <line x1="0" y1="232" x2="800" y2="232" stroke="#e879f9" stroke-width="2.5" />
            <line x1="0" y1="254" x2="800" y2="254" /><line x1="0" y1="284" x2="800" y2="284" /><line x1="0" y1="322" x2="800" y2="322" />
            <line x1="400" y1="232" x2="400" y2="380" /><line x1="340" y1="232" x2="180" y2="380" /><line x1="460" y1="232" x2="620" y2="380" />
            <line x1="270" y1="232" x2="-40" y2="380" /><line x1="530" y1="232" x2="840" y2="380" />
          </g>
          <ellipse cx="400" cy="306" rx="280" ry="44" fill="none" stroke="#e879f9" stroke-width="2" opacity="0.45" />
        </svg>
      `;
    }
    if (arenaId === "starlight") {
      return `
        <svg class="pb-scene-svg" viewBox="0 0 800 380" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="stSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#060818" />
              <stop offset="55%" stop-color="#1e1042" />
              <stop offset="100%" stop-color="#3b0764" />
            </linearGradient>
            <radialGradient id="stNeb" cx="50%" cy="35%" r="55%">
              <stop offset="0%" stop-color="rgba(192,132,252,0.45)" />
              <stop offset="50%" stop-color="rgba(56,189,248,0.22)" />
              <stop offset="100%" stop-color="transparent" />
            </radialGradient>
          </defs>
          <rect width="800" height="380" fill="url(#stSky)" />
          <rect width="800" height="380" fill="url(#stNeb)" />
          <!-- Crescent Moon & Twinkling Stars -->
          <circle cx="620" cy="78" r="36" fill="#fef08a" opacity="0.92" />
          <circle cx="634" cy="70" r="32" fill="#140c30" />
          <g fill="#ffffff" opacity="0.88">
            <circle cx="90" cy="48" r="2.2" /><circle cx="170" cy="92" r="1.6" /><circle cx="280" cy="42" r="2.4" />
            <circle cx="430" cy="64" r="1.8" /><circle cx="510" cy="34" r="2.5" /><circle cx="710" cy="112" r="2" />
          </g>
          <!-- Shooting Star -->
          <line x1="210" y1="54" x2="320" y2="96" stroke="#fde047" stroke-width="2.2" stroke-linecap="round" opacity="0.8" />
          <!-- Floating Crystal Pillars -->
          <polygon points="88,195 104,126 122,195 104,225" fill="#67e8f9" opacity="0.45" />
          <polygon points="688,185 708,112 728,185 708,215" fill="#c084fc" opacity="0.45" />
          <!-- Crystal Observatory Floor + Arcane Magic Circle -->
          <path d="M0 234 Q400 214 800 234 L800 380 L0 380 Z" fill="#170d33" />
          <ellipse cx="400" cy="306" rx="295" ry="52" fill="none" stroke="#fde047" stroke-width="2.2" stroke-dasharray="12 6" opacity="0.55" />
          <ellipse cx="400" cy="306" rx="210" ry="34" fill="none" stroke="#38bdf8" stroke-width="1.8" opacity="0.5" />
        </svg>
      `;
    }
    if (arenaId === "sunset") {
      return `
        <svg class="pb-scene-svg" viewBox="0 0 800 380" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="suSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#f43f5e" />
              <stop offset="45%" stop-color="#fb923c" />
              <stop offset="100%" stop-color="#fde047" />
            </linearGradient>
            <linearGradient id="suSea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#0284c7" />
              <stop offset="100%" stop-color="#38bdf8" />
            </linearGradient>
          </defs>
          <rect width="800" height="220" fill="url(#suSky)" />
          <circle cx="400" cy="186" r="64" fill="#fef9c3" opacity="0.92" />
          <!-- Ocean & Sun Reflection -->
          <rect x="0" y="196" width="800" height="68" fill="url(#suSea)" />
          <ellipse cx="400" cy="222" rx="96" ry="12" fill="#fde047" opacity="0.55" />
          <ellipse cx="400" cy="242" rx="145" ry="8" fill="#fef08a" opacity="0.38" />
          <!-- Golden Sand Beach -->
          <path d="M0 256 Q400 238 800 256 L800 380 L0 380 Z" fill="#fcd34d" />
          <path d="M0 264 Q400 248 800 264 L800 380 L0 380 Z" fill="#f59e0b" opacity="0.35" />
          <!-- Silhouette Palm Trees -->
          <path d="M36 270 Q54 190 66 120" fill="none" stroke="#451a03" stroke-width="10" stroke-linecap="round" />
          <path d="M66 120 Q20 104 6 134 M66 120 Q34 86 14 96 M66 120 Q106 94 128 122 M66 120 Q96 116 116 148" fill="none" stroke="#451a03" stroke-width="7" stroke-linecap="round" />
          <path d="M764 270 Q746 190 734 120" fill="none" stroke="#451a03" stroke-width="10" stroke-linecap="round" />
          <path d="M734 120 Q780 104 794 134 M734 120 Q766 86 786 96 M734 120 Q694 94 672 122" fill="none" stroke="#451a03" stroke-width="7" stroke-linecap="round" />
        </svg>
      `;
    }
    // Default: Sakura Shrine (Mt Fuji + Crimson Torii Gate + Blooming Cherry Blossoms!)
    return `
      <svg class="pb-scene-svg" viewBox="0 0 800 380" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="skSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#f472b6" />
            <stop offset="48%" stop-color="#fbcfe8" />
            <stop offset="100%" stop-color="#fef3c7" />
          </linearGradient>
          <linearGradient id="skGround" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#86efac" />
            <stop offset="100%" stop-color="#15803d" />
          </linearGradient>
        </defs>
        <rect width="800" height="250" fill="url(#skSky)" />
        <circle cx="400" cy="136" r="56" fill="#fffbeb" opacity="0.88" />
        <!-- Misty Distant Mt Fuji -->
        <path d="M180 236 L370 118 L430 118 L620 236 Z" fill="#a855f7" opacity="0.32" />
        <path d="M352 130 L370 118 L430 118 L448 130 L424 140 L400 132 L376 140 Z" fill="#ffffff" opacity="0.85" />
        <!-- Crimson Torii Gate -->
        <g fill="#dc2626" stroke="#991b1b" stroke-width="2" opacity="0.9">
          <rect x="334" y="156" width="132" height="10" rx="4" />
          <rect x="346" y="176" width="108" height="8" rx="3" />
          <rect x="358" y="164" width="11" height="76" />
          <rect x="431" y="164" width="11" height="76" />
        </g>
        <!-- Rolling Shrine Grass & Stone Courtyard -->
        <path d="M0 234 Q400 212 800 234 L800 380 L0 380 Z" fill="url(#skGround)" />
        <ellipse cx="400" cy="308" rx="320" ry="56" fill="#fef3c7" opacity="0.38" />
        <!-- Blooming Sakura Canopies in Corners -->
        <g fill="#f9a8d4" opacity="0.92">
          <circle cx="34" cy="28" r="58" /><circle cx="102" cy="16" r="46" /><circle cx="16" cy="86" r="40" />
          <circle cx="766" cy="28" r="58" /><circle cx="698" cy="16" r="46" /><circle cx="784" cy="86" r="40" />
        </g>
        <g fill="#fdf2f8" opacity="0.85">
          <circle cx="120" cy="110" r="4" /><circle cx="240" cy="148" r="3.5" /><circle cx="560" cy="134" r="4" /><circle cx="670" cy="118" r="3.5" />
        </g>
      </svg>
    `;
  }

  function renderPetBattle() {
    const host = document.getElementById("pet-battle-root");
    if (!host) return;
    if (!battle.active || !battle.playerTeam.length || !battle.enemyTeam.length) {
      startBattle("quick", false);
      return;
    }

    const p = getActivePlayer();
    const e = getActiveEnemy();
    const pPct = Math.max(0, Math.round((p.hp / p.maxHp) * 100));
    const ePct = Math.max(0, Math.round((e.hp / e.maxHp) * 100));
    const pSkills = PET_SKILLS[p.petId] || PET_SKILLS["mochi-cat"];
    const eSkills = PET_SKILLS[e.petId] || PET_SKILLS["mochi-cat"];
    const typeAdv = getTypeMultiplier(pSkills.typeKey, eSkills.typeKey);
    const bal = window.MyHavenGacha?.getStardust?.() ?? 0;
    const stBadge = (st) => (st === "burn" ? "🔥Burn" : st === "freeze" ? "❄️Freeze" : st === "stun" ? "⚡Stun" : "");
    const supremeIds = ["solar-phoenix", "celestial-qilin", "abyssal-fenrir", "astral-leviathan", "pikachu", "goku", "luffy", "naruto", "doctor-doom", "iron-man", "thor", "spider-man"];

    host.innerHTML = `
      <article class="bento-card pb-v2-shell">
        <!-- Unified Sleek Header -->
        <div class="pb-v2-topbar">
          <div class="pb-v2-modes" role="tablist">
            <button type="button" class="pb-mode-tab ${battle.mode === "quick" ? "is-active" : ""}" data-pb-mode="quick">⚔️ 3v3 Battle</button>
            <button type="button" class="pb-mode-tab ${battle.mode === "boss" ? "is-active" : ""}" data-pb-mode="boss">👹 Boss Raid (${stats.defeatedBosses.length}/${POKEMON_BOSSES.length})</button>
            <button type="button" class="pb-mode-tab ${battle.mode === "tower" ? "is-active" : ""}" data-pb-mode="tower">🗼 Tower (${stats.bestTowerFloor || 0}F)</button>
            <button type="button" class="pb-mode-tab ${battle.mode === "gym" ? "is-active" : ""}" data-pb-mode="gym">🏅 8 Gyms (${stats.badges.length}/8)</button>
          </div>

          <div class="pb-v2-tools">
            <select id="pb-arena-select" class="pill-select pb-arena-select" aria-label="เลือกฉากสนาม">
              ${ARENAS.map((a) => `<option value="${a.id}" ${battle.arenaId === a.id ? "selected" : ""}>${a.name}</option>`).join("")}
            </select>
            <button type="button" class="pill-chip ${showSquadPicker ? "is-active" : ""}" id="pb-squad-toggle">👥 จัดทีม (${Math.min(3, savedSquadIds.length || battle.playerTeam.length)}/3)</button>
            <button type="button" class="pill-chip ${battle.autoBattle ? "is-active" : ""}" id="pb-auto-toggle">${battle.autoBattle ? "🤖 Auto: ON" : "🤖 Auto"}</button>
            <button type="button" class="pill-chip ${bgmEnabled ? "is-active" : ""}" id="pb-bgm-toggle">${bgmEnabled ? "🔊 BGM" : "🔇 BGM"}</button>
            <span class="cg-dust-wallet-pill">✧ ${bal.toLocaleString()}</span>
          </div>
        </div>

        <!-- Inline 3v3 Squad Builder Panel -->
        ${
          showSquadPicker
            ? (() => {
                const raw = storage.get("myhaven_pet_room_state_v1", {}) || {};
                const unlocked = window.MyHavenPetRoom?.getUnlockedPets?.() || raw.unlockedPets || ["mochi-cat"];
                const currentIds = savedSquadIds.filter((id) => unlocked.includes(id));
                const displayIds = currentIds.length ? currentIds : battle.playerTeam.map((x) => x.petId);
                return `
                  <div class="pb-squad-panel">
                    <div class="pb-squad-head">
                      <strong>👥 จัดทีมต่อสู้ 3 ตัว (${displayIds.length}/3) — คลิกเลือกฮีโร่ที่ปลดล็อกแล้ว</strong>
                      <div style="display:flex;gap:6px;">
                        <button type="button" class="btn-pill btn-outline btn-sm" id="pb-squad-clear">ล้างทีม</button>
                        <button type="button" class="btn-pill btn-gacha-gold btn-sm" id="pb-squad-apply">⚡ บันทึก &amp; ลงสนาม</button>
                      </div>
                    </div>
                    <div class="pb-squad-grid">
                      ${unlocked
                        .map((pid) => {
                          const slotIdx = displayIds.indexOf(pid);
                          const picked = slotIdx >= 0;
                          const stg = Math.max(1, Math.min(5, Number(raw.petEvoStages?.[pid]) || 1));
                          const shiny = Boolean(window.MyHavenPetRoom?.isPetShiny?.(pid));
                          const line = window.MyHavenPetSvg?.getEvoLine?.(pid) || [];
                          const form = line[Math.min(line.length - 1, stg - 1)] || { name: pid };
                          const sk = PET_SKILLS[pid] || PET_SKILLS["mochi-cat"];
                          return `
                            <button type="button" class="pb-squad-card ${picked ? "is-picked" : ""}" data-pb-squad-pick="${escapeHtml(pid)}">
                              ${picked ? `<span class="pb-squad-slot-badge">#${slotIdx + 1}</span>` : ""}
                              <div class="pb-squad-svg">${window.MyHavenPetSvg?.renderPetSvg(pid, "none", stg, shiny) || ""}</div>
                              <strong>${escapeHtml(form.name)}</strong>
                              <small>${sk.type} · St.${stg}</small>
                            </button>
                          `;
                        })
                        .join("")}
                    </div>
                  </div>
                `;
              })()
            : ""
        }

        <!-- Battle Tower 2.0 Control Strip (compact single row) -->
        ${
          battle.mode === "tower"
            ? (() => {
                const fl = battle.towerFloor;
                const best = stats.bestTowerFloor || 0;
                const checkpoints = [1];
                for (let c = 5; c <= best; c += 5) checkpoints.push(c);
                const nextMs = TOWER_MILESTONES.find((m) => !stats.towerMilestonesClaimed.includes(m.floor)) || TOWER_MILESTONES[TOWER_MILESTONES.length - 1];
                const r = battle.towerRelics;
                const relicChips = [
                  r.atkPct ? `⚔️+${r.atkPct}%` : "",
                  r.defPct ? `🛡️+${r.defPct}%` : "",
                  r.critPct ? `💥+${r.critPct}%` : "",
                  r.lifestealPct ? `🩸+${r.lifestealPct}%` : ""
                ].filter(Boolean);
                return `
                  <div class="pb-tower-bar">
                    <div class="pb-tower-left">
                      <span class="pb-tower-floor-pill ${fl % 10 === 0 ? "is-mega" : fl % 5 === 0 ? "is-boss" : ""}">
                        ${fl % 10 === 0 ? `👑 MEGA BOSS ${fl}F` : fl % 5 === 0 ? `👹 BOSS ${fl}F` : `🗼 ชั้น ${fl}`}
                      </span>
                      <select id="pb-tower-jump" class="pill-select pb-tower-jump" aria-label="วาร์ปจุดเช็กพอยต์">
                        ${checkpoints.map((c) => `<option value="${c}" ${c === fl ? "selected" : ""}>🚀 เริ่มชั้น ${c}F</option>`).join("")}
                      </select>
                      <button type="button" class="pill-chip ${battle.towerAutoClimb ? "is-active" : ""}" id="pb-autoclimb-toggle">
                        ${battle.towerAutoClimb ? "⚡ Auto-Climb: ON" : "⚡ Auto-Climb"}
                      </button>
                    </div>
                    <div class="pb-tower-right">
                      ${relicChips.map((c) => `<span class="pb-relic-chip">${c}</span>`).join("")}
                      <span class="pb-milestone-pill" title="${escapeHtml(nextMs.title)}">🎁 เป้า ${nextMs.floor}F (+${nextMs.tokens}✦)</span>
                    </div>
                  </div>
                `;
              })()
            : ""
        }

        <!-- 4 Pokémon Boss Raid Selector (compact strip) -->
        ${
          battle.mode === "boss"
            ? `<div class="pb-gym-case is-compact">
                ${POKEMON_BOSSES.map((b) => {
                  const captured = stats.defeatedBosses.includes(b.id);
                  const active = battle.bossId === b.id;
                  return `
                    <button type="button" class="pb-gym-card is-compact-chip ${active ? "is-active" : ""} ${captured ? "is-won" : ""}" data-pb-boss="${b.id}">
                      <div class="pb-boss-mini-svg">${window.MyHavenPetSvg?.renderPetSvg(b.id, "none", b.stage, false) || ""}</div>
                      <div style="text-align:left;min-width:0;">
                        <strong>${escapeHtml(b.name)}</strong>
                        <small>${captured ? "✅ จับแล้ว" : `👹 +${b.dust}✧`}</small>
                      </div>
                    </button>
                  `;
                }).join("")}
              </div>`
            : ""
        }

        <!-- 8 Gym Badges Case (compact strip) -->
        ${
          battle.mode === "gym"
            ? `<div class="pb-gym-case is-compact">
                ${GYMS.map((g) => {
                  const won = stats.badges.includes(g.id);
                  const active = battle.gymId === g.id;
                  return `
                    <button type="button" class="pb-gym-card is-compact-chip ${active ? "is-active" : ""} ${won ? "is-won" : ""}" data-pb-gym="${g.id}">
                      <span class="pb-gym-ico">${g.badge}</span>
                      <div style="text-align:left;min-width:0;">
                        <strong>${escapeHtml(g.name)}</strong>
                        <small>${won ? "✅ ผ่าน" : `St.${g.stage}`}</small>
                      </div>
                    </button>
                  `;
                }).join("")}
              </div>`
            : ""
        }

        <!-- One-Screen Side-by-Side Arena + Command Console (hidden while prepping team) -->
        ${
          showSquadPicker
            ? ""
            : `<div class="pb-onescreen-grid">
        <!-- Cinematic Pokémon Perspective Arena -->
        <div class="pb-arena-stage pb-v2-stage arena-${battle.arenaId}" id="pb-arena-stage">
          ${renderArenaSceneSvg(battle.arenaId)}
          <!-- Floating Center Matchup Pill -->
          <div class="pb-stage-pill ${typeAdv > 1 ? "is-super" : typeAdv < 1 ? "is-resist" : ""}">
            <span>${battle.mode === "tower" ? `🗼 ชั้น ${battle.towerFloor}` : `TURN ${battle.turn}`}</span>
            <span>·</span>
            <strong>${typeAdv > 1 ? "⚡ SUPER ×1.5" : typeAdv < 1 ? "🛡️ RESIST ×0.75" : "⚖️ NEUTRAL"}</strong>
          </div>

          <!-- Player HUD (Bottom-Left or Top-Left clean card) -->
          <div class="pb-hud pb-v2-hud is-player">
            <div class="pb-hud-head">
              <strong>${escapeHtml(p.name)}${p.isShiny ? " ✨" : ""} <small>Lv.${p.level}</small></strong>
              <span class="pb-type-tag">${pSkills.type}</span>
            </div>
            <div class="pb-hp-bar"><div class="pb-hp-fill" id="pb-p-hp-fill" data-tone="${pPct <= 25 ? "low" : pPct <= 55 ? "mid" : "high"}" style="width:${pPct}%;"></div></div>
            <div class="pb-hud-foot">
              <span id="pb-p-hp-txt">${p.hp} / ${p.maxHp}</span>
              <span class="pb-balls-row">${renderTeamBalls(battle.playerTeam, battle.playerIdx)}</span>
            </div>
            <div class="pb-sp-row">
              <div class="pb-sp-bar"><div class="pb-sp-fill is-player-sp" id="pb-p-sp-fill" style="width:${p.sp}%;"></div></div>
              <small>SP ${p.sp}% ${stBadge(p.status)} ${p.critGuaranteed ? "💥" : ""}</small>
            </div>
          </div>

          <!-- Enemy HUD (Top-Right) -->
          <div class="pb-hud pb-v2-hud is-enemy">
            <div class="pb-hud-head">
              <strong>${escapeHtml(e.name)}${e.isShiny ? " ✨" : ""} <small>Lv.${e.level}</small></strong>
              <span class="pb-type-tag">${eSkills.type}</span>
            </div>
            <div class="pb-hp-bar"><div class="pb-hp-fill" id="pb-e-hp-fill" data-tone="${ePct <= 25 ? "low" : ePct <= 55 ? "mid" : "high"}" style="width:${ePct}%;"></div></div>
            <div class="pb-hud-foot">
              <span id="pb-e-hp-txt">${e.hp} / ${e.maxHp}</span>
              <span class="pb-balls-row">${renderTeamBalls(battle.enemyTeam, battle.enemyIdx)}</span>
            </div>
            <div class="pb-sp-row">
              <div class="pb-sp-bar"><div class="pb-sp-fill" id="pb-e-sp-fill" style="width:${e.sp}%;"></div></div>
              <small>SP ${e.sp}% ${stBadge(e.status)}</small>
            </div>
          </div>

          <!-- Perspective Fighters (Player Foreground-Left, Enemy Background-Right) -->
          <div class="pb-fighters-row pb-v2-perspective">
            <div class="pb-fighter-slot is-player-side" id="pb-player-slot">
              <div class="pb-pet-figure ${p.evoStage >= 5 ? (supremeIds.includes(p.petId) ? "is-supreme-form" : "is-secret-form") : ""}">
                ${window.MyHavenPetSvg?.renderPetSvg(p.petId, p.acc, p.evoStage, p.isShiny) || ""}
              </div>
              <div class="pb-platform"></div>
            </div>

            <div class="pb-fighter-slot is-enemy-side" id="pb-enemy-slot">
              <div class="pb-pet-figure is-facing-left ${e.evoStage >= 5 ? (supremeIds.includes(e.petId) ? "is-supreme-form" : "is-secret-form") : ""}">
                ${window.MyHavenPetSvg?.renderPetSvg(e.petId, e.acc, e.evoStage, e.isShiny) || ""}
              </div>
              <div class="pb-platform is-enemy-plat"></div>
            </div>
          </div>

          <!-- Classic Pokémon Live Dialogue Bar at Bottom of Stage -->
          <div class="pb-stage-dialogue">
            <span id="pb-live-announcer">${escapeHtml(battle.logs[0] || "เลือกคำสั่งด้านล่าง!")}</span>
          </div>
        </div>

        <!-- Side/Bottom Pokémon Command Console -->
        <div class="pb-onescreen-console">
        ${
          battle.finished
            ? battle.winner === "player" && battle.mode === "tower" && battle.towerRelicChoices.length
              ? `<div class="pb-relic-picker">
                  <div class="pb-relic-head">
                    <strong>🏆 ผ่านชั้น ${battle.towerFloor}! เลือกพรหอคอย 1 อย่างเพื่อขึ้นชั้น ${battle.towerFloor + 1}</strong>
                  </div>
                  <div class="pb-relic-grid">
                    ${battle.towerRelicChoices
                      .map(
                        (r) => `
                          <button type="button" class="pb-relic-card" data-pb-relic="${r.id}">
                            <span class="pb-relic-ico">${r.icon}</span>
                            <div>
                              <strong>${escapeHtml(r.name)}</strong>
                              <small>${escapeHtml(r.desc)}</small>
                            </div>
                          </button>
                        `
                      )
                      .join("")}
                  </div>
                </div>`
              : `<div class="cg-result-banner is-${battle.winner === "player" ? "win" : "lose"}">
                <strong>${
                  battle.winner === "player"
                    ? battle.mode === "tower"
                      ? `🏆 พิชิตหอคอยชั้นที่ ${battle.towerFloor}! พร้อมลุยชั้นที่ ${battle.towerFloor + 1} ต่อเลย!`
                      : `🏆 ชัยชนะ! ทีมของคุณคว้าชัยอย่างงดงาม! (Win Streak ${stats.streak})`
                    : `💥 ทีมพ่ายแพ้รอบนี้ — ลองสลับตัวแก้ทางธาตุหรือใช้ไอเทมแล้วลุยใหม่!`
                }</strong>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  ${
                    battle.winner === "player" && battle.mode === "tower"
                      ? `<button type="button" class="btn-pill btn-gacha-gold btn-sm" id="pb-next-floor-btn">🗼 ลุยชั้นที่ ${battle.towerFloor + 1} →</button>`
                      : `<button type="button" class="btn-pill btn-ink btn-sm" id="pb-rematch-btn">⚔️ ประลองรอบต่อไป</button>`
                  }
                </div>
              </div>`
            : `<div class="pb-console-wrap">
                <div class="pb-console-tabs">
                  <button type="button" class="pb-ctab ${battle.consoleTab === "fight" ? "is-active" : ""}" data-pb-ctab="fight">⚔️ FIGHT (สกิล 1–4)</button>
                  <button type="button" class="pb-ctab ${battle.consoleTab === "party" ? "is-active" : ""}" data-pb-ctab="party">🔄 PARTY (ทีม ${battle.playerTeam.filter((x) => x.hp > 0).length}/${battle.playerTeam.length})</button>
                  <button type="button" class="pb-ctab ${battle.consoleTab === "bag" ? "is-active" : ""}" data-pb-ctab="bag">🎒 BAG (ไอเทม)</button>
                </div>

                ${
                  battle.consoleTab === "fight"
                    ? `${
                        APEX_TRANSFORM_META[p.petId] && !p.transformed
                          ? `<button type="button" class="pb-transform-btn" id="pb-transform-btn" ${battle.busy ? "disabled" : ""}>
                              ${APEX_TRANSFORM_META[p.petId].icon}⚡ แปลงร่าง: ${APEX_TRANSFORM_META[p.petId].label} (+45% ATK/DEF · +40% HP · +50% SP)
                            </button>`
                          : ""
                      }
                      <div class="pb-skills-grid pb-v2-skills">
                        ${pSkills.moves
                          .map((m, idx) => {
                            const lockedUlt = Boolean(m.spCost && p.sp < m.spCost);
                            return `
                              <button type="button" class="pb-skill-btn pb-v2-skill ${m.isUlt ? "is-ult" : ""} ${m.healPct && !m.power ? "is-heal" : ""}" data-pb-move="${m.id}" ${battle.busy || lockedUlt ? "disabled" : ""}>
                                <div class="pb-skill-top">
                                  <span><kbd class="pb-kbd">${idx + 1}</kbd> ${m.icon} <strong>${escapeHtml(m.name)}</strong></span>
                                  <span class="pb-skill-cost">${m.spCost ? (lockedUlt ? `${p.sp}/100 SP` : "⚡ READY!") : `+${m.spGain || 0} SP`}</span>
                                </div>
                                <small>${escapeHtml(m.desc)}</small>
                              </button>
                            `;
                          })
                          .join("")}
                      </div>`
                    : battle.consoleTab === "party"
                    ? `<div class="pb-party-grid">
                        ${battle.playerTeam
                          .map((m, idx) => {
                            const dead = m.hp <= 0;
                            const active = idx === battle.playerIdx;
                            const mSkills = PET_SKILLS[m.petId] || PET_SKILLS["mochi-cat"];
                            const adv = getTypeMultiplier(mSkills.typeKey, eSkills.typeKey);
                            const mPct = Math.max(0, Math.round((m.hp / m.maxHp) * 100));
                            return `
                              <button type="button" class="pb-party-card ${active ? "is-active" : ""} ${dead ? "is-dead" : ""}" data-pb-switch="${idx}" ${dead || active || battle.busy ? "disabled" : ""}>
                                <div class="pb-party-svg">${window.MyHavenPetSvg?.renderPetSvg(m.petId, m.acc, m.evoStage, m.isShiny) || ""}</div>
                                <div class="pb-party-info">
                                  <strong>${escapeHtml(m.name)} <small>${mSkills.type.split(" ")[0]}</small></strong>
                                  <div class="pb-hp-bar"><div class="pb-hp-fill" data-tone="${mPct <= 25 ? "low" : mPct <= 55 ? "mid" : "high"}" style="width:${mPct}%;"></div></div>
                                  <div class="pb-party-meta">
                                    <span>${dead ? "💀 หมดแรง" : `${m.hp}/${m.maxHp}`}</span>
                                    <span>${active ? "กำลังสู้" : adv > 1 ? "⚡ ได้เปรียบ!" : "กดสลับตัว"}</span>
                                  </div>
                                </div>
                              </button>
                            `;
                          })
                          .join("")}
                      </div>`
                    : `<div class="pb-bag-grid">
                        ${BATTLE_ITEMS.map(
                          (it) => `
                            <button type="button" class="pb-bag-card" data-pb-item="${it.id}" ${battle.busy || bal < it.cost ? "disabled" : ""}>
                              <span class="pb-bag-ico">${it.icon}</span>
                              <strong>${it.name}</strong>
                              <small>${escapeHtml(it.desc)}</small>
                              <span class="pb-bag-cost">-${it.cost} ✧</span>
                            </button>
                          `
                        ).join("")}
                      </div>`
                }
              </div>`
        }
        </div>
        </div>`
        }

        <details class="pb-log-details">
          <summary>📜 ประวัติการต่อสู้ล่าสุด (${battle.logs.length})</summary>
          <div class="cg-log-box" id="pb-log-box" style="margin-top:8px;">
            ${battle.logs.map((l) => `<div class="cg-log-line">• ${escapeHtml(l)}</div>`).join("")}
          </div>
        </details>
      </article>
    `;

    host.querySelector("#pb-squad-toggle")?.addEventListener("click", () => {
      showSquadPicker = !showSquadPicker;
      renderPetBattle();
    });
    host.querySelector("#pb-squad-clear")?.addEventListener("click", () => {
      savedSquadIds = [];
      storage.set(BATTLE_SQUAD_KEY, savedSquadIds);
      renderPetBattle();
    });
    host.querySelector("#pb-squad-apply")?.addEventListener("click", () => {
      showSquadPicker = false;
      startBattle(battle.mode, false);
      toast("👥 อัปเดตทีมต่อสู้เรียบร้อย!", "success");
    });
    host.querySelectorAll("[data-pb-squad-pick]").forEach((btn) =>
      btn.addEventListener("click", () => {
        const pid = btn.dataset.pbSquadPick;
        const raw = storage.get("myhaven_pet_room_state_v1", {}) || {};
        const unlocked = window.MyHavenPetRoom?.getUnlockedPets?.() || raw.unlockedPets || ["mochi-cat"];
        let cur = savedSquadIds.filter((id) => unlocked.includes(id));
        if (!cur.length) cur = battle.playerTeam.map((x) => x.petId);
        if (cur.includes(pid)) {
          if (cur.length <= 1) {
            toast("ต้องมีฮีโร่ในทีมอย่างน้อย 1 ตัว!", "warn");
            return;
          }
          cur = cur.filter((x) => x !== pid);
        } else {
          if (cur.length >= 3) {
            toast("ทีมเต็ม 3 ตัวแล้ว! กดตัวที่เลือกไว้เพื่อเอาออกก่อน", "warn");
            return;
          }
          cur.push(pid);
        }
        savedSquadIds = cur;
        storage.set(BATTLE_SQUAD_KEY, savedSquadIds);
        renderPetBattle();
      })
    );
    host.querySelector("#pb-bgm-toggle")?.addEventListener("click", () => {
      bgmEnabled = !bgmEnabled;
      if (bgmEnabled) startBattleBgm();
      else stopBattleBgm();
      renderPetBattle();
    });
    host.querySelector("#pb-auto-toggle")?.addEventListener("click", () => {
      battle.autoBattle = !battle.autoBattle;
      renderPetBattle();
      if (battle.autoBattle && !battle.busy && !battle.finished) {
        setTimeout(runAutoBattleStep, 260);
      }
    });
    host.querySelector("#pb-arena-select")?.addEventListener("change", (ev) => {
      battle.arenaId = ev.target.value;
      renderPetBattle();
    });
    host.querySelectorAll("[data-pb-mode]").forEach((b) =>
      b.addEventListener("click", () => {
        showSquadPicker = true;
        startBattle(b.dataset.pbMode, false);
      })
    );
    host.querySelectorAll("[data-pb-ctab]").forEach((b) =>
      b.addEventListener("click", () => {
        battle.consoleTab = b.dataset.pbCtab;
        renderPetBattle();
      })
    );
    host.querySelectorAll("[data-pb-boss]").forEach((b) =>
      b.addEventListener("click", () => {
        battle.bossId = b.dataset.pbBoss;
        startBattle("boss", false);
      })
    );
    host.querySelectorAll("[data-pb-gym]").forEach((b) =>
      b.addEventListener("click", () => {
        battle.gymId = b.dataset.pbGym;
        startBattle("gym", false);
      })
    );
    host.querySelectorAll("[data-pb-switch]").forEach((b) =>
      b.addEventListener("click", () => {
        battle.consoleTab = "fight";
        switchPlayerPet(Number(b.dataset.pbSwitch));
      })
    );
    host.querySelectorAll("[data-pb-item]").forEach((b) =>
      b.addEventListener("click", () => useBattleItem(b.dataset.pbItem))
    );
    host.querySelector("#pb-transform-btn")?.addEventListener("click", transformGodDoom);
    host.querySelectorAll("[data-pb-move]").forEach((b) =>
      b.addEventListener("click", () => handlePlayerMove(b.dataset.pbMove))
    );
    host.querySelector("#pb-next-floor-btn")?.addEventListener("click", () => {
      battle.towerFloor += 1;
      startBattle("tower", true);
    });
    host.querySelector("#pb-tower-jump")?.addEventListener("change", (ev) => {
      startBattle("tower", false, Number(ev.target.value) || 1);
    });
    host.querySelector("#pb-autoclimb-toggle")?.addEventListener("click", () => {
      battle.towerAutoClimb = !battle.towerAutoClimb;
      if (battle.towerAutoClimb && !battle.autoBattle) battle.autoBattle = true;
      renderPetBattle();
      if (battle.autoBattle && !battle.busy && !battle.finished) {
        setTimeout(runAutoBattleStep, 260);
      }
    });
    host.querySelectorAll("[data-pb-relic]").forEach((b) =>
      b.addEventListener("click", () => pickTowerRelicAndClimb(b.dataset.pbRelic))
    );
    host.querySelector("#pb-rematch-btn")?.addEventListener("click", () => startBattle(battle.mode, false));
  }

  // Keyboard shortcuts 1-4 for skills!
  document.addEventListener("keydown", (e) => {
    if (!battle.active || battle.busy || battle.finished) return;
    if (!document.getElementById("pet-battle-root") || !document.getElementById("view-pet-room")?.classList.contains("is-active")) return;
    if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) return;
    if (["1", "2", "3", "4"].includes(e.key)) {
      const p = getActivePlayer();
      const pSet = p ? PET_SKILLS[p.petId] : null;
      const move = pSet?.moves?.[Number(e.key) - 1];
      if (move) {
        e.preventDefault();
        handlePlayerMove(move.id);
      }
    }
  });

  window.addEventListener("beforeunload", stopBattleBgm);

  window.MyHavenPetBattle = {
    render: renderPetBattle,
    startBattle,
    grantAdminAllBadges() {
      GYMS.forEach((g) => {
        if (!stats.badges.includes(g.id)) stats.badges.push(g.id);
      });
      BOSSES.forEach((b) => {
        if (!stats.defeatedBosses.includes(b.id)) stats.defeatedBosses.push(b.id);
      });
      saveStats();
      if (document.getElementById("pet-battle-root")) renderPetBattle();
      return true;
    }
  };
})();
