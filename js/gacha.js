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
      name: "ตู้ธรรมดา",
      tag: "NORMAL",
      desc: "รวมการ์ดทั้งหมด 275 ใบ · เรตมาตรฐาน N 50% · R 30% · SR 15% · SSR 5%",
      rates: { SSR: 5, SR: 15, R: 30, N: 50 },
      featuredIds: [],
      isBuiltin: true
    },
    {
      id: "jennie-blackpink",
      name: "🖤💗 ตู้ Jennie BLACKPINK Exclusive",
      tag: "JENNIE ONLY",
      desc: "ตู้พิเศษรูปเดี่ยว Jennie BLACKPINK ล้วน 100% (12 ใบ) · SSR 12% · SR 30% · R 33% · N 25%",
      rates: { SSR: 12, SR: 30, R: 33, N: 25 },
      filterSet: "Jennie BLACKPINK",
      featuredIds: ["card-jennie-bp-01-ssr", "card-jennie-bp-02-ssr", "card-jennie-bp-03-ssr", "card-jennie-bp-04-ssr"],
      isBuiltin: true
    },
    {
      id: "swimwear-collection",
      name: "🏖️ ตู้คอลเลกชันชุดว่ายน้ำ",
      tag: "SWIMWEAR",
      desc: "คอลเลกชันชุดว่ายน้ำ Summer Resort 12 ใบใหม่! · SSR 12% · SR 30% · R 33% · N 25%",
      rates: { SSR: 12, SR: 30, R: 33, N: 25 },
      filterSet: "ชุดว่ายน้ำ",
      featuredIds: ["card-swim-01-ssr", "card-swim-02-ssr", "card-swim-03-ssr", "card-swim-04-ssr"],
      isBuiltin: true
    },
    {
      id: "tpop-swimwear",
      name: "🇹🇭🏖️ ตู้ชุดว่ายน้ำ T-Pop Summer",
      tag: "T-POP SWIM",
      desc: "คอลเลกชันชุดว่ายน้ำเฉพาะ T-Pop ทะเลไทย 12 ใบ! · SSR 12% · SR 30% · R 33% · N 25%",
      rates: { SSR: 12, SR: 30, R: 33, N: 25 },
      filterSet: "ชุดว่ายน้ำ T-Pop",
      featuredIds: ["card-tpop-swim-01-ssr", "card-tpop-swim-03-ssr", "card-tpop-swim-04-ssr", "card-tpop-swim-06-ssr"],
      isBuiltin: true
    },
    {
      id: "kpop-stage",
      name: "🎤 ตู้ K-Pop Stage Spotlight",
      tag: "K-POP ONLY",
      desc: "เฉพาะศิลปินหญิง K-Pop บนเวที · เรตอัป SSR 10% · SR 28% · R 32% · N 30%",
      rates: { SSR: 10, SR: 28, R: 32, N: 30 },
      filterSubtitle: "K-Pop",
      featuredIds: [],
      isBuiltin: true
    },
    {
      id: "tpop-stage",
      name: "🇹🇭 ตู้ T-Pop On Stage",
      tag: "T-POP ONLY",
      desc: "เฉพาะศิลปินหญิง T-Pop บนเวที · เรตอัป SSR 10% · SR 28% · R 32% · N 30%",
      rates: { SSR: 10, SR: 28, R: 32, N: 30 },
      filterSubtitle: "T-Pop",
      featuredIds: [],
      isBuiltin: true
    },
    {
      id: "ssr-encore",
      name: "👑 ตู้ SSR Encore",
      tag: "SSR 15%",
      desc: "ตู้เรตทองพุ่ง 3 เท่า! รวมทุกวง · SSR 15% · SR 35% · R 30% · N 20%",
      rates: { SSR: 15, SR: 35, R: 30, N: 20 },
      featuredIds: [],
      isBuiltin: true
    }
  ];

  const DEFAULT_CARDS = [
    // --- Original 8 Starter Cards ---
    { id: "card-jennie-ssr", name: "Jennie — Spotlight Queen", subtitle: "BLACKPINK · K-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/jennie-ssr.webp", isDefault: true },
    { id: "card-lisa-sr", name: "Jisoo — Stage Shimmer", subtitle: "BLACKPINK · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/lisa-sr.webp", isDefault: true },
    { id: "card-ryujin-sr", name: "Winter — Stage Shimmer", subtitle: "aespa · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/ryujin-sr.webp", isDefault: true },
    { id: "card-lia-r", name: "Cherprang — Sweet Melody", subtitle: "BNK48 · T-Pop", set: "ธรรมดา", rarity: "R", image: "assets/cards/lia-r.webp", isDefault: true },
    { id: "card-matcha-r", name: "Ningning — Sweet Melody", subtitle: "aespa · K-Pop", set: "ธรรมดา", rarity: "R", image: "assets/cards/matcha-r.webp", isDefault: true },
    { id: "card-desk-n", name: "Giselle — Daily Snap", subtitle: "aespa · K-Pop", set: "ธรรมดา", rarity: "N", image: "assets/cards/desk-n.webp", isDefault: true },
    { id: "card-sunset-n", name: "Jang Wonyoung — Daily Snap", subtitle: "IVE · K-Pop", set: "ธรรมดา", rarity: "N", image: "assets/cards/sunset-n.webp", isDefault: true },
    { id: "card-lofi-n", name: "Pun — Daily Snap", subtitle: "BNK48 · T-Pop", set: "ธรรมดา", rarity: "N", image: "assets/cards/lofi-n.webp", isDefault: true },

    // --- K-Pop & Asian Glam Icons (Idol Set) ---
    { id: "card-rose-ssr", name: "An Yujin — Spotlight Queen", subtitle: "IVE · K-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/rose-ssr.webp", isDefault: true },
    { id: "card-jisoo-ssr", name: "Sana — Spotlight Queen", subtitle: "TWICE · K-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/jisoo-ssr.webp", isDefault: true },
    { id: "card-karina-ssr", name: "Momo — Spotlight Queen", subtitle: "TWICE · K-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/karina-ssr.webp", isDefault: true },
    { id: "card-wonyoung-ssr", name: "Jennis — Spotlight Queen", subtitle: "BNK48 · T-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/wonyoung-ssr.webp", isDefault: true },
    { id: "card-winter-sr", name: "Mina — Stage Shimmer", subtitle: "TWICE · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/winter-sr.webp", isDefault: true },
    { id: "card-yujin-sr", name: "Jihyo — Stage Shimmer", subtitle: "TWICE · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/yujin-sr.webp", isDefault: true },
    { id: "card-sana-sr", name: "Kim Chaewon — Stage Shimmer", subtitle: "LE SSERAFIM · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/sana-sr.webp", isDefault: true },
    { id: "card-momo-sr", name: "Mobile — Stage Shimmer", subtitle: "BNK48 · T-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/momo-sr.webp", isDefault: true },
    { id: "card-tzuyu-sr", name: "Sakura — Stage Shimmer", subtitle: "LE SSERAFIM · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/tzuyu-sr.webp", isDefault: true },
    { id: "card-nayeon-r", name: "Huh Yunjin — Sweet Melody", subtitle: "LE SSERAFIM · K-Pop", set: "ธรรมดา", rarity: "R", image: "assets/cards/nayeon-r.webp", isDefault: true },
    { id: "card-mina-r", name: "Yeji — Sweet Melody", subtitle: "ITZY · K-Pop", set: "ธรรมดา", rarity: "R", image: "assets/cards/mina-r.webp", isDefault: true },
    { id: "card-chaewon-sr", name: "Music — Stage Shimmer", subtitle: "BNK48 · T-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/chaewon-sr.webp", isDefault: true },
    { id: "card-kazuha-r", name: "Ryujin — Sweet Melody", subtitle: "ITZY · K-Pop", set: "ธรรมดา", rarity: "R", image: "assets/cards/kazuha-r.webp", isDefault: true },
    { id: "card-yunjin-r", name: "Yuna — Sweet Melody", subtitle: "ITZY · K-Pop", set: "ธรรมดา", rarity: "R", image: "assets/cards/yunjin-r.webp", isDefault: true },
    { id: "card-miyeon-r", name: "Chaeryeong — Sweet Melody", subtitle: "ITZY · K-Pop", set: "ธรรมดา", rarity: "R", image: "assets/cards/miyeon-r.webp", isDefault: true },
    { id: "card-minnie-sr", name: "Orn — Stage Shimmer", subtitle: "BNK48 · T-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/minnie-sr.webp", isDefault: true },
    { id: "card-yuqi-r", name: "Miyeon — Sweet Melody", subtitle: "(G)I-DLE · K-Pop", set: "ธรรมดา", rarity: "R", image: "assets/cards/yuqi-r.webp", isDefault: true },
    { id: "card-shuhua-n", name: "Soyeon — Daily Snap", subtitle: "(G)I-DLE · K-Pop", set: "ธรรมดา", rarity: "N", image: "assets/cards/shuhua-n.webp", isDefault: true },
    { id: "card-yeji-sr", name: "Yuqi — Stage Shimmer", subtitle: "(G)I-DLE · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/yeji-sr.webp", isDefault: true },
    { id: "card-yuna-r", name: "Namneung — Sweet Melody", subtitle: "BNK48 · T-Pop", set: "ธรรมดา", rarity: "R", image: "assets/cards/yuna-r.webp", isDefault: true },
    { id: "card-ningning-r", name: "Shuhua — Sweet Melody", subtitle: "(G)I-DLE · K-Pop", set: "ธรรมดา", rarity: "R", image: "assets/cards/ningning-r.webp", isDefault: true },
    { id: "card-giselle-n", name: "Chungha — Daily Snap", subtitle: "K-Pop Solo", set: "ธรรมดา", rarity: "N", image: "assets/cards/giselle-n.webp", isDefault: true },
    { id: "card-hwasa-sr", name: "Sunmi — Stage Shimmer", subtitle: "K-Pop Solo", set: "ธรรมดา", rarity: "SR", image: "assets/cards/hwasa-sr.webp", isDefault: true },
    { id: "card-sunmi-r", name: "Tarwaan — Sweet Melody", subtitle: "BNK48 · T-Pop", set: "ธรรมดา", rarity: "R", image: "assets/cards/sunmi-r.webp", isDefault: true },
    { id: "card-somi-r", name: "Moonbyul — Sweet Melody", subtitle: "MAMAMOO · K-Pop", set: "ธรรมดา", rarity: "R", image: "assets/cards/somi-r.webp", isDefault: true },
    { id: "card-iu-sr", name: "Wheein — Stage Shimmer", subtitle: "MAMAMOO · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/iu-sr.webp", isDefault: true },
    { id: "card-suzy-r", name: "Jennie — Starry Smile #2", subtitle: "BLACKPINK · K-Pop", set: "ธรรมดา", rarity: "R", image: "assets/cards/suzy-r.webp", isDefault: true },
    { id: "card-taeyeon-r", name: "Pupe — Sweet Melody", subtitle: "BNK48 · T-Pop", set: "ธรรมดา", rarity: "R", image: "assets/cards/taeyeon-r.webp", isDefault: true },
    { id: "card-seulgi-n", name: "Jisoo — Backstage Glow #2", subtitle: "BLACKPINK · K-Pop", set: "ธรรมดา", rarity: "N", image: "assets/cards/seulgi-n.webp", isDefault: true },
    { id: "card-joy-r", name: "Winter — Starry Smile #2", subtitle: "aespa · K-Pop", set: "ธรรมดา", rarity: "R", image: "assets/cards/joy-r.webp", isDefault: true },
    { id: "card-irene-sr", name: "Ningning — Chic Encore #2", subtitle: "aespa · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/irene-sr.webp", isDefault: true },

    // --- Thai & Global Red-Carpet / Fashion Glam Icons (Glam Set) ---
    { id: "card-hansohee-ssr", name: "Fond — Spotlight Queen", subtitle: "BNK48 · T-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/hansohee-ssr.webp", isDefault: true },
    { id: "card-davika-ssr", name: "Jang Wonyoung — Golden Aura #2", subtitle: "IVE · K-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/davika-ssr.webp", isDefault: true },
    { id: "card-baifern-sr", name: "An Yujin — Chic Encore #2", subtitle: "IVE · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/baifern-sr.webp", isDefault: true },
    { id: "card-yaya-r", name: "Sana — Starry Smile #2", subtitle: "TWICE · K-Pop", set: "ธรรมดา", rarity: "R", image: "assets/cards/yaya-r.webp", isDefault: true },
    { id: "card-bella-r", name: "Wee — Sweet Melody", subtitle: "BNK48 · T-Pop", set: "ธรรมดา", rarity: "R", image: "assets/cards/bella-r.webp", isDefault: true },
    { id: "card-chompoo-r", name: "Momo — Starry Smile #2", subtitle: "TWICE · K-Pop", set: "ธรรมดา", rarity: "R", image: "assets/cards/chompoo-r.webp", isDefault: true },
    { id: "card-songhyekyo-r", name: "Mina — Starry Smile #2", subtitle: "TWICE · K-Pop", set: "ธรรมดา", rarity: "R", image: "assets/cards/songhyekyo-r.webp", isDefault: true },
    { id: "card-margot-ssr", name: "Jihyo — Golden Aura #2", subtitle: "TWICE · K-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/margot-ssr.webp", isDefault: true },
    { id: "card-zendaya-ssr", name: "Ink Waruntorn — Spotlight Queen", subtitle: "T-Pop Solo", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/zendaya-ssr.webp", isDefault: true },
    { id: "card-dualipa-sr", name: "Sakura — Chic Encore #2", subtitle: "LE SSERAFIM · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/dualipa-sr.webp", isDefault: true },
    { id: "card-sydney-sr", name: "Huh Yunjin — Chic Encore #2", subtitle: "LE SSERAFIM · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/sydney-sr.webp", isDefault: true },
    { id: "card-anadearmas-r", name: "Yeji — Starry Smile #2", subtitle: "ITZY · K-Pop", set: "ธรรมดา", rarity: "R", image: "assets/cards/anadearmas-r.webp", isDefault: true },
    { id: "card-scarlett-r", name: "MILLI — Sweet Melody", subtitle: "T-Pop Solo", set: "ธรรมดา", rarity: "R", image: "assets/cards/scarlett-r.webp", isDefault: true },
    { id: "card-galgadot-r", name: "Yuna — Starry Smile #2", subtitle: "ITZY · K-Pop", set: "ธรรมดา", rarity: "R", image: "assets/cards/galgadot-r.webp", isDefault: true },
    { id: "card-sabrina-r", name: "Chaeryeong — Starry Smile #2", subtitle: "ITZY · K-Pop", set: "ธรรมดา", rarity: "R", image: "assets/cards/sabrina-r.webp", isDefault: true },
    { id: "card-madison-n", name: "Miyeon — Backstage Glow #2", subtitle: "(G)I-DLE · K-Pop", set: "ธรรมดา", rarity: "N", image: "assets/cards/madison-n.webp", isDefault: true },
    { id: "card-taylor-n", name: "Zom Marie — Daily Snap", subtitle: "T-Pop Solo", set: "ธรรมดา", rarity: "N", image: "assets/cards/taylor-n.webp", isDefault: true },
    { id: "card-ariana-n", name: "Soyeon — Backstage Glow #2", subtitle: "(G)I-DLE · K-Pop", set: "ธรรมดา", rarity: "N", image: "assets/cards/ariana-n.webp", isDefault: true },
    { id: "card-selena-n", name: "Yuqi — Backstage Glow #2", subtitle: "(G)I-DLE · K-Pop", set: "ธรรมดา", rarity: "N", image: "assets/cards/selena-n.webp", isDefault: true },
    { id: "card-kendall-n", name: "Shuhua — Backstage Glow #2", subtitle: "(G)I-DLE · K-Pop", set: "ธรรมดา", rarity: "N", image: "assets/cards/kendall-n.webp", isDefault: true },
    { id: "card-bellahadid-n", name: "BNK48 Stage — Daily Snap", subtitle: "BNK48 · T-Pop", set: "ธรรมดา", rarity: "N", image: "assets/cards/bellahadid-n.webp", isDefault: true },
    { id: "card-gigihadid-n", name: "Chungha — Backstage Glow #2", subtitle: "K-Pop Solo", set: "ธรรมดา", rarity: "N", image: "assets/cards/gigihadid-n.webp", isDefault: true },
    { id: "card-emily-n", name: "Sunmi — Backstage Glow #2", subtitle: "K-Pop Solo", set: "ธรรมดา", rarity: "N", image: "assets/cards/emily-n.webp", isDefault: true },
    { id: "card-megantheestallion-n", name: "Moonbyul — Backstage Glow #2", subtitle: "MAMAMOO · K-Pop", set: "ธรรมดา", rarity: "N", image: "assets/cards/megantheestallion-n.webp", isDefault: true },
    { id: "card-olivia-n", name: "Cherprang — Backstage Glow #2", subtitle: "BNK48 · T-Pop", set: "ธรรมดา", rarity: "N", image: "assets/cards/olivia-n.webp", isDefault: true },

    // --- 24 High-Rarity Summer Swimwear / Resort Editorial Cards (10 SSR + 14 SR) ---
    { id: "card-summer-01-ssr", name: "Wheein — Golden Aura #2", subtitle: "MAMAMOO · K-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/summer-01-ssr.webp", isDefault: true },
    { id: "card-summer-02-ssr", name: "Jennie — Starlight Muse #3", subtitle: "BLACKPINK · K-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/summer-02-ssr.webp", isDefault: true },
    { id: "card-summer-03-ssr", name: "Jisoo — Starlight Muse #3", subtitle: "BLACKPINK · K-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/summer-03-ssr.webp", isDefault: true },
    { id: "card-summer-04-ssr", name: "Pun — Golden Aura #2", subtitle: "BNK48 · T-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/summer-04-ssr.webp", isDefault: true },
    { id: "card-summer-05-ssr", name: "Winter — Starlight Muse #3", subtitle: "aespa · K-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/summer-05-ssr.webp", isDefault: true },
    { id: "card-summer-06-ssr", name: "Ningning — Starlight Muse #3", subtitle: "aespa · K-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/summer-06-ssr.webp", isDefault: true },
    { id: "card-summer-07-ssr", name: "Jang Wonyoung — Starlight Muse #3", subtitle: "IVE · K-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/summer-07-ssr.webp", isDefault: true },
    { id: "card-summer-08-ssr", name: "Jennis — Golden Aura #2", subtitle: "BNK48 · T-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/summer-08-ssr.webp", isDefault: true },
    { id: "card-summer-09-ssr", name: "An Yujin — Starlight Muse #3", subtitle: "IVE · K-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/summer-09-ssr.webp", isDefault: true },
    { id: "card-summer-10-ssr", name: "Sana — Starlight Muse #3", subtitle: "TWICE · K-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/summer-10-ssr.webp", isDefault: true },

    { id: "card-summer-11-sr", name: "Momo — Velvet Charm #3", subtitle: "TWICE · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/summer-11-sr.webp", isDefault: true },
    { id: "card-summer-12-sr", name: "Mobile — Chic Encore #2", subtitle: "BNK48 · T-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/summer-12-sr.webp", isDefault: true },
    { id: "card-summer-13-sr", name: "Mina — Velvet Charm #3", subtitle: "TWICE · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/summer-13-sr.webp", isDefault: true },
    { id: "card-summer-14-sr", name: "Jihyo — Velvet Charm #3", subtitle: "TWICE · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/summer-14-sr.webp", isDefault: true },
    { id: "card-summer-15-sr", name: "Sakura — Velvet Charm #3", subtitle: "LE SSERAFIM · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/summer-15-sr.webp", isDefault: true },
    { id: "card-summer-16-sr", name: "Music — Chic Encore #2", subtitle: "BNK48 · T-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/summer-16-sr.webp", isDefault: true },
    { id: "card-summer-17-sr", name: "Huh Yunjin — Velvet Charm #3", subtitle: "LE SSERAFIM · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/summer-17-sr.webp", isDefault: true },
    { id: "card-summer-18-sr", name: "Yeji — Velvet Charm #3", subtitle: "ITZY · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/summer-18-sr.webp", isDefault: true },
    { id: "card-summer-19-sr", name: "Yuna — Velvet Charm #3", subtitle: "ITZY · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/summer-19-sr.webp", isDefault: true },
    { id: "card-summer-20-sr", name: "Namneung — Chic Encore #2", subtitle: "BNK48 · T-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/summer-20-sr.webp", isDefault: true },
    { id: "card-summer-21-sr", name: "Chaeryeong — Velvet Charm #3", subtitle: "ITZY · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/summer-21-sr.webp", isDefault: true },
    { id: "card-summer-22-sr", name: "Miyeon — Velvet Charm #3", subtitle: "(G)I-DLE · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/summer-22-sr.webp", isDefault: true },
    { id: "card-summer-23-sr", name: "Soyeon — Velvet Charm #3", subtitle: "(G)I-DLE · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/summer-23-sr.webp", isDefault: true },
    { id: "card-summer-24-sr", name: "Fond — Chic Encore #2", subtitle: "BNK48 · T-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/summer-24-sr.webp", isDefault: true },

    // --- 12 High-Rarity Luxe Couture / Runway Collection Cards (6 SSR + 6 SR) ---
    { id: "card-luxe-01-ssr", name: "Yuqi — Starlight Muse #3", subtitle: "(G)I-DLE · K-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/luxe-01-ssr.webp", isDefault: true },
    { id: "card-luxe-02-ssr", name: "Shuhua — Starlight Muse #3", subtitle: "(G)I-DLE · K-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/luxe-02-ssr.webp", isDefault: true },
    { id: "card-luxe-03-ssr", name: "Chungha — Starlight Muse #3", subtitle: "K-Pop Solo", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/luxe-03-ssr.webp", isDefault: true },
    { id: "card-luxe-04-ssr", name: "Wee — Golden Aura #2", subtitle: "BNK48 · T-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/luxe-04-ssr.webp", isDefault: true },
    { id: "card-luxe-05-ssr", name: "Sunmi — Starlight Muse #3", subtitle: "K-Pop Solo", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/luxe-05-ssr.webp", isDefault: true },
    { id: "card-luxe-06-ssr", name: "Moonbyul — Starlight Muse #3", subtitle: "MAMAMOO · K-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/luxe-06-ssr.webp", isDefault: true },
    { id: "card-luxe-07-sr", name: "Wheein — Velvet Charm #3", subtitle: "MAMAMOO · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/luxe-07-sr.webp", isDefault: true },
    { id: "card-luxe-08-sr", name: "Ink Waruntorn — Chic Encore #2", subtitle: "T-Pop Solo", set: "ธรรมดา", rarity: "SR", image: "assets/cards/luxe-08-sr.webp", isDefault: true },
    { id: "card-luxe-09-sr", name: "Jennie — Neon Spark #4", subtitle: "BLACKPINK · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/luxe-09-sr.webp", isDefault: true },
    { id: "card-luxe-10-sr", name: "Jisoo — Neon Spark #4", subtitle: "BLACKPINK · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/luxe-10-sr.webp", isDefault: true },
    { id: "card-luxe-11-sr", name: "Winter — Neon Spark #4", subtitle: "aespa · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/luxe-11-sr.webp", isDefault: true },
    { id: "card-luxe-12-sr", name: "Zom Marie — Chic Encore #2", subtitle: "T-Pop Solo", set: "ธรรมดา", rarity: "SR", image: "assets/cards/luxe-12-sr.webp", isDefault: true },

    // --- 24 High-Rarity Celebrity & Supermodel Angel Runway Cards (10 SSR + 14 SR) ---
    { id: "card-angel-01-ssr", name: "Ningning — Velvet Icon #4", subtitle: "aespa · K-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/angel-01-ssr.webp", isDefault: true },
    { id: "card-angel-02-ssr", name: "Jang Wonyoung — Velvet Icon #4", subtitle: "IVE · K-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/angel-02-ssr.webp", isDefault: true },
    { id: "card-angel-03-ssr", name: "An Yujin — Velvet Icon #4", subtitle: "IVE · K-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/angel-03-ssr.webp", isDefault: true },
    { id: "card-angel-04-ssr", name: "BNK48 Stage — Golden Aura #2", subtitle: "BNK48 · T-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/angel-04-ssr.webp", isDefault: true },
    { id: "card-angel-05-ssr", name: "Sana — Velvet Icon #4", subtitle: "TWICE · K-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/angel-05-ssr.webp", isDefault: true },
    { id: "card-angel-06-ssr", name: "Momo — Velvet Icon #4", subtitle: "TWICE · K-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/angel-06-ssr.webp", isDefault: true },
    { id: "card-angel-07-ssr", name: "Sakura — Velvet Icon #4", subtitle: "LE SSERAFIM · K-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/angel-07-ssr.webp", isDefault: true },
    { id: "card-angel-08-ssr", name: "Cherprang — Starlight Muse #3", subtitle: "BNK48 · T-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/angel-08-ssr.webp", isDefault: true },
    { id: "card-angel-09-ssr", name: "Huh Yunjin — Velvet Icon #4", subtitle: "LE SSERAFIM · K-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/angel-09-ssr.webp", isDefault: true },
    { id: "card-angel-10-ssr", name: "Yeji — Velvet Icon #4", subtitle: "ITZY · K-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/angel-10-ssr.webp", isDefault: true },

    { id: "card-angel-11-sr", name: "Yuna — Neon Spark #4", subtitle: "ITZY · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/angel-11-sr.webp", isDefault: true },
    { id: "card-angel-12-sr", name: "Pun — Velvet Charm #3", subtitle: "BNK48 · T-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/angel-12-sr.webp", isDefault: true },
    { id: "card-angel-13-sr", name: "Chaeryeong — Neon Spark #4", subtitle: "ITZY · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/angel-13-sr.webp", isDefault: true },
    { id: "card-angel-14-sr", name: "Miyeon — Neon Spark #4", subtitle: "(G)I-DLE · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/angel-14-sr.webp", isDefault: true },
    { id: "card-angel-15-sr", name: "Soyeon — Neon Spark #4", subtitle: "(G)I-DLE · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/angel-15-sr.webp", isDefault: true },
    { id: "card-angel-16-sr", name: "Mobile — Velvet Charm #3", subtitle: "BNK48 · T-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/angel-16-sr.webp", isDefault: true },
    { id: "card-angel-17-sr", name: "Yuqi — Neon Spark #4", subtitle: "(G)I-DLE · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/angel-17-sr.webp", isDefault: true },
    { id: "card-angel-18-sr", name: "Shuhua — Neon Spark #4", subtitle: "(G)I-DLE · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/angel-18-sr.webp", isDefault: true },
    { id: "card-angel-19-sr", name: "Chungha — Neon Spark #4", subtitle: "K-Pop Solo", set: "ธรรมดา", rarity: "SR", image: "assets/cards/angel-19-sr.webp", isDefault: true },
    { id: "card-angel-20-sr", name: "Music — Velvet Charm #3", subtitle: "BNK48 · T-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/angel-20-sr.webp", isDefault: true },
    { id: "card-angel-21-sr", name: "Sunmi — Neon Spark #4", subtitle: "K-Pop Solo", set: "ธรรมดา", rarity: "SR", image: "assets/cards/angel-21-sr.webp", isDefault: true },
    { id: "card-angel-22-sr", name: "Moonbyul — Neon Spark #4", subtitle: "MAMAMOO · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/angel-22-sr.webp", isDefault: true },
    { id: "card-angel-23-sr", name: "Wheein — Neon Spark #4", subtitle: "MAMAMOO · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/angel-23-sr.webp", isDefault: true },
    { id: "card-angel-24-sr", name: "Fond — Velvet Charm #3", subtitle: "BNK48 · T-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/angel-24-sr.webp", isDefault: true },

    // --- 15 High-Rarity Velvet Noir / After-Dark Red-Carpet Couture Cards (8 SSR + 7 SR) ---
    { id: "card-noir-01-ssr", name: "Jennie — Crown Edition #5", subtitle: "BLACKPINK · K-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/noir-01-ssr.webp", isDefault: true },
    { id: "card-noir-02-ssr", name: "Jisoo — Crown Edition #5", subtitle: "BLACKPINK · K-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/noir-02-ssr.webp", isDefault: true },
    { id: "card-noir-03-ssr", name: "Winter — Crown Edition #5", subtitle: "aespa · K-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/noir-03-ssr.webp", isDefault: true },
    { id: "card-noir-04-ssr", name: "Wee — Starlight Muse #3", subtitle: "BNK48 · T-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/noir-04-ssr.webp", isDefault: true },
    { id: "card-noir-05-ssr", name: "Ningning — Crown Edition #5", subtitle: "aespa · K-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/noir-05-ssr.webp", isDefault: true },
    { id: "card-noir-06-ssr", name: "Jang Wonyoung — Crown Edition #5", subtitle: "IVE · K-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/noir-06-ssr.webp", isDefault: true },
    { id: "card-noir-07-ssr", name: "An Yujin — Crown Edition #5", subtitle: "IVE · K-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/noir-07-ssr.webp", isDefault: true },
    { id: "card-noir-08-ssr", name: "Ink Waruntorn — Starlight Muse #3", subtitle: "T-Pop Solo", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/noir-08-ssr.webp", isDefault: true },
    { id: "card-noir-09-sr", name: "Sana — Dreamy Poise #5", subtitle: "TWICE · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/noir-09-sr.webp", isDefault: true },
    { id: "card-noir-10-sr", name: "Momo — Dreamy Poise #5", subtitle: "TWICE · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/noir-10-sr.webp", isDefault: true },
    { id: "card-noir-11-sr", name: "Sakura — Dreamy Poise #5", subtitle: "LE SSERAFIM · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/noir-11-sr.webp", isDefault: true },
    { id: "card-noir-12-sr", name: "Zom Marie — Velvet Charm #3", subtitle: "T-Pop Solo", set: "ธรรมดา", rarity: "SR", image: "assets/cards/noir-12-sr.webp", isDefault: true },
    { id: "card-noir-13-sr", name: "Yuna — Dreamy Poise #5", subtitle: "ITZY · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/noir-13-sr.webp", isDefault: true },
    { id: "card-noir-14-sr", name: "Chaeryeong — Dreamy Poise #5", subtitle: "ITZY · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/noir-14-sr.webp", isDefault: true },
    { id: "card-noir-15-sr", name: "Miyeon — Dreamy Poise #5", subtitle: "(G)I-DLE · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/noir-15-sr.webp", isDefault: true },

    // --- 50 Thai & Global Glamorous Sirens Cards (15 SSR + 20 SR + 10 R + 5 N) ---
    { id: "card-siren-01-ssr", name: "BNK48 Stage — Starlight Muse #3", subtitle: "BNK48 · T-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/siren-01-ssr.webp", isDefault: true },
    { id: "card-siren-02-ssr", name: "Soyeon — Crown Edition #5", subtitle: "(G)I-DLE · K-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/siren-02-ssr.webp", isDefault: true },
    { id: "card-siren-03-ssr", name: "Shuhua — Crown Edition #5", subtitle: "(G)I-DLE · K-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/siren-03-ssr.webp", isDefault: true },
    { id: "card-siren-04-ssr", name: "Chungha — Crown Edition #5", subtitle: "K-Pop Solo", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/siren-04-ssr.webp", isDefault: true },
    { id: "card-siren-05-ssr", name: "Cherprang — Velvet Icon #4", subtitle: "BNK48 · T-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/siren-05-ssr.webp", isDefault: true },
    { id: "card-siren-06-ssr", name: "Sunmi — Crown Edition #5", subtitle: "K-Pop Solo", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/siren-06-ssr.webp", isDefault: true },
    { id: "card-siren-07-ssr", name: "Moonbyul — Crown Edition #5", subtitle: "MAMAMOO · K-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/siren-07-ssr.webp", isDefault: true },
    { id: "card-siren-08-ssr", name: "Wheein — Crown Edition #5", subtitle: "MAMAMOO · K-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/siren-08-ssr.webp", isDefault: true },
    { id: "card-siren-09-ssr", name: "Mobile — Velvet Icon #4", subtitle: "BNK48 · T-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/siren-09-ssr.webp", isDefault: true },
    { id: "card-siren-10-ssr", name: "Jennie — Runway Prism #6", subtitle: "BLACKPINK · K-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/siren-10-ssr.webp", isDefault: true },
    { id: "card-siren-11-ssr", name: "Jisoo — Runway Prism #6", subtitle: "BLACKPINK · K-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/siren-11-ssr.webp", isDefault: true },
    { id: "card-siren-12-ssr", name: "Winter — Runway Prism #6", subtitle: "aespa · K-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/siren-12-ssr.webp", isDefault: true },
    { id: "card-siren-13-ssr", name: "Music — Velvet Icon #4", subtitle: "BNK48 · T-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/siren-13-ssr.webp", isDefault: true },
    { id: "card-siren-14-ssr", name: "Ningning — Runway Prism #6", subtitle: "aespa · K-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/siren-14-ssr.webp", isDefault: true },
    { id: "card-siren-15-ssr", name: "Jang Wonyoung — Runway Prism #6", subtitle: "IVE · K-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/siren-15-ssr.webp", isDefault: true },
    { id: "card-siren-16-sr", name: "An Yujin — Prism Allure #6", subtitle: "IVE · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/siren-16-sr.webp", isDefault: true },
    { id: "card-siren-17-sr", name: "Fond — Neon Spark #4", subtitle: "BNK48 · T-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/siren-17-sr.webp", isDefault: true },
    { id: "card-siren-18-sr", name: "Sakura — Prism Allure #6", subtitle: "LE SSERAFIM · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/siren-18-sr.webp", isDefault: true },
    { id: "card-siren-19-sr", name: "Yuna — Prism Allure #6", subtitle: "ITZY · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/siren-19-sr.webp", isDefault: true },
    { id: "card-siren-20-sr", name: "Chaeryeong — Prism Allure #6", subtitle: "ITZY · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/siren-20-sr.webp", isDefault: true },
    { id: "card-siren-21-sr", name: "Wee — Neon Spark #4", subtitle: "BNK48 · T-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/siren-21-sr.webp", isDefault: true },
    { id: "card-siren-22-sr", name: "Miyeon — Prism Allure #6", subtitle: "(G)I-DLE · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/siren-22-sr.webp", isDefault: true },
    { id: "card-siren-23-sr", name: "Soyeon — Prism Allure #6", subtitle: "(G)I-DLE · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/siren-23-sr.webp", isDefault: true },
    { id: "card-siren-24-sr", name: "Shuhua — Prism Allure #6", subtitle: "(G)I-DLE · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/siren-24-sr.webp", isDefault: true },
    { id: "card-siren-25-sr", name: "Ink Waruntorn — Neon Spark #4", subtitle: "T-Pop Solo", set: "ธรรมดา", rarity: "SR", image: "assets/cards/siren-25-sr.webp", isDefault: true },
    { id: "card-siren-26-sr", name: "Sunmi — Prism Allure #6", subtitle: "K-Pop Solo", set: "ธรรมดา", rarity: "SR", image: "assets/cards/siren-26-sr.webp", isDefault: true },
    { id: "card-siren-27-sr", name: "Moonbyul — Prism Allure #6", subtitle: "MAMAMOO · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/siren-27-sr.webp", isDefault: true },
    { id: "card-siren-28-sr", name: "Wheein — Prism Allure #6", subtitle: "MAMAMOO · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/siren-28-sr.webp", isDefault: true },
    { id: "card-siren-29-sr", name: "Zom Marie — Neon Spark #4", subtitle: "T-Pop Solo", set: "ธรรมดา", rarity: "SR", image: "assets/cards/siren-29-sr.webp", isDefault: true },
    { id: "card-siren-30-sr", name: "Jennie — Midnight Glow #7", subtitle: "BLACKPINK · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/siren-30-sr.webp", isDefault: true },
    { id: "card-siren-31-sr", name: "Jisoo — Midnight Glow #7", subtitle: "BLACKPINK · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/siren-31-sr.webp", isDefault: true },
    { id: "card-siren-32-sr", name: "Winter — Midnight Glow #7", subtitle: "aespa · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/siren-32-sr.webp", isDefault: true },
    { id: "card-siren-33-sr", name: "BNK48 Stage — Neon Spark #4", subtitle: "BNK48 · T-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/siren-33-sr.webp", isDefault: true },
    { id: "card-siren-34-sr", name: "Ningning — Midnight Glow #7", subtitle: "aespa · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/siren-34-sr.webp", isDefault: true },
    { id: "card-siren-35-sr", name: "Jang Wonyoung — Midnight Glow #7", subtitle: "IVE · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/siren-35-sr.webp", isDefault: true },
    { id: "card-siren-36-r", name: "Sakura — Fresh Beat #7", subtitle: "LE SSERAFIM · K-Pop", set: "ธรรมดา", rarity: "R", image: "assets/cards/siren-36-r.webp", isDefault: true },
    { id: "card-siren-37-r", name: "Cherprang — Sunny Energy #5", subtitle: "BNK48 · T-Pop", set: "ธรรมดา", rarity: "R", image: "assets/cards/siren-37-r.webp", isDefault: true },
    { id: "card-siren-38-r", name: "Yuna — Fresh Beat #7", subtitle: "ITZY · K-Pop", set: "ธรรมดา", rarity: "R", image: "assets/cards/siren-38-r.webp", isDefault: true },
    { id: "card-siren-39-r", name: "Miyeon — Fresh Beat #7", subtitle: "(G)I-DLE · K-Pop", set: "ธรรมดา", rarity: "R", image: "assets/cards/siren-39-r.webp", isDefault: true },
    { id: "card-siren-40-r", name: "Shuhua — Fresh Beat #7", subtitle: "(G)I-DLE · K-Pop", set: "ธรรมดา", rarity: "R", image: "assets/cards/siren-40-r.webp", isDefault: true },
    { id: "card-siren-41-r", name: "Music — Sunny Energy #5", subtitle: "BNK48 · T-Pop", set: "ธรรมดา", rarity: "R", image: "assets/cards/siren-41-r.webp", isDefault: true },
    { id: "card-siren-42-r", name: "Sunmi — Fresh Beat #7", subtitle: "K-Pop Solo", set: "ธรรมดา", rarity: "R", image: "assets/cards/siren-42-r.webp", isDefault: true },
    { id: "card-siren-43-r", name: "Moonbyul — Fresh Beat #7", subtitle: "MAMAMOO · K-Pop", set: "ธรรมดา", rarity: "R", image: "assets/cards/siren-43-r.webp", isDefault: true },
    { id: "card-siren-44-r", name: "Wheein — Fresh Beat #7", subtitle: "MAMAMOO · K-Pop", set: "ธรรมดา", rarity: "R", image: "assets/cards/siren-44-r.webp", isDefault: true },
    { id: "card-siren-45-r", name: "Fond — Sunny Energy #5", subtitle: "BNK48 · T-Pop", set: "ธรรมดา", rarity: "R", image: "assets/cards/siren-45-r.webp", isDefault: true },
    { id: "card-siren-46-n", name: "Jennie — Morning Vibe #8", subtitle: "BLACKPINK · K-Pop", set: "ธรรมดา", rarity: "N", image: "assets/cards/siren-46-n.webp", isDefault: true },
    { id: "card-siren-47-n", name: "Jisoo — Morning Vibe #8", subtitle: "BLACKPINK · K-Pop", set: "ธรรมดา", rarity: "N", image: "assets/cards/siren-47-n.webp", isDefault: true },
    { id: "card-siren-48-n", name: "Winter — Morning Vibe #8", subtitle: "aespa · K-Pop", set: "ธรรมดา", rarity: "N", image: "assets/cards/siren-48-n.webp", isDefault: true },
    { id: "card-siren-49-n", name: "Ink Waruntorn — Off-Stage Cute #5", subtitle: "T-Pop Solo", set: "ธรรมดา", rarity: "N", image: "assets/cards/siren-49-n.webp", isDefault: true },
    { id: "card-siren-50-n", name: "Ningning — Morning Vibe #8", subtitle: "aespa · K-Pop", set: "ธรรมดา", rarity: "N", image: "assets/cards/siren-50-n.webp", isDefault: true },

    // --- 50 Resort & Swimwear Beach Editorial Cards (15 SSR + 20 SR + 10 R + 5 N) ---
    { id: "card-beach-01-ssr", name: "Jang Wonyoung — Stage Sovereign #8", subtitle: "IVE · K-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/beach-01-ssr.webp", isDefault: true },
    { id: "card-beach-02-ssr", name: "Sakura — Stage Sovereign #8", subtitle: "LE SSERAFIM · K-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/beach-02-ssr.webp", isDefault: true },
    { id: "card-beach-03-ssr", name: "BNK48 Stage — Crown Edition #5", subtitle: "BNK48 · T-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/beach-03-ssr.webp", isDefault: true },
    { id: "card-beach-04-ssr", name: "Yuna — Stage Sovereign #8", subtitle: "ITZY · K-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/beach-04-ssr.webp", isDefault: true },
    { id: "card-beach-05-ssr", name: "Miyeon — Stage Sovereign #8", subtitle: "(G)I-DLE · K-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/beach-05-ssr.webp", isDefault: true },
    { id: "card-beach-06-ssr", name: "Shuhua — Stage Sovereign #8", subtitle: "(G)I-DLE · K-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/beach-06-ssr.webp", isDefault: true },
    { id: "card-beach-07-ssr", name: "Cherprang — Runway Prism #6", subtitle: "BNK48 · T-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/beach-07-ssr.webp", isDefault: true },
    { id: "card-beach-08-ssr", name: "Sunmi — Stage Sovereign #8", subtitle: "K-Pop Solo", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/beach-08-ssr.webp", isDefault: true },
    { id: "card-beach-09-ssr", name: "Moonbyul — Stage Sovereign #8", subtitle: "MAMAMOO · K-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/beach-09-ssr.webp", isDefault: true },
    { id: "card-beach-10-ssr", name: "Wheein — Stage Sovereign #8", subtitle: "MAMAMOO · K-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/beach-10-ssr.webp", isDefault: true },
    { id: "card-beach-11-ssr", name: "Music — Runway Prism #6", subtitle: "BNK48 · T-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/beach-11-ssr.webp", isDefault: true },
    { id: "card-beach-12-ssr", name: "Jennie — Spotlight Queen #9", subtitle: "BLACKPINK · K-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/beach-12-ssr.webp", isDefault: true },
    { id: "card-beach-13-ssr", name: "Jisoo — Spotlight Queen #9", subtitle: "BLACKPINK · K-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/beach-13-ssr.webp", isDefault: true },
    { id: "card-beach-14-ssr", name: "Winter — Spotlight Queen #9", subtitle: "aespa · K-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/beach-14-ssr.webp", isDefault: true },
    { id: "card-beach-15-ssr", name: "Fond — Runway Prism #6", subtitle: "BNK48 · T-Pop", set: "ธรรมดา", rarity: "SSR", image: "assets/cards/beach-15-ssr.webp", isDefault: true },
    { id: "card-beach-16-sr", name: "Ningning — Stage Shimmer #9", subtitle: "aespa · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/beach-16-sr.webp", isDefault: true },
    { id: "card-beach-17-sr", name: "Jang Wonyoung — Stage Shimmer #9", subtitle: "IVE · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/beach-17-sr.webp", isDefault: true },
    { id: "card-beach-18-sr", name: "Miyeon — Stage Shimmer #9", subtitle: "(G)I-DLE · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/beach-18-sr.webp", isDefault: true },
    { id: "card-beach-19-sr", name: "Ink Waruntorn — Prism Allure #6", subtitle: "T-Pop Solo", set: "ธรรมดา", rarity: "SR", image: "assets/cards/beach-19-sr.webp", isDefault: true },
    { id: "card-beach-20-sr", name: "Shuhua — Stage Shimmer #9", subtitle: "(G)I-DLE · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/beach-20-sr.webp", isDefault: true },
    { id: "card-beach-21-sr", name: "Moonbyul — Stage Shimmer #9", subtitle: "MAMAMOO · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/beach-21-sr.webp", isDefault: true },
    { id: "card-beach-22-sr", name: "Wheein — Stage Shimmer #9", subtitle: "MAMAMOO · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/beach-22-sr.webp", isDefault: true },
    { id: "card-beach-23-sr", name: "BNK48 Stage — Prism Allure #6", subtitle: "BNK48 · T-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/beach-23-sr.webp", isDefault: true },
    { id: "card-beach-24-sr", name: "Jennie — Chic Encore #10", subtitle: "BLACKPINK · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/beach-24-sr.webp", isDefault: true },
    { id: "card-beach-25-sr", name: "Jisoo — Chic Encore #10", subtitle: "BLACKPINK · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/beach-25-sr.webp", isDefault: true },
    { id: "card-beach-26-sr", name: "Winter — Chic Encore #10", subtitle: "aespa · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/beach-26-sr.webp", isDefault: true },
    { id: "card-beach-27-sr", name: "Cherprang — Midnight Glow #7", subtitle: "BNK48 · T-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/beach-27-sr.webp", isDefault: true },
    { id: "card-beach-28-sr", name: "Ningning — Chic Encore #10", subtitle: "aespa · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/beach-28-sr.webp", isDefault: true },
    { id: "card-beach-29-sr", name: "Jang Wonyoung — Chic Encore #10", subtitle: "IVE · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/beach-29-sr.webp", isDefault: true },
    { id: "card-beach-30-sr", name: "Miyeon — Chic Encore #10", subtitle: "(G)I-DLE · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/beach-30-sr.webp", isDefault: true },
    { id: "card-beach-31-sr", name: "Music — Midnight Glow #7", subtitle: "BNK48 · T-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/beach-31-sr.webp", isDefault: true },
    { id: "card-beach-32-sr", name: "Shuhua — Chic Encore #10", subtitle: "(G)I-DLE · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/beach-32-sr.webp", isDefault: true },
    { id: "card-beach-33-sr", name: "Moonbyul — Chic Encore #10", subtitle: "MAMAMOO · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/beach-33-sr.webp", isDefault: true },
    { id: "card-beach-34-sr", name: "Wheein — Chic Encore #10", subtitle: "MAMAMOO · K-Pop", set: "ธรรมดา", rarity: "SR", image: "assets/cards/beach-34-sr.webp", isDefault: true },
    { id: "card-beach-35-sr", name: "Ink Waruntorn — Midnight Glow #7", subtitle: "T-Pop Solo", set: "ธรรมดา", rarity: "SR", image: "assets/cards/beach-35-sr.webp", isDefault: true },
    { id: "card-beach-36-r", name: "Chorong — Sweet Melody", subtitle: "Apink · K-Pop", set: "ธรรมดา", rarity: "R", image: "assets/cards/beach-36-r.webp", isDefault: true },
    { id: "card-beach-37-r", name: "Bomi — Sweet Melody", subtitle: "Apink · K-Pop", set: "ธรรมดา", rarity: "R", image: "assets/cards/beach-37-r.webp", isDefault: true },
    { id: "card-beach-38-r", name: "Eunji — Sweet Melody", subtitle: "Apink · K-Pop", set: "ธรรมดา", rarity: "R", image: "assets/cards/beach-38-r.webp", isDefault: true },
    { id: "card-beach-39-r", name: "BNK48 Stage — Fresh Beat #7", subtitle: "BNK48 · T-Pop", set: "ธรรมดา", rarity: "R", image: "assets/cards/beach-39-r.webp", isDefault: true },
    { id: "card-beach-40-r", name: "Hayoung — Sweet Melody", subtitle: "Apink · K-Pop", set: "ธรรมดา", rarity: "R", image: "assets/cards/beach-40-r.webp", isDefault: true },
    { id: "card-beach-41-r", name: "Sieun — Sweet Melody", subtitle: "STAYC · K-Pop", set: "ธรรมดา", rarity: "R", image: "assets/cards/beach-41-r.webp", isDefault: true },
    { id: "card-beach-42-r", name: "Kwon Eunbi — Sweet Melody", subtitle: "K-Pop Solo", set: "ธรรมดา", rarity: "R", image: "assets/cards/beach-42-r.webp", isDefault: true },
    { id: "card-beach-43-r", name: "Cherprang — Pure Charm #8", subtitle: "BNK48 · T-Pop", set: "ธรรมดา", rarity: "R", image: "assets/cards/beach-43-r.webp", isDefault: true },
    { id: "card-beach-44-r", name: "Choi Yena — Sweet Melody", subtitle: "K-Pop Solo", set: "ธรรมดา", rarity: "R", image: "assets/cards/beach-44-r.webp", isDefault: true },
    { id: "card-beach-45-r", name: "Jo Yuri — Sweet Melody", subtitle: "K-Pop Solo", set: "ธรรมดา", rarity: "R", image: "assets/cards/beach-45-r.webp", isDefault: true },
    { id: "card-beach-46-n", name: "Nagyung — Daily Snap", subtitle: "fromis_9 · K-Pop", set: "ธรรมดา", rarity: "N", image: "assets/cards/beach-46-n.webp", isDefault: true },
    { id: "card-beach-47-n", name: "Music — Morning Vibe #8", subtitle: "BNK48 · T-Pop", set: "ธรรมดา", rarity: "N", image: "assets/cards/beach-47-n.webp", isDefault: true },
    { id: "card-beach-48-n", name: "Chorong — Backstage Glow #2", subtitle: "Apink · K-Pop", set: "ธรรมดา", rarity: "N", image: "assets/cards/beach-48-n.webp", isDefault: true },
    { id: "card-beach-49-n", name: "Bomi — Backstage Glow #2", subtitle: "Apink · K-Pop", set: "ธรรมดา", rarity: "N", image: "assets/cards/beach-49-n.webp", isDefault: true },
    { id: "card-beach-50-n", name: "Eunji — Backstage Glow #2", subtitle: "Apink · K-Pop", set: "ธรรมดา", rarity: "N", image: "assets/cards/beach-50-n.webp", isDefault: true },

    // --- 12 Summer Swimwear Resort Collection Cards (4 SSR + 4 SR + 2 R + 2 N) ---
    { id: "card-swim-01-ssr", name: "Yacht Sunset — Golden Silk", subtitle: "Summer Resort · ชุดว่ายน้ำ", set: "ชุดว่ายน้ำ", rarity: "SSR", image: "assets/cards/swim-01-ssr.jpg", isDefault: true },
    { id: "card-swim-02-ssr", name: "Santorini — Lavender Infinity", subtitle: "Summer Resort · ชุดว่ายน้ำ", set: "ชุดว่ายน้ำ", rarity: "SSR", image: "assets/cards/swim-02-ssr.jpg", isDefault: true },
    { id: "card-swim-03-ssr", name: "Maldives — Coral Lagoon", subtitle: "Summer Resort · ชุดว่ายน้ำ", set: "ชุดว่ายน้ำ", rarity: "SSR", image: "assets/cards/swim-03-ssr.jpg", isDefault: true },
    { id: "card-swim-04-ssr", name: "Bali Twilight — Emerald Pearl", subtitle: "Summer Resort · ชุดว่ายน้ำ", set: "ชุดว่ายน้ำ", rarity: "SSR", image: "assets/cards/swim-04-ssr.jpg", isDefault: true },
    { id: "card-swim-05-sr", name: "Malibu — Sky Gingham", subtitle: "Summer Resort · ชุดว่ายน้ำ", set: "ชุดว่ายน้ำ", rarity: "SR", image: "assets/cards/swim-05-sr.jpg", isDefault: true },
    { id: "card-swim-06-sr", name: "Okinawa — Mint Surf Breeze", subtitle: "Summer Resort · ชุดว่ายน้ำ", set: "ชุดว่ายน้ำ", rarity: "SR", image: "assets/cards/swim-06-sr.jpg", isDefault: true },
    { id: "card-swim-07-sr", name: "Phuket Cabana — Lemon Ruffle", subtitle: "Summer Resort · ชุดว่ายน้ำ", set: "ชุดว่ายน้ำ", rarity: "SR", image: "assets/cards/swim-07-sr.jpg", isDefault: true },
    { id: "card-swim-08-sr", name: "Capri Cove — Riviera Stripe", subtitle: "Summer Resort · ชุดว่ายน้ำ", set: "ชุดว่ายน้ำ", rarity: "SR", image: "assets/cards/swim-08-sr.jpg", isDefault: true },
    { id: "card-swim-09-r", name: "Jeju Promenade — Peach Sunhat", subtitle: "Summer Resort · ชุดว่ายน้ำ", set: "ชุดว่ายน้ำ", rarity: "R", image: "assets/cards/swim-09-r.jpg", isDefault: true },
    { id: "card-swim-10-r", name: "Hawaii Palms — Tropical Floral", subtitle: "Summer Resort · ชุดว่ายน้ำ", set: "ชุดว่ายน้ำ", rarity: "R", image: "assets/cards/swim-10-r.jpg", isDefault: true },
    { id: "card-swim-11-n", name: "Rooftop Pool — Cream Lounge", subtitle: "Summer Resort · ชุดว่ายน้ำ", set: "ชุดว่ายน้ำ", rarity: "N", image: "assets/cards/swim-11-n.jpg", isDefault: true },
    { id: "card-swim-12-n", name: "Boardwalk — Pastel Coral", subtitle: "Summer Resort · ชุดว่ายน้ำ", set: "ชุดว่ายน้ำ", rarity: "N", image: "assets/cards/swim-12-n.jpg", isDefault: true },

    // --- 12 T-Pop Summer Swimwear Collection Cards (4 SSR + 4 SR + 2 R + 2 N) ---
    { id: "card-tpop-swim-01-ssr", name: "Phuket Sunset — Golden Andaman", subtitle: "T-Pop Summer · ชุดว่ายน้ำ T-Pop", set: "ชุดว่ายน้ำ T-Pop", rarity: "SSR", image: "assets/cards/tpop-swim-01-ssr.jpg", isDefault: true },
    { id: "card-tpop-swim-03-ssr", name: "Koh Samui — Pink Horizon", subtitle: "T-Pop Summer · ชุดว่ายน้ำ T-Pop", set: "ชุดว่ายน้ำ T-Pop", rarity: "SSR", image: "assets/cards/tpop-swim-03-ssr.jpg", isDefault: true },
    { id: "card-tpop-swim-04-ssr", name: "Krabi Railay — White Pearl", subtitle: "T-Pop Summer · ชุดว่ายน้ำ T-Pop", set: "ชุดว่ายน้ำ T-Pop", rarity: "SSR", image: "assets/cards/tpop-swim-04-ssr.jpg", isDefault: true },
    { id: "card-tpop-swim-06-ssr", name: "Pattaya Yacht — Golden Sunbeam", subtitle: "T-Pop Summer · ชุดว่ายน้ำ T-Pop", set: "ชุดว่ายน้ำ T-Pop", rarity: "SSR", image: "assets/cards/tpop-swim-06-ssr.jpg", isDefault: true },
    { id: "card-tpop-swim-02-sr", name: "Hua Hin Cabana — Pastel Ribbon", subtitle: "T-Pop Summer · ชุดว่ายน้ำ T-Pop", set: "ชุดว่ายน้ำ T-Pop", rarity: "SR", image: "assets/cards/tpop-swim-02-sr.jpg", isDefault: true },
    { id: "card-tpop-swim-05-sr", name: "Koh Lipe — Floral Lagoon", subtitle: "T-Pop Summer · ชุดว่ายน้ำ T-Pop", set: "ชุดว่ายน้ำ T-Pop", rarity: "SR", image: "assets/cards/tpop-swim-05-sr.jpg", isDefault: true },
    { id: "card-tpop-swim-07-sr", name: "Phi Phi Cove — Ivory Shore", subtitle: "T-Pop Summer · ชุดว่ายน้ำ T-Pop", set: "ชุดว่ายน้ำ T-Pop", rarity: "SR", image: "assets/cards/tpop-swim-07-sr.jpg", isDefault: true },
    { id: "card-tpop-swim-08-sr", name: "Similan Blue — Ocean Wave", subtitle: "T-Pop Summer · ชุดว่ายน้ำ T-Pop", set: "ชุดว่ายน้ำ T-Pop", rarity: "SR", image: "assets/cards/tpop-swim-08-sr.jpg", isDefault: true },
    { id: "card-tpop-swim-09-r", name: "Koh Samet — Sunhat Breeze", subtitle: "T-Pop Summer · ชุดว่ายน้ำ T-Pop", set: "ชุดว่ายน้ำ T-Pop", rarity: "R", image: "assets/cards/tpop-swim-09-r.jpg", isDefault: true },
    { id: "card-tpop-swim-10-r", name: "Koh Tao — Chic Monokini", subtitle: "T-Pop Summer · ชุดว่ายน้ำ T-Pop", set: "ชุดว่ายน้ำ T-Pop", rarity: "R", image: "assets/cards/tpop-swim-10-r.jpg", isDefault: true },
    { id: "card-tpop-swim-11-n", name: "Bangsaen — Scarlet Summer", subtitle: "T-Pop Summer · ชุดว่ายน้ำ T-Pop", set: "ชุดว่ายน้ำ T-Pop", rarity: "N", image: "assets/cards/tpop-swim-11-n.jpg", isDefault: true },
    { id: "card-tpop-swim-12-n", name: "Koh Chang — Turquoise Dip", subtitle: "T-Pop Summer · ชุดว่ายน้ำ T-Pop", set: "ชุดว่ายน้ำ T-Pop", rarity: "N", image: "assets/cards/tpop-swim-12-n.jpg", isDefault: true },

    // --- 12 Jennie BLACKPINK Exclusive Solo Collection Cards (4 SSR + 4 SR + 2 R + 2 N) ---
    { id: "card-jennie-bp-01-ssr", name: "Jennie — COEX Live Starlight", subtitle: "BLACKPINK · K-Pop", set: "Jennie BLACKPINK", rarity: "SSR", image: "assets/cards/jennie-01-ssr.jpg", isDefault: true },
    { id: "card-jennie-bp-02-ssr", name: "Jennie — Velvet Ruby Smile", subtitle: "BLACKPINK · K-Pop", set: "Jennie BLACKPINK", rarity: "SSR", image: "assets/cards/jennie-02-ssr.jpg", isDefault: true },
    { id: "card-jennie-bp-03-ssr", name: "Jennie — Seoul Spotlight Muse", subtitle: "BLACKPINK · K-Pop", set: "Jennie BLACKPINK", rarity: "SSR", image: "assets/cards/jennie-03-ssr.jpg", isDefault: true },
    { id: "card-jennie-bp-04-ssr", name: "Jennie — Iconic Stage Crown", subtitle: "BLACKPINK · K-Pop", set: "Jennie BLACKPINK", rarity: "SSR", image: "assets/cards/jennie-04-ssr.jpg", isDefault: true },
    { id: "card-jennie-bp-05-sr", name: "Jennie — Stage Shimmer Aura", subtitle: "BLACKPINK · K-Pop", set: "Jennie BLACKPINK", rarity: "SR", image: "assets/cards/jennie-05-sr.jpg", isDefault: true },
    { id: "card-jennie-bp-06-sr", name: "Jennie — Encore Glow", subtitle: "BLACKPINK · K-Pop", set: "Jennie BLACKPINK", rarity: "SR", image: "assets/cards/jennie-06-sr.jpg", isDefault: true },
    { id: "card-jennie-bp-07-sr", name: "Jennie — Golden Disc Grace", subtitle: "BLACKPINK · K-Pop", set: "Jennie BLACKPINK", rarity: "SR", image: "assets/cards/jennie-07-sr.jpg", isDefault: true },
    { id: "card-jennie-bp-08-sr", name: "Jennie — Runway Elegance", subtitle: "BLACKPINK · K-Pop", set: "Jennie BLACKPINK", rarity: "SR", image: "assets/cards/jennie-08-sr.jpg", isDefault: true },
    { id: "card-jennie-bp-09-r", name: "Jennie — Chic Portrait", subtitle: "BLACKPINK · K-Pop", set: "Jennie BLACKPINK", rarity: "R", image: "assets/cards/jennie-09-r.jpg", isDefault: true },
    { id: "card-jennie-bp-10-r", name: "Jennie — Soft Glance", subtitle: "BLACKPINK · K-Pop", set: "Jennie BLACKPINK", rarity: "R", image: "assets/cards/jennie-10-r.jpg", isDefault: true },
    { id: "card-jennie-bp-11-n", name: "Jennie — Seoul Finale Snap", subtitle: "BLACKPINK · K-Pop", set: "Jennie BLACKPINK", rarity: "N", image: "assets/cards/jennie-11-n.jpg", isDefault: true },
    { id: "card-jennie-bp-12-n", name: "Jennie — Sweet Fansign", subtitle: "BLACKPINK · K-Pop", set: "Jennie BLACKPINK", rarity: "N", image: "assets/cards/jennie-12-n.jpg", isDefault: true }
  ];

  const SET_QUESTS = [
    {
      id: "quest-jennie-bp-ssr",
      title: "🖤💗 Jennie BLACKPINK SSR (4/4)",
      desc: "สะสมการ์ดเดี่ยว Jennie BLACKPINK ระดับ SSR ครบทั้ง 4 ใบ",
      badge: "🖤💗 Jendeukie Queen",
      rewardTokens: 8,
      requiredIds: ["card-jennie-bp-01-ssr", "card-jennie-bp-02-ssr", "card-jennie-bp-03-ssr", "card-jennie-bp-04-ssr"]
    },
    {
      id: "quest-jennie-bp-all",
      title: "👑 ครบคอลเลกชัน Jennie BLACKPINK (12/12)",
      desc: "สะสมการ์ดเซ็ต Jennie BLACKPINK ล้วนครบทุกใบ",
      badge: "💎 Ultimate BLINK",
      rewardTokens: 12,
      requiredIds: [
        "card-jennie-bp-01-ssr", "card-jennie-bp-02-ssr", "card-jennie-bp-03-ssr", "card-jennie-bp-04-ssr",
        "card-jennie-bp-05-sr", "card-jennie-bp-06-sr", "card-jennie-bp-07-sr", "card-jennie-bp-08-sr",
        "card-jennie-bp-09-r", "card-jennie-bp-10-r", "card-jennie-bp-11-n", "card-jennie-bp-12-n"
      ]
    },
    {
      id: "quest-tpop-swim-ssr",
      title: "🇹🇭🏖️ ชุดว่ายน้ำ T-Pop SSR (4/4)",
      desc: "สะสมการ์ดชุดว่ายน้ำ T-Pop ระดับ SSR ครบทั้ง 4 ใบ (Phuket, Samui, Krabi, Pattaya)",
      badge: "🌴 T-Pop Beach Queen",
      rewardTokens: 8,
      requiredIds: ["card-tpop-swim-01-ssr", "card-tpop-swim-03-ssr", "card-tpop-swim-04-ssr", "card-tpop-swim-06-ssr"]
    },
    {
      id: "quest-tpop-swim-all",
      title: "🇹🇭👙 ครบเซ็ตชุดว่ายน้ำ T-Pop (12/12)",
      desc: "สะสมการ์ดคอลเลกชันชุดว่ายน้ำเฉพาะ T-Pop ทะเลไทยครบทุกใบ",
      badge: "🌺 T-Pop Summer Icon",
      rewardTokens: 12,
      requiredIds: [
        "card-tpop-swim-01-ssr", "card-tpop-swim-03-ssr", "card-tpop-swim-04-ssr", "card-tpop-swim-06-ssr",
        "card-tpop-swim-02-sr", "card-tpop-swim-05-sr", "card-tpop-swim-07-sr", "card-tpop-swim-08-sr",
        "card-tpop-swim-09-r", "card-tpop-swim-10-r", "card-tpop-swim-11-n", "card-tpop-swim-12-n"
      ]
    },
    {
      id: "quest-swimwear-ssr",
      title: "🏖️ คอลเลกชันชุดว่ายน้ำ SSR (4/4)",
      desc: "สะสมการ์ดชุดว่ายน้ำระดับ SSR ครบทั้ง 4 ใบ (Yacht, Santorini, Maldives, Bali)",
      badge: "🏖️ Beach Queen",
      rewardTokens: 8,
      requiredIds: ["card-swim-01-ssr", "card-swim-02-ssr", "card-swim-03-ssr", "card-swim-04-ssr"]
    },
    {
      id: "quest-swimwear-all",
      title: "👙 ครบคอลเลกชันชุดว่ายน้ำ (12/12)",
      desc: "สะสมการ์ดเซ็ตชุดว่ายน้ำ Summer Resort ครบทุกใบ",
      badge: "👙 Summer Icon",
      rewardTokens: 12,
      requiredIds: [
        "card-swim-01-ssr", "card-swim-02-ssr", "card-swim-03-ssr", "card-swim-04-ssr",
        "card-swim-05-sr", "card-swim-06-sr", "card-swim-07-sr", "card-swim-08-sr",
        "card-swim-09-r", "card-swim-10-r", "card-swim-11-n", "card-swim-12-n"
      ]
    },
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
      id: "quest-luxe",
      title: "ครบเซ็ต Luxe Couture SSR (4/4)",
      desc: "สะสมการ์ดคอลเล็กชัน Luxe ระดับ SSR 4 ใบแรก",
      badge: "🎀 Luxe Angel",
      rewardTokens: 6,
      requiredIds: ["card-luxe-01-ssr", "card-luxe-02-ssr", "card-luxe-03-ssr", "card-luxe-04-ssr"]
    },
    {
      id: "quest-angel",
      title: "ครบเซ็ต Angel Runway SSR (5/5)",
      desc: "สะสมดารานางแบบ Angel ระดับ SSR 5 ใบแรก (Adriana, Alessandra, Candice, Miranda, Barbara)",
      badge: "🪽 Runway Angel",
      rewardTokens: 6,
      requiredIds: ["card-angel-01-ssr", "card-angel-02-ssr", "card-angel-03-ssr", "card-angel-04-ssr", "card-angel-05-ssr"]
    },
    {
      id: "quest-noir",
      title: "ครบเซ็ต Velvet Noir SSR (5/5)",
      desc: "สะสมคอลเล็กชันพรมแดง After-Dark ระดับ SSR 5 ใบแรก",
      badge: "🖤 Velvet Siren",
      rewardTokens: 6,
      requiredIds: ["card-noir-01-ssr", "card-noir-02-ssr", "card-noir-03-ssr", "card-noir-04-ssr", "card-noir-05-ssr"]
    },
    {
      id: "quest-master",
      title: "นักสะสม MyHaven (8/8)",
      desc: "สะสมการ์ดชุดเริ่มต้นครบ 8 ใบแรก",
      badge: "✨ Haven Legend",
      rewardTokens: 5,
      requiredIds: DEFAULT_CARDS.slice(0, 8).map((c) => c.id)
    },
    {
      id: "quest-sirens",
      title: "ครบเซ็ต Thai & Global Sirens SSR (5/5)",
      desc: "สะสมดาราเซ็ต Sirens ระดับ SSR 5 ใบแรก",
      badge: "💃 Glam Siren",
      rewardTokens: 8,
      requiredIds: ["card-siren-01-ssr", "card-siren-02-ssr", "card-siren-03-ssr", "card-siren-04-ssr", "card-siren-05-ssr"]
    },
    {
      id: "quest-beach",
      title: "ครบเซ็ต Beach & Bikini SSR (5/5)",
      desc: "สะสมการ์ดชุดว่ายน้ำเซ็ต Beach ระดับ SSR 5 ใบแรก",
      badge: "🏖️ Beach Queen",
      rewardTokens: 8,
      requiredIds: ["card-beach-01-ssr", "card-beach-02-ssr", "card-beach-03-ssr", "card-beach-04-ssr", "card-beach-05-ssr"]
    }
  ];

  const BUILTIN_REDEEM_CODES = [
    {
      code: "STAR500",
      label: "+500 เศษดาว ✧",
      type: "stardust",
      amount: 500,
      maxUses: 1,
      expiresAt: "",
      isBuiltin: true
    },
    {
      code: "GACHA10",
      label: "+10 เหรียญสุ่ม ✦",
      type: "tokens",
      amount: 10,
      maxUses: 1,
      expiresAt: "",
      isBuiltin: true
    },
    {
      code: "CHILLGIFT",
      label: "การ์ด R 1 ใบ + 50 เศษดาว ✧",
      type: "card",
      cardRarity: "R",
      stardust: 50,
      maxUses: 1,
      expiresAt: "",
      isBuiltin: true
    },
    {
      code: "PITYBOOST",
      label: "ลดตัวนับการันตี (Pity) ลง 5",
      type: "pity",
      amount: 5,
      maxUses: 1,
      expiresAt: "",
      isBuiltin: true
    },
    {
      code: "VIPSTAR",
      label: "แพ็ก VIP: +200 เศษดาว ✧ & +5 เหรียญ ✦",
      type: "bundle",
      stardust: 200,
      tokens: 5,
      maxUses: 1,
      expiresAt: "",
      isBuiltin: true
    }
  ];

  const EXPEDITION_SPEEDUP_COST = 50;
  const EXPEDITION_MISSIONS = [
    {
      id: "cafe-walk",
      name: "เดินเล่นคาเฟ่",
      durationLabel: "1 ชม.",
      durationMs: 1 * 60 * 60 * 1000,
      icon: "☕",
      tone: "lime",
      baseDust: 30,
      baseTokens: 0,
      bonusTokenChance: 0.2,
      bonusTokenAmount: 1,
      bonusDustChance: 0,
      bonusDustAmount: 0,
      pityReduce: 0,
      rewardText: "+30 เศษดาว ✧ · โอกาส 20% รับ +1 เหรียญสุ่ม ✦"
    },
    {
      id: "stage-rehearsal",
      name: "ซ้อมใหญ่หน้าเวที",
      durationLabel: "4 ชม.",
      durationMs: 4 * 60 * 60 * 1000,
      icon: "🎤",
      tone: "violet",
      baseDust: 120,
      baseTokens: 1,
      bonusTokenChance: 0,
      bonusTokenAmount: 0,
      bonusDustChance: 0.35,
      bonusDustAmount: 50,
      pityReduce: 0,
      rewardText: "+120 เศษดาว ✧ · +1 เหรียญ ✦ · โอกาส 35% โบนัส +50 ✧"
    },
    {
      id: "world-tour",
      name: "เวิลด์ทัวร์ข้ามคืน",
      durationLabel: "8 ชม.",
      durationMs: 8 * 60 * 60 * 1000,
      icon: "✈️",
      tone: "peach",
      baseDust: 250,
      baseTokens: 2,
      bonusTokenChance: 0,
      bonusTokenAmount: 0,
      bonusDustChance: 0,
      bonusDustAmount: 0,
      pityReduce: 1,
      rewardText: "+250 เศษดาว ✧ · +2 เหรียญ ✦ · ลดการันตี (Pity) ลง 1"
    }
  ];

  const CARD_POWER_META = {
    N: { base: 100, perDup: 25 },
    R: { base: 250, perDup: 60 },
    SR: { base: 550, perDup: 130 },
    SSR: { base: 1200, perDup: 280 }
  };

  const EXPEDITION_STAGES = [
    {
      id: "stage-1",
      number: 1,
      name: "Matcha Morning Walk",
      theme: "คาเฟ่ยามเช้า",
      icon: "🍵",
      recommendedPower: 250,
      durationLabel: "30 นาที",
      durationMs: 30 * 60 * 1000,
      baseDust: 40,
      baseTokens: 0,
      pityReduce: 0,
      firstClearDust: 60,
      firstClearTokens: 2
    },
    {
      id: "stage-2",
      number: 2,
      name: "Pastel Street Shoot",
      theme: "สตรีทแฟชั่นพาสเทล",
      icon: "📸",
      recommendedPower: 600,
      durationLabel: "1 ชม.",
      durationMs: 60 * 60 * 1000,
      baseDust: 75,
      baseTokens: 0,
      pityReduce: 0,
      firstClearDust: 100,
      firstClearTokens: 2
    },
    {
      id: "stage-3",
      number: 3,
      name: "Sunset Beach Runway",
      theme: "รันเวย์ริมทะเล",
      icon: "🏖️",
      recommendedPower: 1100,
      durationLabel: "2 ชม.",
      durationMs: 2 * 60 * 60 * 1000,
      baseDust: 120,
      baseTokens: 1,
      pityReduce: 0,
      firstClearDust: 150,
      firstClearTokens: 3
    },
    {
      id: "stage-4",
      number: 4,
      name: "Neon Stage Showcase",
      theme: "คอนเสิร์ตแสงนีออน",
      icon: "🎤",
      recommendedPower: 1650,
      durationLabel: "3 ชม.",
      durationMs: 3 * 60 * 60 * 1000,
      baseDust: 170,
      baseTokens: 1,
      pityReduce: 0,
      firstClearDust: 200,
      firstClearTokens: 3
    },
    {
      id: "stage-5",
      number: 5,
      name: "Bangkok Gala Night",
      theme: "พรมแดงกรุงเทพฯ",
      icon: "✨",
      recommendedPower: 2200,
      durationLabel: "4 ชม.",
      durationMs: 4 * 60 * 60 * 1000,
      baseDust: 230,
      baseTokens: 2,
      pityReduce: 0,
      firstClearDust: 260,
      firstClearTokens: 4
    },
    {
      id: "stage-6",
      number: 6,
      name: "Paris Haute Couture",
      theme: "แฟชั่นวีคปารีส",
      icon: "🗼",
      recommendedPower: 2800,
      durationLabel: "6 ชม.",
      durationMs: 6 * 60 * 60 * 1000,
      baseDust: 310,
      baseTokens: 2,
      pityReduce: 0,
      firstClearDust: 350,
      firstClearTokens: 5
    },
    {
      id: "stage-7",
      number: 7,
      name: "Cannes Red Carpet",
      theme: "เทศกาลเมืองคานส์",
      icon: "🎬",
      recommendedPower: 3400,
      durationLabel: "7 ชม.",
      durationMs: 7 * 60 * 60 * 1000,
      baseDust: 400,
      baseTokens: 3,
      pityReduce: 0,
      firstClearDust: 450,
      firstClearTokens: 6
    },
    {
      id: "stage-8",
      number: 8,
      name: "World Tour Grand Finale",
      theme: "เวิลด์ทัวร์รอบชิงชนะเลิศ",
      icon: "👑",
      recommendedPower: 4000,
      durationLabel: "8 ชม.",
      durationMs: 8 * 60 * 60 * 1000,
      baseDust: 520,
      baseTokens: 4,
      pityReduce: 1,
      firstClearDust: 600,
      firstClearTokens: 10
    }
  ];

  const DAILY_LOGIN_REWARDS = [
    { day: 1, tokens: 1, stardust: 0, icon: "✦", label: "+1 ✦" },
    { day: 2, tokens: 1, stardust: 20, icon: "✧", label: "+1 ✦ · +20 ✧" },
    { day: 3, tokens: 2, stardust: 0, icon: "✦", label: "+2 ✦" },
    { day: 4, tokens: 1, stardust: 40, icon: "✧", label: "+1 ✦ · +40 ✧" },
    { day: 5, tokens: 2, stardust: 30, icon: "✨", label: "+2 ✦ · +30 ✧" },
    { day: 6, tokens: 3, stardust: 0, icon: "🎟️", label: "+3 ✦" },
    { day: 7, tokens: 5, stardust: 100, icon: "👑", label: "+5 ✦ · +100 ✧", isJackpot: true }
  ];

  const STREAK_MILESTONES = [
    { days: 3, tokens: 1, stardust: 30, label: "3 วันติด", rewardText: "+1 ✦ · +30 ✧" },
    { days: 7, tokens: 3, stardust: 80, label: "7 วันติด", rewardText: "+3 ✦ · +80 ✧", badge: "🔥 7-Day Regular" },
    { days: 14, tokens: 5, stardust: 150, label: "14 วันติด", rewardText: "+5 ✦ · +150 ✧", badge: "💎 14-Day Devoted" },
    { days: 30, tokens: 10, stardust: 300, label: "30 วันติด", rewardText: "+10 ✦ · +300 ✧", badge: "👑 30-Day Legend" }
  ];

  function cloneDefaults() {
    return DEFAULT_CARDS.map((c) => ({ ...c }));
  }

  function getDateKeyOffset(daysOffset = 0) {
    const d = new Date();
    d.setDate(d.getDate() + daysOffset);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function getTodayKey() {
    return getDateKeyOffset(0);
  }

  function getYesterdayKey() {
    return getDateKeyOffset(-1);
  }

  function normalizeDailyStreak(rawStreak, legacyLastClaim) {
    const src = rawStreak && typeof rawStreak === "object" ? rawStreak : {};
    const validDate = (v) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : "");
    let lastCheckIn = validDate(src.lastCheckIn);
    const legacy = validDate(legacyLastClaim);
    if (legacy && (!lastCheckIn || legacy > lastCheckIn)) {
      lastCheckIn = legacy;
    }
    let streak = typeof src.streak === "number" && src.streak >= 0 ? Math.floor(src.streak) : 0;
    let totalDays = typeof src.totalDays === "number" && src.totalDays >= 0 ? Math.floor(src.totalDays) : 0;
    let bestStreak = typeof src.bestStreak === "number" && src.bestStreak >= 0 ? Math.floor(src.bestStreak) : 0;

    if (lastCheckIn) {
      if (streak === 0 && (lastCheckIn === getTodayKey() || lastCheckIn === getYesterdayKey())) {
        streak = 1;
      }
      if (totalDays === 0) totalDays = Math.max(1, streak);
      if (bestStreak < streak) bestStreak = streak;
    }

    const validMilestoneDays = new Set(STREAK_MILESTONES.map((m) => m.days));
    const claimedMilestones = Array.isArray(src.claimedMilestones)
      ? Array.from(new Set(src.claimedMilestones.map((n) => Number(n)).filter((n) => validMilestoneDays.has(n))))
          .sort((a, b) => a - b)
      : [];

    return {
      streak,
      bestStreak,
      totalDays,
      lastCheckIn,
      claimedMilestones
    };
  }

  function normalizeCodeKey(raw) {
    return String(raw || "").trim().toUpperCase();
  }

  function migrateCardImagePath(img) {
    if (typeof img !== "string") return "";
    if (/assets\/cards\/((tpop-)?swim-|jennie-\d{2}-)/i.test(img)) return img;
    return img.replace(/(assets\/cards\/[a-zA-Z0-9_-]+)\.jpe?g$/i, "$1.webp");
  }

  const CATALOG_VERSION = 7;

  function normalizeState(raw) {
    const base = raw && typeof raw === "object" ? raw : {};
    const defaultById = Object.fromEntries(DEFAULT_CARDS.map((c) => [c.id, c]));
    const needsCatalogRefresh = (base.catalogVersion || 0) < CATALOG_VERSION;

    let cards = Array.isArray(base.cards) && base.cards.length > 0
      ? base.cards
          .filter((c) => c && c.id && c.name && RARITY_META[c.rarity])
          .map((c) => {
            const def = defaultById[c.id];
            if (def && needsCatalogRefresh && c.isDefault !== false) {
              return {
                ...c,
                name: def.name,
                subtitle: def.subtitle,
                set: def.set,
                image: def.image
              };
            }
            return {
              ...c,
              set: c.set || def?.set || "Custom",
              image: migrateCardImagePath(c.image || def?.image || "assets/cards/jennie-ssr.webp")
            };
          })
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
    const cardStars = {};
    if (base.cardStars && typeof base.cardStars === "object") {
      Object.entries(base.cardStars).forEach(([cid, st]) => {
        const n = Math.floor(Number(st) || 1);
        if (n >= 2 && n <= 5) cardStars[cid] = n;
      });
    }
    const showcase = Array.isArray(base.showcase)
      ? base.showcase.filter((id) => (owned[id] || 0) > 0 && cards.some((c) => c.id === id)).slice(0, 3)
      : [];

    const claimedQuests = Array.isArray(base.claimedQuests) ? base.claimedQuests : [];

    const redeemedCodes = {};
    if (base.redeemedCodes && typeof base.redeemedCodes === "object") {
      Object.entries(base.redeemedCodes).forEach(([k, v]) => {
        const key = normalizeCodeKey(k);
        const count = typeof v === "number" ? Math.max(0, Math.floor(v)) : (v ? 1 : 0);
        if (key && count > 0) redeemedCodes[key] = count;
      });
    }

    const customCodes = Array.isArray(base.customCodes)
      ? base.customCodes
          .filter((c) => c && normalizeCodeKey(c.code) && ["stardust", "tokens", "card", "pity", "bundle"].includes(c.type))
          .map((c) => ({
            code: normalizeCodeKey(c.code),
            label: typeof c.label === "string" ? c.label : "",
            type: c.type,
            amount: Math.max(0, Math.floor(Number(c.amount) || 0)),
            tokens: Math.max(0, Math.floor(Number(c.tokens) || 0)),
            stardust: Math.max(0, Math.floor(Number(c.stardust) || 0)),
            cardRarity: RARITY_META[c.cardRarity] ? c.cardRarity : "R",
            cardId: typeof c.cardId === "string" ? c.cardId : "",
            maxUses: Math.max(0, Math.floor(Number(c.maxUses) || 0)),
            expiresAt: typeof c.expiresAt === "string" ? c.expiresAt.trim() : "",
            isBuiltin: false
          }))
      : [];

    const redeemHistory = Array.isArray(base.redeemHistory)
      ? base.redeemHistory
          .filter((h) => h && h.code && h.summary)
          .slice(0, 30)
      : [];

    const validMissionIds = new Set(EXPEDITION_MISSIONS.map((m) => m.id));
    const validStageIds = new Set(EXPEDITION_STAGES.map((s) => s.id));
    const rawExps = Array.isArray(base.activeExpeditions)
      ? base.activeExpeditions
      : Array.isArray(base.expeditions)
        ? base.expeditions
        : [];
    const activeExpeditions = rawExps
      .filter((e) => {
        if (!e || !e.id || !Array.isArray(e.cardIds) || e.cardIds.length === 0) return false;
        if (e.kind === "stage" || validStageIds.has(e.stageId)) return validStageIds.has(e.stageId);
        return validMissionIds.has(e.missionId);
      })
      .map((e) => {
        const isStage = e.kind === "stage" || validStageIds.has(e.stageId);
        return {
          id: String(e.id),
          kind: isStage ? "stage" : "mission",
          missionId: isStage ? "" : e.missionId,
          stageId: isStage ? e.stageId : "",
          cardIds: e.cardIds.filter((id) => cards.some((c) => c.id === id)).slice(0, 3),
          teamPower: typeof e.teamPower === "number" ? Math.max(0, Math.floor(e.teamPower)) : 0,
          successChance: typeof e.successChance === "number" ? Math.max(10, Math.min(100, Math.floor(e.successChance))) : 100,
          rewardMult: typeof e.rewardMult === "number" && e.rewardMult > 0 ? e.rewardMult : 1,
          startTime: typeof e.startTime === "number" ? e.startTime : Date.now(),
          endTime: typeof e.endTime === "number" ? e.endTime : Date.now()
        };
      })
      .filter((e) => e.cardIds.length > 0);

    const highestClearedStage =
      typeof base.highestClearedStage === "number" && base.highestClearedStage >= 0
        ? Math.min(EXPEDITION_STAGES.length, Math.floor(base.highestClearedStage))
        : 0;

    const stageClearStats = {};
    if (base.stageClearStats && typeof base.stageClearStats === "object") {
      Object.entries(base.stageClearStats).forEach(([sid, cnt]) => {
        if (validStageIds.has(sid) && typeof cnt === "number" && cnt > 0) {
          stageClearStats[sid] = Math.floor(cnt);
        }
      });
    }

    const lastExpeditionTeam = Array.isArray(base.lastExpeditionTeam)
      ? base.lastExpeditionTeam.filter((id) => (owned[id] || 0) > 0 && cards.some((c) => c.id === id)).slice(0, 3)
      : [];
    const lastTeamPower = typeof base.lastTeamPower === "number" && base.lastTeamPower >= 0 ? Math.floor(base.lastTeamPower) : 0;

    const dailyStreak = normalizeDailyStreak(base.dailyStreak, base.lastDailyClaim);

    const settledTrades = {};
    if (base.settledTrades && typeof base.settledTrades === "object") {
      Object.keys(base.settledTrades).forEach((tid) => {
        if (base.settledTrades[tid]) settledTrades[tid] = true;
      });
    }

    return {
      tokens: typeof base.tokens === "number" && base.tokens >= 0 ? Math.floor(base.tokens) : 15,
      stardust: typeof base.stardust === "number" && base.stardust >= 0 ? Math.floor(base.stardust) : 0,
      pityCount: typeof base.pityCount === "number" && base.pityCount >= 0 ? Math.min(9, Math.floor(base.pityCount)) : 0,
      dailyFortune: base.dailyFortune && typeof base.dailyFortune === "object"
        ? { ...base.dailyFortune, cardImage: migrateCardImagePath(base.dailyFortune.cardImage || "") }
        : null,
      fortuneTintEnabled: typeof base.fortuneTintEnabled === "boolean" ? base.fortuneTintEnabled : true,
      lastDailyClaim: dailyStreak.lastCheckIn || (typeof base.lastDailyClaim === "string" ? base.lastDailyClaim : null),
      dailyStreak,
      settledTrades,
      catalogVersion: CATALOG_VERSION,
      activeBannerId,
      customBanners,
      cards,
      owned,
      cardStars,
      showcase,
      claimedQuests,
      equippedBadge: typeof base.equippedBadge === "string" ? base.equippedBadge : "",
      sfxEnabled: typeof base.sfxEnabled === "boolean" ? base.sfxEnabled : true,
      history: Array.isArray(base.history) ? base.history.slice(0, 40) : [],
      redeemedCodes,
      redeemHistory,
      customCodes,
      activeExpeditions,
      highestClearedStage,
      stageClearStats,
      lastExpeditionTeam,
      lastTeamPower,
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
  if (!["pull", "album", "expedition", "trade", "quests", "manage"].includes(activeSubtab)) activeSubtab = "pull";

  let liveTrades = [];
  let tradesRef = null;
  let tradesCb = null;
  let tradesSyncError = "";
  let tradeOfferCardId = "";
  let tradeWantCardId = "";
  let tradeWantSearch = "";
  let tradeOfferOnlyDupes = false;
  let tradeBusyId = "";

  let albumFilter = "ALL";
  let albumSetFilter = "ALL";
  let albumStatusFilter = "ALL"; // ALL | OWNED | MISSING
  let albumSort = "default"; // default | rarity | owned | name
  let lastPullResults = [];
  let isPullAnimating = false;
  let pendingPullRarity = "N";
  let pendingRip = null; // { pulls, highestRarity, bannerTag, bannerName }
  let imageHealth = {}; // { [cardId]: "ok" | "broken" }
  let imageHealthSummary = "";
  let editingCardId = null;
  let newCardPendingImage = "";
  let firebaseSyncTimer = null;
  let sfxCtx = null;
  let isCodeDrawerOpen = false;
  let codeDrawerType = "stardust";
  let expeditionMode = "stage"; // "stage" | "mission"
  let selectedStageId = `stage-${Math.min(EXPEDITION_STAGES.length, (state.highestClearedStage || 0) + 1)}`;
  let selectedExpeditionMissionId = "cafe-walk";
  let selectedExpeditionTeam = [];
  let lastExpeditionReward = null;
  let expeditionTickTimer = null;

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

  /* ==================== PERSISTENCE & REALTIME FIREBASE CLOUD SYNC ==================== */
  let cloudSyncStatus = "local"; // local | syncing | synced | error
  let cloudSyncError = "";
  let lastSyncedAt = null;
  let activeCloudRef = null;
  let activeCloudCb = null;
  let activeCloudUid = null;
  let suppressNextCloudWrite = false;

  function canUseCloudSync(userOverride) {
    if (!FB || !FB.isConfigured || !FB.db) return null;
    const user = userOverride !== undefined ? userOverride : (FB.getCurrentUser ? FB.getCurrentUser() : null);
    if (!user || !user.uid) return null;
    if (typeof FB.isAuthorizedUser === "function" && !FB.isAuthorizedUser(user)) return null;
    return user;
  }

  function setCloudStatus(nextStatus, errMsg = "") {
    cloudSyncStatus = nextStatus;
    cloudSyncError = errMsg || "";
    if (nextStatus === "synced") lastSyncedAt = Date.now();
    const pill = document.getElementById("gacha-cloud-status-pill");
    if (pill) {
      pill.className = `gacha-cloud-pill is-${cloudSyncStatus}`;
      pill.title = getCloudStatusTooltip();
      const txt = pill.querySelector(".gacha-cloud-text");
      if (txt) txt.textContent = getCloudStatusLabel();
    }
  }

  function getCloudStatusLabel() {
    if (cloudSyncStatus === "synced") return "Synced with Cloud";
    if (cloudSyncStatus === "syncing") return "Syncing...";
    if (cloudSyncStatus === "error") return "Sync Error";
    return "Local Mode";
  }

  function getCloudStatusTooltip() {
    if (cloudSyncStatus === "synced" && lastSyncedAt) {
      const t = new Date(lastSyncedAt).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
      return `ซิงก์กับ Firebase Cloud แล้ว (${t})`;
    }
    if (cloudSyncStatus === "error") return cloudSyncError || "ไม่สามารถซิงก์กับ Firebase ได้ (ตรวจสอบ Security Rules)";
    if (cloudSyncStatus === "syncing") return "กำลังซิงก์ข้อมูลกับ Firebase Cloud...";
    return "ใช้งานแบบออฟไลน์ในเครื่อง (ล็อกอินที่ปุ่ม Account เพื่อซิงก์ข้ามอุปกรณ์)";
  }

  function serializeForCloud() {
    const defaultById = Object.fromEntries(DEFAULT_CARDS.map((c) => [c.id, c]));
    const added = [];
    const overrides = {};
    state.cards.forEach((c) => {
      const def = defaultById[c.id];
      if (!def) {
        added.push(c);
      } else if (c.image !== def.image || c.name !== def.name || c.rarity !== def.rarity || c.set !== def.set) {
        overrides[c.id] = { image: c.image, name: c.name, subtitle: c.subtitle || "", rarity: c.rarity, set: c.set };
      }
    });

    return {
      tokens: state.tokens,
      starDust: state.stardust,
      pityCount: state.pityCount,
      collection: {
        owned: state.owned,
        showcaseCards: state.showcase
      },
      customCards: {
        added,
        overrides
      },
      dailyFortune: state.dailyFortune || null,
      fortuneTintEnabled: state.fortuneTintEnabled,
      lastDailyClaim: state.lastDailyClaim || "",
      dailyStreak: state.dailyStreak || normalizeDailyStreak(null, state.lastDailyClaim),
      settledTrades: state.settledTrades || {},
      activeBannerId: state.activeBannerId,
      customBanners: state.customBanners,
      claimedQuests: state.claimedQuests,
      equippedBadge: state.equippedBadge,
      sfxEnabled: state.sfxEnabled,
      history: state.history.slice(0, 30),
      redeemedCodes: state.redeemedCodes,
      redeemHistory: state.redeemHistory.slice(0, 30),
      customCodes: state.customCodes,
      expeditions: state.activeExpeditions,
      highestClearedStage: state.highestClearedStage,
      stageClearStats: state.stageClearStats,
      lastExpeditionTeam: state.lastExpeditionTeam,
      lastTeamPower: state.lastTeamPower,
      updatedAt: state.updatedAt
    };
  }

  function deserializeFromCloud(remote) {
    if (!remote || typeof remote !== "object") return null;
    const owned = remote.collection && typeof remote.collection.owned === "object"
      ? remote.collection.owned
      : (remote.owned || {});
    const showcase = remote.collection && Array.isArray(remote.collection.showcaseCards)
      ? remote.collection.showcaseCards
      : (Array.isArray(remote.showcase) ? remote.showcase : []);

    let cards = cloneDefaults();
    if (remote.customCards && typeof remote.customCards === "object") {
      const overrides = remote.customCards.overrides || {};
      cards = cards.map((c) => (overrides[c.id] ? { ...c, ...overrides[c.id] } : c));
      const added = Array.isArray(remote.customCards.added) ? remote.customCards.added : [];
      cards = [...added, ...cards];
    } else if (Array.isArray(remote.cards) && remote.cards.length > 0) {
      cards = remote.cards;
    }

    return normalizeState({
      tokens: remote.tokens,
      stardust: typeof remote.starDust === "number" ? remote.starDust : remote.stardust,
      pityCount: remote.pityCount,
      dailyFortune: remote.dailyFortune || null,
      fortuneTintEnabled: remote.fortuneTintEnabled,
      lastDailyClaim: remote.lastDailyClaim || null,
      dailyStreak: remote.dailyStreak || null,
      settledTrades: remote.settledTrades || {},
      activeBannerId: remote.activeBannerId,
      customBanners: remote.customBanners,
      cards,
      owned,
      cardStars,
      showcase,
      claimedQuests: remote.claimedQuests,
      equippedBadge: remote.equippedBadge,
      sfxEnabled: remote.sfxEnabled,
      history: remote.history,
      redeemedCodes: remote.redeemedCodes,
      redeemHistory: remote.redeemHistory,
      customCodes: remote.customCodes,
      activeExpeditions: Array.isArray(remote.expeditions) ? remote.expeditions : remote.activeExpeditions,
      highestClearedStage: remote.highestClearedStage,
      stageClearStats: remote.stageClearStats,
      lastExpeditionTeam: remote.lastExpeditionTeam,
      lastTeamPower: remote.lastTeamPower,
      updatedAt: remote.updatedAt
    });
  }

  function mergeCloudAndLocal(remoteState, localState) {
    const remoteNewer = (remoteState.updatedAt || 0) >= (localState.updatedAt || 0);
    const primary = remoteNewer ? remoteState : localState;
    const secondary = remoteNewer ? localState : remoteState;

    // Non-destructive union of owned cards (keep max count so neither device loses cards)
    const mergedOwned = { ...secondary.owned };
    Object.keys(primary.owned || {}).forEach((id) => {
      mergedOwned[id] = Math.max(mergedOwned[id] || 0, primary.owned[id] || 0);
    });

    // Union of custom cards by id (primary wins on conflict)
    const cardMap = new Map();
    secondary.cards.forEach((c) => cardMap.set(c.id, c));
    primary.cards.forEach((c) => cardMap.set(c.id, c));

    const mergedQuests = Array.from(new Set([...(secondary.claimedQuests || []), ...(primary.claimedQuests || [])]));

    // Union of redeemedCodes (keep max redemption count per code)
    const mergedRedeemed = { ...(secondary.redeemedCodes || {}) };
    Object.entries(primary.redeemedCodes || {}).forEach(([k, v]) => {
      mergedRedeemed[k] = Math.max(mergedRedeemed[k] || 0, v || 0);
    });

    // Union of customCodes by uppercase code key (primary wins on conflict)
    const codeMap = new Map();
    (secondary.customCodes || []).forEach((c) => codeMap.set(c.code, c));
    (primary.customCodes || []).forEach((c) => codeMap.set(c.code, c));

    // Union of redeemHistory deduped by id
    const histMap = new Map();
    [...(secondary.redeemHistory || []), ...(primary.redeemHistory || [])].forEach((h) => {
      const k = h.id || `${h.code}-${h.redeemedAt}`;
      histMap.set(k, h);
    });
    const mergedRedeemHistory = Array.from(histMap.values())
      .sort((a, b) => (b.redeemedAt || 0) - (a.redeemedAt || 0))
      .slice(0, 30);

    // Non-destructive Stage Progression merge (keep highest stage & max clear count per stage)
    const mergedHighestStage = Math.max(primary.highestClearedStage || 0, secondary.highestClearedStage || 0);
    const mergedStageStats = { ...(secondary.stageClearStats || {}) };
    Object.entries(primary.stageClearStats || {}).forEach(([sid, cnt]) => {
      mergedStageStats[sid] = Math.max(mergedStageStats[sid] || 0, cnt || 0);
    });

    // Non-destructive Daily Streak merge
    const pStreak = normalizeDailyStreak(primary.dailyStreak, primary.lastDailyClaim);
    const sStreak = normalizeDailyStreak(secondary.dailyStreak, secondary.lastDailyClaim);
    let mergedLastCheckIn = pStreak.lastCheckIn;
    let mergedStreakVal = pStreak.streak;
    if (sStreak.lastCheckIn > pStreak.lastCheckIn) {
      mergedLastCheckIn = sStreak.lastCheckIn;
      mergedStreakVal = sStreak.streak;
    } else if (sStreak.lastCheckIn === pStreak.lastCheckIn) {
      mergedStreakVal = Math.max(pStreak.streak, sStreak.streak);
    }
    const mergedDailyStreak = normalizeDailyStreak({
      streak: mergedStreakVal,
      bestStreak: Math.max(pStreak.bestStreak, sStreak.bestStreak, mergedStreakVal),
      totalDays: Math.max(pStreak.totalDays, sStreak.totalDays),
      lastCheckIn: mergedLastCheckIn,
      claimedMilestones: Array.from(new Set([...(pStreak.claimedMilestones || []), ...(sStreak.claimedMilestones || [])]))
    }, mergedLastCheckIn);

    const mergedSettledTrades = { ...(secondary.settledTrades || {}), ...(primary.settledTrades || {}) };

    return normalizeState({
      ...primary,
      cards: Array.from(cardMap.values()),
      owned: mergedOwned,
      claimedQuests: mergedQuests,
      redeemedCodes: mergedRedeemed,
      customCodes: Array.from(codeMap.values()),
      redeemHistory: mergedRedeemHistory,
      highestClearedStage: mergedHighestStage,
      stageClearStats: mergedStageStats,
      dailyStreak: mergedDailyStreak,
      lastDailyClaim: mergedDailyStreak.lastCheckIn || primary.lastDailyClaim,
      settledTrades: mergedSettledTrades,
      updatedAt: Math.max(remoteState.updatedAt || 0, localState.updatedAt || 0)
    });
  }

  function detachCloudListener() {
    if (activeCloudRef && activeCloudCb) {
      activeCloudRef.off("value", activeCloudCb);
    }
    activeCloudRef = null;
    activeCloudCb = null;
    activeCloudUid = null;
  }

  function pushCloudNow(userOverride) {
    const user = canUseCloudSync(userOverride);
    if (!user) {
      setCloudStatus("local");
      return Promise.resolve(false);
    }
    setCloudStatus("syncing");
    return FB.db
      .ref(`users/${user.uid}/gacha`)
      .set(serializeForCloud())
      .then(() => {
        setCloudStatus("synced");
        return true;
      })
      .catch((err) => {
        const msg = err && err.code ? err.code : (err && err.message) || "PERMISSION_DENIED";
        setCloudStatus("error", msg);
        return false;
      });
  }

  function syncToFirebase() {
    if (suppressNextCloudWrite) return;
    const user = canUseCloudSync();
    if (!user) {
      setCloudStatus("local");
      return;
    }
    setCloudStatus("syncing");
    clearTimeout(firebaseSyncTimer);
    firebaseSyncTimer = setTimeout(() => {
      pushCloudNow(user);
    }, 320);
  }

  function attachCloudSync(user) {
    detachCloudListener();
    const validUser = canUseCloudSync(user);
    if (!validUser) {
      setCloudStatus("local");
      return;
    }

    activeCloudUid = validUser.uid;
    setCloudStatus("syncing");
    const ref = FB.db.ref(`users/${validUser.uid}/gacha`);
    const cb = (snap) => {
      const remoteRaw = snap.val();
      if (!remoteRaw) {
        pushCloudNow(validUser);
        return;
      }
      const remoteState = deserializeFromCloud(remoteRaw);
      if (!remoteState) return;

      if (remoteState.updatedAt === state.updatedAt) {
        setCloudStatus("synced");
        return;
      }

      const merged = mergeCloudAndLocal(remoteState, state);
      const localWasAhead = state.updatedAt > remoteState.updatedAt;
      state = merged;
      storage.set(STORAGE_KEY, state);
      applyFortuneTheme();
      updateTopbarWallet();
      renderHomeShowcase();
      if (document.getElementById("view-gacha")?.classList.contains("is-active")) {
        renderGachaView();
      }
      setCloudStatus("synced");
      if (localWasAhead) {
        suppressNextCloudWrite = false;
        pushCloudNow(validUser);
      }
    };

    const errCb = (err) => {
      const msg = err && err.code ? err.code : (err && err.message) || "PERMISSION_DENIED";
      setCloudStatus("error", msg);
    };

    activeCloudRef = ref;
    activeCloudCb = cb;
    ref.on("value", cb, errCb);
  }

  async function manualSyncNow() {
    const user = canUseCloudSync();
    if (!user) {
      toast("ยังไม่ได้ล็อกอิน — กดปุ่ม Account ด้านบนเพื่อเปิดใช้งาน Firebase Cloud Sync", "warn");
      setCloudStatus("local");
      return;
    }
    setCloudStatus("syncing");
    try {
      const snap = await FB.db.ref(`users/${user.uid}/gacha`).once("value");
      const remoteRaw = snap.val();
      if (remoteRaw) {
        const remoteState = deserializeFromCloud(remoteRaw);
        if (remoteState) {
          state = mergeCloudAndLocal(remoteState, state);
          storage.set(STORAGE_KEY, state);
          applyFortuneTheme();
          updateTopbarWallet();
          renderHomeShowcase();
        }
      }
      const ok = await pushCloudNow(user);
      if (ok) {
        toast("✓ ซิงก์ข้อมูลกาชากับ Firebase Cloud เรียบร้อยแล้ว!", "success");
        renderGachaView();
      } else {
        toast(`ซิงก์ไม่สำเร็จ: ${cloudSyncError || "ตรวจสอบ Firebase Rules"}`, "warn");
      }
    } catch (err) {
      const msg = err && err.code ? err.code : (err && err.message) || "Sync failed";
      setCloudStatus("error", msg);
      toast(`ซิงก์ไม่สำเร็จ: ${msg}`, "warn");
    }
  }

  function saveState() {
    state.updatedAt = Date.now();
    storage.set(STORAGE_KEY, state);
    updateTopbarWallet();
    renderHomeShowcase();
    syncToFirebase();
    scheduleLeaderboardSync();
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
    window.dispatchEvent(
      new CustomEvent("myhaven:walletchange", {
        detail: { tokens: state.tokens, stardust: state.stardust }
      })
    );
  }

  /* ==================== DAILY FORTUNE CARD & BUFF ==================== */
  const FORTUNE_BUFFS = [
    { type: "token_boost", label: "✦ บัฟงานปัง (To-Do/Pomodoro +2 เหรียญ)", short: "✦ งานปัง +2 เหรียญ", tint: "lime" },
    { type: "pity_boost", label: "🍀 บัฟลดการันตี (Pity เหลือ 9 ครั้ง)", short: "🍀 ลดการันตี -1", tint: "violet" },
    { type: "pastel_theme", label: "🎨 บัฟธีมสีพาสเทลนำโชค", short: "🎨 ธีมสีนำโชค", tint: "peach" }
  ];

  function getActiveFortune() {
    if (!state.dailyFortune || state.dailyFortune.date !== getTodayKey()) return null;
    return state.dailyFortune;
  }

  function applyFortuneTheme() {
    const f = getActiveFortune();
    if (f && f.buffType === "pastel_theme" && state.fortuneTintEnabled && f.themeTint) {
      document.documentElement.setAttribute("data-fortune-tint", f.themeTint);
    } else {
      document.documentElement.removeAttribute("data-fortune-tint");
    }
  }

  function drawDailyFortune() {
    if (getActiveFortune()) {
      toast("วันนี้คุณเปิดการ์ดดวงประจำวันไปแล้วนะ กลับมาใหม่พรุ่งนี้ ✨");
      return;
    }
    if (state.cards.length === 0) return;
    const card = state.cards[Math.floor(Math.random() * state.cards.length)];
    const buff = FORTUNE_BUFFS[Math.floor(Math.random() * FORTUNE_BUFFS.length)];
    const tintByRarity = { SSR: "peach", SR: "violet", R: "lime", N: "sky" };
    state.dailyFortune = {
      date: getTodayKey(),
      cardId: card.id,
      cardName: card.name,
      cardRarity: card.rarity,
      cardImage: card.image || "",
      buffType: buff.type,
      buffLabel: buff.label,
      buffShort: buff.short,
      themeTint: tintByRarity[card.rarity] || buff.tint
    };
    state.fortuneTintEnabled = true;
    saveState();
    applyFortuneTheme();
    playGachaSfx("SR");
    toast(`🔮 การ์ดดวงวันนี้: ${card.name} — ${buff.short}!`, "success");
    renderGachaView();
  }

  function getPityThreshold() {
    const f = getActiveFortune();
    return f && f.buffType === "pity_boost" ? 9 : 10;
  }

  function getAdminEventConfig() {
    if (window.MyHavenAdmin && typeof window.MyHavenAdmin.getEventConfig === "function") {
      return window.MyHavenAdmin.getEventConfig();
    }
    return { eventLabel: "", ssrRateBoost: 0, tokenMultiplier: 1, disabledBanners: {} };
  }

  function canAccessAdminTools() {
    if (!FB || !FB.isConfigured) return true;
    return Boolean(window.MyHavenAdmin && typeof window.MyHavenAdmin.isAdmin === "function" && window.MyHavenAdmin.isAdmin());
  }

  function earnToken(reason = "", options = {}) {
    let amount = typeof options.amount === "number" && options.amount > 0 ? options.amount : 1;
    const f = getActiveFortune();
    const hasBoost = Boolean(options.fromTask && f && f.buffType === "token_boost");
    if (hasBoost) amount += 1;
    const evt = getAdminEventConfig();
    const mult = Math.max(1, Number(evt.tokenMultiplier) || 1);
    if (mult > 1) amount = Math.round(amount * mult);

    state.tokens += amount;
    saveState();
    updateTopbarWallet(true);
    if (!options.silent) {
      const label = reason ? `${reason} ` : "";
      const boostNote = `${hasBoost ? " [บัฟดวง +1!]" : ""}${mult > 1 ? ` [อีเวนต์ ×${mult}!]` : ""}`;
      toast(`✦ ${label}ได้รับ +${amount} เหรียญกาชา${boostNote} (คงเหลือ ${state.tokens})`, "success");
    }
    if (document.getElementById("view-gacha")?.classList.contains("is-active")) {
      renderGachaView();
    }
  }

  function earnArcadeReward(tokens = 1, dust = 15, label = "Card Memory Flip") {
    const evt = getAdminEventConfig();
    const mult = Math.max(1, Number(evt.tokenMultiplier) || 1);
    const t = Math.max(0, Math.floor(tokens * mult));
    const d = Math.max(0, Math.floor(dust));
    state.tokens += t;
    state.stardust += d;
    saveState();
    updateTopbarWallet(true);
    playGachaSfx("SR");
    const multNote = mult > 1 ? ` [อีเวนต์ ×${mult}!]` : "";
    toast(`🎮 ชนะ ${label}! รับ +${t} เหรียญ ✦ และ +${d} เศษดาว ✧${multNote}`, "success");
    if (document.getElementById("view-gacha")?.classList.contains("is-active")) {
      renderGachaView();
    }
  }

  function spendStardust(amount, reason = "", options = {}) {
    const cost = Math.max(0, Math.floor(Number(amount) || 0));
    if (cost <= 0) return true;
    if (state.stardust < cost) {
      if (!options.silent) {
        toast(`✧ เศษดาวไม่พอ (ต้องการ ${cost.toLocaleString()} ✧ · มีอยู่ ${state.stardust.toLocaleString()} ✧)`, "warn");
      }
      return false;
    }
    state.stardust -= cost;
    saveState();
    updateTopbarWallet(true);
    if (!options.silent && reason) {
      toast(`✧ ${reason}: ใช้ -${cost.toLocaleString()} เศษดาว (คงเหลือ ${state.stardust.toLocaleString()} ✧)`, "info");
    }
    if (document.getElementById("view-gacha")?.classList.contains("is-active")) {
      renderGachaView();
    }
    return true;
  }

  function addStardust(amount, reason = "", options = {}) {
    const gain = Math.max(0, Math.floor(Number(amount) || 0));
    if (gain <= 0) return false;
    state.stardust += gain;
    saveState();
    updateTopbarWallet(true);
    if (options.sfx) {
      playGachaSfx(options.sfx === true ? "SR" : options.sfx);
    }
    if (!options.silent && reason) {
      toast(`✧ ${reason}: รับ +${gain.toLocaleString()} เศษดาว (คงเหลือ ${state.stardust.toLocaleString()} ✧)`, "success");
    }
    if (document.getElementById("view-gacha")?.classList.contains("is-active")) {
      renderGachaView();
    }
    return true;
  }

  function canClaimDailyBonus() {
    const today = getTodayKey();
    const last = state.dailyStreak?.lastCheckIn || state.lastDailyClaim || "";
    return last !== today;
  }

  function getDailyStreakInfo() {
    const ds = normalizeDailyStreak(state.dailyStreak, state.lastDailyClaim);
    const today = getTodayKey();
    const yesterday = getYesterdayKey();
    const checkedInToday = ds.lastCheckIn === today;
    const isStreakAlive = checkedInToday || ds.lastCheckIn === yesterday;
    const activeStreak = isStreakAlive ? ds.streak : 0;
    const nextStreak = checkedInToday ? activeStreak : activeStreak + 1;
    const cycleDay = checkedInToday
      ? ((Math.max(1, activeStreak) - 1) % 7) + 1
      : ((nextStreak - 1) % 7) + 1;
    const completedInCycle = checkedInToday
      ? cycleDay
      : (activeStreak > 0 ? activeStreak % 7 : 0);
    const cycleNumber = Math.floor((Math.max(1, nextStreak) - 1) / 7) + 1;
    const todayReward = DAILY_LOGIN_REWARDS[cycleDay - 1] || DAILY_LOGIN_REWARDS[0];
    const nextDayIdx = cycleDay % 7;
    const tomorrowReward = DAILY_LOGIN_REWARDS[nextDayIdx] || DAILY_LOGIN_REWARDS[0];
    const streakBroken = !checkedInToday && !!ds.lastCheckIn && ds.lastCheckIn !== yesterday && ds.streak > 0;

    return {
      checkedInToday,
      isStreakAlive,
      streakBroken,
      activeStreak,
      nextStreak,
      bestStreak: ds.bestStreak,
      totalDays: ds.totalDays,
      lastCheckIn: ds.lastCheckIn,
      cycleDay,
      completedInCycle,
      cycleNumber,
      todayReward,
      tomorrowReward,
      claimedMilestones: ds.claimedMilestones || []
    };
  }

  function claimDailyBonus() {
    const info = getDailyStreakInfo();
    if (info.checkedInToday) {
      toast(`วันนี้เช็กอินแล้ว (Streak ${info.activeStreak} วันติด 🔥) กลับมาพรุ่งนี้เพื่อรับ ${info.tomorrowReward.label} นะ!`);
      return { ok: false, reason: "already_claimed", info };
    }

    const today = getTodayKey();
    const reward = info.todayReward;
    const newStreak = info.nextStreak;
    const ds = normalizeDailyStreak(state.dailyStreak, state.lastDailyClaim);

    ds.streak = newStreak;
    ds.bestStreak = Math.max(ds.bestStreak || 0, newStreak);
    ds.totalDays = (ds.totalDays || 0) + 1;
    ds.lastCheckIn = today;

    let totalTokens = reward.tokens || 0;
    let totalDust = reward.stardust || 0;
    const unlockedMilestones = [];

    STREAK_MILESTONES.forEach((m) => {
      if (newStreak >= m.days && !ds.claimedMilestones.includes(m.days)) {
        ds.claimedMilestones.push(m.days);
        totalTokens += m.tokens || 0;
        totalDust += m.stardust || 0;
        unlockedMilestones.push(m);
        if (m.badge && !state.equippedBadge) {
          state.equippedBadge = m.badge;
        }
      }
    });
    ds.claimedMilestones.sort((a, b) => a - b);

    state.dailyStreak = ds;
    state.lastDailyClaim = today;
    state.tokens += totalTokens;
    state.stardust += totalDust;
    saveState();
    updateTopbarWallet(true);

    if (reward.isJackpot || unlockedMilestones.length > 0) {
      playGachaSfx("SSR");
    } else if (info.cycleDay >= 5) {
      playGachaSfx("SR");
    } else {
      playGachaSfx("R");
    }

    const rewardParts = [];
    if (totalTokens > 0) rewardParts.push(`+${totalTokens} เหรียญ ✦`);
    if (totalDust > 0) rewardParts.push(`+${totalDust} เศษดาว ✧`);
    const milestoneNote = unlockedMilestones.length > 0
      ? ` · ปลดล็อก Milestone ${unlockedMilestones.map((m) => m.label).join(", ")}!`
      : "";

    toast(
      `🔥 เช็กอินวันที่ ${info.cycleDay}/7 (Streak ${newStreak} วันติด) รับ ${rewardParts.join(" และ ")}${milestoneNote}`,
      "success"
    );

    renderGachaView();
    const modal = document.getElementById("gacha-card-modal");
    if (modal && modal.classList.contains("is-open") && modal.querySelector(".gacha-daily-modal")) {
      openDailyCheckInModal();
    }
    return { ok: true, streak: newStreak, totalTokens, totalDust, unlockedMilestones };
  }

  function renderDailyStreakCellsHtml(info) {
    return DAILY_LOGIN_REWARDS.map((item) => {
      const isClaimed = item.day <= info.completedInCycle;
      const isTodayTarget = !info.checkedInToday && item.day === info.cycleDay;
      const isTodayDone = info.checkedInToday && item.day === info.cycleDay;
      const cls = [
        "gacha-streak-day",
        item.isJackpot ? "is-jackpot" : "",
        isClaimed ? "is-claimed" : "",
        isTodayTarget ? "is-today" : "",
        isTodayDone ? "is-today-done" : ""
      ].filter(Boolean).join(" ");

      return `
        <div class="${cls}" data-streak-day="${item.day}">
          <div class="gacha-streak-day-top">
            <span class="gacha-streak-day-num">Day ${item.day}</span>
            ${isClaimed ? `<span class="gacha-streak-check" aria-label="รับแล้ว">✓</span>` : ""}
          </div>
          <div class="gacha-streak-day-ico">${item.icon}</div>
          <div class="gacha-streak-day-reward">
            <strong>+${item.tokens} ✦</strong>
            ${item.stardust > 0 ? `<small>+${item.stardust} ✧</small>` : `<small>${item.isJackpot ? "JACKPOT" : "เหรียญสุ่ม"}</small>`}
          </div>
        </div>
      `;
    }).join("");
  }

  function renderDailyMilestonesHtml(info) {
    return STREAK_MILESTONES.map((m) => {
      const done = info.claimedMilestones.includes(m.days);
      const pct = Math.min(100, Math.round((Math.max(info.activeStreak, info.bestStreak) / m.days) * 100));
      return `
        <div class="gacha-milestone-pill ${done ? "is-done" : ""}" title="${escapeHtml(m.label)} — ${escapeHtml(m.rewardText)}">
          <span class="gacha-milestone-head">
            <span>${done ? "✓" : "🔥"} ${escapeHtml(m.label)}</span>
            <strong>${escapeHtml(m.rewardText)}</strong>
          </span>
          <span class="gacha-milestone-bar"><i style="width:${done ? 100 : pct}%;"></i></span>
        </div>
      `;
    }).join("");
  }

  function renderDailyStreakBannerHtml() {
    const info = getDailyStreakInfo();
    const canClaim = !info.checkedInToday;

    if (!canClaim) {
      return `
        <div class="gacha-streak-compact-bar">
          <div class="gacha-streak-compact-left">
            <span class="gacha-streak-fire-badge">🔥 Streak ${info.activeStreak} วันติด</span>
            <span class="gacha-streak-compact-meta">
              เช็กอินวันนี้เรียบร้อย (รอบที่ ${info.cycleNumber} · Day ${info.cycleDay}/7) · พรุ่งนี้รับ <strong>${escapeHtml(info.tomorrowReward.label)}</strong> · สถิติสูงสุด ${info.bestStreak} วัน
            </span>
          </div>
          <button type="button" class="btn-pill btn-ghost btn-sm" id="gacha-open-streak-modal-btn">📅 ดูตาราง 7 วัน</button>
        </div>
      `;
    }

    return `
      <article class="bento-card gacha-streak-card">
        <div class="gacha-streak-head">
          <div class="gacha-streak-title-wrap">
            <span class="card-badge badge-amber">DAILY LOGIN &amp; STREAK</span>
            <div class="gacha-streak-heading-row">
              <h3 class="gacha-streak-title">เช็กอินรายวันสะสม Streak</h3>
              <span class="gacha-streak-fire-badge">🔥 ${info.activeStreak} วันติด</span>
              ${info.bestStreak > 0 ? `<span class="count-pill">สถิติสูงสุด ${info.bestStreak} วัน</span>` : ""}
            </div>
            <p class="gacha-streak-sub">
              ${info.streakBroken
                ? "ช่วงก่อนหน้าขาดช่วงไป เริ่มนับ Day 1 ใหม่วันนี้ได้เลย!"
                : `รอบที่ ${info.cycleNumber} · วันนี้ Day ${info.cycleDay}/7 รับ <strong>${escapeHtml(info.todayReward.label)}</strong>`}
            </p>
          </div>
          <div class="gacha-streak-actions">
            <button type="button" class="btn-pill btn-gacha-lime btn-sm gacha-streak-claim-cta" id="gacha-streak-claim-btn">
              🎁 เช็กอินวันนี้ (${escapeHtml(info.todayReward.label)})
            </button>
            <button type="button" class="btn-pill btn-ghost btn-sm" id="gacha-open-streak-modal-btn" title="ดูรายละเอียด Milestone">
              🏆 Milestones
            </button>
          </div>
        </div>
        <div class="gacha-streak-grid">
          ${renderDailyStreakCellsHtml(info)}
        </div>
      </article>
    `;
  }

  function openDailyCheckInModal() {
    const modal = document.getElementById("gacha-card-modal");
    if (!modal) return;
    const info = getDailyStreakInfo();
    const canClaim = !info.checkedInToday;

    modal.innerHTML = `
      <div class="modal-card gacha-daily-modal" role="dialog" aria-modal="true" aria-label="เช็กอินรายวันและสถิติ Streak">
        <div class="gacha-daily-modal-head">
          <div>
            <span class="card-badge badge-amber">DAILY LOGIN &amp; STREAK</span>
            <h3 class="gacha-daily-modal-title">เช็กอินรายวัน (รอบที่ ${info.cycleNumber})</h3>
          </div>
          <button type="button" class="icon-del-btn" id="gacha-daily-modal-close" title="ปิด">✕</button>
        </div>

        <div class="gacha-daily-stats-row">
          <div class="gacha-daily-stat-box is-fire">
            <span>🔥 Streak ปัจจุบัน</span>
            <strong>${info.activeStreak} วัน</strong>
          </div>
          <div class="gacha-daily-stat-box">
            <span>🏆 สถิติสูงสุด</span>
            <strong>${info.bestStreak} วัน</strong>
          </div>
          <div class="gacha-daily-stat-box">
            <span>📅 เช็กอินสะสม</span>
            <strong>${info.totalDays} วัน</strong>
          </div>
        </div>

        ${info.streakBroken ? `<p class="gacha-daily-broken-note">รอบก่อนหน้าขาดช่วงไป เริ่มนับ Streak ใหม่จาก Day 1 วันนี้ได้เลยนะ ✨</p>` : ""}

        <div class="gacha-streak-grid is-modal">
          ${renderDailyStreakCellsHtml(info)}
        </div>

        <div class="gacha-milestones-section">
          <div class="gacha-milestones-label">โบนัส Milestone ต่อเนื่อง (รับอัตโนมัติเมื่อถึงเป้า)</div>
          <div class="gacha-milestones-grid">
            ${renderDailyMilestonesHtml(info)}
          </div>
        </div>

        <div class="gacha-daily-modal-actions">
          ${canClaim
            ? `<button type="button" class="btn-pill btn-gacha-lime" id="gacha-daily-modal-claim" style="flex:1;">🎁 เช็กอิน Day ${info.cycleDay} รับ ${escapeHtml(info.todayReward.label)}</button>`
            : `<button type="button" class="btn-pill btn-ghost" disabled style="flex:1;">✓ เช็กอินวันนี้แล้ว · พรุ่งนี้รับ ${escapeHtml(info.tomorrowReward.label)}</button>`
          }
          <button type="button" class="btn-pill btn-ghost" id="gacha-daily-modal-done">ปิด</button>
        </div>
      </div>
    `;

    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");

    const close = () => {
      modal.classList.remove("is-open");
      modal.setAttribute("aria-hidden", "true");
    };
    modal.querySelector("#gacha-daily-modal-close")?.addEventListener("click", close);
    modal.querySelector("#gacha-daily-modal-done")?.addEventListener("click", close);
    modal.querySelector("#gacha-daily-modal-claim")?.addEventListener("click", () => {
      claimDailyBonus();
    });
    modal.onclick = (e) => {
      if (e.target === modal) close();
    };
  }

  /* ==================== CARD TRADING SYSTEM (FIREBASE RTDB) ==================== */
  function getTradeUser() {
    const user = canUseCloudSync();
    if (!user) return null;
    const displayName =
      user.displayName ||
      (user.email ? user.email.split("@")[0] : "") ||
      `Player-${String(user.uid || "").slice(0, 5)}`;
    return { uid: user.uid, name: displayName };
  }

  function getIncomingOpenTradesCount() {
    const me = getTradeUser();
    if (!me) return 0;
    return liveTrades.filter((t) => t.status === "open" && t.fromUid !== me.uid).length;
  }

  function detachTradesListener() {
    if (tradesRef && tradesCb) {
      tradesRef.off("value", tradesCb);
    }
    tradesRef = null;
    tradesCb = null;
    liveTrades = [];
    tradesSyncError = "";
  }

  function settleCompletedTrades(user) {
    if (!user || !user.uid) return;
    let changed = false;
    const notifications = [];

    liveTrades.forEach((t) => {
      if (!t || !t.id || t.fromUid !== user.uid) return;
      if (state.settledTrades && state.settledTrades[t.id]) return;

      if (t.status === "accepted") {
        state.owned[t.wantCardId] = (state.owned[t.wantCardId] || 0) + 1;
        state.settledTrades[t.id] = true;
        changed = true;
        notifications.push({
          type: "success",
          sfx: t.wantCardRarity === "SSR" ? "SSR" : "SR",
          msg: `🤝 ${t.acceptedByName || "เพื่อน"} ยอมรับแลกการ์ดแล้ว! ได้รับ "${t.wantCardName}" เข้าสมุดเรียบร้อย`
        });
      } else if (t.status === "rejected") {
        state.owned[t.offerCardId] = (state.owned[t.offerCardId] || 0) + 1;
        state.settledTrades[t.id] = true;
        changed = true;
        notifications.push({
          type: "info",
          sfx: "R",
          msg: `↩️ คำขอแลก "${t.offerCardName}" ถูกปฏิเสธ — คืนการ์ดเข้าสมุดแล้ว`
        });
      }
    });

    if (changed) {
      saveState();
      notifications.forEach((n) => {
        playGachaSfx(n.sfx);
        toast(n.msg, n.type === "success" ? "success" : undefined);
      });
    }
  }

  function attachTradesListener(user) {
    detachTradesListener();
    const validUser = canUseCloudSync(user);
    if (!validUser) return;

    tradesSyncError = "";
    const ref = FB.db.ref("trades");
    const cb = (snap) => {
      const raw = snap.val() || {};
      liveTrades = Object.values(raw)
        .filter((t) => t && t.id && t.fromUid && t.offerCardId && t.wantCardId)
        .map((t) => ({
          ...t,
          offerCardImage: migrateCardImagePath(t.offerCardImage || ""),
          wantCardImage: migrateCardImagePath(t.wantCardImage || "")
        }))
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
        .slice(0, 60);

      tradesSyncError = "";
      settleCompletedTrades(validUser);
      renderHomeShowcase();
      if (document.getElementById("view-gacha")?.classList.contains("is-active")) {
        renderGachaView();
      }
    };
    const errCb = (err) => {
      tradesSyncError = (err && (err.code || err.message)) || "PERMISSION_DENIED";
      if (document.getElementById("view-gacha")?.classList.contains("is-active")) {
        renderGachaView();
      }
    };

    tradesRef = ref;
    tradesCb = cb;
    ref.on("value", cb, errCb);
  }

  async function createTradeOffer(offerCardId, wantCardId, noteText = "") {
    const me = getTradeUser();
    if (!me) {
      toast("กรุณาล็อกอินที่ปุ่ม Account ด้านบนก่อนใช้งานระบบแลกการ์ด", "warn");
      return { ok: false };
    }
    if (!offerCardId || !wantCardId) {
      toast("กรุณาเลือกทั้งการ์ดที่จะให้ และการ์ดที่อยากได้", "warn");
      return { ok: false };
    }
    if (offerCardId === wantCardId) {
      toast("เลือกการ์ดคนละใบกันนะ!", "warn");
      return { ok: false };
    }

    const ownedQty = state.owned[offerCardId] || 0;
    if (ownedQty < 1) {
      toast("คุณไม่มีการ์ดใบนี้ในสมุดแล้ว", "warn");
      return { ok: false };
    }

    const offerCard = state.cards.find((c) => c.id === offerCardId);
    const wantCard = state.cards.find((c) => c.id === wantCardId);
    if (!offerCard || !wantCard) {
      toast("ไม่พบข้อมูลการ์ดที่เลือก", "warn");
      return { ok: false };
    }

    const tradeId = `tr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const payload = {
      id: tradeId,
      fromUid: me.uid,
      fromName: me.name,
      offerCardId: offerCard.id,
      offerCardName: offerCard.name,
      offerCardRarity: offerCard.rarity,
      offerCardImage: migrateCardImagePath(offerCard.image || ""),
      offerCardSet: offerCard.set || "Custom",
      wantCardId: wantCard.id,
      wantCardName: wantCard.name,
      wantCardRarity: wantCard.rarity,
      wantCardImage: migrateCardImagePath(wantCard.image || ""),
      wantCardSet: wantCard.set || "Custom",
      note: String(noteText || "").trim().slice(0, 100),
      status: "open",
      acceptedByUid: "",
      acceptedByName: "",
      createdAt: Date.now(),
      resolvedAt: 0
    };

    // Escrow deduct 1 copy immediately; refund if Firebase write fails
    state.owned[offerCardId] = ownedQty - 1;
    if (state.owned[offerCardId] <= 0) {
      delete state.owned[offerCardId];
      state.showcase = state.showcase.filter((id) => id !== offerCardId);
    }

    try {
      await FB.db.ref(`trades/${tradeId}`).set(payload);
      saveState();
      playGachaSfx("R");
      toast(`📨 ส่งข้อเสนอแลก "${offerCard.name}" → "${wantCard.name}" แล้ว!`, "success");
      tradeOfferCardId = "";
      tradeWantCardId = "";
      renderGachaView();
      return { ok: true, id: tradeId };
    } catch (err) {
      // Rollback escrow on error
      state.owned[offerCardId] = (state.owned[offerCardId] || 0) + 1;
      const msg = (err && (err.code || err.message)) || "Firebase write failed";
      toast(`สร้างข้อเสนอไม่สำเร็จ: ${msg} (ตรวจสอบ Database Rules สำหรับ /trades)`, "warn");
      renderGachaView();
      return { ok: false };
    }
  }

  async function acceptTradeOffer(tradeId) {
    const me = getTradeUser();
    if (!me) {
      toast("กรุณาล็อกอินก่อนยอมรับการแลกการ์ด", "warn");
      return { ok: false };
    }
    const trade = liveTrades.find((t) => t.id === tradeId);
    if (!trade || trade.status !== "open") {
      toast("ข้อเสนอนี้ปิดไปแล้ว", "warn");
      return { ok: false };
    }
    if (trade.fromUid === me.uid) {
      toast("ไม่สามารถยอมรับข้อเสนอของตัวเองได้", "warn");
      return { ok: false };
    }

    const wantOwnedQty = state.owned[trade.wantCardId] || 0;
    if (wantOwnedQty < 1) {
      toast(`คุณยังไม่มี "${trade.wantCardName}" สำหรับแลก`, "warn");
      return { ok: false };
    }

    tradeBusyId = tradeId;
    renderGachaView();

    try {
      const ref = FB.db.ref(`trades/${tradeId}`);
      const tx = await ref.transaction((current) => {
        if (!current || current.status !== "open" || current.fromUid === me.uid) {
          return; // abort
        }
        return {
          ...current,
          status: "accepted",
          acceptedByUid: me.uid,
          acceptedByName: me.name,
          resolvedAt: Date.now()
        };
      });

      tradeBusyId = "";
      if (!tx.committed) {
        toast("ข้อเสนอนี้ถูกแลกหรือยกเลิกไปแล้ว", "warn");
        renderGachaView();
        return { ok: false };
      }

      // Deduct wantCard & receive offerCard
      state.owned[trade.wantCardId] = wantOwnedQty - 1;
      if (state.owned[trade.wantCardId] <= 0) {
        delete state.owned[trade.wantCardId];
        state.showcase = state.showcase.filter((id) => id !== trade.wantCardId);
      }
      state.owned[trade.offerCardId] = (state.owned[trade.offerCardId] || 0) + 1;
      state.settledTrades[tradeId] = true;

      saveState();
      playGachaSfx(trade.offerCardRarity === "SSR" ? "SSR" : "SR");
      toast(`🤝 แลกการ์ดสำเร็จ! คุณได้รับ "${trade.offerCardName}" แล้ว`, "success");
      renderGachaView();
      return { ok: true };
    } catch (err) {
      tradeBusyId = "";
      toast(`แลกการ์ดไม่สำเร็จ: ${(err && (err.code || err.message)) || "error"}`, "warn");
      renderGachaView();
      return { ok: false };
    }
  }

  async function rejectTradeOffer(tradeId) {
    const me = getTradeUser();
    if (!me) return { ok: false };
    const trade = liveTrades.find((t) => t.id === tradeId);
    if (!trade || trade.status !== "open" || trade.fromUid === me.uid) return { ok: false };

    tradeBusyId = tradeId;
    renderGachaView();
    try {
      const tx = await FB.db.ref(`trades/${tradeId}`).transaction((current) => {
        if (!current || current.status !== "open" || current.fromUid === me.uid) return;
        return {
          ...current,
          status: "rejected",
          acceptedByUid: me.uid,
          acceptedByName: me.name,
          resolvedAt: Date.now()
        };
      });
      tradeBusyId = "";
      if (tx.committed) {
        toast("ปฏิเสธข้อเสนอแลกการ์ดแล้ว (ระบบจะคืนการ์ดให้ผู้ส่งอัตโนมัติ)");
      }
      renderGachaView();
      return { ok: !!tx.committed };
    } catch (err) {
      tradeBusyId = "";
      toast(`ปฏิเสธไม่สำเร็จ: ${(err && (err.code || err.message)) || "error"}`, "warn");
      renderGachaView();
      return { ok: false };
    }
  }

  async function cancelTradeOffer(tradeId) {
    const me = getTradeUser();
    if (!me) return { ok: false };
    const trade = liveTrades.find((t) => t.id === tradeId);
    if (!trade || trade.status !== "open" || trade.fromUid !== me.uid) {
      toast("ไม่สามารถยกเลิกข้อเสนอนี้ได้แล้ว", "warn");
      return { ok: false };
    }

    tradeBusyId = tradeId;
    renderGachaView();
    try {
      const tx = await FB.db.ref(`trades/${tradeId}`).transaction((current) => {
        if (!current || current.status !== "open" || current.fromUid !== me.uid) return;
        return {
          ...current,
          status: "cancelled",
          resolvedAt: Date.now()
        };
      });
      tradeBusyId = "";
      if (!tx.committed) {
        toast("ข้อเสนอนี้ถูกดำเนินการไปแล้ว", "warn");
        renderGachaView();
        return { ok: false };
      }
      // Refund escrowed card
      state.owned[trade.offerCardId] = (state.owned[trade.offerCardId] || 0) + 1;
      state.settledTrades[tradeId] = true;
      saveState();
      toast(`↩️ ยกเลิกข้อเสนอและคืน "${trade.offerCardName}" เข้าสมุดแล้ว`);
      renderGachaView();
      return { ok: true };
    } catch (err) {
      tradeBusyId = "";
      toast(`ยกเลิกไม่สำเร็จ: ${(err && (err.code || err.message)) || "error"}`, "warn");
      renderGachaView();
      return { ok: false };
    }
  }

  /* ==================== REDEEM CODE SYSTEM ==================== */
  function getAllRedeemCodes() {
    const globalCodes =
      window.MyHavenAdmin && typeof window.MyHavenAdmin.getGlobalCodes === "function"
        ? window.MyHavenAdmin.getGlobalCodes()
        : [];
    const seen = new Set();
    const merged = [];
    globalCodes.forEach((c) => {
      if (c && c.code && !seen.has(c.code)) {
        seen.add(c.code);
        merged.push(c);
      }
    });
    BUILTIN_REDEEM_CODES.forEach((c) => {
      if (c && c.code && !seen.has(c.code)) {
        seen.add(c.code);
        merged.push(c);
      }
    });
    (state.customCodes || []).forEach((c) => {
      if (c && c.code && !seen.has(c.code)) {
        seen.add(c.code);
        merged.push(c);
      }
    });
    return merged;
  }

  function isCodeExpired(codeObj) {
    if (!codeObj || !codeObj.expiresAt) return false;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(codeObj.expiresAt)) return false;
    return codeObj.expiresAt < getTodayKey();
  }

  function formatCodeRewardLabel(codeObj) {
    if (codeObj.label) return codeObj.label;
    if (codeObj.type === "stardust") return `+${codeObj.amount || 0} เศษดาว ✧`;
    if (codeObj.type === "tokens") return `+${codeObj.amount || 0} เหรียญสุ่ม ✦`;
    if (codeObj.type === "pity") return `ลด Pity ลง ${codeObj.amount || 1}`;
    if (codeObj.type === "card") {
      const targetCard = codeObj.cardId ? state.cards.find((c) => c.id === codeObj.cardId) : null;
      const cardPart = targetCard ? `การ์ด ${targetCard.name}` : `การ์ดระดับ ${codeObj.cardRarity || "R"} 1 ใบ`;
      const extraParts = [];
      if (codeObj.stardust > 0) extraParts.push(`+${codeObj.stardust} ✧`);
      if (codeObj.tokens > 0) extraParts.push(`+${codeObj.tokens} ✦`);
      return extraParts.length ? `${cardPart} + ${extraParts.join(" ")}` : cardPart;
    }
    if (codeObj.type === "bundle") {
      const parts = [];
      if (codeObj.stardust > 0) parts.push(`+${codeObj.stardust} เศษดาว ✧`);
      if (codeObj.tokens > 0) parts.push(`+${codeObj.tokens} เหรียญ ✦`);
      return parts.length ? parts.join(" & ") : "แพ็กของขวัญพิเศษ";
    }
    return "รางวัลพิเศษ";
  }

  function pickRewardCard(codeObj) {
    if (codeObj.cardId) {
      const exact = state.cards.find((c) => c.id === codeObj.cardId);
      if (exact) return exact;
    }
    const rarity = RARITY_META[codeObj.cardRarity] ? codeObj.cardRarity : "R";
    let pool = state.cards.filter((c) => c.rarity === rarity);
    if (!pool.length) pool = state.cards;
    const unowned = pool.filter((c) => !(state.owned[c.id] || 0));
    const targetPool = unowned.length ? unowned : pool;
    return targetPool[Math.floor(Math.random() * targetPool.length)] || state.cards[0];
  }

  function redeemCode(rawCode) {
    const key = normalizeCodeKey(rawCode);
    if (!key) {
      toast("กรุณากรอกรหัสโค้ดก่อนกดรับรางวัล", "warn");
      return { ok: false, reason: "empty" };
    }

    const codeObj = getAllRedeemCodes().find((c) => c.code === key);
    if (!codeObj) {
      toast(`ไม่พบโค้ด "${key}" ในระบบ กรุณาตรวจสอบตัวสะกดอีกครั้ง`, "warn");
      return { ok: false, reason: "not_found" };
    }

    if (isCodeExpired(codeObj)) {
      toast(`โค้ด "${key}" หมดอายุแล้ว (${codeObj.expiresAt})`, "warn");
      return { ok: false, reason: "expired" };
    }

    const usedCount = state.redeemedCodes[key] || 0;
    if (codeObj.maxUses > 0 && usedCount >= codeObj.maxUses) {
      toast(`คุณใช้โค้ด "${key}" ครบสิทธิ์แล้ว (${usedCount}/${codeObj.maxUses} ครั้ง)`, "warn");
      return { ok: false, reason: "used" };
    }
    if (codeObj.isGlobal && codeObj.globalMaxUses > 0 && (codeObj.usedCount || 0) >= codeObj.globalMaxUses) {
      toast(`โค้ดกิจกรรม "${key}" ถูกใช้ครบโควต้าทั้งห้องแล้ว (${codeObj.usedCount}/${codeObj.globalMaxUses})`, "warn");
      return { ok: false, reason: "global_exhausted" };
    }

    const grantedParts = [];
    let sfxKind = "SR";

    if (codeObj.type === "stardust") {
      const amt = Math.max(1, codeObj.amount || 0);
      state.stardust += amt;
      grantedParts.push(`+${amt} เศษดาว ✧`);
      if (amt >= 500) sfxKind = "SSR";
    } else if (codeObj.type === "tokens") {
      const amt = Math.max(1, codeObj.amount || 0);
      state.tokens += amt;
      grantedParts.push(`+${amt} เหรียญสุ่ม ✦`);
      if (amt >= 10) sfxKind = "SSR";
    } else if (codeObj.type === "card") {
      const card = pickRewardCard(codeObj);
      if (card) {
        const wasOwned = (state.owned[card.id] || 0) > 0;
        state.owned[card.id] = (state.owned[card.id] || 0) + 1;
        grantedParts.push(`การ์ด [${card.rarity}] ${card.name}${wasOwned ? "" : " (NEW!)"}`);
        sfxKind = card.rarity === "SSR" ? "SSR" : "SR";
      }
      if (codeObj.stardust > 0) {
        state.stardust += codeObj.stardust;
        grantedParts.push(`+${codeObj.stardust} เศษดาว ✧`);
      }
      if (codeObj.tokens > 0) {
        state.tokens += codeObj.tokens;
        grantedParts.push(`+${codeObj.tokens} เหรียญ ✦`);
      }
    } else if (codeObj.type === "pity") {
      const amt = Math.max(1, codeObj.amount || 1);
      const pityMax = getPityThreshold();
      const before = state.pityCount;
      state.pityCount = Math.min(pityMax - 1, state.pityCount + amt);
      const gained = state.pityCount - before;
      grantedParts.push(
        gained > 0
          ? `ลดระยะ Pity ลง ${gained} (${state.pityCount}/${pityMax})`
          : `Pity เต็มพร้อมการันตีแล้ว (${state.pityCount}/${pityMax})`
      );
      sfxKind = "SR";
    } else if (codeObj.type === "bundle") {
      if (codeObj.stardust > 0) {
        state.stardust += codeObj.stardust;
        grantedParts.push(`+${codeObj.stardust} เศษดาว ✧`);
      }
      if (codeObj.tokens > 0) {
        state.tokens += codeObj.tokens;
        grantedParts.push(`+${codeObj.tokens} เหรียญ ✦`);
      }
      sfxKind = "SSR";
    }

    const summary = grantedParts.join(" · ") || formatCodeRewardLabel(codeObj);
    state.redeemedCodes[key] = usedCount + 1;
    state.redeemHistory.unshift({
      id: `rdm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      code: key,
      summary,
      redeemedAt: Date.now()
    });
    state.redeemHistory = state.redeemHistory.slice(0, 30);

    saveState();
    if (codeObj.isGlobal && window.MyHavenAdmin && typeof window.MyHavenAdmin.recordGlobalCodeClaim === "function") {
      window.MyHavenAdmin.recordGlobalCodeClaim(key);
    }
    updateTopbarWallet(true);
    renderHomeShowcase();
    playGachaSfx(sfxKind);
    toast(`🎁 ใช้โค้ด "${key}" สำเร็จ! รับ ${summary}`, "success");
    renderGachaView();
    return { ok: true, code: key, summary };
  }

  function createCustomCode(payload) {
    const key = normalizeCodeKey(payload.code);
    if (!/^[A-Z0-9_-]{3,24}$/.test(key)) {
      toast("รหัสโค้ดต้องยาว 3–24 ตัว (A-Z, 0-9, -, _ เท่านั้น)", "warn");
      return false;
    }
    if (getAllRedeemCodes().some((c) => c.code === key)) {
      toast(`โค้ด "${key}" มีอยู่แล้วในระบบ กรุณาใช้ชื่ออื่น`, "warn");
      return false;
    }

    const type = ["stardust", "tokens", "card", "pity", "bundle"].includes(payload.type) ? payload.type : "stardust";
    const maxUses = payload.maxUses === 0 ? 0 : Math.max(1, Math.floor(Number(payload.maxUses) || 1));
    const expiresAt = typeof payload.expiresAt === "string" ? payload.expiresAt.trim() : "";

    const entry = {
      code: key,
      label: "",
      type,
      amount: Math.max(0, Math.floor(Number(payload.amount) || 0)),
      tokens: Math.max(0, Math.floor(Number(payload.tokens) || 0)),
      stardust: Math.max(0, Math.floor(Number(payload.stardust) || 0)),
      cardRarity: RARITY_META[payload.cardRarity] ? payload.cardRarity : "R",
      cardId: typeof payload.cardId === "string" ? payload.cardId : "",
      maxUses,
      expiresAt,
      isBuiltin: false
    };

    if (type === "stardust" && entry.amount <= 0) entry.amount = 100;
    if (type === "tokens" && entry.amount <= 0) entry.amount = 5;
    if (type === "pity" && entry.amount <= 0) entry.amount = 3;
    if (type === "bundle" && entry.stardust <= 0 && entry.tokens <= 0) {
      entry.stardust = 100;
      entry.tokens = 3;
    }
    entry.label = formatCodeRewardLabel(entry);

    state.customCodes.unshift(entry);
    saveState();
    toast(`✨ สร้างโค้ดใหม่ "${key}" (${entry.label}) แล้ว!`, "success");
    renderGachaView();
    return true;
  }

  function deleteCustomCode(codeKey) {
    const key = normalizeCodeKey(codeKey);
    state.customCodes = state.customCodes.filter((c) => c.code !== key);
    saveState();
    toast(`ลบโค้ด "${key}" แล้ว`);
    renderGachaView();
  }

  function resetRedeemedCode(codeKey) {
    const key = normalizeCodeKey(codeKey);
    if (key === "__ALL__") {
      state.redeemedCodes = {};
      saveState();
      toast("รีเซ็ตสิทธิ์การใช้โค้ดทั้งหมดแล้ว (ทดลองใช้ซ้ำได้)");
      renderGachaView();
      return;
    }
    delete state.redeemedCodes[key];
    saveState();
    toast(`รีเซ็ตสิทธิ์โค้ด "${key}" แล้ว`);
    renderGachaView();
  }

  /* ==================== BANNERS & WEIGHTED PULL ENGINE (WITH PITY) ==================== */
  function getAllBanners() {
    const evt = getAdminEventConfig();
    const disabled = evt.disabledBanners || {};
    const combined = [...BUILTIN_BANNERS, ...state.customBanners];
    const enabled = combined.filter((b) => !disabled[b.id]);
    return enabled.length > 0 ? enabled : [BUILTIN_BANNERS[0]];
  }

  function getActiveBanner() {
    const all = getAllBanners();
    return all.find((b) => b.id === state.activeBannerId) || all[0] || BUILTIN_BANNERS[0];
  }

  function getBannerPoolDetails(banner) {
    const b = banner || getActiveBanner();
    const baseRates = b?.rates || { SSR: 5, SR: 15, R: 30, N: 50 };
    const evt = getAdminEventConfig();
    const ssrBoost = Math.max(0, Number(evt.ssrRateBoost) || 0);
    const rawRates =
      ssrBoost > 0
        ? {
            ...baseRates,
            SSR: (baseRates.SSR ?? 5) + ssrBoost,
            N: Math.max(5, (baseRates.N ?? 50) - ssrBoost)
          }
        : baseRates;

    const featuredSet = new Set(b?.featuredIds || []);
    const setFilter = b?.filterSet ? String(b.filterSet).trim() : "";
    const subFilter = b?.filterSubtitle ? String(b.filterSubtitle).toLowerCase() : "";
    let filtered = state.cards;
    if (setFilter) {
      filtered = filtered.filter((c) => String(c.set || "") === setFilter);
    }
    if (subFilter) {
      filtered = filtered.filter((c) => String(c.subtitle || "").toLowerCase().includes(subFilter));
    }
    const pool = filtered.length > 0 ? filtered : state.cards;

    const byRarity = { SSR: [], SR: [], R: [], N: [] };
    pool.forEach((c) => {
      if (byRarity[c.rarity]) byRarity[c.rarity].push(c);
    });

    const activeRarities = RARITY_ORDER.filter((r) => byRarity[r].length > 0);
    const totalWeight = activeRarities.reduce((sum, r) => sum + (rawRates[r] ?? RARITY_META[r].weight), 0) || 1;

    const effectiveRates = {};
    const perCardRate = {};
    RARITY_ORDER.forEach((r) => {
      const list = byRarity[r];
      if (!list.length) {
        effectiveRates[r] = 0;
        return;
      }
      const tierPct = ((rawRates[r] ?? RARITY_META[r].weight) / totalWeight) * 100;
      effectiveRates[r] = tierPct;
      const totalSlots = list.reduce((sum, card) => sum + (featuredSet.has(card.id) ? 2 : 1), 0) || 1;
      list.forEach((card) => {
        const slots = featuredSet.has(card.id) ? 2 : 1;
        perCardRate[card.id] = (tierPct * slots) / totalSlots;
      });
    });

    const explicitFeatured = (b?.featuredIds || [])
      .map((id) => pool.find((c) => c.id === id))
      .filter(Boolean);
    const featuredCards = [...explicitFeatured];
    if (featuredCards.length < 4) {
      const fallbackOrder = [...byRarity.SSR, ...byRarity.SR, ...byRarity.R, ...byRarity.N];
      for (const c of fallbackOrder) {
        if (featuredCards.length >= 4) break;
        if (!featuredCards.some((x) => x.id === c.id)) featuredCards.push(c);
      }
    }

    return {
      banner: b,
      pool,
      byRarity,
      effectiveRates,
      perCardRate,
      featuredSet,
      featuredCards: featuredCards.slice(0, 4),
      ssrBoost
    };
  }

  function openBannerDetailsModal(banner) {
    const info = getBannerPoolDetails(banner || getActiveBanner());
    const b = info.banner;
    const pityMax = getPityThreshold();
    let activeFilter = "ALL";
    let searchTerm = "";

    let backdrop = document.getElementById("gacha-banner-details-backdrop");
    if (!backdrop) {
      backdrop = document.createElement("div");
      backdrop.id = "gacha-banner-details-backdrop";
      backdrop.className = "modal-backdrop";
      document.body.appendChild(backdrop);
    }

    const fmtPct = (v) => {
      if (!v) return "0%";
      return v >= 1 ? `${v.toFixed(2)}%` : `${v.toFixed(3)}%`;
    };

    const renderBody = () => {
      let list = info.pool;
      if (activeFilter === "FEATURED") {
        list = info.featuredCards;
      } else if (RARITY_ORDER.includes(activeFilter)) {
        list = info.byRarity[activeFilter] || [];
      }
      if (searchTerm.trim()) {
        const q = searchTerm.trim().toLowerCase();
        list = list.filter((c) => `${c.name} ${c.subtitle || ""} ${c.set || ""}`.toLowerCase().includes(q));
      }

      const sorted = [...list].sort((a, bCard) => {
        const fa = info.featuredSet.has(a.id) ? 0 : 1;
        const fb = info.featuredSet.has(bCard.id) ? 0 : 1;
        if (fa !== fb) return fa - fb;
        return RARITY_ORDER.indexOf(a.rarity) - RARITY_ORDER.indexOf(bCard.rarity);
      });

      const gridEl = backdrop.querySelector("#gacha-bd-grid");
      const countEl = backdrop.querySelector("#gacha-bd-shown-count");
      if (countEl) countEl.textContent = `แสดง ${sorted.length} / ${info.pool.length} ใบ`;
      if (!gridEl) return;

      if (!sorted.length) {
        gridEl.innerHTML = `<div class="empty-state" style="grid-column:1/-1;padding:24px;">ไม่พบการ์ดที่ตรงกับตัวกรอง</div>`;
        return;
      }

      gridEl.innerHTML = sorted
        .map((c) => {
          const ownedCnt = state.owned[c.id] || 0;
          const isFeat = info.featuredSet.has(c.id);
          const rLower = (c.rarity || "N").toLowerCase();
          const cardRate = info.perCardRate[c.id] || 0;
          return `
            <button type="button" class="gacha-details-item rarity-${rLower} ${ownedCnt > 0 ? "is-owned" : ""}" data-bd-card="${escapeHtml(c.id)}" title="คลิกเพื่อดูการ์ดเต็มใบ">
              <div class="gacha-details-thumb">
                <img src="${escapeHtml(c.image || "")}" alt="${escapeHtml(c.name)}" loading="lazy" decoding="async" />
                <span class="gacha-rarity-chip rarity-${rLower}">${escapeHtml(c.rarity)}</span>
                ${isFeat ? `<span class="gacha-details-up-badge">★ UP ×2</span>` : ""}
              </div>
              <div class="gacha-details-info">
                <strong class="gacha-details-name">${escapeHtml(c.name)}</strong>
                <span class="gacha-details-sub">${escapeHtml(c.subtitle || c.set || "")}</span>
                <div class="gacha-details-meta-row">
                  <span class="gacha-details-rate-pill">${fmtPct(cardRate)}</span>
                  <span class="gacha-details-own ${ownedCnt > 0 ? "is-yes" : ""}">${ownedCnt > 0 ? `✓ มีแล้ว ×${ownedCnt}` : "ยังไม่มี"}</span>
                </div>
              </div>
            </button>
          `;
        })
        .join("");

      gridEl.querySelectorAll("[data-bd-card]").forEach((btn) => {
        btn.addEventListener("click", () => {
          backdrop.classList.remove("is-open");
          openCardModal(btn.dataset.bdCard);
        });
      });
    };

    backdrop.innerHTML = `
      <div class="modal-card gacha-details-modal" role="dialog" aria-modal="true" aria-label="รายละเอียดตู้กาชา">
        <div class="card-header" style="margin-bottom:10px;">
          <div class="card-title-group">
            <span class="card-badge badge-violet">${escapeHtml(b.tag || "BANNER")}</span>
            <h2 class="card-title">${escapeHtml(b.name)}</h2>
          </div>
          <button type="button" class="icon-del-btn" id="gacha-bd-close" title="ปิด">✕</button>
        </div>

        <p class="view-subtitle" style="margin:0 0 12px;">
          ${escapeHtml(b.desc || "รายละเอียดการ์ดและอัตราการสุ่มทั้งหมดในตู้นี้")}
          <br />
          <small>🎯 กติกา Pity: การันตีขั้นต่ำ SR / SSR ทุก <strong>${pityMax}</strong> ครั้ง${info.ssrBoost > 0 ? ` · 🔥 กิจกรรมบูสต์ SSR +${info.ssrBoost}% กำลังทำงาน!` : ""}</small>
        </p>

        <div class="gacha-details-rate-row">
          ${RARITY_ORDER.map((r) => {
            const cnt = info.byRarity[r].length;
            return `<div class="gacha-details-tier-box rarity-${r.toLowerCase()}">
              <strong>${r}</strong>
              <span>${info.effectiveRates[r].toFixed(1)}%</span>
              <small>${cnt} ใบ</small>
            </div>`;
          }).join("")}
        </div>

        <div class="gacha-details-controls">
          <div class="cg-chip-group">
            <button type="button" class="pill-chip is-active" data-bd-filter="ALL">ทั้งหมด (${info.pool.length})</button>
            <button type="button" class="pill-chip" data-bd-filter="FEATURED">★ ประจำตู้ (${info.featuredCards.length})</button>
            ${RARITY_ORDER.map((r) => `<button type="button" class="pill-chip" data-bd-filter="${r}">${r} (${info.byRarity[r].length})</button>`).join("")}
          </div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            <input type="text" id="gacha-bd-search" class="field-input" placeholder="ค้นหาชื่อการ์ด / วง..." style="max-width:220px;padding:6px 10px;font-size:0.82rem;" />
            <span class="quiet-meta" id="gacha-bd-shown-count"></span>
          </div>
        </div>

        <div class="gacha-details-grid" id="gacha-bd-grid"></div>
      </div>
    `;

    backdrop.classList.add("is-open");
    renderBody();

    backdrop.querySelector("#gacha-bd-close")?.addEventListener("click", () => backdrop.classList.remove("is-open"));
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) backdrop.classList.remove("is-open");
    });
    backdrop.querySelectorAll("[data-bd-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeFilter = btn.dataset.bdFilter;
        backdrop.querySelectorAll("[data-bd-filter]").forEach((x) => x.classList.toggle("is-active", x === btn));
        renderBody();
      });
    });
    backdrop.querySelector("#gacha-bd-search")?.addEventListener("input", (e) => {
      searchTerm = e.target.value;
      renderBody();
    });
  }

  function rollSingleCard(banner, forceHighRarity = false) {
    const baseRates = banner?.rates || { SSR: 5, SR: 15, R: 30, N: 50 };
    const evt = getAdminEventConfig();
    const ssrBoost = Math.max(0, Number(evt.ssrRateBoost) || 0);
    const rates =
      ssrBoost > 0
        ? {
            ...baseRates,
            SSR: (baseRates.SSR ?? 5) + ssrBoost,
            N: Math.max(5, (baseRates.N ?? 50) - ssrBoost)
          }
        : baseRates;
    const featured = new Set(banner?.featuredIds || []);
    const setFilter = banner?.filterSet ? String(banner.filterSet).trim() : "";
    const subFilter = banner?.filterSubtitle ? String(banner.filterSubtitle).toLowerCase() : "";
    let filteredCards = state.cards;
    if (setFilter) {
      filteredCards = filteredCards.filter((c) => String(c.set || "") === setFilter);
    }
    if (subFilter) {
      filteredCards = filteredCards.filter((c) => String(c.subtitle || "").toLowerCase().includes(subFilter));
    }
    const basePool = filteredCards.length > 0 ? filteredCards : state.cards;

    const availableByRarity = {};
    RARITY_ORDER.forEach((r) => {
      availableByRarity[r] = basePool.filter((c) => c.rarity === r);
    });

    const candidateRarities = forceHighRarity ? ["SSR", "SR"] : RARITY_ORDER;
    let activeRarities = candidateRarities.filter((r) => availableByRarity[r].length > 0);
    if (activeRarities.length === 0) {
      activeRarities = RARITY_ORDER.filter((r) => availableByRarity[r].length > 0);
    }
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
    const weightedPool = [];
    pool.forEach((card) => {
      weightedPool.push(card);
      if (featured.has(card.id)) weightedPool.push(card);
    });
    return weightedPool[Math.floor(Math.random() * weightedPool.length)];
  }

  function completeRipOpen() {
    if (!pendingRip || isPullAnimating) return;
    const { pulls, highestRarity } = pendingRip;
    pendingRip = null;
    pendingPullRarity = highestRarity;
    isPullAnimating = true;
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
    }, 520);
  }

  function executePull(count) {
    if (isPullAnimating || pendingRip) return;
    if (state.cards.length === 0) {
      toast("ยังไม่มีการ์ดในตู้ ลองเพิ่มการ์ดในหน้าจัดการก่อนนะ", "warn");
      return;
    }
    if (state.tokens < count) {
      toast(`เหรียญไม่พอ (ต้องการ ${count} เหรียญ · มี ${state.tokens} เหรียญ)`, "warn");
      return;
    }

    const banner = getActiveBanner();
    const pityThreshold = getPityThreshold();
    state.tokens -= count;
    const pulls = [];
    for (let i = 0; i < count; i++) {
      const hitPity = state.pityCount >= pityThreshold - 1;
      const card = rollSingleCard(banner, hitPity);
      if (!card) continue;

      if (card.rarity === "SR" || card.rarity === "SSR") {
        state.pityCount = 0;
      } else {
        state.pityCount = Math.min(pityThreshold - 1, state.pityCount + 1);
      }

      const prevCount = state.owned[card.id] || 0;
      state.owned[card.id] = prevCount + 1;
      const isNew = prevCount === 0;
      pulls.push({ card, isNew, ownedCount: state.owned[card.id], wasPity: hitPity });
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

    lastPullResults = [];
    pendingPullRarity = highestRarity;
    pendingRip = {
      pulls,
      highestRarity,
      count: pulls.length,
      bannerTag: banner.tag || "MYHAVEN",
      bannerName: banner.name
    };
    renderGachaView();
  }

  /* ==================== CARD LIMIT BREAK (★1 → ★5) & POWER ==================== */
  const STAR_POWER_MULTS = { 1: 1.0, 2: 1.25, 3: 1.55, 4: 1.9, 5: 2.35 };
  const STAR_DUST_BASE = { SSR: 250, SR: 160, R: 100, N: 60 };
  const STAR_UNLOCK_LABELS = {
    2: "พลัง +25%",
    3: "พลัง +55% · ปลดกรอบ Silver Holo",
    4: "พลัง +90% · ปลดกรอบ Gold Aura",
    5: "พลัง +135% · ปลดกรอบ Prismatic Crown 👑"
  };

  function getCardStars(cardId) {
    if (!cardId) return 1;
    const raw = state.cardStars && state.cardStars[cardId];
    const n = Math.floor(Number(raw) || 1);
    return Math.max(1, Math.min(5, n));
  }

  function getUpgradeCost(card) {
    if (!card) return null;
    const currentStar = getCardStars(card.id);
    if (currentStar >= 5) {
      return { currentStar: 5, nextStar: 5, isMax: true, dupDustCost: 0, pureDustCost: 0, unlockLabel: "MAX LIMIT BREAK" };
    }
    const nextStar = currentStar + 1;
    const baseDust = STAR_DUST_BASE[card.rarity] || 80;
    const pureDustCost = baseDust * currentStar;
    const dupDustCost = currentStar * 30;
    return {
      currentStar,
      nextStar,
      isMax: false,
      dupDustCost,
      pureDustCost,
      unlockLabel: STAR_UNLOCK_LABELS[nextStar] || ""
    };
  }

  function upgradeCardStar(cardId, mode = "dust") {
    const card = state.cards.find((c) => c.id === cardId);
    if (!card) return false;
    const ownedCount = state.owned[cardId] || 0;
    if (ownedCount <= 0) {
      toast("ยังไม่ได้ครอบครองการ์ดใบนี้", "warn");
      return false;
    }
    const cost = getUpgradeCost(card);
    if (!cost || cost.isMax) {
      toast("การ์ดใบนี้ตีบวกถึงระดับสูงสุด ★5 แล้ว!", "warn");
      return false;
    }

    if (mode === "dup") {
      if (ownedCount < 2) {
        toast("ต้องมีการ์ดซ้ำอย่างน้อย 2 ใบขึ้นไปจึงจะใช้การ์ดซ้ำตีบวกได้", "warn");
        return false;
      }
      if (state.stardust < cost.dupDustCost) {
        toast(`เศษดาวไม่พอ (ต้องการ ${cost.dupDustCost} ✧ · มีอยู่ ${state.stardust} ✧)`, "warn");
        return false;
      }
      state.owned[cardId] = ownedCount - 1;
      state.stardust -= cost.dupDustCost;
    } else {
      if (state.stardust < cost.pureDustCost) {
        toast(`เศษดาวไม่พอ (ต้องการ ${cost.pureDustCost} ✧ · มีอยู่ ${state.stardust} ✧)`, "warn");
        return false;
      }
      state.stardust -= cost.pureDustCost;
    }

    if (!state.cardStars || typeof state.cardStars !== "object") state.cardStars = {};
    state.cardStars[cardId] = cost.nextStar;

    const newPower = getCardPower(card).total;
    saveState();
    updateTopbarWallet(true);
    playGachaSfx(cost.nextStar >= 4 ? "SSR" : "SR");
    toast(
      `★ ตีบวก "${card.name}" ขึ้นระดับ ★${cost.nextStar} สำเร็จ! (⚡ พลัง ${newPower.toLocaleString()})`,
      "success"
    );
    if (document.getElementById("view-gacha")?.classList.contains("is-active")) {
      renderGachaView();
    }
    return true;
  }

  /* ==================== CARD EXPEDITION, POWER & STAGE PROGRESSION ==================== */
  function getCardPower(cardOrId) {
    const card = typeof cardOrId === "string" ? state.cards.find((c) => c.id === cardOrId) : cardOrId;
    if (!card) return { base: 0, dupBonus: 0, stars: 1, starBonus: 0, level: 1, total: 0 };
    const meta = CARD_POWER_META[card.rarity] || CARD_POWER_META.N;
    const count = Math.max(1, state.owned[card.id] || 1);
    const dupBonus = (count - 1) * meta.perDup;
    const stars = getCardStars(card.id);
    const starMult = STAR_POWER_MULTS[stars] || 1;
    const baseWithDup = meta.base + dupBonus;
    const total = Math.round(baseWithDup * starMult);
    const starBonus = total - baseWithDup;
    return {
      base: meta.base,
      dupBonus,
      stars,
      starBonus,
      level: count,
      total
    };
  }

  function calculateTeamPower(cardIds) {
    const cards = (cardIds || []).map((id) => state.cards.find((c) => c.id === id)).filter(Boolean);
    const rawPower = cards.reduce((sum, c) => sum + getCardPower(c).total, 0);
    const setCounts = {};
    cards.forEach((c) => {
      const s = c.set || "Custom";
      setCounts[s] = (setCounts[s] || 0) + 1;
    });
    let bestSet = "";
    let bestCount = 0;
    Object.entries(setCounts).forEach(([s, cnt]) => {
      if (cnt > bestCount) {
        bestSet = s;
        bestCount = cnt;
      }
    });
    const setPowerPct = bestCount >= 3 ? 20 : bestCount === 2 ? 10 : 0;
    const totalPower = Math.round(rawPower * (1 + setPowerPct / 100));
    return {
      rawPower,
      setPowerPct,
      synergySet: setPowerPct > 0 ? bestSet : "",
      synergyCount: bestCount,
      totalPower
    };
  }

  function isStageUnlocked(stage) {
    if (!stage) return false;
    return stage.number <= (state.highestClearedStage || 0) + 1;
  }

  function evaluateStageReadiness(stage, teamPower) {
    if (!stage) {
      return { isUnderpowered: false, successChance: 100, rewardMult: 1, durationMult: 1, effectiveDurationMs: 0 };
    }
    if (teamPower >= stage.recommendedPower) {
      return {
        isUnderpowered: false,
        successChance: 100,
        rewardMult: 1,
        durationMult: 1,
        effectiveDurationMs: stage.durationMs
      };
    }
    const ratio = Math.max(0.25, Math.min(0.99, teamPower / Math.max(1, stage.recommendedPower)));
    const successChance = Math.max(45, Math.min(95, Math.round(ratio * 100)));
    const rewardMult = Number(Math.max(0.6, ratio).toFixed(2));
    const durationMult = Number(Math.min(1.5, 1 + (1 - ratio) * 0.5).toFixed(2));
    return {
      isUnderpowered: true,
      successChance,
      rewardMult,
      durationMult,
      effectiveDurationMs: Math.round(stage.durationMs * durationMult)
    };
  }

  function getBusyExpeditionCardIds() {
    const busy = new Set();
    (state.activeExpeditions || []).forEach((exp) => {
      (exp.cardIds || []).forEach((id) => busy.add(id));
    });
    return busy;
  }

  function isCardOnExpedition(cardId) {
    return getBusyExpeditionCardIds().has(cardId);
  }

  function calculateExpeditionSynergy(cardIds) {
    const cards = (cardIds || []).map((id) => state.cards.find((c) => c.id === id)).filter(Boolean);
    let srCount = 0;
    let ssrCount = 0;
    cards.forEach((c) => {
      if (c.rarity === "SR") srCount += 1;
      if (c.rarity === "SSR") ssrCount += 1;
    });
    const sameSet = cards.length === 3 && cards.every((c) => (c.set || "Custom") === (cards[0].set || "Custom"));
    const rarityPct = srCount * 15 + ssrCount * 30;
    const setPct = sameSet ? 20 : 0;
    return {
      srCount,
      ssrCount,
      sameSet,
      setName: sameSet ? (cards[0].set || "Custom") : "",
      rarityPct,
      setPct,
      totalPct: rarityPct + setPct
    };
  }

  function formatDurationHMS(ms) {
    const totalSec = Math.max(0, Math.ceil(ms / 1000));
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  function validateExpeditionTeam(cardIds) {
    const uniqueIds = Array.from(new Set(cardIds || [])).slice(0, 3);
    if (uniqueIds.length < 1 || uniqueIds.length > 3) {
      toast("กรุณาเลือกการ์ดเข้าทีม 1–3 ใบก่อนส่งภารกิจ", "warn");
      return null;
    }
    const busy = getBusyExpeditionCardIds();
    for (const id of uniqueIds) {
      if ((state.owned[id] || 0) <= 0) {
        toast("สามารถส่งได้เฉพาะการ์ดที่ปลดล็อกแล้วเท่านั้น", "warn");
        return null;
      }
      if (busy.has(id)) {
        toast("มีบางการ์ดกำลังทำภารกิจอื่นอยู่ กรุณาเลือกใหม่", "warn");
        return null;
      }
    }
    return uniqueIds;
  }

  function startExpedition(missionId, cardIds) {
    const mission = EXPEDITION_MISSIONS.find((m) => m.id === missionId);
    if (!mission) {
      toast("ไม่พบภารกิจที่เลือก", "warn");
      return false;
    }
    if ((state.activeExpeditions || []).some((e) => e.kind !== "stage" && e.missionId === missionId)) {
      toast(`ภารกิจ "${mission.name}" กำลังดำเนินการอยู่แล้ว`, "warn");
      return false;
    }
    const uniqueIds = validateExpeditionTeam(cardIds);
    if (!uniqueIds) return false;

    const powerInfo = calculateTeamPower(uniqueIds);
    const now = Date.now();
    const exp = {
      id: `exp-${now}-${Math.random().toString(36).slice(2, 6)}`,
      kind: "mission",
      missionId: mission.id,
      stageId: "",
      cardIds: uniqueIds,
      teamPower: powerInfo.totalPower,
      successChance: 100,
      rewardMult: 1,
      startTime: now,
      endTime: now + mission.durationMs
    };
    state.activeExpeditions.push(exp);
    state.lastExpeditionTeam = [...uniqueIds];
    state.lastTeamPower = powerInfo.totalPower;
    selectedExpeditionTeam = [];
    lastExpeditionReward = null;
    saveState();
    playGachaSfx("SR");
    toast(`🧭 ส่งทีม (พลัง ⚡${powerInfo.totalPower.toLocaleString()}) ทำภารกิจ "${mission.name}" แล้ว!`, "success");
    renderGachaView();
    return true;
  }

  function startStageExpedition(stageId, cardIds) {
    const stage = EXPEDITION_STAGES.find((s) => s.id === stageId);
    if (!stage) {
      toast("ไม่พบด่านที่เลือก", "warn");
      return false;
    }
    if (!isStageUnlocked(stage)) {
      toast(`ด่าน ${stage.number} ยังล็อกอยู่ กรุณาเคลียร์ด่าน ${stage.number - 1} ก่อนนะ`, "warn");
      return false;
    }
    if ((state.activeExpeditions || []).some((e) => e.kind === "stage" && e.stageId === stageId)) {
      toast(`กำลังลุยด่าน ${stage.number} (${stage.name}) อยู่แล้ว`, "warn");
      return false;
    }
    if ((state.activeExpeditions || []).length >= 3) {
      toast("ส่งภารกิจ/ลุยด่านพร้อมกันได้สูงสุด 3 ทีม", "warn");
      return false;
    }
    const uniqueIds = validateExpeditionTeam(cardIds);
    if (!uniqueIds) return false;

    const powerInfo = calculateTeamPower(uniqueIds);
    const readiness = evaluateStageReadiness(stage, powerInfo.totalPower);
    const now = Date.now();
    const exp = {
      id: `stg-${now}-${Math.random().toString(36).slice(2, 6)}`,
      kind: "stage",
      missionId: "",
      stageId: stage.id,
      cardIds: uniqueIds,
      teamPower: powerInfo.totalPower,
      successChance: readiness.successChance,
      rewardMult: readiness.rewardMult,
      startTime: now,
      endTime: now + readiness.effectiveDurationMs
    };
    state.activeExpeditions.push(exp);
    state.lastExpeditionTeam = [...uniqueIds];
    state.lastTeamPower = powerInfo.totalPower;
    selectedExpeditionTeam = [];
    lastExpeditionReward = null;
    saveState();
    playGachaSfx("SR");
    const note = readiness.isUnderpowered ? ` (โอกาสสำเร็จ ${readiness.successChance}%)` : "";
    toast(`🏆 ส่งทีมพลัง ⚡${powerInfo.totalPower.toLocaleString()} ลุยด่าน ${stage.number}: ${stage.name}${note}!`, "success");
    renderGachaView();
    return true;
  }

  function speedUpExpedition(expId) {
    const exp = (state.activeExpeditions || []).find((e) => e.id === expId);
    if (!exp) return false;
    if (Date.now() >= exp.endTime) {
      toast("ภารกิจนี้เสร็จพร้อมรับรางวัลแล้ว!");
      renderGachaView();
      return true;
    }
    if (state.stardust < EXPEDITION_SPEEDUP_COST) {
      toast(`เศษดาวไม่พอสำหรับเร่งเวลา (ต้องการ ${EXPEDITION_SPEEDUP_COST} ✧ · มี ${state.stardust} ✧)`, "warn");
      return false;
    }
    state.stardust -= EXPEDITION_SPEEDUP_COST;
    exp.endTime = Date.now();
    saveState();
    playGachaSfx("SR");
    toast(`⚡ เร่งเวลาสำเร็จ (-${EXPEDITION_SPEEDUP_COST} ✧) กดรับรางวัลได้เลย!`, "success");
    renderGachaView();
    return true;
  }

  function claimExpeditionReward(expId) {
    const idx = (state.activeExpeditions || []).findIndex((e) => e.id === expId);
    if (idx < 0) return false;
    const exp = state.activeExpeditions[idx];
    if (Date.now() < exp.endTime) {
      toast("ภารกิจยังไม่ครบเวลา (หรือกดเร่งเวลาด้วย 50 ✧)", "warn");
      return false;
    }

    const synergy = calculateExpeditionSynergy(exp.cardIds);

    if (exp.kind === "stage") {
      const stage = EXPEDITION_STAGES.find((s) => s.id === exp.stageId) || EXPEDITION_STAGES[0];
      const chance = typeof exp.successChance === "number" ? exp.successChance : 100;
      const succeeded = chance >= 100 || Math.random() * 100 < chance;
      const rewardMult = typeof exp.rewardMult === "number" ? exp.rewardMult : 1;

      state.activeExpeditions.splice(idx, 1);

      if (!succeeded) {
        const consolationDust = Math.max(15, Math.round(stage.baseDust * 0.5));
        state.stardust += consolationDust;
        lastExpeditionReward = {
          missionName: `ด่าน ${stage.number}: ${stage.name}`,
          missionIcon: "💫",
          failed: true,
          dust: consolationDust,
          tokens: 0,
          pityReduced: 0,
          synergyPct: synergy.totalPct,
          firstClear: false,
          claimedAt: Date.now()
        };
        saveState();
        updateTopbarWallet(true);
        playGachaSfx("N");
        toast(`พลังทีมยังไม่พอผ่านด่าน ${stage.number} — ได้รับเศษดาวปลอบใจ +${consolationDust} ✧ ลองอัปพลังทีมแล้วลุยใหม่นะ!`, "warn");
        renderGachaView();
        return true;
      }

      const isFirstClear = (state.stageClearStats[stage.id] || 0) === 0;
      const farmDust = Math.round(stage.baseDust * rewardMult * (1 + synergy.totalPct / 100));
      const finalDust = farmDust + (isFirstClear ? stage.firstClearDust : 0);
      const finalTokens = stage.baseTokens + (isFirstClear ? stage.firstClearTokens : 0);

      let pityReduced = 0;
      if (stage.pityReduce > 0) {
        const pityMax = getPityThreshold();
        const before = state.pityCount;
        state.pityCount = Math.min(pityMax - 1, state.pityCount + stage.pityReduce);
        pityReduced = state.pityCount - before;
      }

      state.stardust += finalDust;
      state.tokens += finalTokens;
      state.stageClearStats[stage.id] = (state.stageClearStats[stage.id] || 0) + 1;
      const unlockedNext = stage.number > state.highestClearedStage && stage.number < EXPEDITION_STAGES.length;
      if (stage.number > state.highestClearedStage) {
        state.highestClearedStage = stage.number;
        if (stage.number < EXPEDITION_STAGES.length) {
          selectedStageId = `stage-${stage.number + 1}`;
        }
      }

      lastExpeditionReward = {
        missionName: `ด่าน ${stage.number}: ${stage.name}`,
        missionIcon: stage.icon,
        failed: false,
        firstClear: isFirstClear,
        unlockedNextStage: unlockedNext ? stage.number + 1 : 0,
        dust: finalDust,
        tokens: finalTokens,
        pityReduced,
        synergyPct: synergy.totalPct,
        claimedAt: Date.now()
      };

      saveState();
      updateTopbarWallet(true);
      playGachaSfx(isFirstClear ? "SSR" : "SR");
      if (isFirstClear) triggerSsrCelebration();
      const parts = [`+${finalDust} เศษดาว ✧`];
      if (finalTokens > 0) parts.push(`+${finalTokens} เหรียญ ✦`);
      if (pityReduced > 0) parts.push(`ลด Pity -${pityReduced}`);
      const fcTag = isFirstClear ? " [FIRST CLEAR!]" : "";
      toast(`🏆 เคลียร์ด่าน ${stage.number} สำเร็จ!${fcTag} รับ ${parts.join(" · ")}`, "success");
      renderGachaView();
      return true;
    }

    const mission = EXPEDITION_MISSIONS.find((m) => m.id === exp.missionId) || EXPEDITION_MISSIONS[0];

    let rawDust = mission.baseDust;
    let bonusDustHit = false;
    if (mission.bonusDustChance > 0 && Math.random() < mission.bonusDustChance) {
      rawDust += mission.bonusDustAmount;
      bonusDustHit = true;
    }
    const finalDust = Math.round(rawDust * (1 + synergy.totalPct / 100));

    let finalTokens = mission.baseTokens;
    let bonusTokenHit = false;
    if (mission.bonusTokenChance > 0 && Math.random() < mission.bonusTokenChance) {
      finalTokens += mission.bonusTokenAmount;
      bonusTokenHit = true;
    }

    let pityReduced = 0;
    if (mission.pityReduce > 0) {
      const pityMax = getPityThreshold();
      const before = state.pityCount;
      state.pityCount = Math.min(pityMax - 1, state.pityCount + mission.pityReduce);
      pityReduced = state.pityCount - before;
    }

    state.stardust += finalDust;
    state.tokens += finalTokens;
    state.activeExpeditions.splice(idx, 1);

    lastExpeditionReward = {
      missionName: mission.name,
      missionIcon: mission.icon,
      failed: false,
      firstClear: false,
      dust: finalDust,
      tokens: finalTokens,
      pityReduced,
      synergyPct: synergy.totalPct,
      bonusDustHit,
      bonusTokenHit,
      claimedAt: Date.now()
    };

    saveState();
    updateTopbarWallet(true);
    playGachaSfx(finalTokens > 0 || finalDust >= 200 ? "SSR" : "SR");
    const parts = [`+${finalDust} เศษดาว ✧`];
    if (finalTokens > 0) parts.push(`+${finalTokens} เหรียญ ✦`);
    if (pityReduced > 0) parts.push(`ลด Pity -${pityReduced}`);
    toast(`🎁 รับรางวัลภารกิจ "${mission.name}" สำเร็จ! ${parts.join(" · ")}`, "success");
    renderGachaView();
    return true;
  }

  function startExpeditionTicker() {
    if (expeditionTickTimer) return;
    expeditionTickTimer = setInterval(() => {
      if (!state.activeExpeditions || !state.activeExpeditions.length) return;
      const gachaView = document.getElementById("view-gacha");
      if (!gachaView || !gachaView.classList.contains("is-active")) return;

      const now = Date.now();
      let justFinished = false;
      state.activeExpeditions.forEach((exp) => {
        const timerEl = gachaView.querySelector(`[data-exp-timer="${exp.id}"]`);
        const progEl = gachaView.querySelector(`[data-exp-progress="${exp.id}"]`);
        const total = Math.max(1, exp.endTime - exp.startTime);
        const remaining = Math.max(0, exp.endTime - now);
        const pct = Math.min(100, Math.max(0, Math.round(((total - remaining) / total) * 100)));
        if (timerEl) timerEl.textContent = remaining > 0 ? formatDurationHMS(remaining) : "00:00:00";
        if (progEl) progEl.style.width = `${pct}%`;
        if (remaining === 0 && timerEl && timerEl.dataset.expState === "running") {
          justFinished = true;
        }
      });
      if (justFinished) {
        renderGachaView();
      }
    }, 1000);
  }

  /* ==================== RECYCLE, CRAFT, SHOWCASE & QUESTS ==================== */
  function recycleCard(cardId) {
    const card = state.cards.find((c) => c.id === cardId);
    const count = state.owned[cardId] || 0;
    if (!card || count <= 1) {
      toast("ต้องมีใบซ้ำมากกว่า 1 ใบจึงจะย่อยได้", "warn");
      return;
    }
    if (isCardOnExpedition(cardId)) {
      toast("การ์ดใบนี้กำลังทำภารกิจ (On Expedition) ไม่สามารถย่อยได้จนกว่าภารกิจจะเสร็จ", "warn");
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
    const busy = getBusyExpeditionCardIds();
    return state.cards.reduce((sum, c) => {
      if (busy.has(c.id)) return sum;
      return sum + Math.max(0, (state.owned[c.id] || 0) - 1);
    }, 0);
  }

  function recycleAllDuplicates() {
    const busy = getBusyExpeditionCardIds();
    let totalCards = 0;
    let totalDust = 0;
    let skippedBusy = 0;
    state.cards.forEach((card) => {
      const count = state.owned[card.id] || 0;
      if (count > 1) {
        if (busy.has(card.id)) {
          skippedBusy += 1;
          return;
        }
        const extra = count - 1;
        state.owned[card.id] = 1;
        totalCards += extra;
        totalDust += extra * (RARITY_META[card.rarity]?.dustRecycle || 10);
      }
    });
    if (totalCards === 0) {
      toast(
        skippedBusy > 0
          ? "การ์ดซ้ำที่มีอยู่กำลังทำภารกิจ (On Expedition) จึงถูกล็อกไว้"
          : "ยังไม่มีการ์ดซ้ำให้ย่อยในตอนนี้"
      );
      return;
    }
    state.stardust += totalDust;
    saveState();
    playGachaSfx("SR");
    const skipNote = skippedBusy > 0 ? ` (ข้าม ${skippedBusy} ใบที่กำลังทำภารกิจ)` : "";
    toast(`ย่อยการ์ดซ้ำ ${totalCards} ใบ ได้รับ +${totalDust} เศษดาว ✧${skipNote}`, "success");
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

  function grantAdminReward({ tokens = 0, stardust = 0, cardId = "", cardRarity = "", unlockAllCards = false, pityReady = false, sourceTitle = "ของขวัญจากแอดมิน" } = {}) {
    const parts = [];
    let sfxKind = "SR";
    const t = Math.max(0, Math.floor(Number(tokens) || 0));
    const d = Math.max(0, Math.floor(Number(stardust) || 0));

    if (t > 0) {
      state.tokens += t;
      parts.push(`+${t.toLocaleString()} เหรียญ ✦`);
      if (t >= 10) sfxKind = "SSR";
    }
    if (d > 0) {
      state.stardust += d;
      parts.push(`+${d.toLocaleString()} เศษดาว ✧`);
      if (d >= 500) sfxKind = "SSR";
    }
    if (unlockAllCards) {
      state.cards.forEach((c) => {
        if ((state.owned[c.id] || 0) <= 0) state.owned[c.id] = 1;
      });
      parts.push(`ปลดล็อกการ์ดทั้งหมด (${state.cards.length} ใบ!)`);
      sfxKind = "SSR";
    } else if (cardId || cardRarity) {
      const card = pickRewardCard({ cardId, cardRarity: cardRarity || "SR" });
      if (card) {
        state.owned[card.id] = (state.owned[card.id] || 0) + 1;
        parts.push(`การ์ด [${card.rarity}] ${card.name}`);
        if (card.rarity === "SSR") sfxKind = "SSR";
      }
    }
    if (pityReady) {
      state.pityCount = Math.max(0, getPityThreshold() - 1);
      parts.push("การันตี Pity รอบถัดไป!");
    }

    if (parts.length === 0) return false;

    saveState();
    updateTopbarWallet(true);
    renderHomeShowcase();
    playGachaSfx(sfxKind);
    toast(`🎁 รับ "${sourceTitle}" สำเร็จ! ${parts.join(" · ")}`, "success");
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

  /* ==================== IMAGE COMPRESSION & FIREBASE STORAGE UPLOAD ==================== */
  function renderResizedCanvas(file, maxDim = 600) {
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
          resolve(canvas);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  async function compressImageFile(file, maxDim = 600, quality = 0.8) {
    // Guarantee Base64 Data URL <= 200KB (~200 * 1024 chars) for safe RTDB/localStorage sync
    const MAX_DATAURL_CHARS = 200 * 1024;
    let dim = maxDim;
    let q = quality;
    for (let attempt = 0; attempt < 5; attempt++) {
      const canvas = await renderResizedCanvas(file, dim);
      const dataUrl = canvas.toDataURL("image/jpeg", q);
      if (dataUrl.length <= MAX_DATAURL_CHARS || attempt === 4) {
        return { dataUrl, canvas };
      }
      q = Math.max(0.45, q - 0.12);
      dim = Math.max(320, Math.round(dim * 0.82));
    }
    const fallbackCanvas = await renderResizedCanvas(file, 360);
    return { dataUrl: fallbackCanvas.toDataURL("image/jpeg", 0.55), canvas: fallbackCanvas };
  }

  async function uploadOrCompressCardImage(file, cardId) {
    const { dataUrl, canvas } = await compressImageFile(file, 600, 0.8);
    const user = canUseCloudSync();
    if (user && FB && FB.storage) {
      try {
        const blob = await new Promise((resolve) => canvas.toBlob((b) => resolve(b), "image/jpeg", 0.8));
        if (blob) {
          const safeCardId = String(cardId || `card_${Date.now()}`).replace(/[^a-zA-Z0-9_-]/g, "_");
          const storageRef = FB.storage.ref().child(`gacha_cards/${user.uid}/${safeCardId}.jpg`);
          const snap = await storageRef.put(blob, { contentType: "image/jpeg" });
          const downloadUrl = await snap.ref.getDownloadURL();
          return { url: downloadUrl, via: "storage" };
        }
      } catch {
        // Fallback smoothly to <=200KB compressed Base64 Data URL stored in RTDB/localStorage
      }
    }
    return { url: dataUrl, via: "inline" };
  }

  /* ==================== CARD ART MARKUP (HOLO + STAR FRAMES + FALLBACK) ==================== */
  function renderCardArtHtml(card, locked = false, enableHolo = true, overrideStars = null) {
    const rLower = (card.rarity || "N").toLowerCase();
    const stars = !locked ? (typeof overrideStars === "number" ? Math.max(1, Math.min(5, overrideStars)) : getCardStars(card.id)) : 1;
    const starClass = !locked && stars >= 3 ? `star-tier-${stars}` : "";
    const foilMeta = !locked ? window.MyHavenHoloFoil?.getCardSkinMeta?.(card.id) : null;
    const foilClass = foilMeta ? foilMeta.className : "";
    const isHolo = enableHolo && !locked && (card.rarity === "SR" || card.rarity === "SSR" || stars >= 3 || Boolean(foilMeta));
    const safeImg = escapeHtml(card.image || "");
    const safeName = escapeHtml(card.name || "Photo Card");
    const safeSub = escapeHtml(card.subtitle || "");
    const starBadgeHtml =
      !locked && stars > 1
        ? `<span class="gacha-star-badge is-star-${stars}" title="Limit Break ระดับ ★${stars}">${stars === 5 ? "👑 ★5" : `★${stars}`}</span>`
        : "";
    const foilBadgeHtml = foilMeta
      ? `<span class="holo-foil-pill is-${foilMeta.id}" title="${escapeHtml(foilMeta.desc)}">${foilMeta.id === "gold" ? "👑 GOLD" : "✨ HOLO"}</span>`
      : "";

    return `
      <div class="gacha-art-frame rarity-${rLower} ${starClass} ${foilClass} ${locked ? "is-locked" : ""} ${!safeImg ? "is-fallback" : ""} ${isHolo ? "holo-tilt" : ""}">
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
                decoding="async"
                onerror="this.classList.add('is-broken');this.parentElement.classList.add('is-fallback');"
              />`
            : ""
        }
        ${isHolo ? `<div class="holo-sheen" aria-hidden="true"></div><div class="holo-sparkles" aria-hidden="true"><span>✦</span><span>✧</span><span>✦</span></div>` : ""}
        ${locked ? `<div class="gacha-lock-overlay"><span class="gacha-lock-pill">🔒 ล็อกอยู่</span></div>` : ""}
        <span class="gacha-rarity-badge rarity-${rLower}">${escapeHtml(card.rarity)}</span>
        ${starBadgeHtml}
        ${foilBadgeHtml}
      </div>
    `;
  }

  /* ==================== EXPORT PHOTOCARD PNG (HTML5 CANVAS) ==================== */
  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function exportCardPng(card) {
    if (!card) return;
    const W = 600;
    const H = 840;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    const palettes = {
      SSR: ["#FEF3C7", "#F59E0B", "#F472B6"],
      SR: ["#EDE9FE", "#8B5CF6", "#EC4899"],
      R: ["#ECFCCB", "#84CC16", "#38BDF8"],
      N: ["#F5F5F4", "#A8A29E", "#78716C"]
    };
    const pal = palettes[card.rarity] || palettes.N;

    const finalize = (loadedImg) => {
      // Outer gradient frame
      const grad = ctx.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, pal[0]);
      grad.addColorStop(0.5, pal[1]);
      grad.addColorStop(1, pal[2]);
      drawRoundedRect(ctx, 0, 0, W, H, 36);
      ctx.fillStyle = grad;
      ctx.fill();

      // Inner white card mat
      drawRoundedRect(ctx, 20, 20, W - 40, H - 40, 26);
      ctx.fillStyle = "#FAF9F6";
      ctx.fill();

      // Photo area (clipped rounded rect)
      const px = 38, py = 38, pw = W - 76, ph = 610;
      ctx.save();
      drawRoundedRect(ctx, px, py, pw, ph, 20);
      ctx.clip();

      if (loadedImg) {
        const imgRatio = loadedImg.naturalWidth / loadedImg.naturalHeight;
        const boxRatio = pw / ph;
        let sx = 0, sy = 0, sw = loadedImg.naturalWidth, sh = loadedImg.naturalHeight;
        if (imgRatio > boxRatio) {
          sw = loadedImg.naturalHeight * boxRatio;
          sx = (loadedImg.naturalWidth - sw) / 2;
        } else {
          sh = loadedImg.naturalWidth / boxRatio;
          sy = (loadedImg.naturalHeight - sh) / 2;
        }
        try {
          ctx.drawImage(loadedImg, sx, sy, sw, sh, px, py, pw, ph);
        } catch {
          ctx.fillStyle = pal[0];
          ctx.fillRect(px, py, pw, ph);
        }
      } else {
        const fbGrad = ctx.createLinearGradient(px, py, px + pw, py + ph);
        fbGrad.addColorStop(0, pal[0]);
        fbGrad.addColorStop(1, pal[1]);
        ctx.fillStyle = fbGrad;
        ctx.fillRect(px, py, pw, ph);
        ctx.fillStyle = "#1C1917";
        ctx.font = "700 44px 'Plus Jakarta Sans', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("✦ " + (card.rarity || "N"), W / 2, py + ph / 2);
      }
      ctx.restore();

      // Rarity badge pill
      drawRoundedRect(ctx, 56, 56, 118, 42, 21);
      ctx.fillStyle = card.rarity === "SSR" ? "#F59E0B" : card.rarity === "SR" ? "#7C3AED" : card.rarity === "R" ? "#65A30D" : "#292524";
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "800 20px 'Plus Jakarta Sans', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`✦ ${card.rarity || "N"}`, 115, 84);

      // Card title, subtitle & set tag
      ctx.textAlign = "left";
      ctx.fillStyle = "#1C1917";
      ctx.font = "800 28px 'Plus Jakarta Sans', 'Noto Sans Thai', sans-serif";
      ctx.fillText(String(card.name || "Photo Card").slice(0, 32), 42, 704);

      ctx.fillStyle = "#78716C";
      ctx.font = "600 18px 'Plus Jakarta Sans', 'Noto Sans Thai', sans-serif";
      const subLine = [card.subtitle || "", `Set: ${card.set || "MyHaven"}`].filter(Boolean).join("  ·  ");
      ctx.fillText(subLine.slice(0, 44), 42, 738);

      ctx.fillStyle = "#A8A29E";
      ctx.font = "700 14px 'Plus Jakarta Sans', sans-serif";
      ctx.fillText("MYHAVEN COLLECTIBLE PHOTOCARD", 42, 786);

      try {
        const dataUrl = canvas.toDataURL("image/png");
        const a = document.createElement("a");
        a.href = dataUrl;
        const safeFile = String(card.id || card.name || "photocard").replace(/[^a-zA-Z0-9_-]/g, "_");
        a.download = `myhaven_${safeFile}.png`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        toast(`บันทึกไฟล์ "${a.download}" แล้ว ⬇`, "success");
      } catch {
        // Fallback if external URL tainted canvas: re-render graphic card without external img
        if (loadedImg) {
          finalize(null);
        } else {
          toast("ไม่สามารถส่งออก PNG ของรูปนี้ได้", "warn");
        }
      }
    };

    if (card.image) {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => finalize(img);
      img.onerror = () => finalize(null);
      img.src = card.image;
    } else {
      finalize(null);
    }
  }

  /* ==================== HOME PROFILE & BIAS SHOWCASE ==================== */
  function renderHomeShowcase() {
    const mount = document.getElementById("home-gacha-showcase");
    if (!mount) return;

    const biasCards = state.showcase
      .map((id) => state.cards.find((c) => c.id === id))
      .filter(Boolean);

    const uniqueOwned = state.cards.filter((c) => (state.owned[c.id] || 0) > 0).length;
    const fortune = getActiveFortune();
    const streakInfo = getDailyStreakInfo();
    const streakReady = !streakInfo.checkedInToday;
    const incomingTrades = getIncomingOpenTradesCount();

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
            <img src="${escapeHtml(card.image || "")}" alt="${escapeHtml(card.name)}" loading="lazy" decoding="async" onerror="this.style.display='none';" />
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
            <button type="button" class="gacha-streak-pill ${streakReady ? "is-ready" : ""}" id="home-streak-pill-btn" title="ดูตารางเช็กอินรายวัน 7 วัน">
              🔥 ${streakInfo.activeStreak > 0 ? `Streak ${streakInfo.activeStreak} วัน` : "เริ่ม Streak"}
            </button>
            ${incomingTrades > 0 ? `<button type="button" class="gacha-trade-alert-pill" id="home-trade-alert-btn" title="มีข้อเสนอแลกการ์ดรออยู่">🤝 รอแลก ${incomingTrades}</button>` : ""}
            ${state.equippedBadge ? `<span class="gacha-badge-pill">${escapeHtml(state.equippedBadge)}</span>` : ""}
            ${fortune ? `<span class="gacha-fortune-pill" title="${escapeHtml(fortune.buffLabel)}">🔮 ${escapeHtml(fortune.buffShort)}</span>` : ""}
          </div>
          <div class="home-showcase-meta">
            สะสมแล้ว <strong>${uniqueOwned}/${state.cards.length}</strong> ใบ · เหรียญ <strong>✦ ${state.tokens}</strong> · เศษดาว <strong>✧ ${state.stardust}</strong>
          </div>
        </div>
        <div class="home-bias-slots">${slotsHtml}</div>
        <div class="home-showcase-actions">
          ${streakReady
            ? `<button type="button" class="btn-pill btn-gacha-lime btn-sm" id="home-daily-checkin-btn">🎁 เช็กอิน (${escapeHtml(streakInfo.todayReward.label)})</button>`
            : ""
          }
          <button type="button" class="btn-pill btn-gacha-violet btn-sm" id="home-open-gacha-btn">✦ ไปตู้กาชา</button>
        </div>
      </div>
    `;

    mount.querySelector("#home-open-gacha-btn")?.addEventListener("click", () => switchTab("gacha"));
    mount.querySelector("#home-streak-pill-btn")?.addEventListener("click", openDailyCheckInModal);
    mount.querySelector("#home-trade-alert-btn")?.addEventListener("click", () => {
      activeSubtab = "trade";
      storage.set(SUBTAB_KEY, "trade");
      renderGachaView();
      switchTab("gacha");
    });
    mount.querySelector("#home-daily-checkin-btn")?.addEventListener("click", () => {
      claimDailyBonus();
      openDailyCheckInModal();
    });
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
  function openCardModalByData(cardObj) {
    if (!cardObj) return;
    const matched = state.cards.find((c) => c.id === cardObj.id || c.name === cardObj.name);
    if (matched) {
      openCardModal(matched.id);
      return;
    }
    const modal = document.getElementById("gacha-card-modal");
    if (!modal) return;
    const rLower = String(cardObj.rarity || "N").toLowerCase();
    const overrideStars = typeof cardObj.stars === "number" ? cardObj.stars : null;
    modal.innerHTML = `
      <div class="modal-card gacha-preview-modal rarity-${rLower}" role="dialog" aria-modal="true" aria-label="${escapeHtml(cardObj.name || "Photo Card")}">
        <div class="gacha-preview-head">
          <span class="gacha-rarity-badge rarity-${rLower}" style="position:static;">${escapeHtml(cardObj.rarity || "N")} · ${escapeHtml(cardObj.set || "Shared")}</span>
          <button type="button" class="icon-del-btn" id="gacha-modal-close" title="ปิด">✕</button>
        </div>
        <div class="gacha-preview-stage">
          ${renderCardArtHtml(cardObj, false, true, overrideStars)}
        </div>
        <div class="gacha-preview-info">
          <h3 class="gacha-preview-name">${escapeHtml(cardObj.name || "Photo Card")}</h3>
          ${cardObj.subtitle ? `<p class="gacha-preview-sub">${escapeHtml(cardObj.subtitle)}</p>` : ""}
        </div>
        <div class="gacha-preview-actions">
          <button type="button" class="btn-pill btn-gacha-violet btn-sm" id="gacha-modal-export-btn" style="flex:1;">⬇ บันทึก PNG</button>
          <button type="button" class="btn-pill btn-ghost btn-sm" id="gacha-modal-done-btn">ปิด</button>
        </div>
      </div>
    `;
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    bindHoloTilt(modal);
    window.MyHavenHoloFoil?.bindInteractiveFoil?.(modal);
    modal.querySelectorAll("[data-holo-upgrade]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (btn.disabled) return;
        const ok = window.MyHavenHoloFoil?.upgradeCardSkin?.(btn.dataset.holoCard, btn.dataset.holoUpgrade);
        if (ok) {
          openCardModal(btn.dataset.holoCard);
          renderGachaView();
        }
      });
    });
    const close = () => {
      modal.classList.remove("is-open");
      modal.setAttribute("aria-hidden", "true");
    };
    modal.querySelector("#gacha-modal-close")?.addEventListener("click", close);
    modal.querySelector("#gacha-modal-done-btn")?.addEventListener("click", close);
    modal.querySelector("#gacha-modal-export-btn")?.addEventListener("click", () => exportCardPng(cardObj));
    modal.onclick = (e) => { if (e.target === modal) close(); };
  }

  function openCardModal(cardId) {
    const card = state.cards.find((c) => c.id === cardId);
    const modal = document.getElementById("gacha-card-modal");
    if (!card || !modal) return;

    const count = state.owned[card.id] || 0;
    const isFav = state.showcase.includes(card.id);
    const rLower = card.rarity.toLowerCase();
    const dustVal = RARITY_META[card.rarity]?.dustRecycle || 10;
    const pwr = getCardPower(card);
    const upg = getUpgradeCost(card);
    const starsTrack = Array.from({ length: 5 }, (_, i) => (i < pwr.stars ? "★" : "☆")).join("");

    const limitBreakHtml = upg.isMax
      ? `
        <div class="gacha-lb-box is-max">
          <div class="gacha-lb-head">
            <span class="gacha-lb-stars">${starsTrack}</span>
            <span class="count-pill">👑 MAX LIMIT BREAK</span>
          </div>
          <div class="quiet-meta">⚡ พลังการ์ด ${pwr.total.toLocaleString()} (โบนัสดาว +${pwr.starBonus.toLocaleString()}) · ปลดกรอบ Prismatic Crown แล้ว</div>
        </div>
      `
      : `
        <div class="gacha-lb-box">
          <div class="gacha-lb-head">
            <span class="gacha-lb-stars">${starsTrack}</span>
            <span class="quiet-meta">อัปเป็น ★${upg.nextStar}: ${escapeHtml(upg.unlockLabel)}</span>
          </div>
          <div class="gacha-lb-actions">
            <button type="button" class="btn-pill btn-gacha-violet btn-sm" id="gacha-modal-upg-dust-btn" style="flex:1;" ${state.stardust < upg.pureDustCost ? "disabled" : ""}>
              ✧ ตีบวกด้วยเศษดาว (-${upg.pureDustCost} ✧)
            </button>
            ${
              count > 1
                ? `<button type="button" class="btn-pill btn-gacha-lime btn-sm" id="gacha-modal-upg-dup-btn" style="flex:1;" ${state.stardust < upg.dupDustCost ? "disabled" : ""}>
                    ⬆ ใช้การ์ดซ้ำ (-1 ใบ &amp; -${upg.dupDustCost} ✧)
                  </button>`
                : ""
            }
          </div>
        </div>
      `;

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
            <span class="count-pill">⚡ พลัง ${pwr.total.toLocaleString()}</span>
            <span class="count-pill">เซ็ต ${escapeHtml(card.set || "Custom")}</span>
          </div>
        </div>

        ${limitBreakHtml}
        ${window.MyHavenHoloFoil ? window.MyHavenHoloFoil.renderModalSkinSection(card.id) : ""}

        <div class="gacha-preview-actions" style="flex-wrap:wrap;">
          <button type="button" class="btn-pill ${isFav ? "btn-gacha-lime" : "btn-ghost"} btn-sm" id="gacha-modal-fav-btn" style="flex:1;">
            ${isFav ? "★ แปะโชว์แล้ว" : "☆ ตั้งการ์ดโปรด"}
          </button>
          <button type="button" class="btn-pill btn-gacha-violet btn-sm" id="gacha-modal-share-btn" style="flex:1;">ส่งอวดลงแชท 💬</button>
        </div>
        <div class="gacha-preview-actions">
          <button type="button" class="btn-pill btn-ghost btn-sm" id="gacha-modal-export-btn" style="flex:1;">⬇ บันทึกการ์ด PNG</button>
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
    window.MyHavenHoloFoil?.bindInteractiveFoil?.(modal);
    modal.querySelectorAll("[data-holo-upgrade]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (btn.disabled) return;
        const ok = window.MyHavenHoloFoil?.upgradeCardSkin?.(btn.dataset.holoCard, btn.dataset.holoUpgrade);
        if (ok) {
          openCardModal(btn.dataset.holoCard);
          renderGachaView();
        }
      });
    });

    const close = () => {
      modal.classList.remove("is-open");
      modal.setAttribute("aria-hidden", "true");
    };

    modal.querySelector("#gacha-modal-close")?.addEventListener("click", close);
    modal.querySelector("#gacha-modal-upg-dust-btn")?.addEventListener("click", () => {
      if (upgradeCardStar(card.id, "dust")) openCardModal(card.id);
    });
    modal.querySelector("#gacha-modal-upg-dup-btn")?.addEventListener("click", () => {
      if (upgradeCardStar(card.id, "dup")) openCardModal(card.id);
    });
    modal.querySelector("#gacha-modal-fav-btn")?.addEventListener("click", () => {
      toggleShowcase(card.id);
      openCardModal(card.id);
    });
    modal.querySelector("#gacha-modal-share-btn")?.addEventListener("click", () => {
      close();
      sendCardToChat(card.id, "showcase");
    });
    modal.querySelector("#gacha-modal-export-btn")?.addEventListener("click", () => exportCardPng(card));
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

  /* ==================== SUBTAB 1: PULL MACHINE + BANNERS + PITY + RIP ==================== */
  function renderPullPanel() {
    const dailyReady = canClaimDailyBonus();
    const fortune = getActiveFortune();
    const banner = getActiveBanner();
    const bannerPool = getBannerPoolDetails(banner);
    const allBanners = getAllBanners();
    const rates = banner.rates || { SSR: 5, SR: 15, R: 30, N: 50 };
    const totalOwnedUnique = state.cards.filter((c) => (state.owned[c.id] || 0) > 0).length;
    const pityMax = getPityThreshold();
    const pityPct = Math.min(100, Math.round((state.pityCount / pityMax) * 100));

    const bannerTabsHtml = allBanners
      .map((b) => {
        const isActive = b.id === banner.id;
        const bInfo = getBannerPoolDetails(b);
        const lead = bInfo.featuredCards[0];
        return `
          <button type="button" class="gacha-banner-chip gacha-banner-v3 ${isActive ? "is-active" : ""}" data-select-banner="${escapeHtml(b.id)}">
            ${lead ? `<img src="${escapeHtml(lead.image || "")}" alt="" class="gacha-banner-chip-thumb" loading="lazy" decoding="async" />` : ""}
            <span class="gacha-banner-chip-text">
              <span class="gacha-banner-chip-name">${escapeHtml(b.name)}</span>
              <span class="gacha-banner-chip-tag">${escapeHtml(b.tag || "CUSTOM")} · ${bInfo.pool.length} ใบ</span>
            </span>
          </button>
        `;
      })
      .join("");

    const leadCard = bannerPool.featuredCards[0];
    const stageBgStyle = leadCard?.image ? `style="--banner-bg:url('${escapeHtml(leadCard.image)}');"` : "";

    let stageContent = "";
    if (pendingRip) {
      const fxClass = `fx-${pendingRip.highestRarity.toLowerCase()}`;
      stageContent = `
        <div class="gacha-rip-stage ${fxClass}">
          <div class="gacha-rip-pack ${fxClass}" id="gacha-rip-pack" style="--rip:0%;">
            <div class="gacha-rip-foil-top">
              <span class="gacha-pack-label">${escapeHtml(pendingRip.bannerTag)}</span>
              <span class="gacha-pack-sub">${pendingRip.count} CARDS INSIDE</span>
            </div>
            <div class="gacha-rip-seam" id="gacha-rip-seam" title="ลากเมาส์หรือลากนิ้วปาดขวาเพื่อฉีกซอง">
              <div class="gacha-rip-progress-fill"></div>
              <span class="gacha-rip-hint">✂ ลากปาดเพื่อฉีกซอง ➔</span>
            </div>
            <div class="gacha-rip-body">
              <span class="gacha-pack-star">✦</span>
              <span class="gacha-pack-sub">MYHAVEN EDITION</span>
            </div>
          </div>
          <div style="display:flex;gap:10px;align-items:center;margin-top:6px;">
            <button type="button" class="btn-pill btn-gacha-lime btn-sm" id="gacha-quick-open-btn">⚡ เปิดเร็ว</button>
          </div>
        </div>
      `;
    } else if (isPullAnimating) {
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
      const ssrCnt = lastPullResults.filter((r) => r.card.rarity === "SSR").length;
      const srCnt = lastPullResults.filter((r) => r.card.rarity === "SR").length;
      const newCnt = lastPullResults.filter((r) => r.isNew).length;
      stageContent = `
        <div class="gacha-results-shell">
          <div class="gacha-results-summary-bar">
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              <strong>✨ ผลการสุ่ม ${lastPullResults.length} ใบ</strong>
              ${ssrCnt > 0 ? `<span class="gacha-rate-pill rarity-ssr">SSR ×${ssrCnt}</span>` : ""}
              ${srCnt > 0 ? `<span class="gacha-rate-pill rarity-sr">SR ×${srCnt}</span>` : ""}
              ${newCnt > 0 ? `<span class="gacha-new-pill-inline">NEW ×${newCnt}</span>` : ""}
            </div>
            <button type="button" class="btn-pill btn-ghost btn-sm" id="gacha-clear-results-btn">↺ กลับหน้าตู้</button>
          </div>
          <div class="gacha-results-grid ${isSingle ? "is-single" : "is-multi"}">
            ${lastPullResults
              .map((res, idx) => {
                const rLower = res.card.rarity.toLowerCase();
                return `
                  <article class="gacha-result-card rarity-${rLower}" style="animation-delay:${idx * 75}ms;">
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
        </div>
      `;
    } else {
      const featuredHtml = bannerPool.featuredCards
        .map((c) => {
          const rLower = (c.rarity || "SSR").toLowerCase();
          const isUp = bannerPool.featuredSet.has(c.id);
          const pct = bannerPool.perCardRate[c.id] || 0;
          return `
            <button type="button" class="gacha-featured-card-mini rarity-${rLower}" data-gacha-preview="${escapeHtml(c.id)}" title="คลิกเพื่อดูการ์ดเต็มใบ">
              <div class="gacha-featured-mini-art">
                <img src="${escapeHtml(c.image || "")}" alt="${escapeHtml(c.name)}" loading="lazy" decoding="async" />
                <span class="gacha-rarity-chip rarity-${rLower}">${escapeHtml(c.rarity)}</span>
                ${isUp ? `<span class="gacha-featured-up-pill">★ UP</span>` : ""}
              </div>
              <span class="gacha-featured-mini-name">${escapeHtml(c.name.split("—")[0].trim())}</span>
              <small class="gacha-featured-mini-rate">${pct >= 1 ? pct.toFixed(2) : pct.toFixed(3)}%</small>
            </button>
          `;
        })
        .join("");

      stageContent = `
        <div class="gacha-idle-stage is-with-featured">
          <div class="gacha-idle-top-row">
            <div class="gacha-pack-capsule ${banner.id !== "standard" ? "is-rateup" : ""}">
              <span class="gacha-pack-star">✦</span>
              <span class="gacha-pack-label">${escapeHtml(banner.tag || "PHOTO CARD")}</span>
              <span class="gacha-pack-sub">${escapeHtml(banner.name.slice(0, 18))}</span>
            </div>
            <div class="gacha-idle-copy">
              <h3>${escapeHtml(banner.name)}</h3>
              <p>${escapeHtml(banner.desc || "สุ่มการ์ดพร้อมโหมดฉีกซองแบบโต้ตอบ และเอฟเฟกต์ 3D Holo สำหรับ SR & SSR")}</p>
              <button type="button" class="btn-pill btn-outline btn-sm" data-banner-details-open style="margin-top:8px;">
                📋 ดูการ์ดทั้งหมด &amp; เรทในตู้ (${bannerPool.pool.length} ใบ)
              </button>
            </div>
          </div>
          ${
            featuredHtml
              ? `<div class="gacha-banner-featured-strip">
                  <div class="gacha-banner-featured-head">
                    <strong>✨ ตัวละครเด่นประจำตู้</strong>
                    <button type="button" class="text-btn" data-banner-details-open>ดูทั้งหมด &amp; เรท ➔</button>
                  </div>
                  <div class="gacha-featured-cards-row">${featuredHtml}</div>
                </div>`
              : ""
          }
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

    const fortuneCardHtml = fortune
      ? `
        <div class="gacha-fortune-active">
          <div class="gacha-fortune-mini-row">
            <img src="${escapeHtml(fortune.cardImage || "")}" alt="${escapeHtml(fortune.cardName)}" class="gacha-fortune-thumb" loading="lazy" decoding="async" onerror="this.style.display='none';" />
            <div style="min-width:0;flex:1;">
              <div class="quiet-meta">🔮 การ์ดดวงวันนี้</div>
              <strong style="font-size:0.84rem;display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(fortune.cardName)}</strong>
              <span class="gacha-fortune-pill" style="margin-top:4px;">${escapeHtml(fortune.buffLabel)}</span>
            </div>
          </div>
          ${
            fortune.buffType === "pastel_theme"
              ? `<button type="button" class="text-btn" id="gacha-toggle-tint-btn" style="margin-top:8px;">
                  ${state.fortuneTintEnabled ? "✓ กำลังใช้ธีมสีพาสเทลนำโชค (กดปิด)" : "เปิดใช้ธีมสีพาสเทลนำโชค"}
                </button>`
              : ""
          }
        </div>
      `
      : `
        <div class="gacha-fortune-cta">
          <p class="view-subtitle" style="margin:0 0 10px;font-size:0.82rem;">สุ่มการ์ดนำโชคฟรีวันละ 1 ใบ รับบัฟ +2 เหรียญ, ลด Pity หรือธีมสีพิเศษ!</p>
          <button type="button" class="btn-pill btn-gacha-violet btn-sm btn-full" id="gacha-fortune-draw-btn">🔮 เปิดการ์ดดวงประจำวัน (ฟรี)</button>
        </div>
      `;

    const dailyStreakInfo = getDailyStreakInfo();

    return `
      <div class="gacha-banner-strip" role="tablist" aria-label="เลือกตู้สุ่ม">
        ${bannerTabsHtml}
      </div>

      ${renderDailyStreakBannerHtml()}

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
              >
                ${dailyReady
                  ? `🎁 เช็กอิน Day ${dailyStreakInfo.cycleDay} (${escapeHtml(dailyStreakInfo.todayReward.label)})`
                  : `🔥 Streak ${dailyStreakInfo.activeStreak} วัน`}
              </button>
              <span class="count-pill">สะสม ${totalOwnedUnique}/${state.cards.length}</span>
            </div>
          </div>

          <div class="gacha-pity-box ${state.pityCount >= pityMax - 1 ? "is-pity-hot" : ""}">
            <div class="gacha-pity-head">
              <span>🎯 การันตีขั้นต่ำ SR / SSR (Pity)</span>
              <strong>${state.pityCount} / ${pityMax} ${state.pityCount >= pityMax - 1 ? "· 🔥 ครั้งหน้าการันตี!" : ""}</strong>
            </div>
            <div class="gacha-pity-segments" aria-hidden="true">
              ${Array.from({ length: pityMax }, (_, i) => `<span class="gacha-pity-seg ${i < state.pityCount ? "is-filled" : ""}"></span>`).join("")}
            </div>
          </div>

          <div class="gacha-rates-bar" aria-label="อัตราการสุ่มของตู้ปัจจุบัน">
            <span class="gacha-rate-pill rarity-ssr">SSR ${bannerPool.effectiveRates.SSR.toFixed(1)}%</span>
            <span class="gacha-rate-pill rarity-sr">SR ${bannerPool.effectiveRates.SR.toFixed(1)}%</span>
            <span class="gacha-rate-pill rarity-r">R ${bannerPool.effectiveRates.R.toFixed(1)}%</span>
            <span class="gacha-rate-pill rarity-n">N ${bannerPool.effectiveRates.N.toFixed(1)}%</span>
            <button type="button" class="gacha-rates-details-btn" data-banner-details-open title="ดูรายการการ์ดและอัตราการสุ่มทั้งหมดในตู้นี้">
              📋 เรท &amp; รายการ (${bannerPool.pool.length} ใบ)
            </button>
          </div>

          <div class="gacha-stage-box gacha-stage-v3" ${stageBgStyle}>
            ${stageContent}
          </div>

          <div class="gacha-pull-buttons is-three gacha-pull-v3">
            <button type="button" class="btn-pill btn-gacha-violet gacha-pull-cta" id="gacha-pull-1" ${isPullAnimating || pendingRip ? "disabled" : ""}>
              <span class="gacha-cta-main">✦ สุ่ม 1 ครั้ง</span>
              <small class="gacha-cta-cost">1 เหรียญ</small>
            </button>
            <button type="button" class="btn-pill btn-gacha-peach gacha-pull-cta" id="gacha-pull-5" ${isPullAnimating || pendingRip ? "disabled" : ""}>
              <span class="gacha-cta-main">✦ สุ่ม 5 ครั้ง</span>
              <small class="gacha-cta-cost">5 เหรียญ</small>
            </button>
            <button type="button" class="btn-pill btn-gacha-gold gacha-pull-cta is-shimmer" id="gacha-pull-10" ${isPullAnimating || pendingRip ? "disabled" : ""}>
              <span class="gacha-cta-main">👑 สุ่ม 10 ครั้ง</span>
              <small class="gacha-cta-cost">10 เหรียญ · การันตี SR+!</small>
            </button>
          </div>
        </article>

        <article class="bento-card gacha-side-card">
          <div class="card-header" style="margin-bottom:10px;">
            <div class="card-title-group">
              <span class="card-badge badge-peach">DAILY FORTUNE</span>
              <h2 class="card-title">การ์ดดวงประจำวัน &amp; บัฟ</h2>
            </div>
          </div>
          ${fortuneCardHtml}

          ${renderRedeemSection()}

          <div class="meal-subpanel" style="margin-top:18px;">
            <div class="subpanel-head">
              <h3>วิธีรับเหรียญเพิ่ม</h3>
            </div>
            <ul class="gacha-earn-list">
              <li><span class="gacha-earn-dot tone-sage">✓</span><span>ติ๊ก <strong>To-Do</strong> / จบ <strong>Pomodoro</strong> (+1 เหรียญ)</span></li>
              <li><span class="gacha-earn-dot tone-violet">🎮</span><span>เล่น <strong>Card Memory Flip</strong> ในหน้า Arcade</span></li>
            </ul>
          </div>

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

  function renderRedeemSection() {
    const allCodes = getAllRedeemCodes();
    const chipsHtml = allCodes
      .slice(0, 12)
      .map((c) => {
        const used = state.redeemedCodes[c.code] || 0;
        const exhausted = c.maxUses > 0 && used >= c.maxUses;
        const expired = isCodeExpired(c);
        const statusClass = expired ? "is-expired" : exhausted ? "is-used" : "";
        const badgeText = expired ? "หมดอายุ" : exhausted ? "✓ ใช้แล้ว" : formatCodeRewardLabel(c);
        return `
          <button type="button" class="gacha-code-chip ${statusClass}" data-fill-code="${escapeHtml(c.code)}" title="คลิกเพื่อก๊อปปี้และกรอกโค้ด ${escapeHtml(c.code)} (${escapeHtml(badgeText)})">
            <span class="gacha-code-chip-key">${escapeHtml(c.code)}</span>
            <span class="gacha-code-chip-meta">${escapeHtml(badgeText)}</span>
          </button>
        `;
      })
      .join("");

    let dynamicFieldsHtml = "";
    if (codeDrawerType === "stardust") {
      dynamicFieldsHtml = `
        <div class="field-group">
          <label class="field-label" for="gacha-cc-amount">จำนวนเศษดาว (✧)</label>
          <input type="number" id="gacha-cc-amount" class="field-input" min="1" max="99999" value="500" />
        </div>
      `;
    } else if (codeDrawerType === "tokens") {
      dynamicFieldsHtml = `
        <div class="field-group">
          <label class="field-label" for="gacha-cc-amount">จำนวนเหรียญสุ่ม (✦)</label>
          <input type="number" id="gacha-cc-amount" class="field-input" min="1" max="999" value="10" />
        </div>
      `;
    } else if (codeDrawerType === "pity") {
      dynamicFieldsHtml = `
        <div class="field-group">
          <label class="field-label" for="gacha-cc-amount">ลดระยะ Pity ลง (1–9)</label>
          <input type="number" id="gacha-cc-amount" class="field-input" min="1" max="9" value="5" />
        </div>
      `;
    } else if (codeDrawerType === "card") {
      dynamicFieldsHtml = `
        <div class="gacha-code-grid-2">
          <div class="field-group">
            <label class="field-label" for="gacha-cc-rarity">ระดับการ์ด</label>
            <select id="gacha-cc-rarity" class="field-input">
              <option value="SSR">SSR (หายากสุด)</option>
              <option value="SR">SR</option>
              <option value="R" selected>R</option>
              <option value="N">N</option>
            </select>
          </div>
          <div class="field-group">
            <label class="field-label" for="gacha-cc-card-dust">แถมเศษดาว (✧)</label>
            <input type="number" id="gacha-cc-card-dust" class="field-input" min="0" max="99999" value="50" />
          </div>
        </div>
      `;
    } else if (codeDrawerType === "bundle") {
      dynamicFieldsHtml = `
        <div class="gacha-code-grid-2">
          <div class="field-group">
            <label class="field-label" for="gacha-cc-bundle-dust">เศษดาว (✧)</label>
            <input type="number" id="gacha-cc-bundle-dust" class="field-input" min="0" max="99999" value="200" />
          </div>
          <div class="field-group">
            <label class="field-label" for="gacha-cc-bundle-tokens">เหรียญสุ่ม (✦)</label>
            <input type="number" id="gacha-cc-bundle-tokens" class="field-input" min="0" max="999" value="5" />
          </div>
        </div>
      `;
    }

    const customListHtml = state.customCodes.length
      ? state.customCodes
          .map((c) => {
            const used = state.redeemedCodes[c.code] || 0;
            const expired = isCodeExpired(c);
            const usageTxt = c.maxUses === 0 ? `ใช้แล้ว ${used} (ไม่จำกัด)` : `ใช้แล้ว ${used}/${c.maxUses}`;
            const expTxt = c.expiresAt ? (expired ? `· หมดอายุ ${c.expiresAt}` : `· ถึง ${c.expiresAt}`) : "";
            return `
              <li class="gacha-custom-code-item">
                <div style="min-width:0;flex:1;">
                  <div class="gacha-custom-code-head">
                    <strong>${escapeHtml(c.code)}</strong>
                    <span class="quiet-meta">${escapeHtml(usageTxt)} ${escapeHtml(expTxt)}</span>
                  </div>
                  <div class="quiet-meta">${escapeHtml(formatCodeRewardLabel(c))}</div>
                </div>
                <div class="gacha-custom-code-actions">
                  ${used > 0 ? `<button type="button" class="text-btn" data-reset-code="${escapeHtml(c.code)}">รีเซ็ต</button>` : ""}
                  <button type="button" class="text-btn" style="color:var(--accent-rose);" data-del-code="${escapeHtml(c.code)}">ลบ</button>
                </div>
              </li>
            `;
          })
          .join("")
      : `<li class="quiet-meta" style="padding:6px 0;">ยังไม่มีโค้ดที่สร้างเอง ลองสร้างโค้ดใหม่ด้านบนได้เลย!</li>`;

    const hasAnyRedeemed = Object.keys(state.redeemedCodes || {}).length > 0;
    const drawerHtml = isCodeDrawerOpen
      ? `
        <div class="gacha-code-drawer">
          <div class="gacha-code-drawer-head">
            <strong>⚙ สร้าง &amp; จัดการโค้ดรางวัล</strong>
            ${hasAnyRedeemed ? `<button type="button" class="text-btn" id="gacha-reset-all-codes">↺ รีเซ็ตสิทธิ์ทั้งหมด</button>` : ""}
          </div>
          <form id="gacha-create-code-form" class="gacha-code-form">
            <div class="gacha-code-grid-2">
              <div class="field-group">
                <label class="field-label" for="gacha-cc-code">รหัสโค้ด</label>
                <input type="text" id="gacha-cc-code" class="field-input" placeholder="เช่น MYGIFT200" maxlength="24" required />
              </div>
              <div class="field-group">
                <label class="field-label" for="gacha-cc-type">ประเภทรางวัล</label>
                <select id="gacha-cc-type" class="field-input">
                  <option value="stardust" ${codeDrawerType === "stardust" ? "selected" : ""}>✧ เศษดาว (Star Dust)</option>
                  <option value="tokens" ${codeDrawerType === "tokens" ? "selected" : ""}>✦ เหรียญสุ่ม (Tokens)</option>
                  <option value="card" ${codeDrawerType === "card" ? "selected" : ""}>🃏 การ์ดในตู้ (Card)</option>
                  <option value="pity" ${codeDrawerType === "pity" ? "selected" : ""}>🎯 ลดการันตี (Pity)</option>
                  <option value="bundle" ${codeDrawerType === "bundle" ? "selected" : ""}>🎁 แพ็กผสม (Bundle)</option>
                </select>
              </div>
            </div>
            ${dynamicFieldsHtml}
            <div class="gacha-code-grid-2">
              <div class="field-group">
                <label class="field-label" for="gacha-cc-limit">สิทธิ์ต่อบัญชี</label>
                <select id="gacha-cc-limit" class="field-input">
                  <option value="1" selected>1 ครั้ง / บัญชี</option>
                  <option value="0">ไม่จำกัดครั้ง</option>
                </select>
              </div>
              <div class="field-group">
                <label class="field-label" for="gacha-cc-expires">วันหมดอายุ (ไม่บังคับ)</label>
                <input type="date" id="gacha-cc-expires" class="field-input" />
              </div>
            </div>
            <button type="submit" class="btn-pill btn-gacha-lime btn-sm btn-full">✨ สร้างโค้ดใหม่</button>
          </form>

          <div class="gacha-custom-code-wrap">
            <div class="quiet-meta" style="margin-bottom:6px;">โค้ดที่สร้างเอง (${state.customCodes.length})</div>
            <ul class="gacha-custom-code-list">${customListHtml}</ul>
          </div>
        </div>
      `
      : "";

    const redeemHistHtml = state.redeemHistory.length
      ? `
        <div class="gacha-redeem-history-wrap">
          <div class="quiet-meta" style="margin-bottom:6px;">ประวัติการรับโค้ดล่าสุด (${state.redeemHistory.length})</div>
          <ul class="gacha-redeem-history">
            ${state.redeemHistory
              .slice(0, 5)
              .map((h) => {
                const t = h.redeemedAt
                  ? new Date(h.redeemedAt).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" })
                  : "";
                return `
                  <li class="gacha-redeem-history-item">
                    <span class="gacha-redeem-code-tag">${escapeHtml(h.code)}</span>
                    <span class="gacha-redeem-summary">${escapeHtml(h.summary)}</span>
                    ${t ? `<span class="quiet-meta">${escapeHtml(t)}</span>` : ""}
                  </li>
                `;
              })
              .join("")}
          </ul>
        </div>
      `
      : "";

    const allowCodeManage = canAccessAdminTools();
    const effectiveDrawerHtml = allowCodeManage ? drawerHtml : "";

    return `
      <div class="meal-subpanel gacha-redeem-box" style="margin-top:18px;">
        <div class="subpanel-head">
          <h3>🎁 กรอกโค้ดรับรางวัล</h3>
          ${
            allowCodeManage
              ? `<button type="button" class="text-btn" id="gacha-toggle-code-drawer">
                  ${isCodeDrawerOpen ? "✕ ปิดจัดการโค้ด" : "⚙ จัดการโค้ด"}
                </button>`
              : ""
          }
        </div>
        <form id="gacha-redeem-form" class="gacha-redeem-form">
          <input
            type="text"
            id="gacha-redeem-input"
            class="field-input"
            placeholder="กรอกโค้ด เช่น STAR500"
            autocomplete="off"
            aria-label="รหัสโค้ดรับรางวัล"
          />
          <button type="submit" class="btn-pill btn-gacha-violet btn-sm">รับรางวัล</button>
        </form>
        <div class="gacha-code-chips-head">
          <span class="quiet-meta">โค้ดพร้อมใช้งาน (คลิกเพื่อก๊อปปี้/กรอก):</span>
        </div>
        <div class="gacha-code-chips">
          ${chipsHtml}
        </div>
        ${effectiveDrawerHtml}
        ${redeemHistHtml}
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
    const rarityRank = { SSR: 4, SR: 3, R: 2, N: 1 };

    let filtered = state.cards.filter((c) => {
      const rOk = albumFilter === "ALL" || c.rarity === albumFilter;
      const sOk = albumSetFilter === "ALL" || (c.set || "Custom") === albumSetFilter;
      const owned = (state.owned[c.id] || 0) > 0;
      const stOk = albumStatusFilter === "ALL" || (albumStatusFilter === "OWNED" ? owned : !owned);
      return rOk && sOk && stOk;
    });

    if (albumSort === "rarity") {
      filtered = [...filtered].sort((a, b) => (rarityRank[b.rarity] || 0) - (rarityRank[a.rarity] || 0));
    } else if (albumSort === "owned") {
      filtered = [...filtered].sort((a, b) => (state.owned[b.id] || 0) - (state.owned[a.id] || 0));
    } else if (albumSort === "name") {
      filtered = [...filtered].sort((a, b) => String(a.name).localeCompare(String(b.name)));
    }

    const busyCardIds = getBusyExpeditionCardIds();
    const cardsHtml = filtered.length
      ? filtered
          .map((card) => {
            const count = state.owned[card.id] || 0;
            const owned = count > 0;
            const isFav = state.showcase.includes(card.id);
            const onExp = busyCardIds.has(card.id);
            const rLower = card.rarity.toLowerCase();
            const craftCost = RARITY_META[card.rarity]?.dustCraft || 60;
            const recycleVal = RARITY_META[card.rarity]?.dustRecycle || 10;

            return `
              <article class="gacha-album-card rarity-${rLower} ${owned ? "is-owned" : "is-unowned"} ${onExp ? "is-on-expedition" : ""}">
                <div class="gacha-card-click" ${owned ? `data-gacha-preview="${escapeHtml(card.id)}" title="คลิกเพื่อดูเต็มใบ"` : ""}>
                  ${renderCardArtHtml(card, !owned, true)}
                  ${owned && count > 1 ? `<span class="gacha-dup-badge">×${count}</span>` : ""}
                  ${owned && isFav ? `<span class="gacha-fav-badge" title="แปะโชว์หน้า Home & Chat">★</span>` : ""}
                  ${owned && onExp ? `<span class="gacha-exp-badge" title="การ์ดใบนี้กำลังทำภารกิจอยู่">🧭 On Expedition</span>` : ""}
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
                              ? onExp
                                ? `<button type="button" class="btn-pill btn-ghost btn-sm" disabled title="ล็อกไว้ระหว่างทำภารกิจ" style="padding:4px 8px;font-size:0.72rem;opacity:0.6;">🔒 ติดภารกิจ</button>`
                                : `<button type="button" class="btn-pill btn-ghost btn-sm" data-gacha-recycle="${escapeHtml(card.id)}" title="ย่อยใบซ้ำ +${recycleVal}✧" style="padding:4px 8px;font-size:0.72rem;">ย่อย +${recycleVal}✧</button>`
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
            <select id="gacha-album-sort" class="pill-select" style="width:auto;padding:6px 12px;font-size:0.8rem;" aria-label="จัดเรียงการ์ด">
              <option value="default" ${albumSort === "default" ? "selected" : ""}>เรียง: ค่าเริ่มต้น</option>
              <option value="rarity" ${albumSort === "rarity" ? "selected" : ""}>เรียง: หายากสุด (SSR→N)</option>
              <option value="owned" ${albumSort === "owned" ? "selected" : ""}>เรียง: ใบซ้ำมากสุด</option>
              <option value="name" ${albumSort === "name" ? "selected" : ""}>เรียง: ชื่อ A-Z</option>
            </select>
            <button type="button" class="btn-pill ${dupCount > 0 ? "btn-gacha-peach" : "btn-ghost"} btn-sm" id="gacha-recycle-all-btn" ${dupCount > 0 ? "" : "disabled"}>
              ✧ ย่อยใบซ้ำทั้งหมด (${dupCount} ใบ)
            </button>
          </div>
        </div>

        <div class="progress-bar-track" style="margin:14px 0;">
          <div class="progress-fill gacha-progress-fill" style="width:${pct}%;"></div>
        </div>

        <div class="gacha-filter-bars">
          <div class="gacha-filter-row" role="group" aria-label="กรองสถานะ">
            ${[
              ["ALL", "ทั้งหมด"],
              ["OWNED", "ได้แล้ว"],
              ["MISSING", "ยังขาด"]
            ]
              .map(([k, lbl]) => `<button type="button" class="pill-chip ${albumStatusFilter === k ? "is-active" : ""}" data-album-status="${k}">${lbl}</button>`)
              .join("")}
          </div>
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

  /* ==================== SUBTAB 2.5: CARD EXPEDITION, POWER & STAGE PROGRESSION ==================== */
  function renderExpeditionPanel() {
    const now = Date.now();
    const busyIds = getBusyExpeditionCardIds();
    selectedExpeditionTeam = selectedExpeditionTeam.filter(
      (id) => (state.owned[id] || 0) > 0 && !busyIds.has(id)
    );

    const activeMissionIds = new Set((state.activeExpeditions || []).filter((e) => e.kind !== "stage").map((e) => e.missionId));
    const activeStageIds = new Set((state.activeExpeditions || []).filter((e) => e.kind === "stage").map((e) => e.stageId));

    const selectedMission =
      EXPEDITION_MISSIONS.find((m) => m.id === selectedExpeditionMissionId) || EXPEDITION_MISSIONS[0];
    const isSelectedMissionRunning = activeMissionIds.has(selectedMission.id);

    const selectedStage =
      EXPEDITION_STAGES.find((s) => s.id === selectedStageId) || EXPEDITION_STAGES[0];
    const isSelectedStageUnlocked = isStageUnlocked(selectedStage);
    const isSelectedStageRunning = activeStageIds.has(selectedStage.id);
    const isSelectedStageFirstClear = (state.stageClearStats[selectedStage.id] || 0) === 0;

    const teamPowerInfo = calculateTeamPower(selectedExpeditionTeam);
    const synergy = calculateExpeditionSynergy(selectedExpeditionTeam);
    const readiness = evaluateStageReadiness(selectedStage, teamPowerInfo.totalPower);

    const previewMissionDust = Math.round(selectedMission.baseDust * (1 + synergy.totalPct / 100));
    const previewStageDust = Math.round(
      selectedStage.baseDust * readiness.rewardMult * (1 + synergy.totalPct / 100)
    );

    // Animated Reward Claim Summary Banner
    const rewardBannerHtml = lastExpeditionReward
      ? `
        <article class="bento-card gacha-exp-reward-banner ${lastExpeditionReward.failed ? "is-failed" : ""}">
          <div class="gacha-exp-reward-left">
            <span class="gacha-exp-reward-icon">${escapeHtml(lastExpeditionReward.missionIcon || "🎁")}</span>
            <div>
              <div class="quiet-meta">
                ${lastExpeditionReward.failed ? "💫 พลังทีมยังไม่ถึงเกณฑ์" : "✨ ภารกิจสำเร็จ"} · ${escapeHtml(lastExpeditionReward.missionName)}
              </div>
              <div class="gacha-exp-reward-nums">
                ${lastExpeditionReward.firstClear ? `<span class="gacha-exp-reward-pill is-firstclear">🎉 FIRST CLEAR!</span>` : ""}
                ${lastExpeditionReward.unlockedNextStage ? `<span class="gacha-exp-reward-pill is-unlock">🔓 ปลดล็อกด่าน ${lastExpeditionReward.unlockedNextStage}!</span>` : ""}
                <span class="gacha-exp-reward-pill is-dust">+${lastExpeditionReward.dust} เศษดาว ✧</span>
                ${lastExpeditionReward.tokens > 0 ? `<span class="gacha-exp-reward-pill is-token">+${lastExpeditionReward.tokens} เหรียญ ✦</span>` : ""}
                ${lastExpeditionReward.pityReduced > 0 ? `<span class="gacha-exp-reward-pill is-pity">ลด Pity -${lastExpeditionReward.pityReduced}</span>` : ""}
                ${lastExpeditionReward.synergyPct > 0 && !lastExpeditionReward.failed ? `<span class="gacha-exp-reward-pill is-syn">Synergy +${lastExpeditionReward.synergyPct}%</span>` : ""}
                ${lastExpeditionReward.bonusDustHit ? `<span class="gacha-exp-reward-pill is-bonus">โบนัส +50 ✧ ติด!</span>` : ""}
                ${lastExpeditionReward.bonusTokenHit ? `<span class="gacha-exp-reward-pill is-bonus">ดรอปเหรียญพิเศษ!</span>` : ""}
              </div>
            </div>
          </div>
          <button type="button" class="text-btn" id="gacha-exp-dismiss-reward">✕ ปิด</button>
        </article>
      `
      : "";

    // Active Expeditions List (supports both Stage & Timed Missions)
    const activeListHtml = (state.activeExpeditions || []).length
      ? state.activeExpeditions
          .map((exp) => {
            const isStage = exp.kind === "stage";
            const stage = isStage ? (EXPEDITION_STAGES.find((s) => s.id === exp.stageId) || EXPEDITION_STAGES[0]) : null;
            const mission = !isStage ? (EXPEDITION_MISSIONS.find((m) => m.id === exp.missionId) || EXPEDITION_MISSIONS[0]) : null;

            const titleText = isStage
              ? `ด่าน ${stage.number}: ${stage.name}`
              : `${mission.name} (${mission.durationLabel})`;
            const iconText = isStage ? stage.icon : mission.icon;
            const total = Math.max(1, exp.endTime - exp.startTime);
            const remaining = Math.max(0, exp.endTime - now);
            const isDone = remaining <= 0;
            const pct = Math.min(100, Math.max(0, Math.round(((total - remaining) / total) * 100)));
            const expSynergy = calculateExpeditionSynergy(exp.cardIds);
            const expPower = exp.teamPower || calculateTeamPower(exp.cardIds).totalPower;
            const metaLine = isStage
              ? `พลังทีม ⚡${expPower.toLocaleString()} / ${stage.recommendedPower.toLocaleString()} · โอกาสสำเร็จ ${exp.successChance || 100}%${expSynergy.totalPct > 0 ? ` · Synergy +${expSynergy.totalPct}%` : ""}`
              : `${mission.rewardText} · พลังทีม ⚡${expPower.toLocaleString()}${expSynergy.totalPct > 0 ? ` · Synergy +${expSynergy.totalPct}%` : ""}`;

            const teamHtml = exp.cardIds
              .map((id) => {
                const c = state.cards.find((x) => x.id === id);
                if (!c) return "";
                return `
                  <div class="gacha-exp-team-chip rarity-${c.rarity.toLowerCase()}">
                    <img src="${escapeHtml(c.image || "")}" alt="${escapeHtml(c.name)}" loading="lazy" decoding="async" onerror="this.style.display='none';" />
                    <span>${escapeHtml(c.name.split("—")[0].trim())}</span>
                    <span class="gacha-rarity-chip rarity-${c.rarity.toLowerCase()}">${escapeHtml(c.rarity)}</span>
                  </div>
                `;
              })
              .join("");

            return `
              <div class="gacha-exp-active-card ${isDone ? "is-ready" : ""}">
                <div class="gacha-exp-active-head">
                  <div class="gacha-exp-title-row">
                    <span class="gacha-exp-icon">${iconText}</span>
                    <div>
                      <strong>${escapeHtml(titleText)}</strong>
                      <div class="quiet-meta">${escapeHtml(metaLine)}</div>
                    </div>
                  </div>
                  <span class="gacha-exp-timer-pill ${isDone ? "is-ready" : ""}" data-exp-timer="${escapeHtml(exp.id)}" data-exp-state="${isDone ? "done" : "running"}">
                    ${isDone ? "✓ พร้อมรับรางวัล!" : formatDurationHMS(remaining)}
                  </span>
                </div>

                <div class="progress-bar-track" style="margin:10px 0;">
                  <div class="progress-fill gacha-progress-fill" data-exp-progress="${escapeHtml(exp.id)}" style="width:${pct}%;"></div>
                </div>

                <div class="gacha-exp-active-foot">
                  <div class="gacha-exp-team-row">${teamHtml}</div>
                  <div class="gacha-exp-active-actions">
                    ${
                      isDone
                        ? `<button type="button" class="btn-pill btn-gacha-lime btn-sm" data-exp-claim="${escapeHtml(exp.id)}">🎁 รับรางวัล (Claim Reward)</button>`
                        : `<button type="button" class="btn-pill btn-ghost btn-sm" data-exp-speedup="${escapeHtml(exp.id)}" title="ใช้ ${EXPEDITION_SPEEDUP_COST} เศษดาวเพื่อจบภารกิจทันที">⚡ เร่งเวลา (${EXPEDITION_SPEEDUP_COST} ✧)</button>`
                    }
                  </div>
                </div>
              </div>
            `;
          })
          .join("")
      : `<div class="empty-state" style="padding:16px;">ยังไม่มีทีมที่กำลังลุยด่าน/ทำภารกิจ เลือกด่านและจัดทีม 1–3 ใบด้านล่างเพื่อเริ่มได้เลย!</div>`;

    // Stage Progression Cards (Stage 1 - 8)
    const stagesHtml = EXPEDITION_STAGES.map((st) => {
      const unlocked = isStageUnlocked(st);
      const clearCount = state.stageClearStats[st.id] || 0;
      const cleared = clearCount > 0 || st.number <= state.highestClearedStage;
      const running = activeStageIds.has(st.id);
      const selected = selectedStageId === st.id;
      return `
        <button
          type="button"
          class="gacha-stage-card ${selected ? "is-selected" : ""} ${cleared ? "is-cleared" : ""} ${!unlocked ? "is-locked" : ""} ${running ? "is-running" : ""}"
          data-exp-select-stage="${escapeHtml(st.id)}"
          ${!unlocked ? "disabled" : ""}
        >
          <div class="gacha-stage-top">
            <span class="gacha-stage-num">STAGE ${st.number}</span>
            <span class="gacha-stage-power">⚡ ${st.recommendedPower.toLocaleString()}</span>
          </div>
          <div class="gacha-stage-title-row">
            <span class="gacha-stage-icon">${unlocked ? st.icon : "🔒"}</span>
            <div style="min-width:0;">
              <strong class="gacha-stage-name">${escapeHtml(st.name)}</strong>
              <div class="quiet-meta">${escapeHtml(st.theme)} · ${escapeHtml(st.durationLabel)}</div>
            </div>
          </div>
          <div class="gacha-stage-rewards">
            <span>ฟาร์ม: +${st.baseDust}✧${st.baseTokens > 0 ? ` · +${st.baseTokens}✦` : ""}${st.pityReduce > 0 ? ` · Pity-${st.pityReduce}` : ""}</span>
          </div>
          <div class="gacha-stage-status">
            ${
              !unlocked
                ? `<span class="gacha-stage-pill is-locked">🔒 ผ่านด่าน ${st.number - 1} ก่อน</span>`
                : running
                  ? `<span class="gacha-stage-pill is-running">🧭 กำลังลุยด่าน</span>`
                  : cleared
                    ? `<span class="gacha-stage-pill is-cleared">✓ ผ่านแล้ว (×${Math.max(1, clearCount)}) · ฟาร์มซ้ำได้</span>`
                    : `<span class="gacha-stage-pill is-first">🎁 First Clear: +${st.firstClearTokens}✦ +${st.firstClearDust}✧</span>`
            }
          </div>
        </button>
      `;
    }).join("");

    // Timed Mission Cards (3 tiers)
    const missionsHtml = EXPEDITION_MISSIONS.map((m) => {
      const running = activeMissionIds.has(m.id);
      const selected = selectedExpeditionMissionId === m.id;
      return `
        <button type="button" class="gacha-exp-mission-card tone-${m.tone} ${selected ? "is-selected" : ""} ${running ? "is-running" : ""}" data-exp-select-mission="${escapeHtml(m.id)}">
          <div class="gacha-exp-mission-top">
            <span class="gacha-exp-icon">${m.icon}</span>
            <span class="count-pill">${escapeHtml(m.durationLabel)}</span>
          </div>
          <strong class="gacha-exp-mission-name">${escapeHtml(m.name)}</strong>
          <p class="gacha-exp-mission-reward">${escapeHtml(m.rewardText)}</p>
          ${running ? `<span class="gacha-exp-running-tag">🧭 กำลังดำเนินการ</span>` : ""}
        </button>
      `;
    }).join("");

    // Owned Cards Picker sorted by Card Power descending
    const ownedCards = state.cards
      .filter((c) => (state.owned[c.id] || 0) > 0)
      .sort((a, b) => getCardPower(b).total - getCardPower(a).total);

    const pickerHtml = ownedCards.length
      ? ownedCards
          .map((card) => {
            const isPicked = selectedExpeditionTeam.includes(card.id);
            const isBusy = busyIds.has(card.id);
            const rLower = card.rarity.toLowerCase();
            const cp = getCardPower(card);
            return `
              <button
                type="button"
                class="gacha-exp-pick-card rarity-${rLower} ${isPicked ? "is-picked" : ""} ${isBusy ? "is-busy" : ""}"
                data-exp-toggle-card="${escapeHtml(card.id)}"
                ${isBusy ? "disabled" : ""}
              >
                <div class="gacha-exp-pick-thumb">
                  <img src="${escapeHtml(card.image || "")}" alt="${escapeHtml(card.name)}" loading="lazy" decoding="async" onerror="this.style.display='none';" />
                  <span class="gacha-rarity-chip rarity-${rLower}">${escapeHtml(card.rarity)}</span>
                  <span class="gacha-power-badge">⚡${cp.total}</span>
                  ${isPicked ? `<span class="gacha-exp-picked-check">✓</span>` : ""}
                  ${isBusy ? `<span class="gacha-exp-busy-tag">On Expedition</span>` : ""}
                </div>
                <div class="gacha-exp-pick-info">
                  <div class="gacha-exp-pick-name">${escapeHtml(card.name)}</div>
                  <div class="quiet-meta">เซ็ต ${escapeHtml(card.set || "Custom")}${cp.level > 1 ? ` · Lv.${cp.level}` : ""}</div>
                </div>
              </button>
            `;
          })
          .join("")
      : `<div class="empty-state" style="grid-column:1/-1;">ยังไม่มีการ์ดในสมุดสะสม ลองไปสุ่มการ์ดในแท็บ "ตู้สุ่ม" ก่อนนะ!</div>`;

    const synergyParts = [];
    if (synergy.ssrCount > 0) synergyParts.push(`SSR ×${synergy.ssrCount} (+${synergy.ssrCount * 30}%)`);
    if (synergy.srCount > 0) synergyParts.push(`SR ×${synergy.srCount} (+${synergy.srCount * 15}%)`);
    if (synergy.sameSet) synergyParts.push(`เซ็ต ${synergy.setName} ครบ 3 ใบ (+20%)`);
    const synergyDetailText = synergyParts.length
      ? `โบนัสรางวัล: ${synergyParts.join(" · ")} (รวม +${synergy.totalPct}%)`
      : "ใส่การ์ด SR (+15%), SSR (+30%) หรือเซ็ตเดียวกัน (+10%/+20% Power) เพื่อเพิ่มพลังและรางวัล!";

    // Readiness / Warning Box for Stage mode
    let stageReadinessHtml = "";
    if (expeditionMode === "stage") {
      if (selectedExpeditionTeam.length === 0) {
        stageReadinessHtml = `
          <div class="gacha-stage-readiness is-neutral">
            <span>🎯 ด่าน ${selectedStage.number}: <strong>${escapeHtml(selectedStage.name)}</strong> — แนะนำพลัง <strong>⚡${selectedStage.recommendedPower.toLocaleString()}</strong> (เลือกการ์ด 1–3 ใบด้านล่างเพื่อคำนวณพลังทีม)</span>
          </div>
        `;
      } else if (readiness.isUnderpowered) {
        const extraTimePct = Math.round((readiness.durationMult - 1) * 100);
        const rewPct = Math.round(readiness.rewardMult * 100);
        stageReadinessHtml = `
          <div class="gacha-stage-readiness is-warn">
            <span>⚠️ <strong>พลังทีมต่ำกว่าเกณฑ์</strong> (⚡${teamPowerInfo.totalPower.toLocaleString()} / ⚡${selectedStage.recommendedPower.toLocaleString()}) — ส่งลุยได้แต่โอกาสสำเร็จ <strong>${readiness.successChance}%</strong> · ใช้เวลานานขึ้น <strong>+${extraTimePct}%</strong> (${formatDurationHMS(readiness.effectiveDurationMs)}) · รางวัลฟาร์มเหลือ <strong>${rewPct}%</strong></span>
          </div>
        `;
      } else {
        stageReadinessHtml = `
          <div class="gacha-stage-readiness is-optimal">
            <span>✓ <strong>พลังทีมถึงเกณฑ์!</strong> (⚡${teamPowerInfo.totalPower.toLocaleString()} / ⚡${selectedStage.recommendedPower.toLocaleString()}) · โอกาสสำเร็จ <strong>100%</strong> · รางวัลเต็ม <strong>+${previewStageDust} ✧</strong>${selectedStage.baseTokens > 0 ? ` · +${selectedStage.baseTokens} ✦` : ""}${isSelectedStageFirstClear ? ` (+โบนัส First Clear +${selectedStage.firstClearTokens}✦ +${selectedStage.firstClearDust}✧)` : ""}</span>
          </div>
        `;
      }
    }

    const canReuseLastTeam =
      (state.lastExpeditionTeam || []).length > 0 &&
      state.lastExpeditionTeam.some((id) => (state.owned[id] || 0) > 0 && !busyIds.has(id));

    return `
      ${rewardBannerHtml}

      <article class="bento-card" style="margin-bottom:20px;">
        <div class="card-header" style="margin-bottom:12px;">
          <div class="card-title-group">
            <span class="card-badge badge-violet">IDLE FARM · REAL-TIME</span>
            <h2 class="card-title">ภารกิจที่กำลังดำเนินการ (${(state.activeExpeditions || []).length}/3)</h2>
          </div>
          <div class="gacha-exp-wallet-mini">
            <span class="count-pill">🏆 ผ่านแล้ว ${state.highestClearedStage}/${EXPEDITION_STAGES.length} ด่าน</span>
            <span class="count-pill">✦ ${state.tokens}</span>
            <span class="count-pill">✧ ${state.stardust}</span>
          </div>
        </div>
        <div class="gacha-exp-active-list">${activeListHtml}</div>
      </article>

      <article class="bento-card">
        <div class="card-header" style="margin-bottom:14px;">
          <div class="card-title-group">
            <span class="card-badge badge-peach">EXPEDITION &amp; STAGE PROGRESSION</span>
            <h2 class="card-title">${expeditionMode === "stage" ? "ลุยด่านปลดล็อก (Stage 1–8)" : "ภารกิจเวลา (1 / 4 / 8 ชม.)"}</h2>
          </div>
          <div class="gacha-exp-mode-tabs" role="tablist" aria-label="โหมดส่งภารกิจ">
            <button type="button" class="pill-chip ${expeditionMode === "stage" ? "is-active" : ""}" data-exp-mode="stage">🏆 ลุยด่าน (1–8)</button>
            <button type="button" class="pill-chip ${expeditionMode === "mission" ? "is-active" : ""}" data-exp-mode="mission">⏱️ ภารกิจเวลา</button>
          </div>
        </div>

        ${
          expeditionMode === "stage"
            ? `<div class="gacha-stages-grid">${stagesHtml}</div>`
            : `<div class="gacha-exp-missions-grid">${missionsHtml}</div>`
        }

        <div class="gacha-exp-synergy-bar">
          <div class="gacha-team-power-summary">
            <span class="gacha-team-power-pill">⚡ พลังทีม: ${teamPowerInfo.totalPower.toLocaleString()}</span>
            ${
              teamPowerInfo.setPowerPct > 0
                ? `<span class="gacha-set-power-chip">✨ เซ็ต ${escapeHtml(teamPowerInfo.synergySet)} ×${teamPowerInfo.synergyCount} (+${teamPowerInfo.setPowerPct}% Power)</span>`
                : ""
            }
            <span class="quiet-meta">${escapeHtml(synergyDetailText)}</span>
          </div>
          ${
            expeditionMode === "mission"
              ? `<div class="gacha-exp-preview-reward">
                  <span>คาดว่าจะได้รับ: <strong>+${previewMissionDust} เศษดาว ✧</strong>${selectedMission.baseTokens > 0 ? ` · <strong>+${selectedMission.baseTokens} ✦</strong>` : ""}${selectedMission.pityReduce > 0 ? ` · <strong>Pity -${selectedMission.pityReduce}</strong>` : ""}</span>
                </div>`
              : ""
          }
        </div>

        ${stageReadinessHtml}

        <div class="gacha-exp-dispatch-row">
          ${
            expeditionMode === "stage"
              ? `
                <button
                  type="button"
                  class="btn-pill btn-gacha-violet"
                  id="gacha-exp-start-stage-btn"
                  ${!isSelectedStageUnlocked || isSelectedStageRunning || selectedExpeditionTeam.length < 1 ? "disabled" : ""}
                >
                  ${
                    isSelectedStageRunning
                      ? `🧭 กำลังลุยด่าน ${selectedStage.number} อยู่`
                      : `🏆 ส่งทีมลุยด่าน ${selectedStage.number}: ${escapeHtml(selectedStage.name)} (${selectedExpeditionTeam.length}/3)`
                  }
                </button>
              `
              : `
                <button
                  type="button"
                  class="btn-pill btn-gacha-violet"
                  id="gacha-exp-start-btn"
                  ${isSelectedMissionRunning || selectedExpeditionTeam.length < 1 ? "disabled" : ""}
                >
                  ${
                    isSelectedMissionRunning
                      ? `🧭 ภารกิจ "${escapeHtml(selectedMission.name)}" กำลังทำงานอยู่`
                      : `🧭 ส่งทีมทำภารกิจ "${escapeHtml(selectedMission.name)}" (${selectedExpeditionTeam.length}/3)`
                  }
                </button>
              `
          }
          <button type="button" class="btn-pill btn-gacha-lime btn-sm" id="gacha-exp-auto-team" ${ownedCards.length === 0 ? "disabled" : ""}>✨ จัดทีมพลังสูงสุด</button>
          ${canReuseLastTeam ? `<button type="button" class="btn-pill btn-ghost btn-sm" id="gacha-exp-last-team">↺ ทีมล่าสุด (⚡${(state.lastTeamPower || 0).toLocaleString()})</button>` : ""}
          ${selectedExpeditionTeam.length > 0 ? `<button type="button" class="btn-pill btn-ghost btn-sm" id="gacha-exp-clear-team">ล้างทีม</button>` : ""}
        </div>

        <div class="gacha-exp-picker-head">
          <span class="quiet-meta">เลือกการ์ดเข้าทีม (${ownedCards.length} ใบ · เรียงตามค่าพลัง ⚡ · การ์ดซ้ำช่วยเพิ่ม Lv &amp; Power)</span>
        </div>
        <div class="gacha-exp-picker-grid">${pickerHtml}</div>
      </article>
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
        const health = imageHealth[card.id];
        const healthBadge =
          health === "ok"
            ? `<span class="gacha-health-pill is-ok">✓ รูปปกติ</span>`
            : health === "broken"
              ? `<span class="gacha-health-pill is-broken">⚠ โหลดไม่ติด</span>`
              : "";
        return `
          <article class="bento-card gacha-manage-item">
            <div class="gacha-manage-row">
              <div class="gacha-manage-thumb">${renderCardArtHtml(card, false, false)}</div>
              <div class="gacha-manage-info">
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <span class="gacha-rarity-chip rarity-${rLower}">${escapeHtml(card.rarity)}</span>
                  <strong>${escapeHtml(card.name)}</strong>
                  ${healthBadge}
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
                    <option value="ธรรมดา" selected>ธรรมดา</option>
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
          <article class="bento-card gacha-manage-item" style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
            <div>
              <strong>คลังรูปการ์ดทั้งหมด (${state.cards.length} ใบ)</strong>
              <div class="quiet-meta" id="gacha-health-summary">${escapeHtml(imageHealthSummary || "กดปุ่มด้านขวาเพื่อตรวจสอบสถานะการโหลดรูปทุกใบ")}</div>
            </div>
            <button type="button" class="btn-pill btn-gacha-lime btn-sm" id="gacha-check-images-btn">🔍 ตรวจสอบสถานะรูปภาพ</button>
          </article>
          ${cardsListHtml}
        </div>
      </div>
    `;
  }

  async function runImageHealthCheck() {
    imageHealth = {};
    imageHealthSummary = `กำลังตรวจสอบรูปภาพ ${state.cards.length} ใบ...`;
    renderGachaView();

    let okCount = 0;
    let brokenCount = 0;
    await Promise.all(
      state.cards.map(
        (card) =>
          new Promise((resolve) => {
            if (!card.image) {
              imageHealth[card.id] = "broken";
              brokenCount += 1;
              resolve();
              return;
            }
            const img = new Image();
            const timer = setTimeout(() => {
              imageHealth[card.id] = "broken";
              brokenCount += 1;
              resolve();
            }, 6000);
            img.onload = () => {
              clearTimeout(timer);
              imageHealth[card.id] = "ok";
              okCount += 1;
              resolve();
            };
            img.onerror = () => {
              clearTimeout(timer);
              imageHealth[card.id] = "broken";
              brokenCount += 1;
              resolve();
            };
            img.src = card.image;
          })
      )
    );

    imageHealthSummary =
      brokenCount === 0
        ? `✓ ตรวจสอบครบ ${okCount}/${state.cards.length} ใบ — รูปพร้อมใช้งานทุกใบ!`
        : `พร้อมใช้งาน ${okCount} ใบ · โหลดไม่ติด ${brokenCount} ใบ (แสดงป้าย ⚠ ด้านล่าง)`;
    toast(imageHealthSummary, brokenCount === 0 ? "success" : "warn");
    renderGachaView();
  }

  function bindPackRipInteraction(root) {
    const seam = root.querySelector("#gacha-rip-seam");
    const pack = root.querySelector("#gacha-rip-pack");
    if (!seam || !pack) return;

    let dragging = false;
    let startX = 0;
    let ripped = false;

    const updateProgress = (clientX) => {
      if (ripped) return;
      const rect = seam.getBoundingClientRect();
      const dx = Math.max(0, clientX - Math.min(startX, rect.left + rect.width * 0.25));
      const pct = Math.min(100, Math.round((dx / Math.max(rect.width * 0.78, 80)) * 100));
      pack.style.setProperty("--rip", `${pct}%`);
      if (pct >= 68) {
        ripped = true;
        dragging = false;
        pack.classList.add("is-ripped");
        setTimeout(() => completeRipOpen(), 220);
      }
    };

    seam.addEventListener("pointerdown", (e) => {
      dragging = true;
      startX = e.clientX;
      seam.setPointerCapture?.(e.pointerId);
    });
    seam.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      updateProgress(e.clientX);
    });
    const endDrag = () => {
      if (!ripped) {
        dragging = false;
        pack.style.setProperty("--rip", "0%");
      }
    };
    seam.addEventListener("pointerup", endDrag);
    seam.addEventListener("pointercancel", endDrag);
  }

  function formatRelativeTime(ts) {
    const diffSec = Math.max(0, Math.floor((Date.now() - (ts || 0)) / 1000));
    if (diffSec < 60) return "เมื่อสักครู่";
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)} นาทีที่แล้ว`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} ชม.ที่แล้ว`;
    return `${Math.floor(diffSec / 86400)} วันที่แล้ว`;
  }

  function renderTradeCardMini(name, rarity, image, badgeText = "") {
    const rLower = String(rarity || "N").toLowerCase();
    return `
      <div class="gacha-trade-mini-card rarity-${rLower}">
        <div class="gacha-trade-mini-thumb">
          <img src="${escapeHtml(migrateCardImagePath(image || ""))}" alt="${escapeHtml(name || "")}" loading="lazy" decoding="async" onerror="this.style.display='none';" />
          <span class="gacha-rarity-chip rarity-${rLower}">${escapeHtml(rarity || "N")}</span>
          ${badgeText ? `<span class="gacha-trade-qty-chip">${escapeHtml(badgeText)}</span>` : ""}
        </div>
        <div class="gacha-trade-mini-name" title="${escapeHtml(name || "")}">${escapeHtml(name || "Card")}</div>
      </div>
    `;
  }

  function renderTradePanel() {
    const me = getTradeUser();
    if (!me) {
      return `
        <article class="bento-card gacha-trade-empty-card">
          <div class="gacha-trade-empty-ico">🤝</div>
          <h3>ระบบแลกการ์ดแบบเรียลไทม์ (Firebase)</h3>
          <p class="quiet-meta">
            กรุณาล็อกอินที่ปุ่ม <strong>Account</strong> มุมขวาบนก่อน เพื่อส่งข้อเสนอแลกการ์ดซ้ำและรับการ์ดจากเพื่อนแบบเรียลไทม์
          </p>
        </article>
      `;
    }

    const incomingOpen = liveTrades.filter((t) => t.status === "open" && t.fromUid !== me.uid);
    const myOpen = liveTrades.filter((t) => t.status === "open" && t.fromUid === me.uid);
    const recentHistory = liveTrades
      .filter((t) => t.status !== "open" && (t.fromUid === me.uid || t.acceptedByUid === me.uid))
      .slice(0, 10);

    // Owned cards available to offer (sort duplicates first, then rarity)
    const rarityRank = { SSR: 4, SR: 3, R: 2, N: 1 };
    const ownedList = state.cards
      .filter((c) => {
        const qty = state.owned[c.id] || 0;
        return tradeOfferOnlyDupes ? qty >= 2 : qty >= 1;
      })
      .sort((a, b) => {
        const qa = state.owned[a.id] || 0;
        const qb = state.owned[b.id] || 0;
        if ((qb >= 2) !== (qa >= 2)) return qb >= 2 ? 1 : -1;
        return (rarityRank[b.rarity] || 0) - (rarityRank[a.rarity] || 0);
      });

    // Cards available to request (prioritize missing cards, filter by search)
    const q = tradeWantSearch.trim().toLowerCase();
    const wantList = state.cards
      .filter((c) => c.id !== tradeOfferCardId)
      .filter((c) => {
        if (!q) return true;
        return (
          (c.name || "").toLowerCase().includes(q) ||
          (c.set || "").toLowerCase().includes(q) ||
          (c.rarity || "").toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const ma = (state.owned[a.id] || 0) === 0 ? 1 : 0;
        const mb = (state.owned[b.id] || 0) === 0 ? 1 : 0;
        if (mb !== ma) return mb - ma;
        return (rarityRank[b.rarity] || 0) - (rarityRank[a.rarity] || 0);
      })
      .slice(0, 48);

    const selectedOffer = state.cards.find((c) => c.id === tradeOfferCardId) || null;
    const selectedWant = state.cards.find((c) => c.id === tradeWantCardId) || null;
    const canSubmitTrade = !!(selectedOffer && selectedWant && (state.owned[selectedOffer.id] || 0) >= 1);

    const renderTradeRow = (t, mode) => {
      const isBusy = tradeBusyId === t.id;
      const myWantQty = state.owned[t.wantCardId] || 0;
      const canAccept = mode === "incoming" && myWantQty >= 1 && !isBusy;

      const statusLabel =
        t.status === "accepted"
          ? `✓ แลกสำเร็จกับ ${escapeHtml(t.fromUid === me.uid ? t.acceptedByName || "เพื่อน" : t.fromName)}`
          : t.status === "rejected"
            ? "✕ ถูกปฏิเสธ"
            : t.status === "cancelled"
              ? "↩️ ยกเลิกแล้ว"
              : "⏳ รอตอบรับ";

      return `
        <div class="gacha-trade-item is-${escapeHtml(t.status)}">
          <div class="gacha-trade-item-head">
            <div class="gacha-trade-who">
              <strong>${escapeHtml(t.fromUid === me.uid ? "คุณ" : t.fromName)}</strong>
              <span class="quiet-meta">· ${formatRelativeTime(t.createdAt)}</span>
            </div>
            <span class="gacha-trade-status-pill is-${escapeHtml(t.status)}">${statusLabel}</span>
          </div>

          <div class="gacha-trade-pair">
            <div class="gacha-trade-side">
              <div class="gacha-trade-side-label">${t.fromUid === me.uid ? "คุณให้" : "เขาให้คุณ"}</div>
              ${renderTradeCardMini(t.offerCardName, t.offerCardRarity, t.offerCardImage)}
            </div>
            <div class="gacha-trade-arrow" aria-hidden="true">⇄</div>
            <div class="gacha-trade-side">
              <div class="gacha-trade-side-label">
                ${t.fromUid === me.uid ? "คุณขอรับ" : "เขาขอจากคุณ"}
                ${mode === "incoming" ? `<span class="gacha-trade-own-tag ${myWantQty > 0 ? "has-card" : "no-card"}">${myWantQty > 0 ? `มี x${myWantQty}` : "ยังไม่มี"}</span>` : ""}
              </div>
              ${renderTradeCardMini(t.wantCardName, t.wantCardRarity, t.wantCardImage)}
            </div>
          </div>

          ${t.note ? `<div class="gacha-trade-note">💬 "${escapeHtml(t.note)}"</div>` : ""}

          ${mode === "incoming" ? `
            <div class="gacha-trade-item-actions">
              <button type="button" class="btn-pill btn-gacha-lime btn-sm" data-trade-accept="${escapeHtml(t.id)}" ${canAccept ? "" : "disabled"}>
                ${isBusy ? "กำลังแลก..." : myWantQty > 0 ? "🤝 ยอมรับแลกการ์ด" : "ยังไม่มีการ์ดที่เขาขอ"}
              </button>
              <button type="button" class="btn-pill btn-ghost btn-sm" data-trade-reject="${escapeHtml(t.id)}" ${isBusy ? "disabled" : ""}>
                ✕ ปฏิเสธ
              </button>
            </div>
          ` : mode === "mine" ? `
            <div class="gacha-trade-item-actions">
              <button type="button" class="btn-pill btn-ghost btn-sm" data-trade-cancel="${escapeHtml(t.id)}" ${isBusy ? "disabled" : ""}>
                ${isBusy ? "กำลังยกเลิก..." : "↩️ ยกเลิก & คืนการ์ด"}
              </button>
            </div>
          ` : ""}
        </div>
      `;
    };

    return `
      ${tradesSyncError ? `
        <div class="gacha-trade-error-banner">
          ⚠️ ยังเชื่อมต่อห้องแลกการ์ดไม่ได้ (<code>${escapeHtml(tradesSyncError)}</code>) — กรุณาอัปเดตกฎใน Firebase Console จากไฟล์ <code>database.rules.json</code> (เพิ่มโหนด <code>trades</code>)
        </div>
      ` : ""}

      <div class="gacha-trade-layout">
        <article class="bento-card gacha-trade-builder">
          <div class="card-header" style="margin-bottom:12px;">
            <div class="card-title-group">
              <span class="card-badge badge-violet">CREATE TRADE OFFER</span>
              <h2 class="card-title">🤝 สร้างข้อเสนอแลกการ์ด</h2>
            </div>
            <button type="button" class="pill-chip ${tradeOfferOnlyDupes ? "is-active" : ""}" id="gacha-trade-dupes-toggle">
              ${tradeOfferOnlyDupes ? "✓ เฉพาะการ์ดซ้ำ (x2+)" : "เฉพาะการ์ดซ้ำ (x2+)"}
            </button>
          </div>

          <div class="gacha-trade-preview-bar">
            <div class="gacha-trade-slot ${selectedOffer ? "is-filled" : ""}">
              <span class="gacha-trade-slot-label">1. การ์ดที่คุณจะให้</span>
              ${selectedOffer
                ? `<strong>${escapeHtml(selectedOffer.name)}</strong><small>${escapeHtml(selectedOffer.rarity)} · มี x${state.owned[selectedOffer.id] || 0}</small>`
                : `<span class="quiet-meta">เลือกจากการ์ดของคุณด้านล่าง</span>`
              }
            </div>
            <div class="gacha-trade-arrow" aria-hidden="true">⇄</div>
            <div class="gacha-trade-slot ${selectedWant ? "is-filled" : ""}">
              <span class="gacha-trade-slot-label">2. การ์ดที่คุณอยากได้</span>
              ${selectedWant
                ? `<strong>${escapeHtml(selectedWant.name)}</strong><small>${escapeHtml(selectedWant.rarity)} · ${(state.owned[selectedWant.id] || 0) === 0 ? "ยังไม่มี" : `มี x${state.owned[selectedWant.id]}`}</small>`
                : `<span class="quiet-meta">เลือกการ์ดเป้าหมายด้านล่าง</span>`
              }
            </div>
          </div>

          <form id="gacha-trade-form" class="gacha-trade-submit-row">
            <input type="text" id="gacha-trade-note" class="text-input" maxlength="100" placeholder="ข้อความถึงเพื่อน (ไม่บังคับ) เช่น ขอแลกใบนี้หน่อยน้า" />
            <button type="submit" class="btn-pill btn-gacha-violet" ${canSubmitTrade ? "" : "disabled"}>
              📨 ส่งข้อเสนอแลกการ์ด
            </button>
          </form>

          <div class="gacha-trade-pickers">
            <div class="gacha-trade-picker-col">
              <div class="gacha-trade-picker-head">
                <strong>การ์ดของคุณ (${ownedList.length})</strong>
                <span class="quiet-meta">คลิกเพื่อเลือกส่งให้</span>
              </div>
              <div class="gacha-trade-picker-grid">
                ${ownedList.length === 0
                  ? `<div class="quiet-meta" style="grid-column:1/-1;padding:16px;text-align:center;">${tradeOfferOnlyDupes ? "ยังไม่มีการ์ดซ้ำ (x2+) ลองปิดตัวกรองเพื่อดูการ์ดทั้งหมด" : "ยังไม่มีการ์ดในสมุด"}</div>`
                  : ownedList.map((c) => {
                      const qty = state.owned[c.id] || 0;
                      const picked = tradeOfferCardId === c.id;
                      return `
                        <button type="button" class="gacha-trade-pick-btn ${picked ? "is-picked" : ""}" data-trade-pick-offer="${escapeHtml(c.id)}">
                          ${renderTradeCardMini(c.name, c.rarity, c.image, `x${qty}`)}
                        </button>
                      `;
                    }).join("")
                }
              </div>
            </div>

            <div class="gacha-trade-picker-col">
              <div class="gacha-trade-picker-head">
                <strong>การ์ดที่อยากได้</strong>
                <input type="search" id="gacha-trade-want-search" class="text-input gacha-trade-search-input" value="${escapeHtml(tradeWantSearch)}" placeholder="ค้นหาชื่อ / เซ็ต / SSR..." />
              </div>
              <div class="gacha-trade-picker-grid">
                ${wantList.length === 0
                  ? `<div class="quiet-meta" style="grid-column:1/-1;padding:16px;text-align:center;">ไม่พบการ์ดที่ค้นหา</div>`
                  : wantList.map((c) => {
                      const qty = state.owned[c.id] || 0;
                      const picked = tradeWantCardId === c.id;
                      return `
                        <button type="button" class="gacha-trade-pick-btn ${picked ? "is-picked" : ""}" data-trade-pick-want="${escapeHtml(c.id)}">
                          ${renderTradeCardMini(c.name, c.rarity, c.image, qty === 0 ? "ยังไม่มี" : `x${qty}`)}
                        </button>
                      `;
                    }).join("")
                }
              </div>
            </div>
          </div>
        </article>

        <div class="gacha-trade-sidebar">
          <article class="bento-card">
            <div class="card-header" style="margin-bottom:10px;">
              <div class="card-title-group">
                <span class="card-badge badge-lime">INCOMING OFFERS</span>
                <h2 class="card-title">ข้อเสนอจากเพื่อน (${incomingOpen.length})</h2>
              </div>
            </div>
            <div class="gacha-trade-list">
              ${incomingOpen.length === 0
                ? `<div class="quiet-meta" style="padding:14px 0;text-align:center;">ยังไม่มีข้อเสนอแลกการ์ดจากเพื่อนในตอนนี้</div>`
                : incomingOpen.map((t) => renderTradeRow(t, "incoming")).join("")
              }
            </div>
          </article>

          <article class="bento-card">
            <div class="card-header" style="margin-bottom:10px;">
              <div class="card-title-group">
                <span class="card-badge badge-peach">MY ACTIVE OFFERS</span>
                <h2 class="card-title">ข้อเสนอของคุณ (${myOpen.length})</h2>
              </div>
            </div>
            <div class="gacha-trade-list">
              ${myOpen.length === 0
                ? `<div class="quiet-meta" style="padding:12px 0;text-align:center;">ยังไม่มีข้อเสนอที่รอตอบรับ</div>`
                : myOpen.map((t) => renderTradeRow(t, "mine")).join("")
              }
            </div>
          </article>

          ${recentHistory.length > 0 ? `
            <article class="bento-card">
              <div class="card-header" style="margin-bottom:10px;">
                <div class="card-title-group">
                  <span class="card-badge badge-sky">HISTORY</span>
                  <h2 class="card-title">ประวัติแลกการ์ดล่าสุด</h2>
                </div>
              </div>
              <div class="gacha-trade-list">
                ${recentHistory.map((t) => renderTradeRow(t, "history")).join("")}
              </div>
            </article>
          ` : ""}
        </div>
      </div>
    `;
  }

  /* ==================== REALTIME LEADERBOARD & PLAYER PROFILE ==================== */
  let leaderboardEntries = [];
  let leaderboardRef = null;
  let leaderboardHandler = null;
  let leaderboardSyncTimer = null;
  let leaderboardSortBy = "power";

  const LEADERBOARD_CATEGORIES = [
    { key: "power", label: "⚡ พลังทีมสูงสุด", unit: "Power", field: "topTeamPower" },
    { key: "cards", label: "🃏 การ์ดสะสม", unit: "ใบ", field: "uniqueCards" },
    { key: "ssr", label: "✨ การ์ด SSR", unit: "SSR", field: "ssrCount" },
    { key: "streak", label: "🔥 Login Streak", unit: "วัน", field: "loginStreak" },
    { key: "stars", label: "👑 การ์ด ★5", unit: "ใบ", field: "maxStarCount" }
  ];

  function buildMyLeaderboardEntry(user) {
    const ownedCards = state.cards.filter((c) => (state.owned[c.id] || 0) > 0);
    const sortedByPower = [...ownedCards].sort((a, b) => getCardPower(b).total - getCardPower(a).total);
    const top3Ids = sortedByPower.slice(0, 3).map((c) => c.id);
    const teamInfo = calculateTeamPower(top3Ids);

    const totalCards = Object.values(state.owned || {}).reduce((s, n) => s + Math.max(0, Number(n) || 0), 0);
    const ssrCount = ownedCards.filter((c) => c.rarity === "SSR").length;
    const maxStarCount = ownedCards.filter((c) => getCardStars(c.id) >= 5).length;
    const totalStarUpgrades = ownedCards.reduce((s, c) => s + Math.max(0, getCardStars(c.id) - 1), 0);
    const streakInfo = getDailyStreakInfo();

    const showcaseIds = (state.showcase && state.showcase.length > 0 ? state.showcase : top3Ids).slice(0, 3);
    const showcaseCards = showcaseIds
      .map((id) => state.cards.find((c) => c.id === id))
      .filter(Boolean)
      .map((c) => ({
        id: c.id,
        name: c.name,
        subtitle: c.subtitle || "",
        rarity: c.rarity,
        set: c.set || "ธรรมดา",
        image: c.image || "",
        stars: getCardStars(c.id),
        power: getCardPower(c).total
      }));

    const displayName = user
      ? user.displayName || (user.email ? user.email.split("@")[0] : "Guest")
      : "คุณ (Local)";

    return {
      uid: user ? user.uid : "local",
      displayName,
      equippedBadge: state.equippedBadge || "",
      topTeamPower: teamInfo.totalPower || 0,
      uniqueCards: ownedCards.length,
      totalCards,
      ssrCount,
      maxStarCount,
      totalStarUpgrades,
      loginStreak: streakInfo.streak || 0,
      highestStage: state.highestClearedStage || 0,
      showcaseCards,
      updatedAt: Date.now()
    };
  }

  function scheduleLeaderboardSync() {
    if (leaderboardSyncTimer) clearTimeout(leaderboardSyncTimer);
    leaderboardSyncTimer = setTimeout(() => {
      syncLeaderboardNow();
    }, 1500);
  }

  async function syncLeaderboardNow() {
    if (!FB || !FB.db) return;
    const user = FB.getCurrentUser ? FB.getCurrentUser() : null;
    if (!user) return;
    try {
      const entry = buildMyLeaderboardEntry(user);
      await FB.db.ref(`leaderboard/${user.uid}`).set(entry);
    } catch {
      // silent if offline or rules not ready
    }
  }

  function detachLeaderboardListener() {
    if (leaderboardRef && leaderboardHandler) {
      try {
        leaderboardRef.off("value", leaderboardHandler);
      } catch {
        // ignore
      }
    }
    leaderboardRef = null;
    leaderboardHandler = null;
  }

  function attachLeaderboardListener(user) {
    detachLeaderboardListener();
    if (!FB || !FB.db || !user) {
      leaderboardEntries = [];
      return;
    }
    syncLeaderboardNow();
    leaderboardRef = FB.db.ref("leaderboard");
    leaderboardHandler = (snap) => {
      const raw = snap.val() || {};
      leaderboardEntries = Object.values(raw).filter((e) => e && e.uid);
      if (activeSubtab === "leaderboard" && document.getElementById("view-gacha")?.classList.contains("is-active")) {
        renderGachaView();
      }
    };
    leaderboardRef.on("value", leaderboardHandler);
  }

  function openPlayerProfileModal(entry) {
    const modal = document.getElementById("gacha-card-modal");
    if (!modal || !entry) return;

    const showcaseList = Array.isArray(entry.showcaseCards) ? entry.showcaseCards.slice(0, 3) : [];
    const showcaseHtml = showcaseList.length
      ? showcaseList
          .map(
            (c, idx) => `
              <div class="lb-profile-card" data-lb-inspect-card="${idx}" role="button" tabindex="0" title="คลิกเพื่อดูการ์ดใบนี้แบบเต็ม">
                ${renderCardArtHtml(c, false, true, c.stars || 1)}
                <div class="lb-profile-card-name">${escapeHtml(c.name)}</div>
                <div class="quiet-meta">⚡ ${(Number(c.power) || 0).toLocaleString()}</div>
              </div>
            `
          )
          .join("")
      : `<div class="quiet-meta" style="padding:16px 0;text-align:center;">ผู้เล่นนี้ยังไม่ได้ตั้งการ์ดเมนโชว์</div>`;

    modal.innerHTML = `
      <div class="modal-card lb-profile-modal" role="dialog" aria-modal="true" aria-label="โปรไฟล์ของ ${escapeHtml(entry.displayName || "Player")}">
        <div class="gacha-preview-head" style="margin-bottom:12px;">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span class="card-badge badge-violet">Player Profile</span>
            ${entry.equippedBadge ? `<span class="count-pill">${escapeHtml(entry.equippedBadge)}</span>` : ""}
          </div>
          <button type="button" class="icon-del-btn" id="lb-profile-close" title="ปิด">✕</button>
        </div>

        <div class="lb-profile-hero">
          <div class="lb-avatar-circle">${escapeHtml((entry.displayName || "P").slice(0, 2).toUpperCase())}</div>
          <div>
            <h3 style="margin:0;font-size:1.2rem;">${escapeHtml(entry.displayName || "Player")}</h3>
            <div class="quiet-meta">อัปเดตล่าสุด ${entry.updatedAt ? new Date(entry.updatedAt).toLocaleString("th-TH", { dateStyle: "short", timeStyle: "short" }) : "-"}</div>
          </div>
        </div>

        <div class="lb-profile-stats">
          <div class="lb-pstat"><span class="quiet-meta">⚡ พลังทีม</span><strong>${(Number(entry.topTeamPower) || 0).toLocaleString()}</strong></div>
          <div class="lb-pstat"><span class="quiet-meta">🃏 การ์ดสะสม</span><strong>${Number(entry.uniqueCards) || 0}</strong></div>
          <div class="lb-pstat"><span class="quiet-meta">✨ SSR</span><strong>${Number(entry.ssrCount) || 0}</strong></div>
          <div class="lb-pstat"><span class="quiet-meta">👑 การ์ด ★5</span><strong>${Number(entry.maxStarCount) || 0}</strong></div>
          <div class="lb-pstat"><span class="quiet-meta">🔥 Streak</span><strong>${Number(entry.loginStreak) || 0} วัน</strong></div>
          <div class="lb-pstat"><span class="quiet-meta">🧭 ด่านสูงสุด</span><strong>ด่าน ${Number(entry.highestStage) || 0}</strong></div>
        </div>

        <div style="margin-top:16px;">
          <div class="section-mini-title" style="margin-bottom:10px;">★ Bias Showcase (การ์ดเมนโชว์ 3 ใบ)</div>
          <div class="lb-profile-showcase-grid">${showcaseHtml}</div>
        </div>
      </div>
    `;

    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    bindHoloTilt(modal);
    window.MyHavenHoloFoil?.bindInteractiveFoil?.(modal);
    modal.querySelectorAll("[data-holo-upgrade]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (btn.disabled) return;
        const ok = window.MyHavenHoloFoil?.upgradeCardSkin?.(btn.dataset.holoCard, btn.dataset.holoUpgrade);
        if (ok) {
          openCardModal(btn.dataset.holoCard);
          renderGachaView();
        }
      });
    });

    const close = () => {
      modal.classList.remove("is-open");
      modal.setAttribute("aria-hidden", "true");
    };
    modal.querySelector("#lb-profile-close")?.addEventListener("click", close);
    modal.onclick = (e) => {
      if (e.target === modal) close();
    };
    modal.querySelectorAll("[data-lb-inspect-card]").forEach((el) => {
      el.addEventListener("click", () => {
        const idx = Number(el.dataset.lbInspectCard);
        const cardData = showcaseList[idx];
        if (cardData) openCardModalByData(cardData);
      });
    });
  }

  function renderLeaderboardPanel() {
    const user = FB && FB.getCurrentUser ? FB.getCurrentUser() : null;
    const cat = LEADERBOARD_CATEGORIES.find((c) => c.key === leaderboardSortBy) || LEADERBOARD_CATEGORIES[0];

    let list = [...leaderboardEntries];
    if (list.length === 0) {
      list = [buildMyLeaderboardEntry(user)];
    }

    list.sort((a, b) => {
      const diff = (Number(b[cat.field]) || 0) - (Number(a[cat.field]) || 0);
      if (diff !== 0) return diff;
      return (Number(b.topTeamPower) || 0) - (Number(a.topTeamPower) || 0);
    });

    const myUid = user ? user.uid : "local";
    const myRank = list.findIndex((e) => e.uid === myUid) + 1;
    const myEntry = list.find((e) => e.uid === myUid) || buildMyLeaderboardEntry(user);

    const catPillsHtml = LEADERBOARD_CATEGORIES.map(
      (c) => `
        <button type="button" class="pill-chip ${leaderboardSortBy === c.key ? "is-active" : ""}" data-lb-cat="${c.key}">
          ${c.label}
        </button>
      `
    ).join("");

    const medals = ["🥇", "🥈", "🥉"];
    const podiumHtml = list
      .slice(0, 3)
      .map((entry, idx) => {
        const val = Number(entry[cat.field]) || 0;
        const primaryCard = Array.isArray(entry.showcaseCards) ? entry.showcaseCards[0] : null;
        return `
          <div class="bento-card lb-podium-card is-rank-${idx + 1}" data-lb-open-uid="${escapeHtml(entry.uid)}" role="button" tabindex="0">
            <div class="lb-podium-medal">${medals[idx]} อันดับ ${idx + 1}</div>
            <div class="lb-podium-avatar">${escapeHtml((entry.displayName || "P").slice(0, 2).toUpperCase())}</div>
            <strong class="lb-podium-name">${escapeHtml(entry.displayName || "Player")}</strong>
            ${entry.equippedBadge ? `<span class="quiet-meta">${escapeHtml(entry.equippedBadge)}</span>` : ""}
            <div class="lb-podium-score">${val.toLocaleString()} <span>${cat.unit}</span></div>
            ${
              primaryCard
                ? `<div class="lb-podium-bias">★ เมน: ${escapeHtml(primaryCard.name)}${primaryCard.stars > 1 ? ` (★${primaryCard.stars})` : ""}</div>`
                : ""
            }
          </div>
        `;
      })
      .join("");

    const rowsHtml = list
      .map((entry, idx) => {
        const isMe = entry.uid === myUid;
        const val = Number(entry[cat.field]) || 0;
        const thumbs = (Array.isArray(entry.showcaseCards) ? entry.showcaseCards : [])
          .slice(0, 3)
          .map(
            (c) =>
              `<img src="${escapeHtml(c.image || "")}" alt="${escapeHtml(c.name)}" class="lb-mini-thumb rarity-${String(c.rarity || "n").toLowerCase()}" loading="lazy" />`
          )
          .join("");
        return `
          <div class="lb-row ${isMe ? "is-me" : ""}" data-lb-open-uid="${escapeHtml(entry.uid)}" role="button" tabindex="0">
            <div class="lb-rank-num">${idx < 3 ? medals[idx] : `#${idx + 1}`}</div>
            <div class="lb-row-user">
              <div class="lb-row-name">
                <strong>${escapeHtml(entry.displayName || "Player")}</strong>
                ${isMe ? `<span class="admin-chip is-info">คุณ</span>` : ""}
                ${entry.equippedBadge ? `<span class="quiet-meta">${escapeHtml(entry.equippedBadge)}</span>` : ""}
              </div>
              <div class="quiet-meta">⚡ ${(Number(entry.topTeamPower) || 0).toLocaleString()} · 🃏 ${Number(entry.uniqueCards) || 0} ใบ · ✨ ${Number(entry.ssrCount) || 0} SSR · 🔥 ${Number(entry.loginStreak) || 0}d</div>
            </div>
            <div class="lb-row-thumbs">${thumbs}</div>
            <div class="lb-row-score">
              <strong>${val.toLocaleString()}</strong>
              <span class="quiet-meta">${cat.unit}</span>
            </div>
            <button type="button" class="btn-pill btn-ghost btn-sm" data-lb-open-uid="${escapeHtml(entry.uid)}">ส่องโปรไฟล์</button>
          </div>
        `;
      })
      .join("");

    return `
      <div class="lb-wrap">
        <div class="bento-card lb-my-bar">
          <div>
            <div class="quiet-meta">อันดับของคุณในหมวด ${cat.label}</div>
            <div style="font-size:1.15rem;font-weight:800;margin-top:2px;">
              ${myRank > 0 ? `อันดับ #${myRank}` : "-"} · ${(Number(myEntry[cat.field]) || 0).toLocaleString()} ${cat.unit}
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn-pill btn-ghost btn-sm" id="lb-open-my-profile">👤 ดูโปรไฟล์ของฉัน</button>
            <button type="button" class="btn-pill btn-gacha-violet btn-sm" id="lb-sync-now-btn">↻ อัปเดตคะแนนของฉัน</button>
          </div>
        </div>

        <div class="lb-cat-bar">${catPillsHtml}</div>

        <div class="lb-podium-grid">${podiumHtml}</div>

        <article class="bento-card editorial-card" style="margin-top:16px;">
          <div class="editorial-card-head">
            <h2 class="editorial-card-title">🏆 ตารางอันดับผู้เล่นทั้งหมด (${list.length} คน)</h2>
            <span class="quiet-meta">คลิกที่ชื่อเพื่อส่องการ์ดเมน 3 ใบ</span>
          </div>
          <div class="editorial-card-body">
            <div class="lb-list">${rowsHtml}</div>
          </div>
        </article>
      </div>
    `;
  }

  /* ==================== CARD MARKET (BUY NOW & AUCTION) ==================== */
  let marketListings = [];
  let marketPayouts = [];
  let marketRef = null;
  let marketHandler = null;
  let marketPayoutsRef = null;
  let marketPayoutsHandler = null;
  let marketFilter = "all";
  let isMarketCreateOpen = false;
  let marketCreateMode = "buy";

  const MARKET_SUGGESTED_PRICE = { N: 30, R: 80, SR: 180, SSR: 400 };
  const MARKET_BID_STEP = 20;

  function detachMarketListeners() {
    if (marketRef && marketHandler) {
      try {
        marketRef.off("value", marketHandler);
      } catch {
        // ignore
      }
    }
    if (marketPayoutsRef && marketPayoutsHandler) {
      try {
        marketPayoutsRef.off("value", marketPayoutsHandler);
      } catch {
        // ignore
      }
    }
    marketRef = null;
    marketHandler = null;
    marketPayoutsRef = null;
    marketPayoutsHandler = null;
  }

  function attachMarketListeners(user) {
    detachMarketListeners();
    if (!FB || !FB.db || !user) {
      marketListings = [];
      marketPayouts = [];
      return;
    }

    marketRef = FB.db.ref("market");
    marketHandler = (snap) => {
      const raw = snap.val() || {};
      marketListings = Object.values(raw)
        .filter((x) => x && x.id && x.status)
        .sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0));
      if (activeSubtab === "market" && document.getElementById("view-gacha")?.classList.contains("is-active")) {
        renderGachaView();
      }
    };
    marketRef.on("value", marketHandler);

    marketPayoutsRef = FB.db.ref(`users/${user.uid}/marketPayouts`);
    marketPayoutsHandler = (snap) => {
      const raw = snap.val() || {};
      marketPayouts = Object.values(raw).filter((p) => p && p.id && !p.claimed);
      if (document.getElementById("view-gacha")?.classList.contains("is-active")) {
        renderGachaView();
      }
    };
    marketPayoutsRef.on("value", marketPayoutsHandler);
  }

  function formatMarketCountdown(endsAt) {
    const diff = Number(endsAt || 0) - Date.now();
    if (diff <= 0) return "จบประมูลแล้ว";
    const totalSec = Math.floor(diff / 1000);
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    if (hrs > 0) return `เหลือ ${hrs} ชม. ${mins} นาที`;
    if (mins > 0) return `เหลือ ${mins} นาที`;
    return `เหลือ ${totalSec} วิ`;
  }

  async function pushMarketPayout(targetUid, payload) {
    if (!FB || !FB.db || !targetUid) return;
    const pid = `pay_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    try {
      await FB.db.ref(`users/${targetUid}/marketPayouts/${pid}`).set({
        id: pid,
        claimed: false,
        createdAt: Date.now(),
        ...payload
      });
    } catch {
      // ignore
    }
  }

  async function createMarketListing({ cardId, mode = "buy", price = 100, durationMin = 60 }) {
    const user = FB && FB.getCurrentUser ? FB.getCurrentUser() : null;
    if (!FB || !FB.db || !user) {
      toast("กรุณาเข้าสู่ระบบ Firebase ก่อนลงขายการ์ดในตลาด", "warn");
      return false;
    }
    const card = state.cards.find((c) => c.id === cardId);
    if (!card) {
      toast("ไม่พบการ์ดที่เลือก", "warn");
      return false;
    }
    const ownedCount = state.owned[cardId] || 0;
    if (ownedCount < 2) {
      toast("ต้องมีการ์ดซ้ำอย่างน้อย 2 ใบขึ้นไปจึงจะลงขายได้ (กันการ์ดใบสุดท้ายหาย)", "warn");
      return false;
    }
    const cleanPrice = Math.max(10, Math.min(50000, Math.floor(Number(price) || 0)));
    const cleanMode = mode === "auction" ? "auction" : "buy";
    const durMs = Math.max(15, Math.min(1440, Math.floor(Number(durationMin) || 60))) * 60 * 1000;
    const listingId = `mkt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const sellerName = user.displayName || (user.email ? user.email.split("@")[0] : "Player");

    const listing = {
      id: listingId,
      sellerUid: user.uid,
      sellerName,
      cardId: card.id,
      cardName: card.name,
      subtitle: card.subtitle || "",
      set: card.set || "ธรรมดา",
      rarity: card.rarity,
      image: card.image || "",
      mode: cleanMode,
      price: cleanPrice,
      currentBid: cleanPrice,
      bidCount: 0,
      bidderUid: "",
      bidderName: "",
      endsAt: cleanMode === "auction" ? Date.now() + durMs : 0,
      status: "open",
      createdAt: Date.now()
    };

    try {
      await FB.db.ref(`market/${listingId}`).set(listing);
      state.owned[cardId] = ownedCount - 1;
      saveState();
      isMarketCreateOpen = false;
      toast(
        cleanMode === "auction"
          ? `🔨 เปิดประมูล "${card.name}" เริ่มต้น ${cleanPrice} ✧ แล้ว!`
          : `🏷️ ลงขาย "${card.name}" ราคา ${cleanPrice} ✧ เรียบร้อย!`,
        "success"
      );
      renderGachaView();
      return true;
    } catch (err) {
      toast(`ลงขายไม่สำเร็จ: ${err?.message || err}`, "warn");
      return false;
    }
  }

  async function buyMarketListing(listingId) {
    const user = FB && FB.getCurrentUser ? FB.getCurrentUser() : null;
    if (!FB || !FB.db || !user) {
      toast("กรุณาเข้าสู่ระบบ Firebase ก่อนซื้อการ์ด", "warn");
      return false;
    }
    const target = marketListings.find((x) => x.id === listingId);
    if (!target || target.status !== "open" || target.mode !== "buy") {
      toast("รายการนี้ถูกขายหรือยกเลิกไปแล้ว", "warn");
      return false;
    }
    if (target.sellerUid === user.uid) {
      toast("ไม่สามารถซื้อการ์ดของตัวเองได้", "warn");
      return false;
    }
    if (state.stardust < target.price) {
      toast(`เศษดาวไม่พอ (ต้องการ ${target.price} ✧ · มีอยู่ ${state.stardust} ✧)`, "warn");
      return false;
    }

    const buyerName = user.displayName || (user.email ? user.email.split("@")[0] : "Player");
    try {
      const tx = await FB.db.ref(`market/${listingId}`).transaction((cur) => {
        if (!cur || cur.status !== "open" || cur.mode !== "buy") return;
        return {
          ...cur,
          status: "sold",
          buyerUid: user.uid,
          buyerName,
          soldAt: Date.now()
        };
      });
      if (!tx.committed) {
        toast("มีคนอื่นซื้อการ์ดใบนี้ตัดหน้าไปแล้วครับ!", "warn");
        return false;
      }

      state.stardust -= target.price;
      receiveGiftCard({
        cardId: target.cardId,
        cardName: target.cardName,
        subtitle: target.subtitle,
        set: target.set,
        rarity: target.rarity,
        image: target.image
      });
      await pushMarketPayout(target.sellerUid, {
        listingId,
        type: "sale",
        amount: target.price,
        cardName: target.cardName,
        note: `${buyerName} ซื้อการ์ด "${target.cardName}"`
      });
      updateTopbarWallet(true);
      toast(`🛒 ซื้อการ์ด "${target.cardName}" สำเร็จ! (-${target.price} ✧)`, "success");
      renderGachaView();
      return true;
    } catch (err) {
      toast(`ซื้อไม่สำเร็จ: ${err?.message || err}`, "warn");
      return false;
    }
  }

  async function placeMarketBid(listingId) {
    const user = FB && FB.getCurrentUser ? FB.getCurrentUser() : null;
    if (!FB || !FB.db || !user) {
      toast("กรุณาเข้าสู่ระบบ Firebase ก่อนร่วมประมูล", "warn");
      return false;
    }
    const target = marketListings.find((x) => x.id === listingId);
    if (!target || target.status !== "open" || target.mode !== "auction") {
      toast("รายการประมูลนี้ปิดไปแล้ว", "warn");
      return false;
    }
    if (Date.now() >= Number(target.endsAt || 0)) {
      toast("หมดเวลาประมูลแล้ว", "warn");
      return false;
    }
    if (target.sellerUid === user.uid) {
      toast("ไม่สามารถประมูลการ์ดของตัวเองได้", "warn");
      return false;
    }
    if (target.bidderUid === user.uid) {
      toast("คุณเป็นผู้เสนอราคาสูงสุดอยู่แล้ว!", "warn");
      return false;
    }

    const nextBid = target.bidderUid ? Number(target.currentBid || target.price) + MARKET_BID_STEP : Number(target.price);
    if (state.stardust < nextBid) {
      toast(`เศษดาวไม่พอเสนอราคา (ต้องการ ${nextBid} ✧ · มีอยู่ ${state.stardust} ✧)`, "warn");
      return false;
    }

    const bidderName = user.displayName || (user.email ? user.email.split("@")[0] : "Player");
    let prevBidderUid = "";
    let prevBidAmt = 0;

    try {
      const tx = await FB.db.ref(`market/${listingId}`).transaction((cur) => {
        if (!cur || cur.status !== "open" || cur.mode !== "auction") return;
        if (Date.now() >= Number(cur.endsAt || 0)) return;
        const required = cur.bidderUid ? Number(cur.currentBid || cur.price) + MARKET_BID_STEP : Number(cur.price);
        if (nextBid < required) return;
        prevBidderUid = cur.bidderUid || "";
        prevBidAmt = Number(cur.currentBid || 0);
        return {
          ...cur,
          currentBid: nextBid,
          bidCount: (Number(cur.bidCount) || 0) + 1,
          bidderUid: user.uid,
          bidderName,
          lastBidAt: Date.now()
        };
      });

      if (!tx.committed) {
        toast("ราคาประมูลถูกอัปเดตโดยคนอื่นแล้ว ลองกดเสนอราคาใหม่อีกครั้ง", "warn");
        return false;
      }

      state.stardust -= nextBid;
      saveState();
      updateTopbarWallet(true);

      if (prevBidderUid && prevBidAmt > 0 && prevBidderUid !== user.uid) {
        await pushMarketPayout(prevBidderUid, {
          listingId,
          type: "outbid_refund",
          amount: prevBidAmt,
          cardName: target.cardName,
          note: `คืนเศษดาวประมูล "${target.cardName}" (มีผู้เสนอราคาสูงกว่า)`
        });
      }

      playGachaSfx("SR");
      toast(`🔨 เสนอราคา "${target.cardName}" ที่ ${nextBid} ✧ สำเร็จ!`, "success");
      renderGachaView();
      return true;
    } catch (err) {
      toast(`เสนอราคาไม่สำเร็จ: ${err?.message || err}`, "warn");
      return false;
    }
  }

  async function settleMarketAuction(listingId) {
    const user = FB && FB.getCurrentUser ? FB.getCurrentUser() : null;
    if (!FB || !FB.db || !user) return false;
    const target = marketListings.find((x) => x.id === listingId);
    if (!target || target.status !== "open" || target.mode !== "auction") return false;
    if (Date.now() < Number(target.endsAt || 0)) {
      toast("ยังไม่หมดเวลาประมูล", "warn");
      return false;
    }

    const hasWinner = Boolean(target.bidderUid);
    if (hasWinner && target.bidderUid !== user.uid) {
      toast("รอผู้ชนะประมูลกดรับการ์ด (เศษดาวจะเข้ากระเป๋าคุณทันทีเมื่อปิดประมูล)", "warn");
      return false;
    }
    if (!hasWinner && target.sellerUid !== user.uid) {
      toast("เฉพาะผู้ขายเท่านั้นที่รับการ์ดคืนได้", "warn");
      return false;
    }

    try {
      const tx = await FB.db.ref(`market/${listingId}`).transaction((cur) => {
        if (!cur || cur.status !== "open") return;
        return {
          ...cur,
          status: cur.bidderUid ? "sold" : "expired",
          settledAt: Date.now()
        };
      });
      if (!tx.committed) return false;

      if (hasWinner) {
        receiveGiftCard({
          cardId: target.cardId,
          cardName: target.cardName,
          subtitle: target.subtitle,
          set: target.set,
          rarity: target.rarity,
          image: target.image
        });
        await pushMarketPayout(target.sellerUid, {
          listingId,
          type: "auction_sale",
          amount: Number(target.currentBid || target.price),
          cardName: target.cardName,
          note: `${target.bidderName || "ผู้ชนะ"} ชนะประมูล "${target.cardName}"`
        });
        toast(`🎉 ชนะประมูล! รับการ์ด "${target.cardName}" เข้าสมุดสะสมแล้ว!`, "success");
      } else {
        state.owned[target.cardId] = (state.owned[target.cardId] || 0) + 1;
        saveState();
        toast(`รับการ์ด "${target.cardName}" คืนเข้าสมุดสะสมแล้ว (ไม่มีผู้ประมูล)`);
      }
      renderGachaView();
      return true;
    } catch (err) {
      toast(`ปิดประมูลไม่สำเร็จ: ${err?.message || err}`, "warn");
      return false;
    }
  }

  async function cancelMarketListing(listingId) {
    const user = FB && FB.getCurrentUser ? FB.getCurrentUser() : null;
    if (!FB || !FB.db || !user) return false;
    const target = marketListings.find((x) => x.id === listingId);
    if (!target || target.status !== "open") return false;
    if (target.sellerUid !== user.uid) {
      toast("ยกเลิกได้เฉพาะรายการของคุณเอง", "warn");
      return false;
    }
    if (target.mode === "auction" && target.bidderUid) {
      toast("ไม่สามารถยกเลิกการประมูลที่มีคนเสนอราคาแล้วได้", "warn");
      return false;
    }

    try {
      const tx = await FB.db.ref(`market/${listingId}`).transaction((cur) => {
        if (!cur || cur.status !== "open") return;
        if (cur.mode === "auction" && cur.bidderUid) return;
        return { ...cur, status: "cancelled", cancelledAt: Date.now() };
      });
      if (!tx.committed) {
        toast("ไม่สามารถยกเลิกได้ (อาจมีคนซื้อหรือประมูลไปแล้ว)", "warn");
        return false;
      }
      state.owned[target.cardId] = (state.owned[target.cardId] || 0) + 1;
      saveState();
      toast(`ยกเลิกรายการและคืนการ์ด "${target.cardName}" เข้าสมุดแล้ว`);
      renderGachaView();
      return true;
    } catch (err) {
      toast(`ยกเลิกไม่สำเร็จ: ${err?.message || err}`, "warn");
      return false;
    }
  }

  async function claimAllMarketPayouts() {
    const user = FB && FB.getCurrentUser ? FB.getCurrentUser() : null;
    if (!FB || !FB.db || !user || marketPayouts.length === 0) return;
    let totalDust = 0;
    const updates = {};
    marketPayouts.forEach((p) => {
      totalDust += Math.max(0, Math.floor(Number(p.amount) || 0));
      updates[`${p.id}/claimed`] = true;
      updates[`${p.id}/claimedAt`] = Date.now();
    });
    try {
      await FB.db.ref(`users/${user.uid}/marketPayouts`).update(updates);
      state.stardust += totalDust;
      saveState();
      updateTopbarWallet(true);
      playGachaSfx(totalDust >= 300 ? "SSR" : "SR");
      toast(`✧ รับเศษดาวจากตลาดการ์ดสำเร็จ! +${totalDust.toLocaleString()} ✧`, "success");
      renderGachaView();
    } catch (err) {
      toast(`รับเศษดาวไม่สำเร็จ: ${err?.message || err}`, "warn");
    }
  }

  function renderMarketPanel() {
    const user = FB && FB.getCurrentUser ? FB.getCurrentUser() : null;
    if (!user) {
      return `
        <div class="bento-card admin-empty-box" style="margin-top:12px;">
          <div style="font-size:2rem;margin-bottom:8px;">🏪</div>
          <h3>เข้าสู่ระบบเพื่อใช้งานตลาดการ์ด</h3>
          <p class="view-subtitle" style="margin-top:6px;">ล็อกอิน Firebase ที่ปุ่ม Account มุมขวาบน เพื่อลงขาย ประมูล และซื้อการ์ดจากเพื่อนด้วยเศษดาว (✧)</p>
        </div>
      `;
    }

    const totalPayoutDust = marketPayouts.reduce((s, p) => s + Math.max(0, Number(p.amount) || 0), 0);
    const payoutBannerHtml =
      totalPayoutDust > 0
        ? `
          <div class="bento-card market-payout-banner">
            <div>
              <strong>💰 คุณมีเศษดาวรอรับจากตลาดการ์ด (${marketPayouts.length} รายการ)</strong>
              <div class="quiet-meta">${escapeHtml(marketPayouts[0]?.note || "รายได้จากการขาย/คืนเงินประมูล")}</div>
            </div>
            <button type="button" class="btn-pill btn-gacha-lime btn-sm" id="market-claim-payouts-btn">
              ✧ รับทั้งหมด +${totalPayoutDust.toLocaleString()} ✧
            </button>
          </div>
        `
        : "";

    const dupCards = state.cards
      .filter((c) => (state.owned[c.id] || 0) >= 2)
      .sort((a, b) => RARITY_ORDER.indexOf(a.rarity) - RARITY_ORDER.indexOf(b.rarity));

    const createFormHtml = isMarketCreateOpen
      ? `
        <article class="bento-card editorial-card" style="margin-bottom:14px;">
          <div class="editorial-card-head">
            <h2 class="editorial-card-title">➕ ลงขาย / เปิดประมูลการ์ดซ้ำ</h2>
            <button type="button" class="text-btn" id="market-close-create-btn">✕ ปิด</button>
          </div>
          <div class="editorial-card-body">
            ${
              dupCards.length === 0
                ? `<p class="quiet-meta">คุณยังไม่มีการ์ดซ้ำ (ต้องมีการ์ดใบเดียวกันอย่างน้อย 2 ใบจึงจะลงขายได้)</p>`
                : `
                  <form id="market-create-form" class="admin-form-stack">
                    <div class="admin-form-row">
                      <div class="field-group" style="flex:2;">
                        <label class="field-label" for="mkt-card-select">เลือกการ์ดซ้ำที่จะลงตลาด (${dupCards.length} ใบ)</label>
                        <select id="mkt-card-select" class="field-input">
                          ${dupCards
                            .map(
                              (c) =>
                                `<option value="${escapeHtml(c.id)}" data-rarity="${escapeHtml(c.rarity)}">[${escapeHtml(c.rarity)}] ${escapeHtml(c.name)} (มี ×${state.owned[c.id]})</option>`
                            )
                            .join("")}
                        </select>
                      </div>
                      <div class="field-group" style="flex:1;">
                        <label class="field-label" for="mkt-mode-select">รูปแบบ</label>
                        <select id="mkt-mode-select" class="field-input">
                          <option value="buy" ${marketCreateMode === "buy" ? "selected" : ""}>🏷️ ขายทันที (Buy Now)</option>
                          <option value="auction" ${marketCreateMode === "auction" ? "selected" : ""}>🔨 ประมูล (Auction)</option>
                        </select>
                      </div>
                    </div>
                    <div class="admin-form-row">
                      <div class="field-group" style="flex:1;">
                        <label class="field-label" for="mkt-price-input">${marketCreateMode === "auction" ? "ราคาเริ่มต้นประมูล (✧ เศษดาว)" : "ราคาขายทันที (✧ เศษดาว)"}</label>
                        <input type="number" id="mkt-price-input" class="field-input" min="10" max="50000" value="${MARKET_SUGGESTED_PRICE[dupCards[0]?.rarity] || 100}" required />
                      </div>
                      ${
                        marketCreateMode === "auction"
                          ? `
                            <div class="field-group" style="flex:1;">
                              <label class="field-label" for="mkt-duration-select">ระยะเวลาประมูล</label>
                              <select id="mkt-duration-select" class="field-input">
                                <option value="15">15 นาที</option>
                                <option value="60" selected>1 ชั่วโมง</option>
                                <option value="360">6 ชั่วโมง</option>
                                <option value="1440">24 ชั่วโมง</option>
                              </select>
                            </div>
                          `
                          : ""
                      }
                    </div>
                    <button type="submit" class="btn-pill btn-gacha-violet btn-sm">
                      ${marketCreateMode === "auction" ? "🔨 เปิดประมูลทันที" : "🏷️ ลงขายในตลาดทันที"}
                    </button>
                  </form>
                `
            }
          </div>
        </article>
      `
      : "";

    const openList = marketListings.filter((x) => x.status === "open");
    const filtered = openList.filter((item) => {
      if (marketFilter === "buy") return item.mode === "buy";
      if (marketFilter === "auction") return item.mode === "auction";
      if (marketFilter === "SSR" || marketFilter === "SR") return item.rarity === marketFilter;
      if (marketFilter === "mine") return item.sellerUid === user.uid || item.bidderUid === user.uid;
      return true;
    });

    const gridHtml = filtered.length
      ? filtered
          .map((item) => {
            const isSeller = item.sellerUid === user.uid;
            const isAuction = item.mode === "auction";
            const isEnded = isAuction && Date.now() >= Number(item.endsAt || 0);
            const isLeading = isAuction && item.bidderUid === user.uid;
            const nextBid = item.bidderUid ? Number(item.currentBid || item.price) + MARKET_BID_STEP : Number(item.price);
            const cardObj = {
              id: item.cardId,
              name: item.cardName,
              subtitle: item.subtitle,
              set: item.set,
              rarity: item.rarity,
              image: item.image
            };

            let actionBtnHtml = "";
            if (!isAuction) {
              actionBtnHtml = isSeller
                ? `<button type="button" class="btn-pill btn-ghost btn-sm btn-full" data-mkt-cancel="${escapeHtml(item.id)}">ยกเลิกขาย</button>`
                : `<button type="button" class="btn-pill btn-gacha-violet btn-sm btn-full" data-mkt-buy="${escapeHtml(item.id)}" ${state.stardust < item.price ? "disabled" : ""}>🛒 ซื้อเลย (-${Number(item.price).toLocaleString()} ✧)</button>`;
            } else if (isEnded) {
              if (item.bidderUid === user.uid) {
                actionBtnHtml = `<button type="button" class="btn-pill btn-gacha-lime btn-sm btn-full" data-mkt-settle="${escapeHtml(item.id)}">🎉 ชนะประมูล! รับการ์ด</button>`;
              } else if (isSeller && !item.bidderUid) {
                actionBtnHtml = `<button type="button" class="btn-pill btn-ghost btn-sm btn-full" data-mkt-settle="${escapeHtml(item.id)}">รับการ์ดคืน</button>`;
              } else {
                actionBtnHtml = `<span class="quiet-meta" style="text-align:center;display:block;">รอผู้ชนะกดรับการ์ด</span>`;
              }
            } else {
              if (isSeller) {
                actionBtnHtml = item.bidderUid
                  ? `<span class="quiet-meta" style="text-align:center;display:block;">กำลังประมูล (${item.bidCount || 1} ครั้ง)</span>`
                  : `<button type="button" class="btn-pill btn-ghost btn-sm btn-full" data-mkt-cancel="${escapeHtml(item.id)}">ยกเลิกประมูล</button>`;
              } else if (isLeading) {
                actionBtnHtml = `<span class="admin-chip is-event" style="justify-content:center;width:100%;">✓ คุณเสนอสูงสุดอยู่</span>`;
              } else {
                actionBtnHtml = `<button type="button" class="btn-pill btn-gacha-violet btn-sm btn-full" data-mkt-bid="${escapeHtml(item.id)}" ${state.stardust < nextBid ? "disabled" : ""}>🔨 บิด ${nextBid.toLocaleString()} ✧</button>`;
              }
            }

            return `
              <div class="bento-card market-card">
                <div class="market-card-top">
                  <span class="admin-chip ${isAuction ? "is-event" : "is-info"}">${isAuction ? "🔨 ประมูล" : "🏷️ ขายทันที"}</span>
                  ${isAuction ? `<span class="quiet-meta">${escapeHtml(formatMarketCountdown(item.endsAt))}</span>` : `<span class="quiet-meta">${escapeHtml(item.set || "ธรรมดา")}</span>`}
                </div>
                <div class="market-card-art" data-mkt-preview="${escapeHtml(item.id)}" role="button" tabindex="0">
                  ${renderCardArtHtml(cardObj, false, true, 1)}
                </div>
                <div class="market-card-info">
                  <strong class="market-card-title">${escapeHtml(item.cardName)}</strong>
                  <div class="quiet-meta">ผู้ขาย: ${escapeHtml(item.sellerName || "Player")}</div>
                  <div class="market-price-row">
                    <span>${isAuction ? (item.bidderUid ? `บิดสูงสุด (${escapeHtml(item.bidderName)})` : "ราคาเริ่มต้น") : "ราคา"}</span>
                    <strong>${Number(isAuction ? item.currentBid || item.price : item.price).toLocaleString()} ✧</strong>
                  </div>
                </div>
                <div class="market-card-cta">${actionBtnHtml}</div>
              </div>
            `;
          })
          .join("")
      : `<div class="bento-card admin-empty-box"><div style="font-size:1.8rem;margin-bottom:6px;">🏪</div><strong>ยังไม่มีรายการในหมวดนี้</strong><p class="quiet-meta" style="margin-top:4px;">กดปุ่ม "+ ตั้งขาย / เปิดประมูล" เพื่อนำการ์ดซ้ำมาขายด้วยเศษดาวได้เลย!</p></div>`;

    return `
      <div class="market-wrap">
        ${payoutBannerHtml}

        <div class="market-toolbar">
          <div class="lb-cat-bar">
            <button type="button" class="pill-chip ${marketFilter === "all" ? "is-active" : ""}" data-mkt-filter="all">ทั้งหมด (${openList.length})</button>
            <button type="button" class="pill-chip ${marketFilter === "buy" ? "is-active" : ""}" data-mkt-filter="buy">🏷️ ขายทันที</button>
            <button type="button" class="pill-chip ${marketFilter === "auction" ? "is-active" : ""}" data-mkt-filter="auction">🔨 ประมูล</button>
            <button type="button" class="pill-chip ${marketFilter === "SSR" ? "is-active" : ""}" data-mkt-filter="SSR">✨ SSR</button>
            <button type="button" class="pill-chip ${marketFilter === "SR" ? "is-active" : ""}" data-mkt-filter="SR">💜 SR</button>
            <button type="button" class="pill-chip ${marketFilter === "mine" ? "is-active" : ""}" data-mkt-filter="mine">รายการของฉัน</button>
          </div>
          <button type="button" class="btn-pill btn-ink btn-sm" id="market-toggle-create-btn">
            ${isMarketCreateOpen ? "✕ ปิดฟอร์มลงขาย" : "+ ตั้งขาย / เปิดประมูล"}
          </button>
        </div>

        ${createFormHtml}

        <div class="market-grid">${gridHtml}</div>
      </div>
    `;
  }

  /* ==================== MAIN RENDER & EVENT BINDING ==================== */
  function renderGachaView() {
    const root = document.getElementById("gacha-root");
    if (!root) return;

    const claimableQuests = SET_QUESTS.filter((q) => isQuestCompleted(q) && !state.claimedQuests.includes(q.id)).length;
    const readyExpeditions = (state.activeExpeditions || []).filter((e) => Date.now() >= e.endTime).length;
    const activeExpCount = (state.activeExpeditions || []).length;
    const incomingTrades = getIncomingOpenTradesCount();
    const marketBadgeCount = marketPayouts.length;

    const allowAdminManage = canAccessAdminTools();
    if (activeSubtab === "manage" && !allowAdminManage) {
      activeSubtab = "pull";
    }

    const evtCfg = getAdminEventConfig();
    const hasActiveEvent = Boolean(evtCfg.eventLabel || evtCfg.ssrRateBoost > 0 || evtCfg.tokenMultiplier > 1);
    const eventPillHtml = hasActiveEvent
      ? `<div class="admin-event-pill">⚡ ${escapeHtml(evtCfg.eventLabel || "Event Buff Active")}${evtCfg.ssrRateBoost > 0 ? ` · SSR +${evtCfg.ssrRateBoost}%` : ""}${evtCfg.tokenMultiplier > 1 ? ` · เหรียญ ×${evtCfg.tokenMultiplier}` : ""}</div>`
      : "";

    const panelHtml =
      activeSubtab === "album"
        ? renderAlbumPanel()
        : activeSubtab === "expedition"
          ? renderExpeditionPanel()
          : activeSubtab === "trade"
            ? renderTradePanel()
            : activeSubtab === "market"
              ? renderMarketPanel()
              : activeSubtab === "leaderboard"
                ? renderLeaderboardPanel()
              : activeSubtab === "quests"
                ? renderQuestsPanel()
                : activeSubtab === "manage" && allowAdminManage
                  ? renderManagePanel()
                  : renderPullPanel();

    const totalOwnedHero = state.cards.filter((c) => (state.owned[c.id] || 0) > 0).length;

    root.innerHTML = `
      <div class="gacha-hero-v3">
        <div class="gacha-hero-top">
          <div>
            <span class="gacha-hero-kicker">✦ MYHAVEN IDOL PHOTO CARD STUDIO</span>
            <h1 class="gacha-hero-title">Photo Card Gacha</h1>
            <p class="gacha-hero-sub">ฉีกซองสุ่มการ์ด 3D Holo · การันตี Pity 10 · ส่งการ์ดทำภารกิจ · ตลาดการ์ด &amp; ซิงก์ Cloud</p>
            ${eventPillHtml}
          </div>
          <div class="gacha-hero-right">
            <div class="gacha-hero-wallets">
              <span class="gacha-hero-pill is-tok">✦ ${state.tokens.toLocaleString()}</span>
              <span class="gacha-hero-pill is-dust">✧ ${state.stardust.toLocaleString()}</span>
              <span class="gacha-hero-pill">🃏 ${totalOwnedHero}/${state.cards.length}</span>
            </div>
            <div class="gacha-cloud-bar">
              <span class="gacha-cloud-pill is-${cloudSyncStatus}" id="gacha-cloud-status-pill" title="${escapeHtml(getCloudStatusTooltip())}">
                <span class="gacha-cloud-dot" aria-hidden="true"></span>
                <span class="gacha-cloud-text">${escapeHtml(getCloudStatusLabel())}</span>
              </span>
              <button type="button" class="btn-pill btn-ghost btn-sm gacha-sync-now-btn" id="gacha-sync-now-btn" title="บังคับซิงก์ข้อมูลกับ Firebase Cloud ทันที">
                ↻ Sync
              </button>
            </div>
          </div>
        </div>

        <div class="gacha-nav-v3" role="tablist" aria-label="แท็บย่อย Gacha">
          <button type="button" class="gacha-nav-pill ${activeSubtab === "pull" ? "is-active" : ""}" data-gacha-subtab="pull">🎰 ตู้สุ่ม</button>
          <button type="button" class="gacha-nav-pill ${activeSubtab === "album" ? "is-active" : ""}" data-gacha-subtab="album">📖 สมุดสะสม</button>
          <button type="button" class="gacha-nav-pill ${activeSubtab === "expedition" ? "is-active" : ""}" data-gacha-subtab="expedition">
            🧭 ภารกิจ${readyExpeditions > 0 ? ` <span class="gacha-nav-badge">${readyExpeditions}</span>` : activeExpCount > 0 ? ` (${activeExpCount})` : ""}
          </button>
          <button type="button" class="gacha-nav-pill ${activeSubtab === "trade" ? "is-active" : ""}" data-gacha-subtab="trade">
            🤝 แลกการ์ด${incomingTrades > 0 ? ` <span class="gacha-nav-badge">${incomingTrades}</span>` : ""}
          </button>
          <button type="button" class="gacha-nav-pill ${activeSubtab === "market" ? "is-active" : ""}" data-gacha-subtab="market">
            🏪 ตลาดการ์ด${marketBadgeCount > 0 ? ` <span class="gacha-nav-badge">💰${marketBadgeCount}</span>` : ""}
          </button>
          <button type="button" class="gacha-nav-pill ${activeSubtab === "leaderboard" ? "is-active" : ""}" data-gacha-subtab="leaderboard">🏆 อันดับ</button>
          <button type="button" class="gacha-nav-pill ${activeSubtab === "quests" ? "is-active" : ""}" data-gacha-subtab="quests">
            🎁 เควสต์เซ็ต${claimableQuests > 0 ? ` <span class="gacha-nav-badge">${claimableQuests}</span>` : ""}
          </button>
          ${
            allowAdminManage
              ? `<button type="button" class="gacha-nav-pill ${activeSubtab === "manage" ? "is-active" : ""}" data-gacha-subtab="manage">🛡️ จัดการตู้</button>`
              : ""
          }
        </div>
      </div>

      ${panelHtml}
    `;

    bindHoloTilt(root);
    bindPackRipInteraction(root);
    root.querySelector("#gacha-sync-now-btn")?.addEventListener("click", manualSyncNow);

    // Market interactions
    root.querySelector("#market-claim-payouts-btn")?.addEventListener("click", claimAllMarketPayouts);
    root.querySelector("#market-toggle-create-btn")?.addEventListener("click", () => {
      isMarketCreateOpen = !isMarketCreateOpen;
      renderGachaView();
    });
    root.querySelector("#market-close-create-btn")?.addEventListener("click", () => {
      isMarketCreateOpen = false;
      renderGachaView();
    });
    root.querySelectorAll("[data-mkt-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        marketFilter = btn.dataset.mktFilter;
        renderGachaView();
      });
    });
    root.querySelector("#mkt-mode-select")?.addEventListener("change", (e) => {
      marketCreateMode = e.target.value;
      renderGachaView();
    });
    root.querySelector("#mkt-card-select")?.addEventListener("change", (e) => {
      const opt = e.target.selectedOptions && e.target.selectedOptions[0];
      const rar = opt ? opt.dataset.rarity : "R";
      const priceInput = root.querySelector("#mkt-price-input");
      if (priceInput && MARKET_SUGGESTED_PRICE[rar]) {
        priceInput.value = String(MARKET_SUGGESTED_PRICE[rar]);
      }
    });
    root.querySelector("#market-create-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const cardId = root.querySelector("#mkt-card-select")?.value;
      const mode = root.querySelector("#mkt-mode-select")?.value || "buy";
      const price = Number(root.querySelector("#mkt-price-input")?.value) || 100;
      const durationMin = Number(root.querySelector("#mkt-duration-select")?.value) || 60;
      createMarketListing({ cardId, mode, price, durationMin });
    });
    root.querySelectorAll("[data-mkt-buy]").forEach((btn) => {
      btn.addEventListener("click", () => buyMarketListing(btn.dataset.mktBuy));
    });
    root.querySelectorAll("[data-mkt-bid]").forEach((btn) => {
      btn.addEventListener("click", () => placeMarketBid(btn.dataset.mktBid));
    });
    root.querySelectorAll("[data-mkt-settle]").forEach((btn) => {
      btn.addEventListener("click", () => settleMarketAuction(btn.dataset.mktSettle));
    });
    root.querySelectorAll("[data-mkt-cancel]").forEach((btn) => {
      btn.addEventListener("click", () => cancelMarketListing(btn.dataset.mktCancel));
    });
    root.querySelectorAll("[data-mkt-preview]").forEach((el) => {
      el.addEventListener("click", () => {
        const item = marketListings.find((x) => x.id === el.dataset.mktPreview);
        if (item) {
          openCardModalByData({
            id: item.cardId,
            name: item.cardName,
            subtitle: item.subtitle,
            set: item.set,
            rarity: item.rarity,
            image: item.image
          });
        }
      });
    });

    // Subtab switcher
    root.querySelectorAll("[data-gacha-subtab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeSubtab = btn.dataset.gachaSubtab;
        storage.set(SUBTAB_KEY, activeSubtab);
        renderGachaView();
      });
    });

    // Leaderboard interactions
    root.querySelectorAll("[data-lb-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        leaderboardSortBy = btn.dataset.lbCat;
        renderGachaView();
      });
    });
    root.querySelector("#lb-sync-now-btn")?.addEventListener("click", async () => {
      await syncLeaderboardNow();
      toast("อัปเดตคะแนนและโปรไฟล์ขึ้นตารางอันดับแล้ว 🏆", "success");
    });
    root.querySelector("#lb-open-my-profile")?.addEventListener("click", () => {
      const user = FB && FB.getCurrentUser ? FB.getCurrentUser() : null;
      openPlayerProfileModal(buildMyLeaderboardEntry(user));
    });
    root.querySelectorAll("[data-lb-open-uid]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        const uid = el.dataset.lbOpenUid;
        const user = FB && FB.getCurrentUser ? FB.getCurrentUser() : null;
        const found = leaderboardEntries.find((x) => x.uid === uid) || (uid === (user?.uid || "local") ? buildMyLeaderboardEntry(user) : null);
        if (found) openPlayerProfileModal(found);
      });
    });

    // Card Trading events
    root.querySelector("#gacha-trade-dupes-toggle")?.addEventListener("click", () => {
      tradeOfferOnlyDupes = !tradeOfferOnlyDupes;
      renderGachaView();
    });
    root.querySelector("#gacha-trade-want-search")?.addEventListener("input", (e) => {
      tradeWantSearch = e.target.value || "";
      const pos = e.target.selectionStart;
      renderGachaView();
      const input = root.querySelector("#gacha-trade-want-search");
      if (input) {
        input.focus();
        if (typeof pos === "number") input.setSelectionRange(pos, pos);
      }
    });
    root.querySelectorAll("[data-trade-pick-offer]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.tradePickOffer;
        tradeOfferCardId = tradeOfferCardId === id ? "" : id;
        if (tradeWantCardId === tradeOfferCardId) tradeWantCardId = "";
        renderGachaView();
      });
    });
    root.querySelectorAll("[data-trade-pick-want]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.tradePickWant;
        tradeWantCardId = tradeWantCardId === id ? "" : id;
        renderGachaView();
      });
    });
    root.querySelector("#gacha-trade-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const noteEl = root.querySelector("#gacha-trade-note");
      createTradeOffer(tradeOfferCardId, tradeWantCardId, noteEl ? noteEl.value : "");
    });
    root.querySelectorAll("[data-trade-accept]").forEach((btn) => {
      btn.addEventListener("click", () => acceptTradeOffer(btn.dataset.tradeAccept));
    });
    root.querySelectorAll("[data-trade-reject]").forEach((btn) => {
      btn.addEventListener("click", () => rejectTradeOffer(btn.dataset.tradeReject));
    });
    root.querySelectorAll("[data-trade-cancel]").forEach((btn) => {
      btn.addEventListener("click", () => cancelTradeOffer(btn.dataset.tradeCancel));
    });

    // Expedition Board & Stage Progression events
    root.querySelectorAll("[data-exp-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        expeditionMode = btn.dataset.expMode === "mission" ? "mission" : "stage";
        renderGachaView();
      });
    });
    root.querySelectorAll("[data-exp-select-stage]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedStageId = btn.dataset.expSelectStage;
        renderGachaView();
      });
    });
    root.querySelectorAll("[data-exp-select-mission]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedExpeditionMissionId = btn.dataset.expSelectMission;
        renderGachaView();
      });
    });
    root.querySelectorAll("[data-exp-toggle-card]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.expToggleCard;
        if (!id || isCardOnExpedition(id)) return;
        const idx = selectedExpeditionTeam.indexOf(id);
        if (idx >= 0) {
          selectedExpeditionTeam.splice(idx, 1);
        } else {
          if (selectedExpeditionTeam.length >= 3) {
            toast("เลือกการ์ดเข้าทีมได้สูงสุด 3 ใบ", "warn");
            return;
          }
          selectedExpeditionTeam.push(id);
        }
        renderGachaView();
      });
    });
    root.querySelector("#gacha-exp-start-stage-btn")?.addEventListener("click", () => {
      startStageExpedition(selectedStageId, selectedExpeditionTeam);
    });
    root.querySelector("#gacha-exp-start-btn")?.addEventListener("click", () => {
      startExpedition(selectedExpeditionMissionId, selectedExpeditionTeam);
    });
    root.querySelector("#gacha-exp-auto-team")?.addEventListener("click", () => {
      const busy = getBusyExpeditionCardIds();
      const top3 = state.cards
        .filter((c) => (state.owned[c.id] || 0) > 0 && !busy.has(c.id))
        .sort((a, b) => getCardPower(b).total - getCardPower(a).total)
        .slice(0, 3)
        .map((c) => c.id);
      if (!top3.length) {
        toast("ไม่มีการ์ดว่างให้จัดทีมในตอนนี้", "warn");
        return;
      }
      selectedExpeditionTeam = top3;
      const tp = calculateTeamPower(top3);
      toast(`✨ จัดทีมพลังสูงสุดแล้ว (⚡${tp.totalPower.toLocaleString()})`, "success");
      renderGachaView();
    });
    root.querySelector("#gacha-exp-last-team")?.addEventListener("click", () => {
      const busy = getBusyExpeditionCardIds();
      const usable = (state.lastExpeditionTeam || []).filter((id) => (state.owned[id] || 0) > 0 && !busy.has(id)).slice(0, 3);
      if (!usable.length) {
        toast("การ์ดในทีมล่าสุดกำลังติดภารกิจอยู่", "warn");
        return;
      }
      selectedExpeditionTeam = usable;
      renderGachaView();
    });
    root.querySelector("#gacha-exp-clear-team")?.addEventListener("click", () => {
      selectedExpeditionTeam = [];
      renderGachaView();
    });
    root.querySelectorAll("[data-exp-speedup]").forEach((btn) => {
      btn.addEventListener("click", () => speedUpExpedition(btn.dataset.expSpeedup));
    });
    root.querySelectorAll("[data-exp-claim]").forEach((btn) => {
      btn.addEventListener("click", () => claimExpeditionReward(btn.dataset.expClaim));
    });
    root.querySelector("#gacha-exp-dismiss-reward")?.addEventListener("click", () => {
      lastExpeditionReward = null;
      renderGachaView();
    });

    // Banner selection
    root.querySelectorAll("[data-select-banner]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeBannerId = btn.dataset.selectBanner;
        lastPullResults = [];
        pendingRip = null;
        saveState();
        renderGachaView();
      });
    });

    // Banner details & drop rate modal
    root.querySelectorAll("[data-banner-details-open]").forEach((btn) => {
      btn.addEventListener("click", () => openBannerDetailsModal(getActiveBanner()));
    });
    root.querySelector("#gacha-clear-results-btn")?.addEventListener("click", () => {
      lastPullResults = [];
      renderGachaView();
    });

    // Pull, Quick Open, Fortune, SFX & Daily actions
    root.querySelector("#gacha-pull-1")?.addEventListener("click", () => executePull(1));
    root.querySelector("#gacha-pull-5")?.addEventListener("click", () => executePull(5));
    root.querySelector("#gacha-pull-10")?.addEventListener("click", () => executePull(10));
    root.querySelector("#gacha-quick-open-btn")?.addEventListener("click", completeRipOpen);
    root.querySelector("#gacha-daily-btn")?.addEventListener("click", () => {
      if (canClaimDailyBonus()) {
        claimDailyBonus();
      } else {
        openDailyCheckInModal();
      }
    });
    root.querySelector("#gacha-streak-claim-btn")?.addEventListener("click", claimDailyBonus);
    root.querySelector("#gacha-open-streak-modal-btn")?.addEventListener("click", openDailyCheckInModal);
    root.querySelector("#gacha-fortune-draw-btn")?.addEventListener("click", drawDailyFortune);
    root.querySelector("#gacha-toggle-tint-btn")?.addEventListener("click", () => {
      state.fortuneTintEnabled = !state.fortuneTintEnabled;
      saveState();
      applyFortuneTheme();
      renderGachaView();
    });
    root.querySelector("#gacha-sfx-toggle")?.addEventListener("click", () => {
      state.sfxEnabled = !state.sfxEnabled;
      saveState();
      renderGachaView();
    });

    // Redeem Code & Admin Drawer
    root.querySelector("#gacha-redeem-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const input = root.querySelector("#gacha-redeem-input");
      const val = input ? input.value : "";
      const res = redeemCode(val);
      if (res && res.ok && input) input.value = "";
    });

    root.querySelectorAll("[data-fill-code]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const code = btn.dataset.fillCode || "";
        const input = root.querySelector("#gacha-redeem-input");
        if (input) {
          input.value = code;
          input.focus();
        }
        if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
          navigator.clipboard.writeText(code).catch(() => {});
        }
        toast(`คัดลอกและกรอกโค้ด "${code}" แล้ว กดปุ่มรับรางวัลได้เลย 🎁`);
      });
    });

    root.querySelector("#gacha-toggle-code-drawer")?.addEventListener("click", () => {
      isCodeDrawerOpen = !isCodeDrawerOpen;
      renderGachaView();
    });

    root.querySelector("#gacha-cc-type")?.addEventListener("change", (e) => {
      const prevCode = root.querySelector("#gacha-cc-code")?.value || "";
      const prevExp = root.querySelector("#gacha-cc-expires")?.value || "";
      const prevLim = root.querySelector("#gacha-cc-limit")?.value || "1";
      codeDrawerType = e.target.value;
      renderGachaView();
      const codeInput = root.querySelector("#gacha-cc-code");
      const expInput = root.querySelector("#gacha-cc-expires");
      const limInput = root.querySelector("#gacha-cc-limit");
      if (codeInput) codeInput.value = prevCode;
      if (expInput) expInput.value = prevExp;
      if (limInput) limInput.value = prevLim;
    });

    root.querySelector("#gacha-create-code-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const code = root.querySelector("#gacha-cc-code")?.value || "";
      const type = root.querySelector("#gacha-cc-type")?.value || "stardust";
      const maxUses = Number(root.querySelector("#gacha-cc-limit")?.value ?? 1);
      const expiresAt = root.querySelector("#gacha-cc-expires")?.value || "";
      const amount = Number(root.querySelector("#gacha-cc-amount")?.value || 0);
      const cardRarity = root.querySelector("#gacha-cc-rarity")?.value || "R";
      const cardDust = Number(root.querySelector("#gacha-cc-card-dust")?.value || 0);
      const bundleDust = Number(root.querySelector("#gacha-cc-bundle-dust")?.value || 0);
      const bundleTokens = Number(root.querySelector("#gacha-cc-bundle-tokens")?.value || 0);

      createCustomCode({
        code,
        type,
        amount,
        cardRarity,
        stardust: type === "card" ? cardDust : bundleDust,
        tokens: type === "bundle" ? bundleTokens : 0,
        maxUses,
        expiresAt
      });
    });

    root.querySelectorAll("[data-del-code]").forEach((btn) => {
      btn.addEventListener("click", () => deleteCustomCode(btn.dataset.delCode));
    });
    root.querySelectorAll("[data-reset-code]").forEach((btn) => {
      btn.addEventListener("click", () => resetRedeemedCode(btn.dataset.resetCode));
    });
    root.querySelector("#gacha-reset-all-codes")?.addEventListener("click", () => resetRedeemedCode("__ALL__"));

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

    // Album filters & sort
    root.querySelectorAll("[data-album-status]").forEach((btn) => {
      btn.addEventListener("click", () => {
        albumStatusFilter = btn.dataset.albumStatus;
        renderGachaView();
      });
    });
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
    root.querySelector("#gacha-album-sort")?.addEventListener("change", (e) => {
      albumSort = e.target.value;
      renderGachaView();
    });

    // Quests & badges
    root.querySelectorAll("[data-claim-quest]").forEach((btn) => {
      btn.addEventListener("click", () => claimQuest(btn.dataset.claimQuest));
    });
    root.querySelectorAll("[data-equip-badge]").forEach((btn) => {
      btn.addEventListener("click", () => equipBadge(btn.dataset.equipBadge));
    });

    // Manage: image health check, edit, delete, replace file/url
    root.querySelector("#gacha-check-images-btn")?.addEventListener("click", runImageHealthCheck);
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
        toast("กำลังบีบอัดและอัปโหลดรูปภาพ...", "default");
        try {
          const uploaded = await uploadOrCompressCardImage(file, id);
          state.cards = state.cards.map((c) => (c.id === id ? { ...c, image: uploaded.url } : c));
          imageHealth[id] = "ok";
          editingCardId = null;
          saveState();
          toast(
            uploaded.via === "storage"
              ? "อัปโหลดรูปขึ้น Firebase Storage และซิงก์แล้ว ☁️"
              : "เปลี่ยนรูปการ์ดและบีบอัดพร้อมซิงก์แล้ว ✨",
            "success"
          );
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
        delete imageHealth[id];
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
      if (newFileStatus) newFileStatus.textContent = "กำลังบีบอัดและเตรียมอัปโหลดรูปภาพ...";
      try {
        const tempId = `custom_${Date.now()}`;
        const uploaded = await uploadOrCompressCardImage(file, tempId);
        newCardPendingImage = uploaded.url;
        if (newFileStatus) {
          newFileStatus.textContent =
            uploaded.via === "storage"
              ? "✓ อัปโหลดขึ้น Firebase Storage พร้อมใช้งานแล้ว"
              : "✓ บีบอัดรูป (≤200KB) พร้อมซิงก์แล้ว";
        }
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
    earnArcadeReward,
    spendStardust,
    addStardust,
    claimDailyBonus,
    getDailyStreakInfo,
    openDailyCheckInModal,
    createTradeOffer,
    acceptTradeOffer,
    cancelTradeOffer,
    redeemCode,
    startExpedition,
    startStageExpedition,
    speedUpExpedition,
    claimExpeditionReward,
    getCardPower,
    getCardStars,
    upgradeCardStar,
    calculateTeamPower,
    syncNow: manualSyncNow,
    getSyncStatus: () => cloudSyncStatus,
    getTokens: () => state.tokens,
    getStardust: () => state.stardust,
    getAllCards: () => state.cards.map((c) => ({ ...c, ownedCount: state.owned[c.id] || 0 })),
    getProfileMeta,
    openCardModal,
    openCardModalByData,
    exportCardPng,
    receiveGiftCard,
    grantAdminReward,
    getBuiltinBanners: () => BUILTIN_BANNERS.map((b) => ({ ...b })),
    openSubtab(tab) {
      if (tab === "manage" && !canAccessAdminTools()) return;
      activeSubtab = tab;
      storage.set(SUBTAB_KEY, tab);
      renderGachaView();
    },
    render: renderGachaView
  };

  window.addEventListener("myhaven:adminchange", () => {
    renderGachaView();
  });

  window.addEventListener("myhaven:adminconfig", () => {
    renderGachaView();
  });

  window.addEventListener("beforeunload", () => {
    detachCloudListener();
    detachTradesListener();
    detachLeaderboardListener();
    detachMarketListeners();
    if (expeditionTickTimer) clearInterval(expeditionTickTimer);
  });

  document.addEventListener("DOMContentLoaded", () => {
    applyFortuneTheme();
    updateTopbarWallet();
    renderHomeShowcase();
    renderGachaView();
    startExpeditionTicker();

    document.getElementById("topbar-gacha-tokens")?.addEventListener("click", () => {
      switchTab("gacha");
    });

    if (FB && typeof FB.onAuthStateChanged === "function") {
      FB.onAuthStateChanged((user) => {
        if (user) {
          attachCloudSync(user);
          attachTradesListener(user);
          attachLeaderboardListener(user);
          attachMarketListeners(user);
        } else {
          detachCloudListener();
          detachTradesListener();
          detachLeaderboardListener();
          detachMarketListeners();
          setCloudStatus("local");
        }
      });
    }
  });
})();
