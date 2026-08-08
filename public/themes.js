// themes.js - Dynamic Chessboard & Piece Customization Manager

const boardThemes = {
  wood: {
    light: '#f0d9b5',
    dark: '#b58863',
    border: '#523b28'
  },
  marble: {
    light: '#f1f5f9',
    dark: '#64748b',
    border: '#334155'
  },
  neon: {
    light: '#312e81',
    dark: '#4f46e5',
    border: '#6366f1'
  },
  emerald: {
    light: '#e6f4ea',
    dark: '#2e7d32',
    border: '#1b5e20'
  },
  darkGlass: {
    light: '#334155',
    dark: '#0f172a',
    border: '#1e293b'
  }
};

const pieceThemes = {
  classic: {
    white: '#ffffff',
    whiteShadow: '0 2px 4px rgba(0, 0, 0, 0.8), 0 0 2px #000',
    black: '#18181b',
    blackShadow: '0 1px 2px rgba(255, 255, 255, 0.3), 0 0 1px #fff'
  },
  gold: {
    white: '#fef08a',
    whiteShadow: '0 2px 6px rgba(234, 179, 8, 0.8), 0 0 3px #ca8a04',
    black: '#312e81',
    blackShadow: '0 1px 4px rgba(129, 140, 248, 0.6), 0 0 2px #6366f1'
  },
  neon: {
    white: '#22d3ee',
    whiteShadow: '0 0 8px rgba(34, 211, 238, 0.8), 0 0 2px #0891b2',
    black: '#f43f5e',
    blackShadow: '0 0 8px rgba(244, 63, 94, 0.8), 0 0 2px #be123c'
  },
  emerald: {
    white: '#6ee7b7',
    whiteShadow: '0 0 6px rgba(110, 231, 183, 0.8), 0 0 2px #059669',
    black: '#9f1239',
    blackShadow: '0 0 6px rgba(159, 18, 57, 0.8), 0 0 2px #881337'
  }
};

let currentBoardTheme = localStorage.getItem('chess_board_theme') || 'wood';
let currentPieceTheme = localStorage.getItem('chess_piece_theme') || 'classic';

function applyTheme(boardKey, pieceKey) {
  if (boardThemes[boardKey]) {
    currentBoardTheme = boardKey;
    localStorage.setItem('chess_board_theme', boardKey);
    const b = boardThemes[boardKey];
    document.documentElement.style.setProperty('--board-light', b.light);
    document.documentElement.style.setProperty('--board-dark', b.dark);
    document.documentElement.style.setProperty('--board-border', b.border);
  }

  if (pieceThemes[pieceKey]) {
    currentPieceTheme = pieceKey;
    localStorage.setItem('chess_piece_theme', pieceKey);
    const p = pieceThemes[pieceKey];
    document.documentElement.style.setProperty('--piece-white', p.white);
    document.documentElement.style.setProperty('--piece-white-shadow', p.whiteShadow);
    document.documentElement.style.setProperty('--piece-black', p.black);
    document.documentElement.style.setProperty('--piece-black-shadow', p.blackShadow);
  }
}

// Initial application
applyTheme(currentBoardTheme, currentPieceTheme);

window.themeManager = {
  boardThemes,
  pieceThemes,
  applyTheme,
  get currentBoardTheme() { return currentBoardTheme; },
  get currentPieceTheme() { return currentPieceTheme; }
};
