/**
 * MyHaven — Ambient Atmosphere Themes (Feature 25)
 * Themes: default | rainy (Rainy Cafe) | sakura (Sakura Night) | cyber (Cyber Neon) | sunset (Sunset Beach)
 * Renders lightweight 60fps canvas particles & CSS atmosphere variables without blocking UI.
 */
(function () {
  const { storage, toast } = window.MyHaven;
  const ATMO_KEY = "myhaven_atmosphere_theme_v1";

  const THEMES = [
    { id: "doomsday", icon: "💚", name: "Doomsday", desc: "ละอองเพลิงมรกต & ประกายทองมัลติเวิร์ส" },
    { id: "default", icon: "✨", name: "Classic", desc: "บรรยากาศปกติสะอาดตา" },
    { id: "rainy", icon: "🌧️", name: "Rainy Cafe", desc: "ฝนโปรยเบาๆ โทนคาเฟ่อุ่น" },
    { id: "sakura", icon: "🌸", name: "Sakura Night", desc: "กลีบซากุระปลิวกลางคืน" },
    { id: "cyber", icon: "🌆", name: "Cyber Neon", desc: "ละอองนีออนไซเบอร์พังก์" },
    { id: "sunset", icon: "🌅", name: "Sunset Beach", desc: "ละอองแสงทองริมทะเล" }
  ];

  let currentTheme = storage.get(ATMO_KEY, "doomsday");
  if (!THEMES.some((t) => t.id === currentTheme)) currentTheme = "doomsday";

  let canvas = null;
  let ctx = null;
  let rafId = null;
  let particles = [];
  let menuOpen = false;

  function ensureCanvas() {
    if (canvas) return canvas;
    canvas = document.createElement("canvas");
    canvas.id = "atmosphere-canvas";
    canvas.className = "atmosphere-canvas";
    canvas.setAttribute("aria-hidden", "true");
    document.body.appendChild(canvas);
    ctx = canvas.getContext("2d");
    resizeCanvas();
    let resizeTimer = null;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resizeCanvas, 150);
    });
    return canvas;
  }

  function resizeCanvas() {
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    canvas.style.width = `${window.innerWidth}px`;
    canvas.style.height = `${window.innerHeight}px`;
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function seedParticles(themeId) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    particles = [];
    if (themeId === "default") return;

    if (themeId === "doomsday") {
      const count = Math.min(58, Math.max(28, Math.floor(w / 26)));
      const palette = ["#22c55e", "#4ade80", "#fde047", "#f59e0b", "#bbf7d0"];
      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: 1.8 + Math.random() * 3.4,
          vx: (Math.random() - 0.5) * 0.85,
          vy: -0.7 - Math.random() * 1.4,
          pulse: Math.random() * Math.PI * 2,
          alpha: 0.35 + Math.random() * 0.5,
          color: palette[i % palette.length]
        });
      }
    } else if (themeId === "rainy") {
      const count = Math.min(75, Math.max(35, Math.floor(w / 20)));
      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          len: 12 + Math.random() * 14,
          vx: -1.8 - Math.random() * 1.2,
          vy: 7 + Math.random() * 5,
          alpha: 0.14 + Math.random() * 0.22
        });
      }
    } else if (themeId === "sakura") {
      const count = Math.min(42, Math.max(20, Math.floor(w / 38)));
      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: 4 + Math.random() * 4.5,
          vx: -0.4 - Math.random() * 0.6,
          vy: 0.7 + Math.random() * 0.9,
          angle: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 0.04,
          sway: Math.random() * Math.PI * 2,
          alpha: 0.35 + Math.random() * 0.4
        });
      }
    } else if (themeId === "cyber") {
      const count = Math.min(48, Math.max(24, Math.floor(w / 32)));
      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          size: 1.8 + Math.random() * 2.8,
          vx: (Math.random() - 0.5) * 0.5,
          vy: -0.6 - Math.random() * 1.1,
          color: i % 2 === 0 ? "#22d3ee" : "#e879f9",
          alpha: 0.25 + Math.random() * 0.45
        });
      }
    } else if (themeId === "sunset") {
      const count = Math.min(40, Math.max(20, Math.floor(w / 38)));
      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: 2 + Math.random() * 4,
          vx: 0.15 + Math.random() * 0.35,
          vy: -0.25 - Math.random() * 0.45,
          pulse: Math.random() * Math.PI * 2,
          color: i % 2 === 0 ? "#fbbf24" : "#fb7185",
          alpha: 0.2 + Math.random() * 0.35
        });
      }
    }
  }

  function tick() {
    if (!ctx || !canvas || currentTheme === "default") {
      rafId = null;
      return;
    }
    if (document.hidden) {
      rafId = requestAnimationFrame(tick);
      return;
    }

    const w = window.innerWidth;
    const h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);

    if (currentTheme === "rainy") {
      const isDark = document.documentElement.getAttribute("data-theme") === "dark";
      ctx.lineWidth = 1.2;
      ctx.lineCap = "round";
      for (const p of particles) {
        ctx.strokeStyle = isDark ? `rgba(147, 197, 253, ${p.alpha})` : `rgba(59, 130, 246, ${p.alpha})`;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + p.vx * 1.6, p.y + p.len);
        ctx.stroke();
        p.x += p.vx;
        p.y += p.vy;
        if (p.y > h + 20 || p.x < -20) {
          p.x = Math.random() * (w + 120);
          p.y = -20;
        }
      }
    } else if (currentTheme === "sakura") {
      for (const p of particles) {
        p.sway += 0.025;
        p.x += p.vx + Math.sin(p.sway) * 0.65;
        p.y += p.vy;
        p.angle += p.spin;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.fillStyle = `rgba(244, 114, 182, ${p.alpha})`;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.r, p.r * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        if (p.y > h + 16 || p.x < -20) {
          p.x = Math.random() * (w + 80);
          p.y = -14;
        }
      }
    } else if (currentTheme === "cyber") {
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 8;
        ctx.fillRect(p.x, p.y, p.size, p.size * 2.4);
        ctx.shadowBlur = 0;
        ctx.globalAlpha = 1;
        if (p.y < -15) {
          p.x = Math.random() * w;
          p.y = h + 15;
        }
      }
    } else if (currentTheme === "doomsday") {
      for (const p of particles) {
        p.pulse += 0.05;
        p.x += p.vx + Math.sin(p.pulse) * 0.35;
        p.y += p.vy;
        const a = p.alpha * (0.55 + 0.45 * Math.sin(p.pulse));
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.globalAlpha = 1;
        if (p.y < -18) {
          p.x = Math.random() * w;
          p.y = h + 18;
        }
      }
    } else if (currentTheme === "sunset") {
      for (const p of particles) {
        p.pulse += 0.03;
        p.x += p.vx;
        p.y += p.vy;
        const a = p.alpha * (0.65 + 0.35 * Math.sin(p.pulse));
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        if (p.y < -16 || p.x > w + 16) {
          p.x = Math.random() * w;
          p.y = h + 16;
        }
      }
    }

    rafId = requestAnimationFrame(tick);
  }

  function applyAtmosphere(themeId, announce = false) {
    if (!THEMES.some((t) => t.id === themeId)) themeId = "default";
    currentTheme = themeId;
    storage.set(ATMO_KEY, themeId);

    if (themeId === "default") {
      document.documentElement.removeAttribute("data-atmosphere");
    } else {
      document.documentElement.setAttribute("data-atmosphere", themeId);
    }

    ensureCanvas();
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }

    if (themeId === "default") {
      if (ctx && canvas) ctx.clearRect(0, 0, canvas.width, canvas.height);
      canvas.style.display = "none";
    } else {
      canvas.style.display = "block";
      seedParticles(themeId);
      rafId = requestAnimationFrame(tick);
    }

    updatePickerButton();

    if (announce) {
      const meta = THEMES.find((t) => t.id === themeId);
      if (meta) toast(`${meta.icon} เปลี่ยนบรรยากาศเป็น ${meta.name} แล้ว!`, "success");
    }
  }

  function updatePickerButton() {
    const btn = document.getElementById("atmosphere-toggle-btn");
    const meta = THEMES.find((t) => t.id === currentTheme) || THEMES[0];
    if (btn) {
      btn.textContent = meta.icon;
      btn.title = `บรรยากาศหน้าเว็บ: ${meta.name} (คลิกเพื่อเปลี่ยน)`;
    }
    const menu = document.getElementById("atmosphere-popover");
    if (menu) {
      menu.querySelectorAll("[data-atmo-id]").forEach((el) => {
        el.classList.toggle("is-active", el.dataset.atmoId === currentTheme);
      });
    }
  }

  function closeMenu() {
    menuOpen = false;
    const menu = document.getElementById("atmosphere-popover");
    if (menu) menu.hidden = true;
  }

  function mountTopbarPicker() {
    const themeBtn = document.getElementById("theme-toggle-btn");
    if (!themeBtn || document.getElementById("atmosphere-toggle-btn")) return;

    const wrap = document.createElement("div");
    wrap.className = "atmosphere-picker-wrap";

    const btn = document.createElement("button");
    btn.type = "button";
    btn.id = "atmosphere-toggle-btn";
    btn.className = "theme-toggle-btn atmosphere-btn";
    btn.setAttribute("aria-label", "เปลี่ยนธีมบรรยากาศ");

    const popover = document.createElement("div");
    popover.id = "atmosphere-popover";
    popover.className = "atmosphere-popover";
    popover.hidden = true;
    popover.innerHTML = `
      <div class="atmosphere-popover-head">🌦️ ธีมบรรยากาศ</div>
      ${THEMES.map(
        (t) => `
          <button type="button" class="atmosphere-option ${t.id === currentTheme ? "is-active" : ""}" data-atmo-id="${t.id}">
            <span class="atmo-opt-ico">${t.icon}</span>
            <span class="atmo-opt-text">
              <strong>${t.name}</strong>
              <small>${t.desc}</small>
            </span>
          </button>
        `
      ).join("")}
    `;

    wrap.appendChild(btn);
    wrap.appendChild(popover);
    themeBtn.parentNode.insertBefore(wrap, themeBtn);

    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      menuOpen = !menuOpen;
      popover.hidden = !menuOpen;
    });

    popover.querySelectorAll("[data-atmo-id]").forEach((opt) => {
      opt.addEventListener("click", (e) => {
        e.stopPropagation();
        applyAtmosphere(opt.dataset.atmoId, true);
        closeMenu();
      });
    });

    document.addEventListener("click", (e) => {
      if (menuOpen && !wrap.contains(e.target)) closeMenu();
    });
  }

  window.MyHavenAtmosphere = {
    getThemes: () => THEMES.slice(),
    getCurrent: () => currentTheme,
    setTheme: (id) => applyAtmosphere(id, true)
  };

  document.addEventListener("DOMContentLoaded", () => {
    mountTopbarPicker();
    applyAtmosphere(currentTheme, false);
  });
})();
