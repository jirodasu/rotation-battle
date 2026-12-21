// v5.10.78：地図の「いまここ」の札／報酬の行は4行とも78px・効果文は3行まで・数字の右端がそろう
const { launch, testPage } = require('./_env');
let fail = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fail++; };
(async () => {
  const b = await launch(), url = testPage();
  for (const [W, H] of [[320, 568], [375, 667], [390, 844]]) {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(url); await p.waitForTimeout(600); await p.click('#cover'); await p.waitForTimeout(400); await p.click('#begin'); await p.waitForTimeout(900);
    for (const k of [0, 1, 2, 3]) {
      await p.evaluate((k) => { const R = window.__rb, N = R.ROUTE.nodes; let id = 'start'; const path = []; for (let i = 0; i < k; i++) { id = N[id].next[0]; path.push(id); } R.run.path = path; R.run.node = k; R.expShowMap([]); }, k);
      await p.waitForTimeout(500);
      const m = await p.evaluate(() => { const tags = document.querySelectorAll('#rvTrack .rt-here'), t = document.querySelector('#rvTrack .rt-here rect[rx]'), s = document.querySelector('#rvTrack svg'); if (!t) return { n: tags.length }; const a = t.getBoundingClientRect(), r = s.getBoundingClientRect(), here = document.querySelector('#rvTrack .rt-n.mk.here .seal').getBoundingClientRect();
        const hit = [...document.querySelectorAll('#rvTrack .rt-n.mk:not(.here) .seal')].map((e) => e.getBoundingClientRect()).filter((q) => !(q.right < a.left || q.left > a.right || q.bottom < a.top || q.top > a.bottom)).length;
        const fs = parseFloat(getComputedStyle(t.parentNode.querySelector('text')).fontSize) * (r.width / 360);
        return { n: tags.length, inside: a.left >= r.left && a.right <= r.right && a.top >= r.top && a.bottom <= r.bottom, hit, near: Math.abs((a.left + a.right) / 2 - (here.left + here.right) / 2) < a.width, fs }; });
      ok(m.n === 1 && m.inside && m.hit === 0 && m.near, W + '幅・' + k + '地点目：「いまここ」の札が1つ、地図の中で、ほかの地点に重ならず、現在地のそば ' + JSON.stringify(m));
      ok(m.fs >= 10, W + '幅・' + k + '地点目：札の字が10px以上（' + (m.fs || 0).toFixed(1) + 'px）');
    }
    await p.evaluate(() => window.__rb.expReward([])); await p.waitForTimeout(900);
    const r = await p.evaluate(() => [...document.querySelectorAll('#rvCards .rv-card.rw')].map((c) => { const cb = c.getBoundingClientRect(), ln = c.querySelector('.rw-line'), lh = parseFloat(getComputedStyle(ln).lineHeight);
      return { h: Math.round(c.offsetHeight), lines: Math.round(ln.scrollHeight / lh), cut: ln.scrollHeight - ln.clientHeight, rel: [...c.querySelectorAll('.rw-num')].map((x) => cb.right - x.getBoundingClientRect().right), out: [...c.querySelectorAll('*')].some((e) => { const q = e.getBoundingClientRect(); return q.width && (q.left < cb.left - 0.5 || q.right > cb.right + 0.5); }) }; }));
    const rel = r.flatMap((x) => x.rel);
    ok(r.length === 4 && r.every((x) => x.h === 78), W + '幅：報酬の行は4つとも78px ' + JSON.stringify(r.map((x) => x.h)));
    ok(r.every((x) => x.cut <= 1 && x.lines <= 3), W + '幅：効果文は3行までで切れない ' + JSON.stringify(r.map((x) => x.lines)));
    ok(Math.max(...rel) - Math.min(...rel) <= 2, W + '幅：数字の右端の差が2px以下（' + (Math.max(...rel) - Math.min(...rel)).toFixed(2) + 'px）');
    ok(r.every((x) => !x.out) && (await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)), W + '幅：行からのはみ出し・横スクロールなし');
    ok(errs.length === 0, W + '幅：ページのエラーなし ' + JSON.stringify(errs));
    await ctx.close();
  }
  console.log(fail ? '不合格 ' + fail + ' 件' : '全て合格');
  await b.close(); process.exit(fail ? 1 : 0);
})();
