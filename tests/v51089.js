// v5.10.89 深さ5「底の渦」：敵が力をためたターンの終わりに、隊列が逆に1つ回る（回復列→攻撃列、攻撃列→補助列、補助列→回復列）
// 合格の基準（測る前に決めたもの）：
//  1 深さ5は、どれかの隊で深さ4を踏破すると開く（深さ3だけでは開かない）。準備中ではない
//  2 深さ5の戦闘：敵が「ちからをためる」を使ったターンの終わりに、隊列が逆に1つ回る。ほかのターンは「回さない」なら並びは変わらない
//  3 渦はゲージを使わない。渦で攻撃列に入った仲間は「突入」扱いにならない
//  4 敵の予告（行動パターンの説明）に「ターンの終わりに渦」が出る。記録に渦の文が出る
//  5 深さ4の戦闘では、ためても隊列は回らない（今までどおり）
//  6 回復列にだれもいないときは、渦は空回りして並びは変わらない（攻撃列が空になって大技を2倍で受けることはない）
//  7 ページのエラーなし
const fs = require('fs'), path = require('path');
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
let s = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
s = s.replace('  function enterRun() {', "  window.__d5 = { open: (w) => xDepthOpen(5, { ach: { first: 1 }, won: w, bought: {}, spent: 0, pick: {} }), soon: () => !!XDEPTH.find((d) => d.d === 5).soon, rule: () => ruleShort({ rule: 'charge' }), async empty() { const g0 = grid.map((r) => r.slice()), nm = () => grid.map((r) => r.map((u) => (u ? u.name : '-')).join('/')); grid[2] = grid[2].map(() => null); renderBoard(); const b = nm(); await whirlParty(); const a = nm(); grid = g0; renderBoard(); return { b, a }; } };\n  function enterRun() {");
const base = testPage({ html: s, name: 't51089.html' });
const TIPS = JSON.stringify({ stars: 1, gauge: 1, bind: 1, entry: 1, charge: 1, pierce: 1, stamina: 1, trinity: 1, bench: 1, combo: 1, hmIntro: 1, whirl5: 1, einfo: 1, highhp: 1 });
const rows = (p) => p.evaluate(() => window.__rb.grid.map((r) => r.map((u) => (u ? u.name : '-')).join('/')));
async function battle(b, depth) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript((t) => { try { localStorage.setItem('rb-tips', t); localStorage.setItem('rb-swapdemo', '1'); localStorage.setItem('rb-story', '1'); } catch (e) { /* */ } }, TIPS);
  await p.goto(base + '?qa&ch=1&loc=2&foe=0&depth=' + depth); await p.waitForTimeout(1500);
  await p.click('#btnStart'); await p.waitForSelector('#btnStay:not([hidden])', { timeout: 60000 });
  const out = { turns: [], errs, rule: await p.evaluate(() => window.__d5.rule()), empty: depth === 5 ? await p.evaluate(() => window.__d5.empty()) : null };
  for (let i = 0; i < 6; i++) {
    const st = await p.evaluate(() => ({ ph: window.__rb.phase, act: window.__rb.actOf(window.__rb.enemy).rule, gauge: window.__rb.gauge }));
    if (st.ph !== 'choose') break;
    const before = await rows(p);
    await p.click('#btnStay');
    for (let k = 0; k < 80; k++) { await p.waitForTimeout(250); const ph = await p.evaluate(() => window.__rb.phase); if (ph === 'choose' || ph === 'over') break; }
    const after = await rows(p), ent = await p.evaluate(() => window.__rb.grid.flat().filter((u) => u && u.entered).length), g2 = await p.evaluate(() => window.__rb.gauge);
    out.turns.push({ act: st.act, before, after, ent, g1: st.gauge, g2 });
  }
  out.log = await p.evaluate(() => window.__rb.log.join('\n'));
  await ctx.close(); return out;
}
(async () => {
  const b = await launch();
  { const ctx = await b.newContext(); const p = await ctx.newPage(); await p.goto(base); await p.waitForTimeout(500);
    const r = await p.evaluate(() => ({ soon: window.__d5.soon(), d4: window.__d5.open({ 'std:4': 1 }), d4b: window.__d5.open({ 'fast:4': 1 }), d3: window.__d5.open({ 'std:3': 1 }) }));
    ok(!r.soon && r.d4 && r.d4b && !r.d3, '1 深さ5はどれかの隊で深さ4を踏破すると開く（準備中ではない） ' + JSON.stringify(r)); await ctx.close(); }
  const d5 = await battle(b, 5), d4 = await battle(b, 4);
  const rev = (bf, af) => af[0] === bf[2] && af[1] === bf[0] && af[2] === bf[1];
  const ch5 = d5.turns.filter((t) => t.act === 'charge'), other5 = d5.turns.filter((t) => t.act !== 'charge');
  // v5.10.91：このターンの技は actOf で見る（「飢えた」敵はHPが半分を切ると「ためる」を飛ばすので、技の順番だけで見ると落ちた）
  const emp = (t) => t.before[2] === '-/-';
  ok(ch5.filter((t) => !emp(t)).length > 0 && ch5.filter((t) => !emp(t)).every((t) => rev(t.before, t.after)), '2 深さ5：ためたターンの終わりに隊列が逆に回る ' + JSON.stringify(ch5.map((t) => [t.before, t.after])));
  ok(other5.length > 0 && other5.every((t) => t.before.join() === t.after.join() || t.after.some((x) => x === '-/-')), '2 深さ5：ほかのターンは「回さない」なら並びはそのまま ' + other5.map((t) => t.act).join(','));
  ok(ch5.every((t) => t.ent === 0 && t.g2 >= t.g1), '3 渦はゲージを使わず、突入扱いにならない ' + JSON.stringify(ch5.map((t) => [t.g1, t.g2, t.ent])));
  ok(/渦/.test(d5.rule) && /底の渦が巻きはじめた/.test(d5.log) && /隊列が逆に回った/.test(d5.log), '4 予告と記録に渦が出る：' + d5.rule);
  const ch4 = d4.turns.filter((t) => t.act === 'charge');
  ok(ch4.length > 0 && ch4.every((t) => t.before.join() === t.after.join()) && !/渦/.test(d4.rule) && !/渦/.test(d4.log), '5 深さ4ではためても回らない（今までどおり）');
  ok(d5.empty.b.join() === d5.empty.a.join() && /空回り/.test(d5.log) && ch5.filter(emp).every((t) => t.before.join() === t.after.join()) && d5.turns.every((t) => t.act !== 'charge' || !/^-\/-$/.test(t.after[0]) || t.before[0] === '-/-'), '6 回復列が空のときは空回り（攻撃列を空にしない） ' + ch5.filter(emp).length + '回／直接：' + JSON.stringify(d5.empty));
  ok(!d5.errs.length && !d4.errs.length, '7 ページのエラーなし ' + d5.errs.concat(d4.errs).join('/'));
  await b.close();
  console.log(fails ? '不合格 ' + fails : '全て合格'); process.exit(fails ? 1 : 0);
})();
