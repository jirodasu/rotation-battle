// v5.10.24 魔女の突入技「雷撃」の動きと演出を作り直す
//  1 動き：杖を頭の上（帽子のつばより上）まで振り上げてためる。命中の瞬間も杖は高いまま（前は命中で下へ振り下ろして、杖で叩くように見えた）。長さと命中の時刻は今まで通り
//  2 魔女が前に出たターン：杖の先に光がたまる → 杖から敵へ稲妻が2回光る → 画面が一瞬光る → 当たった所に光の輪。音の文字は「バリバリッ」
//  3 稲妻は、ためた光の位置（杖の先。札が跳ぶぶん数px動く）から始まり、敵の真ん中で終わる。画面の外にはみ出さない
//  4 動きを減らす設定では、ため・稲妻・画面の光を出さない。エラーなし
const fs = require('fs'), path = require('path');
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
let s = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
s = s.replace('  function fxEl(html, cls, x, y) {', "  function fxEl(html, cls, x, y) { (window.__fx = window.__fx || []).push({ cls, x, y, html: /entry-bolt|ono/.test(cls) ? html : '' });");
s = s.replace('  function boltFX(target, from) {', '  function boltFX(target, from) { if (target) { const c0 = center(target); (window.__tg = window.__tg || []).push([c0.x, c0.y]); }');
const url = testPage({ html: s, name: 't51024.html' });
const TIPS = JSON.stringify({ stars: 1, gauge: 1, bind: 1, entry: 1, charge: 1, pierce: 1, stamina: 1, trinity: 1, bench: 1, combo: 1, hmIntro: 1 });
(async () => {
  const b = await launch();
  for (const rm of ['no-preference', 'reduce']) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: rm }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript((t) => { try { localStorage.setItem('rb-tips', t); localStorage.setItem('rb-swapdemo', '1'); localStorage.setItem('rb-story', '1'); } catch (e) { /* */ } }, TIPS);
    await p.goto(url); await p.waitForTimeout(300); await p.click('#cover'); await p.waitForTimeout(300);
    if (rm === 'no-preference') {
      const m = await p.evaluate(() => { const H = window.MIMU_ART.rigs.human, A = H['witch-thunder'], n = A.n, h = Math.round(A.hit * (n - 1)), y = (k) => A.m['Body/Front hand/Front item'][k * 6 + 5];
        return { dur: A.dur, hit: A.hit, idle: H.idle.m['Body/Front hand/Front item'][5], charge: y(h - 1), at: y(h), top: window.MIMU_ART.chars.witch.bb[1] }; });
      ok(m.dur === 0.82 && m.hit === 0.58 && m.charge < m.top + 0.1 && m.at < m.top + 0.3 && m.charge < m.idle - 1.2, '1 杖を頭の上まで上げてため、命中でも高いまま（長さ・命中は同じ） ' + JSON.stringify(m));
    }
    await p.click('#begin'); await p.waitForSelector('#rvCards .rv-card[data-i="0"]', { state: 'visible', timeout: 30000 }); await p.click('#rvCards .rv-card[data-i="0"]'); await p.click('#rvGo'); await p.waitForTimeout(1500);
    await p.click('#btnStart'); await p.waitForSelector('#btnRotate:not([hidden])', { timeout: 60000 });
    const log = [];
    for (let i = 0; i < 4; i++) {
      if (await p.evaluate(() => window.__rb.phase) !== 'choose') break;
      await p.evaluate(() => { window.__fx = []; window.__tg = []; window.__rb.setGauge(9); }); await p.waitForTimeout(150); await p.click('#btnRotate');
      for (let k = 0; k < 80; k++) { await p.waitForTimeout(250); const ph = await p.evaluate(() => window.__rb.phase); if (ph === 'choose' || ph === 'over') break; }
      log.push(await p.evaluate(() => ({ fx: window.__fx.slice(), tg: window.__tg.slice(), ph: window.__rb.phase, vw: document.documentElement.clientWidth, vh: document.documentElement.clientHeight })));
    }
    const all = log.map((x) => x.fx).flat(), cls = all.map((x) => x.cls);
    if (rm === 'no-preference') {
      const T = log.find((x) => x.fx.some((f) => f.cls === 'entry-bolt'));
      const seq = T ? T.fx.map((f) => f.cls).filter((c) => /bolt/.test(c)) : [];
      const onos = T ? T.fx.filter((f) => f.cls === 'ono').map((f) => (f.html.match(/>([^<]+)<\/text>/) || [])[1]) : [];
      ok(!!T && seq[0] === 'bolt-charge' && seq.filter((c) => c === 'entry-bolt').length === 2 && seq.includes('bolt-flash') && seq.includes('bolt-ring') && seq.indexOf('entry-bolt') > 0, '2 ため → 稲妻2回 → 画面の光 → 光の輪 ' + seq.join(','));
      ok(onos.includes('バリバリッ') && log.every((x) => !x.fx.some((f) => f.cls === 'ono' && /バリバリッ/.test(f.html)) || x.fx.some((f) => f.cls === 'entry-bolt')), '2 雷撃のターンの音の文字は「バリバリッ」（雷撃のないターンには出ない） ' + onos.join(','));
      if (T) {
        const ch = T.fx.find((f) => f.cls === 'bolt-charge'), bo = T.fx.find((f) => f.cls === 'entry-bolt'), d = (bo.html.match(/<path d="([^"]+)"/) || [])[1] || '';
        const main = d.split(' M')[0], nums = main.replace(/[ML]/g, ' ').trim().split(/\s+/).map(Number), st = nums.slice(0, 2), en = nums.slice(-2), tg = T.tg[0] || [0, 0];
        const svgW = +(bo.html.match(/width="(\d+)"/) || [])[1], inside = nums.every((v, i) => i % 2 ? v >= -30 && v <= T.vh + 30 : v >= -30 && v <= T.vw + 30);
        ok(Math.hypot(st[0] - ch.x, st[1] - ch.y) < 6 && Math.hypot(en[0] - tg[0], en[1] - tg[1]) < 2 && st[1] - en[1] > 80 && svgW === T.vw && inside, '3 稲妻は杖の先から敵の真ん中へ（画面の内） ' + JSON.stringify({ st, ch: [ch.x, ch.y], en, tg, svgW }));
      } else ok(false, '3 雷撃のターンがなかった');
    } else ok(!cls.some((c) => /bolt/.test(c)), '4 動きを減らす設定：ため・稲妻・画面の光を出さない ' + cls.filter((c) => /bolt/.test(c)).join(','));
    ok(log.length === 4 || log.some((x) => x.ph === 'over'), '[' + rm + '] 4ターン進められた ' + log.map((x) => x.ph).join(','));
    ok(!errs.length, '[' + rm + '] ページのエラーなし ' + errs.join('/'));
    await ctx.close();
  }
  await b.close();
  console.log(fails ? '不合格 ' + fails : '全て合格'); process.exit(fails ? 1 : 0);
})();
