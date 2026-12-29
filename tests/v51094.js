// v5.10.94 地図：左上から右下へ下る・道は縁から縁まで・途中の点なし・上の帯なし・行けない地点は出さない
// 合格の基準（全章・全部の道順・320/375/390/844横）：
//  1 上の帯（.rt-prog）と道の点（.rt-dot）が無い。「地点 n/10」は最後まで読める
//  2 道を進むほど下へ：どの道も終点が始点より右か下。章の入口がいちばん左上、主がいちばん右下
//  3 道の線がどのメダルの内側にも入らない。メダルは不透明
//  4 出ている地点＝通った地点＋ここから行ける地点。道の線は出ている地点の間だけ
//  5 メダルどうしが重ならず、地図の枠の中に入る。札の字も枠の中
//  7 最初の地図の目標の文が、いまの決まり（主に勝つと戻る）と合う
//  6 地図の札・メダルを押して選べる。ページのエラーなし
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
(async () => {
  const b = await launch(), url = testPage({ name: 't51094.html' }), errs = [];
  for (const [w, h] of [[390, 844], [375, 667], [320, 568], [844, 390]]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' }), p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript(() => { localStorage.setItem('rb-story', '1'); localStorage.setItem('rb-story2', '1'); window.__rbPhaseFree = true; }); await p.goto(url); await p.waitForTimeout(400); await p.click('#cover'); await p.waitForTimeout(250); await p.click('#begin'); await p.waitForTimeout(500);
    const g = await p.evaluate(() => { const R = window.__rb; R.run.path = []; R.run.hist = []; R.run.node = 0; R.run.choices = R.routeChoices(); R.expShowMap([]); return document.getElementById('rvSub').textContent; }); ok(/主に勝つと戻る/.test(g) && !/戻らない/.test(g), w + '×' + h + '：7 目標の文 ' + g.slice(0, 60));
    const r = await p.evaluate(() => {
      const R = window.__rb, N = R.ROUTE.nodes, out = [], paths = []; const walk = (id, pa) => { paths.push(pa); if (N[id].step % 4 === 0 && id !== 'start' && N[id].step) { return; } N[id].next.forEach((t) => walk(t, pa.concat(t))); }; { let pre = []; for (let k = 0; k < 5; k++) { walk(pre.length ? pre[pre.length - 1] : 'start', pre); if (k) N[pre[pre.length - 1]].next.forEach((t) => walk(t, pre.concat(t))); let c = pre.length ? pre[pre.length - 1] : 'start'; for (let i = 0; i < 4; i++) { c = N[c].next[0]; pre = pre.concat(c); } } }   /* v6.0.0：20地点なので、深さごとに全部の道を調べる（それまでの道は1本に決める） */
      const seen = new Set(); let n = 0;
      for (const pa of paths) { if (pa.length >= 20) continue; const chs = pa.length ? N[pa[pa.length - 1]] : N.start, key = pa.filter((x) => N[x].ch === N[chs.next[0]].ch || x === pa[pa.length - 1]).join(); if (seen.has(key)) continue; seen.add(key); n++;
        R.run.path = pa.slice(); R.run.hist = pa.map(() => 'battle'); R.run.node = pa.length; R.run.choices = R.routeChoices(); R.expShowMap([]);
        const s = document.querySelector('svg.route.rt-a'), say = (m) => { if (out.length < 12) out.push('地点' + (pa.length + 1) + ' ' + key + '：' + m); };
        if (document.querySelector('.runv .rt-prog') || s.querySelector('.rt-dot')) say('帯か点が残っている');
        const hd = document.querySelector('.rt-hd'); if (hd.scrollWidth > hd.clientWidth + 1) say('見出しが切れる');
        const M = [...s.querySelectorAll('.rt-n.mk:has(.seal)')].map((g) => { const e = g.querySelector('.seal'), cs = getComputedStyle(e); return { x: +e.getAttribute('cx'), y: +e.getAttribute('cy'), r: +e.getAttribute('r'), op: +getComputedStyle(g).opacity * +cs.opacity * (/rgba\(.*, ?0?\.\d+\)/.test(cs.fill) ? 0 : 1), cls: g.getAttribute('class') }; });
        const L = [...s.querySelectorAll('.rt-l')].map((e) => /^M([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)$/.exec(e.getAttribute('d')).slice(1).map(Number));
        const here = pa.length ? pa[pa.length - 1] : 'start', ch = N[N[here].next[0]].ch, want = new Set([here]); const fw = (id) => N[id].next.forEach((t) => { if (N[t].ch === ch) { want.add(t); fw(t); } }); fw(here); pa.forEach((x) => { if (N[x].ch === ch) want.add(x); }); Object.keys(N).forEach((x) => { if (N[x].ch === ch && x !== 'start') want.add(x); });   /* v6.0.1：選ばなかった道の地点も、灰色で残す */ const ent = pa.filter((x) => N[x].ch < ch).pop() || 'start'; want.add(ent);
        if (M.length !== want.size) say('地点の数 ' + M.length + '≠' + want.size);
        M.forEach((a, i) => { if (a.op < 1) say('メダルが透ける ' + a.cls); if (a.x - a.r < 2 || a.y - a.r < 2 || a.x + a.r > 358 || a.y + a.r > 358) say('枠の外 ' + a.cls); M.slice(i + 1).forEach((q) => { if (Math.hypot(a.x - q.x, a.y - q.y) < a.r + q.r + 4) say('メダルが重なる'); }); });
        L.forEach((l) => { if (l[2] <= l[0] - 2 && l[3] <= l[1]) say('上へ戻る道'); if (l[2] - l[0] + l[3] - l[1] <= 0) say('下っていない道 ' + l); M.forEach((a) => { const dx = l[2] - l[0], dy = l[3] - l[1], t = Math.max(0, Math.min(1, ((a.x - l[0]) * dx + (a.y - l[1]) * dy) / (dx * dx + dy * dy))); if (Math.hypot(l[0] + t * dx - a.x, l[1] + t * dy - a.y) < a.r) say('道がメダルに入る'); }); });
        const big = M.find((a) => /k-(fort|boss)/.test(a.cls) && !/here|done/.test(a.cls)); if (!big || M.some((a) => a.x + a.y > big.x + big.y)) say('主が右下でない');
        const fr = s.querySelector('.rta-bg').getBoundingClientRect(); s.querySelectorAll('.lb').forEach((e) => { const q = e.getBoundingClientRect(); if (q.width && (q.left < fr.left || q.right > fr.right + 1 || q.bottom > fr.bottom + 1)) say('字が枠の外 ' + e.textContent); });
      }
      return { out, n };
    });
    ok(r.n > 15 && !r.out.length, w + '×' + h + '：1〜5 地図' + r.n + '枚 ' + r.out.join(' ／ '));
    await p.evaluate(() => { const R = window.__rb; R.run.path = []; R.run.hist = []; R.run.node = 0; R.run.choices = R.routeChoices(); R.expShowMap([]); }); await p.waitForTimeout(300); await p.click('#rvTrack .rt-n.mk[data-pick="0"]'); await p.waitForTimeout(200);
    ok(await p.evaluate(() => !!document.querySelector('#rvCards .rv-card.sel[data-i="0"]') && !document.getElementById('rvGo').disabled), w + '×' + h + '：6 メダルを押して選べる'); await c.close(); }
  ok(!errs.length, '6 ページのエラーなし ' + errs.slice(0, 3).join(' / ')); await b.close(); console.log(fails ? '不合格 ' + fails : '全て合格'); process.exit(fails ? 1 : 0);
})();
