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

  function createCardDuelState() {
    const CG = window.MyHavenCardGames;
    const pool = CG ? CG.getCardPool() : [];
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    const toMini = (c) => ({
      id: c.id,
      name: c.name,
      rarity: c.rarity || "N",
      set: c.set || "Idol",
      image: c.image || ""
    });
    const p1Hand = shuffled.slice(0, 5).map(toMini);
    const p2Hand = shuffled.slice(5, 10).map(toMini);
    return {
      round: 1,
      p1Score: 0,
      p2Score: 0,
      p1Hand,
      p2Hand,
      p1Used: [],
      p2Used: [],
      p1Pick: null,
      p2Pick: null,
      lastRound: null
    };
  }

  function createInitialGameState(gameType, isStarted) {
    const now = Date.now();
    const resolvedType =
      gameType === "checkers" ? "checkers" : gameType === "connect4" ? "connect4" : "cardduel";
    return {
      type: resolvedType,
      board:
        resolvedType === "checkers"
          ? createCheckersBoard()
          : resolvedType === "connect4"
          ? createConnect4Board()
          : [],
      duel: resolvedType === "cardduel" ? createCardDuelState() : null,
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

  let mpDuelStance = "strike"; // strike | guard

  function handleCardDuelPick(cardIdx) {
    commitGameMove((curGame, role) => {
      if (curGame.type !== "cardduel" || !curGame.duel) return;
      const duel = curGame.duel;
      const hand = role === "p1" ? duel.p1Hand || [] : duel.p2Hand || [];
      const used = role === "p1" ? duel.p1Used || [] : duel.p2Used || [];
      const chosen = hand[cardIdx];
      if (!chosen || used.includes(chosen.id)) return;

      const now = Date.now();
      const stance = mpDuelStance === "guard" ? "guard" : "strike";

      if (role === "p1") {
        duel.p1Pick = { card: chosen, stance };
        curGame.currentTurn = "p2";
        curGame.turnSeq = (curGame.turnSeq || 1) + 1;
        curGame.turnDeadline = now + (curGame.turnDurationSec || TURN_DURATION_SEC) * 1000;
        curGame.lastMove = "P1 วางการ์ดลับลงสนามแล้ว — ถึงตา P2 เลือกการ์ด!";
        curGame.updatedAt = now;
        window.MyHavenCardGames?.playSfx?.("flip");
        return curGame;
      }

      // Role is p2 -> resolve clash with p1Pick!
      const p1Pick = duel.p1Pick;
      if (!p1Pick || !p1Pick.card) return;
      const p2Pick = { card: chosen, stance };
      const CG = window.MyHavenCardGames;

      const s1 = CG ? CG.getCardCombatStats(p1Pick.card, false) : { atk: 150, def: 120, spd: 50 };
      const s2 = CG ? CG.getCardCombatStats(p2Pick.card, false) : { atk: 150, def: 120, spd: 50 };
      const e1 = CG ? CG.getElementMultiplier(p1Pick.card, p2Pick.card) : 1;
      const e2 = CG ? CG.getElementMultiplier(p2Pick.card, p1Pick.card) : 1;

      let m1 = 1;
      let m2 = 1;
      if (p1Pick.stance === "guard" && p2Pick.stance === "strike") {
        m1 = 1.25;
        m2 = 0.8;
      } else if (p2Pick.stance === "guard" && p1Pick.stance === "strike") {
        m2 = 1.25;
        m1 = 0.8;
      }

      const off1 = p1Pick.stance === "guard" ? s1.def * 1.15 + s1.atk * 0.45 : s1.atk * 1.35 + s1.spd * 0.5;
      const off2 = p2Pick.stance === "guard" ? s2.def * 1.15 + s2.atk * 0.45 : s2.atk * 1.35 + s2.spd * 0.5;
      const dmg1 = Math.round(off1 * m1 * e1);
      const dmg2 = Math.round(off2 * m2 * e2);

      let roundWinner = "draw";
      if (dmg1 > dmg2) {
        roundWinner = "p1";
        duel.p1Score = (duel.p1Score || 0) + 1;
      } else if (dmg2 > dmg1) {
        roundWinner = "p2";
        duel.p2Score = (duel.p2Score || 0) + 1;
      }

      duel.p1Used = [...(duel.p1Used || []), p1Pick.card.id];
      duel.p2Used = [...(duel.p2Used || []), p2Pick.card.id];
      duel.lastRound = {
        round: duel.round || 1,
        p1Card: p1Pick.card,
        p2Card: p2Pick.card,
        p1Stance: p1Pick.stance,
        p2Stance: p2Pick.stance,
        dmg1,
        dmg2,
        roundWinner
      };
      duel.p1Pick = null;
      duel.p2Pick = null;

      curGame.turnSeq = (curGame.turnSeq || 1) + 1;
      curGame.updatedAt = now;
      curGame.lastMove = `รอบ ${duel.lastRound.round}: P1 (${dmg1}) vs P2 (${dmg2})`;

      const finished = duel.p1Score >= 2 || duel.p2Score >= 2 || (duel.round || 1) >= 3;
      if (finished) {
        curGame.winner = duel.p1Score > duel.p2Score ? "p1" : duel.p2Score > duel.p1Score ? "p2" : "draw";
        curGame.winReason = "normal";
        curGame.turnDeadline = 0;
        CG?.playSfx?.("win");
      } else {
        duel.round = (duel.round || 1) + 1;
        curGame.currentTurn = "p1";
        curGame.turnDeadline = now + (curGame.turnDurationSec || TURN_DURATION_SEC) * 1000;
        CG?.playSfx?.("hit");
      }

      return curGame;
    });
  }

  function restartRoomGame(nextType) {
    const room = mpState.roomData;
    if (!room) return;
    const gameType = nextType || room.game?.type || "cardduel";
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

    if (game.type === "cardduel" && game.duel) {
      const CG = window.MyHavenCardGames;
      const duel = game.duel;
      const actingRole = getActingRole() || "p1";
      const myHand = actingRole === "p1" ? duel.p1Hand || [] : duel.p2Hand || [];
      const myUsed = actingRole === "p1" ? duel.p1Used || [] : duel.p2Used || [];
      const last = duel.lastRound;

      return `
        <div class="cg-mp-duel-wrap">
          <div class="cg-mp-scorebar">
            <span>P1: <strong>${duel.p1Score || 0}</strong></span>
            <span class="cg-round-pill">ROUND ${duel.round || 1} / 3</span>
            <span>P2: <strong>${duel.p2Score || 0}</strong></span>
          </div>

          <div class="cg-mp-stage">
            <div class="cg-mp-slot">
              <span class="cg-fighter-tag">P1</span>
              ${
                duel.p1Pick?.card
                  ? CG.renderPhotoCardVisual(duel.p1Pick.card, { hidden: true, compact: true })
                  : last?.p1Card
                  ? CG.renderPhotoCardVisual(last.p1Card, { compact: true, badgeText: `${last.dmg1}` })
                  : `<div class="cg-bj-empty">รอ P1 เลือกการ์ด</div>`
              }
            </div>
            <div class="cg-vs-badge">VS</div>
            <div class="cg-mp-slot">
              <span class="cg-fighter-tag is-ai-tag">P2</span>
              ${
                last?.p2Card && !duel.p1Pick
                  ? CG.renderPhotoCardVisual(last.p2Card, { compact: true, badgeText: `${last.dmg2}` })
                  : `<div class="cg-bj-empty">${duel.p1Pick ? "ถึงตา P2!" : "รอปะทะ"}</div>`
              }
            </div>
          </div>

          ${
            !game.winner
              ? `<div class="cg-mp-stance-bar">
                  <span class="cg-strip-label">ท่าของ ${actingRole.toUpperCase()}:</span>
                  <button type="button" class="pill-chip ${mpDuelStance === "strike" ? "is-active" : ""}" data-mp-stance="strike">⚔️ Strike</button>
                  <button type="button" class="pill-chip ${mpDuelStance === "guard" ? "is-active" : ""}" data-mp-stance="guard">🛡️ Guard (สวนกลับ)</button>
                </div>
                <div class="cg-hand-grid">
                  ${myHand
                    .map((card, idx) => {
                      const isUsed = myUsed.includes(card.id);
                      return `
                        <button type="button" class="cg-hand-btn" data-mp-duel-card="${idx}" ${!myCanAct || isUsed ? "disabled" : ""}>
                          ${CG ? CG.renderPhotoCardVisual(card, { compact: true, used: isUsed, useOwnedLevel: false }) : escapeHtml(card.name)}
                        </button>
                      `;
                    })
                    .join("")}
                </div>`
              : ""
          }
        </div>
      `;
    }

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
                <option value="cardduel">⚔️ Photo Card Duel (ดวลการ์ดรูป 2 คน · 3 รอบ)</option>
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
      panel.querySelector("#mp-quick-demo-btn")?.addEventListener("click", () => startLocalDemoRoom("cardduel"));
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
    const game = room.game || createInitialGameState("cardduel", false);
    const p1 = meta.players?.p1;
    const p2 = meta.players?.p2;
    const gameLabel =
      game.type === "cardduel"
        ? "⚔️ Photo Card Duel"
        : game.type === "checkers"
        ? "👑 หมากฮอสไทย"
        : "🟣🟠 Connect 4";
    const nextSwitchType =
      game.type === "cardduel" ? "connect4" : game.type === "connect4" ? "checkers" : "cardduel";
    const nextSwitchLabel =
      nextSwitchType === "cardduel"
        ? "⚔️ Photo Card Duel"
        : nextSwitchType === "connect4"
        ? "🟣🟠 Connect 4"
        : "👑 หมากฮอสไทย";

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
              สลับเป็น ${nextSwitchLabel}
            </button>
          </div>
        </article>

        <!-- Active Board Area -->
        <article class="bento-card">
          <div class="card-accent-bar bar-lime"></div>
          <div class="card-header">
            <div class="card-title-group">
              <span class="card-badge badge-lime">Realtime Arena</span>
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
      restartRoomGame(nextSwitchType);
    });

    panel.querySelectorAll("[data-mp-stance]").forEach((btn) => {
      btn.addEventListener("click", () => {
        mpDuelStance = btn.dataset.mpStance;
        renderMultiplayerPanel();
      });
    });

    panel.querySelectorAll("[data-mp-duel-card]").forEach((btn) => {
      btn.addEventListener("click", () => handleCardDuelPick(Number(btn.dataset.mpDuelCard)));
    });

    panel.querySelectorAll("[data-c4-col]").forEach((el) => {
      el.addEventListener("click", () => handleConnect4Drop(Number(el.dataset.c4Col)));
    });

    panel.querySelectorAll("[data-chk-idx]").forEach((btn) => {
      btn.addEventListener("click", () => handleCheckersSquareClick(Number(btn.dataset.chkIdx)));
    });
  }

  /* =========================================================
     PHOTO CARD GAME ARENA SHELL & INITIALIZATION
     ========================================================= */
  const VALID_CARD_SUBTABS = [
    "snap",
    "clash",
    "hilo",
    "blackjack",
    "memory",
    "multiplayer",
    "crash",
    "slot",
    "sicbo",
    "derby",
    "rhythm",
    "raid",
    "stocks"
  ];

  function switchArcadeSubtab(subtab) {
    const target = VALID_CARD_SUBTABS.includes(subtab) ? subtab : "snap";
    document.querySelectorAll("[data-arcade-subtab]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.arcadeSubtab === target);
    });
    VALID_CARD_SUBTABS.forEach((key) => {
      document.getElementById(`arcade-panel-${key}`)?.classList.toggle("is-active", key === target);
    });
    storage.set(SUBTAB_KEY, target);

    if (target === "snap") window.MyHavenPetSnap?.render?.();
    const CG = window.MyHavenCardGames;
    if (CG) {
      if (target === "clash") CG.renderClash();
      else if (target === "hilo") CG.renderHilo();
      else if (target === "blackjack") CG.renderBlackjack();
      else if (target === "memory") CG.renderMemory();
    }
    const SG = window.MyHavenStardustGames;
    if (SG) {
      if (target === "crash") SG.renderCrash();
      else if (target === "slot") SG.renderSlot();
      else if (target === "sicbo") SG.renderSicBo();
      else if (target === "derby") SG.renderDerby();
      else if (target === "rhythm") SG.renderRhythm();
    }
    const RM = window.MyHavenRaidMarket;
    if (RM) {
      if (target === "raid") RM.renderRaid();
      else if (target === "stocks") RM.renderStocks();
    }
    if (target === "multiplayer") renderMultiplayerPanel();
  }

  function initArcade() {
    const root = document.getElementById("arcade-root");
    if (!root) return;

    root.innerHTML = `
      <div class="view-header">
        <div>
          <h1 class="view-title">${icon("arcade", "is-lg")}Card Game Arena</h1>
          <p class="view-subtitle">ศูนย์รวมการ์ดเกมใช้รูปสุดมันส์! ดวลการ์ด 3v3 · ทายพลังสูง-ต่ำ · แบล็คแจ็ค 21 · จับคู่การ์ด และดวล 2 คนแบบเรียลไทม์</p>
        </div>
        <div class="arcade-subtabs cg-game-tabs" role="tablist" aria-label="เลือกการ์ดเกม">
          <button type="button" class="pill-chip is-active" data-arcade-subtab="snap">⚡ Hero Snap!</button>
          <button type="button" class="pill-chip" data-arcade-subtab="clash">⚔️ Card Clash 3v3</button>
          <button type="button" class="pill-chip" data-arcade-subtab="hilo">🔥 Higher / Lower</button>
          <button type="button" class="pill-chip" data-arcade-subtab="blackjack">🃏 Card 21</button>
          <button type="button" class="pill-chip" data-arcade-subtab="crash">🚀 Rocket Crash</button>
          <button type="button" class="pill-chip" data-arcade-subtab="slot">🎰 Hero Slot</button>
          <button type="button" class="pill-chip" data-arcade-subtab="sicbo">🎯 Hi-Lo Dice</button>
          <button type="button" class="pill-chip" data-arcade-subtab="derby">🏇 Hero Derby</button>
          <button type="button" class="pill-chip" data-arcade-subtab="rhythm">🕹️ Rhythm Beat</button>
          <button type="button" class="pill-chip" data-arcade-subtab="raid">🦖 Raid Boss</button>
          <button type="button" class="pill-chip" data-arcade-subtab="stocks">📈 Card Stocks</button>
          <button type="button" class="pill-chip" data-arcade-subtab="memory">🧠 Memory Flip</button>
          <button type="button" class="pill-chip" data-arcade-subtab="multiplayer">👥 2P Card Duel</button>
        </div>
      </div>

      <div id="arcade-panel-snap" class="arcade-panel is-active"></div>

      <div id="arcade-panel-clash" class="arcade-panel">
        <div id="cg-clash-root"></div>
      </div>

      <div id="arcade-panel-hilo" class="arcade-panel">
        <div id="cg-hilo-root"></div>
      </div>

      <div id="arcade-panel-blackjack" class="arcade-panel">
        <div id="cg-bj-root"></div>
      </div>

      <div id="arcade-panel-crash" class="arcade-panel">
        <div id="sg-crash-root"></div>
      </div>

      <div id="arcade-panel-slot" class="arcade-panel">
        <div id="sg-slot-root"></div>
      </div>

      <div id="arcade-panel-sicbo" class="arcade-panel">
        <div id="sg-sicbo-root"></div>
      </div>

      <div id="arcade-panel-derby" class="arcade-panel">
        <div id="sg-derby-root"></div>
      </div>

      <div id="arcade-panel-rhythm" class="arcade-panel">
        <div id="sg-rhythm-root"></div>
      </div>

      <div id="arcade-panel-raid" class="arcade-panel">
        <div id="rm-raid-root"></div>
      </div>

      <div id="arcade-panel-stocks" class="arcade-panel">
        <div id="rm-stocks-root"></div>
      </div>

      <div id="arcade-panel-memory" class="arcade-panel">
        <div id="cg-memory-root"></div>
      </div>

      <div id="arcade-panel-multiplayer" class="arcade-panel">
        <div id="arcade-mp-panel"></div>
      </div>
    `;

    root.querySelectorAll("[data-arcade-subtab]").forEach((btn) => {
      btn.addEventListener("click", () => switchArcadeSubtab(btn.dataset.arcadeSubtab));
    });

    const savedSubtab = storage.get(SUBTAB_KEY, "clash");
    const initialSubtab = window.MyHaven.initialRoomCode
      ? "multiplayer"
      : VALID_CARD_SUBTABS.includes(savedSubtab)
      ? savedSubtab
      : "clash";
    switchArcadeSubtab(initialSubtab);
  }

  window.addEventListener("beforeunload", cleanupRoomSubscriptions);
  document.addEventListener("DOMContentLoaded", initArcade);
})();
