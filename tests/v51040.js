// v5.10.40：オープニングの実演・ボタンの結果を最初から・スマホでも小さな「HP」
// 合格の基準（測る前に決めたもの）：
//  1. 「チュートリアル」を押すと、実演（毒竜との戦い）が自動で進む。押した見た目のあと「回す」が2回以上選ばれ、
//     仲間は誰も倒れずに敵が倒れ、結果の画面は出ずに練習（灯喰いネズミ）の最初の文「敵のHPを0にすれば勝ち」へ進む。
//     長さの目安は端末で約25秒。テストの機械は全体テストと並ぶと数倍遅くなるので、ここでは止まらずに終わること（120秒以内）だけを見る
//  2. 実演のあいだ、遠征の保存・「回す/回さない」の使用記録・行動順の回数・図鑑は書かれない。2倍速の設定も元に戻る
//  3. 準備の場面でタップすると、すぐ練習へ。演出の途中でタップすると、そのターンを早送りして練習へ（10秒以内）
//  4. 練習の最初から、回さないボタンに結果（敵・味方のHP）が出ている。375px でも数字の横に小さな「HP」（12px）が見える（359px 以下は入りきらないので省く）
//  5. ページのエラーなし
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
const sleep = (p, ms) => p.waitForTimeout(ms);
const coach = (p) => p.evaluate(() => (document.getElementById('coach').hidden ? '' : document.getElementById('coTitle').textContent));
async function open(b, w, h) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true }); const p = await ctx.newPage(); p.__errs = []; p.on('pageerror', (e) => p.__errs.push(e.message));
  await p.goto(testPage({ opening: true, bandTap: true, name: 'v51040-' + w + '.html' })); await sleep(p, 500); await p.click('#cover').catch(() => {}); await sleep(p, 300);
  return { ctx, p };
}
(async () => {
  const b = await launch();
  // 1・2・4（390）
  { const { ctx, p } = await open(b, 390, 844);
    const ls0 = await p.evaluate(() => ({ used: localStorage.getItem('rb-used'), on: localStorage.getItem('rb-order-n'), save: localStorage.getItem('rb-exp-save'), fast: localStorage.getItem('rb-fast'), zk: localStorage.getItem('rb-zk') }));
    await p.evaluate(() => { window.__presses = []; new MutationObserver((ms) => ms.forEach((m) => { if (m.target.classList && m.target.classList.contains('opd-press')) window.__presses.push(m.target.id); })).observe(document.getElementById('dock'), { subtree: true, attributes: true, attributeFilter: ['class'] }); });
    await p.click('#beginTut'); await sleep(p, 600);
    const v0 = await p.evaluate(() => ({ veil: !document.getElementById('opdVeil').hidden, name: window.__rb.enemy && window.__rb.enemy.name, n: window.__rb.grid.flat().filter(Boolean).length }));
    ok(v0.veil && v0.n === 6, '1 実演が始まる（全面の受け・6人） ' + JSON.stringify(v0));
    let minHp = 99, foeName = v0.name, t0 = Date.now(), done = false, sawWinPanel = false;
    for (let i = 0; i < 400; i++) { await sleep(p, 150);
      const s = await p.evaluate(() => ({ veil: !document.getElementById('opdVeil').hidden, ph: window.__rb.phase, hp: window.__rb.grid.flat().filter(Boolean).map((u) => u.hp), e: window.__rb.enemy ? window.__rb.enemy.name : '', res: !document.getElementById('result').hidden }));
      if (s.res) sawWinPanel = true;
      if (s.veil && s.e === foeName) minHp = Math.min(minHp, ...s.hp, 99);
      if (!s.veil && /ネズミ/.test(s.e)) { done = true; break; } }
    const secs = (Date.now() - t0) / 1000, pr = await p.evaluate(() => window.__presses);
    ok(done && secs < 120 && !sawWinPanel, '1 実演のあと、結果の画面なしで練習（ネズミ）へ（' + secs.toFixed(1) + '秒）');
    ok(minHp > 0, '1 実演で仲間は誰も倒れない（いちばん低いHP ' + minHp + '）');
    ok(pr.filter((x) => x === 'btnRotate').length >= 2 && pr.includes('btnStay') && pr.includes('btnStart'), '1 押した見た目のあと自動で選ぶ（回す2回以上）' + JSON.stringify(pr));
    let first = ''; for (let i = 0; i < 40 && !first; i++) { first = await coach(p); if (!first) await sleep(p, 150); }
    ok(first === '地の底の大聖堂「環廊」を、4人の仲間で下っていく', '1 練習の最初の文（v5.10.64：目的とクリアから始める）：' + first);
    const ls1 = await p.evaluate(() => ({ used: localStorage.getItem('rb-used'), on: localStorage.getItem('rb-order-n'), save: localStorage.getItem('rb-exp-save'), fast: localStorage.getItem('rb-fast'), zk: localStorage.getItem('rb-zk'), fastCls: document.body.classList.contains('fast') }));
    ok(ls1.used === ls0.used && ls1.on === ls0.on && ls1.save === ls0.save && ls1.fast === ls0.fast && ls1.zk === ls0.zk && !ls1.fastCls, '2 保存・使用記録・行動順の回数・図鑑・速さは変わらない ' + JSON.stringify(ls1));
    for (let i = 0; i < 30; i++) { const c = await coach(p); if (/回さない/.test(c)) break; await p.click('#coach').catch(() => {}); await sleep(p, 250); }
    const oc = await p.evaluate(() => { const e = document.getElementById('ocStay'); return { txt: e.innerText.replace(/\s+/g, ' '), vis: !!e.offsetParent && getComputedStyle(e).display !== 'none' }; });
    ok(oc.vis && /→/.test(oc.txt), '4 練習の最初から、回さないボタンに結果が出る：' + oc.txt);
    ok(!p.__errs.length, '5 エラーなし ' + p.__errs.join(' / '));
    await ctx.close(); }
  // 3 準備でタップ・演出の途中でタップ
  for (const when of ['prep', 'resolve']) {
    const { ctx, p } = await open(b, 375, 667);
    await p.click('#beginTut');
    for (let i = 0; i < 400; i++) { if (await p.evaluate((w) => window.__rb.phase === w && !document.getElementById('opdVeil').hidden && document.getElementById('cover').hidden, when)) break; await sleep(p, 25); }
    await p.evaluate(() => document.getElementById('opdVeil').click()); const t0 = Date.now();
    let rat = false; for (let i = 0; i < 100; i++) { rat = await p.evaluate(() => document.getElementById('opdVeil').hidden && /ネズミ/.test(window.__rb.enemy.name)); if (rat) break; await sleep(p, 100); }
    ok(rat && Date.now() - t0 < 10000, '3 ' + (when === 'prep' ? '準備' : '演出の途中') + 'でタップ → 練習へ（' + ((Date.now() - t0) / 1000).toFixed(1) + '秒）');
    ok(!p.__errs.length, '5 エラーなし（' + when + '）' + p.__errs.join(' / '));
    await ctx.close(); }
  // 4 375px：数字の横の小さな「HP」
  { const ctx = await b.newContext({ viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(testPage({ name: 'v51040-hp.html' })); await sleep(p, 500); await p.click('#cover').catch(() => {}); await sleep(p, 300);
    await p.click('#beginTut'); for (let i = 0; i < 60; i++) { if (/回さない/.test(await coach(p))) break; await sleep(p, 200); } await sleep(p, 300);
    const r = await p.evaluate(() => { const sm = [...document.querySelectorAll('#ocStay b small')].filter((x) => !x.classList.contains('oc-more')); const b = document.getElementById('btnStay').getBoundingClientRect();
      return { n: sm.length, shown: sm.every((x) => getComputedStyle(x).display !== 'none' && x.getBoundingClientRect().width > 0 && x.textContent === 'HP' && parseFloat(getComputedStyle(x).fontSize) >= 12),
        inBtn: [...document.querySelectorAll('#ocStay .oc-r')].every((x) => { const q = x.getBoundingClientRect(); return q.right <= b.right + 0.5 && q.left >= b.left - 0.5; }) }; });
    ok(r.n >= 1 && r.shown && r.inBtn, '4 375px：数字の横に小さな「HP」があり、ボタンからはみ出さない ' + JSON.stringify(r));
    ok(!errs.length, '5 エラーなし（375）' + errs.join(' / '));
    await ctx.close(); }
  await b.close();
  console.log(fails ? '不合格 ' + fails + ' 件' : '全て合格'); process.exit(fails ? 1 : 0);
})();
