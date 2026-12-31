/* account.js: keeps a private copy of your valley in your Claude account, so it opens on your other devices too.
   The copy in this browser always works, also when the account cannot be reached. Loaded first, so the answer is there when the bricks are. */
const account = window.account = { state: 'wait', body: null, sure: false, seen: 0, sent: 0, busy: false, booted: false, stop: false, offer: null, ref: null, old: null, me: Math.random().toString(36).slice(2, 10) };
{
  const A = account, read = b => { try { const s = b && b.s ? JSON.parse(b.s) : null; return s && s.v === 1 ? s : null } catch { return null } }, size = s => s ? (s.found?.length || 0) + (s.wish | 0) * 2 + (s.town?.length || 0) + (s.bricks?.length || 0) / 10 : 0;
  A.read = read;
  A.ready = new Promise(done => {
    (async () => {
      const db = await window.claude?.use?.('db'), user = db && await window.claude.use('user'), id = user && await user.id(); if (!id) throw 0;
      A.ref = db.doc(`data/users/${id}/valley`); A.old = db.doc(`data/users/${id}/valley-before`);
      A.ref.onSnapshot(s => { // the store answers here, and again when another device saves
        if (s.metadata.fromCache && !s.exists) return; const b = s.exists ? s.data() : null, far = b && b.by !== A.me && b.at > A.seen; if (!s.metadata.fromCache) A.sure = true; A.body = b; if (b) A.seen = Math.max(A.seen, b.at || 0); if (A.sure) { A.state = 'on'; done() } if (A.booted && far) A.news?.(b);
      }, () => { A.state = 'off'; done() });
    })().catch(() => { A.state = 'off'; done() });
  });
  // which valley to open: the same one, whichever copy is newer. Two different ones: this browser's, and the other is offered
  A.pick = local => {
    const far = read(A.body); A.offer = null; if (!far) return local; if (!local || local.v !== 1) return far; if (far.id && far.id === local.id) return (far.at || 0) > (local.at || 0) + 1500 ? far : local; if (size(local) < 3 && size(far) > size(local) + 2) return far; if (size(far) > 0) A.offer = far; return local;
  };
  A.push = async (s, now) => { // one write at a time, not too often. A different valley in the account is kept as a second copy first
    const t = Date.now(); if (A.state !== 'on' || !A.sure || A.stop) return; if (A.busy) { if (now) A.late = s; return } if (!now && t - A.sent < 40000) return; A.busy = true; A.sent = t; const b = A.body, other = read(b);
    try { if (other && other.id !== s.id && size(other) > 2) await A.old.set({ v: 1, at: b.at, by: b.by, s: b.s }); A.seen = Math.max(A.seen, s.at); await A.ref.set({ v: 1, at: s.at, by: A.me, s: JSON.stringify(s) }); A.kept = s.at } catch (e) { if (['invalid_argument', 'revoked', 'not_granted', 'capability_disabled', 'quota_exceeded'].includes(e?.code)) A.state = 'off' } A.busy = false; if (A.late) { const q = A.late; A.late = null; A.push(q, true) }
  };
  A.clear = async () => { A.stop = true; if (A.state !== 'on') return; const b = A.body; try { if (read(b)) await A.old.set({ v: 1, at: b.at, by: b.by, s: b.s }); await A.ref.set({ v: 1, at: Date.now(), by: A.me, s: '' }) } catch { } }; // starting over keeps one copy of the old valley
}
