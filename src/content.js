// All game content in one place: tune economy and levels here.
// Names are {tr, en} pairs; the UI picks one with L() from i18n.js.

export const SKIN = ['#f1c7a3', '#d9a47a', '#a8704a', '#7a4a2c', '#5a3522'];
const N = (tr, en) => ({ tr, en });

// Prices are deliberately high: the top items take weeks of daily play.
export const SCENES = [
  { id: 'gym', name: N('Okul Salonu', 'School Gym'), price: 0, wall: ['#f1e4c9', '#d3bb8f'], in3: '#eab27a', out3: '#d6965a', apron: '#2f5fa0', paint: '#2f5fa0', line: '#ffffff', planks: '#9c5f2c', seats: ['#3a6ab5', '#264a85'], shirts: ['#2f5fa0', '#ffffff', '#f2c230', '#e05a2b', '#2f5fa0'], deco: 'banner' },
  { id: 'street', name: N('Gece Sokağı', 'Night Street'), price: 4000, wall: ['#141c38', '#3b3060'], in3: '#4a5162', out3: '#3a3f4c', apron: '#24272f', paint: '#e0482b', line: '#f6f2e8', seats: ['#353a46', '#22252d'], shirts: ['#ff6a1a', '#2ec4b6', '#f6f2e8', '#e63c6c', '#ffd23a'], deco: 'city' },
  { id: 'beach', name: N('Gün Batımı Sahili', 'Sunset Beach'), price: 7000, wall: ['#ffcf7a', '#ff6f61'], in3: '#2ab3a6', out3: '#1f8f87', apron: '#ecd5a6', paint: '#ff7a59', line: '#ffffff', seats: ['#f4e3c1', '#cdb78c'], shirts: ['#ff7a59', '#ffd23a', '#ffffff', '#2ab3a6', '#e63c6c'], deco: 'sea' },
  { id: 'snow', name: N('Kış Parkı', 'Winter Park'), price: 10000, wall: ['#8fb8e3', '#e4eefa'], in3: '#e3ecf7', out3: '#c9d8ea', apron: '#f7fafd', paint: '#c0392b', line: '#24527a', seats: ['#5a7fa8', '#3e6189'], shirts: ['#c0392b', '#ffffff', '#2f5d48', '#f2c230', '#24527a'], deco: 'snow' },
  { id: 'forest', name: N('Orman Kampı', 'Forest Camp'), price: 12000, wall: ['#7cc7e8', '#d5eed2'], in3: '#c98f55', out3: '#a8733f', apron: '#3d6b35', paint: '#2f6b3a', line: '#ffffff', planks: '#7a4a22', seats: ['#5a3d24', '#3f2a18'], shirts: ['#2f6b3a', '#ffd23a', '#ffffff', '#c0392b', '#3a6ab5'], deco: 'trees' },
  { id: 'desert', name: N('Çöl Kanyonu', 'Desert Canyon'), price: 14000, wall: ['#ffb36b', '#ffe1a8'], in3: '#d9a066', out3: '#c28550', apron: '#e0b880', paint: '#b5442b', line: '#fff7e6', seats: ['#a0522d', '#7a3d20'], shirts: ['#b5442b', '#2ab3a6', '#fff7e6', '#ffd23a', '#1f4e9c'], deco: 'dunes' },
  { id: 'arena', name: N('Büyük Arena', 'Grand Arena'), price: 18000, wall: ['#1a0f22', '#40192c'], in3: '#e6a868', out3: '#c9854a', apron: '#1c1030', paint: '#7a1f3d', line: '#ffffff', planks: '#8a4a22', seats: ['#3b1d3a', '#26122a'], shirts: ['#7a1f3d', '#ffb03a', '#ffffff', '#7a1f3d', '#ffb03a'], deco: 'crowd' },
  { id: 'synth', name: N('Retro Gece', 'Synthwave'), price: 22000, wall: ['#1a0533', '#ff3d8b'], in3: '#2a0d4a', out3: '#1d0836', apron: '#12042a', paint: '#ff3d8b', line: '#ffd23a', seats: ['#2a0d4a', '#1a0533'], shirts: ['#ff3d8b', '#38f2ff', '#ffd23a', '#ffffff', '#8a3fd1'], deco: 'synth' },
  { id: 'space', name: N('Uzay İstasyonu', 'Space Station'), price: 30000, wall: ['#02010a', '#140a2e'], in3: '#2c3140', out3: '#22262f', apron: '#15171d', paint: '#3a6cff', line: '#9fe3ff', seats: ['#2a2e38', '#1a1d24'], shirts: ['#3a6cff', '#ffffff', '#9fe3ff', '#ff6a1a', '#2a2e38'], deco: 'space' },
  { id: 'neon', name: N('Neon Çatı', 'Neon Rooftop'), price: 0, career: 30, wall: ['#0b0620', '#2a0f4a'], in3: '#22173d', out3: '#1a1030', apron: '#0d0820', paint: '#ff2e88', line: '#38f2ff', seats: ['#24123f', '#170b2b'], shirts: ['#ff2e88', '#38f2ff', '#b8f03a', '#ffffff', '#ffb03a'], deco: 'city', win: ['#ff2e88', '#38f2ff', '#ffd26a'] },
];

