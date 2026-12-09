/**
 * MyHaven — Home View Modules (Phase 1)
 * 1. Pomodoro Timer + Session Counter
 * 2. Ambient Sound Mixer (with graceful missing-file fallback)
 * 3. Quick To-Do
 * 4. Sticky Notes (auto-save)
 * 5. Daily Meal Randomizer
 */
(function () {
  const { storage, escapeHtml, toast, icon } = window.MyHaven;

  /* ==================== 1. POMODORO TIMER ==================== */
  const POMO_SESSIONS_KEY = "myhaven_pomo_sessions";
  const POMO_MODES = {
    focus: { minutes: 25, label: "WORK SESSION" },
    short: { minutes: 5, label: "SHORT BREAK" },
    long: { minutes: 15, label: "LONG BREAK" }
  };
  const POMO_CIRCUMFERENCE = 2 * Math.PI * 96;

  let pomoState = {
    mode: "focus",
    remainingSec: POMO_MODES.focus.minutes * 60,
    running: false,
    intervalId: null,
    sessions: storage.get(POMO_SESSIONS_KEY, 0)
  };

  function formatMMSS(totalSec) {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  function renderPomodoro() {
    const displayEl = document.getElementById("pomo-display");
    const labelEl = document.getElementById("pomo-mode-label");
    const toggleBtn = document.getElementById("pomo-toggle-btn");
    const ringEl = document.getElementById("pomo-ring");
    const sessionsEl = document.getElementById("pomo-sessions-badge");
    if (!displayEl) return;

    displayEl.textContent = formatMMSS(pomoState.remainingSec);
    labelEl.textContent = POMO_MODES[pomoState.mode].label;
    toggleBtn.textContent = pomoState.running ? "Pause" : "Start";
    ringEl.classList.toggle("is-running", pomoState.running);
    sessionsEl.textContent = `${pomoState.sessions} sessions`;

    const arcEl = document.getElementById("pomo-progress-arc");
    if (arcEl) {
      const totalSec = POMO_MODES[pomoState.mode].minutes * 60;
      const ratio = totalSec > 0 ? pomoState.remainingSec / totalSec : 1;
      arcEl.style.strokeDashoffset = String(POMO_CIRCUMFERENCE * (1 - ratio));
    }

    document.querySelectorAll("[data-pomo-mode]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.pomoMode === pomoState.mode);
    });
  }

  function stopPomodoroInterval() {
    if (pomoState.intervalId) {
      clearInterval(pomoState.intervalId);
      pomoState.intervalId = null;
    }
    pomoState.running = false;
  }

  function initPomodoro() {
    const toggleBtn = document.getElementById("pomo-toggle-btn");
    const resetBtn = document.getElementById("pomo-reset-btn");
    if (!toggleBtn) return;

    document.querySelectorAll("[data-pomo-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextMode = btn.dataset.pomoMode;
        if (!POMO_MODES[nextMode]) return;
        stopPomodoroInterval();
        pomoState.mode = nextMode;
        pomoState.remainingSec = POMO_MODES[nextMode].minutes * 60;
        renderPomodoro();
      });
    });

    toggleBtn.addEventListener("click", () => {
      if (pomoState.running) {
        stopPomodoroInterval();
        renderPomodoro();
        return;
      }

      pomoState.running = true;
      pomoState.intervalId = setInterval(() => {
        if (pomoState.remainingSec > 0) {
          pomoState.remainingSec -= 1;
          renderPomodoro();
          return;
        }

        stopPomodoroInterval();
        playPomodoroChime();
        if (pomoState.mode === "focus") {
          pomoState.sessions += 1;
          storage.set(POMO_SESSIONS_KEY, pomoState.sessions);
          toast("จบรอบ Focus แล้ว! พักสายตาสักนิดนะ 🎉 (+1 เหรียญกาชา ✦)", "success");
          window.MyHavenGacha?.earnToken?.("จบรอบ Pomodoro Focus", { silent: true, fromTask: true });
        } else {
          toast("หมดเวลาพักแล้ว กลับมาลุยกันต่อ ✨", "success");
        }
        pomoState.remainingSec = POMO_MODES[pomoState.mode].minutes * 60;
        renderPomodoro();
      }, 1000);

      renderPomodoro();
    });

    resetBtn.addEventListener("click", () => {
      stopPomodoroInterval();
      pomoState.remainingSec = POMO_MODES[pomoState.mode].minutes * 60;
      renderPomodoro();
    });

    renderPomodoro();
  }

  /* ==================== 2. AMBIENT SOUND MIXER (MP3 + WEB AUDIO SYNTH) ==================== */
  const SOUND_PREFS_KEY = "myhaven_sound_prefs";
  const SOUND_TRACKS = [
    { id: "rain", name: "Rain", ico: "🌧️", color: "#4D7C5F", src: "assets/sounds/rain.mp3" },
    { id: "cafe", name: "Café", ico: "☕", color: "#57534E", src: "assets/sounds/cafe.mp3" },
    { id: "lofi", name: "Lo-fi", ico: "💿", color: "#9A6B53", src: "assets/sounds/lofi.mp3" }
  ];

  const savedVolumes = storage.get(SOUND_PREFS_KEY, { rain: 55, cafe: 45, lofi: 50 });
  const audioPlayers = {};
  let sharedAudioCtx = null;

  function getAudioContext() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === "suspended") {
      sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  }

  function playPomodoroChime() {
    const ctx = getAudioContext();
    if (!ctx) return;
    const notes = [523.25, 659.25, 783.99]; // C5 - E5 - G5 soft bell
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      const t = ctx.currentTime + idx * 0.16;
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(0.14, t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.9);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.95);
    });
  }

  function createNoiseBuffer(ctx, type = "pink", durationSec = 3) {
    const bufferSize = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    if (type === "brown") {
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 3.2;
      }
    } else {
      // Pink noise (cozy rain texture)
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
        b6 = white * 0.115926;
      }
    }
    return buffer;
  }

  function startSynthTrack(trackId, volumePercent) {
    const ctx = getAudioContext();
    if (!ctx) return null;

    const masterGain = ctx.createGain();
    const maxScale = trackId === "lofi" ? 0.22 : trackId === "rain" ? 0.32 : 0.28;
    masterGain.gain.setValueAtTime((volumePercent / 100) * maxScale, ctx.currentTime);
    masterGain.connect(ctx.destination);

    const stopHandles = [];
    const intervals = [];

    if (trackId === "rain") {
      const src = ctx.createBufferSource();
      src.buffer = createNoiseBuffer(ctx, "pink", 4);
      src.loop = true;

      const bandpass = ctx.createBiquadFilter();
      bandpass.type = "bandpass";
      bandpass.frequency.value = 1150;
      bandpass.Q.value = 0.55;

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = "lowpass";
      lowpass.frequency.value = 3400;

      src.connect(bandpass);
      bandpass.connect(lowpass);
      lowpass.connect(masterGain);
      src.start();
      stopHandles.push(() => { try { src.stop(); } catch {} });
    } else if (trackId === "cafe") {
      // Warm cozy coffee shop murmur + subtle cup/chatter shimmer
      const src = ctx.createBufferSource();
      src.buffer = createNoiseBuffer(ctx, "brown", 4);
      src.loop = true;

      const warmFilter = ctx.createBiquadFilter();
      warmFilter.type = "bandpass";
      warmFilter.frequency.value = 420;
      warmFilter.Q.value = 0.7;

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 0.22;
      lfoGain.gain.value = 120;
      lfo.connect(lfoGain);
      lfoGain.connect(warmFilter.frequency);

      src.connect(warmFilter);
      warmFilter.connect(masterGain);
      src.start();
      lfo.start();
      stopHandles.push(() => {
        try { src.stop(); } catch {}
        try { lfo.stop(); } catch {}
      });
    } else if (trackId === "lofi") {
      // Warm Lo-fi electric piano chord progression (Cmaj7 -> Am7 -> Dm7 -> G7) + soft vinyl hiss
      const hiss = ctx.createBufferSource();
      hiss.buffer = createNoiseBuffer(ctx, "pink", 3);
      hiss.loop = true;
      const hissGain = ctx.createGain();
      hissGain.gain.value = 0.08;
      const hissFilter = ctx.createBiquadFilter();
      hissFilter.type = "highpass";
      hissFilter.frequency.value = 1800;
      hiss.connect(hissFilter);
      hissFilter.connect(hissGain);
      hissGain.connect(masterGain);
      hiss.start();
      stopHandles.push(() => { try { hiss.stop(); } catch {} });

      const chords = [
        [261.63, 329.63, 392.00, 493.88], // Cmaj7
        [220.00, 261.63, 329.63, 392.00], // Am7
        [293.66, 349.23, 440.00, 523.25], // Dm7
        [196.00, 246.94, 293.66, 349.23]  // G7
      ];
      let chordIdx = 0;

      const playChord = () => {
        const now = ctx.currentTime;
        const freqs = chords[chordIdx % chords.length];
        chordIdx += 1;

        freqs.forEach((f, i) => {
          const osc = ctx.createOscillator();
          const noteGain = ctx.createGain();
          const lp = ctx.createBiquadFilter();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(f, now + i * 0.03);
          lp.type = "lowpass";
          lp.frequency.value = 950;

          noteGain.gain.setValueAtTime(0.0001, now + i * 0.03);
          noteGain.gain.linearRampToValueAtTime(0.16, now + i * 0.03 + 0.08);
          noteGain.gain.exponentialRampToValueAtTime(0.001, now + 2.55);

          osc.connect(lp);
          lp.connect(noteGain);
          noteGain.connect(masterGain);
          osc.start(now + i * 0.03);
          osc.stop(now + 2.65);
        });
      };

      playChord();
      const iv = setInterval(playChord, 2600);
      intervals.push(iv);
    }

    return {
      setVolume(volPercent) {
        const target = (volPercent / 100) * maxScale;
        masterGain.gain.setTargetAtTime(target, ctx.currentTime, 0.05);
      },
      stop() {
        intervals.forEach((iv) => clearInterval(iv));
        stopHandles.forEach((fn) => fn());
        try {
          masterGain.disconnect();
        } catch {
          // ignore
        }
      }
    };
  }

  function createSafeAudioTrack(track) {
    const audio = new Audio();
    audio.loop = true;
    audio.preload = "none";
    const vol = typeof savedVolumes[track.id] === "number" ? savedVolumes[track.id] : 50;
    audio.volume = vol / 100;

    return {
      id: track.id,
      audio,
      synth: null,
      useSynth: false,
      volume: vol,
      playing: false
    };
  }

  function stopTrackPlayer(player) {
    if (!player) return;
    player.audio.pause();
    if (player.synth) {
      player.synth.stop();
      player.synth = null;
    }
    player.playing = false;
  }

  function startSynthFallback(trackId, player) {
    player.useSynth = true;
    if (player.synth) player.synth.stop();
    player.synth = startSynthTrack(trackId, player.volume);
    player.playing = Boolean(player.synth);
    renderSoundMixer();
  }

  function toggleTrack(trackId) {
    const track = SOUND_TRACKS.find((t) => t.id === trackId);
    const player = audioPlayers[trackId];
    if (!track || !player) return;

    if (player.playing) {
      stopTrackPlayer(player);
      renderSoundMixer();
      return;
    }

    if (player.volume === 0) {
      player.volume = 50;
      savedVolumes[trackId] = 50;
      storage.set(SOUND_PREFS_KEY, savedVolumes);
    }

    if (player.useSynth) {
      startSynthFallback(trackId, player);
      return;
    }

    if (!player.audio.getAttribute("src")) {
      player.audio.src = track.src;
    }

    player.audio.volume = player.volume / 100;
    const playPromise = player.audio.play();
    if (playPromise && typeof playPromise.then === "function") {
      playPromise
        .then(() => {
          player.playing = true;
          renderSoundMixer();
        })
        .catch(() => {
          // Automatically fall back to built-in Web Audio ambient synthesizer
          startSynthFallback(trackId, player);
        });
    } else {
      startSynthFallback(trackId, player);
    }
  }

  function renderSoundMixer() {
    const container = document.getElementById("sound-tracks-list");
    if (!container) return;

    container.innerHTML = SOUND_TRACKS.map((track) => {
      const player = audioPlayers[track.id];
      const bgTrack = `linear-gradient(to right, ${track.color} 0%, ${track.color} ${player.volume}%, var(--track-empty, #ECEAE4) ${player.volume}%, var(--track-empty, #ECEAE4) 100%)`;

      return `
        <div class="ambient-row-clean">
          <button
            type="button"
            class="ambient-label-btn ${player.playing ? "is-playing" : ""}"
            data-sound-toggle="${track.id}"
            title="คลิกเพื่อเล่น/หยุดเสียง ${escapeHtml(track.name)}"
          >
            ${icon(track.id, "is-sm")}<span>${escapeHtml(track.name)}${player.playing ? " •" : ""}</span>
          </button>
          <input
            type="range"
            min="0"
            max="100"
            value="${player.volume}"
            class="ambient-range"
            style="--slider-accent:${track.color};background:${bgTrack};"
            data-sound-slider="${track.id}"
            aria-label="ระดับเสียง ${escapeHtml(track.name)}"
          />
        </div>
      `;
    }).join("");

    container.querySelectorAll("[data-sound-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => toggleTrack(btn.dataset.soundToggle));
    });

    container.querySelectorAll("[data-sound-slider]").forEach((slider) => {
      slider.addEventListener("input", (e) => {
        const id = slider.dataset.soundSlider;
        const val = Number(e.target.value);
        const player = audioPlayers[id];
        const track = SOUND_TRACKS.find((t) => t.id === id);
        if (!player || !track) return;
        player.volume = val;
        player.audio.volume = val / 100;
        if (player.synth) {
          player.synth.setVolume(val);
        }
        savedVolumes[id] = val;
        storage.set(SOUND_PREFS_KEY, savedVolumes);
        slider.style.background = `linear-gradient(to right, ${track.color} 0%, ${track.color} ${val}%, var(--track-empty, #ECEAE4) ${val}%, var(--track-empty, #ECEAE4) 100%)`;
        if (val > 0 && !player.playing) {
          toggleTrack(id);
        } else if (val === 0 && player.playing) {
          toggleTrack(id);
        }
      });
    });
  }

  function initSoundMixer() {
    SOUND_TRACKS.forEach((track) => {
      audioPlayers[track.id] = createSafeAudioTrack(track);
    });

    const stopAllBtn = document.getElementById("ambience-stop-all");
    if (stopAllBtn) {
      stopAllBtn.addEventListener("click", () => {
        Object.values(audioPlayers).forEach((p) => stopTrackPlayer(p));
        renderSoundMixer();
      });
    }

    renderSoundMixer();
  }

  /* ==================== 3. QUICK TO-DO ==================== */
  const TODOS_KEY = "myhaven_todos";
  let todos = storage.get(TODOS_KEY, [
    { id: "todo-1", text: "เช็กลิสต์หนังใน Vault คืนนี้", done: false },
    { id: "todo-2", text: "โฟกัสงาน 1 รอบ Pomodoro", done: false }
  ]);

  function saveTodos() {
    storage.set(TODOS_KEY, todos);
  }

  function renderTodos() {
    const listEl = document.getElementById("todo-list");
    const countEl = document.getElementById("todo-remaining-pill");
    if (!listEl) return;

    const remaining = todos.filter((t) => !t.done).length;
    countEl.textContent = `${remaining} left`;

    if (todos.length === 0) {
      listEl.innerHTML = `<li class="empty-state">No tasks yet</li>`;
      return;
    }

    listEl.innerHTML = todos
      .map(
        (item) => `
        <li class="todo-item ${item.done ? "is-done" : ""}">
          <input
            type="checkbox"
            class="todo-check"
            data-todo-toggle="${escapeHtml(item.id)}"
            ${item.done ? "checked" : ""}
            aria-label="ทำเครื่องหมายว่าเสร็จ"
          />
          <span class="todo-text">${escapeHtml(item.text)}</span>
          <button
            type="button"
            class="icon-del-btn"
            data-todo-delete="${escapeHtml(item.id)}"
            title="ลบรายการ"
          >✕</button>
        </li>
      `
      )
      .join("");

    listEl.querySelectorAll("[data-todo-toggle]").forEach((chk) => {
      chk.addEventListener("change", () => {
        const id = chk.dataset.todoToggle;
        let newlyRewarded = false;
        todos = todos.map((t) => {
          if (t.id !== id) return t;
          const shouldReward = chk.checked && !t.rewarded;
          if (shouldReward) newlyRewarded = true;
          return { ...t, done: chk.checked, rewarded: t.rewarded || shouldReward };
        });
        saveTodos();
        renderTodos();
        if (newlyRewarded) {
          window.MyHavenGacha?.earnToken?.("ทำ To-Do เสร็จ", { fromTask: true });
        }
      });
    });

    listEl.querySelectorAll("[data-todo-delete]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.todoDelete;
        todos = todos.filter((t) => t.id !== id);
        saveTodos();
        renderTodos();
      });
    });
  }

  function initTodos() {
    const form = document.getElementById("todo-form");
    const input = document.getElementById("todo-input");
    if (!form) return;

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const text = input.value.trim();
      if (!text) return;
      todos.unshift({ id: `todo-${Date.now()}`, text, done: false });
      input.value = "";
      saveTodos();
      renderTodos();
    });

    renderTodos();
  }

  /* ==================== 4. STICKY NOTES (AUTO-SAVE) ==================== */
  const STICKY_KEY = "myhaven_sticky_notes";
  const STICKY_TONES = ["peach", "violet", "yellow", "lime"];

  let stickyNotes = storage.get(STICKY_KEY, [
    { id: "note-1", tone: "peach", text: "Idea:\nPersonal OS combining focus, watch party, backlog, and food roll!" },
    { id: "note-2", tone: "violet", text: "คืนนี้ดูหนังเรื่องไหนดี ลองสุ่มใน Vault แล้วส่งเข้าแชทเลย!" }
  ]);

  let saveStatusTimer = null;

  function showStickySavedStatus(text) {
    const el = document.getElementById("sticky-save-status");
    if (!el) return;
    el.textContent = text;
  }

  function renderStickyNotes() {
    const board = document.getElementById("sticky-board");
    if (!board) return;

    if (stickyNotes.length === 0) {
      board.innerHTML = `<div class="empty-state">No notes yet</div>`;
      return;
    }

    board.innerHTML = stickyNotes
      .map(
        (note, idx) => `
        <div class="sticky-note tone-${escapeHtml(note.tone || "yellow")}">
          <div class="sticky-note-top">
            <span>NOTE #${idx + 1}</span>
            <button
              type="button"
              class="icon-del-btn"
              data-sticky-del="${escapeHtml(note.id)}"
              title="ลบโน้ต"
            >✕</button>
          </div>
          <textarea
            class="sticky-textarea"
            data-sticky-id="${escapeHtml(note.id)}"
            placeholder="พิมพ์โน้ตตรงนี้..."
          >${escapeHtml(note.text)}</textarea>
        </div>
      `
      )
      .join("");

    board.querySelectorAll("[data-sticky-id]").forEach((area) => {
      area.addEventListener("input", () => {
        const id = area.dataset.stickyId;
        stickyNotes = stickyNotes.map((n) => (n.id === id ? { ...n, text: area.value } : n));
        showStickySavedStatus("กำลังบันทึก...");
        storage.set(STICKY_KEY, stickyNotes);
        clearTimeout(saveStatusTimer);
        saveStatusTimer = setTimeout(() => showStickySavedStatus("บันทึกแล้ว"), 300);
      });
    });

    board.querySelectorAll("[data-sticky-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.stickyDel;
        stickyNotes = stickyNotes.filter((n) => n.id !== id);
        storage.set(STICKY_KEY, stickyNotes);
        renderStickyNotes();
      });
    });
  }

  function initStickyNotes() {
    const addBtn = document.getElementById("add-sticky-btn");
    if (!addBtn) return;

    addBtn.addEventListener("click", () => {
      const nextTone = STICKY_TONES[stickyNotes.length % STICKY_TONES.length];
      stickyNotes.unshift({
        id: `note-${Date.now()}`,
        tone: nextTone,
        text: ""
      });
      storage.set(STICKY_KEY, stickyNotes);
      renderStickyNotes();
      const firstTextarea = document.querySelector("#sticky-board .sticky-textarea");
      if (firstTextarea) firstTextarea.focus();
    });

    renderStickyNotes();
  }

  /* ==================== 5. DAILY MEAL RANDOMIZER ==================== */
  const MEALS_KEY = "myhaven_meals";
  const MEAL_HISTORY_KEY = "myhaven_meal_history";

  const DEFAULT_MEALS = [
    { id: "m1", name: "ข้าวกะเพราหมูกรอบไข่ดาว", budget: "ประหยัด" },
    { id: "m2", name: "ก๋วยเตี๋ยวต้มยำน้ำข้น", budget: "ประหยัด" },
    { id: "m3", name: "ข้าวไข่ข้นกุ้ง", budget: "ประหยัด" },
    { id: "m4", name: "ส้มตำ + ไก่ย่าง + ข้าวเหนียว", budget: "ปานกลาง" },
    { id: "m5", name: "ราเมนทงคตสึ", budget: "ปานกลาง" },
    { id: "m6", name: "ยำแซ่บหมูยอไข่แดงเค็ม", budget: "ปานกลาง" },
    { id: "m7", name: "ชาบู / หมูกระทะบุฟเฟต์", budget: "จัดเต็ม" },
    { id: "m8", name: "ซูชิ / แซลมอนซาชิมิ", budget: "จัดเต็ม" }
  ];

  let meals = storage.get(MEALS_KEY, DEFAULT_MEALS);
  let mealHistory = storage.get(MEAL_HISTORY_KEY, []);
  let currentBudgetFilter = "all";

  function getFilteredMeals() {
    if (currentBudgetFilter === "all") return meals;
    return meals.filter((m) => m.budget === currentBudgetFilter);
  }

  function renderMealModule() {
    const poolCountEl = document.getElementById("meal-pool-count");
    const historyEl = document.getElementById("meal-history-list");
    const poolEl = document.getElementById("meal-pool-list");
    if (!poolCountEl) return;

    const filtered = getFilteredMeals();
    poolCountEl.textContent = `${filtered.length} items`;

    document.querySelectorAll("[data-budget]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.budget === currentBudgetFilter);
    });

    if (mealHistory.length === 0) {
      historyEl.innerHTML = `<li class="empty-state">ยังไม่มีประวัติการสุ่ม</li>`;
    } else {
      historyEl.innerHTML = mealHistory
        .map(
          (item) => `
          <li class="meal-history-item">
            <span>${escapeHtml(item.name)}</span>
            <span class="tier-tag">${escapeHtml(item.budget)}</span>
          </li>
        `
        )
        .join("");
    }

    if (meals.length === 0) {
      poolEl.innerHTML = `<li class="empty-state">ไม่มีรายการเมนู</li>`;
    } else {
      poolEl.innerHTML = meals
        .map(
          (item) => `
          <li class="meal-pool-item">
            <span>${escapeHtml(item.name)}</span>
            <div style="display:flex;align-items:center;gap:6px;">
              <span class="tier-tag">${escapeHtml(item.budget)}</span>
              <button
                type="button"
                class="icon-del-btn"
                data-meal-del="${escapeHtml(item.id)}"
                title="ลบเมนู"
              >✕</button>
            </div>
          </li>
        `
        )
        .join("");

      poolEl.querySelectorAll("[data-meal-del]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.dataset.mealDel;
          meals = meals.filter((m) => m.id !== id);
          storage.set(MEALS_KEY, meals);
          renderMealModule();
        });
      });
    }
  }

  function initMealRandomizer() {
    const randomizeBtn = document.getElementById("meal-randomize-btn");
    const addForm = document.getElementById("meal-add-form");
    const nameInput = document.getElementById("meal-name-input");
    const budgetSelect = document.getElementById("meal-budget-select");
    const clearHistBtn = document.getElementById("clear-meal-history-btn");
    const resultBox = document.getElementById("meal-result-box");
    const resultName = document.getElementById("meal-result-name");
    const resultTier = document.getElementById("meal-result-tier");
    const sendChatBtn = document.getElementById("meal-send-chat-btn");
    if (!randomizeBtn) return;

    let currentPickedMeal =
      mealHistory.length > 0
        ? mealHistory[0]
        : { name: "กะเพราหมูกรอบ + ไข่ดาว", budget: "ประหยัด" };

    if (currentPickedMeal) {
      resultName.textContent = currentPickedMeal.name;
      resultTier.textContent = `งบ: ${currentPickedMeal.budget}`;
    }

    document.querySelectorAll("[data-budget]").forEach((btn) => {
      btn.addEventListener("click", () => {
        currentBudgetFilter = btn.dataset.budget;
        renderMealModule();
      });
    });

    randomizeBtn.addEventListener("click", () => {
      const pool = getFilteredMeals();
      if (pool.length === 0) {
        toast("ไม่มีเมนูในช่วงงบที่เลือก ลองเพิ่มเมนูใหม่ดูนะ!", "warn");
        return;
      }

      resultBox.classList.add("is-rolling");
      setTimeout(() => resultBox.classList.remove("is-rolling"), 180);

      const picked = pool[Math.floor(Math.random() * pool.length)];
      currentPickedMeal = picked;
      resultName.textContent = picked.name;
      resultTier.textContent = `งบ: ${picked.budget}`;

      mealHistory.unshift({
        name: picked.name,
        budget: picked.budget,
        pickedAt: new Date().toISOString()
      });
      mealHistory = mealHistory.slice(0, 5);
      storage.set(MEAL_HISTORY_KEY, mealHistory);
      renderMealModule();
    });

    sendChatBtn?.addEventListener("click", () => {
      if (window.MyHavenHangout && typeof window.MyHavenHangout.sendMealToChat === "function") {
        window.MyHavenHangout.sendMealToChat(currentPickedMeal);
      } else {
        window.MyHaven.switchTab("chat");
      }
    });

    addForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = nameInput.value.trim();
      const budget = budgetSelect.value;
      if (!name) return;

      meals.unshift({ id: `meal-${Date.now()}`, name, budget });
      storage.set(MEALS_KEY, meals);
      nameInput.value = "";
      toast(`เพิ่ม "${name}" ลงตัวสุ่มแล้ว`, "success");
      renderMealModule();
    });

    clearHistBtn.addEventListener("click", () => {
      mealHistory = [];
      storage.set(MEAL_HISTORY_KEY, mealHistory);
      renderMealModule();
    });

    renderMealModule();
  }

  document.addEventListener("DOMContentLoaded", () => {
    initPomodoro();
    initSoundMixer();
    initTodos();
    initStickyNotes();
    initMealRandomizer();
  });
})();
