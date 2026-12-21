// v5.10.69：回復列の自分の回復は全員6／休息で倒れた仲間を呼び戻す（指示書 2026-12-20）
//  1 JOBS の rest は全員6（神官・僧侶の相方への回復 heal は 5・6 のまま）
//  2 倒れた仲間がいて空きマスがあるとき、休息に札（v5.10.73 から、この1枚だけ。以前は3つ目の札）「呼び戻す　名前」（HP 半分/最大）が出る。いなければ・空きがなければ出ない
//  3 呼び戻すと最大HPの50%（切り上げ）で戻り、強化（突入技・最大HP）はそのまま。倒れた記録（run.gone）から消え、休息1回で1人だけ（最後に倒れた人）
//  4 置く場所は回復列→補助列→攻撃列の順の空き。章の主は休息と同じく強くなる（休んだ回数+1）
//  5 保存して読み直しても、倒れた仲間を呼び戻せる。チュートリアルでは遠征（休息）がない。ページのエラーなし
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
(async () => {
  const b = await launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const url = testPage({ name: 't51069.html' });
  await p.goto(url); await p.waitForTimeout(400);
  await p.click('#cover'); await p.waitForTimeout(300); await p.click('#begin'); await p.waitForTimeout(800);
  for (let i = 0; i < 6 && !(await p.evaluate(() => !!(window.__rb.run && window.__rb.run.map))); i++) { await p.evaluate(() => { const c = document.querySelector('#rvCards .rv-card[data-i="0"], #rvCards .rv-cta'); if (c) c.click(); const g = document.getElementById('rvGo'); if (g) g.click(); }); await p.waitForTimeout(800); }
  const rest = await p.evaluate(() => [...document.scripts].map((s) => s.textContent).join('').match(/\{ id: '(\w+)', name: '[^']+', cls[^\n]*?heal: (\d+), rest: (\d+)/g));
  const rs = (rest || []).map((x) => x.match(/id: '(\w+)'.*heal: (\d+), rest: (\d+)/).slice(1));
  ok(rs.length === 7 && rs.every((x) => x[2] === '6') && rs.find((x) => x[0] === 'cleric')[1] === '5' && rs.find((x) => x[0] === 'monk')[1] === '6', '1 回復列の自分の回復は全員6、相方への回復は神官5・僧侶6 ' + JSON.stringify(rs));
  const cards = () => p.evaluate(() => [...document.querySelectorAll('#rvCards .rv-card')].map((c) => ({ i: c.dataset.i, t: c.innerText.replace(/\s+/g, ' ') })));
  // 倒れた仲間なし → 2枚
  await p.evaluate(() => window.__rb.expRestT({ step: 2 })); await p.waitForTimeout(500);
  let cs = await cards(); ok(cs.filter((c) => +c.i >= 0).length === 2 && !cs.some((c) => /呼び戻す/.test(c.t)), '2 倒れた仲間がいないときは2枚（呼び戻すは出ない） ' + JSON.stringify(cs.map((c) => c.t.slice(0, 14))));
  // 2人倒す（強化してから）。最後に倒れたのは2人目
  const pre = await p.evaluate(() => { const R = window.__rb.run, a = R.members[1], c = R.members[2];
    a.bonus.hp = (a.bonus.hp || 0) + 7; const amax = a.max;
    [a, c].forEach((m) => { m.hp = 0; m.fate = 'fallen'; m.lastWord = 'x'; R.gone.push(m); }); R.members = R.members.filter((m) => m !== a && m !== c);
    return { aName: a.name, cName: c.name, cMax: c.max, cEntry: JSON.stringify(c.entry), cBonus: JSON.stringify(c.bonus), amax, n: R.members.length, rests: R.chRests || 0, used: R.members.map((m) => [m.r, m.c]) }; });
  await p.evaluate(() => window.__rb.expRestT({ step: 2 })); await p.waitForTimeout(500);
  cs = await cards(); const rc = cs.find((c) => /呼び戻す/.test(c.t));
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT });
  ok(cs.filter((c) => +c.i >= 0).length === 1 && rc && rc.t.includes('呼び戻す ' + pre.cName) && rc.t.includes('HP ' + Math.ceil(pre.cMax / 2) + '/' + pre.cMax), '2 倒れた仲間がいて空きがあれば「呼び戻す　' + pre.cName + '」（HP ' + Math.ceil(pre.cMax / 2) + '/' + pre.cMax + '） ' + (rc ? rc.t.slice(0, 40) : 'なし'));
  await p.evaluate((i) => { document.querySelector('#rvCards .rv-card[data-i="' + i + '"]').click(); const g = document.getElementById('rvGo'); if (g && g.getBoundingClientRect().width) g.click(); }, rc ? rc.i : '2'); await p.waitForTimeout(700);
  const post = await p.evaluate((pre) => { const R = window.__rb.run, m = R.members.find((x) => x.name === pre.cName); return { found: !!m, hp: m && m.hp, max: m && m.max, entry: m && JSON.stringify(m.entry), bonus: m && JSON.stringify(m.bonus), fate: m && m.fate, n: R.members.length, goneF: R.gone.filter((x) => x.fate === 'fallen').map((x) => x.name), rests: R.chRests || 0 }; }, pre);
  ok(post.found && post.hp === Math.ceil(pre.cMax / 2) && post.max === pre.cMax && post.entry === pre.cEntry && post.bonus === pre.cBonus && !post.fate, '3 最大HPの50%（切り上げ）で戻り、強化・最大HPはそのまま ' + JSON.stringify({ hp: post.hp, max: post.max }));
  ok(post.n === pre.n + 1 && post.goneF.length === 1 && post.goneF[0] === pre.aName, '3 休息1回で1人だけ（最後に倒れた人）。倒れた記録から消える ' + JSON.stringify(post.goneF));
  ok(post.rests === pre.rests + 1, '4 章の主は休息と同じく強くなる（休んだ回数 ' + pre.rests + '→' + post.rests + '）');
  const pos = await p.evaluate((pre) => { window.__rb.runGridT(); const R = window.__rb.run, m = R.members.find((x) => x.name === pre.cName); return [m.r, m.c]; }, pre);
  const cols = await p.evaluate(() => window.__rb.cols || 2); let want = null; for (const r of [2, 1, 0]) for (let c = 0; c < cols; c++) if (!want && !pre.used.some((u) => u[0] === r && u[1] === c)) want = [r, c];
  ok(JSON.stringify(pos) === JSON.stringify(want), '4 置く場所は回復列→補助列→攻撃列の順の空き ' + JSON.stringify(pos) + ' 期待 ' + JSON.stringify(want));
  // 空きがないとき：3人＋倒れた1人のまま、4人目を足すと出ない
  // 保存して読み直す：倒れた記録（もう1人）が残っていて、呼び戻せる
  const saved = await p.evaluate(() => { const k = Object.keys(localStorage).find((x) => /exp/i.test(x) && /run|save/i.test(x)) || Object.keys(localStorage).find((x) => { try { return !!JSON.parse(localStorage.getItem(x)).run; } catch (e) { return false; } }); const o = k && JSON.parse(localStorage.getItem(k)); return { k, gone: o && o.run && o.run.gone ? o.run.gone.filter((x) => x.fate === 'fallen').map((x) => x.name) : null }; });
  ok(saved.gone && saved.gone.length === 1 && saved.gone[0] === pre.aName, '5 保存に倒れた仲間（' + pre.aName + '）が残る ' + JSON.stringify(saved));
  await p.goto(url); await p.waitForTimeout(500); await p.click('#cover').catch(() => {}); await p.waitForTimeout(300);
  const canResume = await p.evaluate(() => !document.getElementById('resume').hidden);
  if (canResume) { await p.click('#resume'); await p.waitForTimeout(800); }
  await p.evaluate(() => window.__rb.expRestT({ step: 3 })); await p.waitForTimeout(500);
  cs = await cards(); ok(canResume && cs.some((c) => c.t.includes('呼び戻す ' + pre.aName)), '5 続きから再開しても呼び戻せる（' + pre.aName + '） ' + JSON.stringify(cs.map((c) => c.t.slice(0, 14))));
  // 空きがないとき
  const noRoom = await p.evaluate(() => { const R = window.__rb.run; while (R.members.length < window.__rb.EXP.party.length) { const m = JSON.parse(JSON.stringify(R.members[0])); m.uid = 'x' + R.members.length; m.name = 'テスト' + R.members.length; R.members.push(m); } return R.members.length; });
  await p.evaluate(() => window.__rb.expRestT({ step: 3 })); await p.waitForTimeout(500);
  cs = await cards(); ok(!cs.some((c) => /呼び戻す/.test(c.t)), '2 空きマスがないときは出ない（' + noRoom + '人） ');
  // チュートリアル：遠征がない
  await p.goto(url); await p.waitForTimeout(400); await p.click('#cover'); await p.waitForTimeout(300); await p.click('#beginTut'); await p.waitForTimeout(1200);
  ok(await p.evaluate(() => !window.__rb.run || !window.__rb.run.map), '5 チュートリアルは遠征（地図・休息）なし');
  // 英語
  ok(!errs.length, '5 ページのエラーなし ' + errs.join(' / '));
  await b.close(); console.log(fails ? '不合格 ' + fails + ' 件' : '全て合格'); process.exit(fails ? 1 : 0);
})();
