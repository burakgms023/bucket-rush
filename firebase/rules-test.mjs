// Live check of firestore.rules against the real project: node firebase/rules-test.mjs
// Signs up two throwaway anonymous players, tries good and bad writes, then deletes everything it made.
import assert from 'node:assert/strict';
import { firebaseConfig as C } from '../src/firebase-config.js';

const DOCS = `https://firestore.googleapis.com/v1/projects/${C.projectId}/databases/(default)/documents`;
const signUp = async () => (await (await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${C.apiKey}`, { method: 'POST', body: '{"returnSecureToken":true}' })).json());
const S = v => ({ stringValue: v });
const body = (uid, score, extra = {}) => ({ fields: { score: { integerValue: String(score) }, uid: S(uid), name: S('Tester'), avatar: S('a1'), country: S('TR'), ...extra } });
const req = (method, path, tok, b) => fetch(`${DOCS}/${path}`, { method, headers: { 'Content-Type': 'application/json', ...(tok && { Authorization: 'Bearer ' + tok }) }, body: b && JSON.stringify(b) }).then(r => r.status);

const a = await signUp(), b = await signUp();
assert.ok(a.idToken && b.idToken, 'anonymous sign-up failed: is Anonymous enabled in Authentication?');
const mine = `boards/classic_easy/scores/${a.localId}`;
const cases = [
  ['valid first score', 'PATCH', mine, a, body(a.localId, 50), 200],
  ['higher score', 'PATCH', mine, a, body(a.localId, 80), 200],
  ['same score (profile update)', 'PATCH', mine, a, body(a.localId, 80), 200],
  ['lower score', 'PATCH', mine, a, body(a.localId, 40), 403],
  ['above cap 220', 'PATCH', mine, a, body(a.localId, 221), 403],
  ['other player writes my score', 'PATCH', mine, b, body(a.localId, 90), 403],
  ['not signed in', 'PATCH', mine, null, body(a.localId, 90), 403],
  ['unknown board', 'PATCH', `boards/hacked/scores/${a.localId}`, a, body(a.localId, 5), 403],
  ['extra field', 'PATCH', mine, a, body(a.localId, 90, { coins: { integerValue: '999' } }), 403],
  ['bad avatar', 'PATCH', mine, a, body(a.localId, 90, { avatar: S('<img>') }), 403],
  ['weekly board', 'PATCH', `boards/week_2026-W50/scores/${a.localId}`, a, body(a.localId, 120), 200],
  ['weekly above cap 200', 'PATCH', `boards/week_2026-W50/scores/${b.localId}`, b, body(b.localId, 201), 403],
  ['other player deletes my score', 'DELETE', mine, b, null, 403],
  ['anyone reads the board', 'GET', mine, null, null, 200],
  ['I delete my score', 'DELETE', mine, a, null, 200],
  ['I delete my weekly score', 'DELETE', `boards/week_2026-W50/scores/${a.localId}`, a, null, 200],
];
let failed = 0;
for (const [name, method, path, who, b2, want] of cases) {
  const got = await req(method, path, who && who.idToken, b2);
  console.log(got === want ? 'ok  ' : 'FAIL', name, got);
  if (got !== want) failed++;
}
for (const u of [a, b]) await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:delete?key=${C.apiKey}`, { method: 'POST', body: JSON.stringify({ idToken: u.idToken }) });
assert.equal(failed, 0, failed + ' rule check(s) failed');
console.log('all rule checks passed');
