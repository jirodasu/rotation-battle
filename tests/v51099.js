// v5.10.99（指示書 2026-12-26「実プレイ検証の表示不具合修正」）
// 合格の基準（測る前に決めたもの）：
//  1 開始前の予告：同じ並びへ3回回して戻しても予告が同じ・前の戦闘の値（ターンなど）が残っていても1ターン目で計算する・1ターン目の実結果と不一致0件
//  2 回復の予告：回復が起きる全ターンで、HPが増える仲間が全員「名前 HP 前→後」で見えて、最終HPが実結果と不一致0件（回す・回さない）
//  3 狙いの文言：「攻撃列のHP最低」「攻撃列でHP最低の〇〇」。名前は、その列でHPがいちばん低い仲間と一致（攻撃列が空なら補助列）
//  4 説明文：報酬の一覧に「仲間」がない。呼び戻すは残る
//  5 320・375・390px で、予告の札の文字が切れない・はみ出さない。ページのエラーなし
const { launch, testPage, OUT } = require('./_env'), fs = require('fs'), path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
const DIR = path.join(OUT, 'v51099'); fs.mkdirSync(DIR, { recursive: true });
const TIPS = '{"stars":1,"gauge":1,"bind":1,"entry":1,"charge":1,"pierce":1,"stamina":1,"trinity":1,"bench":1,"combo":1,"hmIntro":1,"lamp":1,"rel":1,"stayed":1,"mid":1}';
const says = (p, id) => p.evaluate((id) => [...document.querySelectorAll('#' + id + ' .oc-r:not(.oc-pad)')].filter((e) => e.dataset.say).map((e) => e.dataset.say), id);
const closeTip = (p) => p.evaluate(() => { const t = document.getElementById('tip'); if (t && !t.hidden) document.getElementById('tipOk').click(); });
const settle = async (p) => { for (let i = 0; i < 400; i++) { const x = await p.evaluate(() => window.__rb.phase); if (x === 'choose' || x === 'over') return x; await p.waitForTimeout(40); } return '時間切れ'; };
const enter = (p, st, o) => p.evaluate(([st, o]) => { const R = window.__rb; let cur = 'start'; const path = []; for (let i = 1; i < st; i++) { cur = R.ROUTE.nodes[cur].next[0]; path.push(cur); } R.run.path = path; R.run.node = st - 1; R.run.relics = o.relics || []; R.run.choices = R.routeChoices(); R.expEnterT(R.run.choices.find((c) => c.type === 'battle'));
  const g = R.grid, us = o.lay.flat().filter(Boolean).map((k) => R.run.members.find((m) => m.name === k)); for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) { const k = o.lay[r][c]; g[r][c] = k ? us.find((u) => u.name === k) : null; }
  R.run.members.forEach((m) => { m.hp = Math.min(m.max, (o.hp && o.hp[m.name]) || m.max); }); if (o.pattern) R.enemy.pattern = o.pattern.map((a) => Object.assign({ glyph: '撃' }, a)); if (o.ehp) R.enemy.hp = R.enemy.max = o.ehp; R.render(); }, [st, o]);
