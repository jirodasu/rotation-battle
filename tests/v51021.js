// v5.10.21 突入技の動きと演出（トワ「踏み込み」＝攻撃系／カスガイ「盾構え」＝守り／オリ「祝福」＝回復）
//  1 3つの動きが絵の骨組みにある（長さ・命中の時刻・最初と最後が立ちポーズ）
//  2 回して前に出たとき：オリとカスガイは突入した瞬間に祈り・構えの動き、トワは攻撃の番に通常攻撃の代わりに踏み込みの動き
//  3 前に出ていない（突入していない）ターンのトワは、通常攻撃の動きのまま
//  4 動きを減らす設定では、突入技の動きを出さない。エラーなし
const fs = require('fs'), path = require('path');
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
let s = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
s = s.replace('  function beginMain(sqId, legacy) {', '  window.__mm = { mimuSVG: (...a) => mimuSVG(...a), mimuPlay: (...a) => mimuPlay(...a), entryAnim: (j) => entryAnim(j) };\n  function beginMain(sqId, legacy) {');
s = s.replace('  function mimuPlay(svg, name, ms) {', "  function mimuPlay(svg, name, ms) { if (name !== 'idle') (window.__mp = window.__mp || []).push((svg && svg.dataset.mimu) + ':' + name);");
const url = testPage({ html: s, name: 't51021.html' });
const TIPS = JSON.stringify({ stars: 1, gauge: 1, bind: 1, entry: 1, charge: 1, pierce: 1, stamina: 1, trinity: 1, bench: 1, combo: 1, hmIntro: 1 });
(async () => {
  const b = await launch();
  for (const rm of ['no-preference', 'reduce']) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: rm }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript((t) => { try { localStorage.setItem('rb-tips', t); localStorage.setItem('rb-swapdemo', '1'); localStorage.setItem('rb-story', '1'); } catch (e) { /* */ } }, TIPS);
    await p.goto(url); await p.waitForTimeout(300); await p.click('#cover'); await p.waitForTimeout(300);
    if (rm === 'no-preference') {
      const r = await p.evaluate(() => { const H = window.MIMU_ART.rigs.human, idle = H.idle.m; return ['towa-entry', 'kasugai-guard', 'ori-bless'].map((k) => { const A = H[k]; if (!A) return k + ':なし'; const n = A.n, same = (fr) => Object.keys(idle).every((p) => A.m[p].slice(fr * 6, fr * 6 + 6).every((v, i) => Math.abs(v - idle[p][i]) < 0.002)); return k + ':' + A.dur + '/' + A.hit + '/' + (same(0) && same(n - 1)); }); });
      ok(r.join(' ') === 'towa-entry:0.8/0.65/true kasugai-guard:0.7/0.3571/true ori-bless:0.9/0.4444/true', '1 3つの動き（長さ/命中/最初と最後が立ちポーズ） ' + r.join(' '));
    }
    await p.click('#begin'); await p.waitForSelector('#rvCards .rv-card[data-i="0"], #rvCards .rv-cta', { state: 'visible', timeout: 30000 }); await p.click('#rvCards .rv-card[data-i="0"], #rvCards .rv-cta'); await p.click('#rvGo'); await p.waitForTimeout(1500);
    await p.click('#btnStart'); await p.waitForSelector('#btnRotate:not([hidden])', { timeout: 60000 });
    const turn = async (btn) => { await p.evaluate(() => { window.__mp = []; window.__rb.setGauge(9); }); await p.waitForTimeout(150); await p.click(btn); for (let k = 0; k < 80; k++) { await p.waitForTimeout(250); const ph = await p.evaluate(() => window.__rb.phase); if (ph === 'choose' || ph === 'over') break; } return p.evaluate(() => ({ mp: window.__mp.slice(), ph: window.__rb.phase, hp: window.__rb.enemy.hp })); };
    await p.evaluate(() => { const R = window.__rb; R.enemy.hp = R.enemy.max = 999; R.render(); });   // v5.10.54：溜めで突入技が強くなり、確かめたいターンより前に倒してしまうので、敵のHPを増やす
    const log = [];
    log.push(await turn('#btnStay'));   // 突入なし
    for (let i = 0; i < 3; i++) { const st = await p.evaluate(() => window.__rb.phase); if (st !== 'choose') break; log.push(await turn('#btnRotate')); }
    const all = log.map((x) => x.mp);
    const has = (i, k) => all[i] && all[i].some((x) => x === k);
    if (rm === 'no-preference') {
      ok(has(0, 'warrior:atk') && !all[0].some((x) => /entry|guard|bless/.test(x)), '3 突入していないターン：トワは通常攻撃の動き ' + (all[0] || []).join(','));
      ok(has(2, 'cleric:ori-bless'), '2 オリが前に出たターン：祈りの動き ' + (all[2] || []).join(','));
      // 最初の隊（戦士・サムライ・魔女・神官）にカスガイはいないので、構えは絵に直接流して確かめる（流れの分かれ道は、同じ「構え・祈り」の種類のオリで確かめている）
      const kg = await p.evaluate(() => { const d = document.createElement('div'); d.innerHTML = window.__mm.mimuSVG('knight', 100, 124, 50, 106.6, 106.6, 78, 'mimuOL', ''); document.body.appendChild(d); const sv = d.querySelector('svg'); sv.setAttribute('data-run', '1'); const ms = window.__mm.mimuPlay(sv, 'kasugai-guard', 700); return { ms, n: (sv.__ma || []).length, kind: window.__mm.entryAnim('knight') && window.__mm.entryAnim('knight').kind }; });
      ok(kg.ms === 700 && kg.n > 5 && kg.kind === 'pose', '2 カスガイの構えの動きが流せる（守りの種類・突入した瞬間に出す） ' + JSON.stringify(kg));
      ok(has(3, 'warrior:towa-entry') && !has(3, 'warrior:towa-attack'), '2 トワが前に出たターン：通常攻撃の代わりに踏み込みの動き ' + (all[3] || []).join(','));
    } else ok(!all.flat().some((x) => /entry|guard|bless/.test(x)), '4 動きを減らす設定：突入技の動きは出さない ' + all.flat().join(','));
    ok(log.length === 4 || log.some((x) => x.ph === 'over'), '[' + rm + '] 4ターン進められた ' + log.map((x) => x.ph).join(','));
    ok(!errs.length, '[' + rm + '] ページのエラーなし ' + errs.join('/'));
    await ctx.close();
  }
  await b.close();
  console.log(fails ? '不合格 ' + fails : '全て合格'); process.exit(fails ? 1 : 0);
})();
