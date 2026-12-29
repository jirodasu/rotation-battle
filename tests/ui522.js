// v5.2.2 UIチェック 1・2 の修正。
// 合格の基準（測る前に決めたもの）：
//  1a. 遠征の戦闘中に「★3を目指そう」の案内は出ない。遠征の目標（地点10の主を倒し、最初の灯へ）は、最初の地図に出る。2つ目以降の地図には出ない
//  1b. 戦闘中の案内（はじめての仕掛け）は、盤（仲間の列）と予告札に重ならない（393×759・375×667・320×568・430×932）。画面からもはみ出さない
//  2.  遊ぶ人に見える文言に「本番モード」「編成タイム」「OK」が無い。表紙は「環廊へ」、編成は「陣立て」、案内のボタンは「わかった」
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
(async () => {
  const b = await launch();
  for (const [w, h] of [[393, 759], [375, 667], [320, 568], [430, 932]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('rb-swapdemo', '1'); } catch (e) { /* */ } });
    await p.goto(testPage()); await p.waitForTimeout(300); await p.click('#cover'); await p.waitForTimeout(400);
    const cover = await p.evaluate(() => document.getElementById('cover').innerText);
    ok(/環廊へ/.test(cover) && !/本番モード/.test(cover), w + '×' + h + ' 表紙は「環廊へ」（本番モードの文字なし）');
    await p.click('#begin'); await p.waitForTimeout(600);
    const sub = await p.evaluate(() => document.getElementById('rvSub').textContent);
    ok(/目標：地点20の主を倒し、底に眠る「最初の灯」へ/.test(sub),   // v5.5.9：冒頭の物語に合わせた言い回し
       '1a 最初の地図に遠征の目標が出る：' + sub);
    await p.click('#rvCards .rv-card[data-i="0"], #rvCards .rv-cta'); await p.waitForTimeout(200);
    if (await p.evaluate(() => !!document.getElementById('rvGo') && !document.getElementById('runv').hidden)) await p.click('#rvGo');
    await p.waitForTimeout(1300);
    const prep = await p.evaluate(() => document.getElementById('book').innerText);
    ok(!/タップ→タップ/.test(prep) && !/編成タイム/.test(prep), '2 陣立ての帯は出さない（v5.10.58：入れ替え方は、はじめての仕掛けの説明で教える） ' + prep.replace(/\s+/g, ' ').slice(0, 40));
    await p.click('#btnStart');
    const seen = [], bad = [];
    for (let k = 0; k < 160 && seen.length < 3; k++) {
      if (await p.evaluate(() => !document.getElementById('tip').hidden)) await p.waitForTimeout(600);   // 出てくる動きが終わってから測る
      const s = await p.evaluate(() => { const t = document.getElementById('tip'); if (t.hidden) return null; const R = (e) => e.getBoundingClientRect(), r = R(t);
        const ov = (e) => { const a = R(e); return a.width > 0 && Math.min(r.bottom, a.bottom) - Math.max(r.top, a.top) > 1 && Math.min(r.right, a.right) - Math.max(r.left, a.left) > 1; };
        // v6.0.0：説明の札は、仲間の盤を隠さないよう盤の下へ（入らない高さなら、画面の下の端に寄せる）。以前は → v5.10.58：説明は画面の真ん中に1枚（後ろは暗くなり押せない）。盤や予告札に重なってよい。真ん中にあるか（上の安全域で下げたときを除く）
        return { k: t.dataset.k, mid: r.top >= document.getElementById('board').getBoundingClientRect().bottom - 1 || r.bottom >= innerHeight - 31, out: r.top < -1 || r.bottom > innerHeight + 1, btn: document.getElementById('tipOk').textContent }; });
      if (s) { seen.push(s.k); if (!s.mid || s.out || s.k === 'stars' || s.btn !== 'わかった') bad.push(s); await p.click('#tipOk'); await p.waitForTimeout(150); }
      else {
        // v5.3.7：案内は、ダメージの数字が消えてから出る。選ぶ場面になったら少し待ってから押す
        if (await p.evaluate(() => window.__rb.phase === 'choose' && !document.getElementById('btnStay').disabled)) { await p.waitForTimeout(1700); if (await p.evaluate(() => document.getElementById('tip').hidden)) await p.click('#btnStay').catch(() => {}); }
        await p.waitForTimeout(200);
      }
      if (await p.evaluate(() => !document.getElementById('result').hidden)) break;
    }
    ok(seen.length >= 1 && !seen.includes('stars'), '1a 戦闘中に「★3を目指そう」は出ない（出た案内：' + seen.join('・') + '）');
    ok(!bad.length, '1b 案内は盤（仲間）の下に出て、はみ出さない。ボタンは「わかった」 ' + JSON.stringify(bad));
    // 2つ目の地図には目標を出さない
    await p.evaluate(() => { const R = window.__rb; document.getElementById('result').hidden = true; R.run.node = 1; R.run.choices = R.routeChoices(); R.expShowMap([]); }); await p.waitForTimeout(400);
    ok(!/目標：/.test(await p.evaluate(() => document.getElementById('rvSub').textContent)), '1a 2つ目以降の地図には目標を出さない');
    ok(!errs.length, 'ページのエラーなし ' + errs.join('/'));
    await ctx.close();
  }
  // v5.2.3 → v5.3.0：仲間紹介は1枚「4人の仲間」に。盤全体を光らせ、解説の枠がその光に重ならない
  for (const [w, h] of [[393, 759], [320, 568]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(testPage({ bandTap: true, name: 'ui522_tap.html' })); await p.waitForTimeout(300); await p.click('#cover'); await p.waitForTimeout(400); await p.click('#beginTut'); await p.waitForTimeout(1500);   // v5.10.37：タップで進める
    const got = [];
    for (let i = 0; i < 160 && got.length < 8; i++) {   // v5.10.64：前に目的とクリアの6画面（光らせる所なし）が入った   // v5.10.36：見出しは自動で次へ進む。最初は勝ち方→上の列
      const g = await p.evaluate(() => { const R = (e) => e.getBoundingClientRect(), co = document.getElementById('coach'); if (co.hidden) return null; const c = R(co), s = document.getElementById('spot'), sp = s.hidden ? null : R(s);
        return { t: document.getElementById('coTitle').textContent, spot: !!sp, ov: sp ? Math.max(0, Math.min(c.bottom, sp.bottom) - Math.max(c.top, sp.top)) * Math.max(0, Math.min(c.right, sp.right) - Math.max(c.left, sp.left)) : 0 }; });
      if (g && (!got.length || got[got.length - 1].t !== g.t)) { got.push(g); await p.waitForTimeout(400); await p.mouse.click(5, 5); }
      await p.waitForTimeout(150);
    }
    const g2 = got.slice(6); ok(got.length === 8 && got.slice(0, 6).every((g) => !g.spot) && g2[0].t === '敵のHPを0にすれば、この戦闘は勝ち' && g2.every((g) => g.spot && g.ov === 0) && g2[1].t === '攻撃列の仲間が、敵を攻撃する', w + '×' + h + ' チュートリアル：勝ち方→上の列（光っている所を隠さない） ' + JSON.stringify(g2.map((g) => g.t + ' ' + Math.round(g.ov))));
    ok(!errs.length, 'ページのエラーなし ' + errs.join('/'));
    await ctx.close();
  }
  await b.close();
  console.log(fails ? '不合格 ' + fails + ' 件' : '全て合格'); process.exit(fails ? 1 : 0);
})();