export const BALLS = [
  { id: 'classic', name: N('Klasik', 'Classic'), price: 0, base: '#e46a22', seam: '#24110a' },
  { id: 'tri', name: N('Retro', 'Retro'), price: 1200, base: '#d63a2f', alt: '#1f4e9c', seam: '#f4f1ea' },
  { id: 'lime', name: N('Neon', 'Neon'), price: 2000, base: '#b8f03a', seam: '#13300a', glow: '#b8f03a' },
  { id: 'sky', name: N('Okyanus', 'Ocean'), price: 2000, base: '#22b3c9', alt: '#1b5fa8', seam: '#e9fbff' },
  { id: 'candy', name: N('Şeker', 'Candy'), price: 2500, base: '#ff8fc7', alt: '#ffffff', seam: '#d6246e' },
  { id: 'grape', name: N('Üzüm', 'Grape'), price: 3500, base: '#7b3fbf', alt: '#c04fa0', seam: '#f6e8ff' },
  { id: 'carbon', name: N('Karbon', 'Carbon'), price: 5000, base: '#2d2f33', metal: ['#5a5e66', '#2d2f33', '#101114'], seam: '#ff6a1a' },
  { id: 'ice', name: N('Buz', 'Ice'), price: 6000, base: '#dff3ff', seam: '#3d8fd0', glow: '#9fe3ff' },
  { id: 'ruby', name: N('Yakut', 'Ruby'), price: 8000, base: '#b3122e', seam: '#ffd6de', glow: '#ff3355' },
  { id: 'emerald', name: N('Zümrüt', 'Emerald'), price: 8000, base: '#119c5b', seam: '#d9ffe9', glow: '#2dff9a' },
  { id: 'gold', name: N('Altın', 'Gold'), price: 9000, base: '#e8b923', metal: ['#fff2b0', '#e8b923', '#8a6200'], seam: '#5a3d00' },
  { id: 'coal', name: N('Lav', 'Lava'), price: 12000, base: '#2b2120', seam: '#ff6a1a', glow: '#ff5a1a' },
  { id: 'galaxy', name: N('Galaksi', 'Galaxy'), price: 15000, base: '#1a1140', alt: '#5b2a9e', seam: '#9fe3ff', glow: '#7a5cff', dots: true },
  { id: 'diamond', name: N('Elmas', 'Diamond'), price: 25000, base: '#dff7ff', metal: ['#ffffff', '#bfefff', '#5fb8e0'], seam: '#ffffff', glow: '#bff4ff' },
  { id: 'star', name: N('Yıldız', 'Star'), price: 0, career: 10, base: '#1b2a6b', alt: '#c0392b', seam: '#ffffff' },
  { id: 'champ', name: N('Şampiyon', 'Champion'), price: 0, career: 20, base: '#f4f1ea', metal: ['#ffffff', '#d9d4c7', '#8f8a7c'], seam: '#c8961e', glow: '#ffe08a' },
];
// the money ball in rack mode
export const MONEY_BALL = { id: 'money', base: '#d63a2f', alt: '#f4f1ea', seam: '#1f4e9c', glow: '#ffd23a' };

