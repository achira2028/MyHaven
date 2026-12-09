/**
 * MyHaven — Arcade View (Phase 2)
 * 1. Solo Break Games (Tic-Tac-Toe vs AI, Reaction Time) -> localStorage stats & Win Streak
 * 2. Realtime 2P Room (4-digit Room Code, Invite Link, Connect 4 & Thai Checkers)
 *    synced via Firebase Realtime Database under rooms/{roomId}/game
 *    with transaction guards, turn timer, listener cleanup, and Local 2P Demo fallback.
 */
(function () {
  const { storage, escapeHtml, toast, getInviteUrl, icon } = window.MyHaven;
  const FB = window.MyHavenFirebase || { isConfigured: false, db: null };

  const SUBTAB_KEY = "myhaven_arcade_subtab";
  const TTT_STATS_KEY = "myhaven_arcade_ttt_stats";
  const REACTION_STATS_KEY = "myhaven_arcade_reaction_stats";
  const PLAYER_ID_KEY = "myhaven_player_id";
  const PLAYER_NAME_KEY = "myhaven_player_name";
  const TURN_DURATION_SEC = 25;

  function getOrCreatePlayerId() {
    let id = storage.get(PLAYER_ID_KEY, null);
    if (!id) {
      id = `u_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
      storage.set(PLAYER_ID_KEY, id);
    }
    return id;
  }

  const MY_PLAYER_ID = getOrCreatePlayerId();
  let myPlayerName = storage.get(PLAYER_NAME_KEY, "Player");

  /* =========================================================
     SOLO GAME 1: TIC-TAC-TOE (VS AI)
     ========================================================= */
  const TTT_LINES = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6]
  ];

  let tttStats = storage.get(TTT_STATS_KEY, {
    wins: 0,
    losses: 0,
    draws: 0,
    currentStreak: 0,
    bestStreak: 0
  });

  let tttState = {
    board: Array(9).fill(""),
    difficulty: "smart", // chill | smart
    aiThinking: false,
    winner: null, // X | O | draw | null
    winLine: [],
    aiTimer: null
  };

  function checkTttWinner(board) {
    for (const line of TTT_LINES) {
      const [a, b, c] = line;
      if (board[a] && board[a] === board[b] && board[a] === board[c]) {
        return { winner: board[a], line };
      }
    }
    if (board.every((cell) => cell !== "")) {
      return { winner: "draw", line: [] };
    }
    return { winner: null, line: [] };
  }

  function tttMinimax(board, isMaximizing) {
    const res = checkTttWinner(board);
    if (res.winner === "O") return 10;
    if (res.winner === "X") return -10;
    if (res.winner === "draw") return 0;

    if (isMaximizing) {
      let best = -Infinity;
      for (let i = 0; i < 9; i++) {
        if (!board[i]) {
          board[i] = "O";
          best = Math.max(best, tttMinimax(board, false));
          board[i] = "";
        }
      }
      return best;
    } else {
      let best = Infinity;
      for (let i = 0; i < 9; i++) {
        if (!board[i]) {
          board[i] = "X";
          best = Math.min(best, tttMinimax(board, true));
          board[i] = "";
        }
      }
      return best;
    }
  }

  function pickAiTttMove(board, difficulty) {
    const empty = [];
    for (let i = 0; i < 9; i++) {
      if (!board[i]) empty.push(i);
    }
    if (empty.length === 0) return -1;

    if (difficulty === "chill" && Math.random() < 0.65) {
      return empty[Math.floor(Math.random() * empty.length)];
    }

    let bestScore = -Infinity;
    let bestMove = empty[0];
    for (const idx of empty) {
      board[idx] = "O";
      const score = tttMinimax(board, false);
      board[idx] = "";
      if (score > bestScore) {
        bestScore = score;
        bestMove = idx;
      }
    }
    return bestMove;
  }

  function recordTttResult(winner) {
    if (winner === "X") {
      tttStats.wins += 1;
      tttStats.currentStreak += 1;
      tttStats.bestStreak = Math.max(tttStats.bestStreak, tttStats.currentStreak);
    } else if (winner === "O") {
      tttStats.losses += 1;
      tttStats.currentStreak = 0;
    } else if (winner === "draw") {
      tttStats.draws += 1;
    }
    storage.set(TTT_STATS_KEY, tttStats);
  }

  function resetTttGame() {
    if (tttState.aiTimer) {
      clearTimeout(tttState.aiTimer);
      tttState.aiTimer = null;
    }
    tttState.board = Array(9).fill("");
    tttState.aiThinking = false;
    tttState.winner = null;
    tttState.winLine = [];
    renderTttCard();
  }

  function handleTttCellClick(index) {
    if (tttState.winner || tttState.aiThinking || tttState.board[index]) return;

    tttState.board[index] = "X";
    let check = checkTttWinner(tttState.board);
    if (check.winner) {
      tttState.winner = check.winner;
      tttState.winLine = check.line;
      recordTttResult(check.winner);
      renderTttCard();
      return;
    }

    tttState.aiThinking = true;
    renderTttCard();

    tttState.aiTimer = setTimeout(() => {
      tttState.aiTimer = null;
      const move = pickAiTttMove([...tttState.board], tttState.difficulty);
      if (move >= 0) {
        tttState.board[move] = "O";
      }
      tttState.aiThinking = false;
      const aiCheck = checkTttWinner(tttState.board);
      if (aiCheck.winner) {
        tttState.winner = aiCheck.winner;
        tttState.winLine = aiCheck.line;
        recordTttResult(aiCheck.winner);
      }
      renderTttCard();
    }, 280);
  }

  function renderTttCard() {
    const host = document.getElementById("solo-ttt-card");
    if (!host) return;

    let statusText = tttState.aiThinking ? "AI กำลังคิด..." : "ตาของคุณ (X)";
    if (tttState.winner === "X") statusText = "🎉 คุณชนะ! Win Streak +1";
    else if (tttState.winner === "O") statusText = "😅 AI ชนะรอบนี้ ลองแก้มือดู!";
    else if (tttState.winner === "draw") statusText = "🤝 เสมอกัน!";

    host.innerHTML = `
      <div class="card-accent-bar bar-violet"></div>
      <div class="card-header">
        <div class="card-title-group">
          <span class="card-badge badge-violet">Solo 01</span>
          <h2 class="card-title">Tic-Tac-Toe</h2>
        </div>
        <span class="count-pill">Streak ${tttStats.currentStreak}</span>
      </div>

      <div class="arcade-stats-strip">
        <div class="stat-mini-box">
          <span class="stat-mini-label">ชนะ / แพ้ / เสมอ</span>
          <span class="stat-mini-value">${tttStats.wins} / ${tttStats.losses} / ${tttStats.draws}</span>
        </div>
        <div class="stat-mini-box">
          <span class="stat-mini-label">Win Streak</span>
          <span class="stat-mini-value">${tttStats.currentStreak}</span>
        </div>
        <div class="stat-mini-box">
          <span class="stat-mini-label">Best Streak</span>
          <span class="stat-mini-value">${tttStats.bestStreak}</span>
        </div>
      </div>

      <div class="ttt-toolbar">
        <div style="display:flex;gap:6px;">
          <button type="button" class="pill-chip ${tttState.difficulty === "chill" ? "is-active" : ""}" data-ttt-diff="chill">โหมดชิล</button>
          <button type="button" class="pill-chip ${tttState.difficulty === "smart" ? "is-active" : ""}" data-ttt-diff="smart">โหมดฉลาด</button>
        </div>
        <button type="button" class="text-btn" id="ttt-reset-stats">รีเซ็ตสถิติ</button>
      </div>

      <div class="ttt-status-banner">${statusText}</div>

      <div class="ttt-board">
        ${tttState.board
          .map((val, idx) => {
            const isWin = tttState.winLine.includes(idx);
            const cls = [
              "ttt-cell",
              val === "X" ? "is-x" : val === "O" ? "is-o" : "",
              isWin ? "is-win" : ""
            ]
              .filter(Boolean)
              .join(" ");
            return `
              <button
                type="button"
                class="${cls}"
                data-ttt-cell="${idx}"
                ${val || tttState.winner || tttState.aiThinking ? "disabled" : ""}
                aria-label="ช่องที่ ${idx + 1}"
              >${val}</button>
            `;
          })
          .join("")}
      </div>

      <button type="button" class="btn-pill btn-violet btn-full" id="ttt-restart-btn">เริ่มรอบใหม่</button>
    `;

    host.querySelectorAll("[data-ttt-cell]").forEach((btn) => {
      btn.addEventListener("click", () => handleTttCellClick(Number(btn.dataset.tttCell)));
    });

    host.querySelectorAll("[data-ttt-diff]").forEach((btn) => {
      btn.addEventListener("click", () => {
        tttState.difficulty = btn.dataset.tttDiff;
        resetTttGame();
      });
    });

    host.querySelector("#ttt-restart-btn")?.addEventListener("click", resetTttGame);
    host.querySelector("#ttt-reset-stats")?.addEventListener("click", () => {
      tttStats = { wins: 0, losses: 0, draws: 0, currentStreak: 0, bestStreak: 0 };
      storage.set(TTT_STATS_KEY, tttStats);
      renderTttCard();
    });
  }

  /* =========================================================
     SOLO GAME 2: REACTION TIME
     ========================================================= */
  let reactionStats = storage.get(REACTION_STATS_KEY, {
    bestMs: null,
    attempts: 0,
    totalMs: 0,
    currentStreak: 0,
    bestStreak: 0,
    history: []
  });

  let reactionState = {
    phase: "idle", // idle | waiting | ready | result | soon
    startTime: 0,
    lastMs: null,
    timerId: null
  };

  function clearReactionTimer() {
    if (reactionState.timerId) {
      clearTimeout(reactionState.timerId);
      reactionState.timerId = null;
    }
  }

  function handleReactionPadClick() {
    if (reactionState.phase === "idle" || reactionState.phase === "result" || reactionState.phase === "soon") {
      clearReactionTimer();
      reactionState.phase = "waiting";
      renderReactionCard();

      const delay = 1400 + Math.floor(Math.random() * 2400);
      reactionState.timerId = setTimeout(() => {
        reactionState.timerId = null;
        reactionState.phase = "ready";
        reactionState.startTime = performance.now();
        renderReactionCard();
      }, delay);
      return;
    }

    if (reactionState.phase === "waiting") {
      clearReactionTimer();
      reactionState.phase = "soon";
      reactionStats.currentStreak = 0;
      storage.set(REACTION_STATS_KEY, reactionStats);
      renderReactionCard();
      return;
    }

    if (reactionState.phase === "ready") {
      const elapsed = Math.max(1, Math.round(performance.now() - reactionState.startTime));
      reactionState.lastMs = elapsed;
      reactionState.phase = "result";

      reactionStats.attempts += 1;
      reactionStats.totalMs += elapsed;
      reactionStats.bestMs = reactionStats.bestMs === null ? elapsed : Math.min(reactionStats.bestMs, elapsed);
      if (elapsed <= 350) {
        reactionStats.currentStreak += 1;
        reactionStats.bestStreak = Math.max(reactionStats.bestStreak, reactionStats.currentStreak);
      } else {
        reactionStats.currentStreak = 0;
      }
      reactionStats.history = [elapsed, ...(reactionStats.history || [])].slice(0, 5);
      storage.set(REACTION_STATS_KEY, reactionStats);
      renderReactionCard();
    }
  }

  function renderReactionCard() {
    const host = document.getElementById("solo-reaction-card");
    if (!host) return;

    const avgMs = reactionStats.attempts > 0 ? Math.round(reactionStats.totalMs / reactionStats.attempts) : null;

    let mainText = "กดเพื่อเริ่มทดสอบ ⚡";
    let subText = "รอให้การ์ดเปลี่ยนเป็นสีเขียวมะนาวแล้วรีบกด!";
    if (reactionState.phase === "waiting") {
      mainText = "รอสัญญาณสีเขียว...";
      subText = "อย่าเพิ่งกดนะ!";
    } else if (reactionState.phase === "ready") {
      mainText = "กดเลย!! 🟢";
      subText = "เร็วที่สุดเท่าที่ทำได้!";
    } else if (reactionState.phase === "result") {
      mainText = `${reactionState.lastMs} ms`;
      subText =
        reactionState.lastMs <= 250
          ? "ไวระดับโปร! กดอีกครั้งเพื่อเล่นต่อ"
          : reactionState.lastMs <= 350
          ? "ไวมาก! (Streak +1) กดอีกครั้งเพื่อเล่นต่อ"
          : "ลองอีกครั้งให้ต่ำกว่า 350 ms เพื่อเก็บ Streak!";
    } else if (reactionState.phase === "soon") {
      mainText = "กดเร็วไป! (Too Soon) 😅";
      subText = "กดอีกครั้งเพื่อเริ่มใหม่";
    }

    host.innerHTML = `
      <div class="card-accent-bar bar-lime"></div>
      <div class="card-header">
        <div class="card-title-group">
          <span class="card-badge badge-lime">Solo 02</span>
          <h2 class="card-title">Reaction Time</h2>
        </div>
        <button type="button" class="text-btn" id="reaction-reset-stats">รีเซ็ตสถิติ</button>
      </div>

      <div class="arcade-stats-strip">
        <div class="stat-mini-box">
          <span class="stat-mini-label">เร็วสุด (Best)</span>
          <span class="stat-mini-value">${reactionStats.bestMs !== null ? `${reactionStats.bestMs} ms` : "-"}</span>
        </div>
        <div class="stat-mini-box">
          <span class="stat-mini-label">เฉลี่ย (Avg)</span>
          <span class="stat-mini-value">${avgMs !== null ? `${avgMs} ms` : "-"}</span>
        </div>
        <div class="stat-mini-box">
          <span class="stat-mini-label">Fast Streak</span>
          <span class="stat-mini-value">${reactionStats.currentStreak} (Best ${reactionStats.bestStreak})</span>
        </div>
      </div>

      <button type="button" class="reaction-pad state-${reactionState.phase}" id="reaction-pad-btn">
        <span class="reaction-main-text">${mainText}</span>
        <span class="reaction-sub-text">${subText}</span>
      </button>

      <div>
        <span class="stat-mini-label">ผลลัพธ์ 5 ครั้งล่าสุด:</span>
        <div class="reaction-history">
          ${
            reactionStats.history && reactionStats.history.length > 0
              ? reactionStats.history.map((ms) => `<span class="count-pill">${ms} ms</span>`).join("")
              : `<span class="view-subtitle" style="font-size:0.82rem;">ยังไม่มีสถิติ</span>`
          }
        </div>
      </div>
    `;

    host.querySelector("#reaction-pad-btn")?.addEventListener("click", handleReactionPadClick);
    host.querySelector("#reaction-reset-stats")?.addEventListener("click", () => {
      clearReactionTimer();
      reactionState = { phase: "idle", startTime: 0, lastMs: null, timerId: null };
      reactionStats = { bestMs: null, attempts: 0, totalMs: 0, currentStreak: 0, bestStreak: 0, history: [] };
      storage.set(REACTION_STATS_KEY, reactionStats);
      renderReactionCard();
    });
  }

  /* =========================================================
     MULTIPLAYER BOARD ENGINES (CONNECT 4 + THAI CHECKERS)
     ========================================================= */

  // --- Connect 4 (6 rows x 7 cols, flat array len 42) ---
  const C4_ROWS = 6;
  const C4_COLS = 7;

  function createConnect4Board() {
    return Array(C4_ROWS * C4_COLS).fill(0);
  }

  function normalizeArray(raw, expectedLen) {
    if (Array.isArray(raw) && raw.length === expectedLen) return raw.map((v) => Number(v) || 0);
    const arr = Array(expectedLen).fill(0);
    if (raw && typeof raw === "object") {
      Object.keys(raw).forEach((k) => {
        const idx = Number(k);
        if (idx >= 0 && idx < expectedLen) arr[idx] = Number(raw[k]) || 0;
      });
    }
    return arr;
  }

  function findConnect4DropRow(board, col) {
    for (let r = C4_ROWS - 1; r >= 0; r--) {
      if (board[r * C4_COLS + col] === 0) return r;
    }
    return -1;
  }

  function checkConnect4Outcome(board) {
    const dirs = [
      [0, 1],
      [1, 0],
      [1, 1],
      [1, -1]
    ];
    for (let r = 0; r < C4_ROWS; r++) {
      for (let c = 0; c < C4_COLS; c++) {
        const cell = board[r * C4_COLS + c];
        if (!cell) continue;
        for (const [dr, dc] of dirs) {
          const line = [r * C4_COLS + c];
          for (let step = 1; step < 4; step++) {
            const nr = r + dr * step;
            const nc = c + dc * step;
            if (nr < 0 || nr >= C4_ROWS || nc < 0 || nc >= C4_COLS) break;
            if (board[nr * C4_COLS + nc] !== cell) break;
            line.push(nr * C4_COLS + nc);
          }
          if (line.length === 4) {
            return { winner: cell === 1 ? "p1" : "p2", winCells: line };
          }
        }
      }
    }
    if (board.every((v) => v !== 0)) {
      return { winner: "draw", winCells: [] };
    }
    return { winner: null, winCells: [] };
  }

  // --- Thai Checkers (หมากฮอสไทย 8x8, flat array len 64) ---
  // 0 = empty, 1 = p1 man (moves up), 2 = p2 man (moves down), 3 = p1 king, 4 = p2 king
  function createCheckersBoard() {
    const board = Array(64).fill(0);
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if ((r + c) % 2 === 1) {
          if (r < 2) board[r * 8 + c] = 2; // P2 (top, 8 pieces)
          else if (r > 5) board[r * 8 + c] = 1; // P1 (bottom, 8 pieces)
        }
      }
    }
    return board;
  }

  function pieceOwner(val) {
    if (val === 1 || val === 3) return "p1";
    if (val === 2 || val === 4) return "p2";
    return null;
  }

  function isKing(val) {
    return val === 3 || val === 4;
  }

  function getPieceMoves(board, idx, role) {
    const val = board[idx];
    if (pieceOwner(val) !== role) return [];

    const r = Math.floor(idx / 8);
    const c = idx % 8;
    const enemy = role === "p1" ? "p2" : "p1";
    const moves = [];

    if (!isKing(val)) {
      const forwardRow = role === "p1" ? -1 : 1;
      const diagCols = [-1, 1];
      for (const dc of diagCols) {
        const nr = r + forwardRow;
        const nc = c + dc;
        if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
          const nIdx = nr * 8 + nc;
          if (board[nIdx] === 0) {
            moves.push({ from: idx, to: nIdx, capture: null });
          } else if (pieceOwner(board[nIdx]) === enemy) {
            const jr = nr + forwardRow;
            const jc = nc + dc;
            if (jr >= 0 && jr < 8 && jc >= 0 && jc < 8 && board[jr * 8 + jc] === 0) {
              moves.push({ from: idx, to: jr * 8 + jc, capture: nIdx });
            }
          }
        }
      }
    } else {
      // Thai Checkers King (ฮอส): slides diagonally any distance, jumps over 1 enemy piece
      const allDirs = [
        [-1, -1],
        [-1, 1],
        [1, -1],
        [1, 1]
      ];
      for (const [dr, dc] of allDirs) {
        let nr = r + dr;
        let nc = c + dc;
        let seenEnemyIdx = null;
        while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
          const nIdx = nr * 8 + nc;
          const cell = board[nIdx];
          if (cell === 0) {
            if (seenEnemyIdx === null) {
              moves.push({ from: idx, to: nIdx, capture: null });
            } else {
              moves.push({ from: idx, to: nIdx, capture: seenEnemyIdx });
              // In Thai Checkers, king lands right behind captured piece (or stops after first empty landing)
              break;
            }
          } else if (pieceOwner(cell) === enemy && seenEnemyIdx === null) {
            seenEnemyIdx = nIdx;
          } else {
            break;
          }
          nr += dr;
          nc += dc;
        }
      }
    }

    return moves;
  }

  function getAllLegalCheckersMoves(board, role, mustContinueFrom = null) {
    if (mustContinueFrom !== null && mustContinueFrom >= 0) {
      return getPieceMoves(board, mustContinueFrom, role).filter((m) => m.capture !== null);
    }

    const all = [];
    for (let i = 0; i < 64; i++) {
      if (pieceOwner(board[i]) === role) {
        all.push(...getPieceMoves(board, i, role));
      }
    }
    const captures = all.filter((m) => m.capture !== null);
    return captures.length > 0 ? captures : all;
  }

  function applyCheckersMove(board, move, role) {
    const nextBoard = [...board];
    let piece = nextBoard[move.from];
    nextBoard[move.from] = 0;
    if (move.capture !== null) {
      nextBoard[move.capture] = 0;
    }

    const destRow = Math.floor(move.to / 8);
    let promoted = false;
    if (piece === 1 && destRow === 0) {
      piece = 3;
      promoted = true;
    } else if (piece === 2 && destRow === 7) {
      piece = 4;
      promoted = true;
    }
    nextBoard[move.to] = piece;

    // Check multi-capture continuation (if captured and not just promoted)
    let continueFrom = null;
    if (move.capture !== null && !promoted) {
      const followUps = getPieceMoves(nextBoard, move.to, role).filter((m) => m.capture !== null);
      if (followUps.length > 0) {
        continueFrom = move.to;
      }
    }

    const nextTurn = continueFrom !== null ? role : role === "p1" ? "p2" : "p1";
    const opponent = role === "p1" ? "p2" : "p1";
    const oppPieces = nextBoard.filter((v) => pieceOwner(v) === opponent).length;
    const oppMoves = oppPieces > 0 ? getAllLegalCheckersMoves(nextBoard, opponent, null) : [];

    let winner = null;
    if (oppPieces === 0 || oppMoves.length === 0) {
      winner = role;
    }

    return {
      board: nextBoard,
      nextTurn,
      mustContinueFrom: winner ? null : continueFrom,
      winner
    };
  }

  /* =========================================================
     REALTIME 2P ROOM CONTROLLER (FIREBASE RTDB + LOCAL DEMO)
     ========================================================= */
  let mpState = {
    mode: FB.isConfigured ? "firebase" : "demo", // firebase | demo
    roomId: null,
    myRole: null, // p1 | p2 | local-both
    roomData: null,
    selectedCheckerIdx: null,
    activeRoomRef: null,
    activeListenerCb: null,
    turnTimerInterval: null,
    timeoutHandledSeq: null
  };

  function createInitialGameState(gameType, isStarted) {
    const now = Date.now();
    return {
      type: gameType === "checkers" ? "checkers" : "connect4",
      board: gameType === "checkers" ? createCheckersBoard() : createConnect4Board(),
      currentTurn: "p1",
      turnSeq: 1,
      turnDurationSec: TURN_DURATION_SEC,
      turnDeadline: isStarted ? now + TURN_DURATION_SEC * 1000 : 0,
      mustContinueFrom: -1,
      winner: "",
      winReason: "",
      winCells: [],
      lastMove: "",
      updatedAt: now
    };
  }

  function cleanupRoomSubscriptions() {
    if (mpState.activeRoomRef && mpState.activeListenerCb) {
      mpState.activeRoomRef.off("value", mpState.activeListenerCb);
    }
    mpState.activeRoomRef = null;
    mpState.activeListenerCb = null;

    if (mpState.turnTimerInterval) {
      clearInterval(mpState.turnTimerInterval);
      mpState.turnTimerInterval = null;
    }
    mpState.timeoutHandledSeq = null;
    mpState.selectedCheckerIdx = null;
  }

  function leaveCurrentRoom(silent = false) {
    cleanupRoomSubscriptions();
    mpState.roomId = null;
    mpState.myRole = null;
    mpState.roomData = null;
    if (!silent) toast("ออกจากห้องแล้ว");
    renderMultiplayerPanel();
  }

  function generateRoomCode() {
    return String(Math.floor(1000 + Math.random() * 9000));
  }

  function savePlayerName(name) {
    const clean = String(name || "").trim().slice(0, 20) || "Player";
    myPlayerName = clean;
    storage.set(PLAYER_NAME_KEY, clean);
  }

  function startLocalDemoRoom(gameType) {
    cleanupRoomSubscriptions();
    const code = generateRoomCode();
    mpState.mode = "demo";
    mpState.roomId = code;
    mpState.myRole = "local-both";
    mpState.roomData = {
      meta: {
        roomCode: code,
        status: "playing",
        createdAt: Date.now(),
        players: {
          p1: { id: "local-p1", name: `${myPlayerName} (P1)` },
          p2: { id: "local-p2", name: "เพื่อนในเครื่อง (P2)" }
        }
      },
      game: createInitialGameState(gameType, true)
    };
    startTurnTimerLoop();
    renderMultiplayerPanel();
    toast(`เปิดห้อง Local 2P Demo #${code} แล้ว`, "success");
  }

  async function createFirebaseRoom(gameType) {
    if (!FB.isConfigured || !FB.db) {
      toast("ยังไม่ได้ใส่ค่า Firebase Config ใน js/firebase-config.js — เปิดโหมด Local Demo แทนได้ครับ", "warn");
      return;
    }

    cleanupRoomSubscriptions();
    const code = generateRoomCode();
    const roomRef = FB.getRoomRef(code);

    const payload = {
      meta: {
        roomCode: code,
        status: "waiting",
        createdAt: Date.now(),
        players: {
          p1: { id: MY_PLAYER_ID, name: myPlayerName, joinedAt: Date.now() }
        }
      },
      game: createInitialGameState(gameType, false)
    };

    try {
      await roomRef.set(payload);
      mpState.mode = "firebase";
      mpState.roomId = code;
      mpState.myRole = "p1";
      subscribeToFirebaseRoom(code);
      toast(`สร้างห้อง #${code} สำเร็จ! ส่งลิงก์เชิญเพื่อนได้เลย`, "success");
    } catch (err) {
      toast(`สร้างห้องไม่สำเร็จ: ${err.message || "ตรวจสอบ Firebase Rules"}`, "warn");
    }
  }

  async function joinFirebaseRoom(rawCode) {
    const code = String(rawCode || "").trim();
    if (!/^\d{4}$/.test(code)) {
      toast("กรุณากรอกรหัสห้องตัวเลข 4 หลัก", "warn");
      return;
    }

    if (!FB.isConfigured || !FB.db) {
      toast("ยังไม่ได้ตั้งค่า Firebase Realtime Database ใน js/firebase-config.js", "warn");
      return;
    }

    cleanupRoomSubscriptions();
    const roomRef = FB.getRoomRef(code);

    try {
      const snap = await roomRef.once("value");
      const existing = snap.val();
      if (!existing || !existing.meta) {
        toast(`ไม่พบห้องรหัส #${code}`, "warn");
        return;
      }

      const players = existing.meta.players || {};
      let assignedRole = null;

      if (players.p1 && players.p1.id === MY_PLAYER_ID) {
        assignedRole = "p1";
      } else if (players.p2 && players.p2.id === MY_PLAYER_ID) {
        assignedRole = "p2";
      } else if (!players.p2) {
        const txResult = await roomRef.child("meta/players/p2").transaction((cur) => {
          if (cur) return; // abort if someone else took p2
          return { id: MY_PLAYER_ID, name: myPlayerName, joinedAt: Date.now() };
        });
        if (txResult.committed) {
          assignedRole = "p2";
          const now = Date.now();
          await roomRef.child("meta/status").set("playing");
          await roomRef.child("game").transaction((g) => {
            if (!g) return g;
            if (!g.turnDeadline) {
              g.turnDeadline = now + (g.turnDurationSec || TURN_DURATION_SEC) * 1000;
              g.updatedAt = now;
            }
            return g;
          });
        }
      }

      if (!assignedRole) {
        toast(`ห้อง #${code} มีผู้เล่นครบ 2 คนแล้ว`, "warn");
        return;
      }

      mpState.mode = "firebase";
      mpState.roomId = code;
      mpState.myRole = assignedRole;
      subscribeToFirebaseRoom(code);
      toast(`เข้าร่วมห้อง #${code} สำเร็จ!`, "success");
    } catch (err) {
      toast(`เข้าห้องไม่สำเร็จ: ${err.message || "ตรวจสอบ Firebase Rules"}`, "warn");
    }
  }

  function subscribeToFirebaseRoom(roomId) {
    const roomRef = FB.getRoomRef(roomId);
    if (!roomRef) return;

    const cb = (snapshot) => {
      const val = snapshot.val();
      if (!val) {
        leaveCurrentRoom(true);
        toast("ห้องนี้ถูกปิดแล้ว", "warn");
        return;
      }
      mpState.roomData = val;
      mpState.selectedCheckerIdx = null;
      startTurnTimerLoop();
      renderMultiplayerPanel();
    };

    mpState.activeRoomRef = roomRef;
    mpState.activeListenerCb = cb;
    roomRef.on("value", cb);
  }

  function startTurnTimerLoop() {
    if (mpState.turnTimerInterval) {
      clearInterval(mpState.turnTimerInterval);
      mpState.turnTimerInterval = null;
    }

    const room = mpState.roomData;
    if (!room || !room.game || room.meta?.status !== "playing" || room.game.winner) {
      updateTurnTimerDom();
      return;
    }

    updateTurnTimerDom();
    mpState.turnTimerInterval = setInterval(() => {
      updateTurnTimerDom();
      checkTurnTimeout();
    }, 250);
  }

  function updateTurnTimerDom() {
    const secEl = document.getElementById("mp-timer-sec");
    const fillEl = document.getElementById("mp-timer-fill");
    const room = mpState.roomData;
    if (!secEl || !fillEl || !room || !room.game) return;

    const game = room.game;
    const duration = game.turnDurationSec || TURN_DURATION_SEC;

    if (room.meta?.status !== "playing" || game.winner || !game.turnDeadline) {
      secEl.textContent = game.winner ? "จบเกม" : "รอผู้เล่น";
      fillEl.style.width = "100%";
      fillEl.classList.remove("is-urgent");
      return;
    }

    const remainingMs = Math.max(0, game.turnDeadline - Date.now());
    const remainingSec = Math.ceil(remainingMs / 1000);
    const pct = Math.max(0, Math.min(100, (remainingMs / (duration * 1000)) * 100));

    secEl.textContent = `${remainingSec}s`;
    fillEl.style.width = `${pct}%`;
    fillEl.classList.toggle("is-urgent", remainingSec <= 6);
  }

  function checkTurnTimeout() {
    const room = mpState.roomData;
    if (!room || !room.game || room.meta?.status !== "playing" || room.game.winner) return;

    const game = room.game;
    if (!game.turnDeadline || Date.now() < game.turnDeadline) return;
    if (mpState.timeoutHandledSeq === game.turnSeq) return;

    // Guard so only one timeout transition fires per turnSeq
    mpState.timeoutHandledSeq = game.turnSeq;
    const expectedSeq = game.turnSeq;

    if (mpState.mode === "demo") {
      const now = Date.now();
      game.currentTurn = game.currentTurn === "p1" ? "p2" : "p1";
      game.turnSeq = expectedSeq + 1;
      game.mustContinueFrom = -1;
      game.turnDeadline = now + (game.turnDurationSec || TURN_DURATION_SEC) * 1000;
      game.lastMove = "หมดเวลา — สลับเทิร์นอัตโนมัติ";
      game.updatedAt = now;
      mpState.selectedCheckerIdx = null;
      toast("หมดเวลาเทิร์น! สลับตาให้ฝ่ายตรงข้ามแล้ว", "warn");
      renderMultiplayerPanel();
      return;
    }

    // Firebase RTDB transaction prevents double-flipping or loops from both clients
    const gameRef = FB.getGameRef(mpState.roomId);
    if (!gameRef) return;

    gameRef.transaction((cur) => {
      if (!cur || cur.winner || cur.turnSeq !== expectedSeq) return;
      if (!cur.turnDeadline || Date.now() < cur.turnDeadline) return;
      const now = Date.now();
      cur.currentTurn = cur.currentTurn === "p1" ? "p2" : "p1";
      cur.turnSeq = expectedSeq + 1;
      cur.mustContinueFrom = -1;
      cur.turnDeadline = now + (cur.turnDurationSec || TURN_DURATION_SEC) * 1000;
      cur.lastMove = "หมดเวลา — สลับเทิร์นอัตโนมัติ";
      cur.updatedAt = now;
      return cur;
    });
  }

  function getActingRole() {
    const game = mpState.roomData?.game;
    if (!game) return null;
    if (mpState.myRole === "local-both") return game.currentTurn;
    return mpState.myRole;
  }

  function canActNow() {
    const room = mpState.roomData;
    if (!room || !room.game) return false;
    if (room.meta?.status !== "playing") return false;
    if (room.game.winner) return false;
    if (mpState.myRole === "local-both") return true;
    return mpState.myRole === room.game.currentTurn;
  }

  function commitGameMove(transformFn) {
    const room = mpState.roomData;
    if (!room || !room.game || !canActNow()) return;

    const actingRole = getActingRole();
    const expectedSeq = room.game.turnSeq;

    if (mpState.mode === "demo") {
      const updated = transformFn(JSON.parse(JSON.stringify(room.game)), actingRole);
      if (!updated) return;
      room.game = updated;
      mpState.selectedCheckerIdx = null;
      startTurnTimerLoop();
      renderMultiplayerPanel();
      return;
    }

    const gameRef = FB.getGameRef(mpState.roomId);
    if (!gameRef) return;

    gameRef.transaction((cur) => {
      if (!cur || cur.winner || cur.currentTurn !== actingRole || cur.turnSeq !== expectedSeq) {
        return; // abort stale or out-of-turn move
      }
      return transformFn(cur, actingRole);
    });
  }

  function handleConnect4Drop(col) {
    commitGameMove((game, role) => {
      const board = normalizeArray(game.board, C4_ROWS * C4_COLS);
      const row = findConnect4DropRow(board, col);
      if (row < 0) return;

      board[row * C4_COLS + col] = role === "p1" ? 1 : 2;
      const outcome = checkConnect4Outcome(board);
      const now = Date.now();

      game.board = board;
      game.turnSeq = (game.turnSeq || 1) + 1;
      game.lastMove = `${role.toUpperCase()} หยอดแถว ${col + 1}`;
      game.updatedAt = now;

      if (outcome.winner) {
        game.winner = outcome.winner;
        game.winReason = "normal";
        game.winCells = outcome.winCells;
        game.turnDeadline = 0;
      } else {
        game.currentTurn = role === "p1" ? "p2" : "p1";
        game.turnDeadline = now + (game.turnDurationSec || TURN_DURATION_SEC) * 1000;
      }
      return game;
    });
  }

  function handleCheckersSquareClick(idx) {
    if (!canActNow()) return;
    const game = mpState.roomData.game;
    const role = getActingRole();
    const board = normalizeArray(game.board, 64);
    const mustFrom = typeof game.mustContinueFrom === "number" && game.mustContinueFrom >= 0 ? game.mustContinueFrom : null;
    const legalMoves = getAllLegalCheckersMoves(board, role, mustFrom);

    // If a piece is already selected and clicked square is a legal destination -> execute move
    if (mpState.selectedCheckerIdx !== null) {
      const matchedMove = legalMoves.find(
        (m) => m.from === mpState.selectedCheckerIdx && m.to === idx
      );
      if (matchedMove) {
        commitGameMove((curGame, actingRole) => {
          const curBoard = normalizeArray(curGame.board, 64);
          const curMust = typeof curGame.mustContinueFrom === "number" && curGame.mustContinueFrom >= 0 ? curGame.mustContinueFrom : null;
          const valid = getAllLegalCheckersMoves(curBoard, actingRole, curMust).find(
            (m) => m.from === matchedMove.from && m.to === matchedMove.to
          );
          if (!valid) return;

          const res = applyCheckersMove(curBoard, valid, actingRole);
          const now = Date.now();
          curGame.board = res.board;
          curGame.currentTurn = res.nextTurn;
          curGame.mustContinueFrom = res.mustContinueFrom !== null ? res.mustContinueFrom : -1;
          curGame.turnSeq = (curGame.turnSeq || 1) + 1;
          curGame.lastMove = valid.capture !== null ? `${actingRole.toUpperCase()} กินหมาก!` : `${actingRole.toUpperCase()} เดินหมาก`;
          curGame.updatedAt = now;

          if (res.winner) {
            curGame.winner = res.winner;
            curGame.winReason = "normal";
            curGame.turnDeadline = 0;
          } else {
            curGame.turnDeadline = now + (curGame.turnDurationSec || TURN_DURATION_SEC) * 1000;
          }
          return curGame;
        });
        return;
      }
    }

    // Otherwise select own piece that has legal moves
    if (pieceOwner(board[idx]) === role) {
      const hasMove = legalMoves.some((m) => m.from === idx);
      if (hasMove) {
        mpState.selectedCheckerIdx = idx;
        renderMultiplayerPanel();
      } else if (legalMoves.some((m) => m.capture !== null)) {
        toast("กติกาหมากฮอส: มีตาบังคับกิน ต้องเลือกตัวที่กินได้ก่อน!", "warn");
      }
    }
  }

  function restartRoomGame(nextType) {
    const room = mpState.roomData;
    if (!room) return;
    const gameType = nextType || room.game?.type || "connect4";
    const isStarted = room.meta?.status === "playing";
    const fresh = createInitialGameState(gameType, isStarted);

    if (mpState.mode === "demo") {
      room.game = fresh;
      mpState.selectedCheckerIdx = null;
      startTurnTimerLoop();
      renderMultiplayerPanel();
      return;
    }

    const gameRef = FB.getGameRef(mpState.roomId);
    if (gameRef) {
      gameRef.set(fresh);
    }
  }

  function renderActiveBoardHtml(room) {
    const game = room.game;
    const myCanAct = canActNow();

    if (game.type === "connect4") {
      const board = normalizeArray(game.board, C4_ROWS * C4_COLS);
      const winCells = Array.isArray(game.winCells) ? game.winCells : [];

      return `
        <div class="c4-board-shell">
          <div class="c4-col-buttons">
            ${Array.from({ length: C4_COLS })
              .map((_, col) => {
                const full = findConnect4DropRow(board, col) < 0;
                return `<button type="button" class="c4-drop-btn" data-c4-col="${col}" ${!myCanAct || full ? "disabled" : ""}>▼</button>`;
              })
              .join("")}
          </div>
          <div class="c4-grid">
            ${board
              .map((cell, idx) => {
                const col = idx % C4_COLS;
                const cls = [
                  "c4-cell",
                  cell === 1 ? "is-p1" : cell === 2 ? "is-p2" : "",
                  winCells.includes(idx) ? "is-win" : ""
                ]
                  .filter(Boolean)
                  .join(" ");
                return `<div class="${cls}" data-c4-col="${col}"></div>`;
              })
              .join("")}
          </div>
        </div>
      `;
    }

    // Thai Checkers 8x8
    const board = normalizeArray(game.board, 64);
    const role = getActingRole();
    const mustFrom = typeof game.mustContinueFrom === "number" && game.mustContinueFrom >= 0 ? game.mustContinueFrom : null;
    const legalMoves = myCanAct ? getAllLegalCheckersMoves(board, role, mustFrom) : [];

    // Auto-select forced continuation piece
    if (mustFrom !== null && mpState.selectedCheckerIdx === null && myCanAct) {
      mpState.selectedCheckerIdx = mustFrom;
    }

    const activeTargets =
      mpState.selectedCheckerIdx !== null
        ? legalMoves.filter((m) => m.from === mpState.selectedCheckerIdx)
        : [];

    return `
      <div class="checkers-board">
        ${board
          .map((cell, idx) => {
            const r = Math.floor(idx / 8);
            const c = idx % 8;
            const isDark = (r + c) % 2 === 1;
            const isSelected = mpState.selectedCheckerIdx === idx;
            const targetMove = activeTargets.find((m) => m.to === idx);

            const sqClass = [
              "chk-square",
              isDark ? "is-dark" : "is-light",
              isSelected ? "is-selected" : "",
              targetMove ? (targetMove.capture !== null ? "is-capture-target" : "is-target") : ""
            ]
              .filter(Boolean)
              .join(" ");

            let pieceHtml = "";
            if (cell > 0) {
              const owner = pieceOwner(cell);
              const king = isKing(cell);
              pieceHtml = `<span class="chk-piece is-${owner}">${king ? "👑" : ""}</span>`;
            }

            return `<button type="button" class="${sqClass}" data-chk-idx="${idx}" aria-label="ช่อง ${r + 1}-${c + 1}">${pieceHtml}</button>`;
          })
          .join("")}
      </div>
      <p class="helper-hint" style="text-align:center;">
        หมากฮอสไทย: P1 (ม่วง) เดินขึ้น · P2 (พีช) เดินลง · กติกาบังคับกินและเข้าฮอส (👑) อัตโนมัติ
      </p>
    `;
  }

  function renderMultiplayerPanel() {
    const panel = document.getElementById("arcade-mp-panel");
    if (!panel) return;

    const statusBarHtml = FB.isConfigured
      ? `
        <div class="firebase-status-bar is-live">
          <span>🟢 <strong>เชื่อมต่อ Firebase Realtime Database แล้ว</strong> — สร้างห้อง 4 หลักแล้วส่งลิงก์เล่นกับเพื่อนข้ามเครื่องได้เลย</span>
          <span class="count-pill">โหนด: rooms/{roomId}/game</span>
        </div>
      `
      : `
        <div class="firebase-status-bar is-demo">
          <span>🟠 <strong>ยังไม่ได้ใส่ค่า Firebase Config จริง</strong> ใน <code>js/firebase-config.js</code> — สามารถทดลองระบบห้องและเกม 2 คนด้วยโหมด Local Demo ได้ทันที</span>
          <button type="button" class="btn-pill btn-peach btn-sm" id="mp-quick-demo-btn">เปิด Local 2P Demo</button>
        </div>
      `;

    // If not in any room -> render Lobby
    if (!mpState.roomId || !mpState.roomData) {
      const prefillCode = window.MyHaven.initialRoomCode || "";
      panel.innerHTML = `
        ${statusBarHtml}
        <div class="mp-lobby-grid">
          <article class="bento-card">
            <div class="card-accent-bar bar-violet"></div>
            <div class="card-header">
              <div class="card-title-group">
                <span class="card-badge badge-violet">Create Room</span>
                <h2 class="card-title">สร้างห้องเล่นเกม 2 คน</h2>
              </div>
            </div>

            <div class="form-field" style="margin-bottom:10px;">
              <label for="mp-nickname">ชื่อเล่นของคุณ</label>
              <input id="mp-nickname" class="field-input" type="text" value="${escapeHtml(myPlayerName)}" maxlength="20" placeholder="เช่น Mook / Oat" />
            </div>

            <div class="form-field" style="margin-bottom:14px;">
              <label for="mp-game-select">เลือกเกมเริ่มต้น</label>
              <select id="mp-game-select" class="pill-select">
                <option value="connect4">🔴🟡 Connect 4 (เรียง 4 ชนะ)</option>
                <option value="checkers">👑 หมากฮอสไทย (Thai Checkers 8×8)</option>
              </select>
            </div>

            <div style="display:flex;flex-direction:column;gap:8px;">
              <button type="button" class="btn-pill btn-violet btn-full" id="mp-create-room-btn">
                ✨ สร้างห้องรหัส 4 หลัก (Firebase RTDB)
              </button>
              <button type="button" class="btn-pill btn-lime btn-full" id="mp-start-demo-btn">
                🕹️ ทดลองเล่น 2 คนบนเครื่องนี้ (Local Demo)
              </button>
            </div>
          </article>

          <article class="bento-card">
            <div class="card-accent-bar bar-peach"></div>
            <div class="card-header">
              <div class="card-title-group">
                <span class="card-badge badge-peach">Join Room</span>
                <h2 class="card-title">เข้าร่วมด้วยรหัส 4 หลัก</h2>
              </div>
            </div>

            <p class="view-subtitle" style="margin-bottom:14px;">
              กรอกรหัสห้อง 4 หลักที่ได้รับจากเพื่อน หรือเปิดผ่านลิงก์เชิญเพื่อเข้าห้องโดยตรง
            </p>

            <form id="mp-join-form" class="inline-form">
              <input
                id="mp-join-code"
                class="pill-input"
                type="text"
                inputmode="numeric"
                maxlength="4"
                value="${escapeHtml(prefillCode)}"
                placeholder="รหัส 4 หลัก เช่น 4829"
                required
              />
              <button type="submit" class="btn-pill btn-peach">เข้าห้อง</button>
            </form>
          </article>
        </div>
      `;

      panel.querySelector("#mp-nickname")?.addEventListener("input", (e) => savePlayerName(e.target.value));
      panel.querySelector("#mp-create-room-btn")?.addEventListener("click", () => {
        const gameType = panel.querySelector("#mp-game-select").value;
        createFirebaseRoom(gameType);
      });
      panel.querySelector("#mp-start-demo-btn")?.addEventListener("click", () => {
        const gameType = panel.querySelector("#mp-game-select").value;
        startLocalDemoRoom(gameType);
      });
      panel.querySelector("#mp-quick-demo-btn")?.addEventListener("click", () => startLocalDemoRoom("connect4"));
      panel.querySelector("#mp-join-form")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const code = panel.querySelector("#mp-join-code").value;
        joinFirebaseRoom(code);
      });
      return;
    }

    // Active Room View
    const room = mpState.roomData;
    const meta = room.meta || {};
    const game = room.game || createInitialGameState("connect4", false);
    const p1 = meta.players?.p1;
    const p2 = meta.players?.p2;
    const gameLabel = game.type === "checkers" ? "👑 หมากฮอสไทย" : "🟣🟠 Connect 4";

    let winnerBannerHtml = "";
    if (game.winner) {
      const winnerName =
        game.winner === "draw"
          ? "🤝 เสมอกันทั้งคู่!"
          : `🏆 ผู้ชนะคือ ${escapeHtml(game.winner === "p1" ? p1?.name || "P1" : p2?.name || "P2")}!`;
      winnerBannerHtml = `<div class="mp-winner-banner">${winnerName}</div>`;
    } else if (meta.status === "waiting") {
      winnerBannerHtml = `<div class="mp-winner-banner">⏳ กำลังรอผู้เล่นคนที่ 2 เข้าห้อง — กด Copy Link ส่งให้เพื่อนได้เลย!</div>`;
    }

    panel.innerHTML = `
      ${statusBarHtml}
      <div class="mp-room-layout">
        <!-- Room Sidebar HUD -->
        <article class="bento-card">
          <div class="card-accent-bar bar-violet"></div>
          <div class="card-header">
            <div class="card-title-group">
              <span class="card-badge badge-violet">${mpState.mode === "demo" ? "Local Demo" : "Live RTDB"}</span>
              <h2 class="card-title">ห้องเล่นเกม</h2>
            </div>
            <button type="button" class="text-btn" id="mp-leave-btn">ออกห้อง</button>
          </div>

          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
            <span class="room-code-display">#${escapeHtml(mpState.roomId)}</span>
            <button type="button" class="btn-pill btn-lime btn-sm" id="mp-copy-link-btn">🔗 Copy Link เชิญเพื่อน</button>
          </div>

          <div class="player-slot-list">
            <div class="player-slot ${!game.winner && game.currentTurn === "p1" && meta.status === "playing" ? "is-turn" : ""}">
              <span style="display:flex;align-items:center;gap:8px;">
                <span class="player-dot is-p1"></span>
                <span>${escapeHtml(p1?.name || "รอ P1")}</span>
              </span>
              <span class="tier-tag">${mpState.myRole === "p1" ? "คุณ (P1)" : "P1"}</span>
            </div>
            <div class="player-slot ${!game.winner && game.currentTurn === "p2" && meta.status === "playing" ? "is-turn" : ""}">
              <span style="display:flex;align-items:center;gap:8px;">
                <span class="player-dot is-p2"></span>
                <span>${escapeHtml(p2?.name || "รอเพื่อนเข้าห้อง...")}</span>
              </span>
              <span class="tier-tag">${mpState.myRole === "p2" ? "คุณ (P2)" : "P2"}</span>
            </div>
          </div>

          <div class="turn-timer-box">
            <div class="turn-timer-top">
              <span>เทิร์น: ${game.currentTurn === "p1" ? "P1 (ม่วง)" : "P2 (พีช)"}</span>
              <span id="mp-timer-sec">--</span>
            </div>
            <div class="turn-timer-track">
              <div class="turn-timer-fill" id="mp-timer-fill"></div>
            </div>
          </div>

          ${game.lastMove ? `<p class="helper-hint" style="margin-bottom:12px;">ล่าสุด: ${escapeHtml(game.lastMove)}</p>` : ""}

          <div style="display:flex;flex-direction:column;gap:8px;">
            <button type="button" class="btn-pill btn-violet btn-sm btn-full" id="mp-rematch-btn">🔄 เริ่มเกมใหม่ (Rematch)</button>
            <button type="button" class="btn-pill btn-ghost btn-sm btn-full" id="mp-switch-game-btn">
              สลับเป็น ${game.type === "connect4" ? "👑 หมากฮอสไทย" : "🟣🟠 Connect 4"}
            </button>
          </div>
        </article>

        <!-- Active Board Area -->
        <article class="bento-card">
          <div class="card-accent-bar bar-lime"></div>
          <div class="card-header">
            <div class="card-title-group">
              <span class="card-badge badge-lime">Realtime Board</span>
              <h2 class="card-title">${gameLabel}</h2>
            </div>
            <span class="count-pill">Turn #${game.turnSeq || 1}</span>
          </div>

          ${winnerBannerHtml}
          ${renderActiveBoardHtml(room)}
        </article>
      </div>
    `;

    updateTurnTimerDom();

    panel.querySelector("#mp-leave-btn")?.addEventListener("click", () => leaveCurrentRoom(false));
    panel.querySelector("#mp-quick-demo-btn")?.addEventListener("click", () => startLocalDemoRoom(game.type));
    panel.querySelector("#mp-copy-link-btn")?.addEventListener("click", () => {
      const inviteUrl = getInviteUrl(mpState.roomId);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard
          .writeText(inviteUrl)
          .then(() => toast(`ก๊อปลิงก์เชิญห้อง #${mpState.roomId} แล้ว!`, "success"))
          .catch(() => toast(inviteUrl));
      } else {
        toast(`รหัสห้อง: ${mpState.roomId}`, "success");
      }
    });

    panel.querySelector("#mp-rematch-btn")?.addEventListener("click", () => restartRoomGame(game.type));
    panel.querySelector("#mp-switch-game-btn")?.addEventListener("click", () => {
      restartRoomGame(game.type === "connect4" ? "checkers" : "connect4");
    });

    panel.querySelectorAll("[data-c4-col]").forEach((el) => {
      el.addEventListener("click", () => handleConnect4Drop(Number(el.dataset.c4Col)));
    });

    panel.querySelectorAll("[data-chk-idx]").forEach((btn) => {
      btn.addEventListener("click", () => handleCheckersSquareClick(Number(btn.dataset.chkIdx)));
    });
  }

  /* =========================================================
     ARCADE SHELL & INITIALIZATION
     ========================================================= */
  function switchArcadeSubtab(subtab) {
    const target = subtab === "multiplayer" ? "multiplayer" : "solo";
    document.querySelectorAll("[data-arcade-subtab]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.arcadeSubtab === target);
    });
    document.getElementById("arcade-solo-panel")?.classList.toggle("is-active", target === "solo");
    document.getElementById("arcade-mp-panel")?.classList.toggle("is-active", target === "multiplayer");
    storage.set(SUBTAB_KEY, target);
  }

  /* ==================== CARD MEMORY & MYSTERY FLIP (GACHA CARDS) ==================== */
  const MEMORY_STATS_KEY = "myhaven_arcade_memory_stats";
  let memoryStats = storage.get(MEMORY_STATS_KEY, { wins: 0, bestMoves: null });
  let memoryState = {
    deck: [],
    flipped: [],
    matchedIds: new Set(),
    moves: 0,
    locked: false,
    won: false
  };

  function buildMemoryDeck() {
    const allCards = window.MyHavenGacha?.getAllCards?.() || [];
    const fallback = [
      { id: "fb-1", name: "Jennie", rarity: "SSR", image: "assets/cards/jennie-ssr.jpg" },
      { id: "fb-2", name: "Lisa", rarity: "SR", image: "assets/cards/lisa-sr.jpg" },
      { id: "fb-3", name: "Ryujin", rarity: "SR", image: "assets/cards/ryujin-sr.jpg" },
      { id: "fb-4", name: "Lia", rarity: "R", image: "assets/cards/lia-r.jpg" },
      { id: "fb-5", name: "Matcha", rarity: "R", image: "assets/cards/matcha-r.jpg" },
      { id: "fb-6", name: "Lo-Fi", rarity: "N", image: "assets/cards/lofi-n.jpg" }
    ];
    const source = allCards.length >= 6 ? allCards : fallback;
    const shuffledSource = [...source].sort(() => Math.random() - 0.5).slice(0, 6);
    const pairs = [...shuffledSource, ...shuffledSource]
      .map((card, idx) => ({
        uid: `mem_${idx}_${card.id}`,
        pairId: card.id,
        name: card.name,
        rarity: card.rarity || "N",
        image: card.image || ""
      }))
      .sort(() => Math.random() - 0.5);

    memoryState = {
      deck: pairs,
      flipped: [],
      matchedIds: new Set(),
      moves: 0,
      locked: false,
      won: false
    };
  }

  function handleMemoryFlip(index) {
    if (memoryState.locked || memoryState.won) return;
    const item = memoryState.deck[index];
    if (!item) return;
    if (memoryState.matchedIds.has(item.pairId) || memoryState.flipped.includes(index)) return;

    memoryState.flipped.push(index);
    renderMemoryCard();

    if (memoryState.flipped.length < 2) return;

    memoryState.moves += 1;
    const [idxA, idxB] = memoryState.flipped;
    const cardA = memoryState.deck[idxA];
    const cardB = memoryState.deck[idxB];

    if (cardA.pairId === cardB.pairId) {
      memoryState.matchedIds.add(cardA.pairId);
      memoryState.flipped = [];
      if (memoryState.matchedIds.size >= 6) {
        memoryState.won = true;
        memoryStats.wins += 1;
        if (memoryStats.bestMoves === null || memoryState.moves < memoryStats.bestMoves) {
          memoryStats.bestMoves = memoryState.moves;
        }
        storage.set(MEMORY_STATS_KEY, memoryStats);
        window.MyHavenGacha?.earnArcadeReward?.(1, 15, "Card Memory Flip");
      }
      renderMemoryCard();
      return;
    }

    memoryState.locked = true;
    setTimeout(() => {
      memoryState.flipped = [];
      memoryState.locked = false;
      renderMemoryCard();
    }, 700);
  }

  function renderMemoryCard() {
    const cardEl = document.getElementById("solo-memory-card");
    if (!cardEl) return;
    if (memoryState.deck.length === 0) buildMemoryDeck();

    const matchedPairs = memoryState.matchedIds.size;

    cardEl.innerHTML = `
      <div class="card-header" style="margin-bottom:14px;">
        <div class="card-title-group">
          <span class="card-badge badge-violet">GACHA MINI-GAME</span>
          <h2 class="card-title">Card Memory &amp; Mystery Flip</h2>
          <p class="view-subtitle" style="margin:2px 0 0;">จับคู่การ์ดรูปภาพจากตู้กาชาให้ครบ 6 คู่ รับ <strong>+1 เหรียญ ✦</strong> และ <strong>+15 เศษดาว ✧</strong></p>
        </div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
          <span class="count-pill">คู่ที่จับได้ ${matchedPairs}/6</span>
          <span class="count-pill">เปิดแล้ว ${memoryState.moves} ครั้ง</span>
          ${memoryStats.bestMoves !== null ? `<span class="count-pill">สถิติสุดยอด ${memoryStats.bestMoves} ครั้ง</span>` : ""}
          <button type="button" class="btn-pill btn-gacha-violet btn-sm" id="memory-reset-btn">🔄 สุ่มกระดานใหม่</button>
        </div>
      </div>

      ${
        memoryState.won
          ? `<div class="mp-winner-banner" style="margin-bottom:14px;">🎉 จับคู่ครบทั้ง 6 คู่ใน ${memoryState.moves} ครั้ง! รับ +1 เหรียญสุ่ม ✦ และ +15 เศษดาว ✧ แล้ว</div>`
          : ""
      }

      <div class="memory-flip-grid">
        ${memoryState.deck
          .map((item, idx) => {
            const isMatched = memoryState.matchedIds.has(item.pairId);
            const isOpen = isMatched || memoryState.flipped.includes(idx);
            const rLower = String(item.rarity || "N").toLowerCase();
            return `
              <button
                type="button"
                class="memory-tile ${isOpen ? "is-open" : ""} ${isMatched ? "is-matched" : ""} rarity-${rLower}"
                data-memory-idx="${idx}"
                aria-label="${isOpen ? escapeHtml(item.name) : "ป้ายการ์ดลับ"}"
              >
                <div class="memory-tile-inner">
                  <div class="memory-face memory-back">
                    <span class="memory-back-star">✦</span>
                    <small>MYHAVEN</small>
                  </div>
                  <div class="memory-face memory-front rarity-${rLower}">
                    <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" onerror="this.style.display='none';" />
                    <span class="memory-front-label">${escapeHtml(item.name.split("—")[0].trim())}</span>
                  </div>
                </div>
              </button>
            `;
          })
          .join("")}
      </div>
    `;

    cardEl.querySelector("#memory-reset-btn")?.addEventListener("click", () => {
      buildMemoryDeck();
      renderMemoryCard();
    });
    cardEl.querySelectorAll("[data-memory-idx]").forEach((btn) => {
      btn.addEventListener("click", () => handleMemoryFlip(Number(btn.dataset.memoryIdx)));
    });
  }

  function initArcade() {
    const root = document.getElementById("arcade-root");
    if (!root) return;

    root.innerHTML = `
      <div class="view-header">
        <div>
          <h1 class="view-title">${icon("arcade", "is-lg")}Arcade</h1>
          <p class="view-subtitle">มินิเกมพักเบรกเก็บ Win Streak จับคู่การ์ดรับเหรียญกาชา และห้องเล่น 2 คนแบบเรียลไทม์</p>
        </div>
        <div class="arcade-subtabs" role="tablist" aria-label="โหมด Arcade">
          <button type="button" class="pill-chip is-active" data-arcade-subtab="solo">Solo</button>
          <button type="button" class="pill-chip" data-arcade-subtab="multiplayer">2P Room</button>
        </div>
      </div>

      <div id="arcade-solo-panel" class="arcade-panel is-active">
        <div class="arcade-solo-grid">
          <article class="bento-card" id="solo-ttt-card"></article>
          <article class="bento-card" id="solo-reaction-card"></article>
        </div>
        <article class="bento-card" id="solo-memory-card" style="margin-top:20px;"></article>
      </div>

      <div id="arcade-mp-panel" class="arcade-panel"></div>
    `;

    root.querySelectorAll("[data-arcade-subtab]").forEach((btn) => {
      btn.addEventListener("click", () => switchArcadeSubtab(btn.dataset.arcadeSubtab));
    });

    renderTttCard();
    renderReactionCard();
    renderMemoryCard();
    renderMultiplayerPanel();

    const initialSubtab = window.MyHaven.initialRoomCode
      ? "multiplayer"
      : storage.get(SUBTAB_KEY, "solo");
    switchArcadeSubtab(initialSubtab);
  }

  window.addEventListener("beforeunload", cleanupRoomSubscriptions);
  document.addEventListener("DOMContentLoaded", initArcade);
})();
