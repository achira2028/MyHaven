/**
 * MyHaven — Pet & Hero Buddy Room (v2: Live Roaming + Interactive Floor + Screen Companion)
 * Features:
 * - 4 kawaii Chibi Pets (Mochi Cat, Boba Shiba, Star Fox, Cosmic Slime) + Idol Card / Custom Photo Buddy
 * - Live State Machine: idle, walk (waddle + flip), jump/happy, eat (runs to dropped treat!), sleep (floating Zzz)
 * - Click/Tap anywhere on the room floor and your pet runs over to follow you!
 * - Optional Floating Screen Companion ("🐾 พาน้องเที่ยวทุกหน้า") that roams the bottom edge across all tabs!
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
        "ฝึกซ้อมอีกนิดสิ กำลังฟินเลย~ 💖",
        "พลังรบขนมโมจิแล้วน้า~ 🍡",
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
        "ชาร์จพลังเยอะๆ นะ อยากอัปเวลไวๆ! 🚀",
        "บลุ๊บๆ วันนี้สนุกจังเลย~ 💜"
      ]
    },
    {
      id: "sky-dragon",
      name: "Sky Dragon",
      icon: "🐉",
      image: "assets/pets/star-fox.jpg",
      unlockCost: 150,
      passive: "พลังโจมตี Hero Battle +12% & ขุดสมบัติแรง!",
      lines: [
        "ก๊าซ~ มังกรฟ้าพร้อมบินสู่ท้องฟ้าแล้ว! 🐉",
        "ปีกฉันเริ่มใหญ่ขึ้นแล้วนะ ลองพาไปสู้ดูสิ! 🔥",
        "ขออาหารอร่อยๆ หน่อย เดี๋ยวพ่นไฟโชว์! ✨",
        "ร่างเมก้าสุริยันต้องเท่สุดๆ แน่เลย!"
      ]
    },
    {
      id: "frost-penguin",
      name: "Frost Penguin",
      icon: "🐧",
      image: "assets/pets/mochi-cat.jpg",
      unlockCost: 130,
      passive: "เกราะป้องกัน Hero Battle +15% & แช่แข็งศัตรู!",
      lines: [
        "ปิ๊บๆ~ เพนกวินหิมะรายงานตัวครับ! 🐧❄️",
        "อากาศเย็นๆ แบบนี้สไลด์พุงสนุกมาก~ 🧊",
        "ถ้าใครมาแกล้ง เดี๋ยวแช่แข็งให้เลย!",
        "ขอกินปลากับซูชิหน่อยน้า~ 🍣"
      ]
    },
    {
      id: "moon-bunny",
      name: "Moon Bunny",
      icon: "🐰",
      image: "assets/pets/mochi-cat.jpg",
      unlockCost: 110,
      passive: "ฮีลแรงขึ้น + ฟื้นฟูไวใน Hero Battle!",
      lines: [
        "กระดึ๊บๆ~ กระต่ายแสงจันทร์มาแล้ว! 🐰🌙",
        "หูยาวๆ นุ่มมากเลยนะ ลูบได้~ 💖",
        "คืนนี้พระจันทร์สวยจัง ออกไปหาสมบัติกันเถอะ!"
      ]
    },
    {
      id: "zen-panda",
      name: "Zen Panda",
      icon: "🐼",
      image: "assets/pets/boba-shiba.jpg",
      unlockCost: 120,
      passive: "สายกังฟู ATK & HP สมดุลสุดแกร่ง!",
      lines: [
        "ฮึบ! แพนด้ากังฟูพร้อมฝึกวิชาแล้ว! 🐼🎋",
        "มีไผ่หรือขนมให้กินมั้ย~ 🍪",
        "ร่างเมก้าหยกแข็งแกร่งไร้เทียมทาน!"
      ]
    },
    {
      id: "arcane-owl",
      name: "Arcane Owl",
      icon: "🦉",
      image: "assets/pets/star-fox.jpg",
      unlockCost: 140,
      passive: "สะสมเกจ SP ไว + โอกาสช็อตศัตรู!",
      lines: [
        "ฮูก~ เวทมนตร์แห่งดวงดาวพร้อมร่ายแล้ว! 🦉✨",
        "ฉันมองเห็นอนาคตว่าคุณจะสุ่มได้ SSR นะ!",
        "หมวกพ่อมดใบนี้เท่ใช่ไหมล่ะ~ 🎩"
      ]
    },
    {
      id: "star-unicorn",
      name: "Star Unicorn",
      icon: "🦄",
      image: "assets/pets/star-fox.jpg",
      unlockCost: 160,
      passive: "โอกาส CRIT พุ่งสูง + ขุดสมบัติสายรุ้ง!",
      lines: [
        "วิบวับ~ ยูนิคอร์นเขาทองพร้อมโบยบิน! 🦄🌈",
        "เขาทองของฉันนำโชคมาให้ทุกวันเลย ✨",
        "อยากแปลงร่างเป็นเพกาซัสสายรุ้งแล้ว!"
      ]
    },
    {
      id: "coral-turtle",
      name: "Coral Turtle",
      icon: "🐢",
      image: "assets/pets/cosmic-slime.jpg",
      unlockCost: 125,
      passive: "สายแทงก์ถึกสุดๆ กระดองกันดาเมจ!",
      lines: [
        "ค่อยๆ เดินแต่มั่นคงนะ~ 🐢🌊",
        "กระดองปะการังแข็งแกร่งมาก ไม่มีใครเจาะเข้า!",
        "กลิ่นทะเลสดชื่นจังเลย~ 🏖️"
      ]
    },
    {
      id: "sun-lion",
      name: "Sun Lion",
      icon: "🦁",
      image: "assets/pets/boba-shiba.jpg",
      unlockCost: 170,
      passive: "ดาเมจไฟเผาแรงสุดในสนามประลอง!",
      lines: [
        "โฮก!! ราชสีห์สุริยะพร้อมคำรามแล้ว! 🦁🔥",
        "แผงคอเพลิงของฉันสว่างยิ่งกว่าดวงอาทิตย์!",
        "พาไปลุยยิมลีดเดอร์กันเถอะ เดี๋ยวจัดการเอง!"
      ]
    },
    {
      id: "solar-phoenix",
      name: "Solar Phoenix",
      icon: "🐦‍🔥",
      image: "assets/pets/star-fox.jpg",
      unlockCost: 0,
      gachaOnly: true,
      isDeity: true,
      passive: "👑 ฮีโร่เทพ: สเตตัส Hero Battle +15% & เปลวไฟอมตะ!",
      lines: [
        "🔥 วิหคสุริยันตื่นขึ้นแล้ว! เปลวเพลิงนี้จะปกป้องเจ้าเอง!",
        "ขนนกทองคำของข้านำความโชคดีมาสู่ตู้กาชา! ✨",
        "พาข้าลงสนามประลองสิ ไม่มีใครต้านเพลิงอมตะได้!"
      ]
    },
    {
      id: "celestial-qilin",
      name: "Celestial Qilin",
      icon: "🦌",
      image: "assets/pets/mochi-cat.jpg",
      unlockCost: 0,
      gachaOnly: true,
      isDeity: true,
      passive: "👑 ฮีโร่เทพ: สเตตัส Hero Battle +15% & พรสวรรค์ฮีลแรง!",
      lines: [
        "✨ กิเลนสวรรค์เหยียบเมฆาลงมาหาเจ้าแล้ว!",
        "พรแห่งหยกจะทำให้วันนี้มีแต่เรื่องดีๆ นะ 💚",
        "ข้าคือฮีโร่เทพแห่งโชคลาภ ฝึกซ้อมรับพรได้เลย~"
      ]
    },
    {
      id: "abyssal-fenrir",
      name: "Abyssal Fenrir",
      icon: "🐺",
      image: "assets/pets/cosmic-slime.jpg",
      unlockCost: 0,
      gachaOnly: true,
      isDeity: true,
      passive: "👑 ฮีโร่เทพ: สเตตัส Hero Battle +15% & เขี้ยวน้ำแข็งทมิฬ!",
      lines: [
        "🐺 โบร๋วว! หมาป่าเทพเฟนรีร์พร้อมฉีกกระชากศัตรูแล้ว!",
        "โซ่แห่งห้วงมิติไม่อาจกักขังพลังของข้าได้ ❄️",
        "ใครกล้าท้าประลอง พาข้าไปจัดการได้เลย!"
      ]
    },
    {
      id: "astral-leviathan",
      name: "Astral Leviathan",
      icon: "🐋",
      image: "assets/pets/cosmic-slime.jpg",
      unlockCost: 0,
      gachaOnly: true,
      isDeity: true,
      passive: "👑 ฮีโร่เทพ: สเตตัส Hero Battle +15% & คลื่นดาราจักรวาล!",
      lines: [
        "🐋 วาฬเทพเลเวียธานแหวกว่ายข้ามทะเลดาวมาหาเจ้าแล้ว~",
        "ฟังเสียงคลื่นแห่งจักรวาลสิ สงบและยิ่งใหญ่มาก ✨",
        "ส่งข้าไปหาสมบัติสิ เดี๋ยวพากลับมาเป็นกองภูเขา!"
      ]
    },
    {
      id: "pikachu",
      name: "Pikachu",
      icon: "⚡",
      image: "assets/pets/boba-shiba.jpg",
      unlockCost: 0,
      gachaOnly: true,
      animeBanner: "pokemon",
      isDeity: true,
      passive: "⚡ Pokémon Special: สเตตัส +25% & สายฟ้าสิบล้านโวลต์!",
      lines: [
        "ปิก้า~ ปิก้าจู!! ⚡💛",
        "ปิก้า ปิก้า! พร้อมปล่อยแสนโวลต์ใส่ศัตรูแล้ว! ⚡",
        "ปิก้า~ ลูบแก้มแดงๆ เบาๆ นะ เดี๋ยวไฟช็อต! ✨",
        "ปิก้าจู! ไปเป็นโปเกมอนมาสเตอร์ด้วยกันนะ!"
      ]
    },
    {
      id: "goku",
      name: "Goku",
      icon: "🥋",
      image: "assets/pets/boba-shiba.jpg",
      unlockCost: 0,
      gachaOnly: true,
      animeBanner: "dragonball",
      isDeity: true,
      passive: "🐉 Dragon Ball Special: สเตตัส +25% & พลังคลื่นเต่า + บอลเก็งกิ!",
      lines: [
        "หวัดดี! ฉันชื่อโกคู! มาฝึกวิชาด้วยกันเถอะ! 🥋🔥",
        "พลังคลื่นเต่าาาาา!! ฮ่าาาา!! ⚡",
        "พลังรบจังเลย มีข้าวหรือขนมให้กินมั้ย? 🍣",
        "เตรียมปลดปล่อยอัตนิยมสมบูรณ์แล้วนะ! 🤍"
      ]
    },
    {
      id: "luffy",
      name: "Luffy",
      icon: "👒",
      image: "assets/pets/boba-shiba.jpg",
      unlockCost: 0,
      gachaOnly: true,
      animeBanner: "onepiece",
      isDeity: true,
      passive: "👒 One Piece Special: สเตตัส +25% & หมัดยางยืดเกียร์ 5 นิกะ!",
      lines: [
        "ฉันจะเป็นราชาโจรสลัดให้ได้เลย!! 👒🏴‍☠️",
        "ชิชิชิ! เนื้ออยู่ไหนน้าาา~ 🍖",
        "เกียร์ 5!! ได้ยินเสียงกลองแห่งการปลดปล่อยมั้ย! ☀️",
        "ออกผจญภัยหาสมบัติกันเถอะพวกพ้อง! 🗺️"
      ]
    },
    {
      id: "naruto",
      name: "Naruto",
      icon: "🍥",
      image: "assets/pets/star-fox.jpg",
      unlockCost: 0,
      gachaOnly: true,
      animeBanner: "naruto",
      isDeity: true,
      passive: "🍥 Naruto Special: สเตตัส +25% & กระสุนวงจักร + โหมดแบริออน!",
      lines: [
        "ฉันจะต้องเป็นโฮคาเงะให้ได้เลย ดัตเตะบาโย! 🍥🦊",
        "คาถาแยกเงาพันร่าง!! กระสุนวงจักร!! 💙",
        "กินราเม็งอิจิราคุกันเถอะ! 🍜✨",
        "พลังเก้าหางคุรามะพร้อมลุยแล้ว! 🔥"
      ]
    },
    {
      id: "doctor-doom",
      name: "Doctor Doom",
      icon: "💚",
      image: "assets/pets/cosmic-slime.jpg",
      unlockCost: 0,
      gachaOnly: true,
      animeBanner: "doomsday",
      isDeity: true,
      passive: "💚 Avengers: Doomsday — จอมเวทเหล็ก สเตตัส +28% & Doomsday Decree!",
      lines: [
        "จงคุกเข่าต่อหน้าด็อกเตอร์ดูม! 💚⚡",
        "วิทยาการและเวทมนตร์ทั้งหมดเป็นของข้าแต่เพียงผู้เดียว!",
        "เมื่อจักรวาลถึงกาลอวสาน ดูมจะเป็นผู้ปกครอง!"
      ]
    },
    {
      id: "iron-man",
      name: "Iron Man",
      icon: "🔴",
      image: "assets/pets/boba-shiba.jpg",
      unlockCost: 0,
      gachaOnly: true,
      animeBanner: "doomsday",
      isDeity: true,
      passive: "🔴 Avengers: Doomsday — เกราะนาโน สเตตัส +26% & Unibeam!",
      lines: [
        "I am Iron Man! 🔴⚡",
        "จาร์วิส ชาร์จพลังงาน Arc Reactor เต็ม 400% เลย!",
        "ชุดเกราะ Mark 85 พร้อมลุย Doomsday แล้ว!"
      ]
    },
    {
      id: "thor",
      name: "Thor",
      icon: "⚡",
      image: "assets/pets/star-fox.jpg",
      unlockCost: 0,
      gachaOnly: true,
      animeBanner: "doomsday",
      isDeity: true,
      passive: "⚡ Avengers: Doomsday — เทพสายฟ้า สเตตัส +26% & Stormbreaker!",
      lines: [
        "Bring me Doomsday!! ⚡🪓",
        "สายฟ้าแห่งแอสการ์ดพร้อมฟาดศัตรูทุกคน!",
        "ค้อนโยเนียร์เลือกผู้คู่ควรเท่านั้น!"
      ]
    },
    {
      id: "spider-man",
      name: "Spider-Man",
      icon: "🕷️",
      image: "assets/pets/mochi-cat.jpg",
      unlockCost: 0,
      gachaOnly: true,
      animeBanner: "doomsday",
      isDeity: true,
      passive: "🕷️ Avengers: Doomsday — ไอรอนสไปเดอร์ สเตตัส +25% & ความเร็วสูงสุด!",
      lines: [
        "สไปเดอร์เซนส์กำลังทำงานแล้ว! 🕷️🕸️",
        "พลังอันยิ่งใหญ่ มาพร้อมความรับผิดชอบอันใหญ่ยิ่ง!",
        "เปิดโหมด Instant Kill… เอ้ย ไม่ใช่ โหมดน่ารักต่างหาก!"
      ]
    },
    {
      id: "charizard",
      name: "Charizard",
      icon: "🔥",
      image: "assets/pets/boba-shiba.jpg",
      unlockCost: 0,
      gachaOnly: true,
      bossOnly: true,
      isDeity: true,
      passive: "👹 Boss Pokémon: สเตตัส +22% & เปลวไฟ Blast Burn!",
      lines: [
        "ก๊าซ!! ลิซาร์ดอนยอมรับในฝีมือเจ้าแล้ว! 🔥",
        "ไฟที่ปลายหางข้ากำลังลุกโชติช่วง พร้อมสู้เสมอ!",
        "พาข้าลงสนามสิ เดี๋ยวพ่นไฟเผาให้เรียบ! 🐉"
      ]
    },
    {
      id: "gengar",
      name: "Gengar",
      icon: "👻",
      image: "assets/pets/cosmic-slime.jpg",
      unlockCost: 0,
      gachaOnly: true,
      bossOnly: true,
      isDeity: true,
      passive: "👹 Boss Pokémon: สเตตัส +22% & ดูดเลือดเงามืด!",
      lines: [
        "เคี๊ยกๆ~ เก็งการ์พร้อมแกล้งศัตรูแล้ว! 👻",
        "เงาของเจ้าน่ากอดดีนะ ขออยู่ด้วยคนสิ~ 🟣",
        "Shadow Ball พร้อมยิงแล้ว ลุยเลย!"
      ]
    },
    {
      id: "mewtwo",
      name: "Mewtwo",
      icon: "🟣",
      image: "assets/pets/star-fox.jpg",
      unlockCost: 0,
      gachaOnly: true,
      bossOnly: true,
      isDeity: true,
      passive: "👹 Boss Pokémon: สเตตัส +28% & พลังจิต Psystrike!",
      lines: [
        "…เจ้าเอาชนะข้าได้ นับว่ามีพลังไม่ธรรมดา 🟣",
        "พลังจิตของมิวทูจะช่วยปกป้องทีมของเจ้าเอง",
        "ใครกล้าท้าทาย พาข้าไปจัดการได้เลย!"
      ]
    },
    {
      id: "rayquaza",
      name: "Rayquaza",
      icon: "🐉",
      image: "assets/pets/star-fox.jpg",
      unlockCost: 0,
      gachaOnly: true,
      bossOnly: true,
      isDeity: true,
      passive: "👹 Boss Pokémon: สเตตัส +32% & มังกรฟ้า Dragon Ascent!",
      lines: [
        "โฮก!! เร็คควอซาจ้าวแห่งฟากฟ้ามาอยู่เคียงข้างเจ้าแล้ว! 🐉✨",
        "เหนือชั้นเมฆคืออาณาเขตของข้า!",
        "พร้อมใช้ Dragon Ascent ถล่มทุกยิมแล้ว!"
      ]
    },
    {
      id: "sakura-deer",
      name: "Sakura Deer",
      icon: "🌸",
      image: "assets/pets/mochi-cat.jpg",
      unlockCost: 140,
      passive: "🌸 ฮีลแรงขึ้น +20% & เพิ่มความสุขฮีโร่ไวขึ้น!",
      lines: ["กลีบซากุระปลิวสวยจังเลย~ 🌸", "มาเดินเล่นในสวนด้วยกันนะ! ✨"]
    },
    {
      id: "ember-fox",
      name: "Ember Fox",
      icon: "🔥",
      image: "assets/pets/star-fox.jpg",
      unlockCost: 145,
      passive: "🔥 โอกาสติด Burn +45% & ดาเมจไฟแรงขึ้น!",
      lines: ["หางไฟฉันอุ่นมากเลยนะ ลองจับดูสิ! 🔥", "พร้อมลุยศึกแล้ว! 🦊"]
    },
    {
      id: "cloud-sheep",
      name: "Cloud Sheep",
      icon: "☁️",
      image: "assets/pets/mochi-cat.jpg",
      unlockCost: 135,
      passive: "☁️ เกราะป้องกัน +18% & ฟื้นฟูพลังงานไว!",
      lines: ["ขนเมฆนุ่มฟูสุดๆ เลยน้า~ ☁️", "ง่วงจัง ขอนอนกอดหน่อย~ 💤"]
    },
    {
      id: "thunder-tiger",
      name: "Thunder Tiger",
      icon: "⚡",
      image: "assets/pets/boba-shiba.jpg",
      unlockCost: 160,
      passive: "⚡ โอกาส Stun +38% & เก็บเกจ SP ไวสุดๆ!",
      lines: ["โฮก! พยัคฆ์สายฟ้าพร้อมพุ่งชนแล้ว! ⚡", "ใครกล้าท้าประลอง เข้ามาเลย! 🐯"]
    },
    {
      id: "crystal-whale",
      name: "Crystal Whale",
      icon: "💎",
      image: "assets/pets/cosmic-slime.jpg",
      unlockCost: 155,
      passive: "💎 ดูดเลือด +25% & โบนัส Stardust จากการผจญภัย!",
      lines: ["ว่ายข้ามทะเลดวงดาวกันเถอะ~ 💎", "ผลึกคริสตัลส่องประกายแล้ว! ✨"]
    },
    {
      id: "emerald-griffin",
      name: "Emerald Griffin",
      icon: "🦅",
      image: "assets/pets/star-fox.jpg",
      unlockCost: 165,
      passive: "🦅 CRIT +22% & โจมตีทะลุเกราะใน Hero Battle!",
      lines: ["กางปีกมรกตทะยานขึ้นฟ้า! 🦅", "สายตาเหยี่ยวพร้อมเล็งจุดอ่อนแล้ว! 💚"]
    },
    {
      id: "chrono-dragon",
      name: "Chrono Dragon",
      icon: "⏳",
      image: "assets/pets/star-fox.jpg",
      unlockCost: 0,
      gachaOnly: true,
      isDeity: true,
      passive: "👑⏳ ฮีโร่เทพกาลเวลา: สเตตัส +32% & ควบคุมเวลา!",
      lines: ["เวลาทั้งจักรวาลอยู่ในกำมือข้า ⏳🐉", "อดีตและอนาคตล้วนเป็นของเจ้า!"]
    },
    {
      id: "void-seraph",
      name: "Void Seraph",
      icon: "🪽",
      image: "assets/pets/cosmic-slime.jpg",
      unlockCost: 0,
      gachaOnly: true,
      isDeity: true,
      passive: "👑🪽 มหาเทวทูตมิติมืด: สเตตัส +32% & ดูดเลือดมิติ!",
      lines: ["ปีกแห่งความมืดจะโอบกอดและปกป้องเจ้า 🪽✨", "จงรับคำพิพากษาแห่งมิติ!"]
    },
    {
      id: "storm-pegasus",
      name: "Storm Pegasus",
      icon: "🌩️",
      image: "assets/pets/boba-shiba.jpg",
      unlockCost: 0,
      gachaOnly: true,
      isDeity: true,
      passive: "👑🌩️ เทพเพกาซัสพายุ: สเตตัส +32% & สายฟ้าแห่งซุส!",
      lines: ["ทะยานเหนือเมฆพายุไปด้วยกัน! 🌩️🦄", "สายฟ้าแห่งฟากฟ้าพร้อมคำรามแล้ว! ⚡"]
    },
    {
      id: "crimson-kitsune",
      name: "Crimson Kitsune",
      icon: "🦊",
      image: "assets/pets/star-fox.jpg",
      unlockCost: 0,
      gachaOnly: true,
      isDeity: true,
      passive: "👑🦊 เทพจิ้งจอกเก้าหาง: สเตตัส +32% & เพลิงสุริยเทพ!",
      lines: ["เปลวเพลิงเก้าหางจะแผดเผาทุกอุปสรรค! 🦊🔥", "ขอพรจากข้าสิ แล้วข้าจะบันดาลให้~ ✨"]
    },
    {
      id: "thanos",
      name: "Thanos",
      icon: "🟣",
      image: "assets/pets/cosmic-slime.jpg",
      unlockCost: 0,
      gachaOnly: true,
      bossOnly: true,
      isDeity: true,
      passive: "👹 Boss Exclusive: ถุงมืออินฟินิตี้ สเตตัส +34%!",
      lines: ["I am inevitable! 🟣🧤", "ดีดนิ้วทีเดียวศัตรูหายครึ่งสนาม!"]
    },
    {
      id: "frieza",
      name: "Frieza",
      icon: "❄️",
      image: "assets/pets/star-fox.jpg",
      unlockCost: 0,
      gachaOnly: true,
      bossOnly: true,
      isDeity: true,
      passive: "👹 Boss Exclusive: จักรพรรดิจักรวาล สเตตัส +34%!",
      lines: ["โฮะๆ ๆ จงคุกเข่าต่อหน้าจักรพรรดิฟรีสเซอร์! ❄️💛", "นี่แค่ร่าง Golden เท่านั้นนะ!"]
    },
    {
      id: "kaido",
      name: "Kaido",
      icon: "🐉",
      image: "assets/pets/boba-shiba.jpg",
      unlockCost: 0,
      gachaOnly: true,
      bossOnly: true,
      isDeity: true,
      passive: "👹 Boss Exclusive: สิ่งมีชีวิตที่แกร่งที่สุดในโลก สเตตัส +34%!",
      lines: ["โวโรโรโร่!! อัสนีแปดทิศ!! 🐉⚡", "ในศึกตัวต่อตัว จงพนันข้างไคโดเสมอ!"]
    },
    {
      id: "madara",
      name: "Madara",
      icon: "🔥",
      image: "assets/pets/star-fox.jpg",
      unlockCost: 0,
      gachaOnly: true,
      bossOnly: true,
      isDeity: true,
      passive: "👹 Boss Exclusive: ตำนานอุจิวะ ซูซาโนะโอะ สเตตัส +34%!",
      lines: ["เจ้าอยากเต้นรำกับข้ามั้ย? 🔥👁️", "รับอุกกาบาตลูกที่สองไปซะ! ☄️"]
    },
    {
      id: "madara-uchiha",
      name: "Madara Uchiha (Mythic)",
      icon: "👁️",
      image: "assets/pets/star-fox.jpg",
      unlockCost: 0,
      gachaOnly: true,
      animeBanner: "madara",
      isDeity: true,
      passive: "👑👁️ ตู้พิเศษ Madara (3 ร่างเทพ): สเตตัส +55% แกร่งกว่าบอสทุกตัว!",
      lines: [
        "ข้าคือ อุจิวะ มาดาระ ผู้พิชิตทุกสนามรบ! 🔥👁️",
        "จงชมพลังของซูซาโนะโอะสมบูรณ์และเซียนหกวิถีสิบหาง! 💙🤍",
        "ไม่มีใครต้านทานพลังของข้าได้หรอก!"
      ]
    },
    {
      id: "god-emperor-doom",
      name: "God Emperor Doom (APEX)",
      icon: "👑",
      image: "assets/pets/cosmic-slime.jpg",
      unlockCost: 0,
      gachaOnly: true,
      animeBanner: "god-doom",
      isDeity: true,
      passive: "👑💚⚡ APEX หายากที่สุด & แกร่งที่สุดในเกม (+85% ทุกสเตตัส · 2 ร่างเทพสูงสุด!)",
      lines: [
        "ข้าคือ God Emperor Doom ผู้สร้างและปกครองทุกจักรวาล! 👑💚",
        "แม้แต่เทพเจ้าและบอสทุกตัวยังต้องก้มหัวให้ข้า! ⚡",
        "จงรับรู้ถึงพลังแห่งการลบความเป็นจริง — Reality Erasure!"
      ]
    },
    {
      id: "cosmic-spider-man",
      name: "Cosmic Spider-Man (APEX)",
      icon: "🕷️",
      image: "assets/pets/mochi-cat.jpg",
      unlockCost: 0,
      gachaOnly: true,
      animeBanner: "cosmic-spidey",
      isDeity: true,
      passive: "👑🌌🕷️ APEX ระดับเดียวกับ God Doom (+85% ทุกสเตตัส · แปลงร่างกลางศึกได้!)",
      lines: [
        "พลังแห่ง Enigma Force ไหลเวียนอยู่ในตัวฉันแล้ว! 🌌🕷️",
        "พร้อมแปลงร่างเป็น Cosmic Spider-Man พิชิตทุกจักรวาล! ⚡",
        "พลังอันยิ่งใหญ่ที่สุดในจักรวาล มาพร้อมความรับผิดชอบที่ยิ่งใหญ่ที่สุด!"
      ]
    },
    {
      id: "apex-cap",
      name: "Worthy Captain America (APEX)",
      icon: "🛡️",
      image: "assets/pets/boba-shiba.jpg",
      unlockCost: 0,
      gachaOnly: true,
      animeBanner: "apex-trinity",
      isDeity: true,
      passive: "👑🛡️⚡ APEX (+85% ทุกสเตตัส · แปลงร่างถือค้อนโยเนียร์กลางศึก!)",
      lines: ["Avengers... Assemble! 🛡️⚡", "I can do this all day!"]
    },
    {
      id: "apex-thor",
      name: "Rune King Thor (APEX)",
      icon: "🪓",
      image: "assets/pets/star-fox.jpg",
      unlockCost: 0,
      gachaOnly: true,
      animeBanner: "apex-trinity",
      isDeity: true,
      passive: "👑⚡🪓 APEX (+85% ทุกสเตตัส · แปลงร่างเป็น Rune King Thor กลางศึก!)",
      lines: ["Bring me Doomsday!! ⚡🪓", "พลังแห่ง All-Father สถิตอยู่กับข้า!"]
    },
    {
      id: "apex-wanda",
      name: "Scarlet Witch (APEX)",
      icon: "🔮",
      image: "assets/pets/mochi-cat.jpg",
      unlockCost: 0,
      gachaOnly: true,
      animeBanner: "apex-trinity",
      isDeity: true,
      passive: "👑🔮❤️ APEX (+85% ทุกสเตตัส · แปลงร่าง Chaos Nexus กลางศึก!)",
      lines: ["No more enemies... 🔮❤️", "พลัง Chaos Magic จะบิดเบือนความจริงทั้งสนาม!"]
    },
    {
      id: "iron-man-infinity",
      name: "Iron Man Mark LXXXV (ADMIN)",
      icon: "🔴",
      image: "assets/pets/boba-shiba.jpg",
      unlockCost: 0,
      gachaOnly: true,
      adminOnly: true,
      isDeity: true,
      passive: "👑🔴⚡ ADMIN EXCLUSIVE · แกร่งที่สุดในเกม (+120% ทุกสเตตัส · 4 เอฟเฟกต์สกิลไม่ซ้ำ!)",
      lines: [
        "I am Iron Man... Mark LXXXV Infinity พร้อมปฏิบัติการ! 🔴⚡",
        "JARVIS เปิดระบบ Nanotech Wing Thrusters เต็มกำลัง 500%!",
        "มณีอินฟินิตี้ครบ 6 เม็ด — ไม่มีใครในเกมนี้ต้านทานได้!"
      ]
    }
  ];

  const ACCESSORIES = [
    { id: "none", label: "ไม่ใส่", icon: "✕", cost: 0 },
    { id: "ribbon", label: "โบว์พาสเทล", icon: "🎀", cost: 50 },
    { id: "shades", label: "แว่นเท่", icon: "🕶️", cost: 60 },
    { id: "sakura", label: "ดอกซากุระ", icon: "🌸", cost: 70 },
    { id: "crown", label: "มงกุฎทอง", icon: "👑", cost: 90 },
    { id: "halo", label: "วงแหวนนางฟ้า", icon: "😇", cost: 120 },
    { id: "wizard_hat", label: "หมวกจอมเวท", icon: "🧙", cost: 0, gachaOnly: true, rarity: "R" },
    { id: "star_glasses", label: "แว่นดาวซุปตาร์", icon: "🌟", cost: 0, gachaOnly: true, rarity: "R" },
    { id: "flower_crown", label: "มงกุฎดอกไม้", icon: "💐", cost: 0, gachaOnly: true, rarity: "R" },
    { id: "cat_headphones", label: "หูฟังเกมมิ่ง", icon: "🎧", cost: 0, gachaOnly: true, rarity: "SR" },
    { id: "demon_horns", label: "เขาปีศาจน้อย", icon: "😈", cost: 0, gachaOnly: true, rarity: "SR" },
    { id: "angel_wings", label: "ปีกนางฟ้าจิ๋ว", icon: "🪽", cost: 0, gachaOnly: true, rarity: "SR" },
    { id: "golden_aura", label: "ออร่าเทพทองคำ", icon: "✨", cost: 0, gachaOnly: true, rarity: "SSR" },
    { id: "charizard_flames", label: "มงกุฎเพลิงลิซาร์ดอน", icon: "🔥", cost: 0, bossOnly: true, bossName: "Charizard" },
    { id: "gengar_aura", label: "วิญญาณเงาเก็งการ์", icon: "👻", cost: 0, bossOnly: true, bossName: "Gengar" },
    { id: "mewtwo_psychic", label: "วงแหวนพลังจิตมิวทู", icon: "🔮", cost: 0, bossOnly: true, bossName: "Mewtwo" },
    { id: "rayquaza_delta", label: "ตราเดลต้าเร็คควอซา", icon: "🐉", cost: 0, bossOnly: true, bossName: "Rayquaza" },
    { id: "poke_cap", label: "หมวกเทรนเนอร์ซาโตชิ", icon: "🧢", cost: 0, animeBanner: "pokemon", rarity: "SR" },
    { id: "poke_ball", label: "มอนสเตอร์บอลลอยข้างตัว", icon: "🔴", cost: 0, animeBanner: "pokemon", rarity: "SR" },
    { id: "poke_thunder", label: "ออร่าสายฟ้าพิคาชู", icon: "⚡", cost: 0, animeBanner: "pokemon", rarity: "SSR" },
    { id: "db_4star", label: "ดราก้อนบอล 4 ดาว", icon: "🔮", cost: 0, animeBanner: "dragonball", rarity: "SSR" },
    { id: "db_nimbus", label: "เมฆสีทอง (Nimbus)", icon: "☁️", cost: 0, animeBanner: "dragonball", rarity: "SR" },
    { id: "db_scouter", label: "สเกาเตอร์วัดพลัง", icon: "📟", cost: 0, animeBanner: "dragonball", rarity: "SR" },
    { id: "op_strawhat", label: "หมวกฟางในตำนาน", icon: "👒", cost: 0, animeBanner: "onepiece", rarity: "SSR" },
    { id: "op_gumfruit", label: "ผลโกมุ โกมุ (ปีศาจ)", icon: "🍈", cost: 0, animeBanner: "onepiece", rarity: "SR" },
    { id: "op_jolly", label: "ธงโจรสลัดหมวกฟาง", icon: "🏴‍☠️", cost: 0, animeBanner: "onepiece", rarity: "SR" },
    { id: "nr_headband", label: "ผ้าคาดหน้าผากโคโนฮะ", icon: "🌀", cost: 0, animeBanner: "naruto", rarity: "SR" },
    { id: "nr_kunai", label: "คุไนเทพอัสนี", icon: "🗡️", cost: 0, animeBanner: "naruto", rarity: "SR" },
    { id: "nr_rasengan", label: "ลูกแก้วกระสุนวงจักร", icon: "🔵", cost: 0, animeBanner: "naruto", rarity: "SSR" },
    { id: "av_doom_mask", label: "หน้ากากด็อกเตอร์ดูม", icon: "💚", cost: 0, animeBanner: "doomsday", rarity: "SSR" },
    { id: "av_arc_reactor", label: "เตาปฏิกรณ์อาร์ก (Arc Reactor)", icon: "🔵", cost: 0, animeBanner: "doomsday", rarity: "SSR" },
    { id: "av_mjolnir", label: "ค้อนสายฟ้าโยเนียร์", icon: "🔨", cost: 0, animeBanner: "doomsday", rarity: "SR" },
    { id: "av_cap_shield", label: "โล่ไวเบรเนียมกัปตัน", icon: "🛡️", cost: 0, animeBanner: "doomsday", rarity: "SR" }
  ];

  const ANIME_BANNERS = [
    {
      id: "apex-trinity",
      badge: "👑🛡️⚡🔮 APEX TRINITY BANNER · 3 ฮีโร่ระดับสูงสุด!",
      title: "ตู้พิเศษ APEX Trinity (Captain America · Rune King Thor · Scarlet Witch)",
      petIds: ["apex-cap", "apex-thor", "apex-wanda"],
      petId: "apex-wanda",
      desc: "รวม 3 ฮีโร่ระดับ APEX เสมอ God Doom & Cosmic Spider-Man! ทุกตัวมี 2 ร่าง แปลงร่างกลางศึกได้ +85% สเตตัส + เอฟเฟกต์อลังการ!",
      cost1: 150,
      cost5: 680,
      pityMax: 15,
      heroBg: "linear-gradient(135deg, #7f1d1d 0%, #1d4ed8 50%, #ca8a04 100%)",
      accent: "#f43f5e"
    },
    {
      id: "cosmic-spidey",
      badge: "👑🌌 APEX TRANSCENDENT BANNER · ระดับเดียวกับ God Doom!",
      title: "ตู้พิเศษ Cosmic Spider-Man (1 ตัว · 2 ร่างเทพสูงสุด!)",
      petIds: ["cosmic-spider-man"],
      petId: "cosmic-spider-man",
      desc: "ระดับ APEX เสมอ God Emperor Doom! ร่าง 1 ไอรอนสไปเดอร์ 4 ขาเหล็ก → แปลงร่างกลางศึกเป็น Cosmic Spider-Man พลังจักรวาล +85% สเตตัส!",
      cost1: 150,
      cost5: 680,
      pityMax: 15,
      heroBg: "linear-gradient(135deg, #020617 0%, #1e3a8a 40%, #0284c7 75%, #fde047 100%)",
      accent: "#38bdf8"
    },
    {
      id: "god-doom",
      badge: "👑💚 APEX TRANSCENDENT BANNER · หายากที่สุดในเกม!",
      title: "ตู้พิเศษ God Emperor Doom (1 ตัว · 2 ร่างเทพสูงสุด!)",
      petIds: ["god-emperor-doom"],
      petId: "god-emperor-doom",
      desc: "ระดับสูงสุดเหนือกว่าทุกตัวในเกม! ร่าง 1 จอมเวทสูงสุด → ร่าง 2 God Emperor Doom ชุดขาว-ทอง ปีกแสง + มณีมัลติเวิร์ส สเตตัส +85% แกร่งที่สุดในเกม!",
      cost1: 150,
      cost5: 680,
      pityMax: 15,
      heroBg: "linear-gradient(135deg, #052e16 0%, #15803d 35%, #ca8a04 75%, #fef08a 100%)",
      accent: "#facc15"
    },
    {
      id: "madara",
      badge: "👁️ MYTHIC SOLO BANNER · MADARA UCHIHA",
      title: "ตู้พิเศษ Madara Uchiha (1 ตัว · 3 ร่างเทพ!)",
      petIds: ["madara-uchiha"],
      petId: "madara-uchiha",
      desc: "สุ่มลุ้น Madara Uchiha ร่างพิเศษ 3 ขั้น (เกราะแดงอุจิวะ → ซูซาโนะโอะสมบูรณ์ → เซียนหกวิถีสิบหาง) สเตตัส +55% แกร่งกว่าบอสทุกตัว!",
      cost1: 100,
      cost5: 450,
      pityMax: 10,
      heroBg: "linear-gradient(135deg, #18181b 0%, #7f1d1d 45%, #0284c7 100%)",
      accent: "#ef4444"
    },
    {
      id: "doomsday",
      badge: "🛡️ MARVEL · AVENGERS: DOOMSDAY COLLAB",
      title: "ตู้พิเศษ Avengers: Doomsday (4 ฮีโร่ & วายร้าย)",
      petIds: ["doctor-doom", "iron-man", "thor", "spider-man"],
      petId: "doctor-doom",
      desc: "สุ่มลุ้น Doctor Doom · Iron Man · Thor · Spider-Man (12%) + ของแต่งในเรื่อง: หน้ากากดูม, Arc Reactor, ค้อนโยเนียร์, โล่ไวเบรเนียม!",
      cost1: 90,
      cost5: 400,
      pityMax: 12,
      accent: "linear-gradient(135deg, rgba(21,128,61,0.22), rgba(220,38,38,0.16), rgba(30,27,75,0.2))",
      border: "#22c55e"
    },
    {
      id: "pokemon",
      badge: "⚡ POKÉMON COLLAB BANNER",
      title: "ตู้พิเศษ Pokémon — พิคาชู (Pikachu)",
      petId: "pikachu",
      desc: "สุ่มลุ้น พิคาชู (Pikachu) 10% พร้อมของแต่งจากเรื่อง: หมวกเทรนเนอร์, มอนสเตอร์บอล, ออร่าสายฟ้า!",
      cost1: 80,
      cost5: 360,
      pityMax: 12,
      accent: "linear-gradient(135deg, rgba(250,204,21,0.18), rgba(239,68,68,0.12))",
      border: "#facc15"
    },
    {
      id: "dragonball",
      badge: "🐉 DRAGON BALL COLLAB BANNER",
      title: "ตู้พิเศษ Dragon Ball — โกคู (Goku)",
      petId: "goku",
      desc: "สุ่มลุ้น โกคู (Goku · ร่าง Ultra Instinct!) 10% พร้อมของแต่ง: ดราก้อนบอล 4 ดาว, เมฆสีทอง, สเกาเตอร์!",
      cost1: 80,
      cost5: 360,
      pityMax: 12,
      accent: "linear-gradient(135deg, rgba(249,115,22,0.18), rgba(56,189,248,0.14))",
      border: "#f97316"
    },
    {
      id: "onepiece",
      badge: "👒 ONE PIECE COLLAB BANNER",
      title: "ตู้พิเศษ One Piece — ลูฟี่ (Luffy)",
      petId: "luffy",
      desc: "สุ่มลุ้น ลูฟี่ (Luffy · เกียร์ 5 นิกะ!) 10% พร้อมของแต่ง: หมวกฟางในตำนาน, ผลโกมุ โกมุ, ธงโจรสลัด!",
      cost1: 80,
      cost5: 360,
      pityMax: 12,
      accent: "linear-gradient(135deg, rgba(220,38,38,0.16), rgba(250,204,21,0.14))",
      border: "#ef4444"
    },
    {
      id: "naruto",
      badge: "🍥 NARUTO COLLAB BANNER",
      title: "ตู้พิเศษ Naruto — นารูโตะ (Naruto)",
      petId: "naruto",
      desc: "สุ่มลุ้น นารูโตะ (Naruto · โหมดแบริออน!) 10% พร้อมของแต่ง: ผ้าคาดหน้าผากโคโนฮะ, คุไนเทพอัสนี, กระสุนวงจักร!",
      cost1: 80,
      cost5: 360,
      pityMax: 12,
      accent: "linear-gradient(135deg, rgba(245,158,11,0.18), rgba(59,130,246,0.14))",
      border: "#f59e0b"
    }
  ];

  const BOSS_ACCESSORY_MAP = {
    charizard: "charizard_flames",
    gengar: "gengar_aura",
    mewtwo: "mewtwo_psychic",
    rayquaza: "rayquaza_delta"
  };

  const ROOM_THEMES = [
    { id: "cozy", label: "🏠 ห้องอุ่น Cozy", cost: 0 },
    { id: "cafe", label: "☕ คาเฟ่ขนม", cost: 80 },
    { id: "starlight", label: "🌌 ห้องดูดาว", cost: 90 },
    { id: "sakura", label: "🌸 สวนซากุระ", cost: 100 },
    { id: "beach", label: "🏖️ ริมทะเลซัมเมอร์", cost: 110 },
    { id: "olympus", label: "🏛️ วิหารเทพโอลิมปัส", cost: 0, gachaOnly: true, rarity: "SR" },
    { id: "sakura_shrine", label: "⛩️ ศาลเจ้าซากุระทอง", cost: 0, gachaOnly: true, rarity: "SR" },
    { id: "nebula", label: "🌌 มิติเนบิวลาเทพ", cost: 0, gachaOnly: true, rarity: "SSR" }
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
      petEvoStages: {},
      petSelectedForm: {},
      shinyUnlocked: {},
      shinyActive: {},
      divinePity: 0,
      secretPity: 0,
      supremePity: 0,
      screenBuddyEnabled: false,
      hunt: null
    };
  }

  let state = { ...createDefaultState(), ...(storage.get(PET_STATE_KEY, {}) || {}) };
  if (!state.petEvoStages || typeof state.petEvoStages !== "object") state.petEvoStages = {};
  if (!state.petSelectedForm || typeof state.petSelectedForm !== "object") state.petSelectedForm = {};
  if (!state.shinyUnlocked || typeof state.shinyUnlocked !== "object") state.shinyUnlocked = {};
  if (!state.shinyActive || typeof state.shinyActive !== "object") state.shinyActive = {};
  if (typeof state.divinePity !== "number") state.divinePity = 0;
  if (typeof state.secretPity !== "number") state.secretPity = 0;
  if (typeof state.supremePity !== "number") state.supremePity = 0;
  let evolvingNow = false;
  let lastDivineResults = [];
  let lastSecretResults = [];
  let lastSupremeResults = [];
  let featuredSecretPetId = "mochi-cat";

  const SECRET_FORM_IDS = ["mochi-cat", "boba-shiba", "star-fox", "sky-dragon"];
  const SUPREME_DEITY_IDS = ["solar-phoenix", "celestial-qilin", "abyssal-fenrir", "astral-leviathan", "chrono-dragon", "void-seraph", "storm-pegasus", "crimson-kitsune"];
  let speechText = "แตะพื้นห้องให้น้องวิ่งตาม หรือแตะตัวน้องเพื่อฝึกซ้อมได้เลย~ 💖";
  let showBuddyPicker = false;
  let buddySearch = "";
  let activePetSubtab = "room"; // room | battle
  let huntTicker = null;

  /* ==================== LIVE ROAMING MOTION ENGINE ==================== */
  const motion = {
    x: 50, // percentage 14..86
    targetX: 50,
    facing: 1, // 1 right, -1 left
    action: "idle", // idle | walk | happy | eat | sleep
    actionUntil: 0,
    nextWanderAt: Date.now() + 2600,
    treat: null, // { x, icon }
    rafId: null,
    lastFrame: performance.now()
  };

  /* ==================== SCREEN COMPANION MOTION ==================== */
  const screenBuddy = {
    x: 18, // vw 6..92
    targetX: 45,
    facing: 1,
    walking: true,
    nextMoveAt: Date.now() + 3000,
    el: null
  };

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

  function isPetShiny(petId = state.activePetId) {
    return Boolean(state.shinyUnlocked?.[petId] && state.shinyActive?.[petId]);
  }

  function hatchPetEgg() {
    const cost = 50;
    if (!spendDust(cost, "🥚 ฟักไข่ฮีโร่ลึกลับ")) return;

    const locked = CHIBI_PETS.filter((p) => !p.gachaOnly && !p.adminOnly && !p.bossOnly && !state.unlockedPets.includes(p.id));
    const shinyRoll = Math.random() < 0.18;

    if (locked.length > 0 && Math.random() < 0.6) {
      const picked = locked[Math.floor(Math.random() * locked.length)];
      state.unlockedPets.push(picked.id);
      if (shinyRoll) {
        state.shinyUnlocked[picked.id] = true;
        state.shinyActive[picked.id] = true;
      }
      state.mode = "pet";
      state.activePetId = picked.id;
      saveState();
      speechText = shinyRoll
        ? `✨🥚 SHINY HATCH!! ฟักได้ ${picked.icon} ${picked.name} ร่างสีพิเศษหายาก!!`
        : `🥚 ฟักไข่สำเร็จ! ได้น้องใหม่ ${picked.icon} ${picked.name} เข้าทีมแล้ว!`;
      syncScreenBuddyDom();
      renderPetRoom();
      triggerPetSummonCinema({
        bannerTitle: "🥚 ฟักไข่ฮีโร่ลึกลับ",
        isEgg: true,
        results: [
          {
            rarity: shinyRoll ? "SUPREME" : "MYTHIC",
            icon: picked.icon,
            label: shinyRoll ? `✨ SHINY ${picked.name}!!` : `${picked.name}`,
            sub: shinyRoll ? "ฮีโร่ใหม่ + ร่างสีพิเศษ!" : "ฮีโร่ใหม่เข้าทีม!",
            petId: picked.id,
            stage: 1,
            shiny: shinyRoll,
            isNew: true
          }
        ]
      });
      return;
    }

    // Roll Shiny for an already owned pet
    const nonShinyOwned = state.unlockedPets.filter((id) => !state.shinyUnlocked[id]);
    if (nonShinyOwned.length > 0 && (shinyRoll || (locked.length === 0 && Math.random() < 0.35))) {
      const targetId = nonShinyOwned[Math.floor(Math.random() * nonShinyOwned.length)];
      const def = CHIBI_PETS.find((p) => p.id === targetId) || CHIBI_PETS[0];
      state.shinyUnlocked[targetId] = true;
      state.shinyActive[targetId] = true;
      state.mode = "pet";
      state.activePetId = targetId;
      saveState();
      speechText = `✨🌟 แจ็กพอต SHINY!! ปลดล็อกร่างสีพิเศษของ ${def.icon} ${def.name} แล้ว!!`;
      syncScreenBuddyDom();
      renderPetRoom();
      triggerPetSummonCinema({
        bannerTitle: "🥚 ฟักไข่ฮีโร่ลึกลับ",
        isEgg: true,
        results: [
          {
            rarity: "SUPREME",
            icon: "✨",
            label: `✨ SHINY ${def.name}!!`,
            sub: "ปลดล็อกร่างสีพิเศษ (+8% สเตตัส)",
            petId: targetId,
            stage: getPetEvoStage(targetId),
            shiny: true,
            isNew: true
          }
        ]
      });
      return;
    }

    // Otherwise grant Super EXP Egg Candy + partial Stardust refund!
    gainExp(65);
    addDust(20, "", false);
    speechText = "🥚 ฟักได้ลูกอม Rare Candy! น้องรับ +65 EXP และคืน +20 ✧!";
    renderPetRoom();
    triggerPetSummonCinema({
      bannerTitle: "🥚 ฟักไข่ฮีโร่ลึกลับ",
      isEgg: true,
      results: [
        {
          rarity: "R",
          icon: "🍬",
          label: "Rare Egg Candy",
          sub: "+65 Hero EXP · คืน +20 ✧"
        }
      ]
    });
  }

  function getPetEvoStage(petId = state.activePetId) {
    const line = window.MyHavenPetSvg?.getEvoLine?.(petId) || [];
    const maxStage = Math.max(4, line.length || 4);
    const raw = Number(state.petEvoStages?.[petId]) || 1;
    return Math.max(1, Math.min(maxStage, raw));
  }

  function getDisplayFormStage(petId = state.activePetId) {
    const unlocked = getPetEvoStage(petId);
    const chosen = Number(state.petSelectedForm?.[petId]);
    if (chosen >= 1 && chosen <= unlocked) return chosen;
    return unlocked;
  }

  function selectPetForm(petId, stage) {
    const unlocked = getPetEvoStage(petId);
    const target = Math.max(1, Math.min(unlocked, Number(stage) || 1));
    state.petSelectedForm[petId] = target;
    saveState();
    const line = window.MyHavenPetSvg?.getEvoLine?.(petId) || [];
    const form = line[target - 1];
    playSfx("flip");
    speechText = `✨ สลับมาใช้ร่าง "${form?.name || `Stage ${target}`}" แล้ว! (พลังสเตตัสยังเต็มตามร่างสูงสุดเหมือนเดิม!)`;
    toast(`✨ เปลี่ยนร่างแสดงผลเป็น ${form?.name || `Stage ${target}`} แล้ว!`, "success");
    syncScreenBuddyDom();
    renderPetRoom();
  }

  function getEvoInfo(petId = state.activePetId) {
    const line = window.MyHavenPetSvg?.getEvoLine?.(petId) || [
      { stage: 1, name: "Starter", title: "ร่างต้น", reqLevel: 1 },
      { stage: 2, name: "Evolved", title: "ร่าง 2", reqLevel: 5 },
      { stage: 3, name: "Final", title: "ร่าง 3", reqLevel: 10 },
      { stage: 4, name: "Mega", title: "🧬 ร่างเมก้า", reqLevel: 15, isMega: true }
    ];
    const curStage = getPetEvoStage(petId);
    const displayStage = getDisplayFormStage(petId);
    const curForm = line[displayStage - 1] || line[0];
    const nextForm = line[curStage] || null;
    const stoneCost = curStage === 1 ? 80 : curStage === 2 ? 150 : curStage === 3 ? 250 : 350;
    const isNextMega = Boolean(nextForm && nextForm.isMega);
    const isNextSecret = Boolean(nextForm && nextForm.isSecret);
    const isNextSupreme = Boolean(nextForm && nextForm.isSupreme);
    const readyByLevel = Boolean(nextForm && !nextForm.gachaOnlyForm && state.level >= nextForm.reqLevel);
    return { line, curStage, displayStage, maxStage: line.length, curForm, nextForm, stoneCost, isNextMega, isNextSecret, isNextSupreme, readyByLevel };
  }

  function triggerEvolution(useStone = false) {
    if (evolvingNow || state.mode !== "pet") return;
    const info = getEvoInfo(state.activePetId);
    if (!info.nextForm) {
      toast("🌌 น้องอยู่ในร่างสูงสุดแล้ว!", "info");
      return;
    }
    if (info.nextForm.gachaOnlyForm) {
      toast(`👑 "${info.nextForm.name}" เป็นร่างเทพสูงสุดหายาก! ต้องสุ่มจากตู้ "👑 กาชาร่างเทพสูงสุด" เท่านั้น`, "warn");
      return;
    }

    const stoneLabel = info.isNextSecret
      ? "🌌 คริสตัลร่างลับ (Secret Crystal)"
      : info.isNextMega
      ? "🧬 หินเมก้า (Mega Stone)"
      : "💎 หินวิวัฒนาการ";
    if (!info.readyByLevel) {
      if (!useStone) {
        toast(`ต้องถึง Lv.${info.nextForm.reqLevel} ก่อน (หรือใช้ ${stoneLabel} -${info.stoneCost} ✧)`, "warn");
        return;
      }
      if (!spendDust(info.stoneCost, `${stoneLabel} → ${info.nextForm.name}`)) return;
    }

    evolvingNow = true;
    speechText = info.isNextSecret
      ? `🌌 SECRET AWAKENING!! ร่างลับมิธิคในตำนานกำลังตื่นขึ้นในตัว ${info.curForm.name}!!`
      : info.isNextMega
      ? `🧬 MEGA EVOLUTION!! พลังเมก้ากำลังตื่นขึ้นในตัว ${info.curForm.name}!!`
      : `✨ อะไรน่ะ!? ${info.curForm.name} กำลังจะวิวัฒนาการ!!`;
    playSfx("crit");
    renderPetRoom();

    const mover = document.getElementById("pet-mover-wrap");
    if (mover) {
      mover.classList.add(info.isNextSecret || info.isNextMega ? "is-mega-evolving" : "is-evolving");
    }

    setTimeout(() => {
      state.petEvoStages[state.activePetId] = info.nextForm.stage;
      state.petSelectedForm[state.activePetId] = info.nextForm.stage;
      saveState();
      evolvingNow = false;
      speechText = info.isNextSecret
        ? `🌌 ปลุกพลังร่างลับสำเร็จ!! จุติเป็น "${info.nextForm.name}" (${info.nextForm.title}) ระดับตำนาน!! 👑`
        : info.isNextMega
        ? `🧬 MEGA EVOLUTION สำเร็จ!! แปลงร่างเป็น "${info.nextForm.name}" (${info.nextForm.title}) สุดแกร่ง!! 🔥`
        : `🎉 ยินดีด้วย! วิวัฒนาการเป็น "${info.nextForm.name}" (${info.nextForm.title}) สำเร็จ! 🌟`;
      setPetAction("happy", 3000);
      playSfx("win");
      toast(
        `${info.isNextSecret ? "🌌 SECRET AWAKENING!" : info.isNextMega ? "🧬 MEGA EVOLVE!" : "✨ วิวัฒนาการสำเร็จ!"} ${info.curForm.name} → ${info.nextForm.name}`,
        "success"
      );
      syncScreenBuddyDom();
      renderPetRoom();
      const stageEl = document.getElementById("pet-avatar-stage");
      const burstIcons = info.isNextSecret
        ? ["🌌", "👑", "✨", "🔥", "💎", "⚡"]
        : info.isNextMega
        ? ["🧬", "🔥", "👑", "✨", "🌟", "💎"]
        : ["✨", "🌟", "👑", "💫"];
      for (let i = 0; i < (info.isNextSecret ? 14 : info.isNextMega ? 10 : 6); i++) {
        setTimeout(() => spawnHeartFloat(stageEl, burstIcons, 18 + Math.random() * 64), i * 75);
      }
    }, info.isNextSecret ? 2200 : info.isNextMega ? 2000 : 1650);
  }

  function getEvolutionInfo(level) {
    const curStage = state.mode === "pet" ? getDisplayFormStage(state.activePetId) : level >= 15 ? 4 : level >= 10 ? 3 : level >= 5 ? 2 : 1;
    const isSupDeity = curStage >= 5 && (SUPREME_DEITY_IDS.includes(state.activePetId) || state.activePetId === "pikachu");
    if (isSupDeity) return { stage: "supreme", label: "👑 ร่างเทพสูงสุด (SUPREME)", badge: "👑 SUPREME DEITY FORM" };
    if (curStage >= 5) return { stage: "secret", label: "🌌 ร่างลับมิธิค (SECRET)", badge: "🌌 SECRET MYTHIC FORM" };
    if (curStage === 4) return { stage: "mega", label: "🧬 ร่างเมก้า (MEGA)", badge: "🧬 MEGA EVOLUTION" };
    if (curStage === 3) return { stage: "royal", label: "👑 ร่าง 3 (Final)", badge: "STAGE 3 · FINAL" };
    if (curStage === 2) return { stage: "star", label: "✨ ร่าง 2 (Evolved)", badge: "STAGE 2 · EVOLVED" };
    return { stage: "baby", label: "🥚 ร่างต้น (Stage 1)", badge: "STAGE 1" };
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
          subtitle: `🌟 Hero Buddy · ${card.rarity} (${card.set || "Collection"})`,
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
    const evoInfo = getEvoInfo(petDef.id);
    return {
      name: state.customName || evoInfo.curForm.name,
      image: petDef.image,
      subtitle: `${petDef.icon} ${evoInfo.curForm.title} · ${petDef.passive}`,
      isPortrait: false
    };
  }

  function spawnHeartFloat(container, glyphs = ["💖", "✨", "💛", "🌟", "🐾"], xPct = null) {
    if (!container) return;
    const el = document.createElement("span");
    el.className = "pet-float-heart";
    el.textContent = glyphs[Math.floor(Math.random() * glyphs.length)];
    el.style.left = `${xPct !== null ? xPct : motion.x}%`;
    container.appendChild(el);
    setTimeout(() => el.remove(), 950);
  }

  function setPetAction(action, durationMs = 2000) {
    motion.action = action;
    motion.actionUntil = Date.now() + durationMs;
    syncPetDomPosition();
  }

  function commandWalkTo(targetPct) {
    const clamped = Math.max(14, Math.min(86, targetPct));
    motion.targetX = clamped;
    motion.facing = clamped >= motion.x ? 1 : -1;
    motion.action = "walk";
    motion.actionUntil = 0;
    motion.nextWanderAt = Date.now() + 5500;
    syncPetDomPosition();
  }

  function dropTreatAndChase(icon) {
    const treatX = motion.x > 50 ? 22 + Math.random() * 22 : 56 + Math.random() * 24;
    motion.treat = { x: Math.round(treatX), icon };
    motion.targetX = motion.treat.x;
    motion.facing = motion.targetX >= motion.x ? 1 : -1;
    motion.action = "walk";
    motion.actionUntil = 0;
    renderTreatDom();
  }

  function renderTreatDom() {
    const floor = document.getElementById("pet-avatar-stage");
    if (!floor) return;
    let treatEl = floor.querySelector(".pet-dropped-treat");
    if (!motion.treat) {
      if (treatEl) treatEl.remove();
      return;
    }
    if (!treatEl) {
      treatEl = document.createElement("span");
      treatEl.className = "pet-dropped-treat";
      floor.appendChild(treatEl);
    }
    treatEl.textContent = motion.treat.icon;
    treatEl.style.left = `${motion.treat.x}%`;
  }

  function syncPetDomPosition() {
    const mover = document.getElementById("pet-mover-wrap");
    if (!mover) return;
    mover.style.left = `${motion.x.toFixed(2)}%`;
    mover.dataset.action = motion.action;
    mover.dataset.facing = motion.facing < 0 ? "left" : "right";

    const zzz = mover.querySelector(".pet-zzz-float");
    if (zzz) zzz.hidden = motion.action !== "sleep";
  }

  function syncScreenBuddyDom() {
    if (!state.screenBuddyEnabled) {
      if (screenBuddy.el) {
        screenBuddy.el.remove();
        screenBuddy.el = null;
      }
      return;
    }

    const idMeta = getDisplayIdentity();
    const accMeta = ACCESSORIES.find((a) => a.id === state.activeAccessory) || ACCESSORIES[0];
    const useSvgRig = state.mode === "pet" && Boolean(window.MyHavenPetSvg?.renderPetSvg);

    if (!screenBuddy.el) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.id = "myhaven-screen-buddy";
      btn.className = "screen-buddy-widget";
      btn.title = "แตะเพื่อฝึกซ้อมน้อง!";
      btn.innerHTML = `<span class="sb-body"></span>`;
      btn.addEventListener("click", () => {
        state.mood = Math.min(100, state.mood + 4);
        state.totalPetsCount += 1;
        gainExp(4);
        playSfx("flip");
        btn.classList.remove("is-hop");
        void btn.offsetWidth;
        btn.classList.add("is-hop");
        const pop = document.createElement("span");
        pop.className = "sb-heart";
        pop.textContent = "💖";
        btn.appendChild(pop);
        setTimeout(() => pop.remove(), 800);
        const petDef = getActivePetDef();
        toast(`${petDef.icon} ${getDisplayIdentity().name}: "${petDef.lines[Math.floor(Math.random() * petDef.lines.length)]}"`, "info");
      });
      document.body.appendChild(btn);
      screenBuddy.el = btn;
    }

    const evoStage = getDisplayFormStage(state.activePetId);
    const shinyFlag = isPetShiny(state.activePetId);
    const rigKey = useSvgRig ? `svg:${state.activePetId}:${state.activeAccessory}:${evoStage}:${shinyFlag ? 1 : 0}` : `img:${idMeta.image}:${state.activeAccessory}`;
    if (screenBuddy.el.dataset.rigKey !== rigKey) {
      screenBuddy.el.dataset.rigKey = rigKey;
      screenBuddy.el.classList.toggle("is-svg-buddy", useSvgRig);
      const bodySpan = screenBuddy.el.querySelector(".sb-body");
      if (bodySpan) {
        bodySpan.innerHTML = useSvgRig
          ? window.MyHavenPetSvg.renderPetSvg(state.activePetId, state.activeAccessory, evoStage, shinyFlag)
          : `${accMeta.id !== "none" ? `<span class="sb-acc" aria-hidden="true">${accMeta.icon}</span>` : ""}<img src="${escapeHtml(idMeta.image)}" alt="MyHaven Buddy" />`;
      }
    }
    screenBuddy.el.style.left = `${screenBuddy.x.toFixed(2)}vw`;
    screenBuddy.el.dataset.facing = screenBuddy.facing < 0 ? "left" : "right";
    screenBuddy.el.dataset.action = screenBuddy.walking ? "walk" : "idle";
    screenBuddy.el.classList.toggle("is-walking", screenBuddy.walking);
  }

  function startMotionLoop() {
    if (motion.rafId) return;
    motion.lastFrame = performance.now();

    function step(now) {
      const dt = Math.min(0.05, (now - motion.lastFrame) / 1000);
      motion.lastFrame = now;
      const wall = Date.now();

      // 1. Room Pet motion (only when Hero Base tab is visible)
      const roomVisible = document.getElementById("view-pet-room")?.classList.contains("is-active");
      if (roomVisible && !document.hidden) {
        if (motion.action === "walk") {
          const diff = motion.targetX - motion.x;
          const speed = motion.treat ? 34 : 20; // % per second (runs faster for treats!)
          if (Math.abs(diff) <= speed * dt + 0.4) {
            motion.x = motion.targetX;
            if (motion.treat) {
              const eatenIcon = motion.treat.icon;
              motion.treat = null;
              renderTreatDom();
              setPetAction("eat", 1600);
              spawnHeartFloat(document.getElementById("pet-avatar-stage"), [eatenIcon, "✨", "💖"]);
              playSfx("streak");
            } else {
              motion.action = "idle";
              motion.nextWanderAt = wall + 2800 + Math.random() * 3200;
            }
          } else {
            motion.x += Math.sign(diff) * speed * dt;
            motion.facing = diff >= 0 ? 1 : -1;
          }
        } else if (motion.action === "happy" || motion.action === "eat" || motion.action === "sleep") {
          if (motion.actionUntil > 0 && wall >= motion.actionUntil) {
            motion.action = "idle";
            motion.nextWanderAt = wall + 2200 + Math.random() * 2600;
          }
        } else if (wall >= motion.nextWanderAt) {
          // Autonomous cozy behavior
          const roll = Math.random();
          if (roll < 0.72) {
            const nextX = 16 + Math.random() * 68;
            commandWalkTo(nextX);
          } else if (roll < 0.88) {
            setPetAction("happy", 1300);
          } else {
            setPetAction("sleep", 3600);
          }
          motion.nextWanderAt = wall + 4000 + Math.random() * 3500;
        }
        syncPetDomPosition();
      }

      // 2. Floating Screen Companion motion (across all tabs!)
      if (state.screenBuddyEnabled && !document.hidden) {
        if (screenBuddy.walking) {
          const diff = screenBuddy.targetX - screenBuddy.x;
          const spd = 4.2; // vw/sec
          if (Math.abs(diff) <= spd * dt + 0.15) {
            screenBuddy.x = screenBuddy.targetX;
            screenBuddy.walking = false;
            screenBuddy.nextMoveAt = wall + 3000 + Math.random() * 4500;
          } else {
            screenBuddy.x += Math.sign(diff) * spd * dt;
            screenBuddy.facing = diff >= 0 ? 1 : -1;
          }
        } else if (wall >= screenBuddy.nextMoveAt) {
          screenBuddy.targetX = 8 + Math.random() * 82;
          screenBuddy.facing = screenBuddy.targetX >= screenBuddy.x ? 1 : -1;
          screenBuddy.walking = true;
        }
        syncScreenBuddyDom();
      }

      motion.rafId = requestAnimationFrame(step);
    }

    motion.rafId = requestAnimationFrame(step);
  }

  function handlePetTap(e) {
    if (e) e.stopPropagation();
    applyStatDecay();
    state.mood = Math.min(100, state.mood + 6);
    state.totalPetsCount += 1;
    const petDef = getActivePetDef();
    speechText = petDef.lines[Math.floor(Math.random() * petDef.lines.length)];
    gainExp(5);
    playSfx("flip");
    setPetAction("happy", 1400);
    renderPetRoom();
    spawnHeartFloat(document.getElementById("pet-avatar-stage"));
  }

  function feedPet(tier) {
    applyStatDecay();
    const now = Date.now();
    if (tier === "free") {
      const cdLeft = Math.ceil((state.lastFreeSnackAt + 120000 - now) / 1000);
      if (cdLeft > 0) {
        toast(`บูสต์พลังฟรีพร้อมในอีก ${cdLeft} วินาที`, "info");
        return;
      }
      state.lastFreeSnackAt = now;
      state.hunger = Math.min(100, state.hunger + 20);
      state.mood = Math.min(100, state.mood + 5);
      speechText = "ง่ำๆ วิ่งไปงับบูสต์พลังฟรีแล้ว อร่อยจัง~ 🍪";
      gainExp(10);
      playSfx("flip");
      renderPetRoom();
      dropTreatAndChase("🍪");
      return;
    }

    if (tier === "premium") {
      if (!spendDust(15, "อาหารพรีเมียมให้น้อง")) return;
      state.hunger = Math.min(100, state.hunger + 48);
      state.mood = Math.min(100, state.mood + 15);
      speechText = "ว้าว! ซูชิพรีเมียมหอมมาก วิ่งไปกินเลย! 🍣✨";
      gainExp(30);
      playSfx("streak");
      renderPetRoom();
      dropTreatAndChase("🍣");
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
      dropTreatAndChase("🍰");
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
    speechText = "เย้! วิ่งเล่นด้วยกันสนุกจังเลย~ 🎾💖";
    gainExp(22);
    playSfx("streak");
    setPetAction("happy", 1800);
    renderPetRoom();
    dropTreatAndChase("🎾");
  }

  function restPet() {
    applyStatDecay();
    state.energy = Math.min(100, state.energy + 45);
    state.mood = Math.min(100, state.mood + 8);
    speechText = "คร่อกฟี้... งีบหลับสบายจัง พลังกลับมาเต็มแล้ว! 😴⚡";
    saveState();
    playSfx("guard");
    setPetAction("sleep", 5000);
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
    const evoMult = 1 + (getPetEvoStage(state.activePetId) - 1) * 0.15;
    const moodBonus = state.mood >= 80 ? 1.15 : 1.0;
    const shibaBonus = state.activePetId === "boba-shiba" ? 1.25 : 1.0;
    const critChance = state.activePetId === "star-fox" ? 0.35 : 0.14;
    const isCrit = Math.random() < critChance;

    const finalDust = Math.round(baseDust * levelMult * evoMult * moodBonus * shibaBonus * (isCrit ? 2 : 1));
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
    setPetAction("happy", 2200);
    playSfx("win");
    renderPetRoom();
  }

  function playSummonCinemaSfx(phase, tier) {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!window.__myhavenSummonAudioCtx) window.__myhavenSummonAudioCtx = new Ctx();
      const ctx = window.__myhavenSummonAudioCtx;
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      const now = ctx.currentTime;

      if (phase === "charge") {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(260, now);
        osc.frequency.exponentialRampToValueAtTime(tier === "supreme" ? 1120 : tier === "mythic" ? 880 : 660, now + 0.95);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.11, now + 0.75);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 1.0);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 1.02);
        return;
      }

      if (phase === "impact") {
        const notes =
          tier === "supreme"
            ? [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98]
            : tier === "mythic"
            ? [440, 554.37, 659.25, 880, 1108.73]
            : tier === "sr"
            ? [392, 493.88, 587.33, 783.99]
            : [392, 523.25, 659.25];
        notes.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = idx % 2 === 0 ? "triangle" : "sine";
          const t0 = now + idx * 0.055;
          osc.frequency.setValueAtTime(freq, t0);
          gain.gain.setValueAtTime(0.001, t0);
          gain.gain.linearRampToValueAtTime(0.12, t0 + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.55);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t0);
          osc.stop(t0 + 0.58);
        });
      }
    } catch {
      // ignore audio errors
    }
  }

  function triggerPetSummonCinema({ bannerTitle = "🎰 กาชาฮีโร่", isEgg = false, results = [] } = {}) {
    if (!results.length) return;
    const rankOrder = { SUPREME: 5, SECRET: 5, MYTHIC: 4, SSR: 4, SR: 3, R: 2 };
    let topRank = 2;
    results.forEach((r) => {
      const k = String(r.rarity || "R").toUpperCase();
      if ((rankOrder[k] || 2) > topRank) topRank = rankOrder[k] || 2;
    });
    const tier = topRank >= 5 ? "supreme" : topRank === 4 ? "mythic" : topRank === 3 ? "sr" : "r";
    const tierLabel =
      tier === "supreme"
        ? "👑✨ ULTRA JACKPOT — พลังระดับตำนานตื่นขึ้นแล้ว!!"
        : tier === "mythic"
        ? "🌟 GOLDEN SUMMON — แสงสีทองส่องสว่าง!!"
        : tier === "sr"
        ? "💜 VIOLET STARLIGHT — ดาวสีม่วงตกลงมา!"
        : "💠 STARLIGHT SUMMON";

    let ov = document.getElementById("pet-summon-cinema-overlay");
    if (!ov) {
      ov = document.createElement("div");
      ov.id = "pet-summon-cinema-overlay";
      ov.className = "pet-summon-cinema";
      document.body.appendChild(ov);
    }

    // Clear any pending timers from a previous roll
    if (ov._timers) {
      ov._timers.forEach((t) => clearTimeout(t));
    }
    ov._timers = [];

    const particlesHtml = Array.from({ length: 26 }, (_, i) => {
      const angle = (360 / 26) * i + (i % 3) * 5;
      const dist = 90 + (i % 5) * 42;
      const delay = (i % 4) * 35;
      const sym = i % 3 === 0 ? "✦" : i % 3 === 1 ? "★" : "•";
      return `<span class="psc-particle" style="--ang:${angle}deg;--dist:${dist}px;--dly:${delay}ms;">${sym}</span>`;
    }).join("");

    const cardsHtml = results
      .map((r, idx) => {
        const rLow = String(r.rarity || "R").toLowerCase();
        const isHigh = ["supreme", "secret", "mythic", "ssr"].includes(rLow);
        const artHtml =
          r.petId && window.MyHavenPetSvg?.renderPetSvg
            ? `<div class="psc-card-svg">${window.MyHavenPetSvg.renderPetSvg(r.petId, "none", r.stage || 1, Boolean(r.shiny))}</div>`
            : `<div class="psc-card-icon">${r.icon || "🎁"}</div>`;
        return `
          <div class="psc-reveal-card is-${rLow} ${isHigh ? "is-jackpot" : ""}" style="animation-delay:${idx * 110}ms;">
            ${isHigh ? `<div class="psc-card-rays" aria-hidden="true"></div>` : ""}
            <span class="psc-rarity-pill is-${rLow}">${escapeHtml(r.rarity || "R")}</span>
            ${r.isNew ? `<span class="psc-new-pill">NEW!</span>` : ""}
            ${artHtml}
            <strong class="psc-card-name">${escapeHtml(r.label || "")}</strong>
            ${r.sub ? `<small class="psc-card-sub">${escapeHtml(r.sub)}</small>` : ""}
          </div>
        `;
      })
      .join("");

    ov.className = `pet-summon-cinema is-open is-tier-${tier} is-phase-charge`;
    ov.innerHTML = `
      <div class="psc-backdrop-stars" aria-hidden="true"></div>
      <button type="button" class="psc-skip-btn" id="psc-skip-btn">⏭ ข้าม</button>

      <!-- Phase 1: Portal Charge & Falling Meteor / Egg -->
      <div class="psc-charge-stage">
        <div class="psc-portal-ring is-outer"></div>
        <div class="psc-portal-ring is-inner"></div>
        <div class="psc-meteor-trail"></div>
        <div class="psc-core-orb">${isEgg ? "🥚" : tier === "supreme" ? "👑" : tier === "mythic" ? "🌟" : "✦"}</div>
        <div class="psc-charge-caption">
          <strong>${escapeHtml(bannerTitle)}</strong>
          <span>${isEgg ? "กำลังฟักไข่ลึกลับ..." : "กำลังเปิดประตูอัญเชิญดวงดาว..."}</span>
        </div>
      </div>

      <!-- Phase 2: Flash & Particle Burst -->
      <div class="psc-flash-layer" aria-hidden="true"></div>
      <div class="psc-burst-ring" aria-hidden="true"></div>
      <div class="psc-particles-wrap" aria-hidden="true">${particlesHtml}</div>

      <!-- Phase 3: Grand Reveal Stage -->
      <div class="psc-reveal-stage">
        <div class="psc-reveal-head">
          <span class="psc-tier-kicker">${escapeHtml(tierLabel)}</span>
          <h2 class="psc-reveal-title">${escapeHtml(bannerTitle)}</h2>
        </div>
        <div class="psc-reveal-grid ${results.length === 1 ? "is-single" : "is-multi"}">
          ${cardsHtml}
        </div>
        <div class="psc-reveal-actions">
          <button type="button" class="btn-pill btn-gacha-gold" id="psc-close-btn">✨ รับรางวัลทั้งหมดเข้าคลัง!</button>
        </div>
      </div>
    `;

    playSummonCinemaSfx("charge", tier);

    let revealed = false;
    const goReveal = (instant = false) => {
      if (revealed) return;
      revealed = true;
      ov._timers.forEach((t) => clearTimeout(t));
      ov._timers = [];
      ov.classList.remove("is-phase-charge");
      ov.classList.add("is-phase-impact");
      playSummonCinemaSfx("impact", tier);

      if (instant) {
        ov.classList.add("is-phase-reveal");
      } else {
        const t2 = setTimeout(() => {
          ov.classList.add("is-phase-reveal");
        }, 280);
        ov._timers.push(t2);
      }
    };

    const t1 = setTimeout(() => goReveal(false), 1050);
    ov._timers.push(t1);

    const closeOverlay = () => {
      ov._timers.forEach((t) => clearTimeout(t));
      ov._timers = [];
      ov.classList.remove("is-open", "is-phase-charge", "is-phase-impact", "is-phase-reveal");
    };

    ov.querySelector("#psc-skip-btn")?.addEventListener("click", () => goReveal(true));
    ov.querySelector("#psc-close-btn")?.addEventListener("click", closeOverlay);
    ov.addEventListener("click", (e) => {
      if (e.target === ov && revealed) closeOverlay();
    });
  }

  function triggerMythicSummonOverlay(petId, formName, formTitle, isSupreme = false) {
    let ov = document.getElementById("pet-mythic-fx-overlay");
    if (!ov) {
      ov = document.createElement("div");
      ov.id = "pet-mythic-fx-overlay";
      ov.className = "pet-mythic-fx-overlay";
      document.body.appendChild(ov);
    }
    ov.classList.toggle("is-supreme-overlay", isSupreme);
    ov.innerHTML = `
      <div class="pet-mythic-fx-burst ${isSupreme ? "is-supreme-burst" : ""}">
        <div class="pet-mythic-rays" aria-hidden="true"></div>
        <span class="pet-mythic-kicker">${isSupreme ? "👑✨ SUPREME DEITY ASCENSION!! (ULTRA RARE 2.5%)" : "🌌 SECRET MYTHIC FORM UNLOCKED!!"}</span>
        <div class="pet-mythic-art">${window.MyHavenPetSvg?.renderPetSvg(petId, "none", 5, false) || ""}</div>
        <h2 class="pet-mythic-name">${escapeHtml(formName)}</h2>
        <p class="pet-mythic-sub">${escapeHtml(formTitle)}</p>
        <button type="button" class="btn-pill btn-gacha-gold" id="pet-mythic-fx-close">${isSupreme ? "👑 อัญเชิญเทพสูงสุดเข้าทีม!" : "✨ รับร่างพิเศษเข้าทีม!"}</button>
      </div>
    `;
    ov.classList.add("is-open");
    ov.querySelector("#pet-mythic-fx-close")?.addEventListener("click", () => {
      ov.classList.remove("is-open");
    });
    ov.addEventListener(
      "click",
      (e) => {
        if (e.target === ov) ov.classList.remove("is-open");
      },
      { once: true }
    );
  }

  function rollSupremeDeityGacha(count = 1) {
    const cost = count === 5 ? 680 : 150;
    if (!spendDust(cost, `👑 สุ่มตู้ร่างเทพสูงสุด ×${count}`)) return;

    const results = [];
    let wonSupreme = null;

    for (let i = 0; i < count; i++) {
      state.supremePity = (state.supremePity || 0) + 1;
      // Ultra-Rare 2.5% base rate, Hard Pity at 25 rolls!
      const hitSupreme = state.supremePity >= 25 || Math.random() < 0.025;

      if (hitSupreme) {
        state.supremePity = 0;
        const missing = SUPREME_DEITY_IDS.filter((id) => getPetEvoStage(id) < 5);
        const pickedId = missing.length > 0
          ? missing[Math.floor(Math.random() * missing.length)]
          : SUPREME_DEITY_IDS[Math.floor(Math.random() * SUPREME_DEITY_IDS.length)];

        if (!state.unlockedPets.includes(pickedId)) state.unlockedPets.push(pickedId);
        const line = window.MyHavenPetSvg?.getEvoLine?.(pickedId) || [];
        const f5 = line[4] || { name: "Supreme Deity", title: "👑 ร่างเทพสูงสุด" };

        if (getPetEvoStage(pickedId) < 5) {
          state.petEvoStages[pickedId] = 5;
          state.petSelectedForm[pickedId] = 5;
          state.mode = "pet";
          state.activePetId = pickedId;
          wonSupreme = { petId: pickedId, name: f5.name, title: f5.title };
          results.push({ rarity: "SUPREME", icon: "👑", label: `ร่างเทพสูงสุด ${f5.name}`, sub: f5.title, petId: pickedId, stage: 5, shiny: false, isNew: true });
        } else if (!state.shinyUnlocked[pickedId]) {
          state.shinyUnlocked[pickedId] = true;
          state.shinyActive[pickedId] = true;
          results.push({ rarity: "SUPREME", icon: "✨", label: `✨ SHINY ${f5.name}!!`, sub: "ร่างเทพสีพิเศษ", petId: pickedId, stage: 5, shiny: true, isNew: true });
        } else {
          gainExp(320);
          addDust(120, "", false);
          results.push({ rarity: "SUPREME", icon: "👑", label: `${f5.name}`, sub: "ซ้ำ → +320 EXP · +120✧", petId: pickedId, stage: 5, shiny: false });
        }
        continue;
      }

      const roll = Math.random();
      if (roll < 0.14) {
        // Consolation: Unlock a base Deity Pet if missing
        const missingDeity = SUPREME_DEITY_IDS.filter((id) => !state.unlockedPets.includes(id));
        if (missingDeity.length > 0) {
          const did = missingDeity[Math.floor(Math.random() * missingDeity.length)];
          state.unlockedPets.push(did);
          const def = CHIBI_PETS.find((p) => p.id === did);
          results.push({ rarity: "MYTHIC", icon: def?.icon || "👑", label: `ฮีโร่เทพ ${def?.name || did}`, sub: "ร่างต้น Stage 1", petId: did, stage: 1, shiny: false, isNew: true });
        } else {
          gainExp(140);
          addDust(75, "", false);
          results.push({ rarity: "SSR", icon: "💎", label: "ผลึกเทพ", sub: "+140 EXP · +75✧" });
        }
      } else if (roll < 0.5) {
        const gachaAccs = ACCESSORIES.filter((a) => a.gachaOnly);
        const missingAcc = gachaAccs.filter((a) => !state.ownedAccessories.includes(a.id));
        const acc = missingAcc.length > 0
          ? missingAcc[Math.floor(Math.random() * missingAcc.length)]
          : gachaAccs[Math.floor(Math.random() * gachaAccs.length)];
        if (!state.ownedAccessories.includes(acc.id)) {
          state.ownedAccessories.push(acc.id);
          results.push({ rarity: "SR", icon: acc.icon, label: `ของแต่ง: ${acc.label}`, sub: "ของแต่งหายากเฉพาะกาชา", isNew: true });
        } else {
          addDust(60, "", false);
          gainExp(70);
          results.push({ rarity: "SR", icon: "✨", label: "ผงศักดิ์สิทธิ์", sub: "+70 EXP · +60✧" });
        }
      } else {
        gainExp(110);
        addDust(55, "", false);
        results.push({ rarity: "R", icon: "🍬", label: "Divine Elixir Candy", sub: "+110 EXP · +55✧" });
      }
    }

    lastSupremeResults = results;
    saveState();
    if (wonSupreme) {
      speechText = `👑🔥 SUPREME ASCENSION!! สุ่มติดร่างเทพสูงสุด "${wonSupreme.name}" หายากสุดในจักรวาล!!`;
    }
    syncScreenBuddyDom();
    renderPetRoom();
    triggerPetSummonCinema({
      bannerTitle: `👑 กาชาร่างเทพสูงสุด ×${count}`,
      results
    });
  }

  function rollSecretFormGacha(count = 1) {
    const cost = count === 5 ? 400 : 90;
    if (!spendDust(cost, `🌌 สุ่มตู้กาชาร่างพิเศษ ×${count}`)) return;

    const results = [];
    let wonSecret = null;

    for (let i = 0; i < count; i++) {
      state.secretPity = (state.secretPity || 0) + 1;
      const hitSecret = state.secretPity >= 10 || Math.random() < 0.12;

      if (hitSecret) {
        state.secretPity = 0;
        const missing = SECRET_FORM_IDS.filter((id) => getPetEvoStage(id) < 5);
        const pickedId = missing.length > 0
          ? missing[Math.floor(Math.random() * missing.length)]
          : SECRET_FORM_IDS[Math.floor(Math.random() * SECRET_FORM_IDS.length)];

        if (!state.unlockedPets.includes(pickedId)) state.unlockedPets.push(pickedId);
        const line = window.MyHavenPetSvg?.getEvoLine?.(pickedId) || [];
        const f5 = line[4] || { name: "Secret Form", title: "🌌 ร่างลับมิธิค" };

        if (getPetEvoStage(pickedId) < 5) {
          state.petEvoStages[pickedId] = 5;
          state.petSelectedForm[pickedId] = 5;
          state.mode = "pet";
          state.activePetId = pickedId;
          wonSecret = { petId: pickedId, name: f5.name, title: f5.title };
          results.push({ rarity: "SECRET", icon: "🌌", label: `ร่างพิเศษ ${f5.name}`, sub: f5.title, petId: pickedId, stage: 5, shiny: false, isNew: true });
        } else if (!state.shinyUnlocked[pickedId]) {
          state.shinyUnlocked[pickedId] = true;
          state.shinyActive[pickedId] = true;
          results.push({ rarity: "SECRET", icon: "✨", label: `✨ SHINY ${f5.name}!`, sub: "ร่างลับสีพิเศษ", petId: pickedId, stage: 5, shiny: true, isNew: true });
        } else {
          gainExp(200);
          addDust(70, "", false);
          results.push({ rarity: "SECRET", icon: "🌌", label: `${f5.name}`, sub: "ซ้ำ → +200 EXP · +70✧", petId: pickedId, stage: 5, shiny: false });
        }
        continue;
      }

      const roll = Math.random();
      if (roll < 0.35) {
        // Instant +1 Evolution Crystal for active pet (up to Stage 4)
        const curId = state.activePetId;
        const curStage = getPetEvoStage(curId);
        if (curStage < 4) {
          state.petEvoStages[curId] = curStage + 1;
          results.push({ rarity: "SSR", icon: "💎", label: "คริสตัลวิวัฒนาการ", sub: `อัปเป็น Stage ${curStage + 1}` });
        } else {
          gainExp(100);
          addDust(45, "", false);
          results.push({ rarity: "SSR", icon: "💎", label: "คริสตัลพลัง", sub: "+100 EXP · +45✧" });
        }
      } else if (roll < 0.65) {
        // Shiny Essence
        const nonShiny = state.unlockedPets.filter((id) => !state.shinyUnlocked[id]);
        if (nonShiny.length > 0) {
          const tid = nonShiny[Math.floor(Math.random() * nonShiny.length)];
          state.shinyUnlocked[tid] = true;
          state.shinyActive[tid] = true;
          results.push({ rarity: "SR", icon: "✨", label: `Shiny ${tid}!`, sub: "ปลดล็อกสีพิเศษ", petId: tid, stage: getPetEvoStage(tid), shiny: true, isNew: true });
        } else {
          addDust(50, "", false);
          gainExp(60);
          results.push({ rarity: "SR", icon: "✨", label: "ผงออร่า Shiny", sub: "+60 EXP · +50✧" });
        }
      } else {
        gainExp(80);
        addDust(40, "", false);
        results.push({ rarity: "R", icon: "🍬", label: "Super Mythic Candy", sub: "+80 EXP · +40✧" });
      }
    }

    lastSecretResults = results;
    saveState();
    if (wonSecret) {
      speechText = `🌌✨ สุ่มติดร่างลับพิเศษ "${wonSecret.name}"!! เอฟเฟกต์อลังการสุดๆ!!`;
    }
    syncScreenBuddyDom();
    renderPetRoom();
    triggerPetSummonCinema({
      bannerTitle: `🌌 กาชาร่างลับพิเศษ ×${count}`,
      results
    });
  }

  function rollDivinePetGacha(count = 1) {
    const cost = count === 5 ? 270 : 60;
    if (!spendDust(cost, `🏛️ สุ่มกาชาฮีโร่เทพ ×${count}`)) return;

    const deities = CHIBI_PETS.filter((p) => p.isDeity && !p.adminOnly && !p.bossOnly && !p.animeBanner);
    const gachaAccs = ACCESSORIES.filter((a) => a.gachaOnly);
    const gachaRooms = ROOM_THEMES.filter((r) => r.gachaOnly);
    const results = [];
    let gotDeity = false;

    for (let i = 0; i < count; i++) {
      state.divinePity = (state.divinePity || 0) + 1;
      const hitDeity = state.divinePity >= 15 || Math.random() < 0.1;

      if (hitDeity) {
        state.divinePity = 0;
        gotDeity = true;
        const missingDeities = deities.filter((d) => !state.unlockedPets.includes(d.id));
        const picked = missingDeities.length > 0
          ? missingDeities[Math.floor(Math.random() * missingDeities.length)]
          : deities[Math.floor(Math.random() * deities.length)];

        if (!state.unlockedPets.includes(picked.id)) {
          state.unlockedPets.push(picked.id);
          state.mode = "pet";
          state.activePetId = picked.id;
          results.push({ rarity: "MYTHIC", icon: picked.icon, label: `👑 ${picked.name}`, sub: "ฮีโร่เทพระดับ MYTHIC!", petId: picked.id, stage: 1, shiny: false, isNew: true });
        } else if (!state.shinyUnlocked[picked.id]) {
          state.shinyUnlocked[picked.id] = true;
          state.shinyActive[picked.id] = true;
          results.push({ rarity: "MYTHIC", icon: "✨", label: `✨ SHINY ${picked.name}!`, sub: "ฮีโร่เทพสีพิเศษ!", petId: picked.id, stage: getPetEvoStage(picked.id), shiny: true, isNew: true });
        } else {
          gainExp(140);
          addDust(45, "", false);
          results.push({ rarity: "MYTHIC", icon: picked.icon, label: `${picked.name}`, sub: "ซ้ำ → +140 EXP · +45✧", petId: picked.id, stage: 1, shiny: false });
        }
        continue;
      }

      const roll = Math.random();
      if (roll < 0.52) {
        // Exclusive Accessory!
        const missingAcc = gachaAccs.filter((a) => !state.ownedAccessories.includes(a.id));
        const acc = missingAcc.length > 0
          ? missingAcc[Math.floor(Math.random() * missingAcc.length)]
          : gachaAccs[Math.floor(Math.random() * gachaAccs.length)];
        if (!state.ownedAccessories.includes(acc.id)) {
          state.ownedAccessories.push(acc.id);
          state.activeAccessory = acc.id;
          results.push({ rarity: acc.rarity || "SR", icon: acc.icon, label: `ของแต่ง: ${acc.label}`, sub: "สวมใส่ได้ทันที!", isNew: true });
        } else {
          addDust(25, "", false);
          gainExp(20);
          results.push({ rarity: acc.rarity || "R", icon: acc.icon, label: `${acc.label}`, sub: "ซ้ำ → +25✧ · +20 EXP" });
        }
      } else if (roll < 0.8) {
        // Exclusive Room Theme!
        const missingRooms = gachaRooms.filter((r) => !state.ownedRooms.includes(r.id));
        const rm = missingRooms.length > 0
          ? missingRooms[Math.floor(Math.random() * missingRooms.length)]
          : gachaRooms[Math.floor(Math.random() * gachaRooms.length)];
        if (!state.ownedRooms.includes(rm.id)) {
          state.ownedRooms.push(rm.id);
          state.activeRoom = rm.id;
          results.push({ rarity: rm.rarity || "SR", icon: "🏛️", label: `ธีมห้อง: ${rm.label}`, sub: "ธีมวิหารเทพสุดแรร์!", isNew: true });
        } else {
          addDust(25, "", false);
          gainExp(20);
          results.push({ rarity: "R", icon: "🏛️", label: `${rm.label}`, sub: "ซ้ำ → +25✧ · +20 EXP" });
        }
      } else {
        gainExp(45);
        addDust(30, "", false);
        results.push({ rarity: "R", icon: "🍬", label: "Rare Candy", sub: "+45 EXP · +30✧" });
      }
    }

    lastDivineResults = results;
    saveState();
    if (gotDeity) {
      speechText = "👑✨ สุ่มติดฮีโร่เทพระดับ MYTHIC!! ยินดีด้วยสุดๆ เลย!!";
    }
    syncScreenBuddyDom();
    renderPetRoom();
    triggerPetSummonCinema({
      bannerTitle: `🏛️ กาชาฮีโร่เทพ ×${count}`,
      results
    });
  }

  function rollAnimeBannerGacha(bannerId, count = 1) {
    const banner = ANIME_BANNERS.find((b) => b.id === bannerId);
    if (!banner) return;
    const cost = count === 5 ? banner.cost5 : banner.cost1;
    if (!spendDust(cost, `${banner.title} ×${count}`)) return;

    if (!state.animePity || typeof state.animePity !== "object") state.animePity = {};
    const bannerAccs = ACCESSORIES.filter((a) => a.animeBanner === bannerId);
    const poolPetIds = Array.isArray(banner.petIds) && banner.petIds.length ? banner.petIds : [banner.petId];
    const hitRate = poolPetIds.length > 1 ? 0.12 : 0.1;
    const results = [];

    for (let i = 0; i < count; i++) {
      state.animePity[bannerId] = (state.animePity[bannerId] || 0) + 1;
      const hitChar = state.animePity[bannerId] >= banner.pityMax || Math.random() < hitRate;

      if (hitChar) {
        state.animePity[bannerId] = 0;
        const missingIds = poolPetIds.filter((pid) => !state.unlockedPets.includes(pid));
        const pickedId = missingIds.length
          ? missingIds[Math.floor(Math.random() * missingIds.length)]
          : poolPetIds[Math.floor(Math.random() * poolPetIds.length)];
        const petDef = CHIBI_PETS.find((p) => p.id === pickedId);
        const line = window.MyHavenPetSvg?.getEvoLine?.(pickedId) || [];

        if (!state.unlockedPets.includes(pickedId)) {
          state.unlockedPets.push(pickedId);
          state.petEvoStages[pickedId] = 1;
          state.petSelectedForm[pickedId] = 1;
          state.mode = "pet";
          state.activePetId = pickedId;
          results.push({
            rarity: "SUPREME",
            icon: petDef?.icon || "⭐",
            label: `${petDef?.name || pickedId}`,
            sub: "ตัวพิเศษประจำตู้! (NEW!)",
            petId: pickedId,
            stage: 1,
            shiny: false,
            isNew: true
          });
        } else if (getPetEvoStage(pickedId) < (line.length || 5)) {
          const nextS = getPetEvoStage(pickedId) + 1;
          state.petEvoStages[pickedId] = nextS;
          state.petSelectedForm[pickedId] = nextS;
          const nextForm = line[nextS - 1] || { name: petDef?.name };
          results.push({
            rarity: "SUPREME",
            icon: "🧬",
            label: `${nextForm.name}`,
            sub: `อัปเกรดร่าง Stage ${nextS} อัตโนมัติ!`,
            petId: pickedId,
            stage: nextS,
            shiny: false,
            isNew: true
          });
        } else if (!state.shinyUnlocked[pickedId]) {
          state.shinyUnlocked[pickedId] = true;
          state.shinyActive[pickedId] = true;
          results.push({
            rarity: "SUPREME",
            icon: "✨",
            label: `✨ SHINY ${petDef?.name}!`,
            sub: "ปลดล็อกร่างสีพิเศษ!",
            petId: pickedId,
            stage: 5,
            shiny: true,
            isNew: true
          });
        } else {
          gainExp(220);
          addDust(80, "", false);
          results.push({
            rarity: "SUPREME",
            icon: petDef?.icon || "⭐",
            label: `${petDef?.name}`,
            sub: "ซ้ำเต็มแล้ว → +220 EXP · +80 ✧",
            petId: pickedId,
            stage: 5,
            shiny: isPetShiny(pickedId)
          });
        }
        continue;
      }

      const roll = Math.random();
      if (roll < 0.55 && bannerAccs.length > 0) {
        const missing = bannerAccs.filter((a) => !state.ownedAccessories.includes(a.id));
        const acc = missing.length > 0
          ? missing[Math.floor(Math.random() * missing.length)]
          : bannerAccs[Math.floor(Math.random() * bannerAccs.length)];
        if (!state.ownedAccessories.includes(acc.id)) {
          state.ownedAccessories.push(acc.id);
          state.activeAccessory = acc.id;
          results.push({ rarity: acc.rarity || "SR", icon: acc.icon, label: `ของพิเศษ: ${acc.label}`, sub: "สวมใส่ได้ทุกตัว!", isNew: true });
        } else {
          addDust(35, "", false);
          gainExp(35);
          results.push({ rarity: acc.rarity || "SR", icon: acc.icon, label: `${acc.label}`, sub: "ซ้ำ → +35 ✧ · +35 EXP" });
        }
      } else {
        gainExp(70);
        addDust(35, "", false);
        results.push({ rarity: "R", icon: "🍬", label: "Anime Training Candy", sub: "+70 Hero EXP · +35 ✧" });
      }
    }

    saveState();
    syncScreenBuddyDom();
    renderPetRoom();
    triggerPetSummonCinema({
      bannerTitle: `${banner.title} ×${count}`,
      results
    });
  }

  function grantAdminPet(petId = "pikachu", evoStage = 1, makeShiny = false) {
    const def = CHIBI_PETS.find((p) => p.id === petId);
    if (!def) return false;
    if (!state.unlockedPets.includes(petId)) {
      state.unlockedPets.push(petId);
    }
    const line = window.MyHavenPetSvg?.getEvoLine?.(petId) || [];
    const safeStage = Math.max(1, Math.min(line.length || 5, Number(evoStage) || 1));
    const cur = getPetEvoStage(petId);
    if (safeStage > cur) {
      state.petEvoStages[petId] = safeStage;
    }
    state.petSelectedForm[petId] = safeStage;
    if (makeShiny) {
      state.shinyUnlocked[petId] = true;
      state.shinyActive[petId] = true;
    }
    state.mode = "pet";
    state.activePetId = petId;
    saveState();
    playSfx("win");
    const form = line[safeStage - 1] || { name: def.name, title: "⚡ ฮีโร่พิเศษจากแอดมิน" };
    speechText = `⚡ ปิก้าจู!! ได้รับฮีโร่พิเศษ "${form.name}" จากแอดมินแล้ว!`;
    triggerMythicSummonOverlay(petId, form.name, form.title, safeStage >= 5);
    syncScreenBuddyDom();
    renderPetRoom();
    return true;
  }

  function unlockBossPet(petId) {
    const def = CHIBI_PETS.find((p) => p.id === petId);
    if (!def) return false;
    const isNew = !state.unlockedPets.includes(petId);
    if (isNew) {
      state.unlockedPets.push(petId);
      state.petEvoStages[petId] = 1;
      state.petSelectedForm[petId] = 1;
    }

    // Also unlock the Boss's signature wearable accessory!
    const sigAccId = BOSS_ACCESSORY_MAP[petId];
    const sigAcc = sigAccId ? ACCESSORIES.find((a) => a.id === sigAccId) : null;
    let accUnlockedNow = false;
    if (sigAcc && !state.ownedAccessories.includes(sigAcc.id)) {
      state.ownedAccessories.push(sigAcc.id);
      accUnlockedNow = true;
    }

    state.mode = "pet";
    state.activePetId = petId;
    saveState();
    playSfx("win");
    const line = window.MyHavenPetSvg?.getEvoLine?.(petId) || [];
    const form = line[0] || { name: def.name, title: "👹 บอสโปเกมอน" };
    const accNote = sigAcc ? ` + ของแต่งประจำตัว ${sigAcc.icon} ${sigAcc.label}` : "";
    speechText = `👹🎉 จับบอส "${form.name}" สำเร็จ!${accNote}`;
    if (accUnlockedNow && sigAcc) {
      toast(`🎁 ได้รับของแต่งประจำตัวบอส: ${sigAcc.icon} ${sigAcc.label}! (สวมใส่ได้ทุกตัวในฐานทัพฮีโร่)`, "success");
    }
    if (isNew || accUnlockedNow) {
      triggerMythicSummonOverlay(petId, `${form.name} (CAPTURED!)`, `👹 ปลดล็อกบอสมาเล่นได้แล้ว${accNote}!`, true);
    }
    syncScreenBuddyDom();
    renderPetRoom();
    return isNew;
  }

  function selectOrUnlockPet(petId) {
    const def = CHIBI_PETS.find((p) => p.id === petId);
    if (!def) return;
    if (!state.unlockedPets.includes(petId)) {
      if (def.bossOnly) {
        toast(`👹 ${def.name} เป็นบอสโปเกมอน! ต้องไปตีชนะใน "⚔️ Hero Battle → 👹 Boss Raid" เพื่อจับมาเล่น`, "warn");
        return;
      }
      if (def.animeBanner) {
        const bn = ANIME_BANNERS.find((b) => b.id === def.animeBanner);
        toast(`🎰 ${def.name} ต้องสุ่มจาก "${bn?.title || "ตู้พิเศษ"}" ในหน้า กาชาฮีโร่ & ร่างพิเศษ!`, "warn");
        return;
      }
      if (def.adminOnly) {
        toast(`⚡ ${def.name} เป็นฮีโร่พิเศษ Exclusive! ต้องให้แอดมินแจกจากหน้า Admin เท่านั้น`, "warn");
        return;
      }
      if (def.gachaOnly) {
        toast(`👑 ${def.name} เป็นฮีโร่เทพหายาก! ต้องสุ่มจาก "🏛️ ตู้กาชาฮีโร่เทพ" ด้านบนเท่านั้น`, "warn");
        return;
      }
      if (!spendDust(def.unlockCost, `ปลดล็อกน้อง ${def.name}`)) return;
      state.unlockedPets.push(petId);
      toast(`🎉 ปลดล็อก ${def.icon} ${def.name} เข้าห้องแล้ว!`, "success");
      playSfx("win");
    }
    state.mode = "pet";
    state.activePetId = petId;
    speechText = def.lines[0];
    saveState();
    setPetAction("happy", 1400);
    syncScreenBuddyDom();
    renderPetRoom();
  }

  function selectCardBuddy(cardId) {
    state.mode = "card";
    state.buddyCardId = cardId;
    showBuddyPicker = false;
    speechText = "🌟 เปลี่ยนมาเป็น Hero Buddy ประจำห้องแล้ว! ฝึกซ้อมและวิ่งตามได้เหมือนเดิมเลยนะ~";
    saveState();
    playSfx("win");
    setPetAction("happy", 1500);
    syncScreenBuddyDom();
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
        syncScreenBuddyDom();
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
      if (acc.bossOnly) {
        toast(`👹 "${acc.label}" เป็นของแต่งประจำตัวบอส ${acc.bossName}! ต้องตีชนะใน Boss Raid ก่อน`, "warn");
        return;
      }
      if (acc.animeBanner) {
        const bn = ANIME_BANNERS.find((b) => b.id === acc.animeBanner);
        toast(`🎰 "${acc.label}" เป็นของพิเศษจาก "${bn?.title || "ตู้พิเศษ"}"! ไปสุ่มในหน้ากาชาฮีโร่ได้เลย`, "warn");
        return;
      }
      if (acc.gachaOnly) {
        toast(`✨ "${acc.label}" เป็นของแต่งเฉพาะตู้กาชาฮีโร่เทพ! ลองสุ่มตู้ด้านบนได้เลย`, "warn");
        return;
      }
      if (!spendDust(acc.cost, `ซื้อเครื่องประดับ ${acc.label}`)) return;
      state.ownedAccessories.push(accId);
      toast(`✨ ซื้อ ${acc.icon} ${acc.label} ให้น้องแล้ว!`, "success");
      playSfx("win");
    }
    state.activeAccessory = accId;
    saveState();
    syncScreenBuddyDom();
    renderPetRoom();
  }

  function buyOrEquipRoom(roomId) {
    const rm = ROOM_THEMES.find((r) => r.id === roomId);
    if (!rm) return;
    if (!state.ownedRooms.includes(roomId)) {
      if (rm.gachaOnly) {
        toast(`🏛️ "${rm.label}" เป็นธีมห้องเฉพาะตู้กาชาฮีโร่เทพ! ลองสุ่มตู้ด้านบนได้เลย`, "warn");
        return;
      }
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

  function openPetBannerDetailsModal(bannerKey) {
    let backdrop = document.getElementById("pet-banner-details-backdrop");
    if (!backdrop) {
      backdrop = document.createElement("div");
      backdrop.id = "pet-banner-details-backdrop";
      backdrop.className = "modal-backdrop";
      document.body.appendChild(backdrop);
    }

    const gachaAccs = ACCESSORIES.filter((a) => a.gachaOnly);
    const gachaRooms = ROOM_THEMES.filter((r) => r.gachaOnly);
    const deities = CHIBI_PETS.filter((p) => p.isDeity && !p.adminOnly && !p.bossOnly && !p.animeBanner);
    const normalEggPets = CHIBI_PETS.filter((p) => !p.gachaOnly && !p.adminOnly && !p.bossOnly && !p.animeBanner);

    let title = "";
    let badge = "";
    let desc = "";
    let tiers = [];

    const animeBn = ANIME_BANNERS.find((b) => b.id === bannerKey);
    if (animeBn) {
      const poolPetIds = Array.isArray(animeBn.petIds) && animeBn.petIds.length ? animeBn.petIds : [animeBn.petId];
      const bnAccs = ACCESSORIES.filter((a) => a.animeBanner === animeBn.id);
      const curPity = (state.animePity && state.animePity[animeBn.id]) || 0;
      const topPct = poolPetIds.length > 1 ? 12 : 10;
      badge = animeBn.badge;
      title = animeBn.title;
      desc = `ค่าสุ่ม ${animeBn.cost1} ✧ / ครั้ง (5× = ${animeBn.cost5} ✧) · การันตีตัวละครประจำตู้ทุก ${animeBn.pityMax} ครั้ง (Pity ปัจจุบัน ${curPity}/${animeBn.pityMax}) · ถ้าสุ่มซ้ำจะอัปร่างวิวัฒนาการให้อัตโนมัติ!`;
      tiers = [
        {
          name: `👑 ตัวละครพิเศษประจำตู้ (${poolPetIds.length} ตัว)`,
          rate: `${topPct}.0% (การันตีที่โรล ${animeBn.pityMax})`,
          cls: "is-supreme",
          items: poolPetIds.map((pid) => {
            const pDef = CHIBI_PETS.find((p) => p.id === pid);
            const ln = window.MyHavenPetSvg?.getEvoLine?.(pid) || [];
            const f5 = ln[4] || { name: pDef?.name || pid };
            return {
              svg: window.MyHavenPetSvg?.renderPetSvg(pid, "none", 1, false) || "",
              name: `${pDef?.icon || "⭐"} ${pDef?.name || pid}`,
              sub: `อัปได้ถึง 👑 ${f5.name}`,
              rate: `${(topPct / poolPetIds.length).toFixed(1)}%`,
              owned: state.unlockedPets.includes(pid)
            };
          })
        },
        {
          name: "🎀 ของแต่งพิเศษจากในเรื่อง (สวมใส่ได้ทุกตัว!)",
          rate: `${((100 - topPct) * 0.55).toFixed(2)}%`,
          cls: "is-sr",
          items: bnAccs.map((a) => ({
            icon: a.icon,
            name: a.label,
            sub: `ระดับ ${a.rarity || "SR"}`,
            rate: `${(((100 - topPct) * 0.55) / Math.max(1, bnAccs.length)).toFixed(2)}%`,
            owned: state.ownedAccessories.includes(a.id)
          }))
        },
        {
          name: "🍬 Special Training Candy",
          rate: `${((100 - topPct) * 0.45).toFixed(2)}%`,
          cls: "is-r",
          items: [{ icon: "🍬", name: "Special Training Candy", sub: "+70 Hero EXP · +35 ✧ คืนทุน", rate: `${((100 - topPct) * 0.45).toFixed(2)}%`, hideOwned: true }]
        }
      ];
    } else if (bannerKey === "supreme") {
      badge = "👑 ULTRA RARE 2.5%";
      title = "ตู้กาชาร่างเทพสูงสุด (Supreme Deity Ascension)";
      desc = "ค่าสุ่ม 150 ✧ / ครั้ง (5× = 680 ✧) · การันตีร่างเทพสูงสุด (Stage 5) ทุก 25 ครั้ง (Pity ปัจจุบัน " + (state.supremePity || 0) + "/25)";
      tiers = [
        {
          name: "👑 ร่างเทพสูงสุด (Stage 5 Exclusive)",
          rate: "2.5% (การันตีที่โรล 25)",
          cls: "is-supreme",
          items: SUPREME_DEITY_IDS.map((pid) => {
            const line = window.MyHavenPetSvg?.getEvoLine?.(pid) || [];
            const f5 = line[4] || { name: pid, title: "👑 เทพสูงสุด" };
            return {
              svg: window.MyHavenPetSvg?.renderPetSvg(pid, "none", 5, false) || "",
              name: f5.name,
              sub: f5.title,
              rate: "0.625%",
              owned: getPetEvoStage(pid) >= 5
            };
          })
        },
        {
          name: "🏛️ ฮีโร่เทพร่างต้น (หรือ ผลึกเทพ +140 EXP · +75✧)",
          rate: "13.65%",
          cls: "is-mythic",
          items: deities.map((p) => ({
            svg: window.MyHavenPetSvg?.renderPetSvg(p.id, "none", 1, false) || "",
            name: p.name,
            sub: "ฮีโร่เทพ Stage 1",
            rate: "3.41%",
            owned: state.unlockedPets.includes(p.id)
          }))
        },
        {
          name: "🎀 ของแต่งหายากเฉพาะกาชา",
          rate: "35.10%",
          cls: "is-sr",
          items: gachaAccs.map((a) => ({
            icon: a.icon,
            name: a.label,
            sub: `ระดับ ${a.rarity || "SR"}`,
            rate: `${(35.1 / gachaAccs.length).toFixed(2)}%`,
            owned: state.ownedAccessories.includes(a.id)
          }))
        },
        {
          name: "🍬 Divine Elixir Candy",
          rate: "48.75%",
          cls: "is-r",
          items: [{ icon: "🍬", name: "Divine Elixir Candy", sub: "+110 EXP · +55 ✧ คืนทุน", rate: "48.75%", owned: false, hideOwned: true }]
        }
      ];
    } else if (bannerKey === "secret") {
      badge = "🌌 LIMITED MYTHIC";
      title = "ตู้กาชาร่างลับพิเศษ (Secret Mythic Form)";
      desc = "ค่าสุ่ม 90 ✧ / ครั้ง (5× = 400 ✧) · การันตีร่างลับ Stage 5 ทุก 10 ครั้ง (Pity ปัจจุบัน " + (state.secretPity || 0) + "/10)";
      tiers = [
        {
          name: "🌌 ร่างลับพิเศษ (Stage 5 Mythic Form)",
          rate: "12.0% (การันตีที่โรล 10)",
          cls: "is-supreme",
          items: SECRET_FORM_IDS.map((pid) => {
            const line = window.MyHavenPetSvg?.getEvoLine?.(pid) || [];
            const f5 = line[4] || { name: pid, title: "🌌 ร่างลับ" };
            return {
              svg: window.MyHavenPetSvg?.renderPetSvg(pid, "none", 5, false) || "",
              name: f5.name,
              sub: f5.title,
              rate: "3.00%",
              owned: getPetEvoStage(pid) >= 5
            };
          })
        },
        {
          name: "💎 คริสตัลวิวัฒนาการ (+1 Stage ถึง Stage 4)",
          rate: "30.80%",
          cls: "is-mythic",
          items: [{ icon: "💎", name: "คริสตัลวิวัฒนาการ", sub: "อัปขั้นฮีโร่ที่เลือกทันที (+100 EXP · +45✧ ถ้าเต็ม)", rate: "30.80%", hideOwned: true }]
        },
        {
          name: "✨ ผงออร่า Shiny",
          rate: "26.40%",
          cls: "is-sr",
          items: [{ icon: "✨", name: "Shiny Essence", sub: "ปลดล็อกสีพิเศษ Shiny (+8% สเตตัส) ให้ฮีโร่ที่ยังไม่มี", rate: "26.40%", hideOwned: true }]
        },
        {
          name: "🍬 Super Mythic Candy",
          rate: "30.80%",
          cls: "is-r",
          items: [{ icon: "🍬", name: "Super Mythic Candy", sub: "+80 EXP · +40 ✧ คืนทุน", rate: "30.80%", hideOwned: true }]
        }
      ];
    } else if (bannerKey === "divine") {
      badge = "🏛️ DIVINE PET GACHA";
      title = "ตู้กาชาฮีโร่เทพ & ของแต่งหายาก";
      desc = "ค่าสุ่ม 60 ✧ / ครั้ง (5× = 270 ✧) · การันตีฮีโร่เทพทุก 15 ครั้ง (Pity ปัจจุบัน " + (state.divinePity || 0) + "/15)";
      tiers = [
        {
          name: "👑 ฮีโร่เทพ MYTHIC (4 ตัวประจำตู้)",
          rate: "10.0% (การันตีที่โรล 15)",
          cls: "is-supreme",
          items: deities.map((p) => ({
            svg: window.MyHavenPetSvg?.renderPetSvg(p.id, "none", 1, false) || "",
            name: p.name,
            sub: "ฮีโร่เทพหายาก (ถ้าซ้ำได้ Shiny!)",
            rate: "2.50%",
            owned: state.unlockedPets.includes(p.id)
          }))
        },
        {
          name: "🎀 ของแต่งสวมตัวสุดแรร์เฉพาะกาชา",
          rate: "46.80%",
          cls: "is-sr",
          items: gachaAccs.map((a) => ({
            icon: a.icon,
            name: a.label,
            sub: `ระดับ ${a.rarity || "SR"}`,
            rate: `${(46.8 / gachaAccs.length).toFixed(2)}%`,
            owned: state.ownedAccessories.includes(a.id)
          }))
        },
        {
          name: "🏛️ ธีมห้องวิหารเทพเฉพาะกาชา",
          rate: "25.20%",
          cls: "is-mythic",
          items: gachaRooms.map((r) => ({
            icon: "🏛️",
            name: r.label,
            sub: `ธีมห้องระดับ ${r.rarity || "SR"}`,
            rate: `${(25.2 / gachaRooms.length).toFixed(2)}%`,
            owned: state.ownedRooms.includes(r.id)
          }))
        },
        {
          name: "🍬 Rare Candy",
          rate: "18.00%",
          cls: "is-r",
          items: [{ icon: "🍬", name: "Rare Candy", sub: "+45 EXP · +30 ✧ คืนทุน", rate: "18.00%", hideOwned: true }]
        }
      ];
    } else {
      badge = "🥚 MYSTERY EGG";
      title = "ตู้ฟักไข่ฮีโร่ลึกลับ & ✨ ร่าง Shiny";
      desc = "ค่าฟัก 50 ✧ / ฟอง · ลุ้นปลดฮีโร่ทั่วไปที่ยังไม่มี + โอกาสติดร่างสีพิเศษ ✨ Shiny (+8% สเตตัส)!";
      tiers = [
        {
          name: "🐾 ฮีโร่ทั่วไปที่ฟักได้ (โอกาสติด ✨ Shiny 18%)",
          rate: "60.0% (เมื่อยังมีตัวที่ยังไม่ปลด)",
          cls: "is-mythic",
          items: normalEggPets.map((p) => ({
            svg: window.MyHavenPetSvg?.renderPetSvg(p.id, "none", 1, !!state.shinyUnlocked?.[p.id]) || "",
            name: `${p.icon} ${p.name}`,
            sub: state.shinyUnlocked?.[p.id] ? "✨ มี Shiny แล้ว" : "ลุ้นร่าง Shiny 18%",
            rate: `${(60 / Math.max(1, normalEggPets.length)).toFixed(1)}%`,
            owned: state.unlockedPets.includes(p.id)
          }))
        },
        {
          name: "✨ ปลดล็อกร่าง Shiny ให้ฮีโร่ที่มีอยู่แล้ว",
          rate: "18.0% (เพิ่มเป็น 35% เมื่อมีครบทุกตัว)",
          cls: "is-supreme",
          items: [{ icon: "✨", name: "Shiny Awakening", sub: "สุ่มปลดสีพิเศษ +8% สเตตัสให้ฮีโร่ในคลัง", rate: "18–35%", hideOwned: true }]
        },
        {
          name: "🍬 ขนมไข่ลึกลับ (EXP + Stardust)",
          rate: "ที่เหลือ",
          cls: "is-r",
          items: [{ icon: "🍬", name: "Egg Treat Bonus", sub: "+45 EXP · +20 ✧ คืนทุน", rate: "22–65%", hideOwned: true }]
        }
      ];
    }

    backdrop.innerHTML = `
      <div class="modal-card gacha-details-modal" role="dialog" aria-modal="true" aria-label="รายละเอียดตู้กาชาฮีโร่">
        <div class="card-header" style="margin-bottom:10px;">
          <div class="card-title-group">
            <span class="card-badge badge-violet">${escapeHtml(badge)}</span>
            <h2 class="card-title">${escapeHtml(title)}</h2>
          </div>
          <button type="button" class="icon-del-btn" id="pet-bd-close" title="ปิด">✕</button>
        </div>
        <p class="view-subtitle" style="margin:0 0 14px;">${escapeHtml(desc)}</p>

        <div class="pet-details-tiers">
          ${tiers
            .map(
              (t) => `
              <section class="pet-details-tier ${t.cls || ""}">
                <div class="pet-details-tier-head">
                  <strong>${escapeHtml(t.name)}</strong>
                  <span class="pet-details-tier-rate">${escapeHtml(t.rate)}</span>
                </div>
                <div class="pet-details-pool-grid">
                  ${t.items
                    .map(
                      (it) => `
                      <div class="pet-details-pool-card ${it.owned ? "is-owned" : ""}">
                        <div class="pet-details-pool-art">
                          ${it.svg ? it.svg : `<span class="pet-details-pool-ico">${it.icon || "🎁"}</span>`}
                        </div>
                        <div class="pet-details-pool-meta">
                          <strong>${escapeHtml(it.name)}</strong>
                          <small>${escapeHtml(it.sub || "")}</small>
                          <div class="gacha-details-meta-row">
                            <span class="gacha-details-rate-pill">${escapeHtml(it.rate)}</span>
                            ${it.hideOwned ? "" : `<span class="gacha-details-own ${it.owned ? "is-yes" : ""}">${it.owned ? "✓ มีแล้ว" : "🔒"}</span>`}
                          </div>
                        </div>
                      </div>
                    `
                    )
                    .join("")}
                </div>
              </section>
            `
            )
            .join("")}
        </div>
      </div>
    `;

    backdrop.classList.add("is-open");
    backdrop.querySelector("#pet-bd-close")?.addEventListener("click", () => backdrop.classList.remove("is-open"));
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) backdrop.classList.remove("is-open");
    });
  }

  function renderPetRoom() {
    const host = document.getElementById("pet-room-root");
    if (!host) return;
    applyStatDecay();

    const bal = getDust();
    const idMeta = getDisplayIdentity();
    const evo = getEvolutionInfo(state.level);
    const evoInfo = getEvoInfo(state.activePetId);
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
      <div class="view-header ${activePetSubtab === "battle" ? "is-compact-battle-head" : ""}">
        <div>
          <h1 class="view-title">🐾 Pet &amp; Hero Buddy Room</h1>
          ${activePetSubtab === "battle" ? "" : `<p class="view-subtitle">เลี้ยงน้อง วิวัฒนาการร่างเมก้า และพาลุยสนามประลอง Pokémon Hero Battle รับ EXP + Stardust!</p>`}
        </div>
        <div class="cg-top-controls">
          <button type="button" class="pill-chip ${activePetSubtab === "room" ? "is-active" : ""}" data-pet-subtab="room">🏠 ห้องเลี้ยง &amp; Evo</button>
          <button type="button" class="pill-chip ${activePetSubtab === "gacha" ? "is-active" : ""}" data-pet-subtab="gacha">🎰 กาชาฮีโร่ &amp; ร่างพิเศษ</button>
          <button type="button" class="pill-chip ${activePetSubtab === "battle" ? "is-active" : ""}" data-pet-subtab="battle">⚔️ Hero Battle</button>
          <button type="button" class="pill-chip ${state.screenBuddyEnabled ? "is-active" : ""}" id="pet-screen-buddy-toggle">
            🐾 ${state.screenBuddyEnabled ? "เที่ยวทุกหน้า (เปิด)" : "พาน้องเที่ยวทุกหน้า"}
          </button>
          <span class="cg-dust-wallet-pill">✧ ${bal.toLocaleString()}</span>
        </div>
      </div>

      ${
        activePetSubtab === "battle"
          ? `<div id="pet-battle-root"></div>`
          : activePetSubtab === "gacha"
          ? `<div class="pet-gacha-hub-grid">
              <!-- 4 SPECIAL ANIME / FRANCHISE COLLAB BANNERS -->
              ${ANIME_BANNERS.map((bn) => {
                const petDef = CHIBI_PETS.find((p) => p.id === bn.petId);
                const line = window.MyHavenPetSvg?.getEvoLine?.(bn.petId) || [];
                const f5 = line[4] || { name: petDef?.name || bn.petId };
                const owned = state.unlockedPets.includes(bn.petId);
                const curStage = getPetEvoStage(bn.petId);
                const bnAccs = ACCESSORIES.filter((a) => a.animeBanner === bn.id);
                const curPity = (state.animePity && state.animePity[bn.id]) || 0;
                return `
                  <article class="bento-card" style="border:1.5px solid ${bn.border};background:${bn.accent};">
                    <div class="pet-secret-banner-head">
                      <div>
                        <span class="pet-supreme-pill">${escapeHtml(bn.badge)}</span>
                        <h3 class="pet-supreme-title" style="font-size:1.05rem;">${escapeHtml(bn.title)}</h3>
                        <p class="pet-secret-sub">${escapeHtml(bn.desc)}</p>
                      </div>
                      <span class="count-pill">Pity ${curPity}/${bn.pityMax}</span>
                    </div>

                    <div class="pet-secret-showcase-grid" style="margin-bottom:10px;">
                      ${
                        Array.isArray(bn.petIds) && bn.petIds.length > 1
                          ? bn.petIds
                              .map((pid) => {
                                const pDef = CHIBI_PETS.find((p) => p.id === pid);
                                const hasP = state.unlockedPets.includes(pid);
                                const pSt = getPetEvoStage(pid);
                                return `
                                  <div class="pet-secret-show-card is-supreme-card ${hasP ? "is-owned" : ""}">
                                    <div class="pet-secret-show-rays is-gold-rays" aria-hidden="true"></div>
                                    <div class="pet-secret-show-svg">${window.MyHavenPetSvg?.renderPetSvg(pid, "none", 1, false) || ""}</div>
                                    <strong>${pDef?.icon || "⭐"} ${escapeHtml(pDef?.name || pid)}</strong>
                                    <small>${hasP ? `✅ มีแล้ว (St.${pSt})` : "🔒 หน้าตู้"}</small>
                                  </div>
                                `;
                              })
                              .join("")
                          : `<div class="pet-secret-show-card is-supreme-card ${owned ? "is-owned" : ""}">
                              <div class="pet-secret-show-rays is-gold-rays" aria-hidden="true"></div>
                              <div class="pet-secret-show-svg">${window.MyHavenPetSvg?.renderPetSvg(bn.petId, "none", 1, false) || ""}</div>
                              <strong>${petDef?.icon || "⭐"} ${escapeHtml(petDef?.name || bn.petId)}</strong>
                              <small>${owned ? `✅ มีแล้ว (St.${curStage})` : "🔒 10% หน้าตู้"}</small>
                            </div>
                            <div class="pet-secret-show-card is-supreme-card ${curStage >= 5 ? "is-owned" : ""}">
                              <div class="pet-secret-show-rays is-gold-rays" aria-hidden="true"></div>
                              <div class="pet-secret-show-svg">${window.MyHavenPetSvg?.renderPetSvg(bn.petId, "none", 5, false) || ""}</div>
                              <strong>👑 ${escapeHtml(f5.name)}</strong>
                              <small>ร่างสูงสุด Stage 5</small>
                            </div>
                            ${bnAccs
                              .slice(0, 2)
                              .map((a) => {
                                const hasA = state.ownedAccessories.includes(a.id);
                                return `
                                  <div class="pet-secret-show-card ${hasA ? "is-owned" : ""}">
                                    <div class="pet-secret-show-svg" style="font-size:2.4rem;display:flex;align-items:center;justify-content:center;">${a.icon}</div>
                                    <strong>${escapeHtml(a.label)}</strong>
                                    <small>${hasA ? "✅ มีแล้ว" : `🎀 ของพิเศษ (${a.rarity})`}</small>
                                  </div>
                                `;
                              })
                              .join("")}`
                      }
                    </div>

                    <div class="pet-secret-cta-row">
                      <button type="button" class="btn-pill btn-gacha-violet btn-sm" data-anime-roll1="${bn.id}" ${bal < bn.cost1 ? "disabled" : ""}>✨ สุ่ม 1× (-${bn.cost1} ✧)</button>
                      <button type="button" class="btn-pill btn-gacha-gold btn-sm" data-anime-roll5="${bn.id}" ${bal < bn.cost5 ? "disabled" : ""}>🔥 สุ่ม 5× (-${bn.cost5} ✧)</button>
                      <button type="button" class="btn-pill btn-outline btn-sm" data-pet-banner-details="${bn.id}">📋 ดูรายการ &amp; เรท</button>
                    </div>
                  </article>
                `;
              }).join("")}

              <!-- ULTRA-RARE SUPREME DEITY ASCENSION GACHA BANNER -->
              <article class="bento-card pet-supreme-banner-card">
                <div class="pet-secret-banner-head">
                  <div>
                    <span class="pet-supreme-pill">👑 ULTRA RARE 2.5% · SUPREME DEITY ASCENSION</span>
                    <h3 class="pet-supreme-title">ตู้กาชาร่างเทพสูงสุด — อลังการที่สุดในเกม!</h3>
                    <p class="pet-secret-sub">ร่างพิเศษเฉพาะ <strong>4 ฮีโร่เทพ</strong> (ปลดล็อกได้จากตู้นี้เท่านั้น!) พลังต่อสู้โหดสุด + ออร่าแสงเทพ 3 ชั้น!</p>
                  </div>
                  <span class="count-pill" style="background:rgba(253,224,71,0.24);color:#fef08a;border:1px solid rgba(253,224,71,0.5);">Pity ${state.supremePity || 0}/25</span>
                </div>

                <div class="pet-secret-showcase-grid">
                  ${SUPREME_DEITY_IDS.map((pid) => {
                    const line = window.MyHavenPetSvg?.getEvoLine?.(pid) || [];
                    const f5 = line[4] || { name: "Supreme", title: "👑 เทพสูงสุด" };
                    const owned = getPetEvoStage(pid) >= 5;
                    return `
                      <div class="pet-secret-show-card is-supreme-card ${owned ? "is-owned" : ""}">
                        <div class="pet-secret-show-rays is-gold-rays" aria-hidden="true"></div>
                        <div class="pet-secret-show-svg">
                          ${window.MyHavenPetSvg ? window.MyHavenPetSvg.renderPetSvg(pid, "none", 5, false) : ""}
                        </div>
                        <strong>${escapeHtml(f5.name)}</strong>
                        <small>${owned ? "✅ ครอบครองแล้ว" : "🔒 2.5% หายากสุด"}</small>
                      </div>
                    `;
                  }).join("")}
                </div>

                <div class="pet-secret-cta-row">
                  <button type="button" class="btn-pill btn-gacha-violet btn-sm" id="pet-supreme-roll1" ${bal < 150 ? "disabled" : ""}>👑 อัญเชิญเทพสูงสุด 1× (-150 ✧)</button>
                  <button type="button" class="btn-pill btn-gacha-gold btn-sm pet-evo-pulse" id="pet-supreme-roll5" ${bal < 680 ? "disabled" : ""}>🔥 อัญเชิญเทพสูงสุด 5× (-680 ✧)</button>
                  <button type="button" class="btn-pill btn-outline btn-sm" data-pet-banner-details="supreme">📋 ดูรายการ &amp; เรท</button>
                </div>

                ${
                  lastSupremeResults.length
                    ? `<div class="pet-divine-results">
                        ${lastSupremeResults
                          .map(
                            (r) =>
                              `<div class="pet-divine-drop is-${String(r.rarity).toLowerCase()}"><span>${r.icon}</span><strong>${escapeHtml(r.label)}</strong><small>${escapeHtml(r.rarity)}</small></div>`
                          )
                          .join("")}
                      </div>`
                    : ""
                }
              </article>

              <!-- Secret Mythic Form Gacha Banner (Decorated Showcase!) -->
              <article class="bento-card pet-secret-banner-card">
                <div class="pet-secret-banner-head">
                  <div>
                    <span class="pet-secret-pill">🌌 LIMITED MYTHIC FORM GACHA</span>
                    <h3 class="pet-secret-title">ตู้กาชาร่างลับพิเศษ — เอฟเฟกต์อลังการ!</h3>
                    <p class="pet-secret-sub">สุ่มปลดล็อก <strong>4 ร่างลับมิธิค (Stage 5)</strong> พร้อมเอฟเฟกต์แสงออร่าหมุนรอบตัว + สเตตัสโหดสุดในเกม!</p>
                  </div>
                  <span class="count-pill" style="background:rgba(251,191,36,0.22);color:#fde047;">Pity การันตี ${state.secretPity || 0}/10</span>
                </div>

                <div class="pet-secret-showcase-grid">
                  ${SECRET_FORM_IDS.map((pid) => {
                    const line = window.MyHavenPetSvg?.getEvoLine?.(pid) || [];
                    const f5 = line[4] || { name: "Secret", title: "🌌 ร่างลับ" };
                    const owned = getPetEvoStage(pid) >= 5;
                    const selected = featuredSecretPetId === pid;
                    return `
                      <button type="button" class="pet-secret-show-card ${selected ? "is-featured" : ""} ${owned ? "is-owned" : ""}" data-secret-preview="${pid}">
                        <div class="pet-secret-show-rays" aria-hidden="true"></div>
                        <div class="pet-secret-show-svg">
                          ${window.MyHavenPetSvg ? window.MyHavenPetSvg.renderPetSvg(pid, "none", 5, false) : ""}
                        </div>
                        <strong>${escapeHtml(f5.name)}</strong>
                        <small>${owned ? "✅ ปลดล็อกแล้ว" : escapeHtml(f5.title)}</small>
                      </button>
                    `;
                  }).join("")}
                </div>

                <div class="pet-secret-cta-row">
                  <button type="button" class="btn-pill btn-gacha-violet btn-sm" id="pet-secret-roll1" ${bal < 90 ? "disabled" : ""}>🌌 สุ่มร่างพิเศษ 1× (-90 ✧)</button>
                  <button type="button" class="btn-pill btn-gacha-gold btn-sm pet-evo-pulse" id="pet-secret-roll5" ${bal < 400 ? "disabled" : ""}>👑 สุ่มร่างพิเศษ 5× (-400 ✧ · การันตีไว!)</button>
                  <button type="button" class="btn-pill btn-outline btn-sm" data-pet-banner-details="secret">📋 ดูรายการ &amp; เรท</button>
                </div>

                ${
                  lastSecretResults.length
                    ? `<div class="pet-divine-results">
                        ${lastSecretResults
                          .map(
                            (r) =>
                              `<div class="pet-divine-drop is-${String(r.rarity).toLowerCase()}"><span>${r.icon}</span><strong>${escapeHtml(r.label)}</strong><small>${escapeHtml(r.rarity)}</small></div>`
                          )
                          .join("")}
                      </div>`
                    : ""
                }
              </article>

              <!-- Divine Deity Pet & Accessories Gacha Banner -->
              <article class="bento-card pet-divine-gacha-card">
                <div class="rm-panel-head">
                  <strong>🏛️ กาชาฮีโร่เทพ &amp; ของแต่งหายาก</strong>
                  <span class="count-pill">Pity การันตีเทพ ${state.divinePity || 0}/15</span>
                </div>
                <p class="view-subtitle" style="margin:0 0 10px;">
                  สุ่มลุ้น <strong>4 ฮีโร่เทพ (ฟีนิกซ์ · กิเลน · เฟนรีร์ · วาฬเทพ)</strong> 10% · ของแต่งสวมตัวสุดแรร์ &amp; ธีมวิหารเทพ 72%!
                </p>
                <div class="pet-secret-showcase-grid" style="margin-bottom:12px;">
                  ${CHIBI_PETS.filter((p) => p.isDeity && !p.adminOnly && !p.bossOnly && !p.animeBanner)
                    .map((p) => {
                      const owned = state.unlockedPets.includes(p.id);
                      return `
                        <div class="pet-secret-show-card ${owned ? "is-owned" : ""}">
                          <div class="pet-secret-show-rays" aria-hidden="true"></div>
                          <div class="pet-secret-show-svg">
                            ${window.MyHavenPetSvg ? window.MyHavenPetSvg.renderPetSvg(p.id, "none", 1, false) : ""}
                          </div>
                          <strong>${p.icon} ${escapeHtml(p.name)}</strong>
                          <small>${owned ? "✅ มีแล้ว" : "👑 2.5% ต่อตัว"}</small>
                        </div>
                      `;
                    })
                    .join("")}
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <button type="button" class="btn-pill btn-gacha-violet btn-sm" id="pet-divine-roll1" ${bal < 60 ? "disabled" : ""}>✨ สุ่ม 1 ครั้ง (-60 ✧)</button>
                  <button type="button" class="btn-pill btn-gacha-gold btn-sm" id="pet-divine-roll5" ${bal < 270 ? "disabled" : ""}>👑 สุ่ม 5 ครั้ง (-270 ✧ · ลด 10%!)</button>
                  <button type="button" class="btn-pill btn-outline btn-sm" data-pet-banner-details="divine">📋 ดูรายการ &amp; เรท</button>
                </div>
                ${
                  lastDivineResults.length
                    ? `<div class="pet-divine-results">
                        ${lastDivineResults
                          .map(
                            (r) =>
                              `<div class="pet-divine-drop is-${String(r.rarity).toLowerCase()}"><span>${r.icon}</span><strong>${escapeHtml(r.label)}</strong><small>${escapeHtml(r.rarity)}</small></div>`
                          )
                          .join("")}
                      </div>`
                    : ""
                }
              </article>

              <!-- Mystery Pet Egg Hatcher -->
              <article class="bento-card">
                <div class="rm-panel-head">
                  <strong>🥚 ตู้ฟักไข่ฮีโร่ลึกลับ &amp; ✨ ร่าง Shiny</strong>
                  <span class="count-pill">50 ✧ / ฟอง</span>
                </div>
                <p class="view-subtitle" style="margin:0 0 10px;">
                  สุ่มปลดล็อกฮีโร่ทั่วไปที่ยังไม่มี หรือลุ้นรับ <strong>✨ ร่าง Shiny สีพิเศษ (+8% สเตตัส)</strong> ให้ฮีโร่ของคุณ!
                </p>
                <div class="pet-secret-showcase-grid" style="margin-bottom:12px;">
                  ${CHIBI_PETS.filter((p) => !p.gachaOnly && !p.adminOnly && !p.bossOnly)
                    .slice(0, 4)
                    .map((p) => {
                      const hasShiny = !!state.shinyUnlocked?.[p.id];
                      return `
                        <div class="pet-secret-show-card ${hasShiny ? "is-owned" : ""}">
                          <div class="pet-secret-show-svg">
                            ${window.MyHavenPetSvg ? window.MyHavenPetSvg.renderPetSvg(p.id, "none", 1, true) : ""}
                          </div>
                          <strong>✨ ${escapeHtml(p.name)}</strong>
                          <small>${hasShiny ? "✅ มี Shiny แล้ว" : "✨ ลุ้น Shiny 18%"}</small>
                        </div>
                      `;
                    })
                    .join("")}
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <button type="button" class="btn-pill btn-gacha-gold btn-sm" id="pet-hatch-egg-btn" ${bal < 50 ? "disabled" : ""}>🥚 ฟักไข่ลึกลับ (-50 ✧)</button>
                  <button type="button" class="btn-pill btn-outline btn-sm" data-pet-banner-details="egg">📋 ดูรายการ &amp; เรท</button>
                </div>
              </article>
            </div>`
          : `<div class="pet-layout-grid">
        <!-- Main Interactive Roaming Stage -->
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

          <div class="pet-roam-stage evo-${evo.stage}" id="pet-avatar-stage" title="คลิกตรงไหนก็ได้บนพื้นให้น้องวิ่งไปหา!">
            <div class="pet-floor-line" aria-hidden="true"></div>
            <div class="pet-mover-wrap ${evolvingNow ? "is-evolving" : ""}" id="pet-mover-wrap" data-action="${motion.action}" data-facing="${motion.facing < 0 ? "left" : "right"}" style="left:${motion.x.toFixed(2)}%;">
              <span class="pet-zzz-float" ${motion.action === "sleep" ? "" : "hidden"}>Zzz</span>
              ${
                state.mode === "pet" && window.MyHavenPetSvg?.renderPetSvg
                  ? `<button type="button" class="pet-live-char-btn" id="pet-avatar-btn" title="แตะเพื่อฝึกซ้อมน้อง!">
                       ${window.MyHavenPetSvg.renderPetSvg(state.activePetId, state.activeAccessory, evoInfo.displayStage, isPetShiny(state.activePetId))}
                     </button>`
                  : `<button type="button" class="pet-avatar-btn is-roaming ${idMeta.isPortrait ? "is-portrait" : ""}" id="pet-avatar-btn" title="แตะเพื่อฝึกซ้อมน้อง!">
                       ${accMeta.id !== "none" ? `<span class="pet-acc-badge">${accMeta.icon}</span>` : ""}
                       <img src="${escapeHtml(idMeta.image)}" alt="${escapeHtml(idMeta.name)}" />
                     </button>`
              }
              <div class="pet-ground-shadow" aria-hidden="true"></div>
            </div>
            <div class="pet-tap-hint">👆 แตะบนพื้นให้น้องวิ่งตาม · ขยับเมาส์ให้น้องมองตาม · แตะตัวน้องเพื่อฝึกซ้อม</div>
          </div>

          ${
            state.mode === "pet" && evoInfo.nextForm
              ? evoInfo.nextForm.gachaOnlyForm
                ? `<div class="pet-evo-banner is-supreme-ready">
                    <div>
                      <strong>👑 ร่างเทพสูงสุด: ${escapeHtml(evoInfo.nextForm.name)} (${escapeHtml(evoInfo.nextForm.title)})</strong>
                      <div class="quiet-meta">ร่างสุดหายาก 2.5% — ปลดล็อกได้เฉพาะจากตู้ "👑 กาชาร่างเทพสูงสุด" ด้านขวาเท่านั้น!</div>
                    </div>
                  </div>`
                : `<div class="pet-evo-banner ${evoInfo.isNextSecret ? "is-secret-ready" : evoInfo.isNextMega ? "is-mega-ready" : ""} ${evoInfo.readyByLevel ? "is-ready" : ""}">
                  <div>
                    <strong>${evoInfo.isNextSecret ? "🌌 ปลุกพลังร่างลับพิเศษ:" : evoInfo.isNextMega ? "🧬 ปลดล็อกร่างเมก้า:" : "✨ วิวัฒนาการขั้นต่อไป:"} ${escapeHtml(evoInfo.nextForm.name)} (${escapeHtml(evoInfo.nextForm.title)})</strong>
                    <div class="quiet-meta">${
                      evoInfo.readyByLevel
                        ? "พร้อมแปลงร่างฟรีแล้ว! กดปุ่มเลย!"
                        : `ปลดล็อกฟรีที่ Lv.${evoInfo.nextForm.reqLevel} (ตอนนี้ Lv.${state.level}) หรือใช้ ${evoInfo.isNextSecret ? "🌌 คริสตัลร่างลับ" : evoInfo.isNextMega ? "🧬 หินเมก้า" : "💎 หินวิวัฒนาการ"} ได้เลย`
                    }</div>
                  </div>
                  ${
                    evoInfo.readyByLevel
                      ? `<button type="button" class="btn-pill btn-gacha-gold btn-sm pet-evo-pulse" id="pet-evolve-free-btn" ${evolvingNow ? "disabled" : ""}>${evoInfo.isNextSecret ? "🌌 SECRET AWAKEN!" : evoInfo.isNextMega ? "🧬 MEGA EVOLVE!" : "✨ วิวัฒนาการเลย!"}</button>`
                      : `<button type="button" class="btn-pill ${evoInfo.isNextSecret || evoInfo.isNextMega ? "btn-gacha-gold" : "btn-gacha-violet"} btn-sm" id="pet-evolve-stone-btn" ${evolvingNow || bal < evoInfo.stoneCost ? "disabled" : ""}>${evoInfo.isNextSecret ? "🌌 คริสตัลร่างลับ" : evoInfo.isNextMega ? "🧬 ใช้หินเมก้า" : "💎 หินวิวัฒนาการ"} (-${evoInfo.stoneCost} ✧)</button>`
                  }
                </div>`
              : state.mode === "pet"
              ? `<div class="pet-evo-banner is-max">
                  <strong>${evoInfo.curStage >= 5 ? "👑" : "🧬"} ${escapeHtml(evoInfo.curForm.name)} — ร่างสูงสุดแล้ว! (+${(evoInfo.curStage - 1) * 15}% รางวัลหาสมบัติ)</strong>
                </div>`
              : ""
          }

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
              🍪 บูสต์พลังฟรี ${freeCd > 0 ? `(${freeCd}s)` : ""}
            </button>
            <button type="button" class="btn-pill btn-gacha-violet btn-sm" id="pet-feed-prem" ${bal < 15 ? "disabled" : ""}>
              🍣 พรีเมียม (-15 ✧)
            </button>
            <button type="button" class="btn-pill btn-gacha-gold btn-sm" id="pet-feed-royal" ${bal < 40 ? "disabled" : ""}>
              👑 Royal Feast (-40 ✧)
            </button>
            <button type="button" class="btn-pill btn-outline btn-sm" id="pet-play-btn">🎾 โยนบอลเล่น</button>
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

          <!-- Pokémon-style Evolution Dex -->
          ${
            state.mode === "pet" && window.MyHavenPetSvg?.renderPetSvg
              ? `<article class="bento-card">
                  <div class="rm-panel-head">
                    <strong>📖 สายวิวัฒนาการ — กดเลือกร่างที่ปลดล็อกแล้วได้!</strong>
                    <span class="count-pill">ใช้ร่าง ${evoInfo.displayStage} / ปลดแล้ว ${evoInfo.curStage}</span>
                  </div>
                  <div class="pet-evodex-grid ${evoInfo.maxStage >= 5 ? "is-5col" : "is-4col"}">
                    ${evoInfo.line
                      .map((f) => {
                        const unlocked = evoInfo.curStage >= f.stage;
                        const isSelected = evoInfo.displayStage === f.stage;
                        return `
                          <button type="button" class="pet-evodex-card ${f.isSupreme ? "is-secret-slot" : f.isSecret ? "is-secret-slot" : f.isMega ? "is-mega-slot" : ""} ${isSelected ? "is-current" : ""} ${!unlocked ? "is-locked" : ""}" data-pet-select-form="${f.stage}" ${!unlocked ? "disabled" : ""}>
                            <div class="pet-evodex-art">
                              ${window.MyHavenPetSvg.renderPetSvg(state.activePetId, "none", f.stage, isPetShiny(state.activePetId))}
                            </div>
                            <strong>${unlocked ? escapeHtml(f.name) : f.isSupreme ? "👑 ???" : f.isSecret ? "🌌 ???" : f.isMega ? "🧬 ???" : "???"}</strong>
                            <small>${isSelected ? "✅ กำลังใช้ร่างนี้" : unlocked ? "👆 กดสลับใช้" : f.gachaOnlyForm ? "👑 กาชาร่างเทพ" : `Lv.${f.reqLevel} / Stone`}</small>
                          </button>
                        `;
                      })
                      .join("")}
                  </div>
                </article>`
              : ""
          }

          <!-- Choose Chibi Pet OR Idol Card / Custom Photo Buddy -->
          <article class="bento-card">
            <div class="rm-panel-head">
              <strong>🐾 ฮีโร่ (28 สายพันธุ์ · รวม Avengers · อนิเมะ · 4 บอส 👹)</strong>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                <button type="button" class="btn-pill btn-gacha-gold btn-sm" id="pet-jump-gacha-btn">🎰 ไปหน้ากาชาฮีโร่</button>
                ${
                  state.shinyUnlocked?.[state.activePetId]
                    ? `<button type="button" class="pill-chip ${isPetShiny(state.activePetId) ? "is-active" : ""}" id="pet-toggle-shiny-btn">✨ Shiny ${isPetShiny(state.activePetId) ? "ON" : "OFF"}</button>`
                    : ""
                }
                <button type="button" class="pill-chip ${showBuddyPicker ? "is-active" : ""}" id="pet-toggle-buddy-btn">🌟 การ์ดฮีโร่</button>
                <label class="pill-chip" style="cursor:pointer;">
                  📸 อัปโหลดรูป
                  <input type="file" id="pet-upload-photo" accept="image/*" hidden />
                </label>
              </div>
            </div>

            <div class="pet-roster-grid is-6pets">
              ${CHIBI_PETS.map((p) => {
                const unlocked = state.unlockedPets.includes(p.id);
                const active = state.mode === "pet" && state.activePetId === p.id;
                const pStage = getPetEvoStage(p.id);
                const pShiny = isPetShiny(p.id);
                return `
                  <button type="button" class="pet-roster-card ${p.isDeity ? "is-deity-pet" : ""} ${active ? "is-active" : ""} ${!unlocked ? "is-locked" : ""}" data-pet-pick="${p.id}">
                    <div class="pet-roster-svg">
                      ${window.MyHavenPetSvg ? window.MyHavenPetSvg.renderPetSvg(p.id, "none", pStage, pShiny) : `<img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" />`}
                    </div>
                    <strong>${p.icon} ${escapeHtml(p.name)}${state.shinyUnlocked?.[p.id] ? " ✨" : ""}</strong>
                    <small>${active ? "กำลังเลี้ยง" : unlocked ? `Stage ${pStage}` : p.bossOnly ? "👹 ตีบอสจับมาเล่น" : p.animeBanner ? "🎰 ตู้พิเศษอนิเมะ" : p.adminOnly ? "🛡️ แอดมินแจกเท่านั้น" : p.gachaOnly ? "🏛️ กาชาฮีโร่เทพ" : `ปลด ${p.unlockCost} ✧`}</small>
                  </button>
                `;
              }).join("")}
            </div>

            ${
              showBuddyPicker
                ? `<div class="pet-buddy-picker">
                    <input type="text" id="pet-buddy-search" class="field-input" placeholder="ค้นหาการ์ดฮีโร่ในคลังของคุณ..." value="${escapeHtml(buddySearch)}" />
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
                    ${a.icon} ${a.label}${owned ? "" : a.bossOnly ? ` (👹 ${a.bossName})` : a.animeBanner ? " (🎰 ตู้พิเศษ)" : a.gachaOnly ? " (🏛️ กาชา)" : ` (${a.cost} ✧)`}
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
                    ${r.label}${owned ? "" : r.gachaOnly ? " (🏛️ กาชา)" : ` (${r.cost} ✧)`}
                  </button>
                `;
              }).join("")}
            </div>
          </article>
        </div>
      </div>`
      }
    `;

    host.querySelectorAll("[data-pet-subtab]").forEach((b) =>
      b.addEventListener("click", () => {
        activePetSubtab = b.dataset.petSubtab;
        renderPetRoom();
      })
    );

    if (activePetSubtab === "battle") {
      host.querySelector("#pet-screen-buddy-toggle")?.addEventListener("click", () => {
        state.screenBuddyEnabled = !state.screenBuddyEnabled;
        saveState();
        syncScreenBuddyDom();
        renderPetRoom();
      });
      window.MyHavenPetBattle?.render?.();
      return;
    }

    if (activePetSubtab === "gacha") {
      host.querySelector("#pet-screen-buddy-toggle")?.addEventListener("click", () => {
        state.screenBuddyEnabled = !state.screenBuddyEnabled;
        saveState();
        syncScreenBuddyDom();
        renderPetRoom();
      });
      host.querySelector("#pet-supreme-roll1")?.addEventListener("click", () => rollSupremeDeityGacha(1));
      host.querySelector("#pet-supreme-roll5")?.addEventListener("click", () => rollSupremeDeityGacha(5));
      host.querySelector("#pet-secret-roll1")?.addEventListener("click", () => rollSecretFormGacha(1));
      host.querySelector("#pet-secret-roll5")?.addEventListener("click", () => rollSecretFormGacha(5));
      host.querySelectorAll("[data-secret-preview]").forEach((b) =>
        b.addEventListener("click", () => {
          featuredSecretPetId = b.dataset.secretPreview;
          playSfx("flip");
          renderPetRoom();
        })
      );
      host.querySelector("#pet-divine-roll1")?.addEventListener("click", () => rollDivinePetGacha(1));
      host.querySelector("#pet-divine-roll5")?.addEventListener("click", () => rollDivinePetGacha(5));
      host.querySelector("#pet-hatch-egg-btn")?.addEventListener("click", hatchPetEgg);
      host.querySelectorAll("[data-anime-roll1]").forEach((b) =>
        b.addEventListener("click", () => rollAnimeBannerGacha(b.dataset.animeRoll1, 1))
      );
      host.querySelectorAll("[data-anime-roll5]").forEach((b) =>
        b.addEventListener("click", () => rollAnimeBannerGacha(b.dataset.animeRoll5, 5))
      );
      host.querySelectorAll("[data-pet-banner-details]").forEach((b) =>
        b.addEventListener("click", () => openPetBannerDetailsModal(b.dataset.petBannerDetails))
      );
      return;
    }

    renderTreatDom();

    host.querySelector("#pet-screen-buddy-toggle")?.addEventListener("click", () => {
      state.screenBuddyEnabled = !state.screenBuddyEnabled;
      saveState();
      syncScreenBuddyDom();
      toast(
        state.screenBuddyEnabled
          ? "🐾 พาน้องออกมาเดินเล่นทุกหน้าแล้ว! ลองสลับไปแท็บอื่นดูได้เลย"
          : "🏠 พาน้องกลับเข้าห้องแล้ว",
        "success"
      );
      renderPetRoom();
    });

    host.querySelector("#pet-avatar-stage")?.addEventListener("click", (e) => {
      if (e.target.closest("#pet-avatar-btn")) return;
      const rect = e.currentTarget.getBoundingClientRect();
      if (!rect.width) return;
      const pct = ((e.clientX - rect.left) / rect.width) * 100;
      commandWalkTo(pct);
    });

    // Live pointer eye-tracking for the full-body 2D SVG character!
    host.querySelector("#pet-avatar-stage")?.addEventListener("pointermove", (e) => {
      const pupils = host.querySelector("#pet-avatar-btn .pet-pupils");
      const btn = host.querySelector("#pet-avatar-btn");
      if (!pupils || !btn) return;
      const r = btn.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height * 0.42;
      const dirFlip = motion.facing < 0 ? -1 : 1;
      const dx = Math.max(-3, Math.min(3, ((e.clientX - cx) / 55) * dirFlip));
      const dy = Math.max(-2.5, Math.min(2.5, (e.clientY - cy) / 55));
      pupils.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
    });

    host.querySelector("#pet-avatar-stage")?.addEventListener("pointerleave", () => {
      const pupils = host.querySelector("#pet-avatar-btn .pet-pupils");
      if (pupils) pupils.style.transform = "";
    });

    host.querySelector("#pet-avatar-btn")?.addEventListener("click", handlePetTap);
    host.querySelector("#pet-rename-btn")?.addEventListener("click", () => {
      const next = window.prompt("ตั้งชื่อเล่นให้น้อง / Buddy ของคุณ:", state.customName || idMeta.name);
      if (next !== null) {
        state.customName = next.trim().slice(0, 24);
        saveState();
        renderPetRoom();
      }
    });
    host.querySelector("#pet-evolve-free-btn")?.addEventListener("click", () => triggerEvolution(false));
    host.querySelector("#pet-evolve-stone-btn")?.addEventListener("click", () => triggerEvolution(true));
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

    host.querySelectorAll("[data-pet-select-form]").forEach((b) =>
      b.addEventListener("click", () => {
        if (b.disabled) return;
        selectPetForm(state.activePetId, Number(b.dataset.petSelectForm));
      })
    );
    host.querySelector("#pet-jump-gacha-btn")?.addEventListener("click", () => {
      activePetSubtab = "gacha";
      renderPetRoom();
    });
    host.querySelector("#pet-toggle-shiny-btn")?.addEventListener("click", () => {
      const id = state.activePetId;
      if (!state.shinyUnlocked?.[id]) return;
      state.shinyActive[id] = !state.shinyActive[id];
      saveState();
      syncScreenBuddyDom();
      renderPetRoom();
    });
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

  function grantAdminAccessory(accId) {
    if (accId === "__ALL__") {
      ACCESSORIES.forEach((a) => {
        if (!state.ownedAccessories.includes(a.id)) state.ownedAccessories.push(a.id);
      });
      saveState();
      syncScreenBuddyDom();
      renderPetRoom();
      return true;
    }
    const acc = ACCESSORIES.find((a) => a.id === accId);
    if (!acc) return false;
    if (!state.ownedAccessories.includes(acc.id)) state.ownedAccessories.push(acc.id);
    state.activeAccessory = acc.id;
    saveState();
    syncScreenBuddyDom();
    renderPetRoom();
    return true;
  }

  function grantAdminRoom(roomId) {
    if (roomId === "__ALL__") {
      ROOM_THEMES.forEach((r) => {
        if (!state.ownedRooms.includes(r.id)) state.ownedRooms.push(r.id);
      });
      saveState();
      renderPetRoom();
      return true;
    }
    const rm = ROOM_THEMES.find((r) => r.id === roomId);
    if (!rm) return false;
    if (!state.ownedRooms.includes(rm.id)) state.ownedRooms.push(rm.id);
    state.activeRoom = rm.id;
    saveState();
    renderPetRoom();
    return true;
  }

  function grantAdminAllPets(evoStage = 5, makeShiny = false) {
    CHIBI_PETS.forEach((p) => {
      if (!state.unlockedPets.includes(p.id)) state.unlockedPets.push(p.id);
      const line = window.MyHavenPetSvg?.getEvoLine?.(p.id) || [];
      const maxS = line.length || 4;
      const targetS = Math.max(1, Math.min(maxS, Number(evoStage) || 1));
      if (targetS > getPetEvoStage(p.id)) state.petEvoStages[p.id] = targetS;
      state.petSelectedForm[p.id] = targetS;
      if (makeShiny) {
        state.shinyUnlocked[p.id] = true;
        state.shinyActive[p.id] = true;
      }
    });
    saveState();
    playSfx("win");
    syncScreenBuddyDom();
    renderPetRoom();
    return true;
  }

  window.MyHavenPetRoom = {
    render: renderPetRoom,
    grantBattleExp(amount) {
      gainExp(amount);
    },
    grantAdminPet,
    grantAdminAllPets,
    grantAdminAccessory,
    grantAdminRoom,
    unlockBossPet,
    getCatalog: () => ({
      pets: CHIBI_PETS.map((p) => ({ ...p })),
      accessories: ACCESSORIES.map((a) => ({ ...a })),
      rooms: ROOM_THEMES.map((r) => ({ ...r }))
    }),
    getUnlockedPets: () => [...state.unlockedPets],
    getDisplayFormStage,
    isPetShiny
  };

  document.addEventListener("DOMContentLoaded", () => {
    renderPetRoom();
    syncScreenBuddyDom();
    startTicker();
    startMotionLoop();
  });
})();