// Hoop sets: stanchion pad, pole/arm, rim, net, board frame; glow makes the rim light up.
export const HOOPS = [
  { id: 'classic', name: N('Mavi Klasik', 'Classic Blue'), price: 0, base: '#2457c5', pole: '#eef1f4', rim: '#ff5a1f', net: '#ffffff', frame: '#f4f6f8' },
  { id: 'red', name: N('Kırmızı Pro', 'Red Pro'), price: 3000, base: '#c62828', pole: '#eef1f4', rim: '#ff5a1f', net: '#ffffff', frame: '#f4f6f8' },
  { id: 'black', name: N('Gece Siyahı', 'Midnight'), price: 5000, base: '#1d1f24', pole: '#2b2e35', rim: '#ff5a1f', net: '#ffffff', frame: '#2b2e35' },
  { id: 'chain', name: N('Sokak Zinciri', 'Street Chain'), price: 7000, base: '#3a3f4c', pole: '#8a9099', rim: '#9aa3ad', net: '#c0c6cf', frame: '#9aa3ad', chain: true },
  { id: 'wood', name: N('Retro Ahşap', 'Retro Wood'), price: 9000, base: '#6b3f1f', pole: '#d9b98c', rim: '#e0481f', net: '#fff6e0', frame: '#8a5a2b' },
  { id: 'ice', name: N('Buz Pota', 'Ice Hoop'), price: 12000, base: '#5fb8e0', pole: '#e9fbff', rim: '#9fe3ff', net: '#e9fbff', frame: '#e9fbff', glow: '#9fe3ff' },
  { id: 'gold', name: N('Altın Pota', 'Gold Hoop'), price: 18000, base: '#1d1f24', pole: '#e8b923', rim: '#ffd23a', net: '#fff2b0', frame: '#e8b923', glow: '#ffd23a' },
  { id: 'neon', name: N('Neon Pota', 'Neon Hoop'), price: 25000, base: '#170b2b', pole: '#38f2ff', rim: '#ff2e88', net: '#38f2ff', frame: '#ff2e88', glow: '#ff2e88' },
];

// Effects show when you shoot (burst at release), during the flight and when the ball drops through.
export const TRAILS = [
  { id: 'none', name: N('Yok', 'None'), price: 0 },
  { id: 'smoke', name: N('Duman', 'Smoke'), price: 1500 },
  { id: 'fire', name: N('Alev', 'Fire'), price: 4000 },
  { id: 'stars', name: N('Yıldız Tozu', 'Stardust'), price: 5000 },
  { id: 'frost', name: N('Buz Kristali', 'Frost'), price: 6000 },
  { id: 'hearts', name: N('Kalpler', 'Hearts'), price: 6000 },
  { id: 'toxic', name: N('Zehir', 'Toxic'), price: 8000 },
  { id: 'confetti', name: N('Konfeti', 'Confetti'), price: 9000 },
  { id: 'rainbow', name: N('Gökkuşağı', 'Rainbow'), price: 12000 },
  { id: 'lightning', name: N('Şimşek', 'Lightning'), price: 15000 },
  { id: 'comet', name: N('Kuyruklu Yıldız', 'Comet'), price: 20000 },
];

