// v5.10.55 チュートリアルを溜めに（2026-12-13 Jiro さん承認：気力の段を溜めの段に置き換える。流れの順番は変えない）
//  1 チュートリアルの流れ：「後ろの列にも仲間がいる」のあとに「「回さない」を選ぶと、溜めが1つたまる」（溜め1）→「回す」。
//    回したあと「上の列に入った瞬間に技が出る」→「溜めを使うと、入った仲間の一撃が強くなる」（溜めを1つ使った）。最後まで進める
//  2 チュートリアルに気力の●は出ない（回すボタンの目盛り・ヘッダー）。攻撃列の左に溜めの目盛りが出る
//  3 英語版でも同じ文が訳されて出る
const { launch, testPage, tutWalk } = require('./_env');
let fail = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fail++; };
async function open(b, lang) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  if (lang) process.env.RB_LANG = lang;
  await p.goto(testPage(lang ? { name: 't51055' + lang + '.html' } : undefined)); delete process.env.RB_LANG; await p.waitForTimeout(300); await p.click('#cover'); await p.waitForTimeout(300);
  await p.evaluate(() => { const t = [...document.querySelectorAll('button')].find((x) => /チュートリアル|練習|Tutorial/i.test(x.textContent) && x.offsetParent); if (t) t.click(); });
  await p.waitForTimeout(800);
  return { ctx, p, errs };
}
(async () => {
  const b = await launch();
  { const { ctx, p, errs } = await open(b);
    const steps = [], looks = [];
    await tutWalk(p, 'end', async (p, s) => {
      const c = await p.evaluate(() => { const R = window.__rb, m = document.getElementById('rotMeter'), chip = document.getElementById('chipTurn');
        return { chg: window.__rbChg ? window.__rbChg() : null, pips: m ? m.querySelectorAll('i').length : 0, gz: chip ? !!chip.querySelector('.gz') : false, meter: !!document.querySelector('.rail.r0 .chg'), ph: R.phase }; });
      steps.push([s.text, c]); looks.push(c);
    });
    const t = steps.map((x) => x[0]);
    const iBack = t.indexOf('後ろの列にも仲間がいる'), iChg = t.indexOf('「回さない」を選ぶと、溜めが1つたまる'), iRot = t.findIndex((x) => /^「回す」で隊列を回す/.test(x));
    const iEnt = t.indexOf('上の列に入った瞬間に技が出る'), iUse = t.indexOf('溜めを使うと、入った仲間の一撃が強くなる');
    ok(iBack >= 0 && iChg === iBack + 1 && iRot === iChg + 1, '1 「後ろの列」→「溜めがたまる」→「回す」の順 ' + JSON.stringify(t.slice(iBack, iBack + 3)));
    ok(iChg >= 0 && steps[iChg][1].chg && steps[iChg][1].chg.charge === 1, '1 「溜めが1つたまる」のとき、溜めは1 ' + JSON.stringify(iChg >= 0 ? steps[iChg][1].chg : null));
    ok(iEnt > iRot && iUse === iEnt + 1 && steps[iUse][1].chg.chargeUsed === 1, '1 回したあと「入った瞬間に技」→「溜めを使い…強くなる」（溜めを1つ使った） ' + JSON.stringify(t.slice(iRot, iRot + 5)));
    ok(!t.some((x) => /気力/.test(x)), '2 チュートリアルの文に「気力」が出ない');
    ok(looks.every((c) => !c.gz) && looks.filter((c) => c.ph === 'choose').every((c) => c.pips <= 3 && !c.gz), '2 気力の●（ヘッダー・回すボタン）は出ない');
    ok(looks.some((c) => c.meter), '2 攻撃列の左に溜めの目盛りが出る');
    ok(!errs.length, '1・2 エラーなし ' + errs.join(' / '));
    await ctx.close(); }
  { const { ctx, p, errs } = await open(b, 'en');
    const t = []; await tutWalk(p, 'end', async (p, s) => { t.push(s.text); });
    ok(t.includes('Choose Hold to gain 1 Charge') && t.includes('Spending Charge powers up the entering ally's first strike'), '3 英語版：溜めの2つの文が訳されて出る ' + JSON.stringify(t.filter((x) => /Charge/.test(x))));
    ok(!t.some((x) => /[ぁ-んァ-ン一-龥]/.test(x)), '3 英語版：日本語が残らない');
    ok(!errs.length, '3 エラーなし ' + errs.join(' / '));
    await ctx.close(); }
  await b.close();
  console.log(fail ? '不合格 ' + fail + ' 件' : '全て合格'); process.exit(fail ? 1 : 0);
})();
