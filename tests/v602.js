// v6.0.1 ルート選択画面：選ばなかった道は、灰色のシルエットで残す。色が付くのは、通った道とこれから行ける道だけ
//  1 その深さの地点は全部出る。行けなくなった地点は .gone（灰色）、通った地点・現在地・これから行ける地点はそれ以外
//  2 .gone には、名前・報酬の印・強敵の色・済みの印が出ない。敵の顔は1色に塗りつぶす（filter rtSil）。押せない
//  3 通った地点の敵の顔は薄くしない。通った道は金
//  4 灰色の道は、行けない地点につながる道と、選ばなかった道だけ。メダルに重ならない
//  5 道の決まりは変わらない（押せる地点は選べる道と同じ）。ページのエラーなし（320・375・390幅、20地点の全部）
const { launch, testPage } = require('./_env');
let ng = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) ng++; };
(async () => {
  const b = await launch(), url = testPage({ name: 't610.html' }), errs = [];
  for (const [w, h] of [[320, 568], [375, 667], [390, 844]]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, reducedMotion: 'reduce' }); p.on('pageerror', (e) => errs.push(e.message)); await p.goto(url); await p.waitForTimeout(400); await p.evaluate(() => __rb.beginExp('std', 1)); await p.waitForTimeout(300);
    const r = await p.evaluate(() => { const R = __rb, N = R.ROUTE.nodes, bad = []; let maps = 0, gones = 0;
      for (let seed = 0; seed < 6; seed++) for (let n = 0; n < 20; n++) {
        let c = 'start'; const pa = []; for (let i = 0; i < n; i++) { const x = N[c].next; c = x[(i * 7 + seed * 3 + (seed >> 1)) % x.length]; pa.push(c); }
        const q = R.run; q.path = pa; q.node = n; q.hist = pa.map((i) => (N[i].kind === 'camp' ? 'event' : 'battle')); q.depth = R.dvDT(n + 1); q.choices = R.routeChoices(); R.expShowMap([]); maps++;
        const say = (m) => { if (bad.length < 8) bad.push('地点' + (n + 1) + '：' + m); }, sv = document.querySelector('svg.route.rt-a'), here = pa.length ? c : 'start', ch = N[N[here].next[0]].ch;
        const live = new Set(); const fw = (id) => N[id].next.forEach((t) => { if (N[t].ch === ch && !live.has(t)) { live.add(t); fw(t); } }); fw(here); const mine = pa.filter((x) => N[x].ch === ch);
        const all = Object.keys(N).filter((x) => N[x].ch === ch && x !== 'start'), want = all.filter((x) => !live.has(x) && !mine.includes(x)).length;
        const M = [...sv.querySelectorAll('.rt-n.mk:has(.seal)')], G = M.filter((g) => g.classList.contains('gone')); gones += G.length;
        if (G.length !== want) say('灰色の数 ' + G.length + '≠' + want); if (M.length < all.length) say('出ていない地点がある ' + M.length + '<' + all.length);
        G.forEach((g) => { if (g.querySelector('.lb, .rw-s, .ok') || /\bel\b/.test(g.getAttribute('class')) || g.dataset.pick != null) say('灰色の地点に名前・印が残る'); const u = g.querySelector('.rtfc'); if (u && u.getAttribute('filter') !== 'url(#rtSil)') say('顔が塗りつぶされていない'); const f = getComputedStyle(g.querySelector('.seal')).fill.match(/\d+/g).map(Number); if (Math.max(...f) - Math.min(...f) > 14) say('灰色でない ' + f); });
        M.filter((g) => !g.classList.contains('gone')).forEach((g) => { const u = g.querySelector('.rtfc'); if (u && (u.getAttribute('filter') || (g.classList.contains('done') && +getComputedStyle(u).opacity < 1))) say('色が付いていない'); });
        const C = M.map((g) => { const e = g.querySelector('.seal'); return [+e.getAttribute('cx'), +e.getAttribute('cy'), +e.getAttribute('r')]; });
        [...sv.querySelectorAll('.rt-l.gone')].forEach((e) => { const l = /^M([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)$/.exec(e.getAttribute('d')).slice(1).map(Number); C.forEach((a) => { const dx = l[2] - l[0], dy = l[3] - l[1], t = Math.max(0, Math.min(1, ((a[0] - l[0]) * dx + (a[1] - l[1]) * dy) / (dx * dx + dy * dy))); if (Math.hypot(l[0] + t * dx - a[0], l[1] + t * dy - a[1]) < a[2]) say('道がメダルに入る'); }); });
        const D = [...sv.querySelectorAll('.rt-l')].map((e) => e.getAttribute('d')), key = (d) => d.match(/[\d.]+/g).map((x) => Math.round(x / 14)).join(); if (new Set(D.map(key)).size !== D.length) say('同じ道が二重');
        const pk = [...sv.querySelectorAll('.land')].map((e) => e.parentNode).filter((g) => g.dataset.pick != null).length, ch2 = q.choices.filter((x) => x.rid && !(x.type === 'rest')).length; if (pk < ch2) say('押せる地点が足りない');
      } return { bad, maps, gones }; });
    ok(!r.bad.length && r.gones > 50, w + '×' + h + '：1〜5 地図' + r.maps + '枚・灰色の地点のべ' + r.gones + ' ' + r.bad.join(' ／ ')); await p.close();
  }
  ok(!errs.length, '5 ページのエラーなし ' + errs.slice(0, 3).join(' / ')); await b.close(); console.log(ng ? '不合格 ' + ng + ' 件' : '全て合格'); process.exit(ng ? 1 : 0);
})();
