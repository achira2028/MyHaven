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
      { stage: 4, name: "Mega Seraph Mochi", title: "🧬 เมก้าเทพธิดาแสงจันทร์", reqLevel: 15, isMega: true }
    ],
    "boba-shiba": [
      { stage: 1, name: "Bobapup", title: "ลูกชิบะไข่มุก", reqLevel: 1 },
      { stage: 2, name: "Bobashiba", title: "อัศวินชิบะชานม", reqLevel: 5 },
      { stage: 3, name: "King Boba", title: "ราชาชิบะทองคำ", reqLevel: 10 },
      { stage: 4, name: "Mega Shogun Boba", title: "🧬 เมก้าโชกุนซามูไร", reqLevel: 15, isMega: true }
    ],
    "star-fox": [
      { stage: 1, name: "Kitstar", title: "ลูกจิ้งจอกดาว", reqLevel: 1 },
      { stage: 2, name: "Astral Fox", title: "จิ้งจอกสามหางดารา", reqLevel: 5 },
      { stage: 3, name: "Kitsune Nova", title: "จิ้งจอกห้าหางโนวา", reqLevel: 10 },
      { stage: 4, name: "Mega Cyber Kitsune", title: "🧬 เมก้าไซเบอร์นีออน", reqLevel: 15, isMega: true }
    ],
    "cosmic-slime": [
      { stage: 1, name: "Droplime", title: "สไลม์น้อยอวกาศ", reqLevel: 1 },
      { stage: 2, name: "Nebula Slime", title: "สไลม์วงแหวนดาวเสาร์", reqLevel: 5 },
      { stage: 3, name: "Galaxy Slime", title: "สไลม์กาแล็กซี", reqLevel: 10 },
      { stage: 4, name: "Mega Void Emperor", title: "🧬 เมก้าจอมมารหลุมดำ", reqLevel: 15, isMega: true }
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
    return `
      <svg class="pet-live-svg evo-form-${evoStage}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        ${
          isMega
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
    return `
      <svg class="pet-live-svg evo-form-${evoStage}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        ${
          isMega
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
    return `
      <svg class="pet-live-svg evo-form-${evoStage}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        ${
          isMega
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

  function renderPetSvg(petId, accId = "none", evoStage = 1) {
    const s = Math.max(1, Math.min(4, Number(evoStage) || 1));
    if (petId === "boba-shiba") return renderBobaShiba(accId, s);
    if (petId === "star-fox") return renderStarFox(accId, s);
    if (petId === "cosmic-slime") return renderCosmicSlime(accId, s);
    return renderMochiCat(accId, s);
  }

  window.MyHavenPetSvg = {
    EVO_LINES,
    getEvoLine,
    renderPetSvg
  };
})();
