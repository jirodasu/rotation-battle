// v5.10.24 魔女の突入技「雷撃」の動きと演出を作り直す（動き・雷は ChatGPT 作を組み込み）
//  1 動き：杖を頭の上（帽子のつばより上）まで掲げてためる。当たる瞬間にいちばん高く突き上げる。長さと命中の時刻は今まで通り
//  2 魔女が前に出たターン：杖の先に光がたまる → 雷が落ちる → 足もとがはじける光・画面の光・敵の体を這う電気3本。音の文字は「バリバリッ」
//  3 雷は画面の上の外（−20px）から、敵の足先（枠の下の辺）まで。横は敵の真ん中から始まり真ん中で終わる
//  4 雷は落ちた直後（0.06秒）にはっきり見える（ちらつきの切り替えをアニメ全体に付けると、最後まで透明のままだった）
//  5 動きを減らす設定では、ため・雷・画面の光を出さない。エラーなし
const fs = require('fs'), path = require('path');
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
let s = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
s = s.replace('  function fxEl(html, cls, x, y) {', "  function fxEl(html, cls, x, y) { (window.__fx = window.__fx || []).push({ cls, x, y, html: /thunder-bolt|ono/.test(cls) ? html : '' });");
s = s.replace('  function thunderStrike(target) {', '  function thunderStrike(target) { if (target) { const c0 = center(target); (window.__tg = window.__tg || []).push([c0.x, c0.y, c0.w, c0.h]); }');
s = s.replace('  function beginMain(sqId, legacy) {', '  window.__th = (t) => thunderStrike(t);\n  function beginMain(sqId, legacy) {');
const url = testPage({ html: s, name: 't51024.html' });
const TIPS = JSON.stringify({ stars: 1, gauge: 1, bind: 1, entry: 1, charge: 1, pierce: 1, stamina: 1, trinity: 1, bench: 1, combo: 1, hmIntro: 1 });
(async () => {
  const b = await launch();
  for (const rm of ['no-preference', 'reduce']) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: rm }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript((t) => { try { localStorage.setItem('rb-tips', t); localStorage.setItem('rb-swapdemo', '1'); localStorage.setItem('rb-story', '1'); } catch (e) { /* */ } }, TIPS);
    await p.goto(url); await p.waitForTimeout(300); await p.click('#cover'); await p.waitForTimeout(300);
    if (rm === 'no-preference') {
      const m = await p.evaluate(() => { const H = window.MIMU_ART.rigs.human, A = H['witch-thunder'], n = A.n, h = Math.round(A.hit * (n - 1)), y = (k) => A.m['Body/Front hand/Front item'][k * 6 + 5], ys = []; for (let k = 0; k < n; k++) ys.push(y(k));
        return { dur: A.dur, hit: A.hit, idle: H.idle.m['Body/Front hand/Front item'][5], charge: y(h - 1), at: y(h), high: Math.min(...ys), top: window.MIMU_ART.chars.witch.bb[1] }; });
      ok(m.dur === 0.82 && m.hit === 0.58 && m.charge < m.top + 0.1 && m.at < m.top && m.at - m.high < 0.08 && m.charge < m.idle - 1.2, '1 杖を帽子より上に掲げ、当たる瞬間がいちばん高い（長さ・命中は同じ） ' + JSON.stringify(m));
    }
    await p.click('#begin'); await p.waitForSelector('#rvCards .rv-card[data-i="0"]', { state: 'visible', timeout: 30000 }); await p.click('#rvCards .rv-card[data-i="0"]'); await p.click('#rvGo'); await p.waitForTimeout(1500);
    await p.click('#btnStart'); await p.waitForSelector('#btnRotate:not([hidden])', { timeout: 60000 });
    const log = [];
    for (let i = 0; i < 4; i++) {
      if (await p.evaluate(() => window.__rb.phase) !== 'choose') break;
      await p.evaluate(() => { window.__fx = []; window.__tg = []; window.__rb.setGauge(9); }); await p.waitForTimeout(150); await p.click('#btnRotate');
      for (let k = 0; k < 80; k++) { await p.waitForTimeout(250); const ph = await p.evaluate(() => window.__rb.phase); if (ph === 'choose' || ph === 'over') break; }
      log.push(await p.evaluate(() => ({ fx: window.__fx.slice(), tg: window.__tg.slice(), ph: window.__rb.phase, vw: document.documentElement.clientWidth })));
    }
    const cls = log.map((x) => x.fx).flat().map((x) => x.cls);
    if (rm === 'no-preference') {
      const T = log.find((x) => x.fx.some((f) => f.cls === 'thunder-bolt'));
      const seq = T ? T.fx.map((f) => f.cls).filter((c) => /bolt|thunder/.test(c)) : [];
      const onos = T ? T.fx.filter((f) => f.cls === 'ono').map((f) => (f.html.match(/>([^<]+)<\/text>/) || [])[1]) : [];
      ok(!!T && seq[0] === 'bolt-charge' && seq.indexOf('thunder-bolt') > 0 && seq.includes('thunder-impact') && seq.includes('thunder-flash') && seq.filter((c) => c === 'thunder-crawl').length === 3, '2 ため → 雷 → 足もとの光・画面の光・体を這う電気3本 ' + seq.join(','));
      ok(onos.includes('バリバリッ') && log.every((x) => !x.fx.some((f) => f.cls === 'ono' && /バリバリッ/.test(f.html)) || x.fx.some((f) => f.cls === 'thunder-bolt')), '2 雷撃のターンの音の文字は「バリバリッ」（雷撃のないターンには出ない） ' + onos.join(','));
      if (T) {
        const bo = T.fx.find((f) => f.cls === 'thunder-bolt'), d = (bo.html.match(/class="thunder-core" d="([^"]+)"/) || [])[1] || '', vb = (bo.html.match(/viewBox="([^"]+)"/) || [])[1].split(' ').map(Number);
        const nums = d.replace(/[ML]/g, ' ').trim().split(/\s+/).map(Number), st = nums.slice(0, 2), en = nums.slice(-2), tg = T.tg[0] || [0, 0, 0, 0], foot = tg[1] + tg[3] / 2;
        ok(bo.y === -20 && vb[1] === -20 && st[1] === -20 && Math.abs(en[1] - foot) < 1 && Math.abs(st[0] - tg[0]) < 1 && Math.abs(en[0] - tg[0]) < 1 && Math.abs(vb[3] - (foot + 20)) < 1 && vb[2] === T.vw, '3 雷は画面の上の外から敵の足先まで・横は敵の真ん中 ' + JSON.stringify({ top: bo.y, st, en, foot: Math.round(foot), cx: Math.round(tg[0]), vb }));
      } else ok(false, '3 雷撃のターンがなかった');
      const op = await p.evaluate(() => { const ea = window.__rb.foeEl(window.__rb.foeList().find((f) => f.hp > 0) || window.__rb.foeList()[0]); window.__th(ea); const el = [...document.querySelectorAll('.wfx.thunder-bolt')].pop(); if (!el) return null; const a = el.getAnimations()[0]; a.pause(); const o = []; for (const t of [5, 60, 120, 180]) { a.currentTime = t; o.push(+getComputedStyle(el).opacity); } el.remove(); return o; });
      ok(!!op && op[0] === 0 && op[1] === 1 && op[2] < 0.5 && op[3] === 1, '4 雷は落ちた直後にはっきり見え、ちらついてまた光る（0.005・0.06・0.12・0.18秒の濃さ） ' + JSON.stringify(op));
    } else ok(!cls.some((c) => /bolt|thunder/.test(c)), '5 動きを減らす設定：ため・雷・画面の光を出さない ' + cls.filter((c) => /bolt|thunder/.test(c)).join(','));
    ok(log.length === 4 || log.some((x) => x.ph === 'over'), '[' + rm + '] 4ターン進められた ' + log.map((x) => x.ph).join(','));
    ok(!errs.length, '[' + rm + '] ページのエラーなし ' + errs.join('/'));
    await ctx.close();
  }
  await b.close();
  console.log(fails ? '不合格 ' + fails : '全て合格'); process.exit(fails ? 1 : 0);
})();
