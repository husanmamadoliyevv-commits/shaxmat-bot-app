require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const { Chess } = require('chess.js');

// Compatibility polyfills for chess.js versions
if (Chess && Chess.prototype) {
  if (!Chess.prototype.inCheck) Chess.prototype.inCheck = function() { return typeof this.in_check === 'function' ? this.in_check() : false; };
  if (!Chess.prototype.isGameOver) Chess.prototype.isGameOver = function() { return typeof this.game_over === 'function' ? this.game_over() : (typeof this.is_game_over === 'function' ? this.is_game_over() : false); };
  if (!Chess.prototype.isCheckmate) Chess.prototype.isCheckmate = function() { return typeof this.in_checkmate === 'function' ? this.in_checkmate() : false; };
  if (!Chess.prototype.isDraw) Chess.prototype.isDraw = function() { return typeof this.in_draw === 'function' ? this.in_draw() : false; };
  if (!Chess.prototype.isStalemate) Chess.prototype.isStalemate = function() { return typeof this.in_stalemate === 'function' ? this.in_stalemate() : false; };
  if (!Chess.prototype.isThreefoldRepetition) Chess.prototype.isThreefoldRepetition = function() { return typeof this.in_threefold_repetition === 'function' ? this.in_threefold_repetition() : false; };
}

const TelegramBot = require('node-telegram-bot-api');
const path = require('path');

const PORT = process.env.PORT || 3000;
const BOT_TOKEN = process.env.BOT_TOKEN;
const WEBAPP_URL = process.env.WEBAPP_URL || `http://localhost:${PORT}`;

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

// Telegram Bot (agar BOT_TOKEN mavjud bo'lsa)
if (BOT_TOKEN && BOT_TOKEN !== 'YOUR_TELEGRAM_BOT_TOKEN_HERE') {
  try {
    const bot = new TelegramBot(BOT_TOKEN, { polling: true });
    console.log('✅ Telegram Bot muvaffaqiyatli ishga tushdi!');

    bot.onText(/\/start(?:\s+(.+))?/, (msg, match) => {
      const chatId = msg.chat.id;
      const startParam = match[1];
      const firstName = msg.from.first_name || 'Foydalanuvchi';

      let webAppUrlWithParam = WEBAPP_URL;
      if (startParam) {
        webAppUrlWithParam = `${WEBAPP_URL}?startapp=${startParam}`;
      }

      const welcomeText = 
`♟️ *Xush kelibsiz, ${firstName}!*

Haqiqiy realistik Telegram Shaxmat Mini App-ga xush kelibsiz!

✨ *Imkoniyatlar:*
• 👤 Ism va avatar bilan kirish
• 🌐 Onlayn o'yinchilar ro'yxati va ularga bevosita taklif yuborish
• ⚔️ Real-vaqt rejimida 1v1 shaxmat bahsi
• 🎨 Haqiqiy yog'och taxta va 3D donalar vizualizatsiyasi

Pastdagi tugmani bosing! 👇`;

      bot.sendMessage(chatId, welcomeText, {
        parse_mode: 'Markdown',
        reply_markup: {
          inline_keyboard: [
            [{ text: '🎮 Shaxmat O\'ynash (Mini App)', web_app: { url: webAppUrlWithParam } }],
            [{ text: '⚔️ Do\'stni Taklif Qilish', switch_inline_query: 'Men bilan shaxmat o\'yna!' }]
          ]
        }
      });
    });
  } catch (err) {
    console.error('❌ Bot error:', err.message);
  }
}

// -------------------------------------------------------------
// REALTIME MULTIPLAYER & ONLINE USERS LOBBY ENGINE
// -------------------------------------------------------------

const rooms = new Map();
const onlineUsers = new Map(); // socket.id -> { socketId, id, name, avatar, status }

function generateRoomCode() {
  return 'CHESS-' + Math.random().toString(36).substring(2, 7).toUpperCase();
}

