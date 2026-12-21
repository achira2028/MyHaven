/**
 * MyHaven — Full-Body 2D Live Animated Pet Rigs (SVG) with 4-Stage Pokémon + Unique Mega Evolution!
 *   Stage 1 (Lv.1+): Starter / Baby
 *   Stage 2 (Lv.5+): Evolved
 *   Stage 3 (Lv.10+): Final Form
 *   Stage 4 (Lv.15+ or 🧬 Mega Stone): UNIQUE MEGA EVOLUTION per pet!
 *     - Mochi Cat    -> Mega Seraph Mochi (Celestial Angelic: feathered wings, sacred halo, silk aura)
 *     - Boba Shiba   -> Mega Shogun Boba  (Samurai Shogun: Kabuto helmet, crossed katanas, crimson armor)
 *     - Star Fox     -> Mega Cyber Kitsune (Cyberpunk Neon: plasma visor, neon cyan/magenta tails, hex ring)
 *     - Cosmic Slime -> Mega Void Emperor (Black-Hole Cosmic: dark-matter spikes, twin supernova rings, void core)
 */
(function () {
  const EVO_LINES = {
    "mochi-cat": [
      { stage: 1, name: "Mochikit", title: "ลูกแมวโมจิ", reqLevel: 1 },
      { stage: 2, name: "Mochineko", title: "แมวโมจิประกายดาว", reqLevel: 5 },
      { stage: 3, name: "Luna Mochi", title: "แมวจันทรา", reqLevel: 10 },
      { stage: 4, name: "Mega Seraph Mochi", title: "🧬 เมก้าเทพธิดาแสงจันทร์", reqLevel: 15, isMega: true },
      { stage: 5, name: "Archangel Mochi", title: "🌌 ร่างลับ: อัครเทวทูต 6 ปีก", reqLevel: 20, isSecret: true }
    ],
    "boba-shiba": [
      { stage: 1, name: "Bobapup", title: "ลูกชิบะไข่มุก", reqLevel: 1 },
      { stage: 2, name: "Bobashiba", title: "อัศวินชิบะชานม", reqLevel: 5 },
      { stage: 3, name: "King Boba", title: "ราชาชิบะทองคำ", reqLevel: 10 },
      { stage: 4, name: "Mega Shogun Boba", title: "🧬 เมก้าโชกุนซามูไร", reqLevel: 15, isMega: true },
      { stage: 5, name: "Oni Shogun Boba", title: "🌌 ร่างลับ: โชกุนอสูรเพลิง", reqLevel: 20, isSecret: true }
    ],
    "star-fox": [
      { stage: 1, name: "Kitstar", title: "ลูกจิ้งจอกดาว", reqLevel: 1 },
      { stage: 2, name: "Astral Fox", title: "จิ้งจอกสามหางดารา", reqLevel: 5 },
      { stage: 3, name: "Kitsune Nova", title: "จิ้งจอกห้าหางโนวา", reqLevel: 10 },
      { stage: 4, name: "Mega Cyber Kitsune", title: "🧬 เมก้าไซเบอร์นีออน", reqLevel: 15, isMega: true },
      { stage: 5, name: "Nine-Tail Cyber Goddess", title: "🌌 ร่างลับ: จิ้งจอก 9 หางไซเบอร์", reqLevel: 20, isSecret: true }
    ],
    "cosmic-slime": [
      { stage: 1, name: "Droplime", title: "สไลม์น้อยอวกาศ", reqLevel: 1 },
      { stage: 2, name: "Nebula Slime", title: "สไลม์วงแหวนดาวเสาร์", reqLevel: 5 },
      { stage: 3, name: "Galaxy Slime", title: "สไลม์กาแล็กซี", reqLevel: 10 },
      { stage: 4, name: "Mega Void Emperor", title: "🧬 เมก้าจอมมารหลุมดำ", reqLevel: 15, isMega: true }
    ],
    "sky-dragon": [
      { stage: 1, name: "Drakid", title: "ลูกมังกรฟ้า", reqLevel: 1 },
      { stage: 2, name: "Sky Drake", title: "มังกรเวหา", reqLevel: 5 },
      { stage: 3, name: "Azure Wyvern", title: "ไวเวิร์นคราม", reqLevel: 10 },
      { stage: 4, name: "Mega Solar Dragon", title: "🧬 เมก้ามังกรสุริยัน", reqLevel: 15, isMega: true },
      { stage: 5, name: "Eternal Eclipse Dragon", title: "🌌 ร่างลับ: มังกรสุริยุปราคาอมตะ", reqLevel: 20, isSecret: true }
    ],
    "frost-penguin": [
      { stage: 1, name: "Pebblet", title: "ลูกเพนกวินหิมะ", reqLevel: 1 },
      { stage: 2, name: "Frostuin", title: "เพนกวินน้ำแข็ง", reqLevel: 5 },
      { stage: 3, name: "Glacier King", title: "ราชาธารน้ำแข็ง", reqLevel: 10 },
      { stage: 4, name: "Mega Crystal Emperor", title: "🧬 เมก้าจักรพรรดิคริสตัล", reqLevel: 15, isMega: true }
    ],
    "moon-bunny": [
      { stage: 1, name: "Bunpuff", title: "ลูกกระต่ายปุยเมฆ", reqLevel: 1 },
      { stage: 2, name: "Moonbun", title: "กระต่ายแสงจันทร์", reqLevel: 5 },
      { stage: 3, name: "Lunar Hare", title: "อัศวินกระต่ายจันทรา", reqLevel: 10 },
      { stage: 4, name: "Mega Lunar Valkyrie", title: "🧬 เมก้าวาลคีรีแสงจันทร์", reqLevel: 15, isMega: true }
    ],
    "zen-panda": [
      { stage: 1, name: "Pankid", title: "ลูกแพนด้าจอมซน", reqLevel: 1 },
      { stage: 2, name: "Zenpanda", title: "แพนด้ากังฟู", reqLevel: 5 },
      { stage: 3, name: "Bamboo Monk", title: "ปรมาจารย์ไผ่หยก", reqLevel: 10 },
      { stage: 4, name: "Mega Jade Master", title: "🧬 เมก้าจ้าวยุทธจักรหยก", reqLevel: 15, isMega: true }
    ],
    "arcane-owl": [
      { stage: 1, name: "Owlet", title: "ลูกนกฮูกน้อย", reqLevel: 1 },
      { stage: 2, name: "Runeowl", title: "นกฮูกอักษรรูน", reqLevel: 5 },
      { stage: 3, name: "Mystic Owl", title: "นกฮูกจอมเวท", reqLevel: 10 },
      { stage: 4, name: "Mega Astral Sage", title: "🧬 เมก้ามหาปราชญ์ดารา", reqLevel: 15, isMega: true }
    ],
    "star-unicorn": [
      { stage: 1, name: "Foalstar", title: "ลูกยูนิคอร์นดาว", reqLevel: 1 },
      { stage: 2, name: "Unihorn", title: "ยูนิคอร์นเขาทอง", reqLevel: 5 },
      { stage: 3, name: "Staricorn", title: "อาชาประกายดาว", reqLevel: 10 },
      { stage: 4, name: "Mega Rainbow Pegasus", title: "🧬 เมก้าเพกาซัสสายรุ้ง", reqLevel: 15, isMega: true }
    ],
    "coral-turtle": [
      { stage: 1, name: "Shelly", title: "ลูกเต่าปะการัง", reqLevel: 1 },
      { stage: 2, name: "Reeftle", title: "เต่าแนวปะการัง", reqLevel: 5 },
      { stage: 3, name: "Coral Tortoise", title: "ราชันย์เต่าคริสตัล", reqLevel: 10 },
      { stage: 4, name: "Mega Atlantis Titan", title: "🧬 เมก้าไททันแอตแลนติส", reqLevel: 15, isMega: true }
    ],
    "sun-lion": [
      { stage: 1, name: "Cubflare", title: "ลูกสิงโตเพลิง", reqLevel: 1 },
      { stage: 2, name: "Solion", title: "สิงโตสุริยะ", reqLevel: 5 },
      { stage: 3, name: "Blaze Mane", title: "ราชสีห์แผงคอเพลิง", reqLevel: 10 },
      { stage: 4, name: "Mega Helios King", title: "🧬 เมก้าราชันย์เฮลิออส", reqLevel: 15, isMega: true }
    ],
    "solar-phoenix": [
      { stage: 1, name: "Emberchick", title: "👑 ลูกฟีนิกซ์สุริยัน", reqLevel: 1 },
      { stage: 2, name: "Flamewing", title: "👑 ฟีนิกซ์ปีกเพลิง", reqLevel: 5 },
      { stage: 3, name: "Solar Phoenix", title: "👑 เทพฟีนิกซ์สุริยัน", reqLevel: 10 },
      { stage: 4, name: "Mega Immortal Sunbird", title: "🧬 เมก้าวิหคอมตะแห่งดวงอาทิตย์", reqLevel: 15, isMega: true },
      { stage: 5, name: "Sovereign Helios Phoenix", title: "👑🔥 ร่างเทพสูงสุด: สุริยันเหนือสวรรค์", reqLevel: 99, isSupreme: true, gachaOnlyForm: true }
    ],
    "celestial-qilin": [
      { stage: 1, name: "Qilinkit", title: "👑 ลูกกิเลนสวรรค์", reqLevel: 1 },
      { stage: 2, name: "Jade Qilin", title: "👑 กิเลนหยกเมฆา", reqLevel: 5 },
      { stage: 3, name: "Celestial Qilin", title: "👑 เทพกิเลนสวรรค์", reqLevel: 10 },
      { stage: 4, name: "Mega Sovereign Qilin", title: "🧬 เมก้าจักรพรรดิกิเลนทอง", reqLevel: 15, isMega: true },
      { stage: 5, name: "Jade Emperor Qilin", title: "👑💚 ร่างเทพสูงสุด: จักรพรรดิกิเลนนิรันดร์", reqLevel: 99, isSupreme: true, gachaOnlyForm: true }
    ],
    "abyssal-fenrir": [
      { stage: 1, name: "Fenpup", title: "👑 ลูกหมาป่าเฟนรีร์", reqLevel: 1 },
      { stage: 2, name: "Frostwolf", title: "👑 หมาป่าน้ำแข็งทมิฬ", reqLevel: 5 },
      { stage: 3, name: "Abyssal Fenrir", title: "👑 เทพหมาป่าเฟนรีร์", reqLevel: 10 },
      { stage: 4, name: "Mega Ragnarok Fenrir", title: "🧬 เมก้าเฟนรีร์แร็กนาร็อก", reqLevel: 15, isMega: true },
      { stage: 5, name: "Primordial Oblivion Fenrir", title: "👑🌑 ร่างเทพสูงสุด: ผู้กลืนจักรวาล", reqLevel: 99, isSupreme: true, gachaOnlyForm: true }
    ],
    "astral-leviathan": [
      { stage: 1, name: "Whaleling", title: "👑 ลูกวาฬดารา", reqLevel: 1 },
      { stage: 2, name: "Starwhale", title: "👑 วาฬเนบิวลา", reqLevel: 5 },
      { stage: 3, name: "Astral Leviathan", title: "👑 วาฬเทพเลเวียธาน", reqLevel: 10 },
      { stage: 4, name: "Mega Cosmos Leviathan", title: "🧬 เมก้าวาฬเทพจักรวาล", reqLevel: 15, isMega: true },
      { stage: 5, name: "Omniverse Star Leviathan", title: "👑🌌 ร่างเทพสูงสุด: ผู้สร้างดาราจักร", reqLevel: 99, isSupreme: true, gachaOnlyForm: true }
    ],
    "pikachu": [
      { stage: 1, name: "Pikachu", title: "⚡ พิคาชู (Admin Exclusive)", reqLevel: 1 },
      { stage: 2, name: "Cap Pikachu", title: "⚡ พิคาชูหมวกเทรนเนอร์", reqLevel: 5 },
      { stage: 3, name: "Volt Pikachu", title: "⚡ พิคาชูแสนโวลต์", reqLevel: 10 },
      { stage: 4, name: "Mega Volt Pikachu", title: "🧬 เมก้าพิคาชูหมื่นโวลต์", reqLevel: 15, isMega: true },
      { stage: 5, name: "Gigantamax Thunder Pikachu", title: "👑⚡ พิคาชูเทพอัสนีสูงสุด", reqLevel: 20, isSupreme: true }
    ],
    "goku": [
      { stage: 1, name: "Goku", title: "🥋 โกคู (Admin Exclusive)", reqLevel: 1 },
      { stage: 2, name: "Super Saiyan Goku", title: "⚡ ซูเปอร์ไซย่า (SSJ)", reqLevel: 4 },
      { stage: 3, name: "Super Saiyan Blue Goku", title: "💙 ซูเปอร์ไซย่าบลู (SSB)", reqLevel: 8 },
      { stage: 4, name: "Ultra Instinct Sign", title: "🧬 อัตนิยม (UI Sign)", reqLevel: 12, isMega: true },
      { stage: 5, name: "Mastered Ultra Instinct Goku", title: "👑🤍 อัตนิยมสมบูรณ์สูงสุด", reqLevel: 18, isSupreme: true }
    ],
    "luffy": [
      { stage: 1, name: "Luffy", title: "👒 ลูฟี่ หมวกฟาง (Admin Exclusive)", reqLevel: 1 },
      { stage: 2, name: "Gear 2 Luffy", title: "💨 ลูฟี่ เกียร์ 2 ไอน้ำ", reqLevel: 4 },
      { stage: 3, name: "Gear 4 Bounce Man", title: "💥 ลูฟี่ เกียร์ 4 บาวน์แมน", reqLevel: 8 },
      { stage: 4, name: "Gear 5 Nika Luffy", title: "🧬 เกียร์ 5 เทพพระอาทิตย์นิกะ", reqLevel: 12, isMega: true },
      { stage: 5, name: "Sun God King of Pirates", title: "👑☀️ จ้าวแห่งโจรสลัด นิกะสูงสุด", reqLevel: 18, isSupreme: true }
    ],
    "naruto": [
      { stage: 1, name: "Naruto", title: "🍥 นารูโตะ (Admin Exclusive)", reqLevel: 1 },
      { stage: 2, name: "Sage Mode Naruto", title: "🐸 โหมดเซียนกบ", reqLevel: 4 },
      { stage: 3, name: "Kurama Chakra Mode", title: "🦊 โหมดจักระเก้าหาง (KCM)", reqLevel: 8 },
      { stage: 4, name: "Six Paths Sage Naruto", title: "🧬 โหมดเซียนหกวิถี", reqLevel: 12, isMega: true },
      { stage: 5, name: "Baryon Mode Naruto", title: "👑🔥 โหมดแบริออน เก้าหางสูงสุด", reqLevel: 18, isSupreme: true }
    ],
    "doctor-doom": [
      { stage: 1, name: "Doctor Doom", title: "💚 ด็อกเตอร์ดูม (Doomsday)", reqLevel: 1 },
      { stage: 2, name: "Latveria Monarch Doom", title: "🟢 จอมราชันย์แลตเวอเรีย", reqLevel: 4 },
      { stage: 3, name: "Sorcerer Supreme Doom", title: "🔮 จอมเวทสูงสุดดูม", reqLevel: 8 },
      { stage: 4, name: "Cosmic Armor Doom", title: "🧬 ดูมชุดเกราะคอสมิก", reqLevel: 12, isMega: true },
      { stage: 5, name: "God Emperor Doom", title: "👑💚 จักรพรรดิเทพดูมสูงสุด", reqLevel: 18, isSupreme: true }
    ],
    "iron-man": [
      { stage: 1, name: "Iron Man Mk.III", title: "🔴 ไอรอนแมน", reqLevel: 1 },
      { stage: 2, name: "Bleeding Edge Iron Man", title: "⚡ นาโนเทค มาร์ค 50", reqLevel: 4 },
      { stage: 3, name: "Mark 85 Endgame", title: "💎 มาร์ค 85 เอนด์เกม", reqLevel: 8 },
      { stage: 4, name: "Hulkbuster Armor", title: "🧬 เกราะฮัลค์บัสเตอร์", reqLevel: 12, isMega: true },
      { stage: 5, name: "Godkiller Iron Man", title: "👑🔴 ไอรอนแมนเกราะเทพสังหาร", reqLevel: 18, isSupreme: true }
    ],
    "thor": [
      { stage: 1, name: "Thor Odinson", title: "⚡ ธอร์ เทพสายฟ้า", reqLevel: 1 },
      { stage: 2, name: "Mjolnir Awakened Thor", title: "🔨 พลังโยเนียร์ตื่น", reqLevel: 4 },
      { stage: 3, name: "Stormbreaker Thor", title: "🪓 ขวานสตอร์มเบรกเกอร์", reqLevel: 8 },
      { stage: 4, name: "King Thor", title: "🧬 ราชาแห่งแอสการ์ด", reqLevel: 12, isMega: true },
      { stage: 5, name: "Rune King Thor", title: "👑⚡ รูนคิงธอร์สูงสุด", reqLevel: 18, isSupreme: true }
    ],
    "spider-man": [
      { stage: 1, name: "Spider-Man", title: "🕷️ สไปเดอร์แมน", reqLevel: 1 },
      { stage: 2, name: "Stark Tech Spider-Man", title: "🕸️ ชุดสตาร์คเทค", reqLevel: 4 },
      { stage: 3, name: "Symbiote Spider-Man", title: "🖤 ชุดซิมไบโอตดำ", reqLevel: 8 },
      { stage: 4, name: "Iron Spider", title: "🧬 ไอรอนสไปเดอร์ 4 ขาเหล็ก", reqLevel: 12, isMega: true },
      { stage: 5, name: "Cosmic Spider-Man", title: "👑🌌 คอสมิกสไปเดอร์แมนสูงสุด", reqLevel: 18, isSupreme: true }
    ],
    "charizard": [
      { stage: 1, name: "Charizard", title: "🔥 บอสลิซาร์ดอน", reqLevel: 1 },
      { stage: 2, name: "Blaze Charizard", title: "🔥 ลิซาร์ดอนเพลิงคลั่ง", reqLevel: 5 },
      { stage: 3, name: "Inferno Charizard", title: "🔥 ลิซาร์ดอนอเวจี", reqLevel: 10 },
      { stage: 4, name: "Mega Charizard X", title: "🧬 เมก้าลิซาร์ดอน X (เพลิงฟ้า)", reqLevel: 15, isMega: true }
    ],
    "gengar": [
      { stage: 1, name: "Gengar", title: "👻 บอสเก็งการ์", reqLevel: 1 },
      { stage: 2, name: "Shadow Gengar", title: "👻 เก็งการ์เงามืด", reqLevel: 5 },
      { stage: 3, name: "Phantom Gengar", title: "👻 เก็งการ์จอมหลอน", reqLevel: 10 },
      { stage: 4, name: "Mega Gengar", title: "🧬 เมก้าเก็งการ์ (ตาที่ 3)", reqLevel: 15, isMega: true }
    ],
    "mewtwo": [
      { stage: 1, name: "Mewtwo", title: "🟣 บอสมิวทู", reqLevel: 1 },
      { stage: 2, name: "Armored Mewtwo", title: "🟣 มิวทูเกราะจิต", reqLevel: 5 },
      { stage: 3, name: "Awakened Mewtwo", title: "🟣 มิวทูพลังจิตตื่น", reqLevel: 10 },
      { stage: 4, name: "Mega Mewtwo Y", title: "🧬 เมก้ามิวทู Y", reqLevel: 15, isMega: true }
    ],
    "rayquaza": [
      { stage: 1, name: "Rayquaza", title: "🐉 บอสเร็คควอซา", reqLevel: 1 },
      { stage: 2, name: "Sky Rayquaza", title: "🐉 เร็คควอซาจ้าวเวหา", reqLevel: 5 },
      { stage: 3, name: "Emerald Rayquaza", title: "🐉 เร็คควอซามรกต", reqLevel: 10 },
      { stage: 4, name: "Mega Rayquaza", title: "🧬 เมก้าเร็คควอซาเดลต้า", reqLevel: 15, isMega: true }
    ],
    "sakura-deer": [
      { stage: 1, name: "Sakura Fawn", title: "🌸 ลูกกวางซากุระ", reqLevel: 1 },
      { stage: 2, name: "Blossom Deer", title: "🌸 กวางบุปผา", reqLevel: 4 },
      { stage: 3, name: "Shrine Stag", title: "🌸 กวางศักดิ์สิทธิ์", reqLevel: 8 },
      { stage: 4, name: "Mega Sakura Stag", title: "🧬 เมก้ากวางซากุระ", reqLevel: 12, isMega: true },
      { stage: 5, name: "Eternal Spring Deer", title: "👑🌸 จ้าววสันต์ซากุระ", reqLevel: 16, isSecret: true }
    ],
    "ember-fox": [
      { stage: 1, name: "Ember Kit", title: "🔥 ลูกจิ้งจอกเพลิง", reqLevel: 1 },
      { stage: 2, name: "Flame Fox", title: "🔥 จิ้งจอกอัคคี", reqLevel: 4 },
      { stage: 3, name: "Inferno Fox", title: "🔥 จิ้งจอกเพลิงคลั่ง", reqLevel: 8 },
      { stage: 4, name: "Mega Solar Fox", title: "🧬 เมก้าจิ้งจอกสุริยัน", reqLevel: 12, isMega: true },
      { stage: 5, name: "Nova Blaze Fox", title: "👑🔥 จิ้งจอกเพลิงโนวา", reqLevel: 16, isSecret: true }
    ],
    "cloud-sheep": [
      { stage: 1, name: "Cloud Lamb", title: "☁️ ลูกแกะเมฆา", reqLevel: 1 },
      { stage: 2, name: "Fluffy Cloud", title: "☁️ แกะปุยเมฆ", reqLevel: 4 },
      { stage: 3, name: "Nimbus Ram", title: "☁️ แกะพายุเมฆ", reqLevel: 8 },
      { stage: 4, name: "Mega Aurora Ram", title: "🧬 เมก้าแกะออโรรา", reqLevel: 12, isMega: true },
      { stage: 5, name: "Celestial Fleece", title: "👑☁️ แกะสวรรค์นิมบัส", reqLevel: 16, isSecret: true }
    ],
    "thunder-tiger": [
      { stage: 1, name: "Spark Cub", title: "⚡ ลูกเสือสายฟ้า", reqLevel: 1 },
      { stage: 2, name: "Volt Tiger", title: "⚡ เสืออัสนี", reqLevel: 4 },
      { stage: 3, name: "Tempest Tiger", title: "⚡ พยัคฆ์สายฟ้า", reqLevel: 8 },
      { stage: 4, name: "Mega Raijin Tiger", title: "🧬 เมก้าพยัคฆ์ไรจิน", reqLevel: 12, isMega: true },
      { stage: 5, name: "Plasma Emperor", title: "👑⚡ จักรพรรดิอัสนี", reqLevel: 16, isSecret: true }
    ],
    "crystal-whale": [
      { stage: 1, name: "Gem Calf", title: "💎 ลูกวาฬคริสตัล", reqLevel: 1 },
      { stage: 2, name: "Prism Whale", title: "💎 วาฬปริซึม", reqLevel: 4 },
      { stage: 3, name: "Diamond Whale", title: "💎 วาฬเพชรทะเลลึก", reqLevel: 8 },
      { stage: 4, name: "Mega Star Whale", title: "🧬 เมก้าวาฬดารา", reqLevel: 12, isMega: true },
      { stage: 5, name: "Cosmic Crystal Whale", title: "👑💎 วาฬผลึกจักรวาล", reqLevel: 16, isSecret: true }
    ],
    "emerald-griffin": [
      { stage: 1, name: "Jade Chick", title: "🦅 ลูกกริฟฟินมรกต", reqLevel: 1 },
      { stage: 2, name: "Wind Griffin", title: "🦅 กริฟฟินวายุ", reqLevel: 4 },
      { stage: 3, name: "Emerald Griffin", title: "🦅 กริฟฟินมรกต", reqLevel: 8 },
      { stage: 4, name: "Mega Sky Griffin", title: "🧬 เมก้ากริฟฟินเวหา", reqLevel: 12, isMega: true },
      { stage: 5, name: "Sovereign Griffin", title: "👑🦅 ราชันย์กริฟฟิน", reqLevel: 16, isSecret: true }
    ],
    "chrono-dragon": [
      { stage: 1, name: "Chrono Hatchling", title: "⏳ ลูกมังกรกาลเวลา", reqLevel: 1 },
      { stage: 2, name: "Temporal Drake", title: "⏳ มังกรข้ามเวลา", reqLevel: 5 },
      { stage: 3, name: "Aeon Dragon", title: "⏳ มังกรนิรันดร์", reqLevel: 10 },
      { stage: 4, name: "Mega Chrono Dragon", title: "🧬 เมก้ามังกรกาลเวลา", reqLevel: 15, isMega: true },
      { stage: 5, name: "Infinity Chrono God", title: "👑⏳ เทพมังกรอนันตกาล", reqLevel: 20, isSupreme: true }
    ],
    "void-seraph": [
      { stage: 1, name: "Dusk Cherub", title: "🪽 ภูตมิติมืด", reqLevel: 1 },
      { stage: 2, name: "Eclipse Angel", title: "🪽 เทพคราส", reqLevel: 5 },
      { stage: 3, name: "Void Seraph", title: "🪽 เทวทูตมิติมืด", reqLevel: 10 },
      { stage: 4, name: "Mega Arch-Seraph", title: "🧬 เมก้าอาร์คเซราฟ", reqLevel: 15, isMega: true },
      { stage: 5, name: "Omnipotent Seraph", title: "👑🪽 มหาเทวทูตนิรันดร์", reqLevel: 20, isSupreme: true }
    ],
    "storm-pegasus": [
      { stage: 1, name: "Gale Foal", title: "🌩️ ลูกม้าพายุ", reqLevel: 1 },
      { stage: 2, name: "Thunder Steed", title: "🌩️ อาชาอัสนี", reqLevel: 5 },
      { stage: 3, name: "Storm Pegasus", title: "🌩️ เพกาซัสพายุ", reqLevel: 10 },
      { stage: 4, name: "Mega Zeus Pegasus", title: "🧬 เมก้าเพกาซัสซุส", reqLevel: 15, isMega: true },
      { stage: 5, name: "Sky Sovereign Pegasus", title: "👑🌩️ เทพเพกาซัสจ้าวฟ้า", reqLevel: 20, isSupreme: true }
    ],
    "crimson-kitsune": [
      { stage: 1, name: "Ruby Kitsune", title: "🦊 ลูกจิ้งจอกทับทิม", reqLevel: 1 },
      { stage: 2, name: "Five-Tail Kitsune", title: "🦊 จิ้งจอกห้าหาง", reqLevel: 5 },
      { stage: 3, name: "Crimson Kitsune", title: "🦊 จิ้งจอกเก้าหางเทพ", reqLevel: 10 },
      { stage: 4, name: "Mega Amaterasu Fox", title: "🧬 เมก้าจิ้งจอกสุริยเทพ", reqLevel: 15, isMega: true },
      { stage: 5, name: "Divine Nine-Tail God", title: "👑🦊 มหาเทพเก้าหาง", reqLevel: 20, isSupreme: true }
    ],
    "thanos": [
      { stage: 1, name: "Thanos", title: "🟣 บอสธานอส", reqLevel: 1 },
      { stage: 2, name: "Warlord Thanos", title: "🟣 ธานอสจอมทัพ", reqLevel: 5 },
      { stage: 3, name: "Titan Thanos", title: "🟣 ไททันธานอส", reqLevel: 10 },
      { stage: 4, name: "Infinity Thanos", title: "🧬 ธานอสถุงมืออินฟินิตี้", reqLevel: 15, isMega: true },
      { stage: 5, name: "Mad Titan Supreme", title: "👑🟣 ธานอสสูงสุด", reqLevel: 20, isSupreme: true }
    ],
    "frieza": [
      { stage: 1, name: "Frieza", title: "❄️ บอสฟรีสเซอร์", reqLevel: 1 },
      { stage: 2, name: "Final Form Frieza", title: "❄️ ฟรีสเซอร์ร่างสมบูรณ์", reqLevel: 5 },
      { stage: 3, name: "Golden Frieza", title: "💛 โกลเด้นฟรีสเซอร์", reqLevel: 10 },
      { stage: 4, name: "Black Frieza", title: "🧬 แบล็คฟรีสเซอร์", reqLevel: 15, isMega: true },
      { stage: 5, name: "Emperor Frieza", title: "👑❄️ จักรพรรดิฟรีสเซอร์", reqLevel: 20, isSupreme: true }
    ],
    "kaido": [
      { stage: 1, name: "Kaido", title: "🐉 บอสไคโด", reqLevel: 1 },
      { stage: 2, name: "Beast Kaido", title: "🐉 ไคโดร้อยอสูร", reqLevel: 5 },
      { stage: 3, name: "Hybrid Kaido", title: "🐉 ไคโดร่างไฮบริด", reqLevel: 10 },
      { stage: 4, name: "Azure Dragon Kaido", title: "🧬 ไคโดมังกรฟ้า", reqLevel: 15, isMega: true },
      { stage: 5, name: "Flame Bagua Kaido", title: "👑🐉 ไคโดเพลิงมังกรสูงสุด", reqLevel: 20, isSupreme: true }
    ],
    "madara": [
      { stage: 1, name: "Madara", title: "🔥 บอสมาดาระ", reqLevel: 1 },
      { stage: 2, name: "Sharingan Madara", title: "🔥 มาดาระเนตรวงแหวน", reqLevel: 5 },
      { stage: 3, name: "Rinnegan Madara", title: "🟣 มาดาระเนตรสังสาระ", reqLevel: 10 },
      { stage: 4, name: "Susanoo Madara", title: "🧬 มาดาระซูซาโนะโอะ", reqLevel: 15, isMega: true },
      { stage: 5, name: "Six Paths Madara", title: "👑🔥 มาดาระเซียนหกวิถี", reqLevel: 20, isSupreme: true }
    ],
    "madara-uchiha": [
      { stage: 1, name: "Madara (Warring States)", title: "🔥 ร่าง 1: เกราะแดงอุจิวะ & พัดกุนไบ", reqLevel: 1 },
      { stage: 2, name: "Perfect Susanoo Madara", title: "💙 ร่าง 2: ซูซาโนะโอะยักษ์สีฟ้าสมบูรณ์", reqLevel: 8, isMega: true },
      { stage: 3, name: "Ten-Tails Six Paths Madara", title: "👑🤍 ร่าง 3: เซียนหกวิถีสิบหาง (แกร่งที่สุด!)", reqLevel: 15, isSupreme: true }
    ],
    "god-emperor-doom": [
      { stage: 1, name: "Sorcerer Supreme Doom", title: "💚✨ ร่าง 1: จอมเวทสูงสุดแห่งแลตเวอเรีย", reqLevel: 1, isMega: true },
      { stage: 2, name: "God Emperor Doom", title: "👑🤍⚡ ร่าง 2: เทพจักรพรรดิผู้สร้างจักรวาล (แกร่งที่สุดในเกม!)", reqLevel: 12, isSupreme: true }
    ],
    "cosmic-spider-man": [
      { stage: 1, name: "Iron Spider Awakened", title: "🕷️✨ ร่าง 1: ไอรอนสไปเดอร์ 4 ขาเหล็กทอง", reqLevel: 1, isMega: true },
      { stage: 2, name: "Cosmic Spider-Man", title: "👑🌌🕷️ ร่าง 2: คอสมิกสไปเดอร์แมน พลังจักรวาล (ระดับ APEX!)", reqLevel: 12, isSupreme: true }
    ],
    "apex-cap": [
      { stage: 1, name: "Captain America", title: "🛡️ ร่าง 1: โล่ไวเบรเนียมแห่งอเวนเจอร์ส", reqLevel: 1, isMega: true },
      { stage: 2, name: "Worthy Captain America", title: "👑🛡️⚡ ร่าง 2: กัปตันผู้คู่ควร (โล่ + ค้อนโยเนียร์ APEX!)", reqLevel: 12, isSupreme: true }
    ],
    "apex-thor": [
      { stage: 1, name: "Thor (Stormbreaker)", title: "⚡ ร่าง 1: เทพสายฟ้าขวานสตอร์มเบรกเกอร์", reqLevel: 1, isMega: true },
      { stage: 2, name: "Rune King Thor", title: "👑⚡🪓 ร่าง 2: รูนคิงธอร์ มหาเทพแอสการ์ด (APEX!)", reqLevel: 12, isSupreme: true }
    ],
    "apex-wanda": [
      { stage: 1, name: "Scarlet Witch", title: "🔮 ร่าง 1: แม่มดพลังเคออสสีแดง", reqLevel: 1, isMega: true },
      { stage: 2, name: "Chaos Nexus Scarlet Witch", title: "👑🔮❤️ ร่าง 2: สการ์เล็ตวิทช์เจ้าแห่งความจริง (APEX!)", reqLevel: 12, isSupreme: true }
    ],
    "iron-man-infinity": [
      { stage: 1, name: "Iron Man Mark LXXXV (Infinity)", title: "👑🔴⚡ ADMIN EXCLUSIVE · แกร่งที่สุดในจักรวาล!", reqLevel: 1, isSupreme: true }
    ]
  };

  function getEvoLine(petId) {
    return EVO_LINES[petId] || EVO_LINES["mochi-cat"];
  }

  function renderAccessorySvg(accId, yOffset = 0) {
    if (!accId || accId === "none") return "";
    if (accId === "crown") {
      return `
        <g class="pet-part-acc" transform="translate(0, ${yOffset})">
          <path d="M74 44 L80 24 L92 35 L100 20 L108 35 L120 24 L126 44 Z" fill="#fbbf24" stroke="#d97706" stroke-width="2.5" stroke-linejoin="round" />
          <circle cx="100" cy="20" r="3.5" fill="#fef08a" />
          <circle cx="80" cy="24" r="2.8" fill="#f472b6" />
          <circle cx="120" cy="24" r="2.8" fill="#38bdf8" />
        </g>
      `;
    }
    if (accId === "ribbon") {
      return `
        <g class="pet-part-acc" transform="translate(0, ${yOffset})">
          <path d="M100 40 C86 28, 74 34, 78 44 C82 52, 92 48, 100 42 Z" fill="#f472b6" stroke="#db2777" stroke-width="2" />
          <path d="M100 40 C114 28, 126 34, 122 44 C118 52, 108 48, 100 42 Z" fill="#f472b6" stroke="#db2777" stroke-width="2" />
          <circle cx="100" cy="41" r="5" fill="#fbcfe8" stroke="#db2777" stroke-width="2" />
        </g>
      `;
    }
    if (accId === "sakura") {
      return `
        <g class="pet-part-acc" transform="translate(22, ${yOffset + 8})">
          <circle cx="100" cy="36" r="6" fill="#fbcfe8" />
          <circle cx="107" cy="41" r="6" fill="#f9a8d4" />
          <circle cx="104" cy="49" r="6" fill="#fbcfe8" />
          <circle cx="96" cy="49" r="6" fill="#f9a8d4" />
          <circle cx="93" cy="41" r="6" fill="#fbcfe8" />
          <circle cx="100" cy="43" r="3.5" fill="#facc15" />
        </g>
      `;
    }
    if (accId === "halo") {
      return `
        <g class="pet-part-acc pet-part-halo" transform="translate(0, ${yOffset})">
          <ellipse cx="100" cy="20" rx="24" ry="7" fill="none" stroke="#fde047" stroke-width="4.5" />
          <ellipse cx="100" cy="20" rx="24" ry="7" fill="none" stroke="#fffbeb" stroke-width="1.8" />
        </g>
      `;
    }
    if (accId === "shades") {
      return `
        <g class="pet-part-shades" transform="translate(0, ${yOffset})">
          <rect x="66" y="75" width="29" height="17" rx="7" fill="#1e293b" stroke="#0f172a" stroke-width="2.5" />
          <rect x="105" y="75" width="29" height="17" rx="7" fill="#1e293b" stroke="#0f172a" stroke-width="2.5" />
          <path d="M95 82 L105 82" stroke="#0f172a" stroke-width="3" />
          <path d="M71 79 L80 79" stroke="rgba(255,255,255,0.45)" stroke-width="2" stroke-linecap="round" />
          <path d="M110 79 L119 79" stroke="rgba(255,255,255,0.45)" stroke-width="2" stroke-linecap="round" />
        </g>
      `;
    }
    if (accId === "wizard_hat") {
      return `
        <g class="pet-part-acc" transform="translate(0, ${yOffset})">
          <ellipse cx="100" cy="44" rx="42" ry="9" fill="#4c1d95" stroke="#fde047" stroke-width="2.2" />
          <path d="M72 44 L100 4 L128 44 Z" fill="#6d28d9" stroke="#fde047" stroke-width="2.2" stroke-linejoin="round" />
          <text x="93" y="34" font-size="13" fill="#fde047">✦</text>
        </g>
      `;
    }
    if (accId === "demon_horns") {
      return `
        <g class="pet-part-acc" transform="translate(0, ${yOffset})">
          <path d="M70 48 Q56 26 74 22 Q74 36 82 44 Z" fill="#dc2626" stroke="#7f1d1d" stroke-width="2" />
          <path d="M130 48 Q144 26 126 22 Q126 36 118 44 Z" fill="#dc2626" stroke="#7f1d1d" stroke-width="2" />
        </g>
      `;
    }
    if (accId === "star_glasses") {
      return `
        <g class="pet-part-shades" transform="translate(0, ${yOffset})">
          <polygon points="81,70 85,78 94,79 87,85 89,93 81,89 73,93 75,85 68,79 77,78" fill="#fde047" stroke="#d97706" stroke-width="2" opacity="0.92" />
          <polygon points="119,70 123,78 132,79 125,85 127,93 119,89 111,93 113,85 106,79 115,78" fill="#fde047" stroke="#d97706" stroke-width="2" opacity="0.92" />
          <line x1="92" y1="82" x2="108" y2="82" stroke="#d97706" stroke-width="2.5" />
        </g>
      `;
    }
    if (accId === "cat_headphones") {
      return `
        <g class="pet-part-acc" transform="translate(0, ${yOffset})">
          <path d="M52 84 C52 34, 148 34, 148 84" fill="none" stroke="#ec4899" stroke-width="6" stroke-linecap="round" />
          <rect x="44" y="72" width="14" height="26" rx="7" fill="#1e293b" stroke="#22d3ee" stroke-width="2.4" />
          <rect x="142" y="72" width="14" height="26" rx="7" fill="#1e293b" stroke="#22d3ee" stroke-width="2.4" />
        </g>
      `;
    }
    if (accId === "flower_crown") {
      return `
        <g class="pet-part-acc" transform="translate(0, ${yOffset})">
          <path d="M64 46 Q100 34 136 46" fill="none" stroke="#16a34a" stroke-width="5" stroke-linecap="round" />
          <circle cx="74" cy="43" r="6.5" fill="#f472b6" /><circle cx="74" cy="43" r="2.5" fill="#fef08a" />
          <circle cx="100" cy="38" r="7.5" fill="#38bdf8" /><circle cx="100" cy="38" r="3" fill="#fef08a" />
          <circle cx="126" cy="43" r="6.5" fill="#fbbf24" /><circle cx="126" cy="43" r="2.5" fill="#ffffff" />
        </g>
      `;
    }
    if (accId === "angel_wings") {
      return `
        <g class="pet-part-acc" transform="translate(0, ${yOffset})">
          <path d="M54 114 C24 102, 16 80, 32 72 C44 68, 52 86, 56 104 Z" fill="#ffffff" stroke="#38bdf8" stroke-width="2.2" />
          <path d="M146 114 C176 102, 184 80, 168 72 C156 68, 148 86, 144 104 Z" fill="#ffffff" stroke="#38bdf8" stroke-width="2.2" />
        </g>
      `;
    }
    if (accId === "golden_aura") {
      return `
        <g class="pet-part-acc pet-mega-aura-ring" transform="translate(0, ${yOffset})">
          <circle cx="100" cy="96" r="74" fill="none" stroke="#fde047" stroke-width="3" stroke-dasharray="10 6" opacity="0.88" />
        </g>
      `;
    }
    if (accId === "charizard_flames") {
      return `
        <g class="pet-part-acc" transform="translate(0, ${yOffset})">
          <path d="M72 44 Q78 16 90 34 Q100 6 110 34 Q122 16 128 44 Q100 38 72 44 Z" fill="#f97316" stroke="#dc2626" stroke-width="2.2" />
          <path d="M84 42 Q92 22 100 32 Q108 22 116 42 Z" fill="#fef08a" />
        </g>
      `;
    }
    if (accId === "gengar_aura") {
      return `
        <g class="pet-part-acc pet-orbit-stars" transform="translate(0, ${yOffset})">
          <circle cx="38" cy="68" r="9" fill="#9333ea" stroke="#f472b6" stroke-width="2" opacity="0.9" />
          <circle cx="162" cy="68" r="9" fill="#9333ea" stroke="#f472b6" stroke-width="2" opacity="0.9" />
          <circle cx="100" cy="18" r="8" fill="#581c87" stroke="#ef4444" stroke-width="2" />
          <circle cx="97" cy="17" r="1.8" fill="#fde047" /><circle cx="103" cy="17" r="1.8" fill="#fde047" />
        </g>
      `;
    }
    if (accId === "mewtwo_psychic") {
      return `
        <g class="pet-part-acc pet-mega-aura-ring" transform="translate(0, ${yOffset})">
          <ellipse cx="100" cy="24" rx="34" ry="9" fill="none" stroke="#c084fc" stroke-width="3.2" />
          <circle cx="66" cy="24" r="5" fill="#e879f9" /><circle cx="134" cy="24" r="5" fill="#e879f9" />
        </g>
      `;
    }
    if (accId === "rayquaza_delta") {
      return `
        <g class="pet-part-acc" transform="translate(0, ${yOffset})">
          <polygon points="100,6 118,36 82,36" fill="none" stroke="#10b981" stroke-width="3.5" stroke-linejoin="round" />
          <polygon points="100,13 111,32 89,32" fill="#fde047" opacity="0.85" />
          <path d="M44 46 Q100 18 156 46" fill="none" stroke="#fde047" stroke-width="3" stroke-linecap="round" opacity="0.9" />
        </g>
      `;
    }
    /* --- Franchise Special Accessories (Pokémon / Dragon Ball / One Piece / Naruto) --- */
    if (accId === "poke_cap") {
      return `
        <g class="pet-part-acc" transform="translate(0, ${yOffset})">
          <path d="M62 50 Q100 18 138 50 Z" fill="#dc2626" stroke="#991b1b" stroke-width="2.4" />
          <path d="M74 48 Q100 32 126 48 Z" fill="#ffffff" />
          <path d="M90 42 Q100 36 110 42" fill="none" stroke="#16a34a" stroke-width="3" stroke-linecap="round" />
          <rect x="56" y="46" width="88" height="7" rx="3.5" fill="#dc2626" stroke="#991b1b" stroke-width="2" />
        </g>
      `;
    }
    if (accId === "poke_ball") {
      return `
        <g class="pet-part-acc pet-orbit-stars" transform="translate(0, ${yOffset})">
          <circle cx="154" cy="54" r="13" fill="#ffffff" stroke="#18181b" stroke-width="2.4" />
          <path d="M141 54 A13 13 0 0 1 167 54 Z" fill="#ef4444" stroke="#18181b" stroke-width="2" />
          <line x1="141" y1="54" x2="167" y2="54" stroke="#18181b" stroke-width="3" />
          <circle cx="154" cy="54" r="4.2" fill="#ffffff" stroke="#18181b" stroke-width="2.2" />
        </g>
      `;
    }
    if (accId === "poke_thunder") {
      return `
        <g class="pet-part-acc pet-orbit-stars" transform="translate(0, ${yOffset})">
          <polygon points="34,42 46,42 38,56 48,56 32,76 38,60 28,60" fill="#fde047" stroke="#ca8a04" stroke-width="1.8" />
          <polygon points="166,42 154,42 162,56 152,56 168,76 162,60 172,60" fill="#fde047" stroke="#ca8a04" stroke-width="1.8" />
        </g>
      `;
    }
    if (accId === "db_4star") {
      return `
        <g class="pet-part-acc pet-orbit-stars" transform="translate(0, ${yOffset})">
          <circle cx="156" cy="52" r="14" fill="#f97316" stroke="#c2410c" stroke-width="2.2" />
          <circle cx="151" cy="46" r="4" fill="#fef08a" opacity="0.65" />
          <text x="148" y="54" font-size="7" fill="#dc2626">★★</text>
          <text x="148" y="61" font-size="7" fill="#dc2626">★★</text>
        </g>
      `;
    }
    if (accId === "db_nimbus") {
      return `
        <g class="pet-part-acc" transform="translate(0, ${yOffset})">
          <path d="M36 164 Q44 148 64 152 Q84 140 104 150 Q126 140 144 152 Q164 150 164 166 Q100 178 36 164 Z" fill="#fde047" stroke="#d97706" stroke-width="2.2" opacity="0.92" />
        </g>
      `;
    }
    if (accId === "db_scouter") {
      return `
        <g class="pet-part-shades" transform="translate(0, ${yOffset})">
          <rect x="106" y="72" width="32" height="18" rx="5" fill="rgba(34,197,94,0.45)" stroke="#16a34a" stroke-width="2.4" />
          <rect x="136" y="75" width="9" height="14" rx="3" fill="#e2e8f0" stroke="#475569" stroke-width="1.8" />
          <circle cx="122" cy="81" r="4" fill="none" stroke="#86efac" stroke-width="1.4" />
        </g>
      `;
    }
    if (accId === "op_strawhat") {
      return `
        <g class="pet-part-acc" transform="translate(0, ${yOffset})">
          <ellipse cx="100" cy="48" rx="48" ry="11" fill="#facc15" stroke="#a16207" stroke-width="2.4" />
          <path d="M70 48 C70 22, 130 22, 130 48 Z" fill="#facc15" stroke="#a16207" stroke-width="2.4" />
          <path d="M72 44 Q100 52 128 44 L130 48 Q100 56 70 48 Z" fill="#dc2626" />
        </g>
      `;
    }
    if (accId === "op_gumfruit") {
      return `
        <g class="pet-part-acc pet-orbit-stars" transform="translate(0, ${yOffset})">
          <circle cx="44" cy="54" r="13" fill="#9333ea" stroke="#581c87" stroke-width="2.2" />
          <path d="M44 41 Q48 33 54 35" fill="none" stroke="#22c55e" stroke-width="3" stroke-linecap="round" />
          <text x="37" y="59" font-size="11" fill="#e9d5ff">🌀</text>
        </g>
      `;
    }
    if (accId === "op_jolly") {
      return `
        <g class="pet-part-acc" transform="translate(0, ${yOffset})">
          <rect x="142" y="26" width="34" height="24" rx="4" fill="#18181b" stroke="#facc15" stroke-width="1.8" />
          <line x1="142" y1="24" x2="142" y2="72" stroke="#78350f" stroke-width="3" stroke-linecap="round" />
          <text x="150" y="43" font-size="13">☠️</text>
        </g>
      `;
    }
    if (accId === "nr_headband") {
      return `
        <g class="pet-part-acc" transform="translate(0, ${yOffset})">
          <rect x="62" y="46" width="76" height="12" rx="5" fill="#1e293b" />
          <rect x="80" y="47" width="40" height="10" rx="3" fill="#cbd5e1" stroke="#475569" stroke-width="1.5" />
          <text x="95" y="55" font-size="8.5" fill="#1e293b">🌀</text>
        </g>
      `;
    }
    if (accId === "nr_kunai") {
      return `
        <g class="pet-part-acc pet-orbit-stars" transform="translate(0, ${yOffset})">
          <path d="M156 26 L166 44 L156 54 L146 44 Z" fill="#cbd5e1" stroke="#334155" stroke-width="2" />
          <rect x="154" y="54" width="4" height="14" fill="#fde047" />
          <circle cx="156" cy="71" r="4" fill="none" stroke="#334155" stroke-width="2" />
        </g>
      `;
    }
    if (accId === "nr_rasengan") {
      return `
        <g class="pet-part-acc pet-orbit-stars" transform="translate(0, ${yOffset})">
          <circle cx="42" cy="56" r="14" fill="#38bdf8" opacity="0.88" />
          <circle cx="42" cy="56" r="9" fill="#bae6fd" />
          <circle cx="42" cy="56" r="4.5" fill="#ffffff" />
        </g>
      `;
    }
    /* --- Avengers: Doomsday Signature Accessories --- */
    if (accId === "av_doom_mask") {
      return `
        <g class="pet-part-acc" transform="translate(0, ${yOffset})">
          <path d="M68 48 C68 20, 132 20, 132 48 L126 56 L74 56 Z" fill="#15803d" stroke="#052e16" stroke-width="2.2" />
          <rect x="80" y="34" width="40" height="18" rx="6" fill="#cbd5e1" stroke="#475569" stroke-width="2" />
          <circle cx="91" cy="43" r="3.2" fill="#4ade80" /><circle cx="109" cy="43" r="3.2" fill="#4ade80" />
        </g>
      `;
    }
    if (accId === "av_arc_reactor") {
      return `
        <g class="pet-part-acc pet-orbit-stars" transform="translate(0, ${yOffset})">
          <circle cx="100" cy="134" r="13" fill="#0ea5e9" stroke="#e0f2fe" stroke-width="2.5" opacity="0.92" />
          <circle cx="100" cy="134" r="7" fill="#ffffff" />
        </g>
      `;
    }
    if (accId === "av_mjolnir") {
      return `
        <g class="pet-part-acc pet-orbit-stars" transform="translate(0, ${yOffset})">
          <rect x="142" y="34" width="32" height="20" rx="4" fill="#94a3b8" stroke="#334155" stroke-width="2.2" />
          <rect x="155" y="54" width="6" height="20" rx="2" fill="#78350f" />
          <text x="146" y="49" font-size="11" fill="#38bdf8">⚡</text>
        </g>
      `;
    }
    if (accId === "av_cap_shield") {
      return `
        <g class="pet-part-acc pet-orbit-stars" transform="translate(0, ${yOffset})">
          <circle cx="42" cy="60" r="16" fill="#dc2626" stroke="#991b1b" stroke-width="2" />
          <circle cx="42" cy="60" r="11" fill="#ffffff" />
          <circle cx="42" cy="60" r="7" fill="#1d4ed8" />
          <text x="37" y="64" font-size="10" fill="#ffffff">★</text>
        </g>
      `;
    }
    return "";
  }

  function renderStage3Wings(primary = "#fde047", stroke = "#d97706") {
    return `
      <g class="pet-mega-wings">
        <g class="pet-wing-left">
          <path d="M62 126 C26 104, 10 72, 26 56 C42 46, 58 70, 66 96 C44 86, 22 92, 26 108 C30 120, 48 124, 62 126 Z" fill="${primary}" stroke="${stroke}" stroke-width="2.4" opacity="0.92" />
        </g>
        <g class="pet-wing-right">
          <path d="M138 126 C174 104, 190 72, 174 56 C158 46, 142 70, 134 96 C156 86, 178 92, 174 108 C170 120, 152 124, 138 126 Z" fill="${primary}" stroke="${stroke}" stroke-width="2.4" opacity="0.92" />
        </g>
      </g>
    `;
  }

  function renderOrbitingStars(color = "#fde047") {
    return `
      <g class="pet-orbit-stars">
        <text x="18" y="64" font-size="14" fill="${color}">✦</text>
        <text x="170" y="54" font-size="16" fill="${color}">✧</text>
        <text x="174" y="138" font-size="12" fill="${color}">✦</text>
      </g>
    `;
  }

  function renderEyesAndMouth(eyeY = 84, mouthY = 98, eyeColor = "#2d2235", glowPupil = "#ffffff") {
    return `
      <g class="pet-eyes-normal">
        <g class="pet-eye-blink">
          <ellipse cx="81" cy="${eyeY}" rx="7.5" ry="9" fill="${eyeColor}" />
          <ellipse cx="119" cy="${eyeY}" rx="7.5" ry="9" fill="${eyeColor}" />
          <g class="pet-pupils">
            <circle cx="83" cy="${eyeY - 2.5}" r="3.1" fill="${glowPupil}" />
            <circle cx="79" cy="${eyeY + 3}" r="1.4" fill="${glowPupil}" opacity="0.85" />
            <circle cx="121" cy="${eyeY - 2.5}" r="3.1" fill="${glowPupil}" />
            <circle cx="117" cy="${eyeY + 3}" r="1.4" fill="${glowPupil}" opacity="0.85" />
          </g>
        </g>
      </g>
      <g class="pet-eyes-happy">
        <path d="M72 ${eyeY + 3} Q81 ${eyeY - 8} 90 ${eyeY + 3}" fill="none" stroke="${eyeColor}" stroke-width="3.6" stroke-linecap="round" />
        <path d="M110 ${eyeY + 3} Q119 ${eyeY - 8} 128 ${eyeY + 3}" fill="none" stroke="${eyeColor}" stroke-width="3.6" stroke-linecap="round" />
      </g>
      <g class="pet-eyes-sleep">
        <path d="M73 ${eyeY + 1} Q81 ${eyeY + 6} 89 ${eyeY + 1}" fill="none" stroke="${eyeColor}" stroke-width="3.2" stroke-linecap="round" />
        <path d="M111 ${eyeY + 1} Q119 ${eyeY + 6} 127 ${eyeY + 1}" fill="none" stroke="${eyeColor}" stroke-width="3.2" stroke-linecap="round" />
      </g>
      <ellipse class="pet-cheek" cx="65" cy="${eyeY + 11}" rx="7.5" ry="4.5" fill="#fb7185" opacity="0.45" />
      <ellipse class="pet-cheek" cx="135" cy="${eyeY + 11}" rx="7.5" ry="4.5" fill="#fb7185" opacity="0.45" />
      <g class="pet-mouth-normal">
        <path d="M93 ${mouthY} Q96.5 ${mouthY + 5} 100 ${mouthY} Q103.5 ${mouthY + 5} 107 ${mouthY}" fill="none" stroke="${eyeColor}" stroke-width="2.6" stroke-linecap="round" />
      </g>
      <g class="pet-mouth-eat">
        <ellipse cx="100" cy="${mouthY + 3}" rx="6.5" ry="6" fill="#f43f5e" stroke="${eyeColor}" stroke-width="2.2" />
        <ellipse cx="100" cy="${mouthY + 6}" rx="4" ry="2.2" fill="#fda4af" />
      </g>
    `;
  }

  /* ==================== 1. MOCHI CAT (MEGA = SERAPH ANGELIC) ==================== */
  function renderMochiCat(accId, evoStage = 1) {
    const isEvo2 = evoStage >= 2;
    const isEvo3 = evoStage >= 3;
    const isMega = evoStage >= 4;
    const isSecret = evoStage >= 5;
    return `
      <svg class="pet-live-svg evo-form-${evoStage}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        ${
          isSecret
            ? `<!-- Secret Archangel 6-Wing Seraphim & Divine Sun-Moon Ring -->
               <circle class="pet-mega-aura-ring" cx="100" cy="96" r="88" fill="none" stroke="#fde047" stroke-width="3.2" stroke-dasharray="14 6 4 6" opacity="0.92" />
               <g class="pet-mega-wings">
                 <g class="pet-wing-left">
                   <path d="M62 110 C10 72, -2 24, 24 12 C48 8, 64 52, 70 86 Z" fill="#ffffff" stroke="#fbbf24" stroke-width="2.4" />
                   <path d="M62 126 C12 98, 0 58, 22 44 C42 38, 60 72, 68 100 Z" fill="#fef08a" stroke="#f59e0b" stroke-width="2.2" />
                   <path d="M58 142 C20 132, 6 116, 20 102 C36 96, 50 116, 58 142 Z" fill="#e0f2fe" stroke="#38bdf8" stroke-width="2" />
                 </g>
                 <g class="pet-wing-right">
                   <path d="M138 110 C190 72, 202 24, 176 12 C152 8, 136 52, 130 86 Z" fill="#ffffff" stroke="#fbbf24" stroke-width="2.4" />
                   <path d="M138 126 C188 98, 200 58, 178 44 C158 38, 140 72, 132 100 Z" fill="#fef08a" stroke="#f59e0b" stroke-width="2.2" />
                   <path d="M142 142 C180 132, 194 116, 180 102 C164 96, 150 116, 142 142 Z" fill="#e0f2fe" stroke="#38bdf8" stroke-width="2" />
                 </g>
               </g>
               <path class="pet-orbit-stars" d="M14 146 Q100 192 186 146" fill="none" stroke="#38bdf8" stroke-width="5.5" stroke-linecap="round" opacity="0.88" />`
            : isMega
            ? `<!-- Mega Seraph Sacred Back Halo & Double Feathered Angel Wings -->
               <circle class="pet-mega-aura-ring" cx="100" cy="96" r="78" fill="none" stroke="#fde047" stroke-width="2.5" stroke-dasharray="8 6" opacity="0.75" />
               <g class="pet-mega-wings">
                 <g class="pet-wing-left">
                   <path d="M62 124 C16 96, 2 52, 22 36 C42 28, 60 62, 68 92 C40 78, 12 84, 18 106 C24 122, 46 124, 62 124 Z" fill="#ffffff" stroke="#f59e0b" stroke-width="2.6" />
                   <path d="M58 136 C24 126, 8 112, 20 100 C34 94, 48 110, 58 136 Z" fill="#fef08a" stroke="#d97706" stroke-width="2" />
                 </g>
                 <g class="pet-wing-right">
                   <path d="M138 124 C184 96, 198 52, 178 36 C158 28, 140 62, 132 92 C160 78, 188 84, 182 106 C176 122, 154 124, 138 124 Z" fill="#ffffff" stroke="#f59e0b" stroke-width="2.6" />
                   <path d="M142 136 C176 126, 192 112, 180 100 C166 94, 152 110, 142 136 Z" fill="#fef08a" stroke="#d97706" stroke-width="2" />
                 </g>
               </g>
               <!-- Floating Celestial Silk Ribbon -->
               <path class="pet-orbit-stars" d="M22 140 Q100 184 178 140" fill="none" stroke="#fef08a" stroke-width="5" stroke-linecap="round" opacity="0.82" />`
            : isEvo3
            ? renderStage3Wings("#fef08a", "#d97706")
            : ""
        }
        ${isEvo2 ? renderOrbitingStars(isMega ? "#fde047" : isEvo3 ? "#fbbf24" : "#c084fc") : ""}

        <g class="pet-part-tail">
          <path d="M138 148 C168 144, 178 112, 162 96 C154 88, 145 96, 150 105 C158 118, 152 134, 134 137 Z" fill="${isMega ? "#ffffff" : isEvo3 ? "#fef3c7" : "#fef3e2"}" stroke="${isEvo3 ? "#d97706" : "#d6c5b3"}" stroke-width="3" stroke-linejoin="round" />
          ${
            isEvo2
              ? `<path d="M140 154 C178 156, 188 128, 174 114 C166 108, 158 116, 162 124 C168 134, 160 144, 138 144 Z" fill="${isMega ? "#fef08a" : "#e9d5ff"}" stroke="${isMega ? "#d97706" : "#9333ea"}" stroke-width="2.5" />`
              : ""
          }
        </g>

        <g class="pet-paw-left"><ellipse cx="78" cy="168" rx="14" ry="11" fill="#f7e7d3" stroke="${isMega ? "#f59e0b" : "#d6c5b3"}" stroke-width="2.8" /></g>
        <g class="pet-paw-right"><ellipse cx="122" cy="168" rx="14" ry="11" fill="#f7e7d3" stroke="${isMega ? "#f59e0b" : "#d6c5b3"}" stroke-width="2.8" /></g>

        <ellipse cx="100" cy="136" rx="46" ry="38" fill="${isMega ? "#ffffff" : "#fffaf2"}" stroke="${isEvo3 ? "#d97706" : "#d6c5b3"}" stroke-width="3" />
        <ellipse cx="100" cy="142" rx="28" ry="22" fill="#ffffff" opacity="0.9" />

        ${
          isEvo2
            ? `<path d="M62 118 Q100 136 138 118 L146 134 Q100 146 56 132 Z" fill="${isMega ? "#fef08a" : isEvo3 ? "#9333ea" : "#a855f7"}" stroke="${isMega ? "#d97706" : isEvo3 ? "#fbbf24" : "#7e22ce"}" stroke-width="2.2" />`
            : ""
        }

        <g class="pet-paw-right"><ellipse cx="83" cy="164" rx="12" ry="10" fill="#fffaf2" stroke="${isMega ? "#f59e0b" : "#d6c5b3"}" stroke-width="2.8" /></g>
        <g class="pet-paw-left"><ellipse cx="117" cy="164" rx="12" ry="10" fill="#fffaf2" stroke="${isMega ? "#f59e0b" : "#d6c5b3"}" stroke-width="2.8" /></g>

        <g class="pet-part-head">
          <g class="pet-ear-left">
            <path d="M58 66 L50 ${isEvo2 ? "22" : "30"} L82 48 Z" fill="${isMega ? "#ffffff" : "#fffaf2"}" stroke="${isEvo3 ? "#d97706" : "#d6c5b3"}" stroke-width="3" stroke-linejoin="round" />
            <path d="M61 60 L56 ${isEvo2 ? "33" : "39"} L76 50 Z" fill="${isMega ? "#fde047" : "#fbcfe8"}" />
          </g>
          <g class="pet-ear-right">
            <path d="M142 66 L150 ${isEvo2 ? "22" : "30"} L118 48 Z" fill="${isMega ? "#ffffff" : "#fffaf2"}" stroke="${isEvo3 ? "#d97706" : "#d6c5b3"}" stroke-width="3" stroke-linejoin="round" />
            <path d="M139 60 L144 ${isEvo2 ? "33" : "39"} L124 50 Z" fill="${isMega ? "#fde047" : "#fbcfe8"}" />
          </g>

          <ellipse cx="100" cy="84" rx="49" ry="42" fill="${isMega ? "#ffffff" : "#fffaf2"}" stroke="${isEvo3 ? "#d97706" : "#d6c5b3"}" stroke-width="3" />
          ${
            isMega
              ? `<polygon points="100,45 109,57 100,68 91,57" fill="#38bdf8" stroke="#fbbf24" stroke-width="2.4" />
                 <g class="pet-part-halo">
                   <ellipse cx="100" cy="16" rx="30" ry="8" fill="none" stroke="#fde047" stroke-width="5" />
                   <text x="93" y="21" font-size="14" fill="#f59e0b">✦</text>
                 </g>`
              : isEvo2
              ? `<polygon points="100,48 107,58 100,67 93,58" fill="${isEvo3 ? "#fbbf24" : "#a855f7"}" stroke="#ffffff" stroke-width="1.8" />`
              : `<path d="M93 47 L93 55 M100 45 L100 56 M107 47 L107 55" stroke="#e2d1be" stroke-width="3" stroke-linecap="round" />`
          }
          <path d="M46 86 L60 88 M45 94 L60 93 M154 86 L140 88 M155 94 L140 93" stroke="#cbb8a4" stroke-width="2.2" stroke-linecap="round" />
          <polygon points="97,91 103,91 100,95" fill="#fb7185" />
          ${renderEyesAndMouth(82, 97, isMega ? "#7c2d12" : "#2e2235", isMega ? "#fef08a" : "#ffffff")}
          ${renderAccessorySvg(accId, 0)}
        </g>

        <path d="M68 117 Q100 129 132 117" fill="none" stroke="${isEvo3 ? "#f59e0b" : "#a855f7"}" stroke-width="7" stroke-linecap="round" />
        <circle cx="100" cy="127" r="7.5" fill="#fbbf24" stroke="#d97706" stroke-width="2" />
      </svg>
    `;
  }

  /* ==================== 2. BOBA SHIBA (MEGA = SAMURAI SHOGUN) ==================== */
  function renderBobaShiba(accId, evoStage = 1) {
    const isEvo2 = evoStage >= 2;
    const isEvo3 = evoStage >= 3;
    const isMega = evoStage >= 4;
    const isSecret = evoStage >= 5;
    return `
      <svg class="pet-live-svg evo-form-${evoStage}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        ${
          isSecret
            ? `<!-- Secret Oni Demon Shogun Aura, Dual Lightning Katanas & 3 Spirit Orbs -->
               <circle class="pet-mega-aura-ring" cx="100" cy="96" r="86" fill="none" stroke="#ef4444" stroke-width="3.6" stroke-dasharray="16 8" opacity="0.9" />
               <g class="pet-orbit-stars">
                 <circle cx="22" cy="52" r="10" fill="#18181b" stroke="#ef4444" stroke-width="2.5" /><text x="16" y="56" font-size="11" fill="#fde047">鬼</text>
                 <circle cx="178" cy="52" r="10" fill="#18181b" stroke="#ef4444" stroke-width="2.5" /><text x="172" y="56" font-size="11" fill="#fde047">鬼</text>
                 <circle cx="100" cy="14" r="10" fill="#7f1d1d" stroke="#fde047" stroke-width="2.5" /><text x="94" y="18" font-size="11" fill="#fde047">🔥</text>
               </g>
               <g class="pet-mega-wings">
                 <line x1="16" y1="22" x2="184" y2="174" stroke="#18181b" stroke-width="10" stroke-linecap="round" />
                 <line x1="16" y1="22" x2="184" y2="174" stroke="#ef4444" stroke-width="4" stroke-linecap="round" />
                 <line x1="184" y1="22" x2="16" y2="174" stroke="#18181b" stroke-width="10" stroke-linecap="round" />
                 <line x1="184" y1="22" x2="16" y2="174" stroke="#fde047" stroke-width="4" stroke-linecap="round" />
               </g>`
            : isMega
            ? `<!-- Mega Shogun Crossed Glowing Katanas & Flame Aura -->
               <g class="pet-mega-wings">
                 <line x1="26" y1="32" x2="174" y2="164" stroke="#e2e8f0" stroke-width="7" stroke-linecap="round" />
                 <line x1="26" y1="32" x2="174" y2="164" stroke="#f59e0b" stroke-width="2.4" stroke-linecap="round" />
                 <line x1="174" y1="32" x2="26" y2="164" stroke="#e2e8f0" stroke-width="7" stroke-linecap="round" />
                 <line x1="174" y1="32" x2="26" y2="164" stroke="#ef4444" stroke-width="2.4" stroke-linecap="round" />
                 <circle cx="32" cy="38" r="7" fill="#dc2626" stroke="#fbbf24" stroke-width="2.5" />
                 <circle cx="168" cy="38" r="7" fill="#dc2626" stroke="#fbbf24" stroke-width="2.5" />
               </g>`
            : isEvo3
            ? renderStage3Wings("#fde68a", "#b45309")
            : ""
        }
        ${isEvo2 ? renderOrbitingStars(isMega ? "#ef4444" : "#f59e0b") : ""}

        ${
          isEvo2
            ? `<path d="M58 114 L30 166 Q100 180 170 166 L142 114 Z" fill="${isMega ? "#7f1d1d" : isEvo3 ? "#b91c1c" : "#ef4444"}" stroke="#fbbf24" stroke-width="${isMega ? "3.2" : "2.4"}" />`
            : ""
        }

        <g class="pet-part-tail">
          <path d="M138 144 C166 138, 174 114, 158 104 C146 98, 138 112, 148 118 C154 122, 146 132, 135 134 Z" fill="${isEvo3 ? "#fbbf24" : "#f59e0b"}" stroke="#b45309" stroke-width="2.8" />
        </g>

        <g class="pet-paw-left"><ellipse cx="77" cy="168" rx="14" ry="11" fill="#fef3c7" stroke="#d97706" stroke-width="2.6" /></g>
        <g class="pet-paw-right"><ellipse cx="123" cy="168" rx="14" ry="11" fill="#fef3c7" stroke="#d97706" stroke-width="2.6" /></g>

        <ellipse cx="100" cy="137" rx="45" ry="37" fill="${isEvo3 ? "#fbbf24" : "#f5b041"}" stroke="#b45309" stroke-width="2.8" />
        <ellipse cx="100" cy="144" rx="28" ry="25" fill="#fffbeb" />

        <!-- Shogun Shoulder Armor Plates on Mega -->
        ${
          isMega
            ? `<path d="M46 122 Q56 108 72 120 L66 142 Q50 138 46 122 Z" fill="#b91c1c" stroke="#fbbf24" stroke-width="2.6" />
               <path d="M154 122 Q144 108 128 120 L134 142 Q150 138 154 122 Z" fill="#b91c1c" stroke="#fbbf24" stroke-width="2.6" />`
            : ""
        }

        <!-- Boba Cup -->
        <g transform="translate(86, 126)">
          <path d="M4 12 L24 12 L21 34 L7 34 Z" fill="${isMega ? "#fbbf24" : isEvo3 ? "#fef08a" : "#fde68a"}" stroke="#92400e" stroke-width="2.2" />
          <rect x="2" y="9" width="24" height="4" rx="2" fill="${isMega ? "#dc2626" : "#f472b6"}" />
          <line x1="14" y1="0" x2="14" y2="11" stroke="#db2777" stroke-width="3" stroke-linecap="round" />
          <circle cx="10" cy="29" r="2.2" fill="#451a03" />
          <circle cx="15" cy="30" r="2.2" fill="#451a03" />
          <circle cx="19" cy="28" r="2.2" fill="#451a03" />
        </g>

        <g class="pet-paw-right"><ellipse cx="82" cy="164" rx="12" ry="10" fill="#fffbeb" stroke="#d97706" stroke-width="2.6" /></g>
        <g class="pet-paw-left"><ellipse cx="118" cy="164" rx="12" ry="10" fill="#fffbeb" stroke="#d97706" stroke-width="2.6" /></g>

        <g class="pet-part-head">
          <g class="pet-ear-left">
            <path d="M58 64 L52 ${isEvo2 ? "22" : "28"} L84 48 Z" fill="${isEvo3 ? "#fbbf24" : "#f5b041"}" stroke="#b45309" stroke-width="2.8" stroke-linejoin="round" />
          </g>
          <g class="pet-ear-right">
            <path d="M142 64 L148 ${isEvo2 ? "22" : "28"} L116 48 Z" fill="${isEvo3 ? "#fbbf24" : "#f5b041"}" stroke="#b45309" stroke-width="2.8" stroke-linejoin="round" />
          </g>

          <ellipse cx="100" cy="84" rx="49" ry="41" fill="${isEvo3 ? "#fbbf24" : "#f5b041"}" stroke="#b45309" stroke-width="2.8" />
          <path d="M56 90 Q76 78 100 84 Q124 78 144 90 Q142 122 100 124 Q58 122 56 90 Z" fill="#fffbeb" />
          <ellipse cx="80" cy="68" rx="6" ry="3.5" fill="#fffbeb" />
          <ellipse cx="120" cy="68" rx="6" ry="3.5" fill="#fffbeb" />
          <ellipse cx="100" cy="91" rx="4.5" ry="3.2" fill="#451a03" />

          <!-- Mega Shogun Kabuto Helmet & Golden Crescent Horn! -->
          ${
            isMega
              ? `<path d="M52 62 Q100 28 148 62 L140 70 Q100 50 60 70 Z" fill="#991b1b" stroke="#fbbf24" stroke-width="3" />
                 <path d="M68 42 Q100 62 132 42 Q100 44 68 42 Z" fill="#fde047" stroke="#b45309" stroke-width="2.2" />
                 <circle cx="100" cy="48" r="6" fill="#ef4444" stroke="#fde047" stroke-width="2" />`
              : isEvo2
              ? `<polygon points="100,48 106,57 100,65 94,57" fill="#ef4444" stroke="#fef08a" stroke-width="1.6" />`
              : ""
          }

          ${renderEyesAndMouth(83, 97, "#3b1d0a", isMega ? "#fde047" : "#ffffff")}
          ${renderAccessorySvg(accId, 0)}
        </g>
      </svg>
    `;
  }

  /* ==================== 3. STAR FOX (MEGA = CYBERPUNK NEON KITSUNE) ==================== */
  function renderStarFox(accId, evoStage = 1) {
    const isEvo2 = evoStage >= 2;
    const isEvo3 = evoStage >= 3;
    const isMega = evoStage >= 4;
    const isSecret = evoStage >= 5;
    return `
      <svg class="pet-live-svg evo-form-${evoStage}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        ${
          isSecret
            ? `<!-- Secret Nine-Tailed Cyber Goddess Matrix Halo + Extra Fan Tails -->
               <polygon class="pet-mega-aura-ring" points="100,6 182,52 182,148 100,194 18,148 18,52" fill="none" stroke="#e879f9" stroke-width="3.4" stroke-dasharray="12 5" opacity="0.92" />
               <g class="pet-part-tail">
                 <path d="M100 124 C74 44, 52 20, 74 36 C88 46, 94 84, 100 124 Z" fill="#fde047" stroke="#e879f9" stroke-width="2.2" />
                 <path d="M100 124 C126 44, 148 20, 126 36 C112 46, 106 84, 100 124 Z" fill="#22d3ee" stroke="#fde047" stroke-width="2.2" />
                 <path d="M100 128 C162 46, 198 54, 178 78 C160 98, 130 114, 100 128 Z" fill="#f43f5e" stroke="#22d3ee" stroke-width="2.2" />
                 <path d="M100 128 C38 46, 2 54, 22 78 C40 98, 70 114, 100 128 Z" fill="#a855f7" stroke="#fde047" stroke-width="2.2" />
               </g>`
            : isMega
            ? `<!-- Mega Cyber Hex-Ring & Neon Plasma Halo -->
               <polygon class="pet-mega-aura-ring" points="100,12 174,56 174,144 100,188 26,144 26,56" fill="none" stroke="#22d3ee" stroke-width="3" stroke-dasharray="10 6" opacity="0.82" />`
            : isEvo3
            ? renderStage3Wings("#f9a8d4", "#9333ea")
            : ""
        }
        ${isEvo2 ? renderOrbitingStars(isMega ? "#22d3ee" : "#fde047") : ""}

        <g class="pet-part-tail">
          <path d="M132 146 C174 150, 192 108, 174 84 C162 70, 140 86, 144 106 C146 118, 142 132, 128 136 Z" fill="${isMega ? "#22d3ee" : "#c084fc"}" stroke="${isMega ? "#0e7490" : "#7e22ce"}" stroke-width="2.8" />
          ${
            isEvo2
              ? `<path d="M68 146 C26 150, 10 112, 28 88 C40 74, 58 90, 56 108 C54 120, 58 132, 72 136 Z" fill="${isMega ? "#e879f9" : "#e879f9"}" stroke="${isMega ? "#06b6d4" : "#7e22ce"}" stroke-width="2.6" />
                 <path d="M136 154 C182 164, 196 132, 180 118 C168 112, 154 126, 154 136 Z" fill="${isMega ? "#f43f5e" : "#f472b6"}" stroke="${isMega ? "#22d3ee" : "#9333ea"}" stroke-width="2.4" />`
              : ""
          }
          ${
            isEvo3
              ? `<path d="M62 154 C18 164, 6 132, 22 118 C34 112, 46 126, 46 136 Z" fill="${isMega ? "#38bdf8" : "#fde047"}" stroke="${isMega ? "#a855f7" : "#9333ea"}" stroke-width="2.4" />
                 <path d="M100 130 C138 68, 166 54, 154 88 C144 110, 126 122, 100 130 Z" fill="${isMega ? "#c084fc" : "#ddd6fe"}" stroke="${isMega ? "#22d3ee" : "#7e22ce"}" stroke-width="2.2" opacity="0.88" />`
              : ""
          }
          ${
            isMega
              ? `<path d="M100 130 C62 68, 34 54, 46 88 C56 110, 74 122, 100 130 Z" fill="#22d3ee" stroke="#e879f9" stroke-width="2.2" opacity="0.88" />`
              : ""
          }
        </g>

        <g class="pet-paw-left"><ellipse cx="78" cy="168" rx="13" ry="10" fill="${isMega ? "#1e1b4b" : "#e9d5ff"}" stroke="${isMega ? "#22d3ee" : "#7e22ce"}" stroke-width="2.5" /></g>
        <g class="pet-paw-right"><ellipse cx="122" cy="168" rx="13" ry="10" fill="${isMega ? "#1e1b4b" : "#e9d5ff"}" stroke="${isMega ? "#22d3ee" : "#7e22ce"}" stroke-width="2.5" /></g>

        <ellipse cx="100" cy="138" rx="42" ry="35" fill="${isMega ? "#312e81" : "#f5d0fe"}" stroke="${isMega ? "#22d3ee" : "#9333ea"}" stroke-width="2.8" />
        <ellipse cx="100" cy="144" rx="25" ry="22" fill="${isMega ? "#e0f2fe" : "#ffffff"}" opacity="0.92" />

        <g class="pet-paw-right"><ellipse cx="84" cy="164" rx="11" ry="9.5" fill="${isMega ? "#e0f2fe" : "#ffffff"}" stroke="${isMega ? "#e879f9" : "#9333ea"}" stroke-width="2.5" /></g>
        <g class="pet-paw-left"><ellipse cx="116" cy="164" rx="11" ry="9.5" fill="${isMega ? "#e0f2fe" : "#ffffff"}" stroke="${isMega ? "#e879f9" : "#9333ea"}" stroke-width="2.5" /></g>

        <g class="pet-part-head">
          <g class="pet-ear-left">
            <path d="M60 66 L38 ${isEvo2 ? "14" : "20"} L86 48 Z" fill="${isMega ? "#1e1b4b" : "#e879f9"}" stroke="${isMega ? "#22d3ee" : "#9333ea"}" stroke-width="2.8" stroke-linejoin="round" />
            <path d="M62 58 L49 ${isEvo2 ? "25" : "31"} L77 49 Z" fill="${isMega ? "#22d3ee" : "#fef08a"}" />
          </g>
          <g class="pet-ear-right">
            <path d="M140 66 L162 ${isEvo2 ? "14" : "20"} L114 48 Z" fill="${isMega ? "#1e1b4b" : "#e879f9"}" stroke="${isMega ? "#e879f9" : "#9333ea"}" stroke-width="2.8" stroke-linejoin="round" />
            <path d="M138 58 L151 ${isEvo2 ? "25" : "31"} L123 49 Z" fill="${isMega ? "#e879f9" : "#fef08a"}" />
          </g>

          <ellipse cx="100" cy="84" rx="48" ry="40" fill="${isMega ? "#312e81" : "#f5d0fe"}" stroke="${isMega ? "#22d3ee" : "#9333ea"}" stroke-width="2.8" />
          <path d="M58 92 Q78 82 100 88 Q122 82 142 92 Q138 121 100 123 Q62 121 58 92 Z" fill="${isMega ? "#f0f9ff" : "#ffffff"}" />
          <polygon points="97,91 103,91 100,95" fill="${isMega ? "#06b6d4" : "#9333ea"}" />

          ${renderEyesAndMouth(82, 97, isMega ? "#0f172a" : "#3b0764", isMega ? "#22d3ee" : "#ffffff")}

          <!-- Mega Cyber Neon Visor -->
          ${
            isMega
              ? `<path d="M58 75 L142 75 L134 90 L106 90 L100 84 L94 90 L66 90 Z" fill="rgba(34, 211, 238, 0.34)" stroke="#22d3ee" stroke-width="2.4" />
                 <line x1="66" y1="81" x2="88" y2="81" stroke="#ffffff" stroke-width="2" opacity="0.7" />`
              : isEvo2
              ? `<text x="93" y="61" font-size="14" fill="#fbbf24">🌙</text>`
              : ""
          }
          ${renderAccessorySvg(accId, 0)}
        </g>

        <path d="M72 117 Q100 128 128 117" fill="none" stroke="${isMega ? "#22d3ee" : isEvo3 ? "#fbbf24" : "#6366f1"}" stroke-width="6" stroke-linecap="round" />
      </svg>
    `;
  }

  /* ==================== 4. COSMIC SLIME (MEGA = VOID EMPEROR BLACK-HOLE) ==================== */
  function renderCosmicSlime(accId, evoStage = 1) {
    const isEvo2 = evoStage >= 2;
    const isEvo3 = evoStage >= 3;
    const isMega = evoStage >= 4;
    return `
      <svg class="pet-live-svg evo-form-${evoStage}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <radialGradient id="slimeGrad${evoStage}" cx="40%" cy="30%" r="70%">
            <stop offset="0%" stop-color="${isMega ? "#f43f5e" : isEvo3 ? "#fef08a" : "#67e8f9"}" />
            <stop offset="48%" stop-color="${isMega ? "#4c1d95" : isEvo3 ? "#c084fc" : "#a78bfa"}" />
            <stop offset="100%" stop-color="${isMega ? "#09090b" : isEvo3 ? "#4338ca" : "#6366f1"}" />
          </radialGradient>
        </defs>

        ${
          isMega
            ? `<!-- Mega Void Emperor Crystal Dragon Spikes & Twin Supernova Rings -->
               <g class="pet-mega-wings">
                 <g class="pet-wing-left">
                   <polygon points="50,122 10,82 36,68 58,98" fill="#1e1b4b" stroke="#f43f5e" stroke-width="2.5" />
                   <polygon points="46,138 14,126 30,108 54,122" fill="#4c1d95" stroke="#a855f7" stroke-width="2.2" />
                 </g>
                 <g class="pet-wing-right">
                   <polygon points="150,122 190,82 164,68 142,98" fill="#1e1b4b" stroke="#f43f5e" stroke-width="2.5" />
                   <polygon points="154,138 186,126 170,108 146,122" fill="#4c1d95" stroke="#a855f7" stroke-width="2.2" />
                 </g>
               </g>
               <ellipse class="pet-mega-aura-ring" cx="100" cy="122" rx="88" ry="22" transform="rotate(14 100 122)" fill="none" stroke="#f43f5e" stroke-width="4.5" opacity="0.82" />`
            : isEvo3
            ? renderStage3Wings("#67e8f9", "#4f46e5")
            : ""
        }
        ${isEvo2 ? renderOrbitingStars(isMega ? "#f43f5e" : "#67e8f9") : ""}

        <g class="pet-part-head">
          ${
            isEvo2
              ? `<ellipse cx="100" cy="126" rx="84" ry="18" transform="rotate(-12 100 126)" fill="none" stroke="${isMega ? "#c084fc" : isEvo3 ? "#fde047" : "#38bdf8"}" stroke-width="6" opacity="0.8" />`
              : ""
          }

          <g class="pet-ear-left">
            <path d="M100 66 Q104 48 112 42" fill="none" stroke="${isMega ? "#f43f5e" : "#fde047"}" stroke-width="3.5" stroke-linecap="round" />
            <text x="104" y="45" font-size="${isMega ? "22" : isEvo2 ? "20" : "16"}" fill="${isMega ? "#f43f5e" : "#fde047"}">✦</text>
          </g>

          <path d="M36 146 C36 92, 62 62, 100 62 C138 62, 164 92, 164 146 C164 166, 140 174, 100 174 C60 174, 36 166, 36 146 Z" fill="url(#slimeGrad${evoStage})" stroke="${isMega ? "#f43f5e" : isEvo3 ? "#fbbf24" : "#4f46e5"}" stroke-width="3.4" opacity="0.96" />

          <ellipse cx="72" cy="88" rx="16" ry="8" transform="rotate(-24 72 88)" fill="#ffffff" opacity="${isMega ? "0.28" : "0.48"}" />
          <text x="58" y="148" font-size="12" fill="${isMega ? "#f43f5e" : "#fef08a"}" opacity="0.9">✦</text>
          <text x="132" y="142" font-size="10" fill="#ffffff" opacity="0.85">✧</text>

          ${
            isMega
              ? `<!-- Obsidian Void Crown -->
                 <path d="M70 68 L76 42 L90 56 L100 36 L110 56 L124 42 L130 68 Z" fill="#18181b" stroke="#f43f5e" stroke-width="2.6" stroke-linejoin="round" />
                 <circle cx="100" cy="54" r="5" fill="#f43f5e" />`
              : ""
          }

          ${renderEyesAndMouth(114, 129, isMega ? "#fde047" : "#1e1b4b", isMega ? "#f43f5e" : "#ffffff")}
          ${renderAccessorySvg(accId, 28)}
        </g>
      </svg>
    `;
  }

  /* ==================== 5. SKY DRAGON (MEGA = SOLAR DRAGON) ==================== */
  function renderSkyDragon(accId, evoStage = 1) {
    const isEvo2 = evoStage >= 2;
    const isEvo3 = evoStage >= 3;
    const isMega = evoStage >= 4;
    const isSecret = evoStage >= 5;
    const bodyFill = isSecret ? "#1e1b4b" : isMega ? "#f59e0b" : "#38bdf8";
    const stroke = isSecret ? "#fbbf24" : isMega ? "#b45309" : "#0369a1";
    const belly = isSecret ? "#fde047" : isMega ? "#fef9c3" : "#e0f2fe";
    return `
      <svg class="pet-live-svg evo-form-${evoStage}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        ${
          isSecret
            ? `<!-- Secret Eternal Eclipse Dragon: Black Sun Corona behind! -->
               <circle cx="100" cy="86" r="76" fill="#09090b" stroke="#fbbf24" stroke-width="5" opacity="0.88" />
               <circle class="pet-mega-aura-ring" cx="100" cy="86" r="85" fill="none" stroke="#f43f5e" stroke-width="3.5" stroke-dasharray="14 6" opacity="0.95" />`
            : isMega
            ? `<circle class="pet-mega-aura-ring" cx="100" cy="96" r="78" fill="none" stroke="#fbbf24" stroke-width="3" stroke-dasharray="10 6" opacity="0.82" />`
            : ""
        }
        <!-- Dragon Wings (grow bigger each Evo!) -->
        <g class="pet-mega-wings">
          <g class="pet-wing-left">
            <path d="M66 124 C${isEvo3 ? "14 96, 6 52, 30 42" : "34 104, 24 76, 44 70"} C54 66, 64 88, 68 106 Z" fill="${isMega ? "#ef4444" : "#0284c7"}" stroke="${stroke}" stroke-width="2.6" />
          </g>
          <g class="pet-wing-right">
            <path d="M134 124 C${isEvo3 ? "186 96, 194 52, 170 42" : "166 104, 176 76, 156 70"} C146 66, 136 88, 132 106 Z" fill="${isMega ? "#ef4444" : "#0284c7"}" stroke="${stroke}" stroke-width="2.6" />
          </g>
        </g>
        ${isEvo2 ? renderOrbitingStars(isMega ? "#fde047" : "#38bdf8") : ""}

        <g class="pet-part-tail">
          <path d="M134 148 C172 150, 184 122, 174 102 L182 94 L162 98 C164 118, 154 134, 132 138 Z" fill="${bodyFill}" stroke="${stroke}" stroke-width="2.8" />
          ${isMega ? `<text x="166" y="102" font-size="16">🔥</text>` : ""}
        </g>

        <g class="pet-paw-left"><ellipse cx="78" cy="168" rx="14" ry="11" fill="${bodyFill}" stroke="${stroke}" stroke-width="2.6" /></g>
        <g class="pet-paw-right"><ellipse cx="122" cy="168" rx="14" ry="11" fill="${bodyFill}" stroke="${stroke}" stroke-width="2.6" /></g>

        <ellipse cx="100" cy="138" rx="44" ry="36" fill="${bodyFill}" stroke="${stroke}" stroke-width="2.8" />
        <ellipse cx="100" cy="144" rx="26" ry="24" fill="${belly}" />

        <g class="pet-paw-right"><ellipse cx="83" cy="164" rx="11" ry="9.5" fill="${belly}" stroke="${stroke}" stroke-width="2.4" /></g>
        <g class="pet-paw-left"><ellipse cx="117" cy="164" rx="11" ry="9.5" fill="${belly}" stroke="${stroke}" stroke-width="2.4" /></g>

        <g class="pet-part-head">
          <!-- Dragon Horns -->
          <g class="pet-ear-left">
            <path d="M68 56 L50 ${isEvo2 ? "18" : "28"} L82 46 Z" fill="${isMega ? "#fde047" : "#fef08a"}" stroke="${stroke}" stroke-width="2.6" stroke-linejoin="round" />
          </g>
          <g class="pet-ear-right">
            <path d="M132 56 L150 ${isEvo2 ? "18" : "28"} L118 46 Z" fill="${isMega ? "#fde047" : "#fef08a"}" stroke="${stroke}" stroke-width="2.6" stroke-linejoin="round" />
          </g>

          <ellipse cx="100" cy="84" rx="48" ry="40" fill="${bodyFill}" stroke="${stroke}" stroke-width="2.8" />
          ${isEvo2 ? `<polygon points="100,48 108,58 100,67 92,58" fill="${isMega ? "#ef4444" : "#fde047"}" stroke="#ffffff" stroke-width="1.8" />` : ""}
          ${renderEyesAndMouth(84, 99, isMega ? "#450a0a" : "#0c4a6e", isMega ? "#fde047" : "#ffffff")}
          ${renderAccessorySvg(accId, 0)}
        </g>
      </svg>
    `;
  }

  /* ==================== 6. FROST PENGUIN (MEGA = CRYSTAL EMPEROR) ==================== */
  function renderFrostPenguin(accId, evoStage = 1) {
    const isEvo2 = evoStage >= 2;
    const isEvo3 = evoStage >= 3;
    const isMega = evoStage >= 4;
    const coat = isMega ? "#0284c7" : "#334155";
    const stroke = isMega ? "#38bdf8" : "#0f172a";
    return `
      <svg class="pet-live-svg evo-form-${evoStage}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        ${
          isMega
            ? `<!-- Mega Crystal Ice Shards & Snowflake Ring -->
               <g class="pet-mega-wings">
                 <g class="pet-wing-left"><polygon points="56,120 12,78 36,64 60,96" fill="#bae6fd" stroke="#0284c7" stroke-width="2.4" /></g>
                 <g class="pet-wing-right"><polygon points="144,120 188,78 164,64 140,96" fill="#bae6fd" stroke="#0284c7" stroke-width="2.4" /></g>
               </g>
               <circle class="pet-mega-aura-ring" cx="100" cy="98" r="78" fill="none" stroke="#7dd3fc" stroke-width="2.8" stroke-dasharray="6 8" opacity="0.85" />`
            : ""
        }
        ${isEvo2 ? renderOrbitingStars("#7dd3fc") : ""}

        <!-- Feet -->
        <g class="pet-paw-left"><ellipse cx="80" cy="170" rx="16" ry="9" fill="#fb923c" stroke="#c2410c" stroke-width="2.4" /></g>
        <g class="pet-paw-right"><ellipse cx="120" cy="170" rx="16" ry="9" fill="#fb923c" stroke="#c2410c" stroke-width="2.4" /></g>

        <!-- Flippers -->
        <g class="pet-paw-right"><ellipse cx="52" cy="134" rx="12" ry="26" transform="rotate(18 52 134)" fill="${coat}" stroke="${stroke}" stroke-width="2.6" /></g>
        <g class="pet-paw-left"><ellipse cx="148" cy="134" rx="12" ry="26" transform="rotate(-18 148 134)" fill="${coat}" stroke="${stroke}" stroke-width="2.6" /></g>

        <!-- Round Penguin Body -->
        <ellipse cx="100" cy="134" rx="46" ry="40" fill="${coat}" stroke="${stroke}" stroke-width="2.8" />
        <ellipse cx="100" cy="140" rx="32" ry="30" fill="#f8fafc" />

        <!-- Cozy Winter Scarf on Stage 2+ -->
        ${
          isEvo2
            ? `<path d="M62 114 Q100 130 138 114 L142 128 Q100 140 58 128 Z" fill="${isMega ? "#38bdf8" : "#ef4444"}" stroke="#ffffff" stroke-width="2" />`
            : ""
        }

        <g class="pet-part-head">
          <ellipse cx="100" cy="82" rx="46" ry="40" fill="${coat}" stroke="${stroke}" stroke-width="2.8" />
          <path d="M62 84 Q80 62 100 76 Q120 62 138 84 Q138 118 100 118 Q62 118 62 84 Z" fill="#f8fafc" />

          <!-- Ice Crystal Crown on Stage 3+ -->
          ${
            isEvo3
              ? `<path d="M76 48 L84 26 L94 40 L100 20 L106 40 L116 26 L124 48 Z" fill="#7dd3fc" stroke="#0284c7" stroke-width="2.4" stroke-linejoin="round" />`
              : ""
          }

          ${renderEyesAndMouth(82, 99, "#0f172a", isMega ? "#7dd3fc" : "#ffffff")}
          <!-- Cute Orange Beak -->
          <polygon points="92,90 108,90 100,101" fill="#fb923c" stroke="#c2410c" stroke-width="2" stroke-linejoin="round" />
          ${renderAccessorySvg(accId, 0)}
        </g>
      </svg>
    `;
  }

  /* ==================== 7. MOON BUNNY (MEGA = LUNAR VALKYRIE) ==================== */
  function renderMoonBunny(accId, evoStage = 1) {
    const isEvo2 = evoStage >= 2;
    const isEvo3 = evoStage >= 3;
    const isMega = evoStage >= 4;
    return `
      <svg class="pet-live-svg evo-form-${evoStage}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        ${isMega ? `${renderStage3Wings("#ddd6fe", "#7c3aed")}<circle class="pet-mega-aura-ring" cx="100" cy="96" r="78" fill="none" stroke="#c084fc" stroke-width="2.6" stroke-dasharray="9 6" opacity="0.85" />` : ""}
        ${isEvo2 ? renderOrbitingStars("#e9d5ff") : ""}
        <g class="pet-part-tail"><circle cx="144" cy="148" r="14" fill="#ffffff" stroke="#c4b5fd" stroke-width="2.6" /></g>
        <g class="pet-paw-left"><ellipse cx="78" cy="168" rx="15" ry="10" fill="#f5f3ff" stroke="#a78bfa" stroke-width="2.5" /></g>
        <g class="pet-paw-right"><ellipse cx="122" cy="168" rx="15" ry="10" fill="#f5f3ff" stroke="#a78bfa" stroke-width="2.5" /></g>
        <ellipse cx="100" cy="138" rx="42" ry="35" fill="#ffffff" stroke="#a78bfa" stroke-width="2.8" />
        ${isEvo2 ? `<path d="M66 120 Q100 138 134 120 L138 134 Q100 146 62 134 Z" fill="${isMega ? "#7c3aed" : "#c084fc"}" stroke="#fde047" stroke-width="2" />` : ""}
        ${isMega ? `<path d="M156 54 Q176 74 156 94 Q164 74 156 54 Z" fill="#fde047" stroke="#d97706" stroke-width="2" /><line x1="158" y1="74" x2="148" y2="164" stroke="#a855f7" stroke-width="4" stroke-linecap="round" />` : ""}
        <g class="pet-part-head">
          <g class="pet-ear-left"><ellipse cx="76" cy="34" rx="11" ry="30" transform="rotate(-12 76 34)" fill="#ffffff" stroke="#a78bfa" stroke-width="2.8" /><ellipse cx="76" cy="36" rx="5.5" ry="20" transform="rotate(-12 76 36)" fill="${isEvo3 ? "#fde047" : "#fbcfe8"}" /></g>
          <g class="pet-ear-right"><ellipse cx="124" cy="34" rx="11" ry="30" transform="rotate(12 124 34)" fill="#ffffff" stroke="#a78bfa" stroke-width="2.8" /><ellipse cx="124" cy="36" rx="5.5" ry="20" transform="rotate(12 124 36)" fill="${isEvo3 ? "#fde047" : "#fbcfe8"}" /></g>
          <ellipse cx="100" cy="86" rx="46" ry="39" fill="#ffffff" stroke="#a78bfa" stroke-width="2.8" />
          ${isEvo2 ? `<text x="93" y="64" font-size="14" fill="#fbbf24">🌙</text>` : ""}
          <polygon points="97,93 103,93 100,97" fill="#f472b6" />
          ${renderEyesAndMouth(85, 99, "#4c1d95", isMega ? "#fde047" : "#ffffff")}
          ${renderAccessorySvg(accId, 2)}
        </g>
      </svg>
    `;
  }

  /* ==================== 8. ZEN PANDA (MEGA = JADE MASTER) ==================== */
  function renderZenPanda(accId, evoStage = 1) {
    const isEvo2 = evoStage >= 2;
    const isEvo3 = evoStage >= 3;
    const isMega = evoStage >= 4;
    return `
      <svg class="pet-live-svg evo-form-${evoStage}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        ${isMega ? `<circle class="pet-mega-aura-ring" cx="100" cy="98" r="78" fill="none" stroke="#10b981" stroke-width="3.5" stroke-dasharray="14 8" opacity="0.85" />
          <g class="pet-orbit-stars"><circle cx="24" cy="76" r="9" fill="#34d399" stroke="#065f46" stroke-width="2" /><circle cx="176" cy="76" r="9" fill="#34d399" stroke="#065f46" stroke-width="2" /><circle cx="100" cy="18" r="8" fill="#fbbf24" stroke="#b45309" stroke-width="2" /></g>` : ""}
        <g class="pet-paw-left"><ellipse cx="76" cy="168" rx="16" ry="11" fill="#18181b" /></g>
        <g class="pet-paw-right"><ellipse cx="124" cy="168" rx="16" ry="11" fill="#18181b" /></g>
        <ellipse cx="100" cy="136" rx="48" ry="38" fill="#ffffff" stroke="#27272a" stroke-width="3" />
        <path d="M56 124 Q100 138 144 124 L146 142 Q100 152 54 142 Z" fill="#18181b" />
        ${isEvo3 ? `<path d="M58 134 Q100 146 142 134 L144 146 Q100 156 56 146 Z" fill="${isMega ? "#10b981" : "#ef4444"}" stroke="#fde047" stroke-width="2" />` : ""}
        <g class="pet-paw-right"><ellipse cx="64" cy="138" rx="13" ry="18" transform="rotate(24 64 138)" fill="#18181b" /></g>
        <g class="pet-paw-left"><ellipse cx="136" cy="138" rx="13" ry="18" transform="rotate(-24 136 138)" fill="#18181b" /></g>
        <g class="pet-part-head">
          <g class="pet-ear-left"><circle cx="62" cy="50" r="15" fill="#18181b" /></g>
          <g class="pet-ear-right"><circle cx="138" cy="50" r="15" fill="#18181b" /></g>
          <ellipse cx="100" cy="84" rx="48" ry="41" fill="#ffffff" stroke="#27272a" stroke-width="3" />
          <ellipse cx="79" cy="84" rx="14" ry="12" transform="rotate(-14 79 84)" fill="#18181b" />
          <ellipse cx="121" cy="84" rx="14" ry="12" transform="rotate(14 121 84)" fill="#18181b" />
          ${isEvo2 ? `<path d="M54 64 Q100 54 146 64 L146 72 Q100 62 54 72 Z" fill="${isMega ? "#10b981" : "#ef4444"}" stroke="#fde047" stroke-width="1.8" />` : ""}
          <ellipse cx="100" cy="92" rx="5" ry="3.5" fill="#18181b" />
          ${renderEyesAndMouth(83, 98, "#ffffff", isMega ? "#34d399" : "#18181b")}
          ${renderAccessorySvg(accId, 0)}
        </g>
      </svg>
    `;
  }

  /* ==================== 9. ARCANE OWL (MEGA = ASTRAL SAGE) ==================== */
  function renderArcaneOwl(accId, evoStage = 1) {
    const isEvo2 = evoStage >= 2;
    const isEvo3 = evoStage >= 3;
    const isMega = evoStage >= 4;
    const body = isMega ? "#312e81" : "#92400e";
    const stroke = isMega ? "#38bdf8" : "#451a03";
    return `
      <svg class="pet-live-svg evo-form-${evoStage}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        ${isMega ? `<polygon class="pet-mega-aura-ring" points="100,12 174,56 174,144 100,188 26,144 26,56" fill="none" stroke="#fde047" stroke-width="2.8" stroke-dasharray="8 6" opacity="0.85" />` : ""}
        <g class="pet-mega-wings">
          <g class="pet-wing-left"><ellipse cx="52" cy="128" rx="16" ry="34" transform="rotate(20 52 128)" fill="${body}" stroke="${stroke}" stroke-width="2.6" /></g>
          <g class="pet-wing-right"><ellipse cx="148" cy="128" rx="16" ry="34" transform="rotate(-20 148 128)" fill="${body}" stroke="${stroke}" stroke-width="2.6" /></g>
        </g>
        <g class="pet-paw-left"><ellipse cx="84" cy="170" rx="12" ry="7" fill="#f59e0b" stroke="#92400e" stroke-width="2" /></g>
        <g class="pet-paw-right"><ellipse cx="116" cy="170" rx="12" ry="7" fill="#f59e0b" stroke="#92400e" stroke-width="2" /></g>
        <ellipse cx="100" cy="124" rx="48" ry="46" fill="${body}" stroke="${stroke}" stroke-width="2.8" />
        <ellipse cx="100" cy="136" rx="30" ry="28" fill="${isMega ? "#e0e7ff" : "#fef3c7"}" />
        <g class="pet-part-head">
          <g class="pet-ear-left"><polygon points="62,64 52,36 82,56" fill="${body}" stroke="${stroke}" stroke-width="2.6" /></g>
          <g class="pet-ear-right"><polygon points="138,64 148,36 118,56" fill="${body}" stroke="${stroke}" stroke-width="2.6" /></g>
          <ellipse cx="100" cy="84" rx="44" ry="34" fill="${body}" stroke="${stroke}" stroke-width="2.6" />
          <circle cx="81" cy="84" r="16" fill="#fffbeb" stroke="${stroke}" stroke-width="2" />
          <circle cx="119" cy="84" r="16" fill="#fffbeb" stroke="${stroke}" stroke-width="2" />
          ${renderEyesAndMouth(84, 100, "#1e1b4b", isMega ? "#38bdf8" : "#ffffff")}
          <polygon points="94,91 106,91 100,101" fill="#f59e0b" stroke="#92400e" stroke-width="2" />
          ${isEvo2 ? `<path d="M56 54 L144 54 L120 48 L100 ${isEvo3 ? "8" : "18"} L80 48 Z" fill="${isMega ? "#4f46e5" : "#6d28d9"}" stroke="#fde047" stroke-width="2.5" stroke-linejoin="round" />` : ""}
          ${renderAccessorySvg(accId, -4)}
        </g>
      </svg>
    `;
  }

  /* ==================== 10. STAR UNICORN (MEGA = RAINBOW PEGASUS) ==================== */
  function renderStarUnicorn(accId, evoStage = 1) {
    const isEvo2 = evoStage >= 2;
    const isEvo3 = evoStage >= 3;
    const isMega = evoStage >= 4;
    return `
      <svg class="pet-live-svg evo-form-${evoStage}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        ${isEvo3 ? renderStage3Wings(isMega ? "#f472b6" : "#fbcfe8", isMega ? "#38bdf8" : "#db2777") : ""}
        ${isMega ? renderOrbitingStars("#fde047") : ""}
        <g class="pet-part-tail">
          <path d="M138 144 C174 142, 184 114, 168 96 C158 106, 152 126, 134 134 Z" fill="#f472b6" stroke="#db2777" stroke-width="2.5" />
          ${isEvo2 ? `<path d="M142 152 C178 156, 188 134, 174 120 C162 128, 154 140, 136 144 Z" fill="#38bdf8" stroke="#0284c7" stroke-width="2.2" />` : ""}
        </g>
        <g class="pet-paw-left"><ellipse cx="76" cy="168" rx="12" ry="11" fill="#fde047" stroke="#d97706" stroke-width="2.4" /></g>
        <g class="pet-paw-right"><ellipse cx="124" cy="168" rx="12" ry="11" fill="#fde047" stroke="#d97706" stroke-width="2.4" /></g>
        <ellipse cx="100" cy="138" rx="44" ry="34" fill="#ffffff" stroke="#e879f9" stroke-width="2.8" />
        <g class="pet-part-head">
          <g class="pet-ear-left"><polygon points="62,64 56,34 82,50" fill="#ffffff" stroke="#e879f9" stroke-width="2.5" /></g>
          <g class="pet-ear-right"><polygon points="138,64 144,34 118,50" fill="#ffffff" stroke="#e879f9" stroke-width="2.5" /></g>
          <!-- Rainbow Mane -->
          <path d="M62 56 Q100 34 138 56 Q120 48 100 54 Q80 48 62 56 Z" fill="${isMega ? "#38bdf8" : "#f472b6"}" />
          <ellipse cx="100" cy="84" rx="46" ry="39" fill="#ffffff" stroke="#e879f9" stroke-width="2.8" />
          <!-- Golden Spiral Horn -->
          <polygon points="93,50 107,50 100,${isMega ? "8" : isEvo2 ? "14" : "22"}" fill="#fde047" stroke="#d97706" stroke-width="2.4" stroke-linejoin="round" />
          ${renderEyesAndMouth(84, 99, "#701a75", isMega ? "#fde047" : "#ffffff")}
          ${renderAccessorySvg(accId, 4)}
        </g>
      </svg>
    `;
  }

  /* ==================== 11. CORAL TURTLE (MEGA = ATLANTIS TITAN) ==================== */
  function renderCoralTurtle(accId, evoStage = 1) {
    const isEvo2 = evoStage >= 2;
    const isEvo3 = evoStage >= 3;
    const isMega = evoStage >= 4;
    return `
      <svg class="pet-live-svg evo-form-${evoStage}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        ${isMega ? `<circle class="pet-mega-aura-ring" cx="100" cy="112" r="78" fill="none" stroke="#22d3ee" stroke-width="3.2" stroke-dasharray="12 6" opacity="0.85" />` : ""}
        <g class="pet-paw-left"><ellipse cx="72" cy="168" rx="15" ry="10" fill="#34d399" stroke="#047857" stroke-width="2.5" /></g>
        <g class="pet-paw-right"><ellipse cx="128" cy="168" rx="15" ry="10" fill="#34d399" stroke="#047857" stroke-width="2.5" /></g>
        <!-- Ocean Crystal Shell -->
        <path d="M44 146 C44 92, 156 92, 156 146 Z" fill="${isMega ? "#0284c7" : "#0ea5e9"}" stroke="#0369a1" stroke-width="3" />
        <ellipse cx="100" cy="146" rx="58" ry="16" fill="#fef3c7" stroke="#b45309" stroke-width="2.5" />
        ${isEvo2 ? `<polygon points="82,102 92,76 100,98 108,72 118,102" fill="${isMega ? "#f43f5e" : "#fb7185"}" stroke="#be123c" stroke-width="2.2" />` : ""}
        ${isEvo3 ? renderOrbitingStars("#38bdf8") : ""}
        <g class="pet-part-head">
          <ellipse cx="100" cy="96" rx="38" ry="32" fill="#6ee7b7" stroke="#047857" stroke-width="2.8" />
          ${isMega ? `<path d="M76 70 L84 48 L100 62 L116 48 L124 70 Z" fill="#38bdf8" stroke="#0369a1" stroke-width="2.2" />` : ""}
          ${renderEyesAndMouth(94, 108, "#064e3b", isMega ? "#7dd3fc" : "#ffffff")}
          ${renderAccessorySvg(accId, 14)}
        </g>
      </svg>
    `;
  }

  /* ==================== 12. SUN LION (MEGA = HELIOS KING) ==================== */
  function renderSunLion(accId, evoStage = 1) {
    const isEvo2 = evoStage >= 2;
    const isEvo3 = evoStage >= 3;
    const isMega = evoStage >= 4;
    return `
      <svg class="pet-live-svg evo-form-${evoStage}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        ${isMega ? `<circle class="pet-mega-aura-ring" cx="100" cy="94" r="80" fill="none" stroke="#f97316" stroke-width="3.5" stroke-dasharray="10 5" opacity="0.88" />` : ""}
        <g class="pet-part-tail"><path d="M138 148 C170 144, 178 118, 166 104" fill="none" stroke="#d97706" stroke-width="4" stroke-linecap="round" /><circle cx="166" cy="102" r="9" fill="${isMega ? "#ef4444" : "#ea580c"}" /></g>
        <g class="pet-paw-left"><ellipse cx="78" cy="168" rx="14" ry="11" fill="#fbbf24" stroke="#b45309" stroke-width="2.6" /></g>
        <g class="pet-paw-right"><ellipse cx="122" cy="168" rx="14" ry="11" fill="#fbbf24" stroke="#b45309" stroke-width="2.6" /></g>
        <ellipse cx="100" cy="138" rx="44" ry="35" fill="#fbbf24" stroke="#b45309" stroke-width="2.8" />
        <ellipse cx="100" cy="144" rx="26" ry="22" fill="#fef3c7" />
        <g class="pet-part-head">
          <!-- Flaming Sun Mane -->
          <circle cx="100" cy="84" r="${isMega ? "58" : isEvo2 ? "53" : "48"}" fill="${isMega ? "#dc2626" : isEvo3 ? "#ea580c" : "#f97316"}" stroke="#9a3412" stroke-width="2.8" />
          <g class="pet-ear-left"><circle cx="64" cy="52" r="12" fill="#fbbf24" stroke="#b45309" stroke-width="2.5" /></g>
          <g class="pet-ear-right"><circle cx="136" cy="52" r="12" fill="#fbbf24" stroke="#b45309" stroke-width="2.5" /></g>
          <ellipse cx="100" cy="86" rx="40" ry="35" fill="#fcd34d" stroke="#b45309" stroke-width="2.6" />
          <polygon points="95,91 105,91 100,97" fill="#9a3412" />
          ${renderEyesAndMouth(83, 99, "#451a03", isMega ? "#fde047" : "#ffffff")}
          ${isMega ? renderAccessorySvg("crown", -2) : ""}
          ${renderAccessorySvg(accId, 0)}
        </g>
      </svg>
    `;
  }

  /* ==================== DEITY 1: SOLAR PHOENIX (STAGE 5 = SOVEREIGN HELIOS) ==================== */
  function renderSolarPhoenix(accId, evoStage = 1) {
    const isEvo2 = evoStage >= 2;
    const isEvo3 = evoStage >= 3;
    const isMega = evoStage >= 4;
    const isSup = evoStage >= 5;
    return `
      <svg class="pet-live-svg evo-form-${evoStage}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        ${
          isSup
            ? `<circle class="pet-mega-aura-ring" cx="100" cy="94" r="90" fill="none" stroke="#fde047" stroke-width="4" stroke-dasharray="16 5 4 5" opacity="0.96" />
               <circle cx="100" cy="94" r="68" fill="rgba(253,224,71,0.16)" stroke="#f97316" stroke-width="2.5" />
               <g class="pet-orbit-stars">
                 <circle cx="20" cy="48" r="9" fill="#fde047" stroke="#ef4444" stroke-width="2.4" />
                 <circle cx="180" cy="48" r="9" fill="#fde047" stroke="#ef4444" stroke-width="2.4" />
                 <circle cx="100" cy="10" r="10" fill="#ffffff" stroke="#f59e0b" stroke-width="2.6" />
               </g>`
            : isMega
            ? `<circle class="pet-mega-aura-ring" cx="100" cy="94" r="82" fill="none" stroke="#fde047" stroke-width="3.5" stroke-dasharray="12 5" opacity="0.92" />`
            : ""
        }
        <g class="pet-mega-wings">
          <g class="pet-wing-left">
            <path d="M66 122 C16 96, 2 50, 26 34 C46 26, 62 64, 70 96 Z" fill="${isSup ? "#ffffff" : isMega ? "#fde047" : "#f97316"}" stroke="${isSup ? "#f59e0b" : "#b91c1c"}" stroke-width="2.8" />
            ${isSup ? `<path d="M62 110 C6 74, -4 26, 22 14 C44 10, 62 48, 68 84 Z" fill="#fde047" stroke="#ef4444" stroke-width="2.4" /><path d="M58 140 C16 132, 4 114, 18 100 C34 94, 48 114, 58 140 Z" fill="#ef4444" stroke="#fde047" stroke-width="2" />` : ""}
          </g>
          <g class="pet-wing-right">
            <path d="M134 122 C184 96, 198 50, 174 34 C154 26, 138 64, 130 96 Z" fill="${isSup ? "#ffffff" : isMega ? "#fde047" : "#f97316"}" stroke="${isSup ? "#f59e0b" : "#b91c1c"}" stroke-width="2.8" />
            ${isSup ? `<path d="M138 110 C194 74, 204 26, 178 14 C156 10, 138 48, 132 84 Z" fill="#fde047" stroke="#ef4444" stroke-width="2.4" /><path d="M142 140 C184 132, 196 114, 182 100 C166 94, 152 114, 142 140 Z" fill="#ef4444" stroke="#fde047" stroke-width="2" />` : ""}
          </g>
        </g>
        <g class="pet-part-tail">
          <path d="M100 156 C140 184, 182 154, 176 126 C158 140, 132 146, 100 144 Z" fill="${isSup ? "#fde047" : "#ef4444"}" stroke="${isSup ? "#ef4444" : "#fde047"}" stroke-width="2.4" />
          ${isEvo2 ? `<path d="M100 156 C60 184, 18 154, 24 126 C42 140, 68 146, 100 144 Z" fill="#fbbf24" stroke="#dc2626" stroke-width="2.2" />` : ""}
        </g>
        <ellipse cx="100" cy="134" rx="40" ry="34" fill="${isSup ? "#f97316" : "#ef4444"}" stroke="${isSup ? "#fde047" : "#991b1b"}" stroke-width="3" />
        <ellipse cx="100" cy="140" rx="24" ry="22" fill="#fef08a" />
        <g class="pet-part-head">
          <path d="M88 46 L100 ${isSup ? "2" : isMega ? "6" : "18"} L112 46 Z" fill="#fde047" stroke="#dc2626" stroke-width="2.4" />
          ${isEvo3 ? `<path d="M74 52 L66 22 L92 44 Z M126 52 L134 22 L108 44 Z" fill="#f97316" stroke="#fde047" stroke-width="2" />` : ""}
          <ellipse cx="100" cy="84" rx="42" ry="37" fill="${isSup ? "#f97316" : "#ef4444"}" stroke="${isSup ? "#fde047" : "#991b1b"}" stroke-width="3" />
          ${renderEyesAndMouth(82, 98, "#450a0a", "#ffffff")}
          <polygon points="94,91 106,91 100,102" fill="#fbbf24" stroke="#b45309" stroke-width="2" />
          ${renderAccessorySvg(accId, 0)}
        </g>
      </svg>
    `;
  }

  /* ==================== DEITY 2: CELESTIAL QILIN (STAGE 5 = JADE EMPEROR) ==================== */
  function renderCelestialQilin(accId, evoStage = 1) {
    const isEvo2 = evoStage >= 2;
    const isEvo3 = evoStage >= 3;
    const isMega = evoStage >= 4;
    const isSup = evoStage >= 5;
    return `
      <svg class="pet-live-svg evo-form-${evoStage}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        ${
          isSup
            ? `<circle class="pet-mega-aura-ring" cx="100" cy="96" r="88" fill="none" stroke="#34d399" stroke-width="4" stroke-dasharray="18 6" opacity="0.95" />
               <circle class="pet-mega-aura-ring" cx="100" cy="96" r="72" fill="none" stroke="#fde047" stroke-width="2.6" stroke-dasharray="8 8" opacity="0.9" />
               <path d="M18 166 Q100 198 182 166 Q146 150 100 156 Q54 150 18 166 Z" fill="#a7f3d0" stroke="#059669" stroke-width="2.5" opacity="0.9" />`
            : isMega
            ? `<circle class="pet-mega-aura-ring" cx="100" cy="96" r="82" fill="none" stroke="#34d399" stroke-width="3.2" stroke-dasharray="10 6" opacity="0.9" />`
            : ""
        }
        ${isEvo2 ? renderOrbitingStars(isSup ? "#34d399" : "#fde047") : ""}
        <g class="pet-part-tail"><path d="M138 144 C174 142, 186 112, 168 96 C158 108, 150 128, 134 134 Z" fill="${isSup ? "#34d399" : "#fde047"}" stroke="${isSup ? "#fde047" : "#059669"}" stroke-width="2.8" /></g>
        <ellipse cx="76" cy="172" rx="18" ry="8" fill="#a7f3d0" opacity="0.85" />
        <ellipse cx="124" cy="172" rx="18" ry="8" fill="#a7f3d0" opacity="0.85" />
        <g class="pet-paw-left"><ellipse cx="78" cy="166" rx="11" ry="10" fill="#fde047" stroke="#047857" stroke-width="2.4" /></g>
        <g class="pet-paw-right"><ellipse cx="122" cy="166" rx="11" ry="10" fill="#fde047" stroke="#047857" stroke-width="2.4" /></g>
        <ellipse cx="100" cy="136" rx="44" ry="34" fill="${isSup ? "#ffffff" : isMega ? "#fef08a" : "#34d399"}" stroke="${isSup ? "#fbbf24" : "#065f46"}" stroke-width="3" />
        <ellipse cx="100" cy="142" rx="26" ry="20" fill="${isSup ? "#a7f3d0" : "#ecfdf5"}" />
        <g class="pet-part-head">
          <g class="pet-ear-left"><path d="M74 52 L${isSup ? "42 6" : "54 16"} M64 34 L42 30 M68 42 L80 20" fill="none" stroke="${isSup ? "#34d399" : "#fbbf24"}" stroke-width="${isSup ? "5.5" : "4.5"}" stroke-linecap="round" /></g>
          <g class="pet-ear-right"><path d="M126 52 L${isSup ? "158 6" : "146 16"} M136 34 L158 30 M132 42 L120 20" fill="none" stroke="${isSup ? "#34d399" : "#fbbf24"}" stroke-width="${isSup ? "5.5" : "4.5"}" stroke-linecap="round" /></g>
          <ellipse cx="100" cy="84" rx="46" ry="39" fill="${isSup ? "#ffffff" : isMega ? "#fef08a" : "#6ee7b7"}" stroke="${isSup ? "#fbbf24" : "#065f46"}" stroke-width="3" />
          ${isEvo3 ? `<polygon points="100,46 110,58 100,70 90,58" fill="#10b981" stroke="#fde047" stroke-width="2.4" />` : ""}
          ${renderEyesAndMouth(84, 99, "#064e3b", isSup ? "#34d399" : "#fde047")}
          ${renderAccessorySvg(accId, 2)}
        </g>
      </svg>
    `;
  }

  /* ==================== DEITY 3: ABYSSAL FENRIR (STAGE 5 = PRIMORDIAL OBLIVION) ==================== */
  function renderAbyssalFenrir(accId, evoStage = 1) {
    const isEvo2 = evoStage >= 2;
    const isEvo3 = evoStage >= 3;
    const isMega = evoStage >= 4;
    const isSup = evoStage >= 5;
    return `
      <svg class="pet-live-svg evo-form-${evoStage}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        ${
          isSup
            ? `<!-- Shattered Cosmic Chains & Crimson Eclipse Moon -->
               <circle cx="100" cy="88" r="76" fill="#09090b" stroke="#f43f5e" stroke-width="4.5" opacity="0.9" />
               <polygon class="pet-mega-aura-ring" points="100,4 186,52 186,148 100,196 14,148 14,52" fill="none" stroke="#22d3ee" stroke-width="3.6" stroke-dasharray="14 6" opacity="0.95" />
               <path d="M12 40 L52 72 M188 40 L148 72 M12 152 L52 128 M188 152 L148 128" stroke="#38bdf8" stroke-width="4.5" stroke-dasharray="8 6" stroke-linecap="round" />`
            : isMega
            ? `<polygon class="pet-mega-aura-ring" points="100,10 178,56 178,144 100,190 22,144 22,56" fill="none" stroke="#38bdf8" stroke-width="3.2" stroke-dasharray="12 6" opacity="0.9" />`
            : ""
        }
        <g class="pet-part-tail"><path d="M136 146 C176 144, 190 106, 170 84 C156 96, 150 124, 132 136 Z" fill="${isSup ? "#09090b" : "#1e1b4b"}" stroke="${isSup ? "#f43f5e" : "#38bdf8"}" stroke-width="3" /></g>
        <g class="pet-paw-left"><ellipse cx="78" cy="168" rx="14" ry="11" fill="#312e81" stroke="#38bdf8" stroke-width="2.5" /></g>
        <g class="pet-paw-right"><ellipse cx="122" cy="168" rx="14" ry="11" fill="#312e81" stroke="#38bdf8" stroke-width="2.5" /></g>
        <ellipse cx="100" cy="138" rx="46" ry="36" fill="${isSup ? "#09090b" : "#1e1b4b"}" stroke="${isSup ? "#f43f5e" : "#38bdf8"}" stroke-width="3" />
        <ellipse cx="100" cy="142" rx="28" ry="22" fill="#e0f2fe" />
        ${isEvo2 ? `<path d="M56 122 L144 122" stroke="${isSup ? "#f43f5e" : "#38bdf8"}" stroke-width="5" stroke-dasharray="8 6" stroke-linecap="round" />` : ""}
        <g class="pet-part-head">
          <g class="pet-ear-left"><path d="M58 66 L40 ${isSup ? "10" : "18"} L86 48 Z" fill="${isSup ? "#09090b" : "#1e1b4b"}" stroke="${isSup ? "#f43f5e" : "#38bdf8"}" stroke-width="3" /></g>
          <g class="pet-ear-right"><path d="M142 66 L160 ${isSup ? "10" : "18"} L114 48 Z" fill="${isSup ? "#09090b" : "#1e1b4b"}" stroke="${isSup ? "#f43f5e" : "#38bdf8"}" stroke-width="3" /></g>
          <ellipse cx="100" cy="84" rx="48" ry="40" fill="${isSup ? "#09090b" : "#1e1b4b"}" stroke="${isSup ? "#f43f5e" : "#38bdf8"}" stroke-width="3" />
          <path d="M58 92 Q78 82 100 88 Q122 82 142 92 Q138 121 100 123 Q62 121 58 92 Z" fill="#e0f2fe" />
          ${isEvo3 ? `<polygon points="100,46 109,58 100,69 91,58" fill="${isSup ? "#f43f5e" : "#38bdf8"}" stroke="#fde047" stroke-width="2.2" />` : ""}
          ${renderEyesAndMouth(82, 98, isSup ? "#f43f5e" : "#0f172a", "#38bdf8")}
          ${renderAccessorySvg(accId, 0)}
        </g>
      </svg>
    `;
  }

  /* ==================== DEITY 4: ASTRAL LEVIATHAN (STAGE 5 = OMNIVERSE CREATOR) ==================== */
  function renderAstralLeviathan(accId, evoStage = 1) {
    const isEvo2 = evoStage >= 2;
    const isEvo3 = evoStage >= 3;
    const isMega = evoStage >= 4;
    const isSup = evoStage >= 5;
    return `
      <svg class="pet-live-svg evo-form-${evoStage}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        ${
          isSup
            ? `<circle class="pet-mega-aura-ring" cx="100" cy="100" r="88" fill="none" stroke="#fde047" stroke-width="3.6" stroke-dasharray="16 6" opacity="0.95" />
               <ellipse class="pet-mega-aura-ring" cx="100" cy="100" rx="92" ry="26" transform="rotate(-18 100 100)" fill="none" stroke="#22d3ee" stroke-width="3.5" opacity="0.88" />
               <g class="pet-orbit-stars">
                 <circle cx="24" cy="56" r="8" fill="#f472b6" stroke="#fde047" stroke-width="2" />
                 <circle cx="176" cy="52" r="10" fill="#38bdf8" stroke="#ffffff" stroke-width="2" />
               </g>`
            : isMega
            ? `<circle class="pet-mega-aura-ring" cx="100" cy="100" r="82" fill="none" stroke="#c084fc" stroke-width="3.2" stroke-dasharray="14 6" opacity="0.9" />`
            : ""
        }
        ${isEvo2 ? renderOrbitingStars("#fde047") : ""}
        <g class="pet-part-tail">
          <path d="M144 128 C172 118, 188 94, 174 80 C166 94, 158 108, 146 116 C164 114, 184 124, 178 140 C166 138, 154 134, 144 128 Z" fill="${isSup ? "#fde047" : "#38bdf8"}" stroke="${isSup ? "#7c3aed" : "#1d4ed8"}" stroke-width="2.8" />
        </g>
        <g class="pet-part-head">
          <path d="M28 118 C28 66, 74 52, 118 66 C152 78, 162 112, 148 138 C132 162, 46 164, 28 118 Z" fill="${isSup ? "#1e1b4b" : isMega ? "#312e81" : "#0284c7"}" stroke="${isSup ? "#fde047" : "#7dd3fc"}" stroke-width="3.4" />
          <path d="M36 128 Q94 148 144 134 Q124 160 66 156 Q44 150 36 128 Z" fill="${isSup ? "#fef08a" : "#e0f2fe"}" />
          <text x="64" y="76" font-size="13" fill="#fde047">✦</text>
          <text x="122" y="92" font-size="12" fill="#22d3ee">✧</text>
          <text x="92" y="80" font-size="11" fill="#f472b6">✦</text>
          ${isEvo3 ? renderAccessorySvg("crown", 16) : ""}
          ${renderEyesAndMouth(104, 120, isSup ? "#fde047" : "#0f172a", "#22d3ee")}
          ${renderAccessorySvg(accId, 20)}
        </g>
      </svg>
    `;
  }

  /* ==================== ADMIN EXCLUSIVE: PIKACHU (5-STAGE ELECTRIC LEGEND) ==================== */
  function renderPikachu(accId, evoStage = 1) {
    const isEvo2 = evoStage >= 2;
    const isEvo3 = evoStage >= 3;
    const isMega = evoStage >= 4;
    const isSup = evoStage >= 5;
    return `
      <svg class="pet-live-svg evo-form-${evoStage}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        ${
          isSup
            ? `<!-- Gigantamax Thunder Clouds & Electric Ring -->
               <circle class="pet-mega-aura-ring" cx="100" cy="96" r="88" fill="none" stroke="#fde047" stroke-width="4" stroke-dasharray="14 6" opacity="0.96" />
               <ellipse cx="100" cy="24" rx="54" ry="12" fill="#ef4444" stroke="#fde047" stroke-width="2.5" opacity="0.9" />
               <text x="20" y="64" font-size="18" fill="#fde047">⚡</text>
               <text x="164" y="64" font-size="18" fill="#fde047">⚡</text>`
            : isMega
            ? `<circle class="pet-mega-aura-ring" cx="100" cy="96" r="80" fill="none" stroke="#facc15" stroke-width="3.2" stroke-dasharray="10 6" opacity="0.9" />`
            : ""
        }
        ${isEvo3 ? renderOrbitingStars("#fde047") : ""}

        <!-- Iconic Zigzag Lightning Bolt Tail -->
        <g class="pet-part-tail">
          <polygon points="130,144 150,126 142,122 164,98 156,94 182,66 164,108 172,112 150,136 156,140 132,154" fill="#facc15" stroke="#a16207" stroke-width="2.6" stroke-linejoin="round" />
          <polygon points="130,144 146,130 148,142 132,154" fill="#92400e" />
        </g>

        <!-- Mega Lightning Cape -->
        ${
          isMega
            ? `<path d="M62 118 L36 166 Q100 178 164 166 L138 118 Z" fill="${isSup ? "#dc2626" : "#1d4ed8"}" stroke="#fde047" stroke-width="2.6" />`
            : ""
        }

        <!-- Feet -->
        <g class="pet-paw-left"><ellipse cx="78" cy="168" rx="14" ry="9.5" fill="#facc15" stroke="#a16207" stroke-width="2.5" /></g>
        <g class="pet-paw-right"><ellipse cx="122" cy="168" rx="14" ry="9.5" fill="#facc15" stroke="#a16207" stroke-width="2.5" /></g>

        <!-- Chubby Yellow Body -->
        <ellipse cx="100" cy="136" rx="44" ry="37" fill="#fde047" stroke="#ca8a04" stroke-width="2.8" />
        <!-- Front Paws -->
        <g class="pet-paw-right"><ellipse cx="76" cy="144" rx="10" ry="12" transform="rotate(20 76 144)" fill="#fde047" stroke="#ca8a04" stroke-width="2.4" /></g>
        <g class="pet-paw-left"><ellipse cx="124" cy="144" rx="10" ry="12" transform="rotate(-20 124 144)" fill="#fde047" stroke="#ca8a04" stroke-width="2.4" /></g>

        <!-- Head Group -->
        <g class="pet-part-head">
          <!-- Long Black-Tipped Pointed Ears -->
          <g class="pet-ear-left">
            <path d="M66 64 L36 18 L86 48 Z" fill="#fde047" stroke="#ca8a04" stroke-width="2.6" stroke-linejoin="round" />
            <path d="M46 34 L36 18 L58 31 Z" fill="#18181b" />
          </g>
          <g class="pet-ear-right">
            <path d="M134 64 L164 18 L114 48 Z" fill="#fde047" stroke="#ca8a04" stroke-width="2.6" stroke-linejoin="round" />
            <path d="M154 34 L164 18 L142 31 Z" fill="#18181b" />
          </g>

          <ellipse cx="100" cy="84" rx="46" ry="39" fill="#fde047" stroke="#ca8a04" stroke-width="2.8" />

          <!-- Trainer Cap on Stage 2+ -->
          ${
            isEvo2
              ? `<path d="M58 64 Q100 32 142 64 Z" fill="#dc2626" stroke="#991b1b" stroke-width="2.4" />
                 <path d="M68 62 Q100 44 132 62 Z" fill="#ffffff" />
                 <path d="M90 54 Q100 48 110 54" fill="none" stroke="#16a34a" stroke-width="3" stroke-linecap="round" />
                 <rect x="52" y="60" width="96" height="7" rx="3.5" fill="#dc2626" stroke="#991b1b" stroke-width="2" />`
              : ""
          }

          <!-- Nose -->
          <polygon points="97,89 103,89 100,93" fill="#18181b" />

          ${renderEyesAndMouth(81, 97, "#18181b", "#ffffff")}

          <!-- Iconic Bright Red Electric Cheek Pouches (Override soft blush!) -->
          <circle cx="65" cy="95" r="9.5" fill="#ef4444" stroke="#b91c1c" stroke-width="1.8" />
          <circle cx="135" cy="95" r="9.5" fill="#ef4444" stroke="#b91c1c" stroke-width="1.8" />
          ${isEvo3 ? `<text x="53" y="99" font-size="10" fill="#fef08a">⚡</text><text x="137" y="99" font-size="10" fill="#fef08a">⚡</text>` : ""}

          ${renderAccessorySvg(accId, 0)}
        </g>
      </svg>
    `;
  }

  /* ==================== BOSS 1: CHARIZARD (MEGA = CHARIZARD X) ==================== */
  function renderCharizard(accId, evoStage = 1) {
    const isMega = evoStage >= 4;
    const body = isMega ? "#1e293b" : "#f97316";
    const stroke = isMega ? "#38bdf8" : "#9a3412";
    const belly = isMega ? "#38bdf8" : "#fef08a";
    const wingIn = isMega ? "#0284c7" : "#0d9488";
    const flame = isMega ? "#38bdf8" : "#ef4444";
    return `
      <svg class="pet-live-svg evo-form-${evoStage}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        ${isMega ? `<circle class="pet-mega-aura-ring" cx="100" cy="98" r="84" fill="none" stroke="#38bdf8" stroke-width="3.2" stroke-dasharray="12 6" opacity="0.9" />` : ""}
        <g class="pet-mega-wings">
          <g class="pet-wing-left"><path d="M68 118 C14 86, 4 38, 34 26 C52 44, 62 72, 72 102 Z" fill="${wingIn}" stroke="${body}" stroke-width="4" /></g>
          <g class="pet-wing-right"><path d="M132 118 C186 86, 196 38, 166 26 C148 44, 138 72, 128 102 Z" fill="${wingIn}" stroke="${body}" stroke-width="4" /></g>
        </g>
        <!-- Blazing Flame Tail -->
        <g class="pet-part-tail">
          <path d="M134 150 C168 152, 182 128, 174 106" fill="none" stroke="${body}" stroke-width="10" stroke-linecap="round" />
          <path d="M174 106 C164 90, 174 74, 182 86 C192 92, 186 112, 174 106 Z" fill="${flame}" />
          <circle cx="176" cy="96" r="5" fill="#fef08a" />
        </g>
        <g class="pet-paw-left"><ellipse cx="76" cy="170" rx="15" ry="10" fill="${body}" stroke="${stroke}" stroke-width="2.5" /></g>
        <g class="pet-paw-right"><ellipse cx="124" cy="170" rx="15" ry="10" fill="${body}" stroke="${stroke}" stroke-width="2.5" /></g>
        <ellipse cx="100" cy="136" rx="44" ry="38" fill="${body}" stroke="${stroke}" stroke-width="2.8" />
        <ellipse cx="100" cy="142" rx="28" ry="26" fill="${belly}" />
        <g class="pet-part-head">
          <g class="pet-ear-left"><path d="M74 54 L62 24 L86 48 Z" fill="${body}" stroke="${stroke}" stroke-width="2.5" /></g>
          <g class="pet-ear-right"><path d="M126 54 L138 24 L114 48 Z" fill="${body}" stroke="${stroke}" stroke-width="2.5" /></g>
          <ellipse cx="100" cy="82" rx="40" ry="34" fill="${body}" stroke="${stroke}" stroke-width="2.8" />
          ${isMega ? `<path d="M62 94 L46 86 M138 94 L154 86" stroke="#38bdf8" stroke-width="4.5" stroke-linecap="round" />` : ""}
          ${renderEyesAndMouth(80, 96, isMega ? "#ef4444" : "#0f172a", "#ffffff")}
          ${renderAccessorySvg(accId, 0)}
        </g>
      </svg>
    `;
  }

  /* ==================== BOSS 2: GENGAR (MEGA = 3RD-EYE GENGAR) ==================== */
  function renderGengar(accId, evoStage = 1) {
    const isMega = evoStage >= 4;
    const body = isMega ? "#6b21a8" : "#581c87";
    const stroke = isMega ? "#f472b6" : "#3b0764";
    return `
      <svg class="pet-live-svg evo-form-${evoStage}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        ${isMega ? `<circle class="pet-mega-aura-ring" cx="100" cy="104" r="84" fill="none" stroke="#f472b6" stroke-width="3.4" stroke-dasharray="10 6" opacity="0.9" />` : ""}
        <g class="pet-paw-left"><ellipse cx="72" cy="168" rx="15" ry="11" fill="${body}" stroke="${stroke}" stroke-width="2.6" /></g>
        <g class="pet-paw-right"><ellipse cx="128" cy="168" rx="15" ry="11" fill="${body}" stroke="${stroke}" stroke-width="2.6" /></g>
        <!-- Spiky Shadow Body -->
        <g class="pet-part-head">
          <g class="pet-ear-left"><polygon points="58,72 34,26 84,54" fill="${body}" stroke="${stroke}" stroke-width="2.8" /></g>
          <g class="pet-ear-right"><polygon points="142,72 166,26 116,54" fill="${body}" stroke="${stroke}" stroke-width="2.8" /></g>
          <polygon points="82,48 92,28 100,46 108,28 118,48" fill="${body}" stroke="${stroke}" stroke-width="2.4" />
          <ellipse cx="100" cy="110" rx="58" ry="54" fill="${body}" stroke="${stroke}" stroke-width="3" />
          ${isMega ? `<ellipse cx="100" cy="68" rx="11" ry="8" fill="#fde047" stroke="#f43f5e" stroke-width="2.2" /><circle cx="100" cy="68" r="3.5" fill="#18181b" />` : ""}
          <!-- Glowing Crimson Eyes -->
          <g class="pet-eyes-normal"><g class="pet-eye-blink">
            <path d="M64 88 L92 98 L68 104 Z" fill="#ef4444" stroke="#7f1d1d" stroke-width="2" />
            <path d="M136 88 L108 98 L132 104 Z" fill="#ef4444" stroke="#7f1d1d" stroke-width="2" />
            <g class="pet-pupils"><circle cx="78" cy="96" r="2.6" fill="#ffffff" /><circle cx="122" cy="96" r="2.6" fill="#ffffff" /></g>
          </g></g>
          <g class="pet-eyes-happy"><path d="M66 96 Q78 86 90 96 M110 96 Q122 86 134 96" fill="none" stroke="#fde047" stroke-width="3.5" stroke-linecap="round" /></g>
          <g class="pet-eyes-sleep"><path d="M68 96 Q78 102 88 96 M112 96 Q122 102 132 96" fill="none" stroke="#e9d5ff" stroke-width="3" stroke-linecap="round" /></g>
          <!-- Mischievous Wide White Grin -->
          <path d="M66 118 Q100 144 134 118 Q100 128 66 118 Z" fill="#ffffff" stroke="#18181b" stroke-width="2.4" />
          <line x1="84" y1="122" x2="84" y2="132" stroke="#18181b" stroke-width="2" />
          <line x1="100" y1="124" x2="100" y2="135" stroke="#18181b" stroke-width="2" />
          <line x1="116" y1="122" x2="116" y2="132" stroke="#18181b" stroke-width="2" />
          ${renderAccessorySvg(accId, 4)}
        </g>
      </svg>
    `;
  }

  /* ==================== BOSS 3: MEWTWO (MEGA = MEWTWO Y) ==================== */
  function renderMewtwo(accId, evoStage = 1) {
    const isMega = evoStage >= 4;
    return `
      <svg class="pet-live-svg evo-form-${evoStage}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        ${isMega ? `<circle class="pet-mega-aura-ring" cx="100" cy="94" r="84" fill="none" stroke="#c084fc" stroke-width="3.4" stroke-dasharray="14 6" opacity="0.92" />` : ""}
        <g class="pet-orbit-stars"><circle cx="28" cy="76" r="10" fill="#a855f7" opacity="0.7" /><circle cx="172" cy="76" r="10" fill="#c084fc" opacity="0.7" /></g>
        <!-- Thick Purple Psychic Tail -->
        <g class="pet-part-tail">
          <path d="M124 148 C168 156, 188 118, 168 92 C158 80, 146 94, 152 108 C158 122, 148 136, 126 138 Z" fill="#9333ea" stroke="#581c87" stroke-width="2.8" />
        </g>
        <g class="pet-paw-left"><ellipse cx="82" cy="168" rx="12" ry="12" fill="#e2e8f0" stroke="#94a3b8" stroke-width="2.4" /></g>
        <g class="pet-paw-right"><ellipse cx="118" cy="168" rx="12" ry="12" fill="#e2e8f0" stroke="#94a3b8" stroke-width="2.4" /></g>
        <ellipse cx="100" cy="136" rx="34" ry="36" fill="#f1f5f9" stroke="#94a3b8" stroke-width="2.8" />
        <ellipse cx="100" cy="144" rx="22" ry="22" fill="#a855f7" opacity="0.88" />
        <g class="pet-part-head">
          ${isMega ? `<path d="M100 44 C138 14, 178 24, 166 56 C150 42, 126 42, 100 54 Z" fill="#a855f7" stroke="#581c87" stroke-width="2.4" />` : ""}
          <g class="pet-ear-left"><polygon points="74,56 64,26 88,48" fill="#f1f5f9" stroke="#94a3b8" stroke-width="2.6" /></g>
          <g class="pet-ear-right"><polygon points="126,56 136,26 112,48" fill="#f1f5f9" stroke="#94a3b8" stroke-width="2.6" /></g>
          <ellipse cx="100" cy="78" rx="36" ry="32" fill="#f1f5f9" stroke="#94a3b8" stroke-width="2.8" />
          ${renderEyesAndMouth(78, 94, "#7e22ce", "#fde047")}
          ${renderAccessorySvg(accId, -4)}
        </g>
      </svg>
    `;
  }

  /* ==================== BOSS 4: RAYQUAZA (MEGA = DELTA RAYQUAZA) ==================== */
  function renderRayquaza(accId, evoStage = 1) {
    const isMega = evoStage >= 4;
    return `
      <svg class="pet-live-svg evo-form-${evoStage}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        ${isMega ? `<circle class="pet-mega-aura-ring" cx="100" cy="98" r="86" fill="none" stroke="#fde047" stroke-width="3.6" stroke-dasharray="16 6" opacity="0.94" />
          <path class="pet-orbit-stars" d="M18 110 Q100 18 182 110" fill="none" stroke="#fde047" stroke-width="5" stroke-linecap="round" opacity="0.88" />` : ""}
        <!-- Serpentine Emerald Dragon Body -->
        <path d="M46 164 C24 128, 56 106, 98 118 C144 132, 174 108, 158 78" fill="none" stroke="#10b981" stroke-width="30" stroke-linecap="round" />
        <path d="M46 164 C24 128, 56 106, 98 118 C144 132, 174 108, 158 78" fill="none" stroke="#065f46" stroke-width="34" stroke-linecap="round" opacity="0.28" />
        <!-- Iconic Golden Ring Markings -->
        <ellipse cx="52" cy="144" rx="8" ry="12" fill="none" stroke="#fde047" stroke-width="3.2" />
        <ellipse cx="102" cy="120" rx="10" ry="8" fill="none" stroke="#fde047" stroke-width="3.2" />
        <ellipse cx="152" cy="102" rx="8" ry="12" fill="none" stroke="#fde047" stroke-width="3.2" />
        <!-- Red-Edged Sky Fins -->
        <polygon points="34,114 14,98 42,102" fill="#10b981" stroke="#ef4444" stroke-width="2.2" />
        <polygon points="166,112 188,96 160,100" fill="#10b981" stroke="#ef4444" stroke-width="2.2" />
        <g class="pet-part-head">
          <g class="pet-ear-left"><path d="M70 58 L38 26 L84 48 Z" fill="#10b981" stroke="#ef4444" stroke-width="2.4" /></g>
          <g class="pet-ear-right"><path d="M130 58 L162 26 L116 48 Z" fill="#10b981" stroke="#ef4444" stroke-width="2.4" /></g>
          <ellipse cx="100" cy="74" rx="42" ry="30" fill="#10b981" stroke="#065f46" stroke-width="3" />
          <path d="M72 86 Q100 96 128 86" fill="none" stroke="#ef4444" stroke-width="3.5" stroke-linecap="round" />
          ${renderEyesAndMouth(70, 86, "#fde047", "#0f172a")}
          ${renderAccessorySvg(accId, -8)}
        </g>
      </svg>
    `;
  }

  /* ==================== ANIME EXCLUSIVE 1: GOKU ==================== */
  function renderGoku(accId, evoStage = 1) {
    const isSSJ = evoStage === 2;
    const isSSB = evoStage === 3;
    const isUI = evoStage >= 4;
    const isMUI = evoStage >= 5;
    const hair = isMUI ? "#f8fafc" : isUI ? "#e2e8f0" : isSSB ? "#06b6d4" : isSSJ ? "#facc15" : "#18181b";
    const hairStroke = isMUI ? "#94a3b8" : isUI ? "#64748b" : isSSB ? "#0e7490" : isSSJ ? "#ca8a04" : "#09090b";
    const auraColor = isMUI ? "#e0f2fe" : isUI ? "#93c5fd" : isSSB ? "#22d3ee" : isSSJ ? "#fde047" : "";
    const eyeColor = isUI ? "#cbd5e1" : isSSB ? "#06b6d4" : isSSJ ? "#10b981" : "#18181b";
    return `
      <svg class="pet-live-svg evo-form-${evoStage}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        ${auraColor ? `<circle class="pet-mega-aura-ring" cx="100" cy="102" r="82" fill="none" stroke="${auraColor}" stroke-width="${isMUI ? 4 : 3}" stroke-dasharray="14 7" opacity="0.92" />` : ""}
        ${isMUI ? `<circle class="pet-secret-burst" cx="100" cy="102" r="70" fill="none" stroke="#ffffff" stroke-width="2" stroke-dasharray="6 10" opacity="0.85" />` : ""}
        <!-- Floating Saiyan Belt Sash -->
        <g class="pet-part-tail">
          <path d="M128 142 Q156 150 166 136" fill="none" stroke="#1d4ed8" stroke-width="7" stroke-linecap="round" />
        </g>
        <!-- Martial Arts Boots -->
        <g class="pet-paw-left"><ellipse cx="80" cy="172" rx="14" ry="9" fill="#1d4ed8" stroke="#1e3a8a" stroke-width="2.4" /><rect x="70" y="164" width="20" height="4" rx="2" fill="#facc15" /></g>
        <g class="pet-paw-right"><ellipse cx="120" cy="172" rx="14" ry="9" fill="#1d4ed8" stroke="#1e3a8a" stroke-width="2.4" /><rect x="110" y="164" width="20" height="4" rx="2" fill="#facc15" /></g>
        <!-- Orange Turtle Gi Body -->
        <path d="M68 118 Q100 112 132 118 L138 164 Q100 172 62 164 Z" fill="#f97316" stroke="#9a3412" stroke-width="2.6" />
        <path d="M84 116 L100 138 L116 116 Z" fill="#1d4ed8" />
        <rect x="66" y="140" width="68" height="9" rx="4" fill="#1d4ed8" stroke="#1e3a8a" stroke-width="1.8" />
        <!-- Kame Badge -->
        <circle cx="116" cy="129" r="7" fill="#ffffff" stroke="#18181b" stroke-width="1.4" />
        <text x="112" y="133" font-size="9" font-weight="800" fill="#18181b">亀</text>
        <!-- Glowing Ki Orb in Hand -->
        ${evoStage >= 2 ? `<circle cx="52" cy="138" r="${isMUI ? 14 : 10}" fill="${auraColor}" opacity="0.88" /><circle cx="52" cy="138" r="6" fill="#ffffff" />` : ""}
        <g class="pet-part-head">
          <!-- Iconic Spiky Saiyan Hair -->
          <path d="M56 76 L26 62 L52 54 L36 30 L68 44 L76 14 L98 38 L120 12 L126 42 L162 28 L146 54 L174 64 L144 78 L154 94 L136 90 L64 90 L46 94 Z" fill="${hair}" stroke="${hairStroke}" stroke-width="2.6" stroke-linejoin="round" />
          <!-- Face -->
          <ellipse cx="100" cy="84" rx="34" ry="32" fill="#fed7aa" stroke="#9a3412" stroke-width="2.4" />
          <!-- Front Hair Bangs -->
          <path d="M68 68 L80 56 L86 72 L100 54 L112 72 L120 56 L132 68 Q100 56 68 68 Z" fill="${hair}" stroke="${hairStroke}" stroke-width="1.8" />
          ${renderEyesAndMouth(82, 98, eyeColor, "#ffffff")}
          ${renderAccessorySvg(accId, -12)}
        </g>
      </svg>
    `;
  }

  /* ==================== ANIME EXCLUSIVE 2: LUFFY ==================== */
  function renderLuffy(accId, evoStage = 1) {
    const isG2 = evoStage === 2;
    const isG4 = evoStage === 3;
    const isG5 = evoStage >= 4;
    const isKing = evoStage >= 5;
    const hair = isG5 ? "#ffffff" : "#18181b";
    const skin = isG2 ? "#fca5a5" : "#fed7aa";
    return `
      <svg class="pet-live-svg evo-form-${evoStage}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        ${isG5 ? `<circle class="pet-mega-aura-ring" cx="100" cy="100" r="82" fill="none" stroke="${isKing ? "#fde047" : "#f8fafc"}" stroke-width="3.4" stroke-dasharray="12 8" opacity="0.92" />` : ""}
        <!-- Gear 5 / Gear 4 Floating Hagoromo Cloud Scarf -->
        ${
          isG4 || isG5
            ? `<path class="pet-part-tail" d="M44 126 C26 96, 48 64, 72 82 C88 70, 112 70, 128 82 C152 64, 174 96, 156 126" fill="none" stroke="${isG5 ? "#ffffff" : "#e2e8f0"}" stroke-width="13" stroke-linecap="round" opacity="0.92" />`
            : ""
        }
        <!-- Sandals -->
        <g class="pet-paw-left"><ellipse cx="82" cy="173" rx="14" ry="8" fill="#d97706" stroke="#78350f" stroke-width="2.2" /></g>
        <g class="pet-paw-right"><ellipse cx="118" cy="173" rx="14" ry="8" fill="#d97706" stroke="#78350f" stroke-width="2.2" /></g>
        <!-- Blue Pirate Shorts & Yellow Sash -->
        <rect x="72" y="144" width="56" height="24" rx="10" fill="#2563eb" stroke="#1e3a8a" stroke-width="2.4" />
        <rect x="70" y="140" width="60" height="8" rx="4" fill="#facc15" stroke="#ca8a04" stroke-width="1.8" />
        <!-- Iconic Red Pirate Vest -->
        <path d="M68 114 Q100 108 132 114 L136 146 L64 146 Z" fill="${isG5 ? "#f8fafc" : "#dc2626"}" stroke="${isG5 ? "#cbd5e1" : "#991b1b"}" stroke-width="2.6" />
        <!-- Chest X Scar -->
        <path d="M90 116 L110 116 L108 142 L92 142 Z" fill="${skin}" />
        <path d="M94 122 L106 134 M106 122 L94 134" stroke="#b91c1c" stroke-width="2.4" stroke-linecap="round" />
        <!-- Gear 2 Steam Puffs -->
        ${isG2 ? `<circle cx="52" cy="116" r="10" fill="#ffffff" opacity="0.75" /><circle cx="148" cy="116" r="10" fill="#ffffff" opacity="0.75" />` : ""}
        <g class="pet-part-head">
          <!-- Hair -->
          <path d="M62 84 C54 58, 74 44, 100 44 C126 44, 146 58, 138 84 L144 92 L128 88 L72 88 L56 92 Z" fill="${hair}" stroke="#334155" stroke-width="2" />
          <!-- Face -->
          <ellipse cx="100" cy="86" rx="34" ry="31" fill="${skin}" stroke="#9a3412" stroke-width="2.4" />
          <!-- Iconic Straw Hat! -->
          <ellipse cx="100" cy="58" rx="52" ry="12" fill="#facc15" stroke="#a16207" stroke-width="2.6" />
          <path d="M68 58 C68 30, 132 30, 132 58 Z" fill="#facc15" stroke="#a16207" stroke-width="2.6" />
          <path d="M70 54 Q100 62 130 54 L132 58 Q100 66 68 58 Z" fill="#dc2626" />
          ${renderEyesAndMouth(84, 100, isG5 ? "#ec4899" : "#18181b", "#ffffff")}
          <!-- Under-eye Scar -->
          <path d="M110 95 Q116 98 122 95" fill="none" stroke="#991b1b" stroke-width="2" stroke-linecap="round" />
          ${renderAccessorySvg(accId, -18)}
        </g>
      </svg>
    `;
  }

  /* ==================== ANIME EXCLUSIVE 3: NARUTO ==================== */
  function renderNaruto(accId, evoStage = 1) {
    const isSage = evoStage === 2;
    const isKCM = evoStage === 3;
    const isSixPaths = evoStage === 4;
    const isBaryon = evoStage >= 5;
    const cloak = isBaryon ? "#ea580c" : isKCM || isSixPaths ? "#fbbf24" : "#f97316";
    const aura = isBaryon ? "#ef4444" : isKCM || isSixPaths ? "#fde047" : "";
    return `
      <svg class="pet-live-svg evo-form-${evoStage}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        ${aura ? `<circle class="pet-mega-aura-ring" cx="100" cy="102" r="82" fill="none" stroke="${aura}" stroke-width="3.6" stroke-dasharray="14 6" opacity="0.92" />` : ""}
        <!-- Kurama Fox Tails (Stage 3+) -->
        ${
          evoStage >= 3
            ? `<g class="pet-part-tail">
                <path d="M70 144 C30 148, 18 112, 34 86" fill="none" stroke="${isBaryon ? "#ef4444" : "#fbbf24"}" stroke-width="11" stroke-linecap="round" />
                <path d="M130 144 C170 148, 182 112, 166 86" fill="none" stroke="${isBaryon ? "#ef4444" : "#fbbf24"}" stroke-width="11" stroke-linecap="round" />
                <path d="M100 148 C150 164, 184 144, 182 118" fill="none" stroke="${isBaryon ? "#f97316" : "#fde047"}" stroke-width="9" stroke-linecap="round" opacity="0.85" />
              </g>`
            : ""
        }
        <!-- Six Paths Truth-Seeking Orbs (Stage 4+) -->
        ${
          evoStage >= 4
            ? `<g fill="#18181b" stroke="${isBaryon ? "#ef4444" : "#fde047"}" stroke-width="2">
                <circle cx="42" cy="70" r="6.5" /><circle cx="58" cy="44" r="6.5" /><circle cx="142" cy="44" r="6.5" /><circle cx="158" cy="70" r="6.5" />
              </g>`
            : ""
        }
        <!-- Ninja Sandals -->
        <g class="pet-paw-left"><ellipse cx="82" cy="172" rx="13" ry="8" fill="#1e293b" stroke="#0f172a" stroke-width="2.2" /></g>
        <g class="pet-paw-right"><ellipse cx="118" cy="172" rx="13" ry="8" fill="#1e293b" stroke="#0f172a" stroke-width="2.2" /></g>
        <!-- Orange-Black Ninja Jacket -->
        <path d="M68 116 Q100 110 132 116 L138 164 Q100 172 62 164 Z" fill="${cloak}" stroke="#9a3412" stroke-width="2.6" />
        <path d="M74 116 L94 116 L94 146 L70 146 Z" fill="#18181b" opacity="0.85" />
        <path d="M106 116 L126 116 L130 146 L106 146 Z" fill="#18181b" opacity="0.85" />
        <line x1="100" y1="116" x2="100" y2="166" stroke="#ffffff" stroke-width="2.2" />
        <!-- Glowing Rasengan in Hand! -->
        <circle cx="150" cy="138" r="${evoStage >= 4 ? 14 : 11}" fill="#38bdf8" opacity="0.9" />
        <circle cx="150" cy="138" r="6" fill="#e0f2fe" />
        <g class="pet-part-head">
          <!-- Spiky Blonde Hair (with Fox Ears in Baryon Mode!) -->
          <path d="M58 74 L40 50 L64 52 L58 24 L84 42 L100 18 L116 42 L142 24 L136 52 L160 50 L142 74 Z" fill="${isBaryon ? "#f97316" : "#facc15"}" stroke="#a16207" stroke-width="2.4" stroke-linejoin="round" />
          <!-- Face -->
          <ellipse cx="100" cy="86" rx="34" ry="31" fill="#fed7aa" stroke="#9a3412" stroke-width="2.4" />
          <!-- Konoha Forehead Protector (Headband) -->
          <rect x="65" y="59" width="70" height="12" rx="5" fill="#1e293b" />
          <rect x="82" y="60" width="36" height="10" rx="3" fill="#cbd5e1" stroke="#475569" stroke-width="1.4" />
          <text x="95" y="68" font-size="8" font-weight="800" fill="#1e293b">🌀</text>
          <!-- Sage Mode Eye Shadow -->
          ${isSage || isBaryon ? `<ellipse cx="83" cy="84" rx="11" ry="6" fill="#ea580c" opacity="0.55" /><ellipse cx="117" cy="84" rx="11" ry="6" fill="#ea580c" opacity="0.55" />` : ""}
          ${renderEyesAndMouth(84, 100, isSage || isSixPaths ? "#f59e0b" : "#0284c7", "#ffffff")}
          <!-- Iconic 3 Whiskers on Each Cheek -->
          <g stroke="#78350f" stroke-width="1.8" stroke-linecap="round">
            <line x1="68" y1="90" x2="77" y2="91" /><line x1="67" y1="95" x2="77" y2="95" /><line x1="69" y1="100" x2="77" y2="99" />
            <line x1="123" y1="91" x2="132" y2="90" /><line x1="123" y1="95" x2="133" y2="95" /><line x1="123" y1="99" x2="131" y2="100" />
          </g>
          ${renderAccessorySvg(accId, -14)}
        </g>
      </svg>
    `;
  }

  /* ==================== AVENGERS: DOOMSDAY 1 — DOCTOR DOOM ==================== */
  function renderDoctorDoom(accId, evoStage = 1) {
    const isGod = evoStage >= 5;
    const cloak = isGod ? "#f8fafc" : "#15803d";
    const cloakStroke = isGod ? "#cbd5e1" : "#052e16";
    const energy = isGod ? "#fde047" : "#4ade80";
    return `
      <svg class="pet-live-svg evo-form-${evoStage}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        ${evoStage >= 3 ? `<circle class="pet-mega-aura-ring" cx="100" cy="100" r="82" fill="none" stroke="${energy}" stroke-width="3.5" stroke-dasharray="14 7" opacity="0.9" />` : ""}
        <!-- Flowing Monarch Cloak -->
        <path class="pet-part-tail" d="M52 108 L34 176 Q100 186 166 176 L148 108 Z" fill="${cloak}" stroke="${cloakStroke}" stroke-width="2.8" />
        <!-- Armored Boots -->
        <g class="pet-paw-left"><ellipse cx="82" cy="172" rx="14" ry="8" fill="#64748b" stroke="#1e293b" stroke-width="2.2" /></g>
        <g class="pet-paw-right"><ellipse cx="118" cy="172" rx="14" ry="8" fill="#64748b" stroke="#1e293b" stroke-width="2.2" /></g>
        <!-- Tunic & Gold Cloak Clasps -->
        <path d="M68 114 Q100 108 132 114 L136 164 L64 164 Z" fill="${cloak}" stroke="${cloakStroke}" stroke-width="2.6" />
        <rect x="66" y="138" width="68" height="9" rx="3" fill="#78350f" stroke="#451a03" stroke-width="1.8" />
        <rect x="93" y="136" width="14" height="13" rx="2" fill="#facc15" />
        <circle cx="74" cy="118" r="6" fill="#facc15" stroke="#a16207" stroke-width="1.8" />
        <circle cx="126" cy="118" r="6" fill="#facc15" stroke="#a16207" stroke-width="1.8" />
        <!-- Glowing Arcane Doom Energy Orb -->
        <circle cx="48" cy="134" r="${evoStage >= 4 ? 14 : 10}" fill="${energy}" opacity="0.88" />
        <circle cx="48" cy="134" r="5.5" fill="#ffffff" />
        <g class="pet-part-head">
          <!-- Iconic Hood -->
          <path d="M52 94 C48 44, 72 28, 100 28 C128 28, 152 44, 148 94 Q100 112 52 94 Z" fill="${cloak}" stroke="${cloakStroke}" stroke-width="2.8" />
          <!-- Metallic Iron Mask -->
          <path d="M68 62 Q100 50 132 62 L128 100 Q100 112 72 100 Z" fill="#cbd5e1" stroke="#475569" stroke-width="2.6" />
          <line x1="84" y1="96" x2="116" y2="96" stroke="#334155" stroke-width="3" stroke-linecap="round" />
          <line x1="90" y1="92" x2="90" y2="100" stroke="#334155" stroke-width="2" />
          <line x1="100" y1="92" x2="100" y2="100" stroke="#334155" stroke-width="2" />
          <line x1="110" y1="92" x2="110" y2="100" stroke="#334155" stroke-width="2" />
          <!-- Glowing Eyes behind Mask -->
          <ellipse cx="84" cy="78" rx="7" ry="4.5" fill="#0f172a" /><circle cx="84" cy="78" r="3" fill="${energy}" />
          <ellipse cx="116" cy="78" rx="7" ry="4.5" fill="#0f172a" /><circle cx="116" cy="78" r="3" fill="${energy}" />
          ${renderAccessorySvg(accId, -16)}
        </g>
      </svg>
    `;
  }

  /* ==================== AVENGERS: DOOMSDAY 2 — IRON MAN ==================== */
  function renderIronMan(accId, evoStage = 1) {
    const isCosmic = evoStage >= 5;
    const red = isCosmic ? "#f8fafc" : "#dc2626";
    const gold = "#facc15";
    const glow = isCosmic ? "#a855f7" : "#38bdf8";
    return `
      <svg class="pet-live-svg evo-form-${evoStage}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        ${evoStage >= 3 ? `<circle class="pet-mega-aura-ring" cx="100" cy="100" r="82" fill="none" stroke="${glow}" stroke-width="3.2" stroke-dasharray="12 6" opacity="0.9" />` : ""}
        ${evoStage >= 4 ? renderStage3Wings(glow, "#1d4ed8") : ""}
        <!-- Thruster Boots -->
        <g class="pet-paw-left"><ellipse cx="82" cy="172" rx="14" ry="8" fill="${red}" stroke="#7f1d1d" stroke-width="2.2" /><ellipse cx="82" cy="180" rx="7" ry="4" fill="${glow}" opacity="0.85" /></g>
        <g class="pet-paw-right"><ellipse cx="118" cy="172" rx="14" ry="8" fill="${red}" stroke="#7f1d1d" stroke-width="2.2" /><ellipse cx="118" cy="180" rx="7" ry="4" fill="${glow}" opacity="0.85" /></g>
        <!-- Armored Torso -->
        <path d="M66 114 Q100 108 134 114 L138 164 Q100 172 62 164 Z" fill="${red}" stroke="#7f1d1d" stroke-width="2.6" />
        <path d="M76 118 L124 118 L118 152 L82 152 Z" fill="${gold}" opacity="0.9" />
        <!-- Iconic Glowing Arc Reactor -->
        <circle cx="100" cy="133" r="11" fill="${glow}" stroke="#ffffff" stroke-width="2.2" />
        <circle cx="100" cy="133" r="5.5" fill="#ffffff" />
        <g class="pet-part-head">
          <ellipse cx="100" cy="80" rx="36" ry="34" fill="${red}" stroke="#7f1d1d" stroke-width="2.8" />
          <!-- Golden Faceplate -->
          <path d="M74 64 L88 58 L92 66 L108 66 L112 58 L126 64 L124 98 Q100 108 76 98 Z" fill="${gold}" stroke="#a16207" stroke-width="2" />
          <!-- Glowing Cyan Eyes -->
          <rect x="78" y="76" width="16" height="6" rx="3" fill="${glow}" stroke="#ffffff" stroke-width="1.2" />
          <rect x="106" y="76" width="16" height="6" rx="3" fill="${glow}" stroke="#ffffff" stroke-width="1.2" />
          <line x1="88" y1="95" x2="112" y2="95" stroke="#78350f" stroke-width="2.5" stroke-linecap="round" />
          ${renderAccessorySvg(accId, -10)}
        </g>
      </svg>
    `;
  }

  /* ==================== AVENGERS: DOOMSDAY 3 — THOR ==================== */
  function renderThor(accId, evoStage = 1) {
    const isRune = evoStage >= 5;
    return `
      <svg class="pet-live-svg evo-form-${evoStage}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        ${evoStage >= 2 ? `<circle class="pet-mega-aura-ring" cx="100" cy="100" r="82" fill="none" stroke="${isRune ? "#fde047" : "#38bdf8"}" stroke-width="3.5" stroke-dasharray="14 6" opacity="0.92" />` : ""}
        <!-- Crimson Asgardian Cape -->
        <path class="pet-part-tail" d="M54 110 L36 176 Q100 184 164 176 L146 110 Z" fill="#dc2626" stroke="#7f1d1d" stroke-width="2.6" />
        <g class="pet-paw-left"><ellipse cx="82" cy="172" rx="14" ry="8" fill="#1e293b" stroke="#0f172a" stroke-width="2.2" /></g>
        <g class="pet-paw-right"><ellipse cx="118" cy="172" rx="14" ry="8" fill="#1e293b" stroke="#0f172a" stroke-width="2.2" /></g>
        <!-- Asgardian Armor & Silver Discs -->
        <path d="M68 114 Q100 108 132 114 L136 164 L64 164 Z" fill="#1e293b" stroke="#0f172a" stroke-width="2.6" />
        <circle cx="84" cy="126" r="6" fill="#cbd5e1" /><circle cx="116" cy="126" r="6" fill="#cbd5e1" />
        <circle cx="84" cy="144" r="6" fill="#cbd5e1" /><circle cx="116" cy="144" r="6" fill="#cbd5e1" />
        <!-- Mjolnir / Stormbreaker in Hand -->
        <g transform="translate(152, 128)">
          <rect x="-14" y="-14" width="28" height="18" rx="4" fill="#94a3b8" stroke="#334155" stroke-width="2.2" />
          <rect x="-3" y="4" width="6" height="20" rx="2" fill="#78350f" />
          <text x="-8" y="-1" font-size="11" fill="#38bdf8">⚡</text>
        </g>
        <g class="pet-part-head">
          <!-- Flowing Blonde Hair -->
          <path d="M56 76 C54 44, 146 44, 144 76 L148 104 L52 104 Z" fill="#facc15" stroke="#a16207" stroke-width="2.2" />
          <ellipse cx="100" cy="84" rx="34" ry="31" fill="#fed7aa" stroke="#9a3412" stroke-width="2.4" />
          <!-- Winged Asgardian Helmet -->
          <path d="M66 64 Q100 34 134 64 Z" fill="#cbd5e1" stroke="#475569" stroke-width="2.4" />
          <polygon points="66,60 40,34 60,68" fill="#ffffff" stroke="#64748b" stroke-width="2" />
          <polygon points="134,60 160,34 140,68" fill="#ffffff" stroke="#64748b" stroke-width="2" />
          ${renderEyesAndMouth(84, 98, evoStage >= 2 ? "#38bdf8" : "#0284c7", "#ffffff")}
          ${renderAccessorySvg(accId, -14)}
        </g>
      </svg>
    `;
  }

  /* ==================== AVENGERS: DOOMSDAY 4 — SPIDER-MAN ==================== */
  function renderSpiderMan(accId, evoStage = 1) {
    const isSymbiote = evoStage === 3;
    const isCosmic = evoStage >= 5;
    const suitRed = isSymbiote ? "#18181b" : isCosmic ? "#1e1b4b" : "#dc2626";
    const suitBlue = isSymbiote ? "#09090b" : isCosmic ? "#38bdf8" : "#1d4ed8";
    return `
      <svg class="pet-live-svg evo-form-${evoStage}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        ${isCosmic ? `<circle class="pet-mega-aura-ring" cx="100" cy="100" r="82" fill="none" stroke="#38bdf8" stroke-width="3.4" stroke-dasharray="10 6" opacity="0.9" />` : ""}
        <!-- 4 Golden Iron Spider Mechanical Legs (Stage 4+) -->
        ${
          evoStage >= 4
            ? `<g stroke="#facc15" stroke-width="5" stroke-linecap="round" fill="none">
                <path d="M70 120 L34 78 L20 104" /><path d="M72 136 L26 118 L18 148" />
                <path d="M130 120 L166 78 L180 104" /><path d="M128 136 L174 118 L182 148" />
              </g>`
            : ""
        }
        <g class="pet-paw-left"><ellipse cx="82" cy="172" rx="14" ry="8" fill="${suitRed}" stroke="#0f172a" stroke-width="2.2" /></g>
        <g class="pet-paw-right"><ellipse cx="118" cy="172" rx="14" ry="8" fill="${suitRed}" stroke="#0f172a" stroke-width="2.2" /></g>
        <path d="M68 114 Q100 108 132 114 L136 164 Q100 172 64 164 Z" fill="${suitBlue}" stroke="#0f172a" stroke-width="2.6" />
        <path d="M78 114 L122 114 L116 146 L84 146 Z" fill="${suitRed}" />
        <!-- Spider Emblem -->
        <text x="92" y="137" font-size="16">🕷️</text>
        <g class="pet-part-head">
          <ellipse cx="100" cy="82" rx="36" ry="34" fill="${suitRed}" stroke="#0f172a" stroke-width="2.6" />
          <!-- Web Lines -->
          <path d="M100 48 L100 116 M64 82 L136 82 M74 58 L126 106 M126 58 L74 106" stroke="rgba(0,0,0,0.28)" stroke-width="1.4" />
          <!-- Expressive White Spider Lenses -->
          <path d="M72 74 Q84 66 94 84 Q80 94 72 74 Z" fill="#ffffff" stroke="#0f172a" stroke-width="3" />
          <path d="M128 74 Q116 66 106 84 Q120 94 128 74 Z" fill="#ffffff" stroke="#0f172a" stroke-width="3" />
          ${renderAccessorySvg(accId, -10)}
        </g>
      </svg>
    `;
  }

  /* ==================== NEW COLLECTION: 6 NORMAL + 4 DEITY PETS ==================== */
  const NEW_PET_THEMES = {
    "sakura-deer":     { body: "#fbcfe8", stroke: "#be185d", belly: "#fff1f2", ear: "#f472b6", aura: "#f9a8d4", badge: "🌸", horns: "antler" },
    "ember-fox":       { body: "#fb923c", stroke: "#9a3412", belly: "#fef3c7", ear: "#ef4444", aura: "#f97316", badge: "🔥", horns: "fox" },
    "cloud-sheep":     { body: "#f8fafc", stroke: "#64748b", belly: "#e0f2fe", ear: "#bae6fd", aura: "#38bdf8", badge: "☁️", horns: "cloud" },
    "thunder-tiger":   { body: "#facc15", stroke: "#854d0e", belly: "#fef9c3", ear: "#1e293b", aura: "#fde047", badge: "⚡", horns: "tiger" },
    "crystal-whale":   { body: "#38bdf8", stroke: "#0369a1", belly: "#e0f2fe", ear: "#a855f7", aura: "#818cf8", badge: "💎", horns: "fin" },
    "emerald-griffin": { body: "#34d399", stroke: "#065f46", belly: "#fef3c7", ear: "#f59e0b", aura: "#10b981", badge: "🦅", horns: "wings" },
    "chrono-dragon":   { body: "#0f172a", stroke: "#38bdf8", belly: "#fde047", ear: "#f59e0b", aura: "#38bdf8", badge: "⏳", horns: "deity-dragon", isDeity: true },
    "void-seraph":     { body: "#312e81", stroke: "#e879f9", belly: "#f5d0fe", ear: "#c084fc", aura: "#e879f9", badge: "🪽", horns: "deity-wings", isDeity: true },
    "storm-pegasus":   { body: "#e0f2fe", stroke: "#0284c7", belly: "#fef08a", ear: "#38bdf8", aura: "#fde047", badge: "🌩️", horns: "deity-pegasus", isDeity: true },
    "crimson-kitsune": { body: "#dc2626", stroke: "#fef08a", belly: "#fffbeb", ear: "#f59e0b", aura: "#fb923c", badge: "🦊", horns: "deity-tails", isDeity: true },
    "thanos":          { body: "#7e22ce", stroke: "#facc15", belly: "#eab308", ear: "#6b21a8", aura: "#facc15", badge: "🧤", horns: "deity-wings", isDeity: true },
    "frieza":          { body: "#f8fafc", stroke: "#9333ea", belly: "#c084fc", ear: "#7e22ce", aura: "#fde047", badge: "❄️", horns: "deity-tails", isDeity: true },
    "kaido":           { body: "#0284c7", stroke: "#f97316", belly: "#38bdf8", ear: "#1e293b", aura: "#ef4444", badge: "🐉", horns: "deity-dragon", isDeity: true },
    "madara":          { body: "#991b1b", stroke: "#18181b", belly: "#dc2626", ear: "#18181b", aura: "#38bdf8", badge: "👁️", horns: "deity-wings", isDeity: true }
  };

  function renderNewCollectionPet(petId, accId, evoStage = 1) {
    const t = NEW_PET_THEMES[petId] || NEW_PET_THEMES["sakura-deer"];
    const isEvo3 = evoStage >= 3;
    const isMega = evoStage >= 4;
    const isSupreme = evoStage >= 5;
    return `
      <svg class="pet-live-svg evo-form-${evoStage}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        ${isMega ? `<circle class="pet-mega-aura-ring" cx="100" cy="100" r="84" fill="none" stroke="${t.aura}" stroke-width="${isSupreme ? 4.2 : 3.2}" stroke-dasharray="14 6" opacity="0.9" />` : ""}
        ${isSupreme ? `<circle cx="100" cy="100" r="72" fill="${t.aura}" opacity="0.16" />` : ""}
        ${
          t.horns === "wings" || t.horns === "deity-wings" || t.horns === "deity-pegasus" || t.horns === "deity-dragon" || isMega
            ? `<g class="pet-mega-wings">
                <g class="pet-wing-left"><path d="M68 118 C18 88, 10 42, 42 32 C56 54, 64 78, 72 104 Z" fill="${t.aura}" stroke="${t.stroke}" stroke-width="2.6" opacity="0.92" /></g>
                <g class="pet-wing-right"><path d="M132 118 C182 88, 190 42, 158 32 C144 54, 136 78, 128 104 Z" fill="${t.aura}" stroke="${t.stroke}" stroke-width="2.6" opacity="0.92" /></g>
              </g>`
            : ""
        }
        ${
          t.horns === "deity-tails" || t.horns === "fox"
            ? `<g class="pet-part-tail">
                <path d="M132 146 C172 146, 184 114, 166 92 C158 110, 146 126, 128 134 Z" fill="${t.body}" stroke="${t.stroke}" stroke-width="2.4" />
                ${t.isDeity || isEvo3 ? `<path d="M68 146 C28 146, 16 114, 34 92 C42 110, 54 126, 72 134 Z" fill="${t.body}" stroke="${t.stroke}" stroke-width="2.4" />` : ""}
              </g>`
            : ""
        }
        <g class="pet-paw-left"><ellipse cx="78" cy="168" rx="14" ry="10" fill="${t.body}" stroke="${t.stroke}" stroke-width="2.4" /></g>
        <g class="pet-paw-right"><ellipse cx="122" cy="168" rx="14" ry="10" fill="${t.body}" stroke="${t.stroke}" stroke-width="2.4" /></g>
        <ellipse cx="100" cy="136" rx="44" ry="36" fill="${t.body}" stroke="${t.stroke}" stroke-width="2.8" />
        <ellipse cx="100" cy="142" rx="28" ry="24" fill="${t.belly}" />
        <g class="pet-part-head">
          ${
            t.horns === "antler"
              ? `<path d="M74 54 L60 22 M66 38 L52 34 M126 54 L140 22 M134 38 L148 34" stroke="#92400e" stroke-width="4.5" stroke-linecap="round" />`
              : `<g class="pet-ear-left"><polygon points="66,64 52,26 88,50" fill="${t.ear}" stroke="${t.stroke}" stroke-width="2.4" /></g>
                 <g class="pet-ear-right"><polygon points="134,64 148,26 112,50" fill="${t.ear}" stroke="${t.stroke}" stroke-width="2.4" /></g>`
          }
          ${t.isDeity ? `<ellipse cx="100" cy="30" rx="24" ry="6" fill="none" stroke="#fde047" stroke-width="3.2" />` : ""}
          <ellipse cx="100" cy="84" rx="42" ry="35" fill="${t.body}" stroke="${t.stroke}" stroke-width="2.8" />
          ${t.horns === "tiger" ? `<path d="M90 54 L100 66 L110 54 M66 80 L76 84 M134 80 L124 84" stroke="#1e293b" stroke-width="3" stroke-linecap="round" fill="none" />` : ""}
          ${renderEyesAndMouth(82, 98, t.isDeity ? "#fde047" : "#0f172a", "#ffffff")}
          <text x="92" y="150" font-size="16">${t.badge}</text>
          ${renderAccessorySvg(accId, -4)}
        </g>
      </svg>
    `;
  }

  function buildEvoStageOverlay(s, petId) {
    const isDark = ["cosmic-slime", "abyssal-fenrir", "gengar", "mewtwo", "doctor-doom", "void-seraph", "chrono-dragon"].includes(petId);
    const c1 = isDark ? "#c084fc" : "#f59e0b";
    const c2 = isDark ? "#38bdf8" : "#ec4899";

    if (s === 1) {
      return {
        back: `<ellipse cx="100" cy="176" rx="34" ry="8" fill="rgba(0,0,0,0.12)" />`,
        front: `<g opacity="0.85"><circle cx="152" cy="52" r="3" fill="#fde047" /><circle cx="48" cy="64" r="2.2" fill="#f9a8d4" /></g>`,
        scale: "translate(16, 22) scale(0.84)"
      };
    }
    if (s === 2) {
      return {
        back: `
          <ellipse cx="100" cy="178" rx="44" ry="9" fill="rgba(0,0,0,0.16)" />
          <circle cx="100" cy="108" r="68" fill="none" stroke="${c2}" stroke-width="2" stroke-dasharray="8 8" opacity="0.45" />
        `,
        front: `
          <g opacity="0.92">
            <path d="M74 114 Q100 128 126 114" fill="none" stroke="${c2}" stroke-width="5" stroke-linecap="round" />
            <circle cx="100" cy="122" r="5.5" fill="#fde047" stroke="#b45309" stroke-width="1.5" />
          </g>
        `,
        scale: "translate(5, 6) scale(0.95)"
      };
    }
    if (s === 3) {
      return {
        back: `
          <ellipse cx="100" cy="180" rx="52" ry="10" fill="rgba(0,0,0,0.2)" />
          <circle cx="100" cy="102" r="78" fill="${c1}" opacity="0.12" />
          <circle class="pet-mega-aura-ring" cx="100" cy="102" r="76" fill="none" stroke="${c1}" stroke-width="2.6" stroke-dasharray="14 8" opacity="0.72" />
        `,
        front: `
          <g class="pet-orbit-stars">
            <circle cx="28" cy="84" r="6.5" fill="${c1}" stroke="#fff" stroke-width="1.6" />
            <circle cx="172" cy="84" r="6.5" fill="${c2}" stroke="#fff" stroke-width="1.6" />
            <polygon points="100,40 105,50 100,56 95,50" fill="#fde047" stroke="#b45309" stroke-width="1.2" />
          </g>
        `,
        scale: "translate(-2, -2) scale(1.02)"
      };
    }
    if (s === 4) {
      return {
        back: `
          <ellipse cx="100" cy="182" rx="58" ry="11" fill="rgba(0,0,0,0.24)" />
          <circle cx="100" cy="100" r="86" fill="${c2}" opacity="0.14" />
          <circle class="pet-mega-aura-ring" cx="100" cy="100" r="85" fill="none" stroke="${c2}" stroke-width="3.6" stroke-dasharray="18 6" opacity="0.88" />
          <circle cx="100" cy="100" r="72" fill="none" stroke="${c1}" stroke-width="2" stroke-dasharray="6 6" opacity="0.7" />
          <path d="M58 112 L8 62 L24 120 Z" fill="${c2}" opacity="0.45" />
          <path d="M142 112 L192 62 L176 120 Z" fill="${c2}" opacity="0.45" />
        `,
        front: `
          <g class="pet-orbit-stars">
            <circle cx="24" cy="64" r="7.5" fill="${c2}" stroke="#fff" stroke-width="1.8" />
            <circle cx="176" cy="64" r="7.5" fill="${c1}" stroke="#fff" stroke-width="1.8" />
            <path d="M88 32 L100 18 L112 32 L100 38 Z" fill="#38bdf8" stroke="#fff" stroke-width="1.5" />
          </g>
        `,
        scale: "translate(-5, -5) scale(1.05)"
      };
    }
    // Stage 5: Supreme / Secret God-Tier!
    return {
      back: `
        <ellipse cx="100" cy="184" rx="64" ry="12" fill="rgba(245,158,11,0.3)" />
        <circle cx="100" cy="100" r="92" fill="url(#supGlow)" opacity="0.22" />
        <defs><radialGradient id="supGlow"><stop offset="0%" stop-color="#fde047"/><stop offset="60%" stop-color="${c2}"/><stop offset="100%" stop-color="transparent"/></radialGradient></defs>
        <circle class="pet-mega-aura-ring" cx="100" cy="100" r="90" fill="none" stroke="#fde047" stroke-width="4.2" stroke-dasharray="20 6" opacity="0.95" />
        <circle cx="100" cy="100" r="78" fill="none" stroke="${c2}" stroke-width="2.6" stroke-dasharray="10 6" opacity="0.85" />
        <path d="M54 108 L4 44 L22 124 Z" fill="#fde047" opacity="0.52" />
        <path d="M146 108 L196 44 L178 124 Z" fill="#fde047" opacity="0.52" />
      `,
      front: `
        <g class="pet-orbit-stars">
          <ellipse cx="100" cy="18" rx="34" ry="7" fill="none" stroke="#fde047" stroke-width="3.6" />
          <polygon points="100,4 104,13 114,14 106,20 109,29 100,24 91,29 94,20 86,14 96,13" fill="#fde047" stroke="#b45309" stroke-width="1.2" />
          <circle cx="20" cy="54" r="6" fill="#fde047" />
          <circle cx="180" cy="54" r="6" fill="#fde047" />
          <circle cx="24" cy="146" r="5" fill="${c2}" />
          <circle cx="176" cy="146" r="5" fill="${c2}" />
        </g>
      `,
      scale: "translate(-7, -6) scale(1.07)"
    };
  }

  /* ==================== BOSS-EXCLUSIVE 5: THANOS ==================== */
  function renderThanos(accId, evoStage = 1) {
    const isMega = evoStage >= 4;
    return `
      <svg class="pet-live-svg evo-form-${evoStage}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <!-- Golden Titan Armor Body -->
        <g class="pet-paw-left"><ellipse cx="76" cy="170" rx="15" ry="10" fill="#ca8a04" stroke="#713f12" stroke-width="2.4" /></g>
        <g class="pet-paw-right"><ellipse cx="124" cy="170" rx="15" ry="10" fill="#ca8a04" stroke="#713f12" stroke-width="2.4" /></g>
        <path d="M58 112 Q100 104 142 112 L146 164 Q100 174 54 164 Z" fill="#1e3a8a" stroke="#facc15" stroke-width="3" />
        <path d="M68 112 L132 112 L124 144 L76 144 Z" fill="#eab308" stroke="#854d0e" stroke-width="2.2" />
        <!-- Iconic Infinity Gauntlet with 6 Glowing Stones! -->
        <g transform="translate(136,118)">
          <rect x="0" y="0" width="28" height="34" rx="9" fill="#facc15" stroke="#854d0e" stroke-width="2.4" />
          <circle cx="7" cy="10" r="3.4" fill="#a855f7" />
          <circle cx="14" cy="8" r="3.4" fill="#3b82f6" />
          <circle cx="21" cy="10" r="3.4" fill="#ef4444" />
          <circle cx="23" cy="18" r="3.2" fill="#f97316" />
          <circle cx="7" cy="20" r="3.2" fill="#22c55e" />
          <circle cx="15" cy="19" r="4.2" fill="#fef08a" stroke="#ca8a04" stroke-width="1" />
        </g>
        <g class="pet-part-head">
          <!-- Purple Titan Head + Grooved Chin -->
          <ellipse cx="100" cy="82" rx="38" ry="36" fill="#7e22ce" stroke="#4c1d95" stroke-width="2.8" />
          <!-- Golden Ribbed Warlord Helmet -->
          <path d="M62 76 C62 42, 138 42, 138 76 L132 64 L100 72 L68 64 Z" fill="#eab308" stroke="#854d0e" stroke-width="2.4" />
          <rect x="95" y="42" width="10" height="28" rx="3" fill="#fde047" stroke="#854d0e" stroke-width="1.6" />
          <!-- Grooved Chin Lines -->
          <path d="M88 104 L88 116 M96 106 L96 118 M104 106 L104 118 M112 104 L112 116" stroke="#4c1d95" stroke-width="2" stroke-linecap="round" />
          <!-- Fierce Glowing Eyes -->
          <path d="M74 82 L92 86 L78 90 Z" fill="${isMega ? "#fde047" : "#38bdf8"}" />
          <path d="M126 82 L108 86 L122 90 Z" fill="${isMega ? "#fde047" : "#38bdf8"}" />
          <path d="M84 99 Q100 94 116 99" fill="none" stroke="#3b0764" stroke-width="2.8" stroke-linecap="round" />
          ${renderAccessorySvg(accId, -10)}
        </g>
      </svg>
    `;
  }

  /* ==================== BOSS-EXCLUSIVE 6: FRIEZA ==================== */
  function renderFrieza(accId, evoStage = 1) {
    const isGold = evoStage === 3;
    const isBlack = evoStage >= 4;
    const skin = isBlack ? "#1e293b" : isGold ? "#facc15" : "#f8fafc";
    const gem = isBlack ? "#a855f7" : isGold ? "#7e22ce" : "#9333ea";
    const stroke = isBlack ? "#c084fc" : isGold ? "#a16207" : "#64748b";
    return `
      <svg class="pet-live-svg evo-form-${evoStage}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <!-- Long Whipping Frieza Tail -->
        <g class="pet-part-tail">
          <path d="M126 150 C170 156, 186 122, 168 96 C158 84, 146 98, 152 112" fill="none" stroke="${skin}" stroke-width="11" stroke-linecap="round" />
          <path d="M126 150 C170 156, 186 122, 168 96" fill="none" stroke="${stroke}" stroke-width="2" />
        </g>
        <g class="pet-paw-left"><ellipse cx="82" cy="170" rx="12" ry="9" fill="${skin}" stroke="${stroke}" stroke-width="2.2" /></g>
        <g class="pet-paw-right"><ellipse cx="118" cy="170" rx="12" ry="9" fill="${skin}" stroke="${stroke}" stroke-width="2.2" /></g>
        <ellipse cx="100" cy="138" rx="34" ry="34" fill="${skin}" stroke="${stroke}" stroke-width="2.6" />
        <ellipse cx="100" cy="134" rx="18" ry="14" fill="${gem}" />
        <g class="pet-part-head">
          <!-- Iconic Ear Vents -->
          <circle cx="62" cy="84" r="8" fill="${skin}" stroke="${stroke}" stroke-width="2.2" />
          <circle cx="138" cy="84" r="8" fill="${skin}" stroke="${stroke}" stroke-width="2.2" />
          <!-- Sleek Head + Purple Crown Dome -->
          <ellipse cx="100" cy="80" rx="36" ry="34" fill="${skin}" stroke="${stroke}" stroke-width="2.6" />
          <ellipse cx="100" cy="58" rx="22" ry="13" fill="${gem}" stroke="#581c87" stroke-width="2" />
          <!-- Purple Tear Lines & Crimson Emperor Eyes -->
          <path d="M84 90 L84 102 M116 90 L116 102" stroke="${gem}" stroke-width="2.4" stroke-linecap="round" />
          <path d="M72 82 L92 86 L76 90 Z" fill="#ef4444" stroke="#7f1d1d" stroke-width="1.4" />
          <path d="M128 82 L108 86 L124 90 Z" fill="#ef4444" stroke="#7f1d1d" stroke-width="1.4" />
          <path d="M88 100 Q100 106 112 98" fill="none" stroke="#581c87" stroke-width="2.6" stroke-linecap="round" />
          ${renderAccessorySvg(accId, -10)}
        </g>
      </svg>
    `;
  }

  /* ==================== BOSS-EXCLUSIVE 7: KAIDO ==================== */
  function renderKaido(accId, evoStage = 1) {
    const isDragon = evoStage >= 4;
    const skin = isDragon ? "#0284c7" : "#f5d0a9";
    const stroke = isDragon ? "#0c4a6e" : "#78350f";
    return `
      <svg class="pet-live-svg evo-form-${evoStage}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <!-- Wild Spiky Black Hair Mane -->
        <path d="M44 128 L34 86 L56 62 L100 44 L144 62 L166 86 L156 128 Z" fill="#0f172a" />
        <!-- Spiked Kanabo Club -->
        <g transform="translate(148,74) rotate(18)">
          <rect x="0" y="0" width="14" height="74" rx="5" fill="#1e293b" stroke="#94a3b8" stroke-width="2" />
          <circle cx="0" cy="16" r="3" fill="#e2e8f0" /><circle cx="14" cy="28" r="3" fill="#e2e8f0" /><circle cx="0" cy="42" r="3" fill="#e2e8f0" />
        </g>
        <g class="pet-paw-left"><ellipse cx="76" cy="170" rx="15" ry="10" fill="#1e293b" /></g>
        <g class="pet-paw-right"><ellipse cx="124" cy="170" rx="15" ry="10" fill="#1e293b" /></g>
        <!-- Muscular Torso + X-Shaped Chest Scar + Purple Sash -->
        <ellipse cx="100" cy="136" rx="44" ry="34" fill="${skin}" stroke="${stroke}" stroke-width="2.8" />
        <path d="M84 124 L112 146 M112 124 L84 146" stroke="#b91c1c" stroke-width="3.2" stroke-linecap="round" />
        <rect x="60" y="150" width="80" height="14" rx="6" fill="#7c3aed" stroke="#fde047" stroke-width="2" />
        <g class="pet-part-head">
          <!-- Iconic Giant Curved Bull Horns -->
          <path d="M68 64 C40 54, 28 30, 44 18 C48 34, 58 46, 76 52 Z" fill="#fef3c7" stroke="#78350f" stroke-width="2.4" />
          <path d="M132 64 C160 54, 172 30, 156 18 C152 34, 142 46, 124 52 Z" fill="#fef3c7" stroke="#78350f" stroke-width="2.4" />
          <ellipse cx="100" cy="82" rx="36" ry="32" fill="${skin}" stroke="${stroke}" stroke-width="2.8" />
          <!-- Fierce Eyes -->
          <path d="M74 78 L92 84 L76 88 Z" fill="#fde047" stroke="#0f172a" stroke-width="1.6" />
          <path d="M126 78 L108 84 L124 88 Z" fill="#fde047" stroke="#0f172a" stroke-width="1.6" />
          <!-- Iconic Long Flowing Black Mustache -->
          <path d="M100 96 C84 96, 66 112, 54 128 M100 96 C116 96, 134 112, 146 128" fill="none" stroke="#0f172a" stroke-width="5.5" stroke-linecap="round" />
          ${renderAccessorySvg(accId, -10)}
        </g>
      </svg>
    `;
  }

  /* ==================== BOSS-EXCLUSIVE 8: MADARA ==================== */
  function renderMadara(accId, evoStage = 1) {
    const isRinne = evoStage >= 3;
    const isSusanoo = evoStage >= 4;
    return `
      <svg class="pet-live-svg evo-form-${evoStage}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        ${isSusanoo ? `<path d="M36 168 C22 104, 50 40, 100 32 C150 40, 178 104, 164 168" fill="none" stroke="#38bdf8" stroke-width="6" stroke-dasharray="14 6" opacity="0.85" />` : ""}
        <!-- Wild Spiky Uchiha Black Hair -->
        <path d="M40 124 L26 84 L50 56 L78 32 L100 44 L122 32 L150 56 L174 84 L160 124 Z" fill="#09090b" />
        <g class="pet-paw-left"><ellipse cx="80" cy="170" rx="13" ry="9" fill="#18181b" /></g>
        <g class="pet-paw-right"><ellipse cx="120" cy="170" rx="13" ry="9" fill="#18181b" /></g>
        <!-- Crimson Uchiha Samurai Plate Armor -->
        <path d="M62 114 Q100 106 138 114 L142 164 Q100 172 58 164 Z" fill="#991b1b" stroke="#18181b" stroke-width="2.8" />
        <line x1="64" y1="130" x2="136" y2="130" stroke="#18181b" stroke-width="2.4" />
        <line x1="62" y1="146" x2="138" y2="146" stroke="#18181b" stroke-width="2.4" />
        <g class="pet-part-head">
          <ellipse cx="100" cy="82" rx="33" ry="31" fill="#fde6d2" stroke="#18181b" stroke-width="2.4" />
          <!-- Hair Bangs -->
          <path d="M68 72 L86 58 L98 76 L112 58 L132 72 L124 50 L76 50 Z" fill="#09090b" />
          <!-- Glowing Sharingan / Rinnegan Eyes -->
          <circle cx="84" cy="84" r="6.5" fill="${isRinne ? "#c084fc" : "#ef4444"}" stroke="#09090b" stroke-width="1.8" />
          <circle cx="84" cy="84" r="2.2" fill="#09090b" />
          <circle cx="116" cy="84" r="6.5" fill="${isRinne ? "#c084fc" : "#ef4444"}" stroke="#09090b" stroke-width="1.8" />
          <circle cx="116" cy="84" r="2.2" fill="#09090b" />
          <path d="M90 100 Q100 104 110 98" fill="none" stroke="#18181b" stroke-width="2.4" stroke-linecap="round" />
          ${renderAccessorySvg(accId, -10)}
        </g>
      </svg>
    `;
  }

  /* ==================== SPECIAL BANNER: MADARA UCHIHA (3 RADICALLY DIFFERENT FORMS!) ==================== */
  function renderMadaraSpecial(accId, evoStage = 1) {
    const s = Math.max(1, Math.min(3, Number(evoStage) || 1));

    // STAGE 3: TEN-TAILS SIX PATHS MADARA (White Hair + White Cloak + 6 Magatama + 3rd Eye + 9 Truth-Seeking Orbs + Staff!)
    if (s >= 3) {
      return `
        <svg class="pet-live-svg evo-form-5" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <circle class="pet-mega-aura-ring" cx="100" cy="100" r="88" fill="none" stroke="#e2e8f0" stroke-width="3.6" stroke-dasharray="16 6" opacity="0.92" />
          <!-- 9 Orbiting Black Truth-Seeking Orbs -->
          <g class="pet-orbit-stars" fill="#09090b" stroke="#38bdf8" stroke-width="1.6">
            <circle cx="28" cy="72" r="7" /><circle cx="172" cy="72" r="7" />
            <circle cx="22" cy="112" r="7" /><circle cx="178" cy="112" r="7" />
            <circle cx="42" cy="44" r="6.5" /><circle cx="158" cy="44" r="6.5" />
            <circle cx="68" cy="24" r="6" /><circle cx="132" cy="24" r="6" />
            <circle cx="100" cy="16" r="6.5" />
          </g>
          <!-- Six Paths Black Staff -->
          <line x1="158" y1="30" x2="150" y2="178" stroke="#09090b" stroke-width="5.5" stroke-linecap="round" />
          <circle cx="158" cy="30" r="9" fill="none" stroke="#fde047" stroke-width="3" />
          <!-- Pure White Otsutsuki Cloak + 6 Black Magatama Collar -->
          <path d="M56 112 Q100 104 144 112 L154 176 Q100 184 46 176 Z" fill="#f8fafc" stroke="#94a3b8" stroke-width="2.6" />
          <g fill="#09090b">
            <circle cx="76" cy="120" r="3.4" /><circle cx="86" cy="124" r="3.4" /><circle cx="96" cy="126" r="3.4" />
            <circle cx="104" cy="126" r="3.4" /><circle cx="114" cy="124" r="3.4" /><circle cx="124" cy="120" r="3.4" />
          </g>
          <g class="pet-part-head">
            <!-- Flowing White Ten-Tails Hair + White Headband Horn -->
            <path d="M46 118 L36 78 L58 48 L100 32 L142 48 L164 78 L154 118 Z" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="2" />
            <ellipse cx="100" cy="82" rx="33" ry="31" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2.2" />
            <!-- Forehead Horn & 3rd Red Rinne-Sharingan Eye! -->
            <path d="M68 62 Q100 44 132 62" fill="none" stroke="#e2e8f0" stroke-width="6" stroke-linecap="round" />
            <ellipse cx="100" cy="60" rx="8" ry="5.5" fill="#ef4444" stroke="#09090b" stroke-width="1.6" />
            <circle cx="100" cy="60" r="2.2" fill="#09090b" />
            <!-- Purple Rinnegan Eyes -->
            <circle cx="84" cy="84" r="6" fill="#c084fc" stroke="#09090b" stroke-width="1.6" />
            <circle cx="84" cy="84" r="2" fill="#09090b" />
            <circle cx="116" cy="84" r="6" fill="#c084fc" stroke="#09090b" stroke-width="1.6" />
            <circle cx="116" cy="84" r="2" fill="#09090b" />
            <path d="M90 100 Q100 104 110 98" fill="none" stroke="#475569" stroke-width="2.2" stroke-linecap="round" />
            ${renderAccessorySvg(accId, -12)}
          </g>
        </svg>
      `;
    }

    // STAGE 2: PERFECT SUSANOO MADARA (Giant Neon-Blue Armored Tengu Spirit + Energy Wings + Twin Chakra Katanas!)
    if (s === 2) {
      return `
        <svg class="pet-live-svg evo-form-4" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <!-- Giant Glowing Blue Susanoo Energy Wings -->
          <g class="pet-mega-wings">
            <path d="M66 116 L4 44 L18 118 L48 134 Z" fill="#0284c7" stroke="#7dd3fc" stroke-width="2.6" opacity="0.92" />
            <path d="M134 116 L196 44 L182 118 L152 134 Z" fill="#0284c7" stroke="#7dd3fc" stroke-width="2.6" opacity="0.92" />
          </g>
          <!-- Twin Blue Chakra Katanas -->
          <line x1="22" y1="168" x2="54" y2="96" stroke="#38bdf8" stroke-width="5.5" stroke-linecap="round" />
          <line x1="178" y1="168" x2="146" y2="96" stroke="#38bdf8" stroke-width="5.5" stroke-linecap="round" />
          <!-- Giant Armored Susanoo Torso -->
          <path d="M54 106 L100 94 L146 106 L138 172 L62 172 Z" fill="#0369a1" stroke="#38bdf8" stroke-width="3" />
          <path d="M72 116 L128 116 M76 134 L124 134 M80 152 L120 152" stroke="#7dd3fc" stroke-width="2.6" />
          <g class="pet-part-head">
            <!-- Iconic Tengu Samurai Helmet + Long Nose Mask + Glowing Yellow Eyes -->
            <path d="M62 82 L50 38 L84 54 L100 24 L116 54 L150 38 L138 82 Z" fill="#0284c7" stroke="#bae6fd" stroke-width="2.6" />
            <ellipse cx="100" cy="80" rx="34" ry="28" fill="#0ea5e9" stroke="#e0f2fe" stroke-width="2.6" />
            <!-- Glowing Tengu Eyes -->
            <path d="M74 74 L94 80 L76 84 Z" fill="#fde047" />
            <path d="M126 74 L106 80 L124 84 Z" fill="#fde047" />
            <!-- Tengu Forehead Crystal (Where Madara stands inside!) -->
            <polygon points="100,48 106,60 100,68 94,60" fill="#f43f5e" stroke="#fde047" stroke-width="1.6" />
            ${renderAccessorySvg(accId, -12)}
          </g>
        </svg>
      `;
    }

    // STAGE 1: WARRING STATES MADARA (Jet-Black Wild Hair + Crimson Armor + Gunbai War Fan + Red Sharingan!)
    return `
      <svg class="pet-live-svg evo-form-1" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <!-- Iconic Gunbai War Fan behind back -->
        <g transform="translate(132,74) rotate(14)">
          <ellipse cx="22" cy="30" rx="22" ry="30" fill="#fef3c7" stroke="#991b1b" stroke-width="3" />
          <circle cx="14" cy="24" r="4" fill="#dc2626" /><circle cx="30" cy="24" r="4" fill="#dc2626" />
          <rect x="19" y="58" width="6" height="28" rx="3" fill="#78350f" />
        </g>
        <!-- Wild Spiky Uchiha Black Hair -->
        <path d="M40 124 L26 84 L50 56 L78 32 L100 44 L122 32 L150 56 L174 84 L160 124 Z" fill="#09090b" />
        <g class="pet-paw-left"><ellipse cx="80" cy="170" rx="13" ry="9" fill="#18181b" /></g>
        <g class="pet-paw-right"><ellipse cx="120" cy="170" rx="13" ry="9" fill="#18181b" /></g>
        <!-- Crimson Uchiha Samurai Plate Armor -->
        <path d="M62 114 Q100 106 138 114 L142 164 Q100 172 58 164 Z" fill="#b91c1c" stroke="#18181b" stroke-width="2.8" />
        <line x1="64" y1="130" x2="136" y2="130" stroke="#18181b" stroke-width="2.4" />
        <line x1="62" y1="146" x2="138" y2="146" stroke="#18181b" stroke-width="2.4" />
        <g class="pet-part-head">
          <ellipse cx="100" cy="82" rx="33" ry="31" fill="#fde6d2" stroke="#18181b" stroke-width="2.4" />
          <path d="M68 72 L86 58 L98 76 L112 58 L132 72 L124 50 L76 50 Z" fill="#09090b" />
          <!-- Eternal Mangekyo Sharingan -->
          <circle cx="84" cy="84" r="6.5" fill="#ef4444" stroke="#09090b" stroke-width="1.8" />
          <circle cx="84" cy="84" r="2.2" fill="#09090b" />
          <circle cx="116" cy="84" r="6.5" fill="#ef4444" stroke="#09090b" stroke-width="1.8" />
          <circle cx="116" cy="84" r="2.2" fill="#09090b" />
          <path d="M90 100 Q100 104 110 98" fill="none" stroke="#18181b" stroke-width="2.4" stroke-linecap="round" />
          ${renderAccessorySvg(accId, -10)}
        </g>
      </svg>
    `;
  }

  /* ==================== TRANSCENDENT BANNER: GOD EMPEROR DOOM (2 ULTRA-EPIC FORMS!) ==================== */
  function renderGodEmperorDoom(accId, evoStage = 1) {
    const isGod = evoStage >= 2;

    // STAGE 2: GOD EMPEROR DOOM (White & Gold Imperial Robes + Seraphic Light Wings + Multiverse Shards + Platinum Mask!)
    if (isGod) {
      return `
        <svg class="pet-live-svg evo-form-5" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <defs>
            <radialGradient id="gedAura"><stop offset="0%" stop-color="#fef08a"/><stop offset="50%" stop-color="#34d399"/><stop offset="100%" stop-color="transparent"/></radialGradient>
            <linearGradient id="gedGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fef08a"/><stop offset="50%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#b45309"/></linearGradient>
          </defs>
          <!-- Blazing Transcendent God Aura -->
          <circle cx="100" cy="100" r="94" fill="url(#gedAura)" opacity="0.32" />
          <circle class="pet-mega-aura-ring" cx="100" cy="100" r="90" fill="none" stroke="url(#gedGold)" stroke-width="4.2" stroke-dasharray="22 6" opacity="0.96" />
          <circle cx="100" cy="100" r="78" fill="none" stroke="#34d399" stroke-width="2.4" stroke-dasharray="10 6" opacity="0.85" />
          <!-- Giant Seraphic Golden-White Wings -->
          <g class="pet-mega-wings">
            <path d="M62 114 L4 34 L18 110 L46 134 Z" fill="#fef9c3" stroke="#f59e0b" stroke-width="2.6" opacity="0.95" />
            <path d="M138 114 L196 34 L182 110 L154 134 Z" fill="#fef9c3" stroke="#f59e0b" stroke-width="2.6" opacity="0.95" />
          </g>
          <!-- 6 Orbiting Multiverse Reality Prisms -->
          <g class="pet-orbit-stars">
            <polygon points="24,68 30,58 36,68 30,78" fill="#34d399" stroke="#fff" stroke-width="1.4" />
            <polygon points="164,68 170,58 176,68 170,78" fill="#38bdf8" stroke="#fff" stroke-width="1.4" />
            <polygon points="20,126 26,116 32,126 26,136" fill="#f472b6" stroke="#fff" stroke-width="1.4" />
            <polygon points="168,126 174,116 180,126 174,136" fill="#fde047" stroke="#fff" stroke-width="1.4" />
          </g>
          <!-- Pure White & Gold Imperial God-Emperor Cloak -->
          <path d="M50 108 Q100 96 150 108 L160 178 Q100 188 40 178 Z" fill="#f8fafc" stroke="url(#gedGold)" stroke-width="3.2" />
          <path d="M74 110 L126 110 L118 176 L82 176 Z" fill="#e2e8f0" stroke="#cbd5e1" stroke-width="1.8" />
          <!-- Golden Cloak Clasps & Chain -->
          <circle cx="76" cy="116" r="6" fill="url(#gedGold)" stroke="#78350f" stroke-width="1.6" />
          <circle cx="124" cy="116" r="6" fill="url(#gedGold)" stroke="#78350f" stroke-width="1.6" />
          <path d="M82 116 Q100 128 118 116" fill="none" stroke="#f59e0b" stroke-width="3" />
          <g class="pet-part-head">
            <!-- Imperial White Hood -->
            <path d="M56 100 C52 44, 148 44, 144 100 L132 108 L68 108 Z" fill="#ffffff" stroke="url(#gedGold)" stroke-width="3" />
            <!-- Platinum & Gold Chiseled God Mask -->
            <path d="M70 64 Q100 54 130 64 L126 102 Q100 112 74 102 Z" fill="#e2e8f0" stroke="#64748b" stroke-width="2.4" />
            <rect x="82" y="92" width="36" height="9" rx="3" fill="#475569" />
            <line x1="90" y1="92" x2="90" y2="101" stroke="#e2e8f0" stroke-width="1.6" />
            <line x1="100" y1="92" x2="100" y2="101" stroke="#e2e8f0" stroke-width="1.6" />
            <line x1="110" y1="92" x2="110" y2="101" stroke="#e2e8f0" stroke-width="1.6" />
            <!-- Blazing Cosmic Emerald-Gold Eyes -->
            <path d="M77 77 L95 82 L80 86 Z" fill="#34d399" />
            <path d="M123 77 L105 82 L120 86 Z" fill="#34d399" />
            <!-- Floating God-Emperor Crown -->
            <path d="M74 44 L82 22 L94 34 L100 14 L106 34 L118 22 L126 44 Z" fill="url(#gedGold)" stroke="#78350f" stroke-width="2" />
            ${renderAccessorySvg(accId, -14)}
          </g>
        </svg>
      `;
    }

    // STAGE 1: SORCERER SUPREME DOOM (Emerald Velvet Hood + Twin Glowing Arcane Mandalas + Iron Mask!)
    return `
      <svg class="pet-live-svg evo-form-4" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <circle class="pet-mega-aura-ring" cx="100" cy="100" r="86" fill="none" stroke="#22c55e" stroke-width="3.6" stroke-dasharray="16 6" opacity="0.9" />
        <!-- Twin Floating Green Eldritch Arcane Mandalas -->
        <g stroke="#4ade80" fill="none" stroke-width="2.2" opacity="0.92">
          <circle cx="32" cy="126" r="18" /><polygon points="32,110 46,134 18,134" />
          <circle cx="168" cy="126" r="18" /><polygon points="168,110 182,134 154,134" />
        </g>
        <!-- Emerald Velvet Cloak & Steel Armor -->
        <path d="M52 110 Q100 100 148 110 L156 176 Q100 184 44 176 Z" fill="#15803d" stroke="#052e16" stroke-width="3" />
        <path d="M74 112 L126 112 L118 172 L82 172 Z" fill="#475569" stroke="#1e293b" stroke-width="2" />
        <circle cx="76" cy="116" r="6" fill="#facc15" stroke="#854d0e" stroke-width="1.6" />
        <circle cx="124" cy="116" r="6" fill="#facc15" stroke="#854d0e" stroke-width="1.6" />
        <g class="pet-part-head">
          <path d="M56 100 C52 44, 148 44, 144 100 L132 108 L68 108 Z" fill="#16a34a" stroke="#052e16" stroke-width="3" />
          <path d="M70 64 Q100 54 130 64 L126 102 Q100 112 74 102 Z" fill="#94a3b8" stroke="#334155" stroke-width="2.4" />
          <rect x="82" y="92" width="36" height="9" rx="3" fill="#1e293b" />
          <path d="M77 77 L95 82 L80 86 Z" fill="#4ade80" />
          <path d="M123 77 L105 82 L120 86 Z" fill="#4ade80" />
          ${renderAccessorySvg(accId, -12)}
        </g>
      </svg>
    `;
  }

  /* ==================== TRANSCENDENT BANNER 2: COSMIC SPIDER-MAN (2 ULTRA-EPIC FORMS!) ==================== */
  function renderCosmicSpiderMan(accId, evoStage = 1) {
    const isCosmic = evoStage >= 2;

    // STAGE 2: COSMIC CAPTAIN UNIVERSE SPIDER-MAN (Starfield Galaxy Suit + White Cosmic Torso + Enigma Force Halo & Wings!)
    if (isCosmic) {
      return `
        <svg class="pet-live-svg evo-form-5" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <defs>
            <radialGradient id="cspAura"><stop offset="0%" stop-color="#e0f2fe"/><stop offset="50%" stop-color="#38bdf8"/><stop offset="100%" stop-color="transparent"/></radialGradient>
            <linearGradient id="cspGalaxy" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#020617"/><stop offset="55%" stop-color="#1e1b4b"/><stop offset="100%" stop-color="#0284c7"/></linearGradient>
          </defs>
          <circle cx="100" cy="100" r="94" fill="url(#cspAura)" opacity="0.34" />
          <circle class="pet-mega-aura-ring" cx="100" cy="100" r="90" fill="none" stroke="#38bdf8" stroke-width="4.2" stroke-dasharray="20 6" opacity="0.96" />
          <circle cx="100" cy="100" r="76" fill="none" stroke="#fde047" stroke-width="2.4" stroke-dasharray="10 6" opacity="0.88" />
          <!-- Blazing Cosmic Enigma Force Energy Wings -->
          <g class="pet-mega-wings">
            <path d="M62 114 L4 34 L22 110 L48 134 Z" fill="#e0f2fe" stroke="#38bdf8" stroke-width="2.6" opacity="0.94" />
            <path d="M138 114 L196 34 L178 110 L152 134 Z" fill="#e0f2fe" stroke="#38bdf8" stroke-width="2.6" opacity="0.94" />
          </g>
          <!-- Orbiting Cosmic Web Orbs -->
          <g class="pet-orbit-stars">
            <circle cx="24" cy="68" r="6.5" fill="#38bdf8" stroke="#fff" stroke-width="1.6" />
            <circle cx="176" cy="68" r="6.5" fill="#fde047" stroke="#fff" stroke-width="1.6" />
            <circle cx="22" cy="128" r="5.5" fill="#e0f2fe" stroke="#38bdf8" stroke-width="1.4" />
            <circle cx="178" cy="128" r="5.5" fill="#e0f2fe" stroke="#38bdf8" stroke-width="1.4" />
          </g>
          <!-- Galaxy Starfield & Pure White Cosmic Suit -->
          <path d="M62 112 Q100 104 138 112 L142 170 Q100 178 58 170 Z" fill="url(#cspGalaxy)" stroke="#38bdf8" stroke-width="2.8" />
          <path d="M74 114 L126 114 L118 156 L82 156 Z" fill="#f8fafc" stroke="#38bdf8" stroke-width="1.8" />
          <circle cx="70" cy="134" r="2" fill="#fff" /><circle cx="130" cy="142" r="2.2" fill="#fde047" /><circle cx="80" cy="164" r="1.8" fill="#fff" />
          <text x="92" y="140" font-size="16">🕷️</text>
          <g class="pet-part-head">
            <ellipse cx="100" cy="80" rx="36" ry="34" fill="url(#cspGalaxy)" stroke="#7dd3fc" stroke-width="2.8" />
            <!-- White Cosmic Lower Mask Band + Star Dots -->
            <path d="M66 88 Q100 102 134 88 L128 104 Q100 116 72 104 Z" fill="#f8fafc" />
            <circle cx="88" cy="58" r="1.8" fill="#fff" /><circle cx="114" cy="62" r="2" fill="#fde047" /><circle cx="100" cy="52" r="1.6" fill="#fff" />
            <!-- Blazing White-Cyan Cosmic Spider Lenses -->
            <path d="M70 72 Q84 62 95 82 Q80 92 70 72 Z" fill="#ffffff" stroke="#38bdf8" stroke-width="2.8" />
            <path d="M130 72 Q116 62 105 82 Q120 92 130 72 Z" fill="#ffffff" stroke="#38bdf8" stroke-width="2.8" />
            <!-- Enigma Force Cosmic Crown -->
            <path d="M76 44 L86 24 L100 34 L114 24 L124 44 Z" fill="#38bdf8" stroke="#fef08a" stroke-width="2" />
            ${renderAccessorySvg(accId, -14)}
          </g>
        </svg>
      `;
    }

    // STAGE 1: IRON SPIDER AWAKENED (Crimson & Gold Nano-Armor + 4 Articulated Golden Spider Legs!)
    return `
      <svg class="pet-live-svg evo-form-4" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <circle class="pet-mega-aura-ring" cx="100" cy="100" r="86" fill="none" stroke="#f59e0b" stroke-width="3.2" stroke-dasharray="14 6" opacity="0.88" />
        <!-- 4 Iconic Golden Iron Spider Mechanical Legs -->
        <g stroke="#facc15" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round" fill="none">
          <path d="M66 116 L24 72 L10 108" />
          <path d="M66 128 L18 118 L8 156" />
          <path d="M134 116 L176 72 L190 108" />
          <path d="M134 128 L182 118 L192 156" />
        </g>
        <path d="M64 112 Q100 106 136 112 L140 168 Q100 176 60 168 Z" fill="#1e3a8a" stroke="#facc15" stroke-width="2.6" />
        <path d="M74 112 L126 112 L120 150 L80 150 Z" fill="#dc2626" stroke="#facc15" stroke-width="2.2" />
        <text x="92" y="138" font-size="16">🕷️</text>
        <g class="pet-part-head">
          <ellipse cx="100" cy="82" rx="36" ry="34" fill="#dc2626" stroke="#facc15" stroke-width="2.8" />
          <path d="M100 48 L100 116 M64 82 L136 82" stroke="rgba(250,204,21,0.45)" stroke-width="1.6" />
          <path d="M72 74 Q84 66 94 84 Q80 94 72 74 Z" fill="#38bdf8" stroke="#0f172a" stroke-width="2.8" />
          <path d="M128 74 Q116 66 106 84 Q120 94 128 74 Z" fill="#38bdf8" stroke="#0f172a" stroke-width="2.8" />
          ${renderAccessorySvg(accId, -12)}
        </g>
      </svg>
    `;
  }

  /* ==================== APEX TRINITY 1: WORTHY CAPTAIN AMERICA (HIGH-DETAIL) ==================== */
  function renderApexCap(accId, evoStage = 1) {
    const isWorthy = evoStage >= 2;
    return `
      <svg class="pet-live-svg evo-form-${isWorthy ? 5 : 4}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id="capSuit" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1d4ed8"/><stop offset="100%" stop-color="#0f172a"/></linearGradient>
          <radialGradient id="capShield"><stop offset="0%" stop-color="#3b82f6"/><stop offset="45%" stop-color="#1d4ed8"/><stop offset="62%" stop-color="#f8fafc"/><stop offset="78%" stop-color="#dc2626"/><stop offset="100%" stop-color="#7f1d1d"/></radialGradient>
        </defs>
        ${isWorthy ? `<circle class="pet-mega-aura-ring" cx="100" cy="100" r="90" fill="none" stroke="#38bdf8" stroke-width="3.6" stroke-dasharray="16 6" opacity="0.92" />
          <path d="M22 68 L48 84 L32 98 L56 114" fill="none" stroke="#7dd3fc" stroke-width="3" stroke-linecap="round" />
          <path d="M178 68 L152 84 L168 98 L144 114" fill="none" stroke="#7dd3fc" stroke-width="3" stroke-linecap="round" />` : ""}
        <!-- Sculpted Tactical Navy-Scale Armor + Leather Harness -->
        <path d="M58 112 Q100 102 142 112 L146 172 Q100 180 54 172 Z" fill="url(#capSuit)" stroke="#60a5fa" stroke-width="2.2" />
        <path d="M72 148 L128 148 L126 168 L74 168 Z" fill="#dc2626" />
        <rect x="82" y="148" width="10" height="20" fill="#f8fafc" /><rect x="108" y="148" width="10" height="20" fill="#f8fafc" />
        <!-- Brown Tactical Straps & Belt -->
        <path d="M74 110 L82 148 M126 110 L118 148" stroke="#78350f" stroke-width="4.5" stroke-linecap="round" />
        <rect x="64" y="146" width="72" height="7" rx="3" fill="#78350f" stroke="#451a03" stroke-width="1.4" />
        <!-- Metallic Silver Chest Star -->
        <polygon points="100,115 103.5,124 113,124 105.5,129.5 108,139 100,133.5 92,139 94.5,129.5 87,124 96.5,124" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.2" />
        <!-- High-Detail 3D Vibranium Shield -->
        <g transform="translate(38,136)">
          <circle cx="0" cy="0" r="27" fill="url(#capShield)" stroke="#450a0a" stroke-width="2" />
          <polygon points="0,-9 2.5,-2.5 9,-2.5 3.8,1.5 5.8,8 0,4 -5.8,8 -3.8,1.5 -9,-2.5 -2.5,-2.5" fill="#ffffff" />
          <path d="M-18,-14 Q0,-24 18,-14" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="2.4" stroke-linecap="round" />
        </g>
        <!-- Worthy Mjolnir with Crackling Lightning (Stage 2) -->
        ${isWorthy ? `<g transform="translate(158,116) rotate(16)">
          <rect x="-17" y="-14" width="34" height="22" rx="4" fill="#cbd5e1" stroke="#38bdf8" stroke-width="2.6" />
          <line x1="-10" y1="-14" x2="-10" y2="8" stroke="#64748b" stroke-width="1.6" />
          <line x1="10" y1="-14" x2="10" y2="8" stroke="#64748b" stroke-width="1.6" />
          <rect x="-3.5" y="8" width="7" height="26" rx="2.5" fill="#78350f" stroke="#451a03" stroke-width="1.4" />
        </g>` : ""}
        <g class="pet-part-head">
          <ellipse cx="100" cy="82" rx="34" ry="33" fill="#fde6d2" stroke="#92400e" stroke-width="2" />
          <!-- Winged Tactical Helmet + Chinstrap -->
          <path d="M64 86 C62 42, 138 42, 136 86 L126 74 L112 78 L100 72 L88 78 L74 74 Z" fill="url(#capSuit)" stroke="#0f172a" stroke-width="2.4" />
          <path d="M68 86 L74 106 M132 86 L126 106" stroke="#1e3a8a" stroke-width="4" stroke-linecap="round" />
          <path d="M63 66 L48 56 L66 74 Z M137 66 L152 56 L134 74 Z" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.4" />
          <text x="93" y="67" font-size="14" font-weight="900" fill="#ffffff">A</text>
          <!-- Fierce Eyes -->
          <path d="M77 84 L93 87 L80 91 Z" fill="${isWorthy ? "#38bdf8" : "#1e293b"}" />
          <path d="M123 84 L107 87 L120 91 Z" fill="${isWorthy ? "#38bdf8" : "#1e293b"}" />
          <path d="M89 102 Q100 105 111 102" fill="none" stroke="#92400e" stroke-width="2.4" stroke-linecap="round" />
          ${renderAccessorySvg(accId, -12)}
        </g>
      </svg>
    `;
  }

  /* ==================== APEX TRINITY 2: RUNE KING THOR (HIGH-DETAIL) ==================== */
  function renderApexThor(accId, evoStage = 1) {
    const isRune = evoStage >= 2;
    return `
      <svg class="pet-live-svg evo-form-${isRune ? 5 : 4}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id="thorCape" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${isRune ? "#f59e0b" : "#dc2626"}"/><stop offset="100%" stop-color="${isRune ? "#78350f" : "#450a0a"}"/></linearGradient>
          <linearGradient id="thorArmor" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${isRune ? "#f8fafc" : "#334155"}"/><stop offset="100%" stop-color="${isRune ? "#cbd5e1" : "#0f172a"}"/></linearGradient>
        </defs>
        ${isRune ? `<circle class="pet-mega-aura-ring" cx="100" cy="100" r="90" fill="none" stroke="#fde047" stroke-width="4" stroke-dasharray="18 6" opacity="0.94" />` : ""}
        <!-- Flowing Royal Cape -->
        <path d="M46 110 Q100 96 154 110 L170 182 Q100 190 30 182 Z" fill="url(#thorCape)" stroke="${isRune ? "#fef08a" : "#7f1d1d"}" stroke-width="2.4" />
        <!-- Sculpted Asgardian Armor + 6 Glowing Chest Discs -->
        <path d="M64 112 Q100 104 136 112 L132 170 Q100 176 68 170 Z" fill="url(#thorArmor)" stroke="#facc15" stroke-width="2.2" />
        <g fill="${isRune ? "#fde047" : "#38bdf8"}" stroke="#0f172a" stroke-width="1.4">
          <circle cx="80" cy="124" r="5.5" /><circle cx="120" cy="124" r="5.5" />
          <circle cx="82" cy="142" r="5" /><circle cx="118" cy="142" r="5" />
          <circle cx="86" cy="158" r="4.5" /><circle cx="114" cy="158" r="4.5" />
        </g>
        <!-- Detailed Stormbreaker Axe with Glowing Uru Runes -->
        <g transform="translate(158,108) rotate(14)">
          <rect x="-3.5" y="-30" width="7" height="78" rx="3" fill="#78350f" stroke="#451a03" stroke-width="1.4" />
          <path d="M-20,-26 L22,-32 L18,-4 L-14,-10 Z" fill="#e2e8f0" stroke="#38bdf8" stroke-width="2.6" />
          <path d="M-8,-18 L10,-20 M-4,-12 L8,-14" stroke="#38bdf8" stroke-width="2" stroke-linecap="round" />
        </g>
        <g class="pet-part-head">
          <!-- Flowing Golden Asgardian Hair -->
          <path d="M58 118 L52 62 C62 36, 138 36, 148 62 L142 118 Z" fill="#eab308" stroke="#a16207" stroke-width="2" />
          <ellipse cx="100" cy="82" rx="32" ry="31" fill="#fde6d2" stroke="#92400e" stroke-width="2" />
          <!-- Royal Beard -->
          <path d="M74 96 Q100 120 126 96 L118 110 Q100 118 82 110 Z" fill="#ca8a04" />
          <!-- Ornate Winged Helmet -->
          <path d="M66 74 C66 42, 134 42, 134 74 L120 66 L100 72 L80 66 Z" fill="${isRune ? "#facc15" : "#cbd5e1"}" stroke="#854d0e" stroke-width="2.2" />
          <path d="M64 66 L36 34 L72 56 Z M136 66 L164 34 L128 56 Z" fill="#ffffff" stroke="#94a3b8" stroke-width="1.8" />
          <!-- Blazing Lightning Eyes -->
          <path d="M78 82 L94 85 L80 89 Z" fill="#38bdf8" />
          <path d="M122 82 L106 85 L120 89 Z" fill="#38bdf8" />
          ${renderAccessorySvg(accId, -12)}
        </g>
      </svg>
    `;
  }

  /* ==================== APEX TRINITY 3: SCARLET WITCH (HIGH-DETAIL) ==================== */
  function renderApexWanda(accId, evoStage = 1) {
    const isNexus = evoStage >= 2;
    return `
      <svg class="pet-live-svg evo-form-${isNexus ? 5 : 4}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id="wandaCloak" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#991b1b"/><stop offset="100%" stop-color="#2a0606"/></linearGradient>
          <radialGradient id="chaosOrb"><stop offset="0%" stop-color="#fef08a"/><stop offset="45%" stop-color="#ef4444"/><stop offset="100%" stop-color="transparent"/></radialGradient>
        </defs>
        ${isNexus ? `<circle class="pet-mega-aura-ring" cx="100" cy="100" r="90" fill="none" stroke="#ef4444" stroke-width="4" stroke-dasharray="16 6" opacity="0.94" />` : ""}
        <!-- Swirling Chaos Magic Wings (Stage 2) -->
        ${isNexus ? `<g class="pet-mega-wings"><path d="M60 112 L6 32 L26 116 Z" fill="rgba(239,68,68,0.65)" stroke="#fde047" stroke-width="2" /><path d="M140 112 L194 32 L174 116 Z" fill="rgba(239,68,68,0.65)" stroke="#fde047" stroke-width="2" /></g>` : ""}
        <!-- Layered Flowing Auburn Hair Back -->
        <path d="M44 136 C38 82, 52 38, 100 36 C148 38, 162 82, 156 136 Z" fill="#7c2d12" stroke="#431407" stroke-width="2" />
        <!-- Ornate Burgundy Chaos Cloak & Gold-Trimmed Corset -->
        <path d="M52 112 Q100 100 148 112 L160 180 Q100 188 40 180 Z" fill="url(#wandaCloak)" stroke="#ef4444" stroke-width="2.4" />
        <path d="M74 114 L126 114 L118 168 L82 168 Z" fill="#dc2626" stroke="#fde047" stroke-width="1.8" />
        <path d="M84 124 L116 124 M86 138 L114 138 M88 152 L112 152" stroke="#450a0a" stroke-width="2" />
        <!-- Twin Spinning Red Chaos Hex Mandalas -->
        <g transform="translate(28,128)">
          <circle cx="0" cy="0" r="22" fill="url(#chaosOrb)" />
          <circle cx="0" cy="0" r="16" fill="none" stroke="#fca5a5" stroke-width="2" stroke-dasharray="5 3" />
          <polygon points="0,-13 11,7 -11,7" fill="none" stroke="#fde047" stroke-width="1.6" />
        </g>
        <g transform="translate(172,128)">
          <circle cx="0" cy="0" r="22" fill="url(#chaosOrb)" />
          <circle cx="0" cy="0" r="16" fill="none" stroke="#fca5a5" stroke-width="2" stroke-dasharray="5 3" />
          <polygon points="0,-13 11,7 -11,7" fill="none" stroke="#fde047" stroke-width="1.6" />
        </g>
        <g class="pet-part-head">
          <ellipse cx="100" cy="82" rx="31" ry="30" fill="#fde6d2" stroke="#9a3412" stroke-width="1.8" />
          <!-- Hair Bangs Framing Face -->
          <path d="M68 74 Q82 54 100 60 Q118 54 132 74 L126 52 L74 52 Z" fill="#9a3412" />
          <!-- Sculpted Scarlet Witch M-Crown Tiara + Forehead Gem -->
          <path d="M66 72 L76 34 L94 60 L100 42 L106 60 L124 34 L134 72 L116 64 L100 70 L84 64 Z" fill="${isNexus ? "#facc15" : "#dc2626"}" stroke="#7f1d1d" stroke-width="2.2" />
          <polygon points="100,52 104,60 100,66 96,60" fill="#ef4444" stroke="#fef08a" stroke-width="1.2" />
          <!-- Glowing Scarlet Chaos Eyes -->
          <path d="M78 82 Q85 78 92 84 Q85 88 78 82 Z" fill="#ef4444" stroke="#7f1d1d" stroke-width="1.2" />
          <path d="M122 82 Q115 78 108 84 Q115 88 122 82 Z" fill="#ef4444" stroke="#7f1d1d" stroke-width="1.2" />
          <path d="M92 99 Q100 104 108 99" fill="none" stroke="#b91c1c" stroke-width="2.2" stroke-linecap="round" />
          ${renderAccessorySvg(accId, -14)}
        </g>
      </svg>
    `;
  }

  /* ==================== ADMIN-ONLY SUPREME: IRON MAN MARK LXXXV INFINITY (ULTRA-DETAIL) ==================== */
  function renderIronManInfinity(accId) {
    return `
      <svg class="pet-live-svg evo-form-5 is-im85-supreme" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <radialGradient id="im85Glow"><stop offset="0%" stop-color="#38bdf8"/><stop offset="45%" stop-color="#f59e0b"/><stop offset="100%" stop-color="transparent"/></radialGradient>
          <linearGradient id="im85Red" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ef4444"/><stop offset="50%" stop-color="#b91c1c"/><stop offset="100%" stop-color="#450a0a"/></linearGradient>
          <linearGradient id="im85Gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fef08a"/><stop offset="50%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#92400e"/></linearGradient>
        </defs>
        <!-- Stark Hologram JARVIS HUD Rings -->
        <circle cx="100" cy="100" r="94" fill="url(#im85Glow)" opacity="0.26" />
        <circle class="pet-mega-aura-ring" cx="100" cy="100" r="91" fill="none" stroke="#38bdf8" stroke-width="2.6" stroke-dasharray="20 8 6 8" opacity="0.92" />
        <circle cx="100" cy="100" r="80" fill="none" stroke="#facc15" stroke-width="1.8" stroke-dasharray="10 10" opacity="0.78" />
        <!-- Articulated Nanotech Wing Thrusters & Plasma Jets -->
        <g class="pet-mega-wings">
          <path d="M62 114 L6 38 L22 76 L8 96 L48 128 Z" fill="url(#im85Red)" stroke="url(#im85Gold)" stroke-width="2.4" />
          <path d="M138 114 L194 38 L178 76 L192 96 L152 128 Z" fill="url(#im85Red)" stroke="url(#im85Gold)" stroke-width="2.4" />
          <path d="M18 62 L54 106 M182 62 L146 106" stroke="#38bdf8" stroke-width="3" stroke-linecap="round" />
        </g>
        <!-- 6 Orbiting Infinity Stones Halo -->
        <g class="pet-orbit-stars">
          <circle cx="24" cy="64" r="5" fill="#a855f7" stroke="#fff" stroke-width="1.2" />
          <circle cx="176" cy="64" r="5" fill="#3b82f6" stroke="#fff" stroke-width="1.2" />
          <circle cx="18" cy="112" r="5" fill="#ef4444" stroke="#fff" stroke-width="1.2" />
          <circle cx="182" cy="112" r="5" fill="#f97316" stroke="#fff" stroke-width="1.2" />
          <circle cx="34" cy="154" r="5" fill="#22c55e" stroke="#fff" stroke-width="1.2" />
          <circle cx="166" cy="154" r="5" fill="#fde047" stroke="#fff" stroke-width="1.2" />
        </g>
        <!-- Boot Thruster Flames -->
        <polygon points="78,172 86,194 94,172" fill="#38bdf8" opacity="0.9" />
        <polygon points="106,172 114,194 122,172" fill="#38bdf8" opacity="0.9" />
        <!-- Sculpted Mark 85 Crimson & Gold Armor Torso -->
        <path d="M60 112 Q100 102 140 112 L144 170 Q100 178 56 170 Z" fill="url(#im85Red)" stroke="#450a0a" stroke-width="2.4" />
        <path d="M74 114 L126 114 L118 164 L82 164 Z" fill="url(#im85Gold)" stroke="#78350f" stroke-width="1.6" />
        <path d="M80 118 L120 118 L114 146 L86 146 Z" fill="url(#im85Red)" />
        <!-- Glowing Triangular Nano Arc Reactor -->
        <polygon points="100,141 88,123 112,123" fill="#e0f2fe" stroke="#38bdf8" stroke-width="2.6" />
        <polygon points="100,136 93,126 107,126" fill="#ffffff" />
        <!-- Twin Palm Repulsor Glows -->
        <circle cx="48" cy="146" r="10" fill="#38bdf8" opacity="0.85" /><circle cx="48" cy="146" r="5" fill="#ffffff" />
        <circle cx="152" cy="146" r="10" fill="#38bdf8" opacity="0.85" /><circle cx="152" cy="146" r="5" fill="#ffffff" />
        <!-- Sculpted Mark 85 Helmet & Gold Faceplate -->
        <g class="pet-part-head">
          <ellipse cx="100" cy="80" rx="36" ry="34" fill="url(#im85Red)" stroke="#450a0a" stroke-width="2.6" />
          <path d="M74 62 L100 54 L126 62 L122 102 Q100 112 78 102 Z" fill="url(#im85Gold)" stroke="#78350f" stroke-width="1.8" />
          <path d="M88 56 L100 66 L112 56" fill="url(#im85Red)" />
          <!-- Blazing Cyan-White Slit Eyes -->
          <path d="M76 78 L95 82 L80 86 Z" fill="#e0f2fe" stroke="#38bdf8" stroke-width="1.4" />
          <path d="M124 78 L105 82 L120 86 Z" fill="#e0f2fe" stroke="#38bdf8" stroke-width="1.4" />
          <path d="M86 98 L114 98" stroke="#78350f" stroke-width="2.4" stroke-linecap="round" />
          ${renderAccessorySvg(accId, -14)}
        </g>
      </svg>
    `;
  }

  function renderPetSvg(petId, accId = "none", evoStage = 1, isShiny = false) {
    const s = Math.max(1, Math.min(5, Number(evoStage) || 1));
    let svg = "";
    if (petId === "iron-man-infinity") svg = renderIronManInfinity(accId);
    else if (petId === "apex-cap") svg = renderApexCap(accId, s);
    else if (petId === "apex-thor") svg = renderApexThor(accId, s);
    else if (petId === "apex-wanda") svg = renderApexWanda(accId, s);
    else if (petId === "cosmic-spider-man") svg = renderCosmicSpiderMan(accId, s);
    else if (petId === "god-emperor-doom") svg = renderGodEmperorDoom(accId, s);
    else if (petId === "madara-uchiha") svg = renderMadaraSpecial(accId, s);
    else if (petId === "thanos") svg = renderThanos(accId, s);
    else if (petId === "frieza") svg = renderFrieza(accId, s);
    else if (petId === "kaido") svg = renderKaido(accId, s);
    else if (petId === "madara") svg = renderMadara(accId, s);
    else if (NEW_PET_THEMES[petId]) svg = renderNewCollectionPet(petId, accId, s);
    else if (petId === "boba-shiba") svg = renderBobaShiba(accId, s);
    else if (petId === "star-fox") svg = renderStarFox(accId, s);
    else if (petId === "cosmic-slime") svg = renderCosmicSlime(accId, s);
    else if (petId === "sky-dragon") svg = renderSkyDragon(accId, s);
    else if (petId === "frost-penguin") svg = renderFrostPenguin(accId, s);
    else if (petId === "moon-bunny") svg = renderMoonBunny(accId, s);
    else if (petId === "zen-panda") svg = renderZenPanda(accId, s);
    else if (petId === "arcane-owl") svg = renderArcaneOwl(accId, s);
    else if (petId === "star-unicorn") svg = renderStarUnicorn(accId, s);
    else if (petId === "coral-turtle") svg = renderCoralTurtle(accId, s);
    else if (petId === "sun-lion") svg = renderSunLion(accId, s);
    else if (petId === "solar-phoenix") svg = renderSolarPhoenix(accId, s);
    else if (petId === "celestial-qilin") svg = renderCelestialQilin(accId, s);
    else if (petId === "abyssal-fenrir") svg = renderAbyssalFenrir(accId, s);
    else if (petId === "astral-leviathan") svg = renderAstralLeviathan(accId, s);
    else if (petId === "pikachu") svg = renderPikachu(accId, s);
    else if (petId === "goku") svg = renderGoku(accId, s);
    else if (petId === "luffy") svg = renderLuffy(accId, s);
    else if (petId === "naruto") svg = renderNaruto(accId, s);
    else if (petId === "doctor-doom") svg = renderDoctorDoom(accId, s);
    else if (petId === "iron-man") svg = renderIronMan(accId, s);
    else if (petId === "thor") svg = renderThor(accId, s);
    else if (petId === "spider-man") svg = renderSpiderMan(accId, s);
    else if (petId === "charizard") svg = renderCharizard(accId, s);
    else if (petId === "gengar") svg = renderGengar(accId, s);
    else if (petId === "mewtwo") svg = renderMewtwo(accId, s);
    else if (petId === "rayquaza") svg = renderRayquaza(accId, s);
    else svg = renderMochiCat(accId, s);

    // Inject distinct 5-Stage Evolution visual transformation (scale + aura + crest + wings + crown-halo)
    const evoFx = buildEvoStageOverlay(s, petId);
    svg = svg.replace(/(<svg[^>]*>)/, `$1${evoFx.back}<g transform="${evoFx.scale}">`).replace(/<\/svg>/, `</g>${evoFx.front}</svg>`);

    if (isShiny && !["iron-man-infinity", "god-emperor-doom", "cosmic-spider-man", "apex-cap", "apex-thor", "apex-wanda"].includes(petId)) {
      svg = svg.replace('class="pet-live-svg ', 'class="pet-live-svg is-shiny-pet ');
    }
    return svg;
  }

  window.MyHavenPetSvg = {
    EVO_LINES,
    getEvoLine,
    renderPetSvg
  };
})();
