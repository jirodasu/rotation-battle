// v5.10.50：操作中に画面が拡大・縮小しないように
//  1 viewport に maximum-scale=1・user-scalable=no（initial-scale=1・viewport-fit=cover は残す）
//  2 html の touch-action が manipulation（2回たたいての拡大を止める）
//  3 iOS のつまみ（gesturestart/change/end）と2本指の touchmove は止める。1本指の touchmove は止めない（一覧のスクロールは残る）
//  4 すばやく2回たたいても、2回目のタップが届く。ページのエラーなし
const { launch, testPage } = require('./_env');
const fs = require('fs'), path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
const url = testPage({ html: fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'), name: 't51050.html' });
(async () => {
  const b = await launch({ files: true });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(url); await p.waitForTimeout(600);
  const r = await p.evaluate(() => {
    const vp = document.querySelector('meta[name=viewport]').content, ta = getComputedStyle(document.documentElement).touchAction;
    const fire = (k) => { const e = new Event(k, { cancelable: true, bubbles: true }); document.body.dispatchEvent(e); return e.defaultPrevented; };
    const tm = (n) => { const ts = []; for (let i = 0; i < n; i++) ts.push(new Touch({ identifier: i, target: document.body, clientX: 100 + i * 50, clientY: 300 })); const e = new TouchEvent('touchmove', { touches: ts, cancelable: true, bubbles: true }); document.body.dispatchEvent(e); return e.defaultPrevented; };
    return { vp, ta, g: ['gesturestart', 'gesturechange', 'gestureend'].map(fire), two: tm(2), one: tm(1) };
  });
  ok(/maximum-scale=1/.test(r.vp) && /user-scalable=no/.test(r.vp) && /initial-scale=1/.test(r.vp) && /viewport-fit=cover/.test(r.vp), '1 viewport ' + r.vp);
  ok(r.ta === 'manipulation', '2 html の touch-action ' + r.ta);
  ok(r.g.every(Boolean) && r.two === true, '3 つまみと2本指は止める ' + JSON.stringify([r.g, r.two]));
  ok(r.one === false, '3 1本指の動きは止めない');
  // 4 タイトルの「画面をタップ」をすばやく2回 → 2回目のタップでメニューのボタンが押せる
  await p.tap('#cover'); await p.waitForTimeout(500);
  const cnt = await p.evaluate(() => { window.__c = 0; document.addEventListener('click', () => window.__c++, true); return 0; });
  const bb = await p.evaluate(() => { const e = document.getElementById('begin'); const q = e.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; });
  await p.evaluate(() => { const e = document.getElementById('begin'); e.__orig = e.onclick; });
  await p.touchscreen.tap(bb.x, 100); await p.waitForTimeout(80); await p.touchscreen.tap(bb.x, 110); await p.waitForTimeout(300);
  const c2 = await p.evaluate(() => window.__c);
  ok(cnt === 0 && c2 >= 2, '4 すばやい2回のタップが2回とも届く ' + c2);
  ok(errs.length === 0, '4 ページのエラーなし ' + errs.slice(0, 2).join(' / '));
  await b.close();
  console.log(fails ? 'NG ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