// Hoop movement + aim help per difficulty. Hoop only moves left-right.
export const DIFF = {
  easy: { ax: 0, w: 0, vary: 0, assist: 0.9, pre: 1, xp: 1 },
  medium: { ax: 0.8, w: 0.5, vary: 0, assist: 0.88, pre: 0.7, xp: 1.5 },
  hard: { ax: 1.1, w: 0.8, vary: 0.35, assist: 0.86, pre: 0.45, xp: 2.2 },
};

// ---- Career: 3 tours x 10 levels, generated from a hand-tuned curve ----
const TOURS = [
  { id: 1, name: N('Mahalle Turu', 'Neighbourhood Tour'), short: N('Mahalle', 'Local'), scene: 'gym' },
  { id: 2, name: N('Şehir Turu', 'City Tour'), short: N('Şehir', 'City'), scene: 'street' },
  { id: 3, name: N('Şampiyonluk Turu', 'Championship Tour'), short: N('Şampiyonluk', 'Champions'), scene: 'arena' },
];
const GOALS = [
  // [type, target at tour 1 level 1, growth per level]; ~20 shots fit in 45 s, a typical player takes ~16 and makes 55-65%
  ['score', 10, 0.8], ['makes', 6, 0.25], ['threes', 3, 0.2], ['swish', 2, 0.2], ['streak', 3, 0.15],
];
export const GOAL_TEXT = {
  score: N(n => `${n} sayı yap`, n => `Score ${n} points`), makes: N(n => `${n} isabet yap`, n => `Make ${n} shots`), threes: N(n => `${n} üçlük at`, n => `Hit ${n} threes`),
  swish: N(n => `${n} temiz atış (çembere değmeden)`, n => `${n} swishes (nothing but net)`), streak: N(n => `Üst üste ${n} isabet`, n => `${n} makes in a row`),
};
export const CAREER = [];
TOURS.forEach((tour, ti) => {
  for (let i = 0; i < 10; i++) {
    const n = ti * 10 + i;
    const ax = ti === 0 ? (i < 5 ? 0 : 0.4 + i * 0.03) : ti === 1 ? 0.5 + i * 0.03 : 0.6 + i * 0.04; // a fast hoop slides out from under the ball, so it stays slow
    let [type] = GOALS[(i + ti) % GOALS.length];
    if (type === 'swish' && ax) type = 'makes'; // a sliding hoop nearly always clips the rim, so swish goals only on still hoops
    const [, base, grow] = GOALS.find(g => g[0] === type);
    const target = Math.round(base + grow * (i + ti * 6));
    const boss = i === 9;
    CAREER.push({
      n, tour: tour.id, tourName: tour.name, scene: tour.scene, boss,
      time: boss ? 60 : 45,
      zone: type === 'threes' ? 3 : 'choice',
      ax: Math.min(1, ax), w: ax ? 0.4 + ti * 0.08 + i * 0.01 : 0, vary: ti === 2 ? 0.25 : 0,
      assist: 0.9, pre: Math.max(0.45, 1 - ti * 0.25),
      goal: { type: boss ? 'score' : type, stars: boss ? [20 + ti * 5, 27 + ti * 7, 34 + ti * 9] : [target, Math.ceil(target * 1.25), Math.ceil(target * 1.5)] },
    });
  }
});
export const TOURS_LIST = TOURS;

// All Star 3-point contest: 90 seconds, 5 racks of 5, once per calendar day (resets at local midnight).
export const ALLSTAR_TIME = 90;

