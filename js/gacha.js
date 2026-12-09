/**
 * MyHaven — Photo Card Gacha & Collection v2 (Full Upgrade)
 * - Gacha Tokens (start 10) + Star Dust (✧) + Daily Bonus + To-Do/Pomodoro auto-earn
 * - Banner Selector: Standard (50/30/15/5), Special 2x Rate-Up (30/30/30/10), & Custom Banners
 * - 8 Starter Photo Cards (Idol & Chill sets) in assets/cards/ + onerror pastel fallback
 * - Visual & Motion FX: Rarity-scaled pack burst, SSR screen shake + flash + confetti,
 *   Web Audio API synth SFX (with mute toggle), & 3D Holo Tilt on SR/SSR cards
 * - Collection Binder, Bias Showcase (max 3 on Home & Chat), Duplicate Recycle -> Star Dust,
 *   Star Dust Exchange, Friend Gift/Trade in Chat, & Set Bonus Achievements/Badges
 * - localStorage + Firebase RTDB sync under gacha/{uid}
 */
(function () {
  const { storage, escapeHtml, toast, switchTab, icon } = window.MyHaven;
  const FB = window.MyHavenFirebase || { isConfigured: false, db: null };

  const STORAGE_KEY = "myhaven_gacha_state_v2";
  const LEGACY_KEY = "myhaven_gacha_state_v1";
  const SUBTAB_KEY = "myhaven_gacha_subtab";

  const RARITY_ORDER = ["SSR", "SR", "R", "N"];
  const RARITY_META = {
    SSR: { label: "SSR", rate: 5, weight: 5, dustRecycle: 150, dustCraft: 300, title: "Super Super Rare" },
    SR: { label: "SR", rate: 15, weight: 15, dustRecycle: 60, dustCraft: 140, title: "Super Rare" },
    R: { label: "R", rate: 30, weight: 30, dustRecycle: 25, dustCraft: 60, title: "Rare" },
    N: { label: "N", rate: 50, weight: 50, dustRecycle: 10, dustCraft: 30, title: "Normal" }
  };

  const BUILTIN_BANNERS = [
    {
      id: "standard",
      name: "ตู้มาตรฐาน (Standard)",
      tag: "NORMAL",
      desc: "เรตมาตรฐาน N 50% · R 30% · SR 15% · SSR 5%",
      rates: { SSR: 5, SR: 15, R: 30, N: 50 },
      featuredIds: [],
      isBuiltin: true
    },
    {
      id: "special-rateup",
      name: "ตู้พิเศษ Rate-Up 2×",
      tag: "2× SR & SSR",
      desc: "โอกาสออก SR & SSR เพิ่ม 2 เท่า! (SSR 10% · SR 30% · R 30% · N 30%)",
      rates: { SSR: 10, SR: 30, R: 30, N: 30 },
      featuredIds: ["card-jennie-ssr", "card-lisa-sr", "card-ryujin-sr", "card-davika-ssr", "card-hansohee-ssr"],
      isBuiltin: true
    },
    {
      id: "summer-rateup",
      name: "ตู้พิเศษ Summer Beach",
      tag: "SUMMER HIGH",
      desc: "รวมชุดว่ายน้ำระดับสูง SSR 12% · SR 38% (Rate-Up เซ็ต Summer 2×)",
      rates: { SSR: 12, SR: 38, R: 25, N: 25 },
      featuredIds: [
        "card-summer-01-ssr", "card-summer-02-ssr", "card-summer-03-ssr", "card-summer-04-ssr", "card-summer-05-ssr",
        "card-summer-06-ssr", "card-summer-07-ssr", "card-summer-08-ssr", "card-summer-09-ssr", "card-summer-10-ssr",
        "card-summer-11-sr", "card-summer-12-sr", "card-summer-13-sr", "card-summer-14-sr"
      ],
      isBuiltin: true
    }
  ];

  const DEFAULT_CARDS = [
    // --- Original 8 Starter Cards ---
    { id: "card-jennie-ssr", name: "Jennie — Chic & Aura", subtitle: "Spotlight Icon", set: "Idol", rarity: "SSR", image: "assets/cards/jennie-ssr.jpg", isDefault: true },
    { id: "card-lisa-sr", name: "Lisa — Stage & Street", subtitle: "Electric Presence", set: "Idol", rarity: "SR", image: "assets/cards/lisa-sr.jpg", isDefault: true },
    { id: "card-ryujin-sr", name: "Ryujin — Cool & Charisma", subtitle: "Effortless Edge", set: "Idol", rarity: "SR", image: "assets/cards/ryujin-sr.jpg", isDefault: true },
    { id: "card-lia-r", name: "Lia — Sweet & Vocal", subtitle: "Velvet Melody", set: "Idol", rarity: "R", image: "assets/cards/lia-r.jpg", isDefault: true },
    { id: "card-matcha-r", name: "Matcha Cafe Morning", subtitle: "Slow Morning Brew", set: "Chill", rarity: "R", image: "assets/cards/matcha-r.jpg", isDefault: true },
    { id: "card-desk-n", name: "Cozy Desk Setup", subtitle: "Focus Corner", set: "Chill", rarity: "N", image: "assets/cards/desk-n.jpg", isDefault: true },
    { id: "card-sunset-n", name: "Sunset Walk", subtitle: "Golden Hour Stroll", set: "Chill", rarity: "N", image: "assets/cards/sunset-n.jpg", isDefault: true },
    { id: "card-lofi-n", name: "Midnight Lo-Fi", subtitle: "Late Night Beats", set: "Chill", rarity: "N", image: "assets/cards/lofi-n.jpg", isDefault: true },

    // --- K-Pop & Asian Glam Icons (Idol Set) ---
    { id: "card-rose-ssr", name: "Rosé — Golden Muse", subtitle: "Paris Couture Glow", set: "Idol", rarity: "SSR", image: "assets/cards/rose-ssr.jpg", isDefault: true },
    { id: "card-jisoo-ssr", name: "Jisoo — Velvet Allure", subtitle: "Dior Muse Elegance", set: "Idol", rarity: "SSR", image: "assets/cards/jisoo-ssr.jpg", isDefault: true },
    { id: "card-karina-ssr", name: "Karina — Cyber Siren", subtitle: "Runway Aura", set: "Idol", rarity: "SSR", image: "assets/cards/karina-ssr.jpg", isDefault: true },
    { id: "card-wonyoung-ssr", name: "Wonyoung — Angelic Glam", subtitle: "Spotlight Princess", set: "Idol", rarity: "SSR", image: "assets/cards/wonyoung-ssr.jpg", isDefault: true },
    { id: "card-winter-sr", name: "Winter — Frost Chic", subtitle: "Stage Shimmer", set: "Idol", rarity: "SR", image: "assets/cards/winter-sr.jpg", isDefault: true },
    { id: "card-yujin-sr", name: "An Yujin — Starlit Grace", subtitle: "Red Carpet Poise", set: "Idol", rarity: "SR", image: "assets/cards/yujin-sr.jpg", isDefault: true },
    { id: "card-sana-sr", name: "Sana — Radiant Charm", subtitle: "Velvet Smile", set: "Idol", rarity: "SR", image: "assets/cards/sana-sr.jpg", isDefault: true },
    { id: "card-momo-sr", name: "Momo — Midnight Groove", subtitle: "Dance Queen Aura", set: "Idol", rarity: "SR", image: "assets/cards/momo-sr.jpg", isDefault: true },
    { id: "card-tzuyu-sr", name: "Tzuyu — Evening Elegance", subtitle: "Couture Silhouette", set: "Idol", rarity: "SR", image: "assets/cards/tzuyu-sr.jpg", isDefault: true },
    { id: "card-nayeon-r", name: "Nayeon — Pop Sparkle", subtitle: "Summer Glow", set: "Idol", rarity: "R", image: "assets/cards/nayeon-r.jpg", isDefault: true },
    { id: "card-mina-r", name: "Mina — Swan Allure", subtitle: "Ballet Chic", set: "Idol", rarity: "R", image: "assets/cards/mina-r.jpg", isDefault: true },
    { id: "card-chaewon-sr", name: "Chaewon — Fierce Chic", subtitle: "Stage Spotlight", set: "Idol", rarity: "SR", image: "assets/cards/chaewon-sr.jpg", isDefault: true },
    { id: "card-kazuha-r", name: "Kazuha — Graceful Poise", subtitle: "Minimalist Muse", set: "Idol", rarity: "R", image: "assets/cards/kazuha-r.jpg", isDefault: true },
    { id: "card-yunjin-r", name: "Huh Yunjin — Hot Girl Vibe", subtitle: "Rockstar Glam", set: "Idol", rarity: "R", image: "assets/cards/yunjin-r.jpg", isDefault: true },
    { id: "card-miyeon-r", name: "Miyeon — Royal Rose", subtitle: "Velvet Gaze", set: "Idol", rarity: "R", image: "assets/cards/miyeon-r.jpg", isDefault: true },
    { id: "card-minnie-sr", name: "Minnie — Dreamy Siren", subtitle: "Thai-KPop Icon", set: "Idol", rarity: "SR", image: "assets/cards/minnie-sr.jpg", isDefault: true },
    { id: "card-yuqi-r", name: "Yuqi — Crimson Spark", subtitle: "Bold Charisma", set: "Idol", rarity: "R", image: "assets/cards/yuqi-r.jpg", isDefault: true },
    { id: "card-shuhua-n", name: "Shuhua — Pure Allure", subtitle: "Soft Spotlight", set: "Idol", rarity: "N", image: "assets/cards/shuhua-n.jpg", isDefault: true },
    { id: "card-yeji-sr", name: "Yeji — Feline Fierce", subtitle: "Cat-Eye Charisma", set: "Idol", rarity: "SR", image: "assets/cards/yeji-sr.jpg", isDefault: true },
    { id: "card-yuna-r", name: "Yuna — Sunset Stunner", subtitle: "Runway Energy", set: "Idol", rarity: "R", image: "assets/cards/yuna-r.jpg", isDefault: true },
    { id: "card-ningning-r", name: "Ningning — Neon Glamour", subtitle: "Vocal Diva", set: "Idol", rarity: "R", image: "assets/cards/ningning-r.jpg", isDefault: true },
    { id: "card-giselle-n", name: "Giselle — Tokyo Luxe", subtitle: "Effortless Cool", set: "Idol", rarity: "N", image: "assets/cards/giselle-n.jpg", isDefault: true },
    { id: "card-hwasa-sr", name: "Hwasa — Sultry Queen", subtitle: "Bold Stage Diva", set: "Idol", rarity: "SR", image: "assets/cards/hwasa-sr.jpg", isDefault: true },
    { id: "card-sunmi-r", name: "Sunmi — Siren Night", subtitle: "Neon Pop Icon", set: "Idol", rarity: "R", image: "assets/cards/sunmi-r.jpg", isDefault: true },
    { id: "card-somi-r", name: "Jeon Somi — Golden Blonde", subtitle: "California Glam", set: "Idol", rarity: "R", image: "assets/cards/somi-r.jpg", isDefault: true },
    { id: "card-iu-sr", name: "IU — Velvet Starlight", subtitle: "Timeless Muse", set: "Idol", rarity: "SR", image: "assets/cards/iu-sr.jpg", isDefault: true },
    { id: "card-suzy-r", name: "Bae Suzy — Classic Allure", subtitle: "Cinematic Grace", set: "Idol", rarity: "R", image: "assets/cards/suzy-r.jpg", isDefault: true },
    { id: "card-taeyeon-r", name: "Taeyeon — Silver Siren", subtitle: "Vocal Legend", set: "Idol", rarity: "R", image: "assets/cards/taeyeon-r.jpg", isDefault: true },
    { id: "card-seulgi-n", name: "Seulgi — Velvet Edge", subtitle: "Artistic Chic", set: "Idol", rarity: "N", image: "assets/cards/seulgi-n.jpg", isDefault: true },
    { id: "card-joy-r", name: "Joy — Cherry Glamour", subtitle: "Radiant Diva", set: "Idol", rarity: "R", image: "assets/cards/joy-r.jpg", isDefault: true },
    { id: "card-irene-sr", name: "Irene — Crimson Muse", subtitle: "Visual Perfection", set: "Idol", rarity: "SR", image: "assets/cards/irene-sr.jpg", isDefault: true },

    // --- Thai & Global Red-Carpet / Fashion Glam Icons (Glam Set) ---
    { id: "card-hansohee-ssr", name: "Han So-hee — Noir Allure", subtitle: "Editorial Icon", set: "Glam", rarity: "SSR", image: "assets/cards/hansohee-ssr.jpg", isDefault: true },
    { id: "card-davika-ssr", name: "Mai Davika — Golden Siren", subtitle: "Thai Couture Queen", set: "Glam", rarity: "SSR", image: "assets/cards/davika-ssr.jpg", isDefault: true },
    { id: "card-baifern-sr", name: "Baifern — Velvet Rose", subtitle: "Bangkok Starlight", set: "Glam", rarity: "SR", image: "assets/cards/baifern-sr.jpg", isDefault: true },
    { id: "card-yaya-r", name: "Yaya Urassaya — Parisian Chic", subtitle: "Luxury Muse", set: "Glam", rarity: "R", image: "assets/cards/yaya-r.jpg", isDefault: true },
    { id: "card-bella-r", name: "Bella Ranee — Royal Glow", subtitle: "Timeless Grace", set: "Glam", rarity: "R", image: "assets/cards/bella-r.jpg", isDefault: true },
    { id: "card-chompoo-r", name: "Chompoo Araya — Cannes Diva", subtitle: "Red Carpet Legend", set: "Glam", rarity: "R", image: "assets/cards/chompoo-r.jpg", isDefault: true },
    { id: "card-songhyekyo-r", name: "Song Hye-kyo — Silk Elegance", subtitle: "K-Drama Muse", set: "Glam", rarity: "R", image: "assets/cards/songhyekyo-r.jpg", isDefault: true },
    { id: "card-margot-ssr", name: "Margot Robbie — Hollywood Glow", subtitle: "Silver Screen Icon", set: "Glam", rarity: "SSR", image: "assets/cards/margot-ssr.jpg", isDefault: true },
    { id: "card-zendaya-ssr", name: "Zendaya — Met Gala Muse", subtitle: "High Fashion Aura", set: "Glam", rarity: "SSR", image: "assets/cards/zendaya-ssr.jpg", isDefault: true },
    { id: "card-dualipa-sr", name: "Dua Lipa — Disco Siren", subtitle: "Future Nostalgia Glam", set: "Glam", rarity: "SR", image: "assets/cards/dualipa-sr.jpg", isDefault: true },
    { id: "card-sydney-sr", name: "Sydney Sweeney — Golden Hour", subtitle: "Cinema Bombshell", set: "Glam", rarity: "SR", image: "assets/cards/sydney-sr.jpg", isDefault: true },
    { id: "card-anadearmas-r", name: "Ana de Armas — Havana Allure", subtitle: "Noir Glamour", set: "Glam", rarity: "R", image: "assets/cards/anadearmas-r.jpg", isDefault: true },
    { id: "card-scarlett-r", name: "Scarlett Johansson — Scarlet Silk", subtitle: "Classic Bombshell", set: "Glam", rarity: "R", image: "assets/cards/scarlett-r.jpg", isDefault: true },
    { id: "card-galgadot-r", name: "Gal Gadot — Amber Goddess", subtitle: "Red Carpet Radiance", set: "Glam", rarity: "R", image: "assets/cards/galgadot-r.jpg", isDefault: true },
    { id: "card-sabrina-r", name: "Sabrina Carpenter — Espresso Glam", subtitle: "Pop Sweetheart", set: "Glam", rarity: "R", image: "assets/cards/sabrina-r.jpg", isDefault: true },
    { id: "card-madison-n", name: "Madison Beer — Midnight Velvet", subtitle: "Dreamy Pop Muse", set: "Glam", rarity: "N", image: "assets/cards/madison-n.jpg", isDefault: true },
    { id: "card-taylor-n", name: "Taylor Swift — Bejeweled Night", subtitle: "Stadium Sparkle", set: "Glam", rarity: "N", image: "assets/cards/taylor-n.jpg", isDefault: true },
    { id: "card-ariana-n", name: "Ariana Grande — Moonlight Diva", subtitle: "Glamour Pop", set: "Glam", rarity: "N", image: "assets/cards/ariana-n.jpg", isDefault: true },
    { id: "card-selena-n", name: "Selena Gomez — Rare Beauty", subtitle: "Soft Glam Glow", set: "Glam", rarity: "N", image: "assets/cards/selena-n.jpg", isDefault: true },
    { id: "card-kendall-n", name: "Kendall Jenner — Runway Chic", subtitle: "Supermodel Poise", set: "Glam", rarity: "N", image: "assets/cards/kendall-n.jpg", isDefault: true },
    { id: "card-bellahadid-n", name: "Bella Hadid — Cannes Noir", subtitle: "Editorial Siren", set: "Glam", rarity: "N", image: "assets/cards/bellahadid-n.jpg", isDefault: true },
    { id: "card-gigihadid-n", name: "Gigi Hadid — Golden Runway", subtitle: "Sunlit Supermodel", set: "Glam", rarity: "N", image: "assets/cards/gigihadid-n.jpg", isDefault: true },
    { id: "card-emily-n", name: "Emily Ratajkowski — Vogue Edge", subtitle: "Runway Confidence", set: "Glam", rarity: "N", image: "assets/cards/emily-n.jpg", isDefault: true },
    { id: "card-megantheestallion-n", name: "Megan — Hot Girl Aura", subtitle: "Stage Fire", set: "Glam", rarity: "N", image: "assets/cards/megantheestallion-n.jpg", isDefault: true },
    { id: "card-olivia-n", name: "Olivia Rodrigo — Violet Punk", subtitle: "Guts Glam", set: "Glam", rarity: "N", image: "assets/cards/olivia-n.jpg", isDefault: true },

    // --- 24 High-Rarity Summer Swimwear / Resort Editorial Cards (10 SSR + 14 SR) ---
    { id: "card-summer-01-ssr", name: "Malibu Sunset — Golden Swim", subtitle: "Beach Resort Couture", set: "Summer", rarity: "SSR", image: "assets/cards/summer-01-ssr.jpg", isDefault: true },
    { id: "card-summer-02-ssr", name: "Santorini Pool — Pearl Wave", subtitle: "Mediterranean Glow", set: "Summer", rarity: "SSR", image: "assets/cards/summer-02-ssr.jpg", isDefault: true },
    { id: "card-summer-03-ssr", name: "Miami Swim Week — Runway Gold", subtitle: "Resort Fashion Show", set: "Summer", rarity: "SSR", image: "assets/cards/summer-03-ssr.jpg", isDefault: true },
    { id: "card-summer-04-ssr", name: "Phuket Horizon — Tropical Muse", subtitle: "Andaman Breeze", set: "Summer", rarity: "SSR", image: "assets/cards/summer-04-ssr.jpg", isDefault: true },
    { id: "card-summer-05-ssr", name: "Capri Riviera — Sunlit Silk", subtitle: "Italian Summer", set: "Summer", rarity: "SSR", image: "assets/cards/summer-05-ssr.jpg", isDefault: true },
    { id: "card-summer-06-ssr", name: "Bali Infinity — Poolside Aura", subtitle: "Resort Editorial", set: "Summer", rarity: "SSR", image: "assets/cards/summer-06-ssr.jpg", isDefault: true },
    { id: "card-summer-07-ssr", name: "Bondi Wave — Ocean Siren", subtitle: "Coastal Glamour", set: "Summer", rarity: "SSR", image: "assets/cards/summer-07-ssr.jpg", isDefault: true },
    { id: "card-summer-08-ssr", name: "Cote d'Azur — Riviera Chic", subtitle: "French Summer", set: "Summer", rarity: "SSR", image: "assets/cards/summer-08-ssr.jpg", isDefault: true },
    { id: "card-summer-09-ssr", name: "Okinawa Pearl — Coral Breeze", subtitle: "Island Radiance", set: "Summer", rarity: "SSR", image: "assets/cards/summer-09-ssr.jpg", isDefault: true },
    { id: "card-summer-10-ssr", name: "Hawaii Aloha — Sunset Glow", subtitle: "Golden Coast", set: "Summer", rarity: "SSR", image: "assets/cards/summer-10-ssr.jpg", isDefault: true },

    { id: "card-summer-11-sr", name: "Poolside Mojito — Lime Spark", subtitle: "Summer Lounge", set: "Summer", rarity: "SR", image: "assets/cards/summer-11-sr.jpg", isDefault: true },
    { id: "card-summer-12-sr", name: "Palm Springs — Pastel Cabana", subtitle: "Retro Resort", set: "Summer", rarity: "SR", image: "assets/cards/summer-12-sr.jpg", isDefault: true },
    { id: "card-summer-13-sr", name: "Lagoon Breeze — Azure Wave", subtitle: "Crystal Coast", set: "Summer", rarity: "SR", image: "assets/cards/summer-13-sr.jpg", isDefault: true },
    { id: "card-summer-14-sr", name: "Yacht Club — Summer Deck", subtitle: "Sea Horizon", set: "Summer", rarity: "SR", image: "assets/cards/summer-14-sr.jpg", isDefault: true },
    { id: "card-summer-15-sr", name: "Copacabana — Samba Sun", subtitle: "Rio Beach Vibes", set: "Summer", rarity: "SR", image: "assets/cards/summer-15-sr.jpg", isDefault: true },
    { id: "card-summer-16-sr", name: "Ibiza Glow — Sunset Beach", subtitle: "Island Energy", set: "Summer", rarity: "SR", image: "assets/cards/summer-16-sr.jpg", isDefault: true },
    { id: "card-summer-17-sr", name: "Waikiki Surf — Wave Rider", subtitle: "Aloha Spirit", set: "Summer", rarity: "SR", image: "assets/cards/summer-17-sr.jpg", isDefault: true },
    { id: "card-summer-18-sr", name: "Maldives Blue — Coral Deck", subtitle: "Overwater Villa", set: "Summer", rarity: "SR", image: "assets/cards/summer-18-sr.jpg", isDefault: true },
    { id: "card-summer-19-sr", name: "Amalfi Lemon — Coast Chic", subtitle: "Sunny Escape", set: "Summer", rarity: "SR", image: "assets/cards/summer-19-sr.jpg", isDefault: true },
    { id: "card-summer-20-sr", name: "Jeju Breeze — Ocean Walk", subtitle: "Island Summer", set: "Summer", rarity: "SR", image: "assets/cards/summer-20-sr.jpg", isDefault: true },
    { id: "card-summer-21-sr", name: "Sanya Bay — Golden Sand", subtitle: "Tropical Sun", set: "Summer", rarity: "SR", image: "assets/cards/summer-21-sr.jpg", isDefault: true },
    { id: "card-summer-22-sr", name: "Gold Coast — Sunburst", subtitle: "Aussie Summer", set: "Summer", rarity: "SR", image: "assets/cards/summer-22-sr.jpg", isDefault: true },
    { id: "card-summer-23-sr", name: "Cancun Wave — Turquoise Aura", subtitle: "Caribbean Glow", set: "Summer", rarity: "SR", image: "assets/cards/summer-23-sr.jpg", isDefault: true },
    { id: "card-summer-24-sr", name: "Hua Hin Dawn — Peach Horizon", subtitle: "Thai Coast Vibes", set: "Summer", rarity: "SR", image: "assets/cards/summer-24-sr.jpg", isDefault: true }
  ];

  const SET_QUESTS = [
    {
      id: "quest-idol",
      title: "ครบเซ็ต Idol รุ่นแรก (4/4)",
      desc: "สะสมการ์ดเซ็ต Idol เริ่มต้น 4 ใบ (Jennie, Lisa, Ryujin, Lia)",
      badge: "👑 Idol Stan",
      rewardTokens: 3,
      requiredIds: ["card-jennie-ssr", "card-lisa-sr", "card-ryujin-sr", "card-lia-r"]
    },
    {
      id: "quest-chill",
      title: "ครบเซ็ต Chill (4/4)",
      desc: "สะสมการ์ดเซ็ต Chill ครบทั้ง 4 ใบ (Matcha, Desk, Sunset, Lo-Fi)",
      badge: "🌿 Cozy Curator",
      rewardTokens: 3,
      requiredIds: ["card-matcha-r", "card-desk-n", "card-sunset-n", "card-lofi-n"]
    },
    {
      id: "quest-glam",
      title: "ครบเซ็ต Glam ไทย & โกอินเตอร์ (5/5)",
      desc: "สะสมดาราตัวแม่ 5 ใบ (Mai Davika, Baifern, Han So-hee, Margot, Zendaya)",
      badge: "💄 Glam Muse",
      rewardTokens: 5,
      requiredIds: ["card-davika-ssr", "card-baifern-sr", "card-hansohee-ssr", "card-margot-ssr", "card-zendaya-ssr"]
    },
    {
      id: "quest-summer",
      title: "ครบเซ็ต Summer SSR (5/5)",
      desc: "สะสมการ์ดชุดว่ายน้ำระดับ SSR 5 ใบแรก (Malibu, Santorini, Miami, Phuket, Capri)",
      badge: "🏖️ Summer Queen",
      rewardTokens: 6,
      requiredIds: ["card-summer-01-ssr", "card-summer-02-ssr", "card-summer-03-ssr", "card-summer-04-ssr", "card-summer-05-ssr"]
    },
    {
      id: "quest-master",
      title: "นักสะสม MyHaven (8/8)",
      desc: "สะสมการ์ดชุดเริ่มต้นครบ 8 ใบแรก",
      badge: "✨ Haven Legend",
      rewardTokens: 5,
      requiredIds: DEFAULT_CARDS.slice(0, 8).map((c) => c.id)
    }
  ];

  function cloneDefaults() {
    return DEFAULT_CARDS.map((c) => ({ ...c }));
  }

  function getTodayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function normalizeState(raw) {
    const base = raw && typeof raw === "object" ? raw : {};
    const defaultById = Object.fromEntries(DEFAULT_CARDS.map((c) => [c.id, c]));

    let cards = Array.isArray(base.cards) && base.cards.length > 0
      ? base.cards
          .filter((c) => c && c.id && c.name && RARITY_META[c.rarity])
          .map((c) => ({
            ...c,
            set: c.set || defaultById[c.id]?.set || "Custom"
          }))
      : cloneDefaults();

    // Auto-merge any newly added default cards into existing saved pools
    const existingIds = new Set(cards.map((c) => c.id));
    DEFAULT_CARDS.forEach((def) => {
      if (!existingIds.has(def.id)) {
        cards.push({ ...def });
      }
    });

    const customBanners = Array.isArray(base.customBanners)
      ? base.customBanners.filter((b) => b && b.id && b.name)
      : [];

    const validBannerIds = [...BUILTIN_BANNERS.map((b) => b.id), ...customBanners.map((b) => b.id)];
    const activeBannerId = validBannerIds.includes(base.activeBannerId) ? base.activeBannerId : "standard";

    const owned = base.owned && typeof base.owned === "object" ? { ...base.owned } : {};
    const showcase = Array.isArray(base.showcase)
      ? base.showcase.filter((id) => (owned[id] || 0) > 0 && cards.some((c) => c.id === id)).slice(0, 3)
      : [];

    const claimedQuests = Array.isArray(base.claimedQuests) ? base.claimedQuests : [];

    return {
      tokens: typeof base.tokens === "number" && base.tokens >= 0 ? Math.floor(base.tokens) : 10,
      stardust: typeof base.stardust === "number" && base.stardust >= 0 ? Math.floor(base.stardust) : 0,
      lastDailyClaim: typeof base.lastDailyClaim === "string" ? base.lastDailyClaim : null,
      activeBannerId,
      customBanners,
      cards,
      owned,
      showcase,
      claimedQuests,
      equippedBadge: typeof base.equippedBadge === "string" ? base.equippedBadge : "",
      sfxEnabled: typeof base.sfxEnabled === "boolean" ? base.sfxEnabled : true,
      history: Array.isArray(base.history) ? base.history.slice(0, 40) : [],
      updatedAt: typeof base.updatedAt === "number" ? base.updatedAt : Date.now()
    };
  }

  function loadInitialState() {
    const v2 = storage.get(STORAGE_KEY, null);
    if (v2) return normalizeState(v2);
    const v1 = storage.get(LEGACY_KEY, null);
    if (v1) {
      const migrated = normalizeState(v1);
      storage.set(STORAGE_KEY, migrated);
      return migrated;
    }
    return normalizeState(null);
  }

  let state = loadInitialState();
  let activeSubtab = storage.get(SUBTAB_KEY, "pull");
  if (!["pull", "album", "quests", "manage"].includes(activeSubtab)) activeSubtab = "pull";

  let albumFilter = "ALL";
  let albumSetFilter = "ALL";
  let lastPullResults = [];
  let isPullAnimating = false;
  let pendingPullRarity = "N";
  let editingCardId = null;
  let newCardPendingImage = "";
  let firebaseSyncTimer = null;
  let sfxCtx = null;

  /* ==================== WEB AUDIO API SYNTH SFX ==================== */
  function getSfxContext() {
    if (!state.sfxEnabled) return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sfxCtx) sfxCtx = new AudioCtx();
    if (sfxCtx.state === "suspended") sfxCtx.resume().catch(() => {});
    return sfxCtx;
  }

  function playTone(ctx, freq, startOffset, duration, type = "sine", peakGain = 0.08) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffset);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime + startOffset);
    gain.gain.linearRampToValueAtTime(peakGain, ctx.currentTime + startOffset + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + startOffset + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime + startOffset);
    osc.stop(ctx.currentTime + startOffset + duration + 0.03);
  }

  function playGachaSfx(kind) {
    const ctx = getSfxContext();
    if (!ctx) return;

    if (kind === "open") {
      // Soft rising sparkle whoosh
      [330, 440, 587.33].forEach((f, i) => playTone(ctx, f, i * 0.07, 0.22, "triangle", 0.05));
      return;
    }
    if (kind === "SSR") {
      // Celebratory golden fanfare + shimmer bells
      const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
      chord.forEach((f, i) => playTone(ctx, f, i * 0.065, 0.72, i < 3 ? "triangle" : "sine", 0.075));
      return;
    }
    if (kind === "SR") {
      // Neon violet sparkle arpeggio
      [440, 554.37, 659.25, 880].forEach((f, i) => playTone(ctx, f, i * 0.06, 0.45, "triangle", 0.065));
      return;
    }
    if (kind === "R") {
      // Pastel two-note chime
      [523.25, 659.25].forEach((f, i) => playTone(ctx, f, i * 0.08, 0.34, "sine", 0.06));
      return;
    }
    // N: soft single chime
    playTone(ctx, 493.88, 0, 0.25, "sine", 0.05);
  }

  /* ==================== SSR FLASH & CONFETTI FX ==================== */
  function triggerSsrCelebration() {
    document.body.classList.remove("is-ssr-shake");
    void document.body.offsetWidth;
    document.body.classList.add("is-ssr-shake");
    setTimeout(() => document.body.classList.remove("is-ssr-shake"), 650);

    const overlay = document.getElementById("gacha-fx-overlay");
    if (!overlay) return;

    const colors = ["#FBBF24", "#A78BFA", "#F472B6", "#A3E635", "#38BDF8", "#FB923C"];
    const pieces = Array.from({ length: 34 }, (_, i) => {
      const left = (Math.random() * 96 + 2).toFixed(1);
      const delay = (Math.random() * 0.25).toFixed(2);
      const dur = (1.1 + Math.random() * 0.8).toFixed(2);
      const color = colors[i % colors.length];
      const rot = Math.round(Math.random() * 360);
      return `<span class="gacha-confetti" style="left:${left}%;background:${color};animation-delay:${delay}s;animation-duration:${dur}s;--rot:${rot}deg;"></span>`;
    }).join("");

    overlay.innerHTML = `<div class="gacha-ssr-flash"></div>${pieces}`;
    overlay.classList.add("is-active");
    setTimeout(() => {
      overlay.classList.remove("is-active");
      overlay.innerHTML = "";
    }, 2100);
  }

  /* ==================== 3D HOLO TILT INTERACTION ==================== */
  function bindHoloTilt(scopeEl) {
    if (!scopeEl) return;
    scopeEl.querySelectorAll(".holo-tilt").forEach((el) => {
      const handleMove = (e) => {
        const rect = el.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
        const ry = (px - 0.5) * 18;
        const rx = (0.5 - py) * 18;
        el.style.setProperty("--rx", `${rx.toFixed(2)}deg`);
        el.style.setProperty("--ry", `${ry.toFixed(2)}deg`);
        el.style.setProperty("--gx", `${(px * 100).toFixed(1)}%`);
        el.style.setProperty("--gy", `${(py * 100).toFixed(1)}%`);
        el.classList.add("is-tilting");
      };
      const handleLeave = () => {
        el.style.setProperty("--rx", "0deg");
        el.style.setProperty("--ry", "0deg");
        el.style.setProperty("--gx", "50%");
        el.style.setProperty("--gy", "50%");
        el.classList.remove("is-tilting");
      };
      el.addEventListener("pointermove", handleMove);
      el.addEventListener("pointerleave", handleLeave);
    });
  }

  /* ==================== PERSISTENCE & FIREBASE SYNC ==================== */
  function syncToFirebase() {
    if (!FB || !FB.isConfigured || !FB.db) return;
    const user = FB.getCurrentUser ? FB.getCurrentUser() : null;
    if (!user || !user.uid) return;
    if (typeof FB.isAuthorizedUser === "function" && !FB.isAuthorizedUser(user)) return;

    clearTimeout(firebaseSyncTimer);
    firebaseSyncTimer = setTimeout(() => {
      try {
        FB.db.ref(`gacha/${user.uid}`).set({
          tokens: state.tokens,
          stardust: state.stardust,
          lastDailyClaim: state.lastDailyClaim || "",
          activeBannerId: state.activeBannerId,
          customBanners: state.customBanners,
          cards: state.cards,
          owned: state.owned,
          showcase: state.showcase,
          claimedQuests: state.claimedQuests,
          equippedBadge: state.equippedBadge,
          sfxEnabled: state.sfxEnabled,
          history: state.history.slice(0, 30),
          updatedAt: state.updatedAt
        }).catch(() => {});
      } catch {
        // offline fallback
      }
    }, 350);
  }

  function loadFromFirebase(user) {
    if (!FB || !FB.isConfigured || !FB.db || !user || !user.uid) return;
    if (typeof FB.isAuthorizedUser === "function" && !FB.isAuthorizedUser(user)) return;

    FB.db
      .ref(`gacha/${user.uid}`)
      .once("value")
      .then((snap) => {
        const remote = snap.val();
        if (!remote) {
          syncToFirebase();
          return;
        }
        const normalized = normalizeState(remote);
        if (normalized.updatedAt > state.updatedAt) {
          state = normalized;
          storage.set(STORAGE_KEY, state);
          updateTopbarWallet();
          renderHomeShowcase();
          renderGachaView();
        } else if (state.updatedAt > normalized.updatedAt) {
          syncToFirebase();
        }
      })
      .catch(() => {});
  }

  function saveState() {
    state.updatedAt = Date.now();
    storage.set(STORAGE_KEY, state);
    updateTopbarWallet();
    renderHomeShowcase();
    syncToFirebase();
  }

  /* ==================== WALLET & TOKENS ==================== */
  function updateTopbarWallet(pop = false) {
    const tokenEl = document.getElementById("topbar-token-count");
    const dustEl = document.getElementById("topbar-dust-count");
    const pillBtn = document.getElementById("topbar-gacha-tokens");
    if (tokenEl) tokenEl.textContent = String(state.tokens);
    if (dustEl) dustEl.textContent = String(state.stardust);
    if (pillBtn && pop) {
      pillBtn.classList.remove("is-popping");
      void pillBtn.offsetWidth;
      pillBtn.classList.add("is-popping");
    }
  }

  function earnToken(reason = "", options = {}) {
    const amount = typeof options.amount === "number" && options.amount > 0 ? options.amount : 1;
    state.tokens += amount;
    saveState();
    updateTopbarWallet(true);
    if (!options.silent) {
      const label = reason ? `${reason} ` : "";
      toast(`✦ ${label}ได้รับ +${amount} เหรียญกาชา (คงเหลือ ${state.tokens})`, "success");
    }
    if (document.getElementById("view-gacha")?.classList.contains("is-active")) {
      renderGachaView();
    }
  }

  function canClaimDailyBonus() {
    return state.lastDailyClaim !== getTodayKey();
  }

  function claimDailyBonus() {
    if (!canClaimDailyBonus()) {
      toast("วันนี้รับเหรียญโบนัสรายวันไปแล้วนะ กลับมาใหม่พรุ่งนี้ ✦");
      return;
    }
    state.lastDailyClaim = getTodayKey();
    state.tokens += 1;
    saveState();
    updateTopbarWallet(true);
    playGachaSfx("R");
    toast("รับโบนัสรายวัน +1 เหรียญกาชาแล้ว! ✦", "success");
    renderGachaView();
  }

  /* ==================== BANNERS & WEIGHTED PULL ENGINE ==================== */
  function getAllBanners() {
    return [...BUILTIN_BANNERS, ...state.customBanners];
  }

  function getActiveBanner() {
    return getAllBanners().find((b) => b.id === state.activeBannerId) || BUILTIN_BANNERS[0];
  }

  function rollSingleCard(banner) {
    const rates = banner?.rates || { SSR: 5, SR: 15, R: 30, N: 50 };
    const featured = new Set(banner?.featuredIds || []);

    const availableByRarity = {};
    RARITY_ORDER.forEach((r) => {
      availableByRarity[r] = state.cards.filter((c) => c.rarity === r);
    });

    const activeRarities = RARITY_ORDER.filter((r) => availableByRarity[r].length > 0);
    if (activeRarities.length === 0) return null;

    const totalWeight = activeRarities.reduce((sum, r) => sum + (rates[r] ?? RARITY_META[r].weight), 0);
    let rand = Math.random() * totalWeight;
    let chosenRarity = activeRarities[activeRarities.length - 1];

    for (const r of activeRarities) {
      rand -= rates[r] ?? RARITY_META[r].weight;
      if (rand <= 0) {
        chosenRarity = r;
        break;
      }
    }

    const pool = availableByRarity[chosenRarity];
    // Featured cards on the active banner receive 2x selection weight within their rarity tier
    const weightedPool = [];
    pool.forEach((card) => {
      weightedPool.push(card);
      if (featured.has(card.id)) weightedPool.push(card);
    });
    return weightedPool[Math.floor(Math.random() * weightedPool.length)];
  }

  function executePull(count) {
    if (isPullAnimating) return;
    if (state.cards.length === 0) {
      toast("ยังไม่มีการ์ดในตู้ ลองเพิ่มการ์ดในหน้าจัดการก่อนนะ", "warn");
      return;
    }
    if (state.tokens < count) {
      toast(`เหรียญไม่พอ (ต้องการ ${count} เหรียญ · มี ${state.tokens} เหรียญ)`, "warn");
      return;
    }

    const banner = getActiveBanner();
    state.tokens -= count;
    const pulls = [];
    for (let i = 0; i < count; i++) {
      const card = rollSingleCard(banner);
      if (!card) continue;
      const prevCount = state.owned[card.id] || 0;
      state.owned[card.id] = prevCount + 1;
      const isNew = prevCount === 0;
      pulls.push({ card, isNew, ownedCount: state.owned[card.id] });
      state.history.unshift({
        id: `pull_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`,
        cardId: card.id,
        name: card.name,
        rarity: card.rarity,
        bannerName: banner.name,
        isNew,
        pulledAt: new Date().toISOString()
      });
    }
    state.history = state.history.slice(0, 40);
    saveState();

    const highestRarity = pulls.some((p) => p.card.rarity === "SSR")
      ? "SSR"
      : pulls.some((p) => p.card.rarity === "SR")
        ? "SR"
        : pulls.some((p) => p.card.rarity === "R")
          ? "R"
          : "N";

    pendingPullRarity = highestRarity;
    isPullAnimating = true;
    lastPullResults = [];
    playGachaSfx("open");
    renderGachaView();

    setTimeout(() => {
      isPullAnimating = false;
      lastPullResults = pulls;
      renderGachaView();
      playGachaSfx(highestRarity);
      if (highestRarity === "SSR") {
        triggerSsrCelebration();
        toast("✨ JACKPOT!! คุณสุ่มได้การ์ดระดับ SSR!", "success");
      } else if (highestRarity === "SR") {
        toast("💜 ยินดีด้วย! สุ่มได้การ์ดระดับ SR!", "success");
      }
    }, 760);
  }

  /* ==================== RECYCLE, CRAFT, SHOWCASE & QUESTS ==================== */
  function recycleCard(cardId) {
    const card = state.cards.find((c) => c.id === cardId);
    const count = state.owned[cardId] || 0;
    if (!card || count <= 1) {
      toast("ต้องมีใบซ้ำมากกว่า 1 ใบจึงจะย่อยได้", "warn");
      return;
    }
    const dustGain = RARITY_META[card.rarity]?.dustRecycle || 10;
    state.owned[cardId] = count - 1;
    state.stardust += dustGain;
    saveState();
    playGachaSfx("R");
    toast(`ย่อย "${card.name}" ได้รับ +${dustGain} เศษดาว ✧`, "success");
    renderGachaView();
  }

  function getTotalDuplicateCount() {
    return state.cards.reduce((sum, c) => sum + Math.max(0, (state.owned[c.id] || 0) - 1), 0);
  }

  function recycleAllDuplicates() {
    let totalCards = 0;
    let totalDust = 0;
    state.cards.forEach((card) => {
      const count = state.owned[card.id] || 0;
      if (count > 1) {
        const extra = count - 1;
        state.owned[card.id] = 1;
        totalCards += extra;
        totalDust += extra * (RARITY_META[card.rarity]?.dustRecycle || 10);
      }
    });
    if (totalCards === 0) {
      toast("ยังไม่มีการ์ดซ้ำให้ย่อยในตอนนี้");
      return;
    }
    state.stardust += totalDust;
    saveState();
    playGachaSfx("SR");
    toast(`ย่อยการ์ดซ้ำ ${totalCards} ใบ ได้รับ +${totalDust} เศษดาว ✧`, "success");
    renderGachaView();
  }

  function craftCardWithDust(cardId) {
    const card = state.cards.find((c) => c.id === cardId);
    if (!card) return;
    if ((state.owned[cardId] || 0) > 0) {
      toast("คุณมีการ์ดใบนี้อยู่แล้ว");
      return;
    }
    const cost = RARITY_META[card.rarity]?.dustCraft || 60;
    if (state.stardust < cost) {
      toast(`เศษดาวไม่พอ (ต้องการ ${cost} ✧ · มี ${state.stardust} ✧) — ลองย่อยการ์ดซ้ำก่อนนะ`, "warn");
      return;
    }
    state.stardust -= cost;
    state.owned[cardId] = 1;
    saveState();
    playGachaSfx(card.rarity);
    if (card.rarity === "SSR") triggerSsrCelebration();
    toast(`แลกปลดล็อก "${card.name}" (${card.rarity}) สำเร็จแล้ว! ✧`, "success");
    renderGachaView();
  }

  function toggleShowcase(cardId) {
    if ((state.owned[cardId] || 0) <= 0) return;
    const idx = state.showcase.indexOf(cardId);
    if (idx >= 0) {
      state.showcase.splice(idx, 1);
      saveState();
      toast("ถอดการ์ดออกจากช่อง Bias Showcase แล้ว");
      renderGachaView();
      return;
    }
    if (state.showcase.length >= 3) {
      toast("แปะโชว์การ์ดโปรดได้สูงสุด 3 ใบ (ถอดใบเก่าออกก่อนนะ)", "warn");
      return;
    }
    state.showcase.push(cardId);
    saveState();
    toast("ตั้งเป็นการ์ดโปรดโชว์หน้า Home & Chat แล้ว ★", "success");
    renderGachaView();
  }

  function isQuestCompleted(q) {
    return q.requiredIds.every((id) => (state.owned[id] || 0) > 0);
  }

  function claimQuest(questId) {
    const quest = SET_QUESTS.find((q) => q.id === questId);
    if (!quest) return;
    if (!isQuestCompleted(quest)) {
      toast("ยังสะสมการ์ดในเซ็ตนี้ไม่ครบ", "warn");
      return;
    }
    if (state.claimedQuests.includes(questId)) return;
    state.claimedQuests.push(questId);
    state.tokens += quest.rewardTokens;
    if (!state.equippedBadge) state.equippedBadge = quest.badge;
    saveState();
    updateTopbarWallet(true);
    playGachaSfx("SSR");
    toast(`ปลดล็อกฉายา ${quest.badge} + รับโบนัส +${quest.rewardTokens} เหรียญ! ✦`, "success");
    renderGachaView();
  }

  function equipBadge(badgeText) {
    state.equippedBadge = state.equippedBadge === badgeText ? "" : badgeText;
    saveState();
    toast(state.equippedBadge ? `สวมใส่ฉายา "${state.equippedBadge}" แล้ว` : "ถอดฉายาออกแล้ว");
    renderGachaView();
  }

  /* ==================== SHARE & FRIEND GIFT TO CHAT ==================== */
  function sendCardToChat(cardId, mode = "showcase") {
    const card = state.cards.find((c) => c.id === cardId);
    if (!card) return;
    if (!window.MyHavenHangout || typeof window.MyHavenHangout.sendGachaCardToChat !== "function") {
      toast("ไม่พบโมดูลห้องแชท", "warn");
      return;
    }

    if (mode === "gift") {
      const count = state.owned[cardId] || 0;
      if (count <= 1) {
        toast("ต้องมีใบซ้ำ (>1 ใบ) เพื่อส่งมอบให้เพื่อน หรือกด 'ส่งอวดลงแชท' แทนนะ", "warn");
        return;
      }
      state.owned[cardId] = count - 1;
      saveState();
      renderGachaView();
    }

    window.MyHavenHangout.sendGachaCardToChat({
      id: card.id,
      name: card.name,
      subtitle: card.subtitle || "",
      set: card.set || "Custom",
      rarity: card.rarity,
      image: card.image,
      ownedCount: state.owned[card.id] || 1,
      mode
    });
  }

  function receiveGiftCard(cardData) {
    if (!cardData || !cardData.cardName) return false;
    let target = state.cards.find((c) => c.id === cardData.cardId || c.name === cardData.cardName);
    if (!target) {
      target = {
        id: cardData.cardId || `card-gift-${Date.now()}`,
        name: cardData.cardName,
        subtitle: cardData.subtitle || "Gift from Friend",
        set: cardData.set || "Custom",
        rarity: RARITY_META[cardData.rarity] ? cardData.rarity : "N",
        image: cardData.image || "",
        isDefault: false
      };
      state.cards.unshift(target);
    }
    state.owned[target.id] = (state.owned[target.id] || 0) + 1;
    saveState();
    playGachaSfx(target.rarity);
    toast(`🎁 รับการ์ด "${target.name}" (${target.rarity}) เข้าสมุดสะสมแล้ว!`, "success");
    if (document.getElementById("view-gacha")?.classList.contains("is-active")) {
      renderGachaView();
    }
    return true;
  }

  function getProfileMeta() {
    const biasCards = state.showcase
      .map((id) => state.cards.find((c) => c.id === id))
      .filter(Boolean);
    return {
      primaryBias: biasCards[0] || null,
      biasCards,
      equippedBadge: state.equippedBadge || ""
    };
  }

  /* ==================== IMAGE COMPRESSION HELPER ==================== */
  function compressImageFile(file, maxDim = 540, quality = 0.78) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith("image/")) {
        reject(new Error("กรุณาเลือกไฟล์รูปภาพ (.jpg, .png, .webp)"));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("อ่านไฟล์รูปไม่สำเร็จ"));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("ไม่สามารถโหลดรูปภาพนี้ได้"));
        img.onload = () => {
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            if (width >= height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          canvas.getContext("2d").drawImage(img, 0, 0, width, height);
          let dataUrl = "";
          try {
            dataUrl = canvas.toDataURL("image/webp", quality);
            if (!dataUrl.startsWith("data:image/webp")) dataUrl = canvas.toDataURL("image/jpeg", quality);
          } catch {
            dataUrl = canvas.toDataURL("image/jpeg", quality);
          }
          resolve(dataUrl);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  /* ==================== CARD ART MARKUP (HOLO + FALLBACK) ==================== */
  function renderCardArtHtml(card, locked = false, enableHolo = true) {
    const rLower = (card.rarity || "N").toLowerCase();
    const isHolo = enableHolo && !locked && (card.rarity === "SR" || card.rarity === "SSR");
    const safeImg = escapeHtml(card.image || "");
    const safeName = escapeHtml(card.name || "Photo Card");
    const safeSub = escapeHtml(card.subtitle || "");

    return `
      <div class="gacha-art-frame rarity-${rLower} ${locked ? "is-locked" : ""} ${!safeImg ? "is-fallback" : ""} ${isHolo ? "holo-tilt" : ""}">
        <div class="gacha-card-fallback rarity-${rLower}" aria-hidden="true">
          <span class="gacha-fb-sparkle">✦</span>
          <span class="gacha-fb-rarity">${escapeHtml(card.rarity)}</span>
          <strong class="gacha-fb-title">${safeName}</strong>
          ${safeSub ? `<span class="gacha-fb-sub">${safeSub}</span>` : ""}
        </div>
        ${
          safeImg
            ? `<img
                src="${safeImg}"
                alt="${safeName}"
                class="gacha-card-img"
                loading="lazy"
                onerror="this.classList.add('is-broken');this.parentElement.classList.add('is-fallback');"
              />`
            : ""
        }
        ${isHolo ? `<div class="holo-sheen" aria-hidden="true"></div><div class="holo-sparkles" aria-hidden="true"><span>✦</span><span>✧</span><span>✦</span></div>` : ""}
        ${locked ? `<div class="gacha-lock-overlay"><span class="gacha-lock-pill">🔒 ล็อกอยู่</span></div>` : ""}
        <span class="gacha-rarity-badge rarity-${rLower}">${escapeHtml(card.rarity)}</span>
      </div>
    `;
  }

  /* ==================== HOME PROFILE & BIAS SHOWCASE ==================== */
  function renderHomeShowcase() {
    const mount = document.getElementById("home-gacha-showcase");
    if (!mount) return;

    const biasCards = state.showcase
      .map((id) => state.cards.find((c) => c.id === id))
      .filter(Boolean);

    const uniqueOwned = state.cards.filter((c) => (state.owned[c.id] || 0) > 0).length;

    const slotsHtml = [0, 1, 2]
      .map((idx) => {
        const card = biasCards[idx];
        if (!card) {
          return `
            <button type="button" class="home-bias-slot is-empty" data-open-gacha-album title="เลือกการ์ดโปรดในหน้า Gacha">
              <span>+</span>
              <small>Bias #${idx + 1}</small>
            </button>
          `;
        }
        const rLower = card.rarity.toLowerCase();
        return `
          <button type="button" class="home-bias-slot is-filled rarity-${rLower}" data-home-preview="${escapeHtml(card.id)}" title="${escapeHtml(card.name)}">
            <img src="${escapeHtml(card.image || "")}" alt="${escapeHtml(card.name)}" onerror="this.style.display='none';" />
            <span class="home-bias-tag rarity-${rLower}">${escapeHtml(card.rarity)}</span>
          </button>
        `;
      })
      .join("");

    mount.innerHTML = `
      <div class="home-showcase-bar">
        <div class="home-showcase-left">
          <div class="home-showcase-title-row">
            <span class="home-showcase-kicker">MY BIAS SHOWCASE</span>
            ${state.equippedBadge ? `<span class="gacha-badge-pill">${escapeHtml(state.equippedBadge)}</span>` : ""}
          </div>
          <div class="home-showcase-meta">
            สะสมแล้ว <strong>${uniqueOwned}/${state.cards.length}</strong> ใบ · เหรียญ <strong>✦ ${state.tokens}</strong> · เศษดาว <strong>✧ ${state.stardust}</strong>
          </div>
        </div>
        <div class="home-bias-slots">${slotsHtml}</div>
        <button type="button" class="btn-pill btn-gacha-violet btn-sm" id="home-open-gacha-btn">✦ ไปตู้กาชา</button>
      </div>
    `;

    mount.querySelector("#home-open-gacha-btn")?.addEventListener("click", () => switchTab("gacha"));
    mount.querySelectorAll("[data-open-gacha-album]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeSubtab = "album";
        storage.set(SUBTAB_KEY, "album");
        renderGachaView();
        switchTab("gacha");
      });
    });
    mount.querySelectorAll("[data-home-preview]").forEach((btn) => {
      btn.addEventListener("click", () => openCardModal(btn.dataset.homePreview));
    });
  }

  /* ==================== FULLSCREEN CARD PREVIEW MODAL ==================== */
  function openCardModal(cardId) {
    const card = state.cards.find((c) => c.id === cardId);
    const modal = document.getElementById("gacha-card-modal");
    if (!card || !modal) return;

    const count = state.owned[card.id] || 0;
    const isFav = state.showcase.includes(card.id);
    const rLower = card.rarity.toLowerCase();
    const dustVal = RARITY_META[card.rarity]?.dustRecycle || 10;

    modal.innerHTML = `
      <div class="modal-card gacha-preview-modal rarity-${rLower}" role="dialog" aria-modal="true" aria-label="${escapeHtml(card.name)}">
        <div class="gacha-preview-head">
          <span class="gacha-rarity-badge rarity-${rLower}" style="position:static;">${escapeHtml(card.rarity)} · ${escapeHtml(card.set || "Custom")}</span>
          <button type="button" class="icon-del-btn" id="gacha-modal-close" title="ปิด">✕</button>
        </div>

        <div class="gacha-preview-stage">
          ${renderCardArtHtml(card, false, true)}
        </div>

        <div class="gacha-preview-info">
          <h3 class="gacha-preview-name">${escapeHtml(card.name)}</h3>
          ${card.subtitle ? `<p class="gacha-preview-sub">${escapeHtml(card.subtitle)}</p>` : ""}
          <div class="gacha-preview-meta">
            <span class="count-pill">ครอบครองแล้ว ×${count}</span>
            <span class="count-pill">เซ็ต ${escapeHtml(card.set || "Custom")}</span>
          </div>
        </div>

        <div class="gacha-preview-actions" style="flex-wrap:wrap;">
          <button type="button" class="btn-pill ${isFav ? "btn-gacha-lime" : "btn-ghost"} btn-sm" id="gacha-modal-fav-btn" style="flex:1;">
            ${isFav ? "★ แปะโชว์แล้ว" : "☆ ตั้งการ์ดโปรด"}
          </button>
          <button type="button" class="btn-pill btn-gacha-violet btn-sm" id="gacha-modal-share-btn" style="flex:1;">ส่งอวดลงแชท 💬</button>
        </div>
        ${
          count > 1
            ? `
              <div class="gacha-preview-actions">
                <button type="button" class="btn-pill btn-ghost btn-sm" id="gacha-modal-recycle-btn" style="flex:1;">✧ ย่อย 1 ใบ (+${dustVal} เศษดาว)</button>
                <button type="button" class="btn-pill btn-gacha-peach btn-sm" id="gacha-modal-gift-btn" style="flex:1;">🎁 ส่งมอบให้เพื่อน</button>
              </div>
            `
            : ""
        }
      </div>
    `;

    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    bindHoloTilt(modal);

    const close = () => {
      modal.classList.remove("is-open");
      modal.setAttribute("aria-hidden", "true");
    };

    modal.querySelector("#gacha-modal-close")?.addEventListener("click", close);
    modal.querySelector("#gacha-modal-fav-btn")?.addEventListener("click", () => {
      toggleShowcase(card.id);
      openCardModal(card.id);
    });
    modal.querySelector("#gacha-modal-share-btn")?.addEventListener("click", () => {
      close();
      sendCardToChat(card.id, "showcase");
    });
    modal.querySelector("#gacha-modal-gift-btn")?.addEventListener("click", () => {
      close();
      sendCardToChat(card.id, "gift");
    });
    modal.querySelector("#gacha-modal-recycle-btn")?.addEventListener("click", () => {
      recycleCard(card.id);
      openCardModal(card.id);
    });
    modal.onclick = (e) => {
      if (e.target === modal) close();
    };
  }

  /* ==================== SUBTAB 1: PULL MACHINE + BANNERS ==================== */
  function renderPullPanel() {
    const dailyReady = canClaimDailyBonus();
    const banner = getActiveBanner();
    const allBanners = getAllBanners();
    const rates = banner.rates || { SSR: 5, SR: 15, R: 30, N: 50 };
    const totalOwnedUnique = state.cards.filter((c) => (state.owned[c.id] || 0) > 0).length;

    const bannerTabsHtml = allBanners
      .map((b) => {
        const isActive = b.id === banner.id;
        return `
          <button type="button" class="gacha-banner-chip ${isActive ? "is-active" : ""}" data-select-banner="${escapeHtml(b.id)}">
            <span class="gacha-banner-chip-name">${escapeHtml(b.name)}</span>
            <span class="gacha-banner-chip-tag">${escapeHtml(b.tag || "CUSTOM")}</span>
          </button>
        `;
      })
      .join("");

    let stageContent = "";
    if (isPullAnimating) {
      const fxClass = `fx-${pendingPullRarity.toLowerCase()}`;
      stageContent = `
        <div class="gacha-opening-stage ${fxClass}">
          <div class="gacha-pack-burst ${fxClass}"></div>
          <div class="gacha-pack-capsule is-opening ${fxClass}">
            <span class="gacha-pack-star">✦</span>
            <span class="gacha-pack-label">${escapeHtml(banner.tag || "MYHAVEN")}</span>
          </div>
          <p class="gacha-opening-text">กำลังเปิดซองการ์ด...</p>
        </div>
      `;
    } else if (lastPullResults.length > 0) {
      const isSingle = lastPullResults.length === 1;
      stageContent = `
        <div class="gacha-results-grid ${isSingle ? "is-single" : "is-multi"}">
          ${lastPullResults
            .map((res, idx) => {
              const rLower = res.card.rarity.toLowerCase();
              return `
                <article class="gacha-result-card rarity-${rLower}" style="animation-delay:${idx * 95}ms;">
                  <div class="gacha-card-click" data-gacha-preview="${escapeHtml(res.card.id)}" title="คลิกเพื่อดูการ์ดเต็มใบ">
                    ${renderCardArtHtml(res.card, false, true)}
                    ${res.isNew ? `<span class="gacha-new-badge">NEW</span>` : `<span class="gacha-dup-badge">×${res.ownedCount}</span>`}
                  </div>
                  <div class="gacha-card-foot">
                    <div class="gacha-card-name">${escapeHtml(res.card.name)}</div>
                    <button type="button" class="btn-pill btn-ghost btn-sm gacha-send-btn" data-gacha-share="${escapeHtml(res.card.id)}">
                      ส่งอวดลงแชท
                    </button>
                  </div>
                </article>
              `;
            })
            .join("")}
        </div>
      `;
    } else {
      stageContent = `
        <div class="gacha-idle-stage">
          <div class="gacha-pack-capsule ${banner.id === "special-rateup" ? "is-rateup" : ""}">
            <span class="gacha-pack-star">✦</span>
            <span class="gacha-pack-label">${escapeHtml(banner.tag || "PHOTO CARD")}</span>
            <span class="gacha-pack-sub">${escapeHtml(banner.name.slice(0, 18))}</span>
          </div>
          <div class="gacha-idle-copy">
            <h3>${escapeHtml(banner.name)}</h3>
            <p>${escapeHtml(banner.desc || "สุ่มการ์ดไอดอลและมุมโปรดสุดโคซี่ พร้อมเอฟเฟกต์ 3D Holo สำหรับ SR & SSR")}</p>
          </div>
        </div>
      `;
    }

    const historyHtml = state.history.length
      ? state.history
          .slice(0, 10)
          .map((h) => {
            const rLower = (h.rarity || "N").toLowerCase();
            return `
              <li class="gacha-history-item">
                <span class="gacha-rarity-chip rarity-${rLower}">${escapeHtml(h.rarity)}</span>
                <span class="gacha-history-name">${escapeHtml(h.name)}</span>
                ${h.isNew ? `<span class="gacha-history-new">NEW</span>` : ""}
              </li>
            `;
          })
          .join("")
      : `<li class="empty-state" style="padding:12px;">ยังไม่มีประวัติการสุ่ม ลองสุ่มใบแรกได้เลย!</li>`;

    return `
      <div class="gacha-banner-strip" role="tablist" aria-label="เลือกตู้สุ่ม">
        ${bannerTabsHtml}
      </div>

      <div class="gacha-pull-layout">
        <article class="bento-card gacha-machine-card">
          <div class="gacha-top-strip">
            <div class="gacha-wallet-group">
              <div class="gacha-token-wallet">
                <span class="gacha-wallet-coin">✦</span>
                <div>
                  <div class="gacha-wallet-label">เหรียญสุ่ม</div>
                  <div class="gacha-wallet-val"><span id="gacha-inline-token-count">${state.tokens}</span></div>
                </div>
              </div>
              <div class="gacha-token-wallet">
                <span class="gacha-wallet-coin is-dust">✧</span>
                <div>
                  <div class="gacha-wallet-label">เศษดาว</div>
                  <div class="gacha-wallet-val">${state.stardust}</div>
                </div>
              </div>
            </div>

            <div class="gacha-wallet-actions">
              <button type="button" class="btn-pill btn-ghost btn-sm" id="gacha-sfx-toggle" title="เปิด/ปิดเสียงเอฟเฟกต์">
                ${state.sfxEnabled ? "🔊 เสียงเปิด" : "🔇 ปิดเสียง"}
              </button>
              <button
                type="button"
                class="btn-pill ${dailyReady ? "btn-gacha-lime" : "btn-ghost"} btn-sm"
                id="gacha-daily-btn"
                ${dailyReady ? "" : "disabled"}
              >
                ${dailyReady ? "🎁 โบนัสรายวัน (+1)" : "✓ รับวันนี้แล้ว"}
              </button>
              <span class="count-pill">สะสม ${totalOwnedUnique}/${state.cards.length}</span>
            </div>
          </div>

          <div class="gacha-rates-bar" aria-label="อัตราการสุ่มของตู้ปัจจุบัน">
            <span class="gacha-rate-pill rarity-ssr">SSR ${rates.SSR}%</span>
            <span class="gacha-rate-pill rarity-sr">SR ${rates.SR}%</span>
            <span class="gacha-rate-pill rarity-r">R ${rates.R}%</span>
            <span class="gacha-rate-pill rarity-n">N ${rates.N}%</span>
          </div>

          <div class="gacha-stage-box">
            ${stageContent}
          </div>

          <div class="gacha-pull-buttons">
            <button type="button" class="btn-pill btn-gacha-violet gacha-pull-cta" id="gacha-pull-1" ${isPullAnimating ? "disabled" : ""}>
              ✦ สุ่ม 1 ครั้ง (1 เหรียญ)
            </button>
            <button type="button" class="btn-pill btn-gacha-peach gacha-pull-cta" id="gacha-pull-5" ${isPullAnimating ? "disabled" : ""}>
              ✦ สุ่ม 5 ครั้ง (5 เหรียญ)
            </button>
          </div>
        </article>

        <article class="bento-card gacha-side-card">
          <div class="card-header" style="margin-bottom:12px;">
            <div class="card-title-group">
              <span class="card-badge badge-violet">HOW TO EARN</span>
              <h2 class="card-title">วิธีรับเหรียญ &amp; เศษดาว</h2>
            </div>
          </div>
          <ul class="gacha-earn-list">
            <li><span class="gacha-earn-dot tone-sage">✓</span><span>ติ๊กงาน <strong>To-Do List</strong> หน้า Home เสร็จ (+1 เหรียญ)</span></li>
            <li><span class="gacha-earn-dot tone-violet">⏱</span><span>จบ <strong>Pomodoro Focus</strong> 1 รอบ (+1 เหรียญ)</span></li>
            <li><span class="gacha-earn-dot tone-peach">✧</span><span>ย่อยใบซ้ำใน <strong>สมุดสะสม</strong> เป็นเศษดาวเพื่อแลกใบที่ยังขาด</span></li>
          </ul>

          <div class="meal-subpanel" style="margin-top:18px;">
            <div class="subpanel-head">
              <h3>ประวัติการสุ่มล่าสุด</h3>
              <span class="quiet-meta">${state.history.length} ครั้ง</span>
            </div>
            <ul class="gacha-history-list">${historyHtml}</ul>
          </div>
        </article>
      </div>
    `;
  }

  /* ==================== SUBTAB 2: COLLECTION BINDER ==================== */
  function renderAlbumPanel() {
    const totalCards = state.cards.length;
    const ownedUnique = state.cards.filter((c) => (state.owned[c.id] || 0) > 0).length;
    const pct = totalCards > 0 ? Math.round((ownedUnique / totalCards) * 100) : 0;
    const dupCount = getTotalDuplicateCount();

    const sets = ["ALL", ...Array.from(new Set(state.cards.map((c) => c.set || "Custom")))];
    const filtered = state.cards.filter((c) => {
      const rOk = albumFilter === "ALL" || c.rarity === albumFilter;
      const sOk = albumSetFilter === "ALL" || (c.set || "Custom") === albumSetFilter;
      return rOk && sOk;
    });

    const cardsHtml = filtered.length
      ? filtered
          .map((card) => {
            const count = state.owned[card.id] || 0;
            const owned = count > 0;
            const isFav = state.showcase.includes(card.id);
            const rLower = card.rarity.toLowerCase();
            const craftCost = RARITY_META[card.rarity]?.dustCraft || 60;
            const recycleVal = RARITY_META[card.rarity]?.dustRecycle || 10;

            return `
              <article class="gacha-album-card rarity-${rLower} ${owned ? "is-owned" : "is-unowned"}">
                <div class="gacha-card-click" ${owned ? `data-gacha-preview="${escapeHtml(card.id)}" title="คลิกเพื่อดูเต็มใบ"` : ""}>
                  ${renderCardArtHtml(card, !owned, true)}
                  ${owned && count > 1 ? `<span class="gacha-dup-badge">×${count}</span>` : ""}
                  ${owned && isFav ? `<span class="gacha-fav-badge" title="แปะโชว์หน้า Home & Chat">★</span>` : ""}
                </div>
                <div class="gacha-album-meta">
                  <div class="gacha-card-name">${owned ? escapeHtml(card.name) : "??? (ยังไม่ปลดล็อก)"}</div>
                  <div class="gacha-album-subrow">
                    <span class="quiet-meta">${escapeHtml(card.set || "Custom")} · ${escapeHtml(card.rarity)}</span>
                    ${
                      owned
                        ? `<button type="button" class="text-btn" data-gacha-fav="${escapeHtml(card.id)}">${isFav ? "★ โปรด" : "☆ โปรด"}</button>`
                        : `<button type="button" class="text-btn gacha-craft-btn" data-gacha-craft="${escapeHtml(card.id)}" title="ใช้เศษดาวปลดล็อกการ์ดใบนี้">แลก ${craftCost}✧</button>`
                    }
                  </div>
                  ${
                    owned
                      ? `
                        <div class="gacha-album-actions">
                          <button type="button" class="btn-pill btn-ghost btn-sm" data-gacha-share="${escapeHtml(card.id)}" style="flex:1;padding:4px 8px;font-size:0.72rem;">อวดแชท</button>
                          ${
                            count > 1
                              ? `<button type="button" class="btn-pill btn-ghost btn-sm" data-gacha-recycle="${escapeHtml(card.id)}" title="ย่อยใบซ้ำ +${recycleVal}✧" style="padding:4px 8px;font-size:0.72rem;">ย่อย +${recycleVal}✧</button>`
                              : ""
                          }
                        </div>
                      `
                      : ""
                  }
                </div>
              </article>
            `;
          })
          .join("")
      : `<div class="empty-state" style="grid-column:1/-1;">ไม่มีการ์ดในตัวกรองนี้</div>`;

    return `
      <article class="bento-card" style="margin-bottom:20px;">
        <div class="gacha-album-head">
          <div>
            <h2 class="card-title" style="margin-bottom:4px;">สมุดสะสม (Collection Binder)</h2>
            <p class="view-subtitle" style="margin:0;">
              สะสมครบ <strong>${ownedUnique} / ${totalCards}</strong> ใบ (${pct}%) · เศษดาว <strong>✧ ${state.stardust}</strong> · Bias Showcase <strong>${state.showcase.length}/3</strong>
            </p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <button type="button" class="btn-pill ${dupCount > 0 ? "btn-gacha-peach" : "btn-ghost"} btn-sm" id="gacha-recycle-all-btn" ${dupCount > 0 ? "" : "disabled"}>
              ✧ ย่อยใบซ้ำทั้งหมด (${dupCount} ใบ)
            </button>
          </div>
        </div>

        <div class="progress-bar-track" style="margin:14px 0;">
          <div class="progress-fill gacha-progress-fill" style="width:${pct}%;"></div>
        </div>

        <div class="gacha-filter-bars">
          <div class="gacha-filter-row" role="group" aria-label="กรองระดับ">
            ${["ALL", "SSR", "SR", "R", "N"]
              .map((f) => `<button type="button" class="pill-chip ${albumFilter === f ? "is-active" : ""}" data-album-filter="${f}">${f === "ALL" ? "ทุกระดับ" : f}</button>`)
              .join("")}
          </div>
          <div class="gacha-filter-row" role="group" aria-label="กรองเซ็ต">
            ${sets
              .map((s) => `<button type="button" class="pill-chip ${albumSetFilter === s ? "is-active" : ""}" data-album-set="${escapeHtml(s)}">${s === "ALL" ? "ทุกเซ็ต" : `เซ็ต ${escapeHtml(s)}`}</button>`)
              .join("")}
          </div>
        </div>
      </article>

      <div class="gacha-album-grid">${cardsHtml}</div>
    `;
  }

  /* ==================== SUBTAB 3: SET QUESTS & ACHIEVEMENTS ==================== */
  function renderQuestsPanel() {
    const questsHtml = SET_QUESTS.map((q) => {
      const ownedInSet = q.requiredIds.filter((id) => (state.owned[id] || 0) > 0).length;
      const totalInSet = q.requiredIds.length;
      const pct = Math.round((ownedInSet / totalInSet) * 100);
      const done = ownedInSet >= totalInSet;
      const claimed = state.claimedQuests.includes(q.id);
      const equipped = state.equippedBadge === q.badge;

      return `
        <article class="bento-card gacha-quest-card ${claimed ? "is-claimed" : ""}">
          <div class="gacha-quest-top">
            <div>
              <span class="gacha-badge-pill">${escapeHtml(q.badge)}</span>
              <h3 class="card-title" style="margin:8px 0 4px;">${escapeHtml(q.title)}</h3>
              <p class="view-subtitle" style="margin:0;">${escapeHtml(q.desc)}</p>
            </div>
            <span class="count-pill">+${q.rewardTokens} เหรียญ ✦</span>
          </div>

          <div class="progress-bar-track" style="margin:14px 0 10px;">
            <div class="progress-fill gacha-progress-fill" style="width:${pct}%;"></div>
          </div>

          <div class="gacha-quest-foot">
            <span class="quiet-meta">ความคืบหน้า ${ownedInSet} / ${totalInSet} ใบ</span>
            ${
              claimed
                ? `<button type="button" class="btn-pill ${equipped ? "btn-gacha-lime" : "btn-ghost"} btn-sm" data-equip-badge="${escapeHtml(q.badge)}">
                    ${equipped ? "✓ กำลังสวมใส่ฉายานี้" : "สวมใส่ฉายานี้"}
                  </button>`
                : `<button type="button" class="btn-pill ${done ? "btn-gacha-violet" : "btn-ghost"} btn-sm" data-claim-quest="${escapeHtml(q.id)}" ${done ? "" : "disabled"}>
                    ${done ? `🎁 รับรางวัล (+${q.rewardTokens} เหรียญ)` : "ยังไม่ครบเซ็ต"}
                  </button>`
            }
          </div>
        </article>
      `;
    }).join("");

    return `
      <div class="gacha-quests-grid">
        ${questsHtml}
      </div>
    `;
  }

  /* ==================== SUBTAB 4: MANAGE POOL & CUSTOM BANNERS ==================== */
  function renderManagePanel() {
    const customBannerListHtml = state.customBanners.length
      ? state.customBanners
          .map(
            (b) => `
              <div class="gacha-custom-banner-row">
                <div>
                  <strong>${escapeHtml(b.name)}</strong>
                  <div class="quiet-meta">Rate-Up ${b.featuredIds?.length || 0} ใบ · SSR ${b.rates?.SSR || 10}% / SR ${b.rates?.SR || 30}%</div>
                </div>
                <button type="button" class="icon-del-btn" data-del-banner="${escapeHtml(b.id)}" title="ลบตู้พิเศษนี้">✕</button>
              </div>
            `
          )
          .join("")
      : `<div class="quiet-meta">ยังไม่มีตู้ Custom Banner — สร้างตู้เฉพาะกิจด้านบนได้เลย</div>`;

    const cardsListHtml = state.cards
      .map((card) => {
        const isEditing = editingCardId === card.id;
        const rLower = card.rarity.toLowerCase();
        return `
          <article class="bento-card gacha-manage-item">
            <div class="gacha-manage-row">
              <div class="gacha-manage-thumb">${renderCardArtHtml(card, false, false)}</div>
              <div class="gacha-manage-info">
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <span class="gacha-rarity-chip rarity-${rLower}">${escapeHtml(card.rarity)}</span>
                  <strong>${escapeHtml(card.name)}</strong>
                </div>
                <div class="quiet-meta" style="margin-top:4px;">เซ็ต ${escapeHtml(card.set || "Custom")} · ${escapeHtml(card.subtitle || "ไม่มีคำโปรย")}</div>
                <div class="gacha-manage-actions">
                  <button type="button" class="btn-pill btn-ghost btn-sm" data-manage-edit="${escapeHtml(card.id)}">
                    ${isEditing ? "ปิดหน้าต่างแก้ไข" : "แก้ไขรูป"}
                  </button>
                  ${
                    !card.isDefault
                      ? `<button type="button" class="btn-pill btn-ghost btn-sm" data-manage-delete="${escapeHtml(card.id)}" style="color:var(--pink);">ลบการ์ด</button>`
                      : ""
                  }
                </div>
              </div>
            </div>

            ${
              isEditing
                ? `
                  <div class="gacha-edit-drawer">
                    <div class="gacha-edit-grid">
                      <div>
                        <label class="gacha-field-label">อัปโหลดรูปจากเครื่อง (บีบอัดอัตโนมัติ)</label>
                        <input type="file" accept="image/*" class="field-input" data-replace-file="${escapeHtml(card.id)}" />
                      </div>
                      <form class="gacha-url-form" data-replace-url-form="${escapeHtml(card.id)}">
                        <label class="gacha-field-label">หรือวางลิงก์ URL รูปภาพ</label>
                        <div style="display:flex;gap:8px;">
                          <input type="url" class="pill-input" placeholder="https://..." value="${card.image && !card.image.startsWith("data:") ? escapeHtml(card.image) : ""}" required />
                          <button type="submit" class="btn-pill btn-violet btn-sm">บันทึก</button>
                        </div>
                      </form>
                    </div>
                  </div>
                `
                : ""
            }
          </article>
        `;
      })
      .join("");

    return `
      <div class="gacha-manage-layout">
        <div style="display:flex;flex-direction:column;gap:18px;">
          <article class="bento-card">
            <div class="card-header" style="margin-bottom:14px;">
              <div class="card-title-group">
                <span class="card-badge badge-lime">ADD CARD</span>
                <h2 class="card-title">เพิ่มการ์ดใหม่เข้าตู้กาชา</h2>
              </div>
            </div>

            <form id="gacha-add-card-form" class="gacha-add-form">
              <div class="form-field">
                <label for="gacha-new-name">ชื่อการ์ด</label>
                <input id="gacha-new-name" class="field-input" type="text" placeholder="เช่น Winter — Snow Glow" maxlength="60" required />
              </div>

              <div class="gacha-form-2col">
                <div class="form-field">
                  <label for="gacha-new-set">เซ็ตการ์ด</label>
                  <select id="gacha-new-set" class="pill-select">
                    <option value="Idol">Idol</option>
                    <option value="Glam">Glam</option>
                    <option value="Summer">Summer</option>
                    <option value="Chill">Chill</option>
                    <option value="Custom" selected>Custom</option>
                  </select>
                </div>
                <div class="form-field">
                  <label for="gacha-new-rarity">ระดับ</label>
                  <select id="gacha-new-rarity" class="pill-select">
                    <option value="N">N (50%)</option>
                    <option value="R">R (30%)</option>
                    <option value="SR">SR (15%)</option>
                    <option value="SSR">SSR (5%)</option>
                  </select>
                </div>
              </div>

              <div class="form-field">
                <label for="gacha-new-sub">คำโปรยสั้นๆ (ไม่บังคับ)</label>
                <input id="gacha-new-sub" class="field-input" type="text" placeholder="เช่น Special Edition" maxlength="40" />
              </div>

              <div class="form-field">
                <label for="gacha-new-file">อัปโหลดรูปจากเครื่อง (บีบอัดอัตโนมัติ)</label>
                <input id="gacha-new-file" class="field-input" type="file" accept="image/*" />
                <div class="quiet-meta" id="gacha-new-file-status" style="margin-top:4px;">
                  ${newCardPendingImage ? "✓ เตรียมรูปที่บีบอัดแล้วพร้อมบันทึก" : "รองรับ JPG, PNG, WebP"}
                </div>
              </div>

              <div class="form-field">
                <label for="gacha-new-url">หรือวางลิงก์ URL รูปภาพ</label>
                <input id="gacha-new-url" class="field-input" type="url" placeholder="https://example.com/photo.jpg" />
              </div>

              <button type="submit" class="btn-pill btn-gacha-violet btn-full">+ เพิ่มการ์ดเข้าตู้</button>
            </form>
          </article>

          <article class="bento-card">
            <div class="card-header" style="margin-bottom:12px;">
              <div class="card-title-group">
                <span class="card-badge badge-peach">CUSTOM BANNER</span>
                <h2 class="card-title">สร้างตู้ Rate-Up เฉพาะกิจ</h2>
              </div>
            </div>
            <form id="gacha-create-banner-form" class="gacha-add-form">
              <div class="form-field">
                <label for="gacha-banner-name">ชื่อตู้พิเศษ</label>
                <input id="gacha-banner-name" class="field-input" type="text" placeholder="เช่น Bias Birthday Rate-Up" maxlength="40" required />
              </div>
              <div class="form-field">
                <label>เลือกการ์ดที่ต้องการเพิ่มเรต 2× (เลือกได้หลายใบ)</label>
                <div class="gacha-banner-pick-list">
                  ${state.cards
                    .map(
                      (c) => `
                        <label class="gacha-banner-pick-item">
                          <input type="checkbox" value="${escapeHtml(c.id)}" />
                          <span>[${escapeHtml(c.rarity)}] ${escapeHtml(c.name)}</span>
                        </label>
                      `
                    )
                    .join("")}
                </div>
              </div>
              <button type="submit" class="btn-pill btn-gacha-peach btn-full">✦ สร้างตู้ Custom Banner</button>
            </form>
            <div style="margin-top:14px;display:flex;flex-direction:column;gap:8px;">
              ${customBannerListHtml}
            </div>
          </article>
        </div>

        <div class="gacha-manage-list">
          ${cardsListHtml}
        </div>
      </div>
    `;
  }

  /* ==================== MAIN RENDER & EVENT BINDING ==================== */
  function renderGachaView() {
    const root = document.getElementById("gacha-root");
    if (!root) return;

    const claimableQuests = SET_QUESTS.filter((q) => isQuestCompleted(q) && !state.claimedQuests.includes(q.id)).length;

    const panelHtml =
      activeSubtab === "album"
        ? renderAlbumPanel()
        : activeSubtab === "quests"
          ? renderQuestsPanel()
          : activeSubtab === "manage"
            ? renderManagePanel()
            : renderPullPanel();

    root.innerHTML = `
      <div class="view-header">
        <div>
          <h1 class="view-title">${icon("gacha", "is-lg")}Photo Card Gacha</h1>
          <p class="view-subtitle">สุ่มสะสมการ์ด 3D Holo · สลับตู้ Rate-Up · ย่อยใบซ้ำเป็นเศษดาว · โชว์การ์ดโปรดหน้า Home &amp; Chat</p>
        </div>
        <div class="vault-subtabs" role="tablist" aria-label="แท็บย่อย Gacha">
          <button type="button" class="pill-chip ${activeSubtab === "pull" ? "is-active" : ""}" data-gacha-subtab="pull">ตู้สุ่ม</button>
          <button type="button" class="pill-chip ${activeSubtab === "album" ? "is-active" : ""}" data-gacha-subtab="album">สมุดสะสม</button>
          <button type="button" class="pill-chip ${activeSubtab === "quests" ? "is-active" : ""}" data-gacha-subtab="quests">
            เควสต์เซ็ต${claimableQuests > 0 ? ` (${claimableQuests})` : ""}
          </button>
          <button type="button" class="pill-chip ${activeSubtab === "manage" ? "is-active" : ""}" data-gacha-subtab="manage">จัดการตู้</button>
        </div>
      </div>

      ${panelHtml}
    `;

    bindHoloTilt(root);

    // Subtab switcher
    root.querySelectorAll("[data-gacha-subtab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeSubtab = btn.dataset.gachaSubtab;
        storage.set(SUBTAB_KEY, activeSubtab);
        renderGachaView();
      });
    });

    // Banner selection
    root.querySelectorAll("[data-select-banner]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeBannerId = btn.dataset.selectBanner;
        lastPullResults = [];
        saveState();
        renderGachaView();
      });
    });

    // Pull & SFX & Daily actions
    root.querySelector("#gacha-pull-1")?.addEventListener("click", () => executePull(1));
    root.querySelector("#gacha-pull-5")?.addEventListener("click", () => executePull(5));
    root.querySelector("#gacha-daily-btn")?.addEventListener("click", claimDailyBonus);
    root.querySelector("#gacha-sfx-toggle")?.addEventListener("click", () => {
      state.sfxEnabled = !state.sfxEnabled;
      saveState();
      renderGachaView();
    });

    // Card preview, share, fav, recycle, craft
    root.querySelectorAll("[data-gacha-preview]").forEach((el) => {
      el.addEventListener("click", () => openCardModal(el.dataset.gachaPreview));
    });
    root.querySelectorAll("[data-gacha-share]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        sendCardToChat(btn.dataset.gachaShare, "showcase");
      });
    });
    root.querySelectorAll("[data-gacha-fav]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        toggleShowcase(btn.dataset.gachaFav);
      });
    });
    root.querySelectorAll("[data-gacha-recycle]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        recycleCard(btn.dataset.gachaRecycle);
      });
    });
    root.querySelector("#gacha-recycle-all-btn")?.addEventListener("click", recycleAllDuplicates);
    root.querySelectorAll("[data-gacha-craft]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        craftCardWithDust(btn.dataset.gachaCraft);
      });
    });

    // Album filters
    root.querySelectorAll("[data-album-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        albumFilter = btn.dataset.albumFilter;
        renderGachaView();
      });
    });
    root.querySelectorAll("[data-album-set]").forEach((btn) => {
      btn.addEventListener("click", () => {
        albumSetFilter = btn.dataset.albumSet;
        renderGachaView();
      });
    });

    // Quests & badges
    root.querySelectorAll("[data-claim-quest]").forEach((btn) => {
      btn.addEventListener("click", () => claimQuest(btn.dataset.claimQuest));
    });
    root.querySelectorAll("[data-equip-badge]").forEach((btn) => {
      btn.addEventListener("click", () => equipBadge(btn.dataset.equipBadge));
    });

    // Manage: edit, delete, replace file/url
    root.querySelectorAll("[data-manage-edit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.manageEdit;
        editingCardId = editingCardId === id ? null : id;
        renderGachaView();
      });
    });
    root.querySelectorAll("[data-manage-delete]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.manageDelete;
        state.cards = state.cards.filter((c) => c.id !== id);
        state.showcase = state.showcase.filter((s) => s !== id);
        if (editingCardId === id) editingCardId = null;
        saveState();
        toast("ลบการ์ดออกจากตู้แล้ว");
        renderGachaView();
      });
    });
    root.querySelectorAll("[data-replace-file]").forEach((input) => {
      input.addEventListener("change", async () => {
        const file = input.files && input.files[0];
        if (!file) return;
        const id = input.dataset.replaceFile;
        try {
          const dataUrl = await compressImageFile(file);
          state.cards = state.cards.map((c) => (c.id === id ? { ...c, image: dataUrl } : c));
          editingCardId = null;
          saveState();
          toast("เปลี่ยนรูปการ์ดเรียบร้อยแล้ว ✨", "success");
          renderGachaView();
        } catch (err) {
          toast(err.message || "อัปโหลดรูปไม่สำเร็จ", "warn");
        }
      });
    });
    root.querySelectorAll("[data-replace-url-form]").forEach((form) => {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const id = form.dataset.replaceUrlForm;
        const url = form.querySelector("input[type='url']")?.value.trim();
        if (!url) return;
        state.cards = state.cards.map((c) => (c.id === id ? { ...c, image: url } : c));
        editingCardId = null;
        saveState();
        toast("อัปเดตลิงก์รูปการ์ดแล้ว ✨", "success");
        renderGachaView();
      });
    });

    // Manage: add new card
    const newFileInput = root.querySelector("#gacha-new-file");
    const newFileStatus = root.querySelector("#gacha-new-file-status");
    newFileInput?.addEventListener("change", async () => {
      const file = newFileInput.files && newFileInput.files[0];
      if (!file) return;
      if (newFileStatus) newFileStatus.textContent = "กำลังบีบอัดรูปภาพ...";
      try {
        newCardPendingImage = await compressImageFile(file);
        if (newFileStatus) newFileStatus.textContent = "✓ บีบอัดรูปพร้อมใช้งานแล้ว";
      } catch (err) {
        newCardPendingImage = "";
        if (newFileStatus) newFileStatus.textContent = err.message || "โหลดรูปไม่สำเร็จ";
        toast(err.message || "โหลดรูปไม่สำเร็จ", "warn");
      }
    });

    root.querySelector("#gacha-add-card-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = root.querySelector("#gacha-new-name").value.trim();
      const subtitle = root.querySelector("#gacha-new-sub").value.trim();
      const set = root.querySelector("#gacha-new-set").value;
      const rarity = root.querySelector("#gacha-new-rarity").value;
      const urlVal = root.querySelector("#gacha-new-url").value.trim();
      if (!name || !RARITY_META[rarity]) return;

      state.cards.unshift({
        id: `card-custom-${Date.now()}`,
        name,
        subtitle,
        set,
        rarity,
        image: newCardPendingImage || urlVal || "",
        isDefault: false
      });
      newCardPendingImage = "";
      saveState();
      toast(`เพิ่มการ์ด "${name}" (${rarity}) เข้าตู้แล้ว ✨`, "success");
      renderGachaView();
    });

    // Manage: create/delete Custom Banner
    root.querySelector("#gacha-create-banner-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = root.querySelector("#gacha-banner-name").value.trim();
      if (!name) return;
      const featuredIds = Array.from(root.querySelectorAll(".gacha-banner-pick-list input:checked")).map((i) => i.value);
      const newBanner = {
        id: `banner-${Date.now()}`,
        name,
        tag: "CUSTOM 2×",
        desc: `ตู้เฉพาะกิจ Rate-Up ${featuredIds.length || "ทุก"} ใบ (SSR 10% · SR 30% · R 30% · N 30%)`,
        rates: { SSR: 10, SR: 30, R: 30, N: 30 },
        featuredIds,
        isBuiltin: false
      };
      state.customBanners.push(newBanner);
      state.activeBannerId = newBanner.id;
      saveState();
      toast(`สร้างตู้พิเศษ "${name}" และเลือกใช้งานแล้ว ✦`, "success");
      activeSubtab = "pull";
      storage.set(SUBTAB_KEY, "pull");
      renderGachaView();
    });

    root.querySelectorAll("[data-del-banner]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.delBanner;
        state.customBanners = state.customBanners.filter((b) => b.id !== id);
        if (state.activeBannerId === id) state.activeBannerId = "standard";
        saveState();
        toast("ลบตู้ Custom Banner แล้ว");
        renderGachaView();
      });
    });
  }

  /* ==================== PUBLIC API & INIT ==================== */
  window.MyHavenGacha = {
    earnToken,
    getTokens: () => state.tokens,
    getStardust: () => state.stardust,
    getProfileMeta,
    receiveGiftCard,
    render: renderGachaView
  };

  document.addEventListener("DOMContentLoaded", () => {
    updateTopbarWallet();
    renderHomeShowcase();
    renderGachaView();

    document.getElementById("topbar-gacha-tokens")?.addEventListener("click", () => {
      switchTab("gacha");
    });

    if (FB && typeof FB.onAuthStateChanged === "function") {
      FB.onAuthStateChanged((user) => {
        if (user) loadFromFirebase(user);
      });
    }
  });
})();
