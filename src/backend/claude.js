// claude.ai artifact db adapter (web demo). One doc per player in "scores", one field per board.
// Field names for the three classic boards stay "easy"/"medium"/"hard" so scores from the first demo still count.
let db = null, uid = null;
const field = b => b.startsWith('classic_') ? b.slice(8) : b.replace(/[^a-zA-Z0-9_]/g, '_');

export async function init() {
  db = await window.claude.use('db'); const user = await window.claude.use('user');
  if (!db || !user) return null;
  uid = await user.id(); return uid;
}
export async function submit(board, score, name, avatar, country) {
  const f = field(board), ref = db.collection('scores').doc(uid), snap = await ref.get(), cur = snap.exists ? (snap.data() || {}) : {};
  const who = { name, avatar, country };
  if (score > (+cur[f] || 0)) {
    const v = { ...who, at: Date.now(), [f]: score };
    if (snap.exists) await ref.update(v); else await ref.set(v);
  } else if (cur.name !== name || cur.avatar !== avatar || cur.country !== country) await ref.update(who);
  const rows = await top(board, 500);
  return { rank: rows.findIndex(r => r.me) + 1, best: Math.max(score, +cur[f] || 0) };
}
// demo: remove this player's row
export async function wipe() { try { await db.collection('scores').doc(uid).delete() } catch (e) { /* demo db may not allow deletes */ } }
export async function top(board, n) {
  const f = field(board), snap = await db.collection('scores').get();
  return snap.docs.map(d => { const x = d.data() || {}; return { id: d.id, name: String(x.name || 'Player').slice(0, 16), score: Math.max(0, Math.round(+x[f] || 0)), avatar: x.avatar, country: x.country, me: d.id === uid } })
    .filter(r => r.score > 0).sort((a, b) => b.score - a.score).slice(0, n);
}