const snapHp = (p) => p.evaluate(() => { const R = window.__rb; window.__us = R.units().map((x) => x.u); return Object.fromEntries(window.__us.map((u) => [u.name, u.hp])); });
const real = (p) => p.evaluate(() => ({ hp: Object.fromEntries(window.__us.map((u) => [u.name, Math.max(0, u.hp)])), foe: Math.max(0, window.__rb.enemy.hp) }));
// 札の読み上げ（見えている行ごと）と実結果。札に名前が無い仲間はHPが変わらないはず
function diff(s, before, af, over) {
  const bad = [], seen = {}; s.forEach((x) => { let m = /^敵 HP (\d+)から(\d+)/.exec(x); if (m) { if (+m[2] !== af.foe) bad.push(x + ' ≠ 敵' + af.foe); return; } m = /^(\S+) HP (\d+)から(\d+)/.exec(x); if (m) seen[m[1]] = +m[3]; });
  if (!over) Object.keys(before).forEach((n) => { const e = n in seen ? seen[n] : before[n]; if (e !== af.hp[n]) bad.push(n + ' 予告' + e + (n in seen ? '' : '（札に出ていない）') + ' 実際' + af.hp[n]); }); return bad;
}
const A = [['トワ', 'サギリ'], ['ネムリ', null], [null, 'オリ']], B = [['トワ', 'サギリ'], [null, null], ['ネムリ', 'オリ']], C = [['サギリ', null], ['オリ', 'ネムリ'], ['トワ', null]], D = [[null, null], ['ネムリ', 'オリ'], ['トワ', 'サギリ']];
(async () => {
  const b = await launch(), errs = [];
  const open = async (w, h) => { const c = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' }), p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); await p.addInitScript((t) => { ['rb-story', 'rb-story2', 'rb-swapdemo'].forEach((k) => localStorage.setItem(k, '1')); localStorage.setItem('rb-tips', t); window.__rbPhaseFree = true; window.__rbNoFoeIntro = true; }, TIPS);
    await p.goto(testPage({ name: 't51099.html' })); await p.waitForTimeout(400); await p.click('#cover'); await p.waitForTimeout(300); await p.click('#begin'); await p.waitForTimeout(500); return { c, p }; };
  const { c, p } = await open(390, 844);
  // 1 開始前
  let n1 = 0, bad1 = [];
  for (const [st, lay, relics] of [[3, A, []], [3, B, []], [3, C, ['stance', 'whet']], [2, B, ['veil', 'cup']], [5, C, []], [3, D, []], [6, A, ['shield', 'bell']]]) {
    await enter(p, st, { lay, relics, ehp: 300 }); await closeTip(p); const s0 = await says(p, 'ocStart');
    await p.evaluate(() => { window.__rb.setTurn(2); window.__rb.render(); }); const s1 = await says(p, 'ocStart'); await p.evaluate(() => { window.__rb.setTurn(1); });
    for (let i = 0; i < 3; i++) { await p.evaluate(() => document.getElementById('btnPrepRot').click()); await p.waitForTimeout(60); }
    const s2 = await says(p, 'ocStart'), tag = '地点' + st + ' ' + JSON.stringify(lay).replace(/"|null/g, '') + (relics.length ? ' ' + relics : '');
    ok(s0.length > 1 && s0.join() === s2.join(), '1 3回回して戻すと同じ予告 ' + tag + '：' + s0.join('／') + (s0.join() === s2.join() ? '' : ' → ' + s2.join('／')));
    ok(s0.join() === s1.join(), '1 ターンの値が残っていても1ターン目で計算 ' + tag + (s0.join() === s1.join() ? '' : ' → ' + s1.join('／')));
    const maybe = await p.evaluate(() => window.__rb.outlook(window.__rb.grid, true, false).o.maybe), bf = await snapHp(p); await p.evaluate(() => document.getElementById('btnStart').click()); const ph = await settle(p); if (!maybe) { n1++; const d = diff(s2, bf, await real(p), ph === 'over'); if (d.length) bad1.push(tag + ' ' + d.join('、')); }
  }
  ok(n1 >= 5 && !bad1.length, '1 開始前の予告と1ターン目の実結果：' + n1 + '件中 不一致' + bad1.length + ' ' + bad1.join(' | '));
  // 2 回復
  let n2 = 0, healT = 0, bad2 = [], name3 = 0, bad3 = [];
  const pat = [{ name: '突き', rule: 'lowhp', dmg: 6 }, { name: 'なぎ', rule: 'all', dmg: 4 }, { name: 'ため', rule: 'charge' }, { name: '大技', rule: 'highhp', dmg: 9 }, { name: '尾', rule: 'back', dmg: 5 }];
  for (const [lay, relics] of [[A, []], [B, ['cup']], [C, ['incense']], [B, ['incense', 'cup']]]) {
    await enter(p, 3, { lay, relics, ehp: 900, hp: { トワ: 21, サギリ: 17, ネムリ: 9, オリ: 8 }, pattern: pat }); await closeTip(p); await p.evaluate(() => document.getElementById('btnStart').click()); let ph = await settle(p);
    for (let t = 0; t < 7 && ph === 'choose'; t++) {
      await closeTip(p); const rot = t % 3 !== 1; await p.evaluate(() => window.__rb.units().forEach(({ u }) => { u.hp = Math.min(u.max, Math.max(u.hp, 8)); })); await p.evaluate(() => window.__rb.render());
      const s = await says(p, rot ? 'ocRot' : 'ocStay'), vis = await p.evaluate((id) => [...document.querySelectorAll('#' + id + ' .oc-h1')].every((e) => { const q = e.getBoundingClientRect(); return q.width > 10 && q.height > 8 && getComputedStyle(e).visibility === 'visible'; }), rot ? 'ocRot' : 'ocStay');
      const aim = await p.evaluate(() => { const R = window.__rb, a = R.actOf(R.enemy), fr = R.grid.findIndex((r) => r.some(Boolean)), L = R.grid[fr].filter(Boolean); return { rule: a.rule, txt: document.getElementById('ticket').dataset.why, small: (document.querySelector('#ticket .tq.now .t-aim') || {}).textContent, low: L.reduce((x, u) => (u.hp < x.hp ? u : x)).name, hi: L.reduce((x, u) => (u.hp > x.hp ? u : x)).name, row: ['攻撃列', '補助列', '回復列'][fr] }; });
      if (aim.rule === 'lowhp' || aim.rule === 'highhp') { name3++; const w = aim.rule === 'lowhp' ? '最低' : '最多', nm = aim.rule === 'lowhp' ? aim.low : aim.hi; if (!aim.txt.includes(aim.row + 'でHP' + w + 'の' + nm) || aim.small !== aim.row + 'のHP' + w) bad3.push(JSON.stringify(aim)); }
      const bf = await snapHp(p); await p.evaluate((r) => document.getElementById(r ? 'btnRotate' : 'btnStay').click(), rot); ph = await settle(p); n2++; if (s.some((x) => /回復/.test(x))) healT++;
      const d = diff(s, bf, await real(p), ph === 'over'); if (d.length || !vis) bad2.push((rot ? '回す ' : '回さない ') + s.join('／') + ' ⇒ ' + d.join('、') + (vis ? '' : ' 見えない'));
    }
  }
  ok(n2 >= 20 && healT >= 12 && !bad2.length, '2 予告の最終HPと実結果：' + n2 + 'ターン（回復あり' + healT + '）中 不一致' + bad2.length + ' ' + bad2.slice(0, 4).join(' | '));
  // 3 名前（隊全体の最低は攻撃列の外にいる場面・攻撃列が空の場面）
  for (const lay of [B, D]) { await enter(p, 3, { lay, hp: { トワ: 21, サギリ: 25, ネムリ: 9, オリ: 12 }, pattern: [pat[0]], ehp: 300 }); const t = await p.evaluate(() => document.getElementById('ticket').dataset.why + '｜' + document.querySelector('#ticket .t-aim').textContent), want = lay === B ? '攻撃列でHP最低のトワ' : '補助列でHP最低のネムリ'; name3++; if (!t.includes(want)) bad3.push(t); else console.log('      ' + t); }
  ok(name3 >= 8 && !bad3.length, '3 狙いの名前と範囲：' + name3 + '件中 不一致' + bad3.length + ' ' + bad3.slice(0, 3).join(' | '));
  // 4 文言
  const src = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'); ok(!/鍛錬・仲間）/.test(src) && /（レリック・技の強化・鍛錬）/.test(src) && /1人を呼び戻せる/.test(src), '4 報酬の一覧に「仲間」がない・呼び戻すの説明は残る');
  await c.close();
  // 5 画面
  for (const [w, h] of [[320, 568], [375, 667], [390, 844]]) {
    const { c, p } = await open(w, h); await enter(p, 3, { lay: B, ehp: 300, hp: { トワ: 21, サギリ: 17, ネムリ: 9, オリ: 8 }, pattern: [pat[1], pat[0], pat[2], pat[0]] }); await closeTip(p); await p.waitForTimeout(300); await p.screenshot({ path: path.join(DIR, 'prep' + w + '.png') });
    await p.evaluate(() => document.getElementById('btnStart').click()); await settle(p); await closeTip(p); await p.waitForTimeout(400); await p.screenshot({ path: path.join(DIR, 'choose' + w + '.png') });
    const cut = await p.evaluate(() => { const o = []; ['btnRotate', 'btnStay'].forEach((id) => { const B = document.getElementById(id).getBoundingClientRect(); document.querySelectorAll('#' + id + ' .oc-r:not(.oc-pad)').forEach((r) => { if (r.offsetParent === null) return; const q = r.getBoundingClientRect(); if (q.left < B.left - 1 || q.right > B.right + 1 || q.bottom > B.bottom + 1) o.push(id + ' ' + r.dataset.say); [...r.querySelectorAll('i,b')].forEach((e) => { if (e.offsetParent && getComputedStyle(e).overflow === 'hidden' && e.scrollWidth > e.clientWidth + 1) o.push(id + ' 切れ ' + e.textContent); }); }); }); document.querySelectorAll('#ticket .t-aim').forEach((e) => { if (e.scrollWidth > e.clientWidth + 1) o.push('狙い ' + e.textContent); }); const d = document.getElementById('dock').getBoundingClientRect(); if (d.bottom > innerHeight + 1) o.push('下の段 ' + d.bottom); return o; });
    ok(!cut.length, '5 ' + w + '×' + h + ' 切れ・はみ出しなし ' + cut.join('、')); await c.close();
  }
  ok(!errs.length, 'ページのエラーなし ' + errs.slice(0, 3).join(' / ')); await b.close(); console.log(fails ? '不合格 ' + fails : '全て合格'); process.exit(fails ? 1 : 0);
})();
