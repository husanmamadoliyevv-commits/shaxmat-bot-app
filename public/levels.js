// levels.js - Campaign Level Maps Engine (Uzbek, Turkish, Arabic, Russian)

const campaignVariants = {
  uzbek: {
    id: 'uzbek',
    titleKey: 'uzbekChess',
    name: '🇺🇿 O\'zbek Shaxmati',
    totalLevels: 50,
    icon: '🇺🇿'
  },
  turkish: {
    id: 'turkish',
    titleKey: 'turkishChess',
    name: '🇹🇷 Turk Shaxmati',
    totalLevels: 30,
    icon: '🇹🇷'
  },
  arabic: {
    id: 'arabic',
    titleKey: 'arabicChess',
    name: '🇸🇦 Arab Shaxmati (Shatranj)',
    totalLevels: 20,
    icon: '🇸🇦'
  },
  russian: {
    id: 'russian',
    titleKey: 'russianChess',
    name: '🇷🇺 Rus Shaxmati',
    totalLevels: 30,
    icon: '🇷🇺'
  }
};

// Storage for progress: variant_id -> { levelNumber: starsCount }
function getSavedProgress() {
  try {
    const raw = localStorage.getItem('chess_campaign_progress');
    return raw ? JSON.parse(raw) : { uzbek: { 1: 0 }, turkish: { 1: 0 }, arabic: { 1: 0 }, russian: { 1: 0 } };
  } catch (e) {
    return { uzbek: { 1: 0 }, turkish: { 1: 0 }, arabic: { 1: 0 }, russian: { 1: 0 } };
  }
}

function saveProgress(variantId, levelNumber, stars) {
  const progress = getSavedProgress();
  if (!progress[variantId]) progress[variantId] = {};
  
  const currentStars = progress[variantId][levelNumber] || 0;
  if (stars > currentStars) {
    progress[variantId][levelNumber] = stars;
  }

  // Unlock next level if available
  const variant = campaignVariants[variantId];
  if (levelNumber < variant.totalLevels && progress[variantId][levelNumber + 1] === undefined) {
    progress[variantId][levelNumber + 1] = 0;
  }

  localStorage.setItem('chess_campaign_progress', JSON.stringify(progress));
}

function getVariantStats(variantId) {
  const progress = getSavedProgress();
  const variantProgress = progress[variantId] || { 1: 0 };
  let totalStars = 0;
  let unlockedCount = 0;

  Object.keys(variantProgress).forEach(lvl => {
    unlockedCount++;
    totalStars += variantProgress[lvl] || 0;
  });

  return { totalStars, unlockedCount };
}

function getBotProfile(variantId, levelNumber) {
  const total = campaignVariants[variantId].totalLevels;
  const ratio = levelNumber / total;

  let difficulty = Math.min(10, Math.ceil(ratio * 10));
  let name = `Level ${levelNumber}`;
  let avatar = '🤖';

  if (ratio <= 0.2) {
    avatar = '🐣';
    name = `Level ${levelNumber}: Havaskor`;
  } else if (ratio <= 0.5) {
    avatar = '🛡️';
    name = `Level ${levelNumber}: Usta`;
  } else if (ratio <= 0.8) {
    avatar = '⚔️';
    name = `Level ${levelNumber}: Chempion`;
  } else {
    avatar = '👑';
    name = `Level ${levelNumber}: Grossmeyster`;
  }

  return { levelNumber, difficulty, name, avatar };
}

window.levelEngine = {
  campaignVariants,
  getSavedProgress,
  saveProgress,
  getVariantStats,
  getBotProfile
};
