// 報酬の「呼び戻す」（v5.10.96。前は「入れ替え」「補充」で知らない仲間が加わっていた）：倒れた仲間がいるときだけ出て、最後に倒れた本人が最大HPの半分で戻る。
// 4人そろっているときは出ない。
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
(async () => {
  const b = await launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('rb-tips', '{"stars":1,"gauge":1,"bind":1,"entry":1,"charge":1,"pierce":1,"stamina":1,"combo":1,"hmIntro":1}'); localStorage.setItem('rb-swapdemo', '1'); } catch (e) {} });
  await p.goto(testPage()); await p.waitForTimeout(400); await p.click('#cover'); await p.waitForTimeout(300);
  await p.click('#begin'); await p.waitForTimeout(600);
  const cardsOf = () => p.evaluate(() => [...document.querySelectorAll('#rvCards .rv-card')].map((c) => c.querySelector('b').textContent.replace(/\s+/g, ' ').trim()));
  // 4人そろっている
  await p.evaluate(() => { const R = window.__rb; document.getElementById('runv').hidden = true; R.run.enemy = R.expEnemy(1, null, 0); R.toPrepForTest(); R.expReward([]); }); await p.waitForTimeout(250);
  const c1 = await cardsOf(); ok(c1.length === 4 && !c1.some((t) => /入れ替え|補充|呼び戻す/.test(t)) && c1.some((t) => /大きな鍛錬/.test(t)), '4人のとき：「呼び戻す」「入れ替え」「補充」は出ない ' + JSON.stringify(c1));
  // 1人欠けた（帰らなかった）
  const before = await p.evaluate(() => { const R = window.__rb, run = R.run, out = run.members.pop(); out.fate = 'fallen'; out.hp = 0; out.up = { heal: 8 }; run.gone.push(out); return { n: run.members.length, gone: run.gone.length, out: out.uid, pos: [out.r, out.c] }; });
  await p.evaluate(() => window.__rb.expReward([])); await p.waitForTimeout(250);
  const c2 = await cardsOf();
  ok(c2.length === 4 && c2.filter((t) => /呼び戻す/.test(t)).length === 1 && !c2.some((t) => /入れ替え|補充/.test(t)), '欠けたとき：「呼び戻す」が1枚出る ' + JSON.stringify(c2));
  const i = c2.findIndex((t) => /呼び戻す/.test(t));
  await p.click('#rvCards .rv-card[data-i="' + i + '"]'); await p.waitForTimeout(150);
  if (await p.$('#rvGo')) await p.click('#rvGo').catch(() => {});
  await p.waitForTimeout(500);
  const after = await p.evaluate(() => { const run = window.__rb.run; return { n: run.members.length, same: run.members.map((m) => [m.uid, m.hp, m.max, JSON.stringify(m.up || {}), m.fate || '']), ev: run.events.slice(-1)[0], gone: run.gone.length, title: document.getElementById('rvTitle') ? document.getElementById('rvTitle').textContent : '' }; });
  const bk = after.same.find((m) => m[0] === before.out); ok(after.n === 4 && after.gone === before.gone - 1 && bk && bk[1] === Math.ceil(bk[2] / 2) && bk[3] === '{"heal":8}' && !bk[4] && /灯のそばに戻ってきた$/.test(after.ev), '選ぶと、倒れた本人が最大HPの半分・強化そのままで戻る ' + JSON.stringify({ before, after }));
  // 次の戦闘の盤に4人とも並ぶ（戻った仲間は空いたマスへ）
  const bi = await p.evaluate(() => window.__rb.run.choices.findIndex((x) => x.type === 'battle'));
  await p.click('#rvCards .rv-card[data-i="' + bi + '"]'); await p.click('#rvGo').catch(() => {}); await p.waitForTimeout(700);
  const onBoard = await p.evaluate(() => { const g = window.__rb.grid, ids = []; g.forEach((row) => row.forEach((u) => { if (u) ids.push(u.uid); })); return { n: ids.length, all: window.__rb.run.members.every((m) => ids.includes(m.uid)) }; });
  ok(onBoard.n === 4 && onBoard.all, '次の戦闘で4人とも盤に並ぶ ' + JSON.stringify(onBoard));
  const e = await p.evaluate(() => { const R = window.__rb; R.run.node = 9; R.expEnd(true, []); const m = JSON.parse(localStorage.getItem('rb-exp')); return { nofall: !!(m.ach || {}).nofall, fal: m.hist[0].fal }; });
  ok(!e.nofall && e.fal === 1, '報酬で呼び戻しても「誰も欠けず」は取れない（倒れた人数1） ' + JSON.stringify(e));
  ok(!errs.length, 'ページのエラーなし ' + JSON.stringify(errs));
  await b.close();
  console.log(fails ? '不合格 ' + fails : '全て合格'); process.exit(fails ? 1 : 0);
})();
