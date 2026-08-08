// Telegram Chess Mini App - Ultimate Campaign, i18n & Multiplayer Engine

document.addEventListener('DOMContentLoaded', () => {
  const tg = window.Telegram?.WebApp;
  if (tg) {
    tg.ready();
    tg.expand();
  }

  const socket = io();
  let game = new Chess();

  // Compatibility polyfills for chess.js versions
  if (typeof Chess !== 'undefined' && Chess.prototype) {
    if (!Chess.prototype.inCheck) Chess.prototype.inCheck = function() { return typeof this.in_check === 'function' ? this.in_check() : false; };
    if (!Chess.prototype.isGameOver) Chess.prototype.isGameOver = function() { return typeof this.game_over === 'function' ? this.game_over() : (typeof this.is_game_over === 'function' ? this.is_game_over() : false); };
    if (!Chess.prototype.isCheckmate) Chess.prototype.isCheckmate = function() { return typeof this.in_checkmate === 'function' ? this.in_checkmate() : false; };
    if (!Chess.prototype.isDraw) Chess.prototype.isDraw = function() { return typeof this.in_draw === 'function' ? this.in_draw() : false; };
    if (!Chess.prototype.isStalemate) Chess.prototype.isStalemate = function() { return typeof this.in_stalemate === 'function' ? this.in_stalemate() : false; };
    if (!Chess.prototype.isThreefoldRepetition) Chess.prototype.isThreefoldRepetition = function() { return typeof this.in_threefold_repetition === 'function' ? this.in_threefold_repetition() : false; };
  }

  // User Profile
  let selectedAvatar = '👑';
  const tgUser = tg?.initDataUnsafe?.user;
  const savedName = localStorage.getItem('chess_user_name') || (tgUser ? `${tgUser.first_name}` : '');

  let currentUser = {
    id: tgUser ? tgUser.id : 'user_' + Math.floor(Math.random() * 10000),
    name: savedName || '',
    avatar: selectedAvatar
  };

  // State Variables
  let currentRoomId = null;
  let playerColor = 'w';
  let isMyTurn = false;
  let gameMode = 'pvp'; // 'pvp', 'ai', or 'campaign'
  let currentCampaignVariant = 'uzbek';
  let currentCampaignLevel = 1;
  let moveCountInGame = 0;
  let selectedSquare = null;
  let possibleMoves = [];
  let pendingPromotionMove = null;
  let activeChallengeChallengerSocketId = null;

  // Solid Crisp Glyph Symbols
  const pieceGlyphs = {
    'k': '♚', 'q': '♛', 'r': '♜', 'b': '♝', 'n': '♞', 'p': '♟'
  };

  // DOM Elements
  const boardEl = document.getElementById('board');
  const onlineCounter = document.getElementById('onlineCounter');
  const myNameEl = document.getElementById('myName');
  const myAvatarEl = document.getElementById('myAvatar');
  const opponentNameEl = document.getElementById('opponentName');
  const opponentAvatarEl = document.getElementById('opponentAvatar');
  const myTimerEl = document.getElementById('myTimer');
  const opponentTimerEl = document.getElementById('opponentTimer');
  const myBar = document.getElementById('myBar');
  const opponentBar = document.getElementById('opponentBar');
  const myCapturedEl = document.getElementById('myCaptured');
  const opponentCapturedEl = document.getElementById('opponentCaptured');

  // Modals
  const loginModal = document.getElementById('loginModal');
  const lobbyModal = document.getElementById('lobbyModal');
  const challengeModal = document.getElementById('challengeModal');
  const menuModal = document.getElementById('menuModal');
  const campaignModal = document.getElementById('campaignModal');
  const settingsModal = document.getElementById('settingsModal');
  const chatModal = document.getElementById('chatModal');
  const promotionModal = document.getElementById('promotionModal');
  const gameOverModal = document.getElementById('gameOverModal');

  const loginNameInput = document.getElementById('loginNameInput');
  const onlineUsersList = document.getElementById('onlineUsersList');

  // Buttons
  const btnStartApp = document.getElementById('btnStartApp');
  const btnQuickAI = document.getElementById('btnQuickAI');
  const lobbyBtn = document.getElementById('lobbyBtn');
  const closeLobbyBtn = document.getElementById('closeLobbyBtn');
  const btnOpenLobby = document.getElementById('btnOpenLobby');
  const btnOpenCampaign = document.getElementById('btnOpenCampaign');
  const campaignBtn = document.getElementById('campaignBtn');
  const closeCampaignBtn = document.getElementById('closeCampaignBtn');
  const settingsBtn = document.getElementById('settingsBtn');
  const closeSettingsBtn = document.getElementById('closeSettingsBtn');
  const chatBtn = document.getElementById('chatBtn');
  const closeChatBtn = document.getElementById('closeChatBtn');
  const btnPlayAI = document.getElementById('btnPlayAI');
  const btnResign = document.getElementById('btnResign');
  const btnNewGame = document.getElementById('btnNewGame');
  const btnNextLevel = document.getElementById('btnNextLevel');
  const homeBtn = document.getElementById('homeBtn');
  const btnAcceptChallenge = document.getElementById('btnAcceptChallenge');
  const btnDeclineChallenge = document.getElementById('btnDeclineChallenge');

  // Chat Elements
  const chatInput = document.getElementById('chatInput');
  const sendChatBtn = document.getElementById('sendChatBtn');
  const chatMessages = document.getElementById('chatMessages');

  // Initialize i18n
  if (window.i18n) {
    const langSelect = document.getElementById('langSelect');
    if (langSelect) {
      langSelect.value = window.i18n.currentLang;
      langSelect.addEventListener('change', (e) => {
        window.i18n.setLanguage(e.target.value);
      });
    }
    window.i18n.setLanguage(window.i18n.currentLang);
  }

  // Initialize Themes
  if (window.themeManager) {
    document.querySelectorAll('#boardThemeGrid .theme-btn').forEach(btn => {
      if (btn.dataset.board === window.themeManager.currentBoardTheme) btn.classList.add('active');
      else btn.classList.remove('active');

      btn.addEventListener('click', (e) => {
        document.querySelectorAll('#boardThemeGrid .theme-btn').forEach(b => b.classList.remove('active'));
        e.currentTarget.classList.add('active');
        window.themeManager.applyTheme(e.currentTarget.dataset.board, window.themeManager.currentPieceTheme);
      });
    });

    document.querySelectorAll('#pieceThemeGrid .theme-btn').forEach(btn => {
      if (btn.dataset.piece === window.themeManager.currentPieceTheme) btn.classList.add('active');
      else btn.classList.remove('active');

      btn.addEventListener('click', (e) => {
        document.querySelectorAll('#pieceThemeGrid .theme-btn').forEach(b => b.classList.remove('active'));
        e.currentTarget.classList.add('active');
        window.themeManager.applyTheme(window.themeManager.currentBoardTheme, e.currentTarget.dataset.piece);
      });
    });
  }

  if (savedName) loginNameInput.value = savedName;

  // Avatar Selection
  document.querySelectorAll('.avatar-opt').forEach(btn => {
    btn.addEventListener('click', (e) => {
      document.querySelectorAll('.avatar-opt').forEach(b => b.classList.remove('active'));
      const target = e.currentTarget || e.target;
      target.classList.add('active');
      selectedAvatar = target.dataset.avatar || target.getAttribute('data-avatar');
    });
  });

  // Sound Effects
  const playSound = (type) => {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      if (type === 'move') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(200, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(70, ctx.currentTime + 0.08);
        gain.gain.setValueAtTime(0.3, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.08);
        osc.start();
        osc.stop(ctx.currentTime + 0.08);
      } else if (type === 'capture') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(400, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(90, ctx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.35, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
        osc.start();
        osc.stop(ctx.currentTime + 0.1);
      }
    } catch (e) {}
  };

  // Login Handler
  const processLogin = () => {
    const name = loginNameInput.value.trim() || 'O\'yinchi';

    currentUser.name = name;
    currentUser.avatar = selectedAvatar;
    localStorage.setItem('chess_user_name', name);

    myNameEl.textContent = currentUser.name;
    myAvatarEl.textContent = currentUser.avatar;

    loginModal.classList.remove('active');
    socket.emit('user_login', currentUser);
  };

  btnStartApp.addEventListener('click', () => {
    processLogin();
    menuModal.classList.add('active');
  });

  if (btnQuickAI) {
    btnQuickAI.addEventListener('click', () => {
      processLogin();
      startAIGame();
    });
  }

  // -------------------------------------------------------------
  // SHAXMAT TAXTASI RENDER
  // -------------------------------------------------------------
  const renderBoard = () => {
    boardEl.innerHTML = '';
    const boardState = game.board(); // 8x8 array (boardState[0] is rank 8, boardState[7] is rank 1)
    const isFlipped = playerColor === 'b';

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const row = isFlipped ? 7 - r : r;
        const col = isFlipped ? 7 - c : c;

        const squareName = String.fromCharCode(97 + col) + (8 - row);
        const squareObj = boardState[row][col];
        const isLight = (row + col) % 2 === 0;

        const squareEl = document.createElement('div');
        squareEl.className = `square ${isLight ? 'light' : 'dark'}`;
        squareEl.dataset.square = squareName;

        if (selectedSquare === squareName) {
          squareEl.classList.add('selected');
        }

        const moveTarget = possibleMoves.find(m => m.to === squareName);
        if (moveTarget) {
          if (moveTarget.captured) squareEl.classList.add('hint-capture');
          else squareEl.classList.add('hint');
        }

        if (squareObj) {
          const pieceEl = document.createElement('div');
          pieceEl.className = `piece ${squareObj.color === 'w' ? 'white-piece' : 'black-piece'}`;
          pieceEl.textContent = pieceGlyphs[squareObj.type] || '';
          squareEl.appendChild(pieceEl);

          if (squareObj.type === 'k' && squareObj.color === game.turn() && game.inCheck()) {
            squareEl.classList.add('in-check');
          }
        }

        squareEl.addEventListener('click', () => handleSquareClick(squareName));
        boardEl.appendChild(squareEl);
      }
    }

    updateTurnBars();
    updateCapturedPieces();
  };

  const updateCapturedPieces = () => {
    const history = game.history({ verbose: true });
    const capturedWhite = [];
    const capturedBlack = [];

    history.forEach(m => {
      if (m.captured) {
        const char = pieceGlyphs[m.captured];
        if (m.color === 'w') capturedBlack.push(char);
        else capturedWhite.push(char);
      }
    });

    if (playerColor === 'w') {
      myCapturedEl.textContent = capturedWhite.join('');
      opponentCapturedEl.textContent = capturedBlack.join('');
    } else {
      myCapturedEl.textContent = capturedBlack.join('');
      opponentCapturedEl.textContent = capturedWhite.join('');
    }
  };

  const updateTurnBars = () => {
    const currentTurn = game.turn();
    isMyTurn = (currentTurn === playerColor);

    if (currentTurn === 'w') {
      if (playerColor === 'w') {
        myBar.classList.add('active-turn');
        opponentBar.classList.remove('active-turn');
      } else {
        opponentBar.classList.add('active-turn');
        myBar.classList.remove('active-turn');
      }
    } else {
      if (playerColor === 'b') {
        myBar.classList.add('active-turn');
        opponentBar.classList.remove('active-turn');
      } else {
        opponentBar.classList.add('active-turn');
        myBar.classList.remove('active-turn');
      }
    }
  };

  // -------------------------------------------------------------
  // YURIS LOGIKASI
  // -------------------------------------------------------------
  const handleSquareClick = (squareName) => {
    if (gameMode === 'pvp' && !isMyTurn) return;
    if (game.isGameOver()) return;

    const piece = game.get(squareName);

    if (selectedSquare) {
      if (selectedSquare === squareName) {
        selectedSquare = null;
        possibleMoves = [];
        renderBoard();
        return;
      }

      const moveObj = possibleMoves.find(m => m.to === squareName);
      if (moveObj) {
        if (moveObj.flags && moveObj.flags.includes('p')) {
          pendingPromotionMove = moveObj;
          promotionModal.classList.add('active');
          return;
        }

        executeMove({ from: selectedSquare, to: squareName });
        return;
      }
    }

    if (piece && piece.color === game.turn() && (gameMode !== 'pvp' || piece.color === playerColor)) {
      selectedSquare = squareName;
      possibleMoves = game.moves({ square: squareName, verbose: true });
      renderBoard();
    } else {
      selectedSquare = null;
      possibleMoves = [];
      renderBoard();
    }
  };

  const executeMove = (move) => {
    try {
      const res = game.move(move);
      if (res) {
        moveCountInGame++;
        selectedSquare = null;
        possibleMoves = [];

        tg?.HapticFeedback?.impactOccurred('medium');
        playSound(res.captured ? 'capture' : 'move');

        renderBoard();

        if (gameMode === 'pvp') {
          socket.emit('make_move', { roomId: currentRoomId, move: { from: res.from, to: res.to, promotion: res.promotion } });
        } else if ((gameMode === 'ai' || gameMode === 'campaign') && !game.isGameOver()) {
          setTimeout(makeAIMove, 500);
        }

        checkLocalGameOver();
      }
    } catch (e) {
      console.error('Move error:', e);
    }
  };

  const makeAIMove = () => {
    if (game.isGameOver()) return;
    const moves = game.moves({ verbose: true });
    if (moves.length === 0) return;

    // AI Logic according to level
    let chosenMove;
    const botProfile = window.levelEngine ? window.levelEngine.getBotProfile(currentCampaignVariant, currentCampaignLevel) : { difficulty: 3 };
    
    // Higher difficulty AI prioritizes captures & checks
    if (botProfile.difficulty >= 5) {
      const checks = moves.filter(m => m.san && m.san.includes('+'));
      const captures = moves.filter(m => m.captured);
      if (checks.length > 0 && Math.random() > 0.3) {
        chosenMove = checks[Math.floor(Math.random() * checks.length)];
      } else if (captures.length > 0 && Math.random() > 0.2) {
        chosenMove = captures[Math.floor(Math.random() * captures.length)];
      }
    }

    if (!chosenMove) {
      const captures = moves.filter(m => m.captured);
      chosenMove = (captures.length > 0 && Math.random() > 0.4)
        ? captures[Math.floor(Math.random() * captures.length)]
        : moves[Math.floor(Math.random() * moves.length)];
    }

    game.move(chosenMove);
    playSound(chosenMove.captured ? 'capture' : 'move');
    renderBoard();
    checkLocalGameOver();
  };

  const checkLocalGameOver = () => {
    if (game.isGameOver()) {
      let title = window.i18n ? window.i18n.getText('gameOver') : 'O\'yin Yakunlandi!';
      let msg = '';
      let isWin = false;

      if (game.isCheckmate()) {
        const winner = game.turn() === 'w' ? 'Qora' : 'Oq';
        const winnerColor = game.turn() === 'w' ? 'b' : 'w';
        msg = `Mot! ${winner} donalar g'alaba qozondi!`;
        if (winnerColor === playerColor) isWin = true;
      } else if (game.isDraw()) {
        msg = 'Durang!';
      }

      if (gameMode === 'campaign' && isWin) {
        let stars = 1;
        if (moveCountInGame <= 20) stars = 3;
        else if (moveCountInGame <= 35) stars = 2;

        window.levelEngine.saveProgress(currentCampaignVariant, currentCampaignLevel, stars);
        btnNextLevel.classList.remove('hidden');
      } else {
        btnNextLevel.classList.add('hidden');
      }

      showGameOver(title, msg);
    }
  };

  const startAIGame = () => {
    gameMode = 'ai';
    playerColor = 'w';
    game = new Chess();
    selectedSquare = null;
    possibleMoves = [];
    moveCountInGame = 0;

    opponentNameEl.textContent = '🤖 Sun\'iy Intelekt (AI)';
    opponentAvatarEl.textContent = '🤖';
    
    menuModal.classList.remove('active');
    campaignModal.classList.remove('active');
    gameOverModal.classList.remove('active');
    renderBoard();
  };

  const startCampaignLevel = (variantId, levelNumber) => {
    gameMode = 'campaign';
    currentCampaignVariant = variantId;
    currentCampaignLevel = levelNumber;
    playerColor = 'w';
    game = new Chess();
    selectedSquare = null;
    possibleMoves = [];
    moveCountInGame = 0;

    const bot = window.levelEngine.getBotProfile(variantId, levelNumber);
    opponentNameEl.textContent = bot.name;
    opponentAvatarEl.textContent = bot.avatar;

    campaignModal.classList.remove('active');
    menuModal.classList.remove('active');
    gameOverModal.classList.remove('active');
    renderBoard();
  };

  // -------------------------------------------------------------
  // CAMPAIGN LEVEL MAP RENDER
  // -------------------------------------------------------------
  const renderCampaignGrid = (variantId) => {
    currentCampaignVariant = variantId;
    const variant = window.levelEngine.campaignVariants[variantId];
    const stats = window.levelEngine.getVariantStats(variantId);
    const progress = window.levelEngine.getSavedProgress()[variantId] || { 1: 0 };

    document.getElementById('campaignVariantName').textContent = variant.name;
    document.getElementById('campaignStarsBadge').textContent = `⭐ ${stats.totalStars}/${variant.totalLevels * 3}`;

    const gridEl = document.getElementById('levelsGrid');
    gridEl.innerHTML = '';

    for (let lvl = 1; lvl <= variant.totalLevels; lvl++) {
      const isUnlocked = progress[lvl] !== undefined;
      const starsCount = progress[lvl] || 0;

      const card = document.createElement('div');
      card.className = `level-card ${isUnlocked ? 'unlocked' : 'locked'}`;
      
      let starsHtml = '☆☆☆';
      if (starsCount === 3) starsHtml = '⭐⭐⭐';
      else if (starsCount === 2) starsHtml = '⭐⭐☆';
      else if (starsCount === 1) starsHtml = '⭐☆☆';

      card.innerHTML = `
        <div class="level-num">${isUnlocked ? lvl : '🔒'}</div>
        <div class="level-stars">${isUnlocked ? starsHtml : ''}</div>
      `;

      if (isUnlocked) {
        card.addEventListener('click', () => startCampaignLevel(variantId, lvl));
      }

      gridEl.appendChild(card);
    }
  };

  // -------------------------------------------------------------
  // REAL-TIME LOBBY & SOCKET EVENTS
  // -------------------------------------------------------------
  socket.on('online_users_update', (users) => {
    onlineCounter.textContent = `Online: ${users.length}`;
    onlineUsersList.innerHTML = '';

    const otherUsers = users.filter(u => u.socketId !== socket.id);

    if (otherUsers.length === 0) {
      onlineUsersList.innerHTML = '<div class="empty-list">Hozirda boshqa onlayn o\'yinchilar yo\'q...</div>';
      return;
    }

    otherUsers.forEach(u => {
      const card = document.createElement('div');
      card.className = 'user-card';

      const info = document.createElement('div');
      info.className = 'user-card-info';
      info.innerHTML = `<span style="font-size:1.3rem;">${u.avatar || '👑'}</span>
        <div>
          <div class="user-card-name">${u.name}</div>
          <div class="user-card-status">${u.status === 'playing' ? '🔴 O\'yinda' : '🟢 Bo\'sh'}</div>
        </div>`;

      const challengeBtn = document.createElement('button');
      challengeBtn.className = 'btn btn-secondary btn-small';
      challengeBtn.textContent = '⚔️ Taklif qilish';
      if (u.status === 'playing') challengeBtn.disabled = true;

      challengeBtn.addEventListener('click', () => {
        socket.emit('send_challenge', { targetSocketId: u.socketId });
        challengeBtn.textContent = '⏳ Yuborildi...';
        setTimeout(() => challengeBtn.textContent = '⚔️ Taklif qilish', 3000);
      });

      card.appendChild(info);
      card.appendChild(challengeBtn);
      onlineUsersList.appendChild(card);
    });
  });

  socket.on('receive_challenge', (data) => {
    activeChallengeChallengerSocketId = data.challengerSocketId;
    document.getElementById('challengerNameDisplay').textContent = `${data.challengerAvatar} ${data.challengerName}`;
    challengeModal.classList.add('active');
  });

  btnAcceptChallenge.addEventListener('click', () => {
    if (activeChallengeChallengerSocketId) {
      socket.emit('accept_challenge', { challengerSocketId: activeChallengeChallengerSocketId });
      challengeModal.classList.remove('active');
      lobbyModal.classList.remove('active');
      menuModal.classList.remove('active');
    }
  });

  btnDeclineChallenge.addEventListener('click', () => {
    if (activeChallengeChallengerSocketId) {
      socket.emit('decline_challenge', { challengerSocketId: activeChallengeChallengerSocketId });
      challengeModal.classList.remove('active');
    }
  });

  socket.on('game_start', (data) => {
    currentRoomId = data.roomId;
    game = new Chess(data.fen);
    gameMode = 'pvp';

    if (data.players.white && data.players.white.socketId === socket.id) {
      playerColor = 'w';
    } else if (data.players.black && data.players.black.socketId === socket.id) {
      playerColor = 'b';
    } else if (data.players.white && data.players.white.id === currentUser.id) {
      playerColor = 'w';
    } else if (data.players.black && data.players.black.id === currentUser.id) {
      playerColor = 'b';
    }

    selectedSquare = null;
    possibleMoves = [];

    menuModal.classList.remove('active');
    lobbyModal.classList.remove('active');
    challengeModal.classList.remove('active');
    gameOverModal.classList.remove('active');

    const opponent = playerColor === 'w' ? data.players.black : data.players.white;
    opponentNameEl.textContent = opponent ? opponent.name : 'Raqib';
    opponentAvatarEl.textContent = opponent ? (opponent.avatar || '👤') : '👤';

    renderBoard();
  });

  socket.on('move_made', (data) => {
    game.load(data.fen);
    selectedSquare = null;
    possibleMoves = [];

    if (data.move && data.move.color !== playerColor) {
      playSound(data.move.captured ? 'capture' : 'move');
    }

    renderBoard();
    checkLocalGameOver();
  });

  socket.on('timer_update', (data) => {
    const formatTime = (sec) => {
      const m = Math.floor(sec / 60).toString().padStart(2, '0');
      const s = (sec % 60).toString().padStart(2, '0');
      return `${m}:${s}`;
    };

    if (playerColor === 'w') {
      myTimerEl.textContent = formatTime(data.white);
      opponentTimerEl.textContent = formatTime(data.black);
    } else {
      myTimerEl.textContent = formatTime(data.black);
      opponentTimerEl.textContent = formatTime(data.white);
    }
  });

  // REAL-TIME CHAT EVENTS
  const sendChatMessage = (text) => {
    const msg = text || chatInput.value.trim();
    if (!msg) return;

    if (gameMode === 'pvp' && currentRoomId) {
      socket.emit('send_chat_msg', { roomId: currentRoomId, message: msg });
    } else {
      // Local chat for AI mode
      appendChatMessage({
        senderName: currentUser.name,
        senderAvatar: currentUser.avatar,
        message: msg,
        isMine: true,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      });
      setTimeout(() => {
        appendChatMessage({
          senderName: '🤖 AI Bot',
          senderAvatar: '🤖',
          message: '♟️ Omad yor bo\'lsin!',
          isMine: false,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        });
      }, 800);
    }
    chatInput.value = '';
  };

  const appendChatMessage = (data) => {
    const isMine = data.senderId === socket.id || data.isMine;
    const msgEl = document.createElement('div');
    msgEl.className = `chat-msg ${isMine ? 'mine' : 'other'}`;
    msgEl.innerHTML = `
      <div class="chat-msg-header">${data.senderAvatar} ${data.senderName} (${data.time})</div>
      <div>${data.message}</div>
    `;
    
    // Clear system msg if present
    const sysMsg = chatMessages.querySelector('.chat-system-msg');
    if (sysMsg) sysMsg.remove();

    chatMessages.appendChild(msgEl);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  };

  socket.on('receive_chat_msg', (data) => {
    appendChatMessage(data);
  });

  sendChatBtn.addEventListener('click', () => sendChatMessage());
  chatInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') sendChatMessage();
  });

  document.querySelectorAll('.emoji-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const emoji = e.target.dataset.emoji;
      sendChatMessage(emoji);
    });
  });

  socket.on('game_over', (data) => {
    showGameOver('O\'yin yakunlandi!', data.message);
  });

  socket.on('error_msg', (msg) => {
    alert(msg);
  });

  const showGameOver = (title, msg) => {
    document.getElementById('resultTitle').textContent = title;
    document.getElementById('resultMessage').textContent = msg;
    gameOverModal.classList.add('active');
  };

  // Navigation & Modals
  lobbyBtn.addEventListener('click', () => lobbyModal.classList.add('active'));
  btnOpenLobby.addEventListener('click', () => {
    menuModal.classList.remove('active');
    lobbyModal.classList.add('active');
  });
  closeLobbyBtn.addEventListener('click', () => lobbyModal.classList.remove('active'));

  campaignBtn.addEventListener('click', () => {
    renderCampaignGrid(currentCampaignVariant);
    campaignModal.classList.add('active');
  });
  btnOpenCampaign.addEventListener('click', () => {
    renderCampaignGrid(currentCampaignVariant);
    menuModal.classList.remove('active');
    campaignModal.classList.add('active');
  });
  closeCampaignBtn.addEventListener('click', () => campaignModal.classList.remove('active'));

  document.querySelectorAll('.variant-tabs .tab-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      document.querySelectorAll('.variant-tabs .tab-btn').forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
      renderCampaignGrid(e.target.dataset.variant);
    });
  });

  settingsBtn.addEventListener('click', () => settingsModal.classList.add('active'));
  closeSettingsBtn.addEventListener('click', () => settingsModal.classList.remove('active'));

  chatBtn.addEventListener('click', () => chatModal.classList.add('active'));
  closeChatBtn.addEventListener('click', () => chatModal.classList.remove('active'));

  btnPlayAI.addEventListener('click', () => startAIGame());

  btnNextLevel.addEventListener('click', () => {
    const total = window.levelEngine.campaignVariants[currentCampaignVariant].totalLevels;
    if (currentCampaignLevel < total) {
      startCampaignLevel(currentCampaignVariant, currentCampaignLevel + 1);
    } else {
      gameOverModal.classList.remove('active');
      menuModal.classList.add('active');
    }
  });

  btnResign.addEventListener('click', () => {
    if (confirm('Rostdan ham taslim bo\'lasizmi?')) {
      if (gameMode === 'pvp' && currentRoomId) {
        socket.emit('resign', { roomId: currentRoomId });
      } else {
        showGameOver('Taslim bo\'lindi', 'Siz taslim bo\'ldingiz.');
      }
    }
  });

  document.querySelectorAll('.promo-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const target = e.currentTarget || e.target;
      const piece = target.getAttribute('data-piece') || target.dataset.piece;
      promotionModal.classList.remove('active');
      if (pendingPromotionMove) {
        const from = pendingPromotionMove.from;
        const to = pendingPromotionMove.to;
        pendingPromotionMove = null;
        executeMove({ from, to, promotion: piece });
      }
    });
  });

  btnNewGame.addEventListener('click', () => {
    gameOverModal.classList.remove('active');
    menuModal.classList.add('active');
  });

  homeBtn.addEventListener('click', () => {
    menuModal.classList.add('active');
  });

  renderBoard();
});
