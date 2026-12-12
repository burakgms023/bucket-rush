// Two languages: Turkish when the phone's language is Turkish, English for everyone else.
// The player can override it in Profile > Language ('auto' follows the phone).
const KEY = 'bucketrush.lang';
const device = () => ((navigator.languages && navigator.languages[0]) || navigator.language || 'en').toLowerCase().startsWith('tr') ? 'tr' : 'en';
let pref = 'auto';
try { pref = localStorage.getItem(KEY) || 'auto' } catch (e) { /* no storage */ }
export let lang = pref === 'tr' || pref === 'en' ? pref : device();
export const langPref = () => pref;
export const locale = () => (lang === 'tr' ? 'tr-TR' : 'en-US');
export function setLang(p) { pref = p; try { localStorage.setItem(KEY, p) } catch (e) { } lang = p === 'tr' || p === 'en' ? p : device() }
// pick the right text from a {tr, en} pair (plain strings pass through)
export const L = x => (x && typeof x === 'object' ? x[lang] ?? x.en : x);
// upper-case with Turkish rules (i -> İ) for the all-caps Bungee font
export const up = s => String(s).toLocaleUpperCase(locale());
export const num = n => Number(n).toLocaleString(locale());

const D = {
  tr: {
    court: 'Basketbol sahası', player: 'Oyuncu', profile: 'Profil', profileBtn: 'Profil, avatar ve ayarlar',
    dailyReady: 'Günlük ödülün hazır! Almak için dokun',
    career: 'Kariyer', careerSub: (tour, n) => `${tour} · Bölüm ${n}`, starsOf: n => `${n} / 90 yıldız`,
    classic: 'Klasik 60', classicDesc: "60 saniye, 2'lik veya 3'lük. Dünya listesi.", difficulty: 'Zorluk',
    easy: 'Kolay', medium: 'Orta', hard: 'Zor', easySub: 'sabit', mediumSub: 'sağa-sola', hardSub: 'hızlı', play: 'OYNA',
    sudden: 'Ani Ölüm', suddenDesc: 'Kaçırana kadar at.',
    money: "All Star 3'lük", moneyDesc: '90 saniye, 25 üçlük. Günde 1 hak.', moneyLocked: t => `Yeni hak ${t} sonra`, moneyUsed: 'Bugünkü hakkını kullandın. Gece 00:00\'da yenilenir.',
    overtime: 'Uzatma', overtimeDesc: "30 saniyeyle başla. Her isabet süre kazandırır: 2'lik +2 sn, 3'lük +3 sn.", otFaster: 'Pota her 5 isabette hızlanır',
    weekly: 'Haftanın Ligi', best: n => `Rekor ${n}`, weekRule: (r, n) => `${r} · bu hafta en iyin ${n}`, weekEnds: (d, h) => `Bitiş: ${d}g ${h}s`,
    nextLeague: (lg, n) => `${lg} için ${n} sayı`, topLeague: 'En üst ligdesin!',
    leagueTitle: 'Haftanın Ligi nasıl çalışır?',
    leagueHow: ['Her pazartesi 00:00\'da yeni hafta ve yeni kural başlar.', 'Bu hafta yaptığın en iyi skor ligini belirler. İstediğin kadar deneyebilirsin.', 'Hafta bitince ligine göre coin ödülü alırsın, sonra herkes Bronz\'dan yeniden başlar.'],
    leagueThis: r => `Bu haftanın kuralı: ${r}`, leagueRow: (n, r) => `${n}+ sayı · ${r} coin`, yourLeague: 'Senin ligin',
    tabPlay: 'Oyna', tabMissions: 'Görevler', tabShop: 'Mağaza', tabRanks: 'Sıralama', mainMenu: 'Ana menü',
    dailyLogin: 'Günlük giriş', streakDays: n => `Seri ${n} gün`, claim: 'Ödülü al', claimX2: '2 kat al', ad: 'reklam',
    lastLeague: 'Geçen haftanın ligi', leagueText: (lg, n, r) => `${lg} ligini ${n} sayıyla bitirdin. Ödül: ${r} coin.`,
    dailyMissions: 'Günlük görevler', achievements: 'Başarımlar', day: n => `Gün ${n}`, claimCoins: n => `${n} coin al`, comeTomorrow: 'Yarın gel',
    resetsIn: h => `${h} saat sonra yenilenir`, claimed: 'Alındı', take: 'Al', coinsN: n => `${n} coin`,
    freeCoins: 'Bedava coin', freeLeft: (n, l) => `Reklam izle, +${n} coin · bugün ${l} hakkın kaldı`,
    balls: 'Toplar', scenes: 'Sahalar', hoops: 'Potalar', trails: 'Efektler',
    equipped: 'Kullanılıyor', owned: 'Sende', levelN: n => `Bölüm ${n}`, unlockAt: n => `Kariyerde ${n}. bölümü geçince açılır`,
    needCoins: n => `${n} coin daha lazım`, yours: x => `${x} senin!`,
    world: 'Dünya listesi', thisWeek: r => `Bu hafta · ${r}`, yourBest: n => `Rekorun ${n}`, loading: 'Yükleniyor…', noScores: 'Henüz skor yok. İlk sen ol!',
    lbNote: 'Her oyuncunun en iyi skoru', lbOffline: 'Dünya listesine bağlanılamadı; sadece kendi rekorun görünüyor.', thisWeekShort: 'Bu Hafta',
    score: 'SKOR', time: 'SÜRE', ballsLeft: 'TOP', streak: 'SERİ', pause: 'Duraklat', two: "2'LİK", three: "3'LÜK", zone: 'Atış bölgesi',
    hint: 'Topu yukarı kaydırıp at', go: 'BAŞLA!', onFire: n => `ALEV x${n}`, secs: n => `+${n} sn`,
    careerNote: "Her bölümde 3 yıldız var. Bölüm 10, 20 ve 30'da özel ödüller açılır.", start: 'BAŞLA', close: 'Kapat',
    final: 'Final · ', level: n => `Bölüm ${n}`, beatPrev: 'Önce önceki bölümü geç',
    fSeconds: n => `${n} saniye`, fFastVary: 'Pota hızlı ve değişken hareket ediyor', fMoves: 'Pota sağa-sola hareket ediyor', fStill: 'Pota sabit',
    fOnlyThree: 'Sadece üçlük', fChoice: "2'lik veya 3'lük seçebilirsin", fScene: s => `Saha: ${s}`, fReward: s => `Ödül: ${s} açılır`,
    timeUp: 'Süre bitti!', made: 'isabet', accuracy: 'yüzde', bestStreak: 'en iyi seri', earned: 'Kazanılan', x2: '2 kat', again: 'TEKRAR', menu: 'Menü', ranks: 'Sıralama', nextLevel: 'SONRAKİ BÖLÜM',
    missed: 'Kaçtı!', reviveText: n => `Serin <b>${n}</b> isabette kaldı. Bir hakkın daha var.`, cont: 'DEVAM ET', end: 'Bitir',
    paused: 'Mola', resume: 'DEVAM', quit: 'Oyundan çık',
    nick: 'Oyuncu adın', nickPh: 'Örn. Smaçör23', sound: 'Ses', voice: 'Spiker', haptics: 'Titreşim', reminder: 'Günlük hatırlatma',
    avatar: 'Avatar', country: 'Ülke', language: 'Dil', langAuto: 'Telefon dili', noCountry: 'Seçilmedi', search: 'Ara', noMatch: 'Sonuç yok',
    privacy: 'Skorların dünya listesinde adın, avatarın ve ülkenle görünür. Ödüllü reklamlar için Google AdMob cihazın reklam kimliğini kullanır.', adPrivacy: 'Reklam gizlilik ayarları', noAd: 'Reklam şu an gösterilemedi, ödül verilmedi. Biraz sonra tekrar dene.', wipe: 'Tüm verilerimi sil', updTitle: 'Güncelleme gerekli', updText: 'Oyunun yeni sürümü çıktı. Oynamaya devam etmek için Play Store\'dan güncelle.', updBtn: 'Güncelle',
    acctPlay: 'Google Play Games ile giriş yapıldı', acctGC: 'Game Center ile giriş yapıldı', acctGuest: 'Misafir hesap (bu cihazda)', acctOffline: 'Çevrimdışı',
    sure: 'Emin misin?', wipeText: 'Coinlerin, eşyaların, ilerlemen, dünya listesindeki skorların ve hesabın silinir. Geri alınamaz.', wipeFail: 'Silinemedi. İnternet bağlantını kontrol edip tekrar dene.', yesWipe: 'Evet, sil', cancel: 'Vazgeç',
    tagline: 'Kaydır, at, tribünleri ayağa kaldır.', adDemo: 'Demo reklam: mağaza sürümünde burada ödüllü reklam oynar',
    rotate: 'Telefonunu dik tut', rotateSub: 'Bucket Rush dikey ekranda oynanır.',
    statMakes: 'isabet', statStreak: 'en iyi seri', statGames: 'oyun',
    lvUp: n => `Seviye ${n}!`, cleared: n => `Bölüm ${n} geçildi!`, notReached: 'Hedefe ulaşamadın', starBonus: n => `Yıldız ödülü +${n} coin`, unlocked: s => `Yeni ödül açıldı: ${s}`,
    streakOver: 'Seri bitti!', racksDone: 'Raflar bitti!', weeklyBest: 'Haftalık rekor!', leagueNow: s => `Lig: ${s}`, newRecord: 'Yeni rekor!',
    sending: 'Dünya listesine gönderiliyor…', sendFail: 'Skor gönderilemedi', worldRank: n => `Dünya sıralaman: ${n}.`,
    ach: s => `Başarım: ${s}`, plusCoins: n => `+${n} coin`,
    nRewardT: 'Günlük ödülün hazır', nRewardB: (d, c) => `${d}. gün ödülü: ${c} coin. Serini bozma!`,
    nMissT: 'Bugünün görevleri geldi', nMissB: 'Üç yeni görev seni bekliyor. Tamamla, coinleri topla.',
    nStarT: 'All Star hakkın yenilendi', nStarB: b => b ? `90 saniyede kaç üçlük atabilirsin? Rekorun ${b}.` : '90 saniyede kaç üçlük atabilirsin? Hadi dene.',
    nLeagueT: 'Lig yarın bitiyor', nLeagueB: lg => `${lg} ligdesin. Yükselmek için son şansın!`,
    nStreakT: 'Serin bozulmak üzere', nStreakB: n => `${n} günlük giriş serini kaçırma. Gece yarısından önce gir.`,
    nAwayT: 'Pota seni özledi', nAwayB: 'Bir maç at, günlük ödülünü al.',
    news: 'Duyurular',
    hm: (h, m) => `${h}s ${m}dk`,
    tTour: 'TUR', tStars: 'YILDIZ', tStreak: 'SERİ',
  },
  en: {
    court: 'Basketball court', player: 'Player', profile: 'Profile', profileBtn: 'Profile, avatar and settings',
    dailyReady: 'Your daily reward is ready! Tap to claim',
    career: 'Career', careerSub: (tour, n) => `${tour} · Level ${n}`, starsOf: n => `${n} / 90 stars`,
    classic: 'Classic 60', classicDesc: '60 seconds, twos or threes. World leaderboard.', difficulty: 'Difficulty',
    easy: 'Easy', medium: 'Medium', hard: 'Hard', easySub: 'still', mediumSub: 'side to side', hardSub: 'fast', play: 'PLAY',
    sudden: 'Sudden Death', suddenDesc: 'Shoot until you miss.',
    money: 'All Star 3-Point', moneyDesc: '90 seconds, 25 threes. Once a day.', moneyLocked: t => `Next try in ${t}`, moneyUsed: 'You used today\'s try. It resets at midnight.',
    overtime: 'Overtime', overtimeDesc: 'Start with 30 seconds. Every make adds time: 2-pointer +2 s, 3-pointer +3 s.', otFaster: 'Hoop speeds up every 5 makes',
    weekly: 'Weekly League', best: n => `Best ${n}`, weekRule: (r, n) => `${r} · your best this week ${n}`, weekEnds: (d, h) => `Ends in ${d}d ${h}h`,
    nextLeague: (lg, n) => `${n} pts for ${lg}`, topLeague: 'You are in the top league!',
    leagueTitle: 'How the Weekly League works',
    leagueHow: ['A new week with a new rule starts every Monday at 00:00.', 'Your best score this week sets your league. Play as often as you like.', 'When the week ends you get coins for your league, then everyone starts again from Bronze.'],
    leagueThis: r => `This week's rule: ${r}`, leagueRow: (n, r) => `${n}+ pts · ${r} coins`, yourLeague: 'Your league',
    tabPlay: 'Play', tabMissions: 'Missions', tabShop: 'Shop', tabRanks: 'Ranks', mainMenu: 'Main menu',
    dailyLogin: 'Daily login', streakDays: n => `${n}-day streak`, claim: 'Claim', claimX2: 'Claim x2', ad: 'ad',
    lastLeague: "Last week's league", leagueText: (lg, n, r) => `You finished in ${lg} with ${n} points. Reward: ${r} coins.`,
    dailyMissions: 'Daily missions', achievements: 'Achievements', day: n => `Day ${n}`, claimCoins: n => `Claim ${n} coins`, comeTomorrow: 'Come back tomorrow',
    resetsIn: h => `Resets in ${h} h`, claimed: 'Claimed', take: 'Claim', coinsN: n => `${n} coins`,
    freeCoins: 'Free coins', freeLeft: (n, l) => `Watch an ad, +${n} coins · ${l} left today`,
    balls: 'Balls', scenes: 'Courts', hoops: 'Hoops', trails: 'Effects',
    equipped: 'Equipped', owned: 'Owned', levelN: n => `Level ${n}`, unlockAt: n => `Unlocks when you clear career level ${n}`,
    needCoins: n => `You need ${n} more coins`, yours: x => `${x} is yours!`,
    world: 'World leaderboard', thisWeek: r => `This week · ${r}`, yourBest: n => `Your best ${n}`, loading: 'Loading…', noScores: 'No scores yet. Be the first!',
    lbNote: "Each player's best score", lbOffline: 'Could not reach the world leaderboard; only your own record is shown.', thisWeekShort: 'This Week',
    score: 'SCORE', time: 'TIME', ballsLeft: 'BALLS', streak: 'STREAK', pause: 'Pause', two: '2 PT', three: '3 PT', zone: 'Shooting zone',
    hint: 'Swipe the ball up to shoot', go: 'GO!', onFire: n => `ON FIRE x${n}`, secs: n => `+${n} s`,
    careerNote: 'Every level has 3 stars. Special rewards unlock at levels 10, 20 and 30.', start: 'START', close: 'Close',
    final: 'Final · ', level: n => `Level ${n}`, beatPrev: 'Beat the previous level first',
    fSeconds: n => `${n} seconds`, fFastVary: 'The hoop moves fast and unpredictably', fMoves: 'The hoop moves side to side', fStill: 'The hoop stands still',
    fOnlyThree: 'Threes only', fChoice: 'Choose twos or threes', fScene: s => `Court: ${s}`, fReward: s => `Reward: unlocks ${s}`,
    timeUp: "Time's up!", made: 'made', accuracy: 'accuracy', bestStreak: 'best streak', earned: 'Earned', x2: 'x2', again: 'AGAIN', menu: 'Menu', ranks: 'Ranks', nextLevel: 'NEXT LEVEL',
    missed: 'Missed!', reviveText: n => `Your streak stopped at <b>${n}</b>. You have one more chance.`, cont: 'CONTINUE', end: 'End',
    paused: 'Paused', resume: 'RESUME', quit: 'Quit game',
    nick: 'Your player name', nickPh: 'e.g. DunkKing23', sound: 'Sound', voice: 'Announcer', haptics: 'Vibration', reminder: 'Daily reminder',
    avatar: 'Avatar', country: 'Country', language: 'Language', langAuto: 'Phone language', noCountry: 'Not set', search: 'Search', noMatch: 'No results',
    privacy: 'Your scores appear on the world leaderboard with your name, avatar and country. Google AdMob uses your device advertising ID for rewarded ads.', adPrivacy: 'Ad privacy settings', noAd: 'No ad could be shown right now, so no reward. Try again in a bit.', wipe: 'Delete all my data', updTitle: 'Update required', updText: 'A new version of the game is out. Update it from the Play Store to keep playing.', updBtn: 'Update',
    acctPlay: 'Signed in with Google Play Games', acctGC: 'Signed in with Game Center', acctGuest: 'Guest account (this device)', acctOffline: 'Offline',
    sure: 'Are you sure?', wipeText: 'Your coins, items, progress, leaderboard scores and account will be deleted. This cannot be undone.', wipeFail: 'Could not delete. Check your internet connection and try again.', yesWipe: 'Yes, delete', cancel: 'Cancel',
    tagline: 'Swipe, shoot, bring the crowd to its feet.', adDemo: 'Demo ad: the store version plays a rewarded ad here',
    rotate: 'Hold your phone upright', rotateSub: 'Bucket Rush is played in portrait.',
    statMakes: 'makes', statStreak: 'best streak', statGames: 'games',
    lvUp: n => `Level ${n}!`, cleared: n => `Level ${n} cleared!`, notReached: 'Goal not reached', starBonus: n => `Star bonus +${n} coins`, unlocked: s => `New reward unlocked: ${s}`,
    streakOver: 'Streak over!', racksDone: 'Racks done!', weeklyBest: 'Weekly best!', leagueNow: s => `League: ${s}`, newRecord: 'New record!',
    sending: 'Sending to the world leaderboard…', sendFail: 'Could not send score', worldRank: n => `World rank: ${n}.`,
    ach: s => `Achievement: ${s}`, plusCoins: n => `+${n} coins`,
    nRewardT: 'Your daily reward is ready', nRewardB: (d, c) => `Day ${d} reward: ${c} coins. Keep your streak!`,
    nMissT: "Today's missions are here", nMissB: 'Three new missions are waiting. Finish them and collect the coins.',
    nStarT: 'Your All Star shot is back', nStarB: b => b ? `How many threes in 90 seconds? Your best is ${b}.` : 'How many threes can you hit in 90 seconds? Give it a go.',
    nLeagueT: 'The league ends tomorrow', nLeagueB: lg => `You're in ${lg}. Last chance to move up!`,
    nStreakT: 'Your streak is about to break', nStreakB: n => `Don't lose your ${n}-day login streak. Open the game before midnight.`,
    nAwayT: 'The hoop misses you', nAwayB: 'Play a game and collect your daily reward.',
    news: 'Announcements',
    hm: (h, m) => `${h}h ${m}m`,
    tTour: 'TOUR', tStars: 'STARS', tStreak: 'STREAK',
  },
};
export function t(key, ...a) { const v = D[lang][key] ?? D.en[key] ?? key; return typeof v === 'function' ? v(...a) : v }

// Fill static markup: data-i18n (text), data-i18n-html, data-i18n-ph (placeholder), data-i18n-aria (aria-label)
export function applyStatic(root = document) {
  document.documentElement.lang = lang;
  root.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n) });
  root.querySelectorAll('[data-i18n-ph]').forEach(el => { el.placeholder = t(el.dataset.i18nPh) });
  root.querySelectorAll('[data-i18n-aria]').forEach(el => { el.setAttribute('aria-label', t(el.dataset.i18nAria)) });
}
