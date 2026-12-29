// 遠征の「隊・深さ・実績・解禁」（v5.2.0〜。v6.0.0 で、深さを選ぶ遠征から、深さ1〜5を続けて潜る遠征に書き直した）。
// 合格の基準：
//  1. 何も開いていない新規のプレイヤーは、準備画面なしでそのまま始まる（標準の隊・深さ1）
//  2. 前の版で踏破した記録（clears≥1・best≥6）では、速攻・堅守が開いたまま。双魔は未解禁で押せない
//  3. 出発の準備は隊の4枚だけ。隊を選ぶと、深さを選ばずに始まる（職業の並びが隊と同じ・深さ1）
//  4. 亜種：深さ1は出ない。深さ2は半分ほど。深さ3から5は（主を除き）全部。2つ重ねは深さ4から
//  5. 遠征の表示に深さ・隊が出る（標準の深さ1は何も足さない）。表紙には「深さNまで」が出る（踏破した人）
//  6. 踏破の結果：新しく満たした実績と、開いた隊が出る。同じ実績は2度出ない。記録は rb-exp に残り、旧モードの rb-meta は触らない
//  7. 勲章の使い道はなくなった（開くのは越えた深さだけ）
//  8. 三位一体（しくみは残っている）に勝っても、実績は出ない
//  9. 隊・深さの無い古い run でも敵が作れる
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
const sleep = (p, ms) => p.waitForTimeout(ms);
const TIPS = '{"stars":1,"gauge":1,"bind":1,"entry":1,"charge":1,"pierce":1,"stamina":1,"trinity":1,"bench":1,"combo":1,"hmIntro":1}';
async function open(b, meta, w, h) {
  const ctx = await b.newContext({ viewport: { width: w || 393, height: h || 759 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  const p = await ctx.newPage(); p.__errs = []; p.on('pageerror', (e) => p.__errs.push(e.message));
  await p.addInitScript(([t, m]) => { try { localStorage.setItem('rb-tips', t); localStorage.setItem('rb-swapdemo', '1'); if (m && !sessionStorage.getItem('seeded')) { localStorage.setItem('rb-exp', m); sessionStorage.setItem('seeded', '1'); } } catch (e) { /* */ } }, [TIPS, meta ? JSON.stringify(meta) : null]);
  await p.goto(testPage()); await sleep(p, 300); await p.click('#cover').catch(() => {}); await sleep(p, 400);
  return { ctx, p };
}
const cards = (p) => p.evaluate(() => [...document.querySelectorAll('#rvCards .rv-card')].map((c) => ({ t: c.querySelector('b').textContent, off: c.disabled, txt: c.textContent })));
const title = (p) => p.evaluate(() => document.getElementById('rvTitle').textContent);
(async () => {
  const b = await launch();
  { const { ctx, p } = await open(b, null);
    await p.click('#begin'); await sleep(p, 600);
    const s = await p.evaluate(() => ({ sq: window.__rb.run.sq, d: window.__rb.run.depth, t: document.getElementById('rvTitle').textContent, small: document.getElementById('rvSmall').textContent }));
    ok(s.sq === 'std' && s.d === 1 && /進む|主|最後/.test(s.t), '1 新規は準備画面なしでそのまま始まる ' + JSON.stringify(s));
    ok(!/深さ|（/.test(s.small), '5 標準・深さ1では、遠征の表示に深さ・隊を足さない ' + s.small);
    const v = await p.evaluate(() => { const R = window.__rb, o = {}; for (let k = 0; k < 40; k++) { const m = R.expFill(); Object.keys(m).forEach((id) => { if (m[id].foe === undefined || R.expIsChief(R.ROUTE.nodes[id].step)) return; const d = R.dvDT(R.ROUTE.nodes[id].step), a = o[d] = o[d] || [0, 0, 0]; a[0]++; if (m[id].variant) a[1]++; if (/\+/.test(m[id].variant || '')) a[2]++; }); } return Object.keys(o).map((d) => [o[d][0], o[d][1] / o[d][0], o[d][2] / o[d][0]]); });
    ok(v.length === 5 && v[0][1] === 0 && v[1][1] > 0.35 && v[1][1] < 0.65 && v[2][1] === 1 && v[3][1] === 1 && v[4][1] === 1, '4 亜種の割合 深さ1〜5 ' + v.map((x) => Math.round(x[1] * 100) + '%').join('/'));
    ok(v[1][2] === 0 && v[2][2] === 0 && v[3][2] > 0.2 && v[3][2] < 0.5 && v[4][2] > 0.55 && v[4][2] < 0.85, '4 2つ重ねの割合 深さ1〜5 ' + v.map((x) => Math.round(x[2] * 100) + '%').join('/'));
    ok(!p.__errs.length, 'エラーなし ' + p.__errs.join('/')); await ctx.close(); }
  { const { ctx, p } = await open(b, { runs: 20, clears: 16, best: 10 });
    ok(/突破 16回$/.test(await p.evaluate(() => document.getElementById('beginSub').textContent)), '5 表紙：前の版の記録だけでは「深さNまで」を足さない');
    await p.click('#begin'); await sleep(p, 600);
    const c1 = await cards(p);
    ok(await title(p) === 'どの隊で下る？' && c1.length === 4, '3 出発の準備は隊の4枚 ' + c1.map((c) => c.t).join('/'));
    ok(!c1[0].off && !c1[1].off && !c1[2].off && c1[3].off, '2 標準・速攻・堅守が開いていて、双魔は未解禁で押せない ' + c1.map((c) => c.off).join('/'));
    ok(!/勲章/.test(await p.evaluate(() => document.getElementById('runv').innerText)), '7 勲章は出ない');
    await p.click('#rvCards .rv-card:nth-child(4)', { force: true }).catch(() => {}); await sleep(p, 200);
    ok(await title(p) === 'どの隊で下る？', '3 未解禁の札を押しても進まない');
    await p.click('#rvCards .rv-card:nth-child(3)'); await sleep(p, 700);
    const s = await p.evaluate(() => { const r = window.__rb.run; return { sq: r.sq, d: r.depth, jobs: r.members.map((m) => m.job).join(',') }; });
    ok(s.sq === 'guard' && s.d === 1 && s.jobs === 'knight,knight,witch,monk', '3 選んだ隊で、深さ1から始まる ' + JSON.stringify(s));
    const sm = await p.evaluate(() => { const R = window.__rb, r = R.run; r.node = 4; r.depth = 2; R.battleIdx = 0; return R.xTagT(); }); ok(sm === '（深さ2・堅守）', '5 遠征の表示に「深さ2・堅守」が出る ' + sm);
    ok(!p.__errs.length, 'エラーなし ' + p.__errs.join('/')); await ctx.close(); }
  { const { ctx, p } = await open(b, null);
    await p.evaluate(() => localStorage.setItem('rb-meta', '{"runs":9}'));
    await p.click('#begin'); await sleep(p, 600);
    await p.evaluate(() => window.__rb.expEnd(true, [])); await sleep(p, 500);
    const ev = await p.evaluate(() => document.getElementById('rvEvents').innerText);
    ok(['書庫を抜けて', '影を抜けて', '礼拝堂を抜けて', '初めての突破', '誰も欠けず'].every((t) => ev.includes('「' + t + '」')) && /速攻の隊・堅守の隊・双魔の隊/.test(ev), '6 新しく満たした実績と、開いた隊が結果に出る ' + ev.replace(/\s+/g, ' '));
    const m = await p.evaluate(() => JSON.parse(localStorage.getItem('rb-exp')));
    ok(m.ach.first && m.ach.mid && m.ach.d3 && m.ach.d4 && m.ach.nofall && m.deep.std === 5 && m.clears === 1 && m.hist[0].sq === 'std', '6 記録が rb-exp に残る ' + JSON.stringify([m.ach, m.deep]));
    ok(await p.evaluate(() => localStorage.getItem('rb-meta')) === '{"runs":9}', '6 旧モードの記録（rb-meta）は触らない');
    ok(/突破 1回・深さ5まで/.test(await p.evaluate(() => document.getElementById('beginSub').textContent)), '5 表紙の突破回数が更新される');
    const cs = await cards(p); ok(cs.length === 1 && cs[0].t === 'もう一度、環廊へ', '6 結果の札は「もう一度、環廊へ」');
    await p.click('.rv-aux'); await sleep(p, 400); ok(await title(p) === 'どの隊で下る？' && (await cards(p)).every((c) => !c.off), '6 「隊を選び直す」で出発の準備へ。4つとも開いている');
    await p.click('#rvCards .rv-card:nth-child(1)'); await sleep(p, 600);
    await p.evaluate(() => window.__rb.expEnd(true, [])); await sleep(p, 500);
    ok(!/実績 「|勲章/.test(await p.evaluate(() => document.getElementById('rvEvents').innerText)), '6 同じ実績は2度出ない');
    ok(!p.__errs.length, 'エラーなし ' + p.__errs.join('/')); await ctx.close(); }
  { const { ctx, p } = await open(b, null);
    await p.click('#begin'); await sleep(p, 600);
    await p.evaluate(() => { const R = window.__rb; R.run.enemy = R.expEnemy(5, null, 'trinity'); R.expAfterBattle(true); });
    ok(await p.evaluate(() => window.__rb.run.triWon === true), '8 三位一体に勝つと記録される');
    await p.evaluate(() => window.__rb.expEnd(false, [])); await sleep(p, 500);
    ok(!/「三位一体を討つ」/.test(await p.evaluate(() => document.getElementById('rvEvents').innerText)), '8 実績「三位一体を討つ」は出ない（一覧から外した）');
    await p.evaluate(() => { const R = window.__rb; delete R.run.sq; delete R.run.depth; });
    const t = await p.evaluate(() => { try { return window.__rb.expEnemy(1, null, 0).name; } catch (e) { return 'ERR ' + e.message; } });
    ok(!/ERR/.test(t), '9 隊・深さの無い古い run でも敵が作れる ' + t);
    ok(!p.__errs.length, 'エラーなし ' + p.__errs.join('/')); await ctx.close(); }
  await b.close();
  console.log(fails ? '不合格 ' + fails + ' 件' : '全て合格'); process.exit(fails ? 1 : 0);
})();
