// v5.10.57 溜めの作り直し（回された仲間の最初の一撃 ×(1+0.25×溜め)・補助は足す前）と、予告の穴の修正（指示書 2026-12-14 A1〜A4）
//  1 溜め：回した仲間の最初の一撃だけが強くなる（突入技の数は変わらない）。予告の敵HPと実際が一致（溜め1〜3）。予告の行は「一撃+25%」
//  2 A1 回復列の回復：予告の仲間の行の「→後」と、ターン後の実際のHPが一致（回復が入る場面を含む）。回復だけの仲間も行に出る（「無傷」ではなく HP 前→後）
//  3 A2 いちばん前の列が1人で、ランダムの技（7×2）：「運しだい」ではなく HP10→0・倒れる、と予告し、実際も倒れる。2人以上のときは今までどおり「運しだい」
//  4 A3 チュートリアルの各ターンで、ボタンの読み上げ（aria-label）の数字が、見えている予告の数字と同じ
//  5 A4 溜めを残して戦闘を終えたあとの陣立てで、溜めの目盛りは0
const { launch, testPage, tutWalk } = require('./_env');
let fail = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fail++; };
const TIPS = JSON.stringify({ stars: 1, gauge: 1, bind: 1, entry: 1, charge: 1, pierce: 1, stamina: 1, combo: 1, hmIntro: 1, trinity: 1, bench: 1, einfo: 1, gate: 1, lamp: 1, stayed: 1, mid: 1, highhp: 1, doom: 1, rel: 1, sup17: 1, entry26: 1, heal14: 1 });
async function open(b) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript((t) => { try { localStorage.setItem('rb-tips', t); localStorage.setItem('rb-swapdemo', '1'); } catch (e) { /* なし */ } }, TIPS);
  await p.goto(testPage()); await p.waitForTimeout(400); await p.click('#cover'); await p.waitForTimeout(300);
  await p.evaluate(() => window.__rb.beginExp('std', 1)); await p.waitForTimeout(600);
  return { ctx, p, errs };
}
const toBattle = async (p, foe, setup) => {
  await p.evaluate(([f, s]) => { const R = window.__rb; R.run.enemy = R.expEnemy(1, null, f || 0); R.run.enemy.hp = R.run.enemy.max = 900; document.getElementById('runv').hidden = true; R.toPrepForTest(); if (s) (new Function('R', s))(R); R.render(); }, [foe || null, setup || '']);
  await p.waitForTimeout(300); await p.click('#btnStart'); await waitChoose(p);
};
async function waitChoose(p) { for (let i = 0; i < 150; i++) { const s = await p.evaluate(() => [window.__rb.phase, !document.getElementById('tip').hidden]); if (s[1]) await p.click('#tipOk'); else if (s[0] === 'choose' || s[0] === 'over') return s[0]; await p.waitForTimeout(100); } return 'timeout'; }
const say = (p, id) => p.evaluate((id) => [...document.querySelectorAll('#' + id + ' .oc-r')].map((r) => r.dataset.say || '').join('、'), id);
(async () => {
  const b = await launch();
  // 1 溜め
  { const { ctx, p, errs } = await open(b);
    await toBattle(p);
    const res = [];
    for (const n of [1, 2, 3]) {
      for (let k = 0; k < n; k++) { await p.click('#btnStay'); if (await waitChoose(p) !== 'choose') break; }
      const pre = await p.evaluate(() => { const R = window.__rb; const s = document.querySelector('#ocRot [data-k="foe"]'); const m = s && /から(\d+)/.exec(s.dataset.say); return { fc: m ? +m[1] : null, hp: R.enemy.hp, chg: window.__rbChg().charge, row: (document.querySelector('#ocRot [data-k="chg"] b') || {}).textContent }; });
      await p.click('#btnRotate'); await waitChoose(p);
      const lg = await p.evaluate(() => window.__rb.log.slice(-30).join('\n'));
      const real = await p.evaluate(() => window.__rb.enemy.hp);
      res.push({ n, chg: pre.chg, fc: pre.fc, real, row: pre.row, say: /溜め\d+を放った。攻撃列に入った仲間の最初の一撃が\+\d+%/.test(lg) });
      await p.evaluate(() => { window.__rb.enemy.hp = 900; window.__rb.render(); });
    }
    ok(res.every((x) => x.chg === x.n && x.fc === x.real && x.row === '一撃+' + 25 * x.n + '%' && x.say), '1 溜め1〜3で回したときの予告と実際の敵のHPが一致・予告の行は「一撃+25%」・記録の文 ' + JSON.stringify(res));
    const ent = await p.evaluate(() => { const R = window.__rb; const w = R.grid.flat().find((u) => u && u.id === 'warrior'); return w ? w.entry.desc : null; });
    ok(!ent || /攻撃\+4/.test(ent), '1 突入技の数（戦士の踏み込み+4）は変わらない ' + ent);
    ok(!errs.length, '1 エラーなし ' + errs.join(' / '));
    await ctx.close(); }
  // 2 A1 回復
  { const { ctx, p, errs } = await open(b);
    // 回復列の仲間のHPを減らしておく（回復列で休むと戻る）。敵は弱い技だけにする
    await toBattle(p, null, "R.grid.flat().forEach((u) => { if (u) u.hp = Math.max(1, Math.floor(u.max / 2)); }); R.enemy.pattern = R.enemy.pattern.map((a) => Object.assign({}, a, { dmg: 2, rule: a.rule === 'random' || a.rule === 'charge' || a.rule === 'bind' ? 'all' : a.rule, hits: 1 }));");
    const rows = [];
    for (let t = 0; t < 5; t++) {
      for (const [id, btn] of [['ocStay', '#btnStay'], ['ocRot', '#btnRotate']]) {
        if (t % 2 !== (id === 'ocStay' ? 0 : 1)) continue;
        const s = await say(p, id);
        const m = /([^、]+?) HP (\d+)から(\d+)/.exec(s.split('、').find((x) => / HP \d+から\d+/.test(x) && !/^敵/.test(x)) || '');
        const g = /回復(\d+)/.exec(s);
        await p.click(btn); if (await waitChoose(p) !== 'choose') break;
        if (!m) continue;
        const real = await p.evaluate((n) => { const u = window.__rb.grid.flat().find((x) => x && x.name === n); return u ? u.hp : -1; }, m[1]);
        rows.push({ who: m[1], from: +m[2], fc: +m[3], real, heal: g ? +g[1] : 0, plan: id });
      }
    }
    ok(rows.length >= 3 && rows.every((x) => x.fc === x.real), '2 予告の仲間の行「前→後」と、ターン後の実際のHPが一致 ' + JSON.stringify(rows));
    ok(rows.some((x) => x.heal > 0 && x.fc > x.from), '2 回復が入る仲間の行（回復だけ・HPが増える）が出た ' + JSON.stringify(rows.filter((x) => x.heal)));
    ok(!errs.length, '2 エラーなし ' + errs.join(' / '));
    await ctx.close(); }
  // 3 A2 ランダムの技
  { const { ctx, p, errs } = await open(b);
    await toBattle(p, null, "R.enemy.pattern = R.enemy.pattern.map(() => ({ name: '大槌', rule: 'random', dmg: 7, hits: 2 })); R.grid[1].forEach((u) => { if (u) { u.defSup = 0; u.defReady = false; } });");
    const two = await say(p, 'ocStay');
    ok(/運しだい/.test(two), '3 いちばん前の列が2人のときは今までどおり「運しだい」 ' + two);
    await p.evaluate(() => { const R = window.__rb; const g = R.grid; g[0][1] = null; g[0][0].hp = 10; R.render(); });
    await p.waitForTimeout(300);
    const one = await say(p, 'ocStay'), nm = await p.evaluate(() => window.__rb.grid[0][0].name);
    ok(!/運しだい/.test(one) && new RegExp(nm + ' HP 10から0、倒れる').test(one), '3 前の列が1人・HP10に7×2：「' + nm + ' HP 10から0、倒れる」と予告 ' + one);
    await p.click('#btnStay'); await waitChoose(p);
    const fell = await p.evaluate((n) => !window.__rb.grid.flat().some((u) => u && u.name === n && u.hp > 0), nm);
    ok(fell, '3 実際にも倒れる');
    ok(!errs.length, '3 エラーなし ' + errs.join(' / '));
    await ctx.close(); }
  // 4 A3 チュートリアルの読み上げ
  { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(testPage()); await p.waitForTimeout(300); await p.click('#cover'); await p.waitForTimeout(300);
    await p.evaluate(() => { const t = [...document.querySelectorAll('button')].find((x) => /チュートリアル|練習/.test(x.textContent) && x.offsetParent); if (t) t.click(); });
    await p.waitForTimeout(800);
    const bad = []; let seen = 0;
    await tutWalk(p, 'end', async (p) => {
      const r = await p.evaluate(() => [['btnStay', 'ocStay'], ['btnRotate', 'ocRot'], ['btnStart', 'ocStart']].map(([b, o]) => { const B = document.getElementById(b), O = document.getElementById(o); if (!B || B.hidden || !O || !O.textContent.trim()) return null;
        const vis = (O.textContent.match(/\d+/g) || []).join(','), lab = B.getAttribute('aria-label') || ''; const nums = (lab.match(/\d+/g) || []);
        const want = (O.textContent.match(/\d+/g) || []); return { b, vis, lab, ok: want.every((x) => nums.includes(x)) }; }).filter(Boolean));
      r.forEach((x) => { seen++; if (!x.ok) bad.push(x); });
    });
    ok(seen > 5 && bad.length === 0, '4 チュートリアルの各場面で、ボタンの読み上げに見えている予告の数字が入っている（' + seen + ' 回） ' + JSON.stringify(bad.slice(0, 3)));
    ok(!errs.length, '4 エラーなし ' + errs.join(' / '));
    await ctx.close(); }
  // 5 A4 陣立ての溜め
  { const { ctx, p, errs } = await open(b);
    await toBattle(p);
    await p.click('#btnStay'); await waitChoose(p); await p.click('#btnStay'); await waitChoose(p);
    const c1 = await p.evaluate(() => window.__rbChg().charge);
    await p.evaluate(() => { const R = window.__rb; R.toPrepForTest(); R.render(); }); await p.waitForTimeout(300);
    const c2 = await p.evaluate(() => { const m = document.querySelector('.rail.r0 .chg'); return { c: window.__rbChg().charge, meter: m ? m.textContent.trim() : null }; });
    ok(c1 === 2 && c2.c === 0 && (c2.meter == null || c2.meter === '0' || c2.meter === ''), '5 溜め2を残して陣立てに戻ると、溜めは0（目盛りも0） ' + JSON.stringify([c1, c2]));
    ok(!errs.length, '5 エラーなし ' + errs.join(' / '));
    await ctx.close(); }
  await b.close();
  console.log(fail ? '不合格 ' + fail + ' 件' : '全て合格'); process.exit(fail ? 1 : 0);
})();