function broadcastOnlineUsers() {
  const usersList = Array.from(onlineUsers.values()).map(u => ({
    socketId: u.socketId,
    id: u.id,
    name: u.name,
    avatar: u.avatar,
    status: u.status
  }));
  io.emit('online_users_update', usersList);
}

function startTimer(roomId) {
  const room = rooms.get(roomId);
  if (!room || room.timerInterval) return;

  room.timerInterval = setInterval(() => {
    if (room.status !== 'playing') {
      clearInterval(room.timerInterval);
      room.timerInterval = null;
      return;
    }

    const currentTurn = room.chess.turn();
    if (currentTurn === 'w') {
      room.timer.white--;
      if (room.timer.white <= 0) {
        room.timer.white = 0;
        room.status = 'ended';
        clearInterval(room.timerInterval);
        io.to(roomId).emit('game_over', {
          reason: 'timeout',
          winner: 'b',
          winnerName: room.players.black ? room.players.black.name : 'Qora',
          message: 'Oq donalar vaqti tugadi! Qora donalar g\'alaba qozondi!'
        });
      }
    } else {
      room.timer.black--;
      if (room.timer.black <= 0) {
        room.timer.black = 0;
        room.status = 'ended';
        clearInterval(room.timerInterval);
        io.to(roomId).emit('game_over', {
          reason: 'timeout',
          winner: 'w',
          winnerName: room.players.white ? room.players.white.name : 'Oq',
          message: 'Qora donalar vaqti tugadi! Oq donalar g\'alaba qozondi!'
        });
      }
    }

    io.to(roomId).emit('timer_update', {
      white: room.timer.white,
      black: room.timer.black,
      turn: currentTurn
    });
  }, 1000);
}