// weekly challenge rotates by ISO week number (new week every Monday 00:00)
export const WEEKLY_RULES = [
  { name: N('Hızlı Pota', 'Fast Hoop'), scene: 'street', ax: 1.2, w: 0.9, vary: 0.3, zone: 'choice', time: 60 },
  { name: N('Sadece Üçlük', 'Threes Only'), scene: 'beach', ax: 0.6, w: 0.5, vary: 0, zone: 3, time: 60 },
  { name: N('30 Saniye', '30 Seconds'), scene: 'arena', ax: 0.8, w: 0.7, vary: 0, zone: 'choice', time: 30 },
  { name: N('Kış Rüzgarı', 'Winter Wind'), scene: 'snow', ax: 1.4, w: 0.6, vary: 0.45, zone: 'choice', time: 60 },
  { name: N('Çöl Sıcağı', 'Desert Heat'), scene: 'desert', ax: 1.0, w: 0.8, vary: 0.2, zone: 'choice', time: 45 },
  { name: N('Uzayda Üçlük', 'Threes in Space'), scene: 'space', ax: 0.9, w: 0.7, vary: 0.3, zone: 3, time: 60 },
];
export const LEAGUES = [
  { name: N('Bronz', 'Bronze'), min: 0, color: '#c07a45', reward: 100 },
  { name: N('Gümüş', 'Silver'), min: 30, color: '#b9c2cc', reward: 200 },
  { name: N('Altın', 'Gold'), min: 50, color: '#e8b923', reward: 400 },
  { name: N('Elmas', 'Diamond'), min: 75, color: '#7fe3ff', reward: 700 },
  { name: N('Efsane', 'Legend'), min: 100, color: '#ff5a8a', reward: 1200 },
];

// ---- Daily login calendar (7-day loop) ----
export const LOGIN_REWARDS = [30, 40, 60, 80, 100, 150, 300];

// ---- Daily missions: 3 different ones picked each day (seeded by date, never yesterday's set),
// the target is randomised around n[tier] so the numbers change too. ----
export const MISSION_POOL = [
  { id: 'makes', text: N(n => `${n} isabet yap`, n => `Make ${n} shots`), n: [20, 30, 45], coins: 60, ev: 'make' },
  { id: 'twos', text: N(n => `${n} tane 2'lik at`, n => `Make ${n} two-pointers`), n: [12, 20, 30], coins: 55, ev: 'two' },
  { id: 'swish', text: N(n => `${n} temiz atış yap`, n => `Hit ${n} swishes`), n: [5, 8, 12], coins: 70, ev: 'swish' },
  { id: 'threes', text: N(n => `${n} üçlük at`, n => `Hit ${n} threes`), n: [6, 10, 15], coins: 70, ev: 'three' },
  { id: 'games', text: N(n => `${n} oyun oyna`, n => `Play ${n} games`), n: [3, 5, 7], coins: 50, ev: 'game' },
  { id: 'careerPlay', text: N(n => `Kariyerde ${n} bölüm oyna`, n => `Play ${n} career levels`), n: [2, 3, 4], coins: 60, ev: 'careerGame', grp: 'career' },
  { id: 'stars', text: N(n => `Kariyerde ${n} yıldız kazan`, n => `Earn ${n} career stars`), n: [2, 3, 5], coins: 80, ev: 'star', grp: 'career' },
  { id: 'streak', text: N(n => `Üst üste ${n} isabet yap`, n => `Make ${n} in a row`), n: [5, 7, 10], coins: 80, ev: 'streak', max: true },
  { id: 'score', text: N(n => `Tek oyunda ${n} sayı yap`, n => `Score ${n} in one game`), n: [30, 45, 60], coins: 90, ev: 'score', max: true },
  { id: 'classic', text: N(n => `Klasik 60'ta ${n} sayı yap`, n => `Score ${n} in Classic 60`), n: [25, 40, 55], coins: 90, ev: 'classic', max: true },
  { id: 'sudden', text: N(n => `Ani Ölüm'de ${n} isabet`, n => `${n} makes in Sudden Death`), n: [5, 8, 12], coins: 90, ev: 'sudden', max: true },
  { id: 'money', text: N(n => `All Star 3'lük'te ${n} puan`, n => `${n} points in All Star 3-Point`), n: [10, 15, 20], coins: 100, ev: 'money', max: true },
  { id: 'overtime', text: N(n => `Uzatma'da ${n} sayı`, n => `${n} points in Overtime`), n: [20, 35, 50], coins: 90, ev: 'overtime', max: true },
  { id: 'weekly', text: N(n => `Haftanın Ligi'nde ${n} sayı`, n => `${n} points in the Weekly League`), n: [20, 35, 50], coins: 90, ev: 'weekly', max: true },
];

