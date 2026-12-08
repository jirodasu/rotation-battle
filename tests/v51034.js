// v5.10.34 英語のとき、戦闘のヒント（初めて出会う仕掛けの説明）に日本語が残らない
//  1 ヒントの全種類（★3・一巡りの灯・灯・気力・縛り・留守番 ほか）を、遠征と遠征でない場合・倒れてよい人数0／1で表示し、題と本文に日本語が無い
//  2 数字が訳に入る（気力2・毎ターン1・最大3、出撃4人、ターン数）
//  3 ページのエラーなし
process.env.RB_LANG = 'en';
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
      const enemy = { allowFallen: v.f, par: v.par }, EXP = { rot: { cost: 2, gain: 1, cap: 3 } }, RUN = { sortie: 4 }, EXPM = () => v.ex;   // eslint-disable-line no-unused-vars
      const TIPS = eval('(()=>{' + block.replace('const TIPS', 'var TIPS') + ';return TIPS;})()');
      for (const k in TIPS) { const [t, bo] = TIPS[k](); out.push([k, t, bo]); } }
    return out; }, block);
  const jp = /[぀-ヿ一-鿿]/, left = [], got = {};
  for (const [k, t, bo] of list) {
    await p.evaluate(([t, bo]) => { document.getElementById('tipT').textContent = t; document.getElementById('tipB').innerHTML = bo; }, [t, bo]); await p.waitForTimeout(60);
    const o = await p.evaluate(() => [document.getElementById('tipT').textContent, document.getElementById('tipB').textContent]);
    got[k] = o[1]; if (jp.test(o[0]) || jp.test(o[1])) left.push(k + '：' + o[1].slice(0, 30));
  }
  ok(list.length >= 30 && !left.length, '1 ヒント ' + list.length + ' 件に日本語が残らない ' + JSON.stringify(left));
  ok(/costs 2 Spirit/.test(got.gauge) && /gain 1 Spirit/.test(got.gauge) && /max 3/.test(got.gauge) && /Up to 4 allies/.test(got.bench) && /within 6 turns/.test(got.stars), '2 数字が訳に入る ' + JSON.stringify([got.gauge, got.bench, got.stars]));
  ok(!errs.length, '3 ページのエラーなし ' + errs.join(' / '));
  await b.close(); console.log(fails ? '不合格 ' + fails + ' 件' : '全て合格'); process.exit(fails ? 1 : 0);
})();