io.on('connection', (socket) => {
  console.log(`🔌 Ulanish: ${socket.id}`);

  // 1. Foydalanuvchi profil bilan tizimga kirganda (Login)
  socket.on('user_login', (userData) => {
    onlineUsers.set(socket.id, {
      socketId: socket.id,
      id: userData.id || socket.id,
      name: userData.name || 'O\'yinchi',
      avatar: userData.avatar || '👑',
      status: 'lobby'
    });
    console.log(`👤 Online user: ${userData.name} (${socket.id})`);
    broadcastOnlineUsers();
  });

  // 2. Bevosita chaqiruv/taklif yuborish (Direct Invite)
  socket.on('send_challenge', ({ targetSocketId }) => {
    const challenger = onlineUsers.get(socket.id);
    const targetUser = onlineUsers.get(targetSocketId);

    if (targetUser && targetUser.status === 'lobby') {
      io.to(targetSocketId).emit('receive_challenge', {
        challengerSocketId: socket.id,
        challengerName: challenger ? challenger.name : 'Noma\'lum o\'yinchi',
        challengerAvatar: challenger ? challenger.avatar : '👑'
      });
    } else {
      socket.emit('error_msg', 'Ushbu o\'yinchi band yoki offline.');
    }
  });

  // Taklifni qabul qilish
  socket.on('accept_challenge', ({ challengerSocketId }) => {
    const player1 = onlineUsers.get(challengerSocketId);
    const player2 = onlineUsers.get(socket.id);

    if (!player1 || !player2) {
      return socket.emit('error_msg', 'Taklif etgan o\'yinchi offline bo\'ldi.');
    }

    const roomId = generateRoomCode();
    const room = {
      id: roomId,
      chess: new Chess(),
      players: {
        white: { socketId: challengerSocketId, id: player1.id, name: player1.name, avatar: player1.avatar },
        black: { socketId: socket.id, id: player2.id, name: player2.name, avatar: player2.avatar }
      },
      timer: { white: 300, black: 300 },
      status: 'playing',
      timerInterval: null
    };

    rooms.set(roomId, room);

    player1.status = 'playing';
    player2.status = 'playing';
    broadcastOnlineUsers();

    const socket1 = io.sockets.sockets.get(challengerSocketId);
    if (socket1) {
      socket1.join(roomId);
      socket1.roomId = roomId;
      socket1.playerColor = 'w';
    }

    socket.join(roomId);
    socket.roomId = roomId;
    socket.playerColor = 'b';

    io.to(roomId).emit('game_start', {
      roomId,
      fen: room.chess.fen(),
      players: room.players,
      timer: room.timer
    });

    startTimer(roomId);
  });

  // Taklifni rad etish
  socket.on('decline_challenge', ({ challengerSocketId }) => {
    const targetUser = onlineUsers.get(socket.id);
    io.to(challengerSocketId).emit('challenge_declined', {
      message: `${targetUser ? targetUser.name : 'O\'yinchi'} taklifingizni rad etdi.`
    });
  });

  // Xona yaratish
  socket.on('create_room', (userData) => {
    const user = onlineUsers.get(socket.id) || userData;
    const roomId = generateRoomCode();
    const room = {
      id: roomId,
      chess: new Chess(),
      players: {
        white: { socketId: socket.id, id: user.id, name: user.name, avatar: user.avatar },
        black: null
      },
      timer: { white: 300, black: 300 },
      status: 'waiting',
      timerInterval: null
    };

    rooms.set(roomId, room);
    socket.join(roomId);
    socket.roomId = roomId;
    socket.playerColor = 'w';

    if (onlineUsers.has(socket.id)) {
      onlineUsers.get(socket.id).status = 'waiting';
      broadcastOnlineUsers();
    }

    socket.emit('room_created', {
      roomId,
      color: 'w',
      fen: room.chess.fen(),
      players: room.players
    });
  });

  // Mavjud xonaga ulanish
  socket.on('join_room', ({ roomId, userData }) => {
    const room = rooms.get(roomId);
    const user = onlineUsers.get(socket.id) || userData;

    if (!room) {
      return socket.emit('error_msg', 'Xona topilmadi yoki yopilgan!');
    }

    if (room.players.black !== null) {
      return socket.emit('error_msg', 'Ushbu xona to\'la!');
    }

    room.players.black = {
      socketId: socket.id,
      id: user.id,
      name: user.name,
      avatar: user.avatar
    };

    room.status = 'playing';
    socket.join(roomId);
    socket.roomId = roomId;
    socket.playerColor = 'b';

    if (onlineUsers.has(socket.id)) onlineUsers.get(socket.id).status = 'playing';
    if (onlineUsers.has(room.players.white.socketId)) onlineUsers.get(room.players.white.socketId).status = 'playing';
    broadcastOnlineUsers();

    io.to(roomId).emit('game_start', {
      roomId,
      fen: room.chess.fen(),
      players: room.players,
      timer: room.timer
    });

    startTimer(roomId);
  });

  // Yuris qilish
  socket.on('make_move', ({ roomId, move }) => {
    const room = rooms.get(roomId);
    if (!room || room.status !== 'playing') return;

    const currentTurn = room.chess.turn();
    if (
      (currentTurn === 'w' && socket.playerColor !== 'w') ||
      (currentTurn === 'b' && socket.playerColor !== 'b')
    ) {
      return socket.emit('error_msg', 'Hozir sizning navbatingiz emas!');
    }

    try {
      const result = room.chess.move(move);
      if (result) {
        const fen = room.chess.fen();
        const isCheck = room.chess.inCheck();
        const isCheckmate = room.chess.isCheckmate();
        const isDraw = room.chess.isDraw() || room.chess.isStalemate() || room.chess.isThreefoldRepetition();

        io.to(roomId).emit('move_made', {
          move: result,
          fen,
          isCheck,
          turn: room.chess.turn()
        });

        if (isCheckmate) {
          room.status = 'ended';
          const winnerColor = currentTurn;
          const winnerName = winnerColor === 'w' ? room.players.white.name : room.players.black.name;
          io.to(roomId).emit('game_over', {
            reason: 'checkmate',
            winner: winnerColor,
            winnerName,
            message: `Mot! ${winnerName} (${winnerColor === 'w' ? 'Oq' : 'Qora'}) g'alaba qozondi!`
          });

          if (onlineUsers.has(room.players.white.socketId)) onlineUsers.get(room.players.white.socketId).status = 'lobby';
          if (onlineUsers.has(room.players.black.socketId)) onlineUsers.get(room.players.black.socketId).status = 'lobby';
          broadcastOnlineUsers();
        } else if (isDraw) {
          room.status = 'ended';
          io.to(roomId).emit('game_over', {
            reason: 'draw',
            winner: null,
            message: 'Durang! O\'yin tenglik bilan yakunlandi.'
          });

          if (onlineUsers.has(room.players.white.socketId)) onlineUsers.get(room.players.white.socketId).status = 'lobby';
          if (onlineUsers.has(room.players.black.socketId)) onlineUsers.get(room.players.black.socketId).status = 'lobby';
          broadcastOnlineUsers();
        }
      }
    } catch (err) {
      socket.emit('error_msg', 'Noto\'g\'ri yuris');
    }
  });

  // Taslim bo'lish
  socket.on('resign', ({ roomId }) => {
    const room = rooms.get(roomId);
    if (!room || room.status !== 'playing') return;

    room.status = 'ended';
    const winnerColor = socket.playerColor === 'w' ? 'b' : 'w';
    const winnerName = winnerColor === 'w' ? room.players.white.name : room.players.black.name;

    io.to(roomId).emit('game_over', {
      reason: 'resign',
      winner: winnerColor,
      winnerName,
      message: `${socket.playerColor === 'w' ? 'Oq' : 'Qora'} donalar taslim bo'ldi. ${winnerName} g'alaba qozondi!`
    });

    if (room.players.white && onlineUsers.has(room.players.white.socketId)) onlineUsers.get(room.players.white.socketId).status = 'lobby';
    if (room.players.black && onlineUsers.has(room.players.black.socketId)) onlineUsers.get(room.players.black.socketId).status = 'lobby';
    broadcastOnlineUsers();
  });

  // Real-time Chat
  socket.on('send_chat_msg', ({ roomId, message }) => {
    const user = onlineUsers.get(socket.id);
    if (!roomId || !message) return;

    io.to(roomId).emit('receive_chat_msg', {
      senderId: socket.id,
      senderName: user ? user.name : 'O\'yinchi',
      senderAvatar: user ? user.avatar : '👑',
      message: message.substring(0, 150),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    });
  });

  // Disconnect
  socket.on('disconnect', () => {
    console.log(`🔌 Uzildi: ${socket.id}`);
    const user = onlineUsers.get(socket.id);
    onlineUsers.delete(socket.id);
    broadcastOnlineUsers();

    if (socket.roomId) {
      const room = rooms.get(socket.roomId);
      if (room && room.status === 'playing') {
        room.status = 'ended';
        if (room.timerInterval) {
          clearInterval(room.timerInterval);
          room.timerInterval = null;
        }
        const winnerColor = socket.playerColor === 'w' ? 'b' : 'w';
        const remainingPlayer = winnerColor === 'w' ? room.players.white : room.players.black;
        const winnerName = remainingPlayer ? remainingPlayer.name : (winnerColor === 'w' ? 'Oq' : 'Qora');

        io.to(socket.roomId).emit('game_over', {
          reason: 'disconnect',
          winner: winnerColor,
          winnerName,
          message: `Raqib tarmoqdan uzildi. ${winnerName} g'alaba qozondi!`
        });

        if (room.players.white && onlineUsers.has(room.players.white.socketId)) onlineUsers.get(room.players.white.socketId).status = 'lobby';
        if (room.players.black && onlineUsers.has(room.players.black.socketId)) onlineUsers.get(room.players.black.socketId).status = 'lobby';
        broadcastOnlineUsers();
      }
    }
  });
});

server.listen(PORT, () => {
  console.log(`🚀 Server http://localhost:${PORT} manzilida ishlamoqda`);
});