// ---- Achievements: one-time rewards ----
export const ACHIEVEMENTS = [
  { id: 'first', name: N('İlk Sayı', 'First Bucket'), text: N('İlk isabetini yap', 'Make your first shot'), stat: 'makes', n: 1, coins: 20 },
  { id: 'm100', name: N('Isınma Turu', 'Warm-Up'), text: N('Toplam 100 isabet', '100 makes in total'), stat: 'makes', n: 100, coins: 100 },
  { id: 'm1000', name: N('Antrenman Canavarı', 'Gym Rat'), text: N('Toplam 1000 isabet', '1000 makes in total'), stat: 'makes', n: 1000, coins: 500 },
  { id: 'sw25', name: N('Sadece File', 'Nothing but Net'), text: N('Toplam 25 temiz atış', '25 swishes in total'), stat: 'swish', n: 25, coins: 120 },
  { id: 'sw250', name: N('İpek Eller', 'Silky Hands'), text: N('Toplam 250 temiz atış', '250 swishes in total'), stat: 'swish', n: 250, coins: 600 },
  { id: 't50', name: N('Uzak Mesafe', 'Long Range'), text: N('Toplam 50 üçlük', '50 threes in total'), stat: 'threes', n: 50, coins: 150 },
  { id: 'st10', name: N('Alev Aldı', 'Heating Up'), text: N('Üst üste 10 isabet', '10 makes in a row'), stat: 'bestStreak', n: 10, coins: 200 },
  { id: 'st20', name: N('Durdurulamaz', 'Unstoppable'), text: N('Üst üste 20 isabet', '20 makes in a row'), stat: 'bestStreak', n: 20, coins: 500 },
  { id: 'sc60', name: N('Altmışlık', 'Sixty'), text: N('Tek oyunda 60 sayı', '60 points in one game'), stat: 'bestScore', n: 60, coins: 200 },
  { id: 'sc100', name: N('Yüzlük', 'Century'), text: N('Tek oyunda 100 sayı', '100 points in one game'), stat: 'bestScore', n: 100, coins: 600 },
  { id: 'g50', name: N('Sahanın Müdavimi', 'Regular'), text: N('50 oyun oyna', 'Play 50 games'), stat: 'games', n: 50, coins: 250 },
  { id: 'c10', name: N('Mahalle Efsanesi', 'Local Legend'), text: N('Mahalle Turu\'nu bitir', 'Finish the Neighbourhood Tour'), stat: 'careerDone', n: 10, coins: 300 },
  { id: 'c30', name: N('Şampiyon', 'Champion'), text: N('Tüm kariyeri bitir', 'Finish the whole career'), stat: 'careerDone', n: 30, coins: 1000 },
  { id: 's90', name: N('Yıldız Avcısı', 'Star Hunter'), text: N('90 kariyer yıldızının hepsi', 'All 90 career stars'), stat: 'stars', n: 90, coins: 1500 },
  { id: 'd7', name: N('Sadık Oyuncu', 'Loyal Player'), text: N('7 gün üst üste giriş', 'Log in 7 days in a row'), stat: 'loginStreak', n: 7, coins: 300 },
];

export const AD_LIMITS = { freeCoinsPerDay: 5, freeCoins: 50 };

// TEST MODE: tops coins up to 200,000 and unlocks career-only items so everything can be tried.
// Set to false before submitting to the stores.
export const TEST_MODE = false;
export const TEST_COINS = 200000;
