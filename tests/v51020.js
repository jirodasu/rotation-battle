// v5.10.20 図鑑・会話の待機アニメーションを滑らかに（2026-12-03 指示書 A1〜A3）
// 合格の基準（測る前に決めたもの）：
//  1 図鑑の詳細（仲間・敵）と会話の絵：待機の動き（部品の transform）が再生され、こまの間が補間される（キーフレームに steps が無い。こまとこまの中間の時刻で、行列が両こまの間の値になる）
//  2 全こまで同じ行列の部品には、待機の transform アニメを作らない
//  3 絵の差し替え（lab）と act は、今まで通り steps(1, end) の切り替え
//  4 図鑑の絵を押すと攻撃の動き（1回だけ）が再生され、終わると待機に戻る
//  5 動きを減らす設定では部品のアニメが無い（立ち姿のまま）
//  6 盤のキャラには部品の待機アニメを作らない
//  7 どれもページのエラーなし。図鑑の詳細を 320・375・390px で、こまの中間の時刻を3つ撮る（tests/out/v51020/）
const { launch, testPage } = require('./_env'); const path = require('path'); const fs = require('fs');
let ng = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) ng++; };
const DIR = path.join(__dirname, 'out', 'v51020'); fs.mkdirSync(DIR, { recursive: true });
const META = { runs: 3, clears: 1, ach: { first: 1 }, won: { 'std:1': 1 }, zk: { seen: { rat: 1, slime: 1, goblin: 1 }, kill: {}, talk: { 1: 1 } } };
// 絵の中の部品のアニメを調べる
const probe = (sel) => {
  const sv = document.querySelector(sel); if (!sv) return null;
  const gs = [...sv.querySelectorAll('g[data-m]')], out = { parts: gs.length, tr: 0, trSteps: 0, still: 0, stillAnim: 0, discrete: 0, discreteSteps: 0, mid: null, loop: 0, once: 0 };
  const M = window.MIMU_ART, C = M.chars[sv.dataset.mimu], A = M.rigs[C.rig].idle;
  gs.forEach((g) => {
    const m = A.m[g.dataset.m]; let still = !!m;
    if (m) for (let i = 1; i < A.n && still; i++) for (let j = 0; j < 6; j++) if (m[i * 6 + j] !== m[j]) { still = false; break; }
    if (still) out.still++;
    g.getAnimations().forEach((a) => {
      const kf = a.effect.getKeyframes(), t = a.effect.getTiming();
      if (t.iterations === Infinity) out.loop++; else out.once++;
      if (kf[0] && kf[0].transform !== undefined) { out.tr++; if (kf.some((k) => /steps/.test(k.easing))) out.trSteps++; if (still) out.stillAnim++; }
      else { out.discrete++; if (kf.every((k, i) => i === kf.length - 1 || /steps/.test(k.easing))) out.discreteSteps++; }
    });
    g.querySelectorAll('image').forEach((im) => im.getAnimations().forEach((a) => { out.discrete++; const kf = a.effect.getKeyframes(); if (kf.every((k, i) => i === kf.length - 1 || /steps/.test(k.easing))) out.discreteSteps++; }));
  });
  // こまの中間：一番大きく動く部品で、こま i と i+1 の中間の時刻の行列が、両こまの間にあるか
  let best = null, bd = 0;
  gs.forEach((g) => { const m = A.m[g.dataset.m]; if (!m) return; for (let i = 0; i + 1 < A.n; i++) { const d = Math.abs(m[i * 6 + 5] - m[i * 6 + 11]) + Math.abs(m[i * 6 + 4] - m[i * 6 + 10]); if (d > bd) { bd = d; best = { g, i, m }; } } });
  if (best) {
    const a = best.g.getAnimations().find((x) => x.effect.getKeyframes()[0].transform !== undefined && x.effect.getTiming().iterations === Infinity);
    if (a) {
      const dur = a.effect.getTiming().duration; a.pause(); a.currentTime = dur * (best.i + 0.5) / (A.n - 1);
      const tm = new DOMMatrix(getComputedStyle(best.g).transform), i = best.i, m = best.m;
      const lo = (j) => Math.min(m[i * 6 + j], m[i * 6 + 6 + j]) - 1e-3, hi = (j) => Math.max(m[i * 6 + j], m[i * 6 + 6 + j]) + 1e-3;
      const e = tm.e, f = tm.f, mid = (j) => (m[i * 6 + j] + m[i * 6 + 6 + j]) / 2;
      out.mid = { between: e >= lo(4) && e <= hi(4) && f >= lo(5) && f <= hi(5), notFrame: Math.abs(e - m[i * 6 + 4]) + Math.abs(f - m[i * 6 + 5]) > 1e-4 && Math.abs(e - m[i * 6 + 10]) + Math.abs(f - m[i * 6 + 11]) > 1e-4, near: Math.abs(e - mid(4)) + Math.abs(f - mid(5)) < (bd / 2 + 1e-3) };
      a.play();
    }
  }
  return out;
};
(async () => {
  const b = await launch();
  const page = async (w, h, rm) => {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, reducedMotion: rm ? 'reduce' : 'no-preference' });
    await ctx.addInitScript((m) => { try { localStorage.setItem('rb-story', '1'); localStorage.setItem('rb-exp', JSON.stringify(m)); } catch (e) { /* */ } }, META);
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(testPage()); await p.waitForTimeout(400); await p.click('#press').catch(() => {}); await p.waitForTimeout(1200);
    return { p, errs, ctx };
  };
  const openZk = async (p, tab) => {
    await p.click('#zukanBtn'); await p.waitForTimeout(300); await p.click(tab); await p.waitForTimeout(300);
    await p.click('#zkGrid .zk-card:not(.unk)'); await p.waitForTimeout(600);
  };
  const judge = (tag, r) => {
    ok(r && r.tr > 0 && r.loop > 0, tag + ' 1 待機の動きが再生される（transform ' + (r && r.tr) + ' 本）');
    ok(r && r.trSteps === 0 && r.mid && r.mid.between && r.mid.notFrame, tag + ' 1 こまの間を補間（steps ' + (r && r.trSteps) + '・中間 ' + JSON.stringify(r && r.mid) + '）');
    ok(r && r.stillAnim === 0, tag + ' 2 動かない部品はアニメなし（動かない部品 ' + (r && r.still) + '・そのアニメ ' + (r && r.stillAnim) + '）');
    ok(r && r.discrete === r.discreteSteps, tag + ' 3 絵の差し替え・act は steps のまま（' + (r && r.discreteSteps) + '／' + (r && r.discrete) + '）');
  };
  // 1〜4 図鑑（仲間・敵）
  for (const [tab, nm] of [['#zkT0', '図鑑・仲間'], ['#zkT1', '図鑑・敵']]) {
    const { p, errs, ctx } = await page(390, 844, false);
    await openZk(p, tab);
    judge(nm, await p.evaluate(probe, '#zkBig svg.mimu'));
    // 2 今の素材には「全こまで同じ」部品が絵の中に無いので、1つの部品の待機データを全こま同じにして作り直し、その部品だけアニメが無いことを確かめる（このページの中だけ）
    const syn = await p.evaluate(() => { const sv = document.querySelector('#zkBig svg.mimu'), M = window.MIMU_ART, C = M.chars[sv.dataset.mimu], A = M.rigs[C.rig].idle;
      const g = [...sv.querySelectorAll('g[data-m]')].find((x) => x.getAnimations().length && A.m[x.dataset.m]); if (!g) return null; const k = g.dataset.m, keep = A.m[k];
      A.m[k] = Array.from({ length: A.n * 6 }, (_, i) => keep[i % 6]); sv.removeAttribute('data-run'); const host = sv.parentNode, nx = sv.cloneNode(true); host.replaceChild(nx, sv);
      return new Promise((ok) => setTimeout(() => { const gg = nx.querySelector('g[data-m="' + k + '"]'), tr = gg.getAnimations().filter((a) => a.effect.getKeyframes()[0].transform !== undefined).length, others = [...nx.querySelectorAll('g[data-m]')].filter((x) => x !== gg && x.getAnimations().some((a) => a.effect.getKeyframes()[0].transform !== undefined)).length; A.m[k] = keep; ok({ k, tr, others }); }, 200)); });
    ok(syn && syn.tr === 0 && syn.others > 0, nm + ' 2 全こま同じにした部品だけ transform のアニメが無い ' + JSON.stringify(syn));
    await p.click('#zkBig'); await p.waitForTimeout(120);
    const atk = await p.evaluate(() => { const sv = document.querySelector('#zkBig svg.mimu'); let once = 0, loop = 0; sv.querySelectorAll('g[data-m]').forEach((g) => g.getAnimations().forEach((a) => (a.effect.getTiming().iterations === Infinity ? loop++ : once++))); return { once, loop }; });
    await p.waitForTimeout(2600);
    const back = await p.evaluate(() => { const sv = document.querySelector('#zkBig svg.mimu'); let once = 0, loop = 0; sv.querySelectorAll('g[data-m]').forEach((g) => g.getAnimations().forEach((a) => (a.effect.getTiming().iterations === Infinity ? loop++ : once++))); return { once, loop }; });
    ok(atk.once > 0 && atk.loop === 0 && back.loop > 0 && back.once === 0, nm + ' 4 絵を押すと攻撃の動き→待機に戻る（押した直後 ' + JSON.stringify(atk) + '・あと ' + JSON.stringify(back) + '）');
    ok(!errs.length, nm + ' 7 ページのエラーなし ' + errs.join(' / '));
    await ctx.close();
  }
  // 1〜3 会話
  {
    const { p, errs, ctx } = await page(390, 844, false);
    await p.click('#storyBtn'); await p.waitForTimeout(300); await p.click('#slList .sl-item[data-k="1"]'); await p.waitForTimeout(800);
    judge('会話', await p.evaluate(probe, '#talkView svg.mimu'));
    await p.screenshot({ path: path.join(DIR, 'talk_390.png') });
    ok(!errs.length, '会話 7 ページのエラーなし ' + errs.join(' / '));
    await ctx.close();
  }
  // 5 動きを減らす設定
  {
    const { p, errs, ctx } = await page(390, 844, true);
    await openZk(p, '#zkT0');
    const n = await p.evaluate(() => { const sv = document.querySelector('#zkBig svg.mimu'); let k = 0; sv.querySelectorAll('g[data-m], g[data-m] image').forEach((g) => { k += g.getAnimations().length; }); return k; });
    ok(n === 0, '5 動きを減らす設定：部品のアニメ ' + n + ' 本');
    ok(!errs.length, '5 ページのエラーなし ' + errs.join(' / '));
    await ctx.close();
  }
  // 6 盤
  {
    const { p, errs, ctx } = await page(390, 844, false);
    await p.evaluate(() => window.__rb.beginExp('std', 1)); await p.waitForTimeout(800);
    await p.evaluate(() => { const R = window.__rb; const c = R.run.choices.find((x) => x.type === 'battle'); R.run.enemy = R.expEnemy(c.step, null, 1); document.getElementById('runv').hidden = true; R.toPrepForTest(); });
    await p.waitForTimeout(800);
    const n = await p.evaluate(() => { let k = 0, s = 0; document.querySelectorAll('#board svg.mimu, #stage svg.mimu').forEach((sv) => { s++; sv.querySelectorAll('g[data-m]').forEach((g) => { k += g.getAnimations().filter((a) => a.effect.getTiming().iterations === Infinity).length; }); }); return { k, s }; });
    ok(n.s > 0 && n.k === 0, '6 盤のキャラに部品の待機アニメなし（絵 ' + n.s + '・アニメ ' + n.k + '）');
    ok(!errs.length, '6 ページのエラーなし ' + errs.join(' / '));
    await ctx.close();
  }
  // 7 継ぎ目の確認用の写真（こまの中間の時刻を3つ）
  for (const [w, h] of [[320, 568], [375, 667], [390, 844]]) {
    for (const [tab, nm] of [['#zkT0', 'ally'], ['#zkT1', 'foe']]) {
      const { p, ctx } = await page(w, h, false);
      await openZk(p, tab);
      for (const f of [0.18, 0.5, 0.78]) {
        await p.evaluate((f) => { const sv = document.querySelector('#zkBig svg.mimu'); sv.querySelectorAll('g[data-m], g[data-m] image').forEach((g) => g.getAnimations().forEach((a) => { a.pause(); a.currentTime = a.effect.getTiming().duration * f; })); }, f);
        await p.waitForTimeout(80);
        await p.locator('#zkBig').screenshot({ path: path.join(DIR, nm + '_' + w + '_' + Math.round(f * 100) + '.png') });
      }
      await ctx.close();
    }
  }
  await b.close(); console.log(ng ? '不合格 ' + ng + ' 件' : '全て合格'); process.exit(ng ? 1 : 0);
})();
