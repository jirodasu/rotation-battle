// v5.10.86：窓（設定・あそびかた・確認・遠征の画面）が横に動かない。中の部品が広くても、枠は画面の幅に収まる
const { launch, testPage } = require('./_env');
(async () => {
  const b = await launch(), url = testPage({ name: 't51086.html' }); let ng = 0; const ok = (c, m) => { console.log((c ? 'OK ' : 'NG ') + m); if (!c) ng++; };
  for (const [w, h] of [[393, 852], [375, 667], [320, 568]]) for (const lg of [0, 1]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true }), p = await c.newPage(); await p.goto(url); await p.waitForTimeout(400);
    const R = await p.evaluate(async (lg) => {
      if (lg) document.documentElement.dataset.text = 'lg'; document.getElementById('cover').hidden = true; document.body.classList.remove('is-cover');
      document.getElementById('setDbg').size = 60;   // iPhone で入力欄の元の幅が広いのをまねる
      const out = [], see = async (id, o) => { const k = o.querySelector('.r-card'); await new Promise((r) => setTimeout(r, 300)); await Promise.race([Promise.all(k.getAnimations().map((a) => a.finished.catch(() => {}))), new Promise((r) => setTimeout(r, 6000))]); o.scrollLeft = 80; k.scrollLeft = 80; const r = k.getBoundingClientRect(); out.push([id, r.left >= 0 && r.right <= innerWidth && o.scrollLeft === 0 && k.scrollLeft === 0 && document.documentElement.scrollLeft === 0 && [o, k].every((e) => getComputedStyle(e).touchAction === 'pan-y'), Math.round(r.left), Math.round(r.right)]); };
      for (const id of ['settings', 'help', 'newConf', 'rstConf']) { const o = document.getElementById(id); o.hidden = false; await see(id, o); if (id === 'settings') { const k = o.querySelector('.r-card'); k.scrollTop = 9999; out.push(['縦', k.scrollTop > 50, k.scrollTop, 0]); const i = document.getElementById('setDbg').getBoundingClientRect(), g = document.getElementById('setDbgGo').getBoundingClientRect(); out.push(['入力欄と実行', i.width > 100 && g.right <= k.getBoundingClientRect().right - 10, Math.round(i.width), Math.round(g.right)]); } { const c = o.querySelector('.r-card'), f = c.querySelector('.h-foot'); for (const y of [0, 60, 9999]) { c.scrollTop = y; const d = c.getBoundingClientRect().bottom - f.getBoundingClientRect().bottom; if (Math.abs(d) > 1 && getComputedStyle(f).position === 'sticky') out.push([id + 'の下の段が枠の底まで付く', false, y, d]); } c.scrollTop = 0; out.push([id + 'の下の段', true, '', '']); }
        { const k = o.querySelector('.r-card').getBoundingClientRect(), z = [...o.querySelectorAll('button, input, p, small')].filter((e) => { const q = e.getBoundingClientRect(); return q.width && (q.right > k.right + .5 || q.left < k.left - .5); }); out.push([id + 'の中身が枠の中', !z.length, z.map((e) => e.id || e.className).join(), '']); } o.hidden = true; }
      __rb.beginExp('std', 1); __rb.expShowMap([]); await see('地図', document.getElementById('runv')); __rb.expEnd(false); await see('結果', document.getElementById('runv')); return out;
    }, lg);
    R.forEach((r) => ok(r[1], w + 'x' + h + (lg ? '・文字大' : '') + '：' + r[0] + ' ' + r.slice(2).join('〜'))); await c.close();
  }
  await b.close(); console.log(ng ? 'NG ' + ng + '件' : '全部OK'); process.exit(ng ? 1 : 0);
})();
