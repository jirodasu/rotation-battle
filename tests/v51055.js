// v5.10.55 チュートリアルを溜めに（2026-12-13 Jiro さん承認：気力の段を溜めの段に置き換える。流れの順番は変えない）
//  1 チュートリアルの流れ：「補助列と回復列にも仲間がいる」のあとに「「回さない」を選ぶと、溜めが1つたまる」（溜め1）→「回す」。
//    回したあと「攻撃列に入った瞬間に技が出る」→「溜めを使うと、入った仲間の一撃が強くなる」（溜めを1つ使った）。最後まで進める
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
        return { chg: window.__rbChg ? window.__rbChg() : null, pips: m ? m.querySelectorAll('i').length : 0, gz: chip ? !!chip.querySelector('.gz') : false, meter: !!document.querySelector('#board .tok .uchg'), front: Math.max(0, ...R.grid[0].map((u) => (u && u.chg) || 0)), ph: R.phase }; });
      steps.push([s.text, c]); looks.push(c);
    });
    const t = steps.map((x) => x[0]);
    const iBack = t.indexOf('補助列と回復列にも仲間がいる'), iChg = t.indexOf('「回さない」を選ぶと、灯の熱が攻撃列の仲間に移り、溜めが1つたまる（駒の印が増える）'), iRot = t.findIndex((x) => /^「回す」：並びが1段ずつずれる/.test(x));   // v5.10.64：文が変わり、後ろの列と溜めの間にキャラ紹介（6画面）、溜めと回すの間に「溜めは3つまで」が入った
    const iEnt = t.indexOf('攻撃列に入った瞬間に技が出る'), iUse = t.findIndex((x) => /の溜めは\d+つ。攻撃が\d+から\d+になる$/.test(x));
    ok(iBack >= 0 && iChg === iBack + 7 && iRot === iChg + 2, '1 「後ろの列」→キャラ紹介→「溜めがたまる」→「溜めは3つまで」→「回す」の順 ' + JSON.stringify(t.slice(iBack, iBack + 10)));
    ok(iChg >= 0 && steps[iChg][1].front === 1, '1 「溜めが1つたまる」のとき、攻撃列の仲間の溜めは1（v5.10.59：本人の溜め） ' + JSON.stringify(iChg >= 0 ? steps[iChg][1].front : null));
    ok(iEnt > iRot && iUse > iRot && steps[iUse][1].chg.chargeUsed >= 1, '1 回したあと、溜めた仲間が攻撃列に戻って溜めを使ったときに「〇〇の溜めはNつ。攻撃が…」（v5.10.64） ' + JSON.stringify(t.slice(iRot, iRot + 5)));
    ok(!t.some((x) => /気力/.test(x)), '2 チュートリアルの文に「気力」が出ない');
    ok(looks.every((c) => !c.gz) && looks.filter((c) => c.ph === 'choose').every((c) => c.pips <= 3 && !c.gz), '2 気力の●（ヘッダー・回すボタン）は出ない');
    ok(looks.some((c) => c.meter), '2 溜めた仲間の駒に溜めの点が出る（v5.10.59）');
    ok(!errs.length, '1・2 エラーなし ' + errs.join(' / '));
    await ctx.close(); }
  { const { ctx, p, errs } = await open(b, 'en');
    const t = []; await tutWalk(p, 'end', async (p, s) => { t.push(s.text); });
    ok(t.includes("Choose Hold: the flame's heat gives each ally in the Attack row 1 Charge (one more mark on the piece)") && t.some((x) => /^\w+ has \d+ Charge\. ATK goes from \d+ to \d+$/.test(x)), '3 英語版：溜めの文（たまる・戻って使う。v5.10.64 の文）が訳されて出る ' + JSON.stringify(t.filter((x) => /Charge/.test(x))));
    ok(!t.some((x) => /[ぁ-んァ-ン一-龥]/.test(x)), '3 英語版：日本語が残らない');
    ok(!errs.length, '3 エラーなし ' + errs.join(' / '));
    await ctx.close(); }
  await b.close();
  console.log(fail ? '不合格 ' + fail + ' 件' : '全て合格'); process.exit(fail ? 1 : 0);
})();
