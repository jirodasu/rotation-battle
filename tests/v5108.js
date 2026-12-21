// v5.10.8 前の版（v5.10.6）の三位一体の保存を、いまの版で「続きから」再開する
//  旧版の保存は、v5.10.6 の index.html（git の 5191fc3）を実際に動かして作る（深さ2・地点5の三位一体）
//  A 全滅の直後：全滅の画面へ戻り、「遠征の結果へ」で遠征が終わる。地図・出来事には進めない。保存は消える
//  B 勝利の直後：報酬の画面へ戻る（単体の敵との再戦はない）。報酬を選ぶと地点が1つだけ進む。閉じてもう一度開いても二重に進まない
//  C 戦闘の途中（ターン2の判断）：選んでいた地点の陣立てへ（地図の二択は出ない）。敵は第2章のふつうの敵1体・亜種なし。
//    味方のHPは戦闘前より多くも最大HPより多くもならず、旧戦闘の途中のHPより少なくもならない（戦闘前の傷は残る）。
//    陣立てで閉じて開いても、同じ地点の陣立て・同じHP・地点は進まない。戦闘を始めると、いつもの途中保存になる
//  D 図鑑「鎮守の像」の説明：320・375・390 幅で、新しい文が出て見切れない
const { launch, testPage } = require('./_env'); const { execSync } = require('child_process'); const path = require('path');
let ng = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) ng++; };
const OLD = testPage({ html: execSync('git show 5191fc3:index.html', { cwd: path.join(__dirname, '..'), maxBuffer: 1 << 28 }).toString(), name: 'old5106.html' });
const NEW = testPage();
const TIPS = '{"stars":1,"gauge":1,"bind":1,"entry":1,"charge":1,"pierce":1,"stamina":1,"trinity":1,"bench":1,"combo":1,"hmIntro":1}';
const META = { runs: 3, clears: 1, best: 10, ach: { first: 1 }, won: { 'std:1': 1 }, zk: { seen: {}, kill: {}, talk: {} } };
let b;
const ST = () => ({ res: !document.getElementById('result').hidden, title: document.getElementById('rTitle').textContent, next: document.getElementById('next').textContent,
  prep: !document.getElementById('btnStart').hidden && document.getElementById('runv').hidden, choose: !document.getElementById('btnRotate').hidden && getComputedStyle(document.getElementById('dock')).visibility !== 'hidden',
  rv: !document.getElementById('runv').hidden, rvTitle: (document.querySelector('#runv h2, #rvTitle') || {}).textContent || '', tip: !document.getElementById('tip').hidden,
  cards: [...document.querySelectorAll('#rvCards .rv-card')].map((c) => (c.querySelector('b, h3, .rv-t') || c).textContent.trim().slice(0, 20)) });
