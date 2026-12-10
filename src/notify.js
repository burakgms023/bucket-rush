// Local reminders (native only, no server needed). At most one a day at 19:00, in the game's language.
// The next 7 evenings are planned whenever the app opens, goes to the background or a game ends,
// so a day the player already played gets no reminder and the text fits their progress.
import { Capacitor } from '@capacitor/core';
import { t, L } from './i18n.js';
import { P, today, leagueOf } from './store.js';
import { LOGIN_REWARDS } from './content.js';

const IDS = [601, 602, 603, 604, 605, 606, 607];
const HOUR = 19;
let LN = null, wired = false;
const plugin = async () => LN || (LN = (await import('@capacitor/local-notifications')).LocalNotifications);

// what to say on the evening `d` days from now (0 = today); null = nothing that day
function pick(d, date) {
  const streak = P.stats.loginStreak || 0, reward = k => ({ title: t('nRewardT'), body: t('nRewardB', k + 1, LOGIN_REWARDS[k]), go: 'play' });
  if (d === 0) {
    if (P.lastPlay === today()) return null;                                           // already played today
    return P.login.claimed !== today() ? reward(Math.max(0, P.login.day)) : { title: t('nMissT'), body: t('nMissB'), go: 'missions' };
  }
  if (d === 1 && streak >= 2) return { title: t('nStreakT'), body: t('nStreakB', streak), go: 'play' };   // skipping tomorrow breaks the streak
  if (date.getDay() === 6) return { title: t('nLeagueT'), body: t('nLeagueB', L(leagueOf(P.weekly.best).name)), go: 'league' };   // Saturday: league ends Sunday night
  if (d === 1 && P.allstar === today()) return { title: t('nStarT'), body: t('nStarB', P.best.money || 0), go: 'play' };
  if (d === 3) return { title: t('nAwayT'), body: t('nAwayB'), go: 'play' };
  // 2+ days away: the login streak has already reset, so no streak/reward-day talk
  return d % 2 ? { title: t('nStarT'), body: t('nStarB', P.best.money || 0), go: 'play' } : { title: t('nMissT'), body: t('nMissB'), go: 'missions' };
}

export async function scheduleDaily(enabled = P.settings.notif) {
  if (!Capacitor.isNativePlatform()) return;
  try {
    const ln = await plugin();
    await ln.cancel({ notifications: [{ id: 601 }, ...IDS.slice(1).map(id => ({ id }))] });
    if (!enabled) return;
    if ((await ln.requestPermissions()).display !== 'granted') return;
    const now = new Date(), list = [];
    IDS.forEach((id, d) => {
      const at = new Date(now); at.setDate(now.getDate() + d); at.setHours(HOUR, 0, 0, 0);
      if (at <= now) return;
      const n = pick(d, at); if (!n) return;
      list.push({ id, title: n.title, body: n.body, schedule: { at, allowWhileIdle: true }, smallIcon: 'ic_stat_ball', iconColor: '#FF6A1A', extra: { go: n.go } });
    });
    if (list.length) await ln.schedule({ notifications: list });
  } catch (e) { console.warn('notifications unavailable', e) }
}

// tapping a reminder opens the matching screen; reschedule whenever the app goes to the background
export async function wireNotifications(open) {
  if (!Capacitor.isNativePlatform() || wired) return; wired = true;
  try {
    const ln = await plugin();
    ln.addListener('localNotificationActionPerformed', a => { const go = a && a.notification && a.notification.extra && a.notification.extra.go; if (go) open(go) });
  } catch (e) { /* plugin missing */ }
  document.addEventListener('visibilitychange', () => { if (document.hidden) scheduleDaily() });
}
