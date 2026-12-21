// v5.10.22 突入技の動き 第2弾（トワの溜め→一気・サムライ居合・魔女雷撃・弓速射・モンク喝）
//  1 7つの動きが絵の骨組みにある（長さ・命中の時刻・最初と最後が立ちポーズ）
//  2 トワの踏み込み：溜め（命中の0.06秒前まで手を上げて止める）→ 命中までの0.06秒で一気に振り下ろす（振り下ろしの後半ほど速い）
//  3 回して前に出たターン：サムライは居合、魔女は雷撃の動きで攻撃し、横一文字の二筋・落雷の演出が出る
//  4 弓・モンクは最初の隊にいないので、動きと演出を直接流して確かめる（弓＝攻撃系、モンク＝守りの気の輪）
//  5 動きを減らす設定では、突入技の動きも演出も出さない。エラーなし
const fs = require('fs'), path = require('path');
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
let s = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
s = s.replace('  function beginMain(sqId, legacy) {', '  window.__mm = { mimuSVG: (...a) => mimuSVG(...a), mimuPlay: (...a) => mimuPlay(...a), entryAnim: (j) => entryAnim(j), poseFx: (k, t) => entryPoseFx(k, t), slash: (t, id) => entrySlash(t, id) };\n  function beginMain(sqId, legacy) {');
s = s.replace('  function mimuPlay(svg, name, ms) {', "  function mimuPlay(svg, name, ms) { if (name !== 'idle') (window.__mp = window.__mp || []).push((svg && svg.dataset.mimu) + ':' + name);");
s = s.replace('  function fxEl(html, cls, x, y) {', "  function fxEl(html, cls, x, y) { (window.__fx = window.__fx || []).push(cls);");
const url = testPage({ html: s, name: 't51022.html' });
const TIPS = JSON.stringify({ stars: 1, gauge: 1, bind: 1, entry: 1, charge: 1, pierce: 1, stamina: 1, trinity: 1, bench: 1, combo: 1, hmIntro: 1 });
const WANT = 'towa-entry:0.8/0.65 kasugai-guard:0.7/0.3571 ori-bless:0.9/0.4444 samurai-iai:0.82/0.53 witch-thunder:0.82/0.58 archer-rapid:0.72/0.36 monk-shout:0.9/0.56';
(async () => {
  const b = await launch();
  for (const rm of ['no-preference', 'reduce']) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: rm }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript((t) => { try { localStorage.setItem('rb-tips', t); localStorage.setItem('rb-swapdemo', '1'); localStorage.setItem('rb-story', '1'); } catch (e) { /* */ } }, TIPS);
    await p.goto(url); await p.waitForTimeout(300); await p.click('#cover'); await p.waitForTimeout(300);
    if (rm === 'no-preference') {
      const r = await p.evaluate(() => { const H = window.MIMU_ART.rigs.human, idle = H.idle.m; return ['towa-entry', 'kasugai-guard', 'ori-bless', 'samurai-iai', 'witch-thunder', 'archer-rapid', 'monk-shout'].map((k) => { const A = H[k]; if (!A) return k + ':なし'; const n = A.n, same = (fr) => Object.keys(idle).every((q) => A.m[q].slice(fr * 6, fr * 6 + 6).every((v, i) => Math.abs(v - idle[q][i]) < 0.002)); return k + ':' + A.dur + '/' + A.hit + (same(0) && same(n - 1) ? '' : '/立ちポーズでない'); }); });
      ok(r.join(' ') === WANT, '1 7つの動き（長さ/命中/最初と最後が立ちポーズ） ' + r.join(' '));
      const sw = await p.evaluate(() => { const A = window.MIMU_ART.rigs.human['towa-entry'], m = A.m['Body/Front hand'], fps = (A.n - 1) / A.dur, ang = (k) => Math.atan2(m[k * 6 + 1], m[k * 6]) * 180 / Math.PI, h = Math.round(A.hit * (A.n - 1));
        return { hold: Math.abs(ang(h - 2) - ang(h - 3)), d1: Math.abs(ang(h - 1) - ang(h - 2)), d2: Math.abs(ang(h) - ang(h - 1)), fps }; });
      ok(sw.hold < 5 && sw.d2 > sw.d1 && sw.d2 > 40, '2 トワ：溜めて止まり、振り下ろしは後半ほど速い ' + JSON.stringify(sw));
    }
    await p.click('#begin'); await p.waitForSelector('#rvCards .rv-card[data-i="0"], #rvCards .rv-cta', { state: 'visible', timeout: 30000 }); await p.click('#rvCards .rv-card[data-i="0"], #rvCards .rv-cta'); await p.click('#rvGo'); await p.waitForTimeout(1500);
    await p.click('#btnStart'); await p.waitForSelector('#btnRotate:not([hidden])', { timeout: 60000 });
    const turn = async (btn) => { await p.evaluate(() => { window.__mp = []; window.__fx = []; window.__rb.setGauge(9); }); await p.waitForTimeout(150); await p.click(btn); for (let k = 0; k < 80; k++) { await p.waitForTimeout(250); const ph = await p.evaluate(() => window.__rb.phase); if (ph === 'choose' || ph === 'over') break; } return p.evaluate(() => ({ mp: window.__mp.slice(), fx: window.__fx.slice(), ph: window.__rb.phase })); };
    const log = [];
    for (let i = 0; i < 4; i++) { const st = await p.evaluate(() => window.__rb.phase); if (st !== 'choose') break; log.push(await turn('#btnRotate')); }
    const mp = log.map((x) => x.mp).flat(), fx = log.map((x) => x.fx).flat();
    if (rm === 'no-preference') {
      ok(mp.includes('samurai:samurai-iai') && fx.includes('entry-slash iai'), '3 サムライが前に出たターン：居合の動きと横一文字の演出 ' + mp.filter((x) => /samurai/.test(x)).join(','));
      ok(mp.includes('witch:witch-thunder') && fx.includes('thunder-bolt'), '3 魔女が前に出たターン：雷撃の動きと落雷の演出 ' + mp.filter((x) => /witch/.test(x)).join(','));
      const d = await p.evaluate(() => { const box = document.createElement('div'); box.innerHTML = window.__mm.mimuSVG('archer', 100, 124, 50, 106.6, 106.6, 78, 'mimuOL', '') + window.__mm.mimuSVG('monk', 100, 124, 50, 106.6, 106.6, 78, 'mimuOL', ''); document.body.appendChild(box); const [a, m] = box.querySelectorAll('svg'); a.setAttribute('data-run', '1'); m.setAttribute('data-run', '1');
        window.__fx = []; const ea = window.__mm.entryAnim('archer'), em = window.__mm.entryAnim('monk'); const ra = window.__mm.mimuPlay(a, 'archer-rapid', 720), rm2 = window.__mm.mimuPlay(m, 'monk-shout', 900); window.__mm.poseFx('shout', box); window.__mm.slash(box, 'archer');
        return { a: ea && ea.kind, ad: ea && ea.dist, m: em && em.kind + '/' + em.fx, ra, rm2, fx: window.__fx.join(',') }; });
      ok(d.a === 'atk' && d.ad === 4 && d.m === 'pose/shout' && d.ra === 720 && d.rm2 === 900 && /shout-ring/.test(d.fx) && /entry-slash shot/.test(d.fx), '4 弓（攻撃・その場で撃つ）とモンク（守り・気の輪）の動きと演出 ' + JSON.stringify(d));
    } else ok(!mp.some((x) => /entry|guard|bless|iai|thunder|rapid|shout/.test(x)) && !fx.some((x) => /entry-|shout|bolt|thunder/.test(x)), '5 動きを減らす設定：突入技の動きも演出も出さない ' + mp.join(',') + ' / ' + fx.join(','));
    ok(log.length === 4 || log.some((x) => x.ph === 'over'), '[' + rm + '] 4ターン進められた ' + log.map((x) => x.ph).join(','));
    ok(!errs.length, '[' + rm + '] ページのエラーなし ' + errs.join('/'));
    await ctx.close();
  }
  await b.close();
  console.log(fails ? '不合格 ' + fails : '全て合格'); process.exit(fails ? 1 : 0);
})();
