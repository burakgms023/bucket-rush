// Leaderboard backend. Picks, in order:
//  1. Firebase (store build) when src/firebase-config.js has an apiKey.
//     On Android the player signs in with Google Play Games, on iPhone with Game Center
//     (falls back to an anonymous account if that is not set up or the player declines).
//  2. claude.ai artifact db (the shareable web demo)
//  3. local-only (offline): shows the player's own records
import { firebaseConfig } from '../firebase-config.js';

let impl = null, kind = 'local', myId = 'local', acct = null, acctName = '';
export const backendKind = () => kind;
export const me = () => myId;
// 'playgames' | 'gamecenter' | 'anon' | null
export const account = () => acct;
export const accountName = () => acctName;

export async function initBackend() {
  try {
    if (firebaseConfig && firebaseConfig.apiKey) {
      const fb = await import('./firebase.js');
      const r = await fb.init(firebaseConfig); myId = r.uid; acct = r.provider; acctName = r.name || ''; impl = fb; kind = 'firebase'; return kind;
    }
  } catch (e) { console.warn('Firebase unavailable', e) }
  try {
    if (window.claude && window.claude.use) {
      const cl = await import('./claude.js');
      const id = await Promise.race([cl.init(), new Promise(r => setTimeout(() => r(null), 10000))]);
      if (id) { myId = id; impl = cl; kind = 'claude'; acct = 'anon'; return kind }
    }
  } catch (e) { console.warn('claude db unavailable', e) }
  impl = null; kind = 'local'; return kind;
}

const cleanAv = a => (/^a([1-9]|10)$/.test(a || '') ? a : 'a1');
const cleanCc = c => (/^[A-Z]{2}$/.test(c || '') ? c : '');
// board ids: classic_easy | classic_medium | classic_hard | sudden | money | overtime | week_2026-W50
export async function submitScore(board, score, name, avatar, country) {
  if (!impl || score <= 0) return null;
  try { return await impl.submit(board, Math.round(score), String(name || 'Player').slice(0, 16), cleanAv(avatar), cleanCc(country)) } catch (e) { console.warn(e); return { error: true } }
}
// delete the player's data on the server (scores, player record, account). Returns false if it failed.
export async function deleteServerData() {
  if (!impl || !impl.wipe) return true;
  try { await impl.wipe(); return true } catch (e) { console.warn(e); return false }
}
// rows: { id, name, score, avatar, country, me }
export async function topScores(board, n = 50) {
  if (!impl) return null;
  try { return (await impl.top(board, n)).map(r => ({ ...r, avatar: cleanAv(r.avatar), country: cleanCc(r.country) })) } catch (e) { console.warn(e); return null }
}
