// NOT DEPLOYED: Cloud Functions need the paid Blaze plan; the game runs on the free plan and
// firestore.rules does the checks. Kept for the day the game moves to Blaze.
// Cloud Function: the only way scores reach the leaderboards.
// Checks: signed-in player, known board, plausible score, rate limit, clean name.
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');
initializeApp();
const db = getFirestore();

// Highest score a human can plausibly reach on each board (tune after launch from real data).
// money = All Star 3-point: 5 racks x (4 balls x 1 + money ball x 2) = 30 max
const CAP = { classic_easy: 220, classic_medium: 200, classic_hard: 180, sudden: 400, money: 30, overtime: 900 };
const WEEK_CAP = 200;
const MIN_GAP_MS = 20000; // a game lasts at least ~30 s

function isoWeek(d = new Date()) {
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())); const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day); const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return `${t.getUTCFullYear()}-W${String(Math.ceil(((t - y0) / 864e5 + 1) / 7)).padStart(2, '0')}`;
}

exports.submitScore = onCall({ region: 'europe-west1', enforceAppCheck: false }, async req => {
  const uid = req.auth && req.auth.uid;
  if (!uid) throw new HttpsError('unauthenticated', 'Giriş gerekli');
  const { board, score, name, avatar, country } = req.data || {};
  let cap = CAP[board];
  if (!cap && typeof board === 'string' && board.startsWith('week_')) {
    if (board !== 'week_' + isoWeek()) throw new HttpsError('failed-precondition', 'Bu hafta kapandı');
    cap = WEEK_CAP;
  }
  if (!cap) throw new HttpsError('invalid-argument', 'Bilinmeyen tablo');
  if (!Number.isInteger(score) || score <= 0 || score > cap) throw new HttpsError('invalid-argument', 'Geçersiz skor');
  const clean = String(name || 'Player').replace(/[<>&"'\\/]/g, '').trim().slice(0, 16) || 'Player';
  const av = /^a([1-9]|10)$/.test(avatar || '') ? avatar : 'a1', cc = /^[A-Z]{2}$/.test(country || '') ? country : '';
  const who = { name: clean, avatar: av, country: cc };

  const player = db.doc(`players/${uid}`), ref = db.doc(`boards/${board}/scores/${uid}`);
  const best = await db.runTransaction(async tx => {
    const [p, cur] = await Promise.all([tx.get(player), tx.get(ref)]);
    const last = p.exists ? p.get('lastSubmit') || 0 : 0;
    if (Date.now() - last < MIN_GAP_MS) throw new HttpsError('resource-exhausted', 'Çok hızlı');
    tx.set(player, { lastSubmit: Date.now(), ...who }, { merge: true });
    const prev = cur.exists ? cur.get('score') : 0;
    if (score > prev) tx.set(ref, { score, uid, ...who, at: FieldValue.serverTimestamp() });
    else if (cur.exists) tx.update(ref, who);
    return Math.max(prev, score);
  });
  const higher = await db.collection(`boards/${board}/scores`).where('score', '>', best).count().get();
  return { rank: higher.data().count + 1, best };
});

// "Delete all my data" (Google Play account-deletion rule): removes the player's scores on every board,
// their player record and their sign-in account.
exports.deleteMyData = onCall({ region: 'europe-west1' }, async req => {
  const uid = req.auth && req.auth.uid;
  if (!uid) throw new HttpsError('unauthenticated', 'Sign-in required');
  const snap = await db.collectionGroup('scores').where('uid', '==', uid).get();
  const batch = db.batch();
  snap.docs.forEach(d => batch.delete(d.ref));
  batch.delete(db.doc(`players/${uid}`));
  await batch.commit();
  try { await getAuth().deleteUser(uid) } catch (e) { /* already gone */ }
  return { deleted: snap.size };
});
