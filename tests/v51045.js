// v5.10.45：2人バディの試作（?buddy を付けたときだけ。2026-12-12 Jiro さん承認）
// 合格の基準（測る前に決めたもの）：
//  1. ?buddy で遠征を始めると、「前に立つ仲間」→「後ろで回復する仲間」の順に1人ずつ選ぶ。選んだ2人が 前（攻撃列）・後ろ（回復列）に並ぶ（盤は1列、補助列は見えない）
//  2. 「回す」で前と後ろが入れ替わる（補助列には入らない）
//  3. 予告と実際の結果が一致する（受ける・倒れる・敵の残りHP。運しだいの技は除く）。後ろの神官の「前を回復」も予告に入る
//  4. 前が倒れたら、そのターンの終わりに後ろの仲間が前に出る。1人になったら「回す」は押せない
//  5. 勝ったあとの報酬に「鍛錬」があり、「仲間の入れ替え・補充」は無い。章を越えても仲間は増えない
//  6. ?buddy が無いときは、これまでどおり4人で始まる
//  7. ページのエラーなし
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
const TIPS = '{"stars":1,"gauge":1,"bind":1,"entry":1,"charge":1,"pierce":1,"stamina":1,"trinity":1,"bench":1,"combo":1,"hmIntro":1,"lamp":1,"rel":1,"stayed":1,"mid":1,"gauge18":1,"res20":1,"swap23":1,"einfo":1,"fall27":1,"spd24":1,"cut21":1,"sup17":1,"gauge19":1,"entry26":1}';
async function open(b, q) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', isMobile: true, hasTouch: true }); const p = await ctx.newPage(); p.__errs = []; p.on('pageerror', (e) => p.__errs.push(e.message));
  await p.addInitScript((t) => { try { if (sessionStorage.getItem('s')) return; sessionStorage.setItem('s', '1'); localStorage.setItem('rb-tips', t); ['rb-swapdemo', 'rb-ending', 'rb-story', 'rb-firstmap'].forEach((k) => localStorage.setItem(k, '1')); } catch (e) { /* */ } }, TIPS);
  await p.goto(testPage({ name: 'v51045.html' }) + (q || '')); await p.waitForTimeout(400); await p.click('#cover').catch(() => {}); await p.waitForTimeout(300);
  return { ctx, p };
}
const cardTitles = (p) => p.evaluate(() => [...document.querySelectorAll('#rvCards .rv-card')].map((c) => c.textContent.replace(/\s+/g, ' ').trim()));
const pickCard = (p, re) => p.evaluate((src) => { const r = new RegExp(src); const c = [...document.querySelectorAll('#rvCards .rv-card')].find((x) => r.test(x.textContent)); if (c) c.click(); return !!c; }, re.source);
const phaseIs = async (p, list, n) => { for (let i = 0; i < (n || 600); i++) { const x = await p.evaluate(() => window.__rb.phase); if (list.includes(x)) return x; await p.waitForTimeout(30); } return null; };
(async () => {
  const b = await launch();
  // 1・2・3・4
  { const { ctx, p } = await open(b, '?buddy');
    await p.evaluate(() => document.getElementById('begin').click()); await p.waitForTimeout(600);
    const t1 = await p.evaluate(() => document.querySelector('#runv h2, #runv .rv-title, #rvTitle') ? (document.querySelector('#rvTitle') || document.querySelector('#runv h2')).textContent : '');
    const ok1 = await pickCard(p, /戦士/); await p.waitForTimeout(500);
    const t2 = await p.evaluate(() => (document.querySelector('#rvTitle') || document.querySelector('#runv h2') || {}).textContent || '');
    const c2 = await cardTitles(p);
    const ok2 = await pickCard(p, /神官/); await p.waitForTimeout(800);
    // 地図から最初の戦闘へ（テスト用の近道）
    await p.evaluate(() => { const R = window.__rb; document.getElementById('runv').hidden = true; R.toPrepForTest(); }); await p.waitForTimeout(600);
    const g0 = await p.evaluate(() => { const R = window.__rb; return { cols: R.cols, units: R.units().map((x) => x.u.jname + '@' + x.r + ',' + x.c), buddy: document.body.classList.contains('buddy'), r1: [...document.querySelectorAll('#board .slot[data-r="1"]')].some((e) => getComputedStyle(e).display !== 'none') }; });
    ok(/前に立つ/.test(t1) && ok1 && /後ろで回復/.test(t2) && !c2.some((x) => /^戦士/.test(x)) && ok2 && g0.cols === 1 && g0.buddy && !g0.r1 && JSON.stringify(g0.units.sort()) === JSON.stringify(['戦士@0,0', '神官@2,0']), '1 前→後ろの順に1人ずつ選び、前・後ろに並ぶ ' + JSON.stringify({ t1, t2, g0 }));
    await p.click('#btnStart'); await phaseIs(p, ['choose', 'over']);
    // 2：回すと入れ替わる
    const before = await p.evaluate(() => window.__rb.units().map((x) => x.u.jname + '@' + x.r).sort().join(','));
    const pv = await p.evaluate(() => { const g = window.__rb.previewGrid(); const a = []; for (let r = 0; r < 3; r++) for (const u of g[r]) if (u) a.push(u.jname + '@' + r); return a.sort().join(','); });
    ok(before === '戦士@0,神官@2' && pv === '戦士@2,神官@0', '2 回すと前と後ろが入れ替わる（予告の並び ' + pv + '）');
    // 3：予告と実際
    const bad = []; let cmp = 0, healSeen = false, stepUp = null, alone = null;
    for (let t = 0; t < 40; t++) {
      const ph = await phaseIs(p, ['choose', 'over']); if (ph !== 'choose') break;
      const snap = await p.evaluate((rot) => { const R = window.__rb, rb = document.getElementById('btnRotate'); const useRot = rot && !rb.disabled;
        const L = useRot ? R.outlook(R.previewGrid(), true, true) : R.outlook(R.grid, false, false); const us = R.units().map((x) => x.u); window.__snap = { us };
        return { useRot, skip: L.o.maybe || L.foeMaybe, hurt: L.hurt.map((h) => ({ n: h.n, d: h.d, heal: h.heal, ko: h.ko, hp: h.u.hp, max: h.u.max })), left: L.left, names: us.map((u) => u.name), n: us.length, rotDis: rb.disabled }; }, t % 3 === 1);
      if (snap.n < 2 && alone == null) alone = snap.rotDis;
      await p.click(snap.useRot ? '#btnRotate' : '#btnStay').catch(() => {});
      await phaseIs(p, ['choose', 'over']);
      const af = await p.evaluate(() => ({ hp1: window.__snap.us.map((u) => u.hp), foe1: window.__rb.enemy.hp, ph: window.__rb.phase, units: window.__rb.units().map((x) => x.u.jname + '@' + x.r), log: [...document.querySelectorAll('#logSheet p, #book p')].map((e) => e.textContent).join('|') }));
      if (/前を回復/.test(af.log)) healSeen = true;
      if (af.units.length === 1 && stepUp == null) stepUp = af.units[0];
      if (snap.skip) { if (af.ph === 'over') break; continue; }
      cmp++; const won = af.ph === 'over';
      snap.hurt.forEach((h) => { const i = snap.names.indexOf(h.n); if (i < 0 || won) return; const pred = Math.max(0, Math.min(h.max, h.hp + (h.heal || 0)) - h.d); if (af.hp1[i] !== pred && !(h.ko && af.hp1[i] <= 0)) bad.push([h.n, '予告' + pred, '実際' + af.hp1[i]]); });
      if (af.foe1 !== snap.left && !(snap.left === 0 && af.foe1 <= 0)) bad.push(['敵', '予告' + snap.left, '実際' + af.foe1]);
      if (won) break;
    }
    ok(cmp >= 3 && !bad.length, '3 予告と実際が一致（' + cmp + 'ターン）' + (bad.length ? JSON.stringify(bad.slice(0, 4)) : ''));
    // 3b：前のHPを減らして回さない → 敵が動く前に神官の回復（+5）が前に入る（予告の受けるHPにも入る）
    let heal2 = false;
    { const { ctx: c3, p: p3 } = await open(b, '?buddy');
      await p3.evaluate(() => document.getElementById('begin').click()); await p3.waitForTimeout(600); await pickCard(p3, /戦士/); await p3.waitForTimeout(400); await pickCard(p3, /神官/); await p3.waitForTimeout(600);
      await p3.evaluate(() => { const R = window.__rb; document.getElementById('runv').hidden = true; R.toPrepForTest(); }); await p3.waitForTimeout(500);
      await p3.click('#btnStart'); await phaseIs(p3, ['choose', 'over']);
      for (let k = 0; k < 6 && !heal2; k++) {
        if (await phaseIs(p3, ['choose', 'over']) !== 'choose') break;
        const pre = await p3.evaluate(() => { const R = window.__rb, f = R.grid[0][0], h = R.grid[2][0]; f.hp = Math.max(1, f.max - 20); const a = R.enemy.pattern[(R.turn - 1) % R.enemy.pattern.length]; const L = R.outlook(R.grid, false, false); const me = L.hurt.find((x) => x.u === f); return { hp: f.hp, heal: h ? h.heal : 0, dmg: a && a.dmg ? 1 : 0, fh: me ? me.heal : 0 }; });
        await p3.evaluate(() => { const L = []; window.__hl = L; const f = window.__rb.grid[0][0]; let last = f.hp; window.__hi = setInterval(() => { if (f.hp > last) L.push(f.hp - last); last = f.hp; }, 5); });
        await p3.click('#btnStay'); await phaseIs(p3, ['choose', 'over']);
        const got = await p3.evaluate(() => { clearInterval(window.__hi); return window.__hl; });
        if (got.includes(pre.heal) && (!pre.dmg || pre.fh === pre.heal)) heal2 = true;
      }
      await c3.close(); }
    // 4：前を倒して、後ろが前に出るか（決めた状態を作る：前のHPを1にして、回さない）
    const { ctx: c4, p: p4 } = await open(b, '?buddy');
    await p4.evaluate(() => document.getElementById('begin').click()); await p4.waitForTimeout(600); await pickCard(p4, /戦士/); await p4.waitForTimeout(400); await pickCard(p4, /神官/); await p4.waitForTimeout(600);
    await p4.evaluate(() => { const R = window.__rb; document.getElementById('runv').hidden = true; R.toPrepForTest(); }); await p4.waitForTimeout(500);
    await p4.click('#btnStart'); await phaseIs(p4, ['choose', 'over']);
    let st4 = null;
    for (let k = 0; k < 8; k++) {
      const ph = await phaseIs(p4, ['choose', 'over']); if (ph !== 'choose') break;
      const hasDmg = await p4.evaluate(() => { const R = window.__rb; const a = R.enemy.pattern[(R.turn - 1) % R.enemy.pattern.length]; return !!(a && a.dmg); });
      if (hasDmg) { await p4.evaluate(() => { const R = window.__rb; R.grid[0][0].hp = 1; }); await p4.click('#btnStay'); await phaseIs(p4, ['choose', 'over']); st4 = await p4.evaluate(() => ({ units: window.__rb.units().map((x) => x.u.jname + '@' + x.r), dis: document.getElementById('btnRotate').disabled, ph: window.__rb.phase })); break; }
      await p4.click('#btnStay'); await phaseIs(p4, ['choose', 'over']);
    }
    ok(!!st4 && st4.ph === 'choose' && JSON.stringify(st4.units) === '["神官@0"]' && st4.dis, '4 前が倒れたら、ターンの終わりに後ろが前に出て、「回す」は押せない ' + JSON.stringify(st4));
    ok(!p4.__errs.length, '7 ページのエラーなし（倒れたとき） ' + p4.__errs.join(' / ')); await c4.close();
    // 5：報酬
    await p.evaluate(() => { const R = window.__rb; if (R.phase !== 'over') R.enemy.hp = 0; });
    await p.evaluate(() => { document.getElementById('result').hidden = true; window.__rb.expReward([]); }); await p.waitForTimeout(500);
    const rw = await cardTitles(p);
    ok(rw.some((x) => /鍛錬/.test(x)) && !rw.some((x) => /仲間の(入れ替え|補充)/.test(x)), '5 報酬に「鍛錬」があり、仲間の入れ替え・補充は無い ' + JSON.stringify(rw.map((x) => x.slice(0, 14))));
    ok(healSeen || heal2, '3 後ろの神官が前を回復した ' + JSON.stringify({ healSeen, heal2 }));
    ok(!p.__errs.length, '7 ページのエラーなし（バディ） ' + p.__errs.join(' / ')); await ctx.close(); }
  // 6
  { const { ctx, p } = await open(b, '');
    await p.evaluate(() => document.getElementById('begin').click()); await p.waitForTimeout(800);
    const s = await p.evaluate(() => ({ n: window.__rb.run.members.length, buddy: !!window.__rb.run.buddy, cols: window.__rb.cols }));
    ok(s.n === 4 && !s.buddy && s.cols === 2, '6 ?buddy が無いときは4人・2列で始まる ' + JSON.stringify(s));
    ok(!p.__errs.length, '7 ページのエラーなし（ふだん） ' + p.__errs.join(' / ')); await ctx.close(); }
  await b.close();
  console.log(fails ? '不合格 ' + fails + ' 件' : '全て合格'); process.exit(fails ? 1 : 0);
})();
