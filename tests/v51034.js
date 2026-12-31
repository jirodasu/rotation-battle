// v5.10.34 英語のとき、戦闘のヒント（初めて出会う仕掛けの説明）に日本語が残らない
//  1 ヒントの全種類（★3・一巡りの灯・灯・気力・縛り・留守番 ほか）を、遠征と遠征でない場合・倒れてよい人数0／1で表示し、題と本文に日本語が無い
//  2 数字が訳に入る（気力2・毎ターン1・最大3、出撃4人、ターン数）
//  3 ページのエラーなし
//  4 仲間をタップした詳細（列の説明・入れ替えの案内・回復列の札）に日本語が残らない（320×640・390×844）
//  7 タイトルの副題・物語の一覧（会話の条件・開く深さ）・会話の見出し・チュートリアルの帯と完・地点の札が英語になる
//  5 結末の3枚目（倒れた仲間の名前の行）・結果の画面（勲章・開いたもの）・隊選び（解禁の条件）に日本語が残らない
process.env.RB_LANG = 'en'; process.env.RB_STORY = '1';
const fs = require('fs'), path = require('path');
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
const src = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'); const a = src.indexOf('  const TIPS = {'); const block = src.slice(a, src.indexOf('\n  };', a) + 5);
(async () => {
  const b = await launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'en-US' }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(testPage()); await p.waitForTimeout(800);
  const list = await p.evaluate((block) => { const out = [];
    for (const v of [{ f: 0, par: 5, ex: true }, { f: 1, par: 6, ex: false }]) {
      const enemy = { allowFallen: v.f, par: v.par }, EXP = { rot: { cost: 2, gain: 1, cap: 3 } }, RUN = { sortie: 4 }, run = { depth: 5, node: 17, members: [] }, EXPM = () => v.ex;   // eslint-disable-line no-unused-vars
      const TIPS = eval('(()=>{' + block.replace('const TIPS', 'var TIPS') + ';return TIPS;})()');
      for (const k in TIPS) { window.swDemoHTML = () => '';   /* v5.10.81：並べ替えの手本の絵 */ const [t, bo] = TIPS[k](); out.push([k, t, bo]); } }
    return out; }, block);
  const jp = /[぀-ヿ一-鿿]/, left = [], got = {};
  for (const [k, t, bo] of list) {
    await p.evaluate(([t, bo]) => { document.getElementById('tipT').textContent = t; document.getElementById('tipB').innerHTML = bo; }, [t, bo]); await p.waitForTimeout(60);
    const o = await p.evaluate(() => [document.getElementById('tipT').textContent, document.getElementById('tipB').textContent]);
    got[k] = o[1]; if (jp.test(o[0]) || jp.test(o[1])) left.push(k + '：' + o[1].slice(0, 30));
  }
  ok(list.length >= 30 && !left.length, '1 ヒント ' + list.length + ' 件に日本語が残らない ' + JSON.stringify(left));
  ok(/costs 2 Spirit/.test(got.gauge) && /gain 1 Spirit/.test(got.gauge) && /max 3/.test(got.gauge) && /Up to 4 allies/.test(got.bench) && !got.stars, '2 数字が訳に入る（★のヒントは v5.10.76 で削除） ' + JSON.stringify([got.gauge, got.bench]));
  ok(!errs.length, '3 ページのエラーなし ' + errs.join(' / '));
  const JPL = (t) => t.split('\n').filter((l) => jp.test(l));
  const SEEN = () => { try { if (sessionStorage.getItem('s')) return; localStorage.setItem('rb-tips', JSON.stringify({ stars: 1, gauge: 1, bind: 1, bench: 1, charge: 1, pierce: 1, entry: 1, trinity: 1, stamina: 1, combo: 1, hmIntro: 1 })); localStorage.setItem('rb-order-n', '3'); localStorage.setItem('rb-story', '1'); localStorage.setItem('rb-story2', '1'); localStorage.setItem('rb-swapdemo', '1'); sessionStorage.setItem('s', '1'); } catch (e) { /* */ } };
  for (const [w, h] of [[320, 640], [390, 844]]) {
    const c2 = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }); const q = await c2.newPage(); q.on('pageerror', (e) => errs.push(e.message));
    await q.addInitScript(SEEN); await q.goto(testPage()); await q.waitForTimeout(300); await q.click('#cover'); await q.waitForTimeout(400); await q.click('#begin'); await q.waitForTimeout(1800);
    const slots = await q.evaluate(() => [...document.querySelectorAll('.slot')].filter((x) => x.querySelector('.tok')).map((x) => [x.dataset.r, x.dataset.c]));
    const left4 = [];
    for (const [r, c] of slots) {
      await q.click('.slot[data-r="' + r + '"][data-c="' + c + '"]'); await q.waitForTimeout(350);
      const t = await q.evaluate(() => { const e = document.getElementById('peek'); return e && !e.hidden ? e.innerText : ''; }); left4.push(...JPL(t));
      const pt = await q.evaluate(([r, c]) => { const e = document.querySelector('.slot[data-r="' + r + '"][data-c="' + c + '"]').getBoundingClientRect(); return { x: e.left + e.width / 2, y: e.bottom - 8 }; }, [r, c]); await q.mouse.click(pt.x, pt.y); await q.waitForTimeout(300);
    }
    ok(slots.length >= 4 && !left4.length, w + '×' + h + ' 4 仲間 ' + slots.length + ' 人の詳細に日本語が残らない ' + JSON.stringify(left4));
    await c2.close();
  }
  { const c3 = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }); const q = await c3.newPage(); q.on('pageerror', (e) => errs.push(e.message));
    await q.addInitScript(SEEN); await q.goto(testPage()); await q.waitForTimeout(500); await q.click('#cover').catch(() => {}); await q.waitForTimeout(300);
    await q.evaluate(() => { const R = window.__rb; R.beginExp('std', 1); const r = R.run; r.node = 19; r.dvc = 'x'; for (let k = 0; k < 3; k++) { const m = r.members.pop(); m.fate = 'fallen'; r.gone.push(m); } R.expEnd(true, []); }); await q.waitForTimeout(500);
    for (let k = 0; k < 4; k++) { await q.mouse.click(195, 170); await q.waitForTimeout(200); }
    const st = await q.evaluate(() => document.getElementById('stTxt').innerText);
    for (let k = 0; k < 4; k++) { await q.mouse.click(195, 170); await q.waitForTimeout(200); }
    await q.click('#stGo'); await q.waitForTimeout(600);
    const res = await q.evaluate(() => document.getElementById('runv').innerText);
    await q.evaluate(() => { const e = [...document.querySelectorAll('#runv button')].find((x) => /Choose a different squad/.test(x.textContent)); if (e) e.click(); }); await q.waitForTimeout(700);
    const sqs = await q.evaluate(() => document.getElementById('runv').innerText);
    ok(/they handed over/.test(st) && !jp.test(st) && !JPL(res).length && /Unlocked:/.test(res) && /Which squad/.test(sqs) && !JPL(sqs).length,
      '5 結末の名前の行・結果・隊選びに日本語が残らない ' + JSON.stringify({ st: st.replace(/\n/g, ' / '), res: JPL(res), sqs: JPL(sqs) }));
    await c3.close(); }
  ok(!errs.length, '6 ページのエラーなし（4・5） ' + errs.join(' / '));
  { const ss = ['4人で下る　突破 2回', '新しく下る　突破 3回・深さ2まで', '会話：速攻の隊で、一つ目の巨人を8ターン以内に倒す', '会話：堅守の隊で、鼻曲がりの書守を誰も倒れずに倒す', '深さ3で開く', '深さ1の会話', '「防」でダメージ-7。1回で使い切り', '「攻」でダメージ+7。1回で使い切り', 'ターン 1', 'チュートリアル　完'];
    const out = await p.evaluate((ss) => ss.map((x) => window.__rbI18n.tr(x)), ss);
    ok(out.every((x) => !jp.test(x)), '7 タイトル・物語の一覧・会話・チュートリアルの文が英語になる ' + JSON.stringify(out.filter((x) => jp.test(x)))); }
  await b.close(); console.log(fails ? '不合格 ' + fails + ' 件' : '全て合格'); process.exit(fails ? 1 : 0);
})();