async function settle(p) { for (let i = 0; i < 300; i++) { const s = await p.evaluate(ST); if (s.tip) { await p.click('#tipOk').catch(() => {}); continue; } if (s.res || s.prep || s.choose || s.rv) { await p.waitForTimeout(150); return p.evaluate(ST); } await p.waitForTimeout(40); } return p.evaluate(ST); }
async function open(url, store, w) {
  const ctx = await b.newContext({ viewport: { width: w || 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  await ctx.addInitScript(([s, t, m]) => { try { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.setItem('rb-tips', t); localStorage.setItem('rb-swapdemo', '1');
    if (s) Object.keys(s).forEach((k) => localStorage.setItem(k, s[k])); else localStorage.setItem('rb-exp', JSON.stringify(m)); } catch (e) { /* */ } }, [store, TIPS, META]);
  const p = await ctx.newPage(); p.__errs = []; p.on('pageerror', (e) => p.__errs.push(e.message));
  await p.goto(url); await p.waitForTimeout(400); await p.click('#press').catch(() => {}); await p.click('#cover').catch(() => {}); await p.waitForTimeout(400);
  return { ctx, p };
}
const dump = (p) => p.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o; });
// 旧版：深さ2の地点4まで来たことにして、地点5の三位一体に入る（戦闘前に傷を負わせておく）
async function oldTrinity() {
  const { ctx, p } = await open(OLD);
  await p.evaluate(() => window.__rb.beginExp('std', 2)); await p.waitForTimeout(800); await settle(p);
  const pre = await p.evaluate(() => { const R = window.__rb, N = R.ROUTE.nodes; R.run.depth = 2; R.run.path = []; let cur = 'start';
    for (let s = 1; s <= 4; s++) { const id = Object.keys(N).find((k) => N[k].step === s && R.routeCanMove(cur, k)); R.run.path.push(id); cur = id; }
    R.run.node = 4; R.run.map = R.expFill(); R.run.choices = R.routeChoices();
    R.run.members.forEach((m, i) => { m.hp = Math.max(1, m.max - 4 - i * 3); });
    R.expShowMap([]); const i = R.run.choices.findIndex((c) => R.run.map[c.rid] && R.run.map[c.rid].foe === 'trinity');
    return { i, hp: R.run.members.map((m) => m.hp), max: R.run.members.map((m) => m.max), path: R.run.path.slice() }; });
  await p.click('#rvCards .rv-card[data-i="' + pre.i + '"]'); await p.click('#rvGo').catch(() => {}); await p.waitForTimeout(500);
  await settle(p); await p.click('#btnStart'); await settle(p);
  pre.party = await p.evaluate(() => !!(window.__rb.enemy && window.__rb.enemy.party));
  return { ctx, p, pre };
}
const NOW = () => { const R = window.__rb; return { node: R.run ? R.run.node : null, path: R.run ? (R.run.path || []).slice() : null, pend: R.run ? R.run.pendId : null, hp: R.run ? R.run.members.map((m) => m.hp) : null,
  party: !!(R.enemy && R.enemy.party), ename: R.enemy ? R.enemy.name : null, variant: R.run && R.run.enemy ? R.run.enemy.variant || null : null, phase: R.phase, save: localStorage.getItem('rb-exp-save') }; };
async function resume(p) { await p.reload(); await p.waitForTimeout(400); await p.click('#press').catch(() => {}); await p.click('#cover').catch(() => {}); await p.waitForTimeout(300);
  const has = await p.evaluate(() => !document.getElementById('resume').hidden); if (has) { await p.click('#resume'); await p.waitForTimeout(700); } return has; }
(async () => {
  b = await launch();
  // ---- A 全滅の直後 ----
  { const o = await oldTrinity(); ok(o.pre.party, 'A 旧版で三位一体の戦闘に入った');
    const st = await o.p.evaluate(() => { const R = window.__rb; R.run.members.forEach((m) => { m.hp = 0; }); R.finishForTest('lose'); return localStorage.getItem('rb-exp-save'); });
    const sv = JSON.parse(st); ok(sv.battle && sv.battle.at === 'over' && sv.battle.result === 'lose' && sv.run.members.every((m) => m.hp === 0), 'A 旧版の保存：at over・lose・全員HP0');
    const store = await dump(o.p); store['rb-exp-save'] = st; await o.ctx.close();
    const { ctx, p } = await open(NEW, store); const has = await resume(p); const s = await settle(p);
    ok(has && s.res && s.title === '全滅' && s.next === '遠征の結果へ' && !s.rv, 'A 続きから → 全滅の画面・「遠征の結果へ」 ' + JSON.stringify({ has, res: s.res, t: s.title, n: s.next, rv: s.rv }));
    await p.click('#next'); await p.waitForTimeout(800); const e = await p.evaluate(NOW);
    const end = await p.evaluate(() => !document.getElementById('runv').hidden && /遠征|結果|もう一度/.test(document.getElementById('runv').innerText));
    ok(e.save === null && e.phase === 'over' && end, 'A 「遠征の結果へ」で遠征が終わり、保存が消える（地図・出来事へ進めない） ' + JSON.stringify({ save: !!e.save, phase: e.phase, end }));
    { const r = await resume(p); const dbg = await p.evaluate(() => [localStorage.getItem('rb-exp-save') ? 'save' : 'nosave', document.getElementById('resumeSub').textContent]); ok(!r, 'A 閉じて開き直しても「続きから」は出ない ' + JSON.stringify(dbg)); }
    ok(!p.__errs.length, 'A エラーなし ' + p.__errs.join(' / ')); await ctx.close(); }
  // ---- B 勝利の直後 ----
  { const o = await oldTrinity();
    const st = await o.p.evaluate(() => { const R = window.__rb; R.enemy.party.forEach((f) => { f.hp = 0; }); R.finishForTest('win'); return localStorage.getItem('rb-exp-save'); });
    const sv = JSON.parse(st); ok(sv.battle && sv.battle.at === 'over' && sv.battle.result === 'win' && sv.run.node === 4, 'B 旧版の保存：at over・win・地点4のまま');
    const store = await dump(o.p); store['rb-exp-save'] = st; await o.ctx.close();
    const { ctx, p } = await open(NEW, store); const has = await resume(p); const s = await settle(p); const a = await p.evaluate(NOW);
    ok(has && s.rv && !s.prep && !s.choose && !s.cards.some((t) => /^(戦闘|章の主|出来事|休息)/.test(t)) && a.party, 'B 続きから → 報酬の画面（再戦・地図ではない） ' + JSON.stringify({ has, rv: s.rv, prep: s.prep, cards: s.cards }));
    await p.click('#rvCards .rv-card[data-i="0"], #rvCards .rv-cta').catch(() => {});
    if (await p.$('#rvCards .rv-card[data-i="0"]')) await p.click('#rvCards .rv-card[data-i="0"]').catch(() => {});   // v5.10.74：勝利まとめ→報酬選択の2枚
    for (let i = 0; i < 40; i++) { const r = await p.evaluate(() => window.__rb.phase); if (r === 'map') break;
      if (i % 10 === 9) { const t = await p.evaluate(ST); console.log('    B 待ち', r, JSON.stringify(t.cards)); if (t.rv && !t.cards.some((x) => /章の主|戦闘|出来事|休息/.test(x))) await p.click('#rvGo').catch(() => {}); }
      await p.waitForTimeout(200); }
    const c = await p.evaluate(NOW);
    ok(c.phase === 'map' && c.node === 5 && c.path.length === 5 && new Set(c.path).size === 5 && c.path[4] === JSON.parse(st).battle.pend, 'B 報酬のあと地図へ。地点は1つだけ進む（4→5、通った道も1つ） ' + JSON.stringify({ ph: c.phase, node: c.node, n: c.path.length }));
    await resume(p); const d = await p.evaluate(NOW); const s2 = await p.evaluate(ST);
    ok(d.node === 5 && d.path.length === 5 && s2.rv && !s2.res, 'B 閉じて開き直しても、二重に進まず地図から ' + JSON.stringify({ node: d.node, n: d.path.length }));
    ok(!p.__errs.length, 'B エラーなし ' + p.__errs.join(' / ')); await ctx.close(); }
  // ---- C 戦闘の途中（ターン2の判断） ----
  { const o = await oldTrinity();
    for (let i = 0; i < 40; i++) { const s = await settle(o.p); if (s.choose && (await o.p.evaluate(() => window.__rb.turn)) >= 2) break; if (s.choose) await o.p.click('#btnStay'); if (s.res) break; }
    const st = await o.p.evaluate(() => localStorage.getItem('rb-exp-save')), sv = JSON.parse(st);
    ok(sv.battle && sv.battle.at === 'choose' && sv.battle.turn >= 2 && sv.battle.edef.party, 'C 旧版の保存：三位一体のターン' + sv.battle.turn + 'の判断');
    const mid = sv.run.members.map((m) => (sv.battle.units[m.uid] || m).hp), max = o.pre.max;
    const store = await dump(o.p); await o.ctx.close();
    const { ctx, p } = await open(NEW, store); const has = await resume(p); const s = await settle(p); const a = await p.evaluate(NOW);
    ok(has && s.prep && !s.rv && !s.choose, 'C 続きから → 陣立て（地図の二択は出ない） ' + JSON.stringify({ has, prep: s.prep, rv: s.rv, choose: s.choose }));
    ok(!a.party && a.variant === null && a.pend === sv.battle.pend && a.node === 4, 'C 選んでいた地点のふつうの敵1体・亜種なし：' + a.ename + ' ' + JSON.stringify({ pend: a.pend === sv.battle.pend, node: a.node }));
    const hpOk = a.hp.every((h, i) => h >= mid[i] && h <= max[i]) && a.hp.some((h, i) => h < max[i]) && a.hp.every((h, i) => h <= o.pre.hp[i] + 40);
    ok(hpOk, 'C 味方HP：旧戦闘の途中 ' + mid + ' → 再開 ' + a.hp + '（戦闘前 ' + o.pre.hp + '・最大 ' + max + '）');
    await resume(p); const s2 = await settle(p); const b2 = await p.evaluate(NOW);
    ok(s2.prep && b2.node === 4 && b2.pend === a.pend && b2.hp.join() === a.hp.join(), 'C 陣立てで閉じて開き直しても、同じ地点の陣立て・同じHP・地点は進まない');
    await p.click('#btnStart'); const s3 = await settle(p); const c3 = await p.evaluate(() => JSON.parse(localStorage.getItem('rb-exp-save')));
    ok(s3.choose && c3.battle && !c3.run.triRedo && !c3.battle.edef.party, 'C 戦闘を始めると、いつもの途中保存（単体の敵）になる');
    await resume(p); const s4 = await settle(p); const c4 = await p.evaluate(NOW);
    ok(s4.choose && !c4.party && c4.node === 4, 'C その後の閉じて開き直しは、単体の戦闘の途中から');
    ok(!p.__errs.length, 'C エラーなし ' + p.__errs.join(' / ')); await ctx.close(); }
  // ---- D 図鑑の鎮守の像 ----
  for (const w of [320, 375, 390]) {
    const store = { 'rb-story': '1', 'rb-exp': JSON.stringify(Object.assign({}, META, { zk: { seen: { rat: 1, statue: 1, priest: 1, judge: 1 }, kill: {}, talk: {} } })) };
    const { ctx, p } = await open(NEW, store, w);
    await p.click('#zukanBtn'); await p.waitForTimeout(300); await p.click('#zkT1'); await p.waitForTimeout(300);
    const i = await p.$$eval('#zkGrid .zk-card', (a) => { const c = a.find((x) => /鎮守の像/.test(x.textContent)); return c ? c.dataset.i : null; });
    await p.click('#zkGrid .zk-card[data-i="' + i + '"]'); await p.waitForTimeout(400);
    const r = await p.evaluate(() => { const d = document.getElementById('zkDetail'), t = d.innerText; const els = [...d.querySelectorAll('*')].filter((e) => /なぎはらいで攻撃列/.test(e.textContent) && !e.children.length);
      const e = els[0], rr = e ? e.getBoundingClientRect() : null; return { t, fit: !!e && e.scrollWidth <= e.clientWidth + 1 && rr.right <= innerWidth && rr.left >= 0, old: /ほかの2体が受けるダメージ/.test(t) }; });
    await p.screenshot({ path: path.join(__dirname, 'out', 'v5108-zk-' + w + '.png') });
    ok(/毎ターン、なぎはらいで攻撃列の全員を攻撃する。/.test(r.t) && !r.old && /かつての第2章の三位一体/.test(r.t) && r.fit, 'D ' + w + '幅：鎮守の像の説明が新しい文で、見切れない');
    ok(!p.__errs.length, 'D ' + w + ' エラーなし ' + p.__errs.join(' / ')); await ctx.close();
  }
  await b.close();
  console.log(ng ? '不合格 ' + ng + ' 件' : '全て合格'); process.exit(ng ? 1 : 0);
})();
