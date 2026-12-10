// Firebase adapter (App Store / Play Store build).
// Sign-in follows the store the game came from:
//   Android (Google Play)  -> Google Play Games account
//   iPhone  (App Store)    -> Game Center account
//   web / if that fails    -> anonymous account
// Native sign-in runs in the native Firebase SDK (@capacitor-firebase/authentication); the web SDK only
// reads the public leaderboards. Free (Spark) plan: scores are written straight to Firestore over REST
// with the player's ID token (native or web), and firebase/firestore.rules validates them.
import { Capacitor } from '@capacitor/core';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, collection, collectionGroup, query, where, orderBy, limit, getDocs, getDoc, doc, getCountFromServer } from 'firebase/firestore';

let fs, uid, cfg, webAuth = null, nativeAuth = null;

async function nativeSignIn() {
  const { FirebaseAuthentication } = await import('@capacitor-firebase/authentication');
  const platform = Capacitor.getPlatform();
  let user = (await FirebaseAuthentication.getCurrentUser()).user, provider = 'anon';
  const want = platform === 'android' && cfg.playGames ? 'playgames' : platform === 'ios' && cfg.gameCenter ? 'gamecenter' : null;
  const linked = id => user && (user.providerData || []).some(p => p.providerId === id);
  if (want === 'playgames' && linked('playgames.google.com')) provider = 'playgames';
  else if (want === 'gamecenter' && linked('gc.apple.com')) provider = 'gamecenter';
  else if (want) {
    try {
      const r = want === 'playgames' ? await FirebaseAuthentication.signInWithPlayGames() : await FirebaseAuthentication.signInWithGameCenter();
      user = r.user; provider = want;
    } catch (e) { console.warn(want + ' sign-in failed, using a guest account', e) }
  }
  if (!user) user = (await FirebaseAuthentication.signInAnonymously()).user;
  nativeAuth = FirebaseAuthentication;
  return { uid: user.uid, provider: user.isAnonymous ? 'anon' : provider, name: user.displayName || '' };
}

export async function init(config) {
  cfg = config;
  const app = initializeApp(config);
  fs = getFirestore(app);
  if (Capacitor.isNativePlatform()) { const r = await nativeSignIn(); uid = r.uid; return r }
  webAuth = getAuth(app);
  uid = await new Promise((res, rej) => {
    const off = onAuthStateChanged(webAuth, u => { if (u) { off(); res(u.uid) } });
    signInAnonymously(webAuth).catch(rej);
  });
  return { uid, provider: 'anon', name: '' };
}

// Firestore REST call as the signed-in player (the native session's token never reaches the web SDK)
async function rest(method, path, body) {
  const token = nativeAuth ? (await nativeAuth.getIdToken()).token : await webAuth.currentUser.getIdToken();
  const res = await fetch(`https://firestore.googleapis.com/v1/projects/${cfg.projectId}/databases/(default)/documents/${path}`,
    { method, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: body && JSON.stringify(body) });
  if (!res.ok) throw new Error(`firestore ${res.status} ${(await res.text()).slice(0, 200)}`);
}
// keeps the player's best score; an equal score still refreshes name/avatar/flag. Returns { rank, best }
export async function submit(board, score, name, avatar, country) {
  const prev = (await getDoc(doc(fs, 'boards', board, 'scores', uid))).data();
  const best = Math.max(score, prev ? +prev.score || 0 : 0), S = v => ({ stringValue: v });
  await rest('PATCH', `boards/${board}/scores/${uid}`, { fields: { score: { integerValue: String(best) }, uid: S(uid), name: S(name), avatar: S(avatar), country: S(country) } });
  const higher = await getCountFromServer(query(collection(fs, 'boards', board, 'scores'), where('score', '>', best)));
  return { rank: higher.data().count + 1, best };
}
// delete this player's scores on every board, then the account itself (Google Play account-deletion rule)
export async function wipe() {
  const snap = await getDocs(query(collectionGroup(fs, 'scores'), where('uid', '==', uid)));
  for (const d of snap.docs) await rest('DELETE', d.ref.path);
  try { if (nativeAuth) await nativeAuth.deleteUser(); else await webAuth.currentUser.delete() }
  catch (e) { try { if (nativeAuth) await nativeAuth.signOut(); else await webAuth.signOut() } catch (e2) { } } // e.g. needs a recent sign-in: scores are gone, just sign out
}
export async function top(board, n) {
  const q = query(collection(fs, 'boards', board, 'scores'), orderBy('score', 'desc'), limit(n));
  const snap = await getDocs(q);
  return snap.docs.map(d => { const x = d.data(); return { id: d.id, name: String(x.name || 'Player').slice(0, 16), score: Math.max(0, Math.round(+x.score || 0)), avatar: x.avatar, country: x.country, me: d.id === uid } });
}
