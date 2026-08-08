# ♟️ Telegram Onlayn Shaxmat Bot & Mini App (1v1 JavaScript)

Ushbu loyiha Node.js, Express, Socket.IO hamda Telegram WebApp SDK yordamida yaratilgan real-vaqt rejimida 2 kishi o'zaro onlayn shaxmat o'ynay oladigan Telegram Mini App platformasidir.

---

## ✨ Imkoniyatlar

1. **Telegram `/start` Integratsiyasi**: Bot `/start` bosilganda foydalanuvchiga Mini App-ni ishga tushirish tugmasi hamda taklif havolasini taqdim etadi.
2. **Real-time 1v1 Multiplayer (Socket.IO)**:
   - **⚡ Tezkor o'yin (Matchmaking)**: Avtomatik onlayn raqib topish.
   - **⚔️ Do'stni taklif qilish (Private Room)**: Xona yaratib, uning maxsus kodi yoki Telegram havolasi orqali do'stingizni taklif qilish.
3. **🤖 AI Mashq Rejimi**: Raqib bo'lmaganda o'zingiz sinab ko'rishingiz uchun o'rnatilgan Bot rejimi.
4. **🎨 Modern Glassmorphism UI**: High-end qorong'u rejim, Telegram UI elementlariga mos moslashuvchan dizayn.
5. **🎵 Tovush effektlari va Haptic Feedback**: Donani surish, urib olish, shox (Check) tovushlari va Telegram titrash effekti.
6. **⏱️ Vaqt nazorati (Blitz Timer)**: Har bir o'yinchiga 5 daqiqadan vaqt nazorati.

---

## 🚀 O'rnatish va Ishga tushirish

### 1. Bog'liqliklarni o'rnatish
Loyiha papkasiga o'ting va quyidagi komandani bajaring:

```bash
npm install
```

### 2. `.env` Faylini Sozlash
Papka ildizida `.env` faylini yaratib, quyidagi o'zgaruvchilarni kiriting:

```env
# BotFather dan olingan token
BOT_TOKEN=7123456789:AAE...YOUR_TELEGRAM_BOT_TOKEN...

# Server porti
PORT=3000

# Mini App joylashgan HTTPS manzil (ngrok yoki hosting)
WEBAPP_URL=https://your-app.ngrok-free.app
```

---

## 🤖 BotFather sozlamalari (Telegram Mini App yaratish)

1. Telegramda **[@BotFather](https://t.me/BotFather)** ga kiring.
2. Yangi bot yaratish uchun `/newbot` komandasini yuboring va ko'rsatmalarga amal qiling. Olingan `BOT_TOKEN` ni `.env` fayliga qo'ying.
3. Mini App yaratish uchun BotFather ga `/newapp` buyrug'ini bering:
   - Botni tanlang.
   - Ilova nomi (masalan: `Telegram Chess`).
   - Tavsif (masalan: `Real-time 1v1 Online Chess`).
   - WebApp URL manzilini kiriting (HTTPS manzilingiz, masalan: `https://your-domain.ngrok-free.app`).
   - Qisqa nom (Short name) belgilang.
4. Yoki menyu tugmasi uchun BotFather ga `/setmenubutton` yuborib, o'z botingizni tanlang va WebApp URL belgilang.

---

## 🌐 Mahalliy sinab ko'rish (Local Tunnel / ngrok)

Telegram WebApp ishlashi uchun server **HTTPS** protokoli orqali ulanishi shart. Mahalliy test qilish uchun `ngrok` yoki `localtunnel` dan foydalanishingiz mumkin:

```bash
# Serverni ishga tushirish:
npm start

# Boshqa terminal darchasida ngrok orqali HTTPS tunnel ochish:
npx ngrok http 3000
```
Olingan `https://xxxx.ngrok-free.app` manzilini `.env` faylidagi `WEBAPP_URL` ga joylashtiring.

---

## 📂 Fayllar Tuzilishi

- `server.js` - Express veb server, Socket.IO o'yin xonalari mantig'i va Telegram Bot injini.
- `public/index.html` - Telegram Mini App foydalanuvchi interfeysi.
- `public/style.css` - Glassmorphism UI va shaxmat taxtasi vizual stili.
- `public/app.js` - Client shaxmat injini (`chess.js`), Socket.IO aloqasi va Telegram WebApp SDK.
- `package.json` - Node.js bog'liqliklari va skriptlar.
