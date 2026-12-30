// v6.2.5 曲の読み込みが遅い・失敗するとき
//  1 9秒おくれ：読めるまで昔の合成曲を鳴らさない（無音）。読めたら、何も押さなくても今の曲が始まる（タイトル）
//  2 読めない（404）：今までどおり合成曲が鳴る
//  3 読み込み中に戦闘の準備・地図の曲へ変わっても、合成曲は鳴らず、読めたらその場面の曲になる
//  4 ふつうの速さ：今の曲が鳴る。ページのエラーなし
const http = require('http'), fs = require('fs'), path = require('path'); const { launch, testPage } = require('./_env');
let fail = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fail++; };
const ROOT = path.join(__dirname, '..');
(async () => {
  const b = await launch(); testPage({ name: 'v625.html' }); const html = fs.readFileSync(path.join(__dirname, 'out', 'v625.html'), 'utf8').replace(/<base [^>]*>/, '');
  for (const [mode, delay] of [['late', 9000], ['none', 0], ['scene', 9000], ['fast', 0]]) {
    const sv = http.createServer((q, r) => { const u = q.url.split('?')[0]; const go = () => { try { const d = u === '/' ? html : fs.readFileSync(path.join(ROOT, u)); r.writeHead(200, { 'content-type': u === '/' ? 'text/html' : 'application/octet-stream' }); r.end(d); } catch (e) { r.writeHead(404); r.end(); } };
      if (/bgm_/.test(u) && mode === 'none') { r.writeHead(404); r.end(); } else if (/bgm_/.test(u) && delay) setTimeout(go, delay); else go(); }).listen(0);
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' }), p = await ctx.newPage(), errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript(() => { localStorage.setItem('rb-story', '1'); localStorage.setItem('rb-story2', '1'); });
    await p.goto('http://127.0.0.1:' + sv.address().port + '/?audiodebug', { waitUntil: 'commit' }); await p.waitForFunction(() => window.__rbAudio && document.getElementById('cover')); await p.waitForTimeout(500); await p.click('#cover').catch(() => {});
    const g = () => p.evaluate(() => { const d = window.__rbAudio(); return (d.group || '無音') + (d.live ? '+合成演奏' : ''); }), seen = []; let want = 'ftitle';
    if (mode === 'scene') { await p.evaluate(() => window.__rb.beginExp('std', 1)); want = 'fchoice'; }
    for (let i = 0; i < 60; i++) { const x = await g(); if (seen[seen.length - 1] !== x) seen.push(x); if (x === want && mode !== 'none') break; if (mode === 'none' && i > 8) break; await p.waitForTimeout(300); }
    const old = seen.filter((x) => /^(title|battle|boss|ending)|合成/.test(x));
    if (mode === 'none') ok(old.length > 0, '2 曲が読めない：合成曲が鳴る ' + seen.join(' → '));
    else ok(!old.length && seen[seen.length - 1] === want, ({ late: '1 9秒おくれ', scene: '3 読み込み中に場面が変わる', fast: '4 ふつうの速さ' })[mode] + '：昔の曲は鳴らず、今の曲になる ' + seen.join(' → '));
    ok(!errs.length, '4 エラーなし（' + mode + '） ' + errs.join()); await ctx.close(); sv.close();
  }
  await b.close(); console.log(fail ? '不合格 ' + fail : '全て合格'); process.exit(fail ? 1 : 0);
})();
