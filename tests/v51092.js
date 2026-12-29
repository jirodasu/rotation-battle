// v5.10.92 主に勝つと、倒れた全員が戻る（知らない仲間の合流をやめる）・主の札に勝ったときのごほうびを出す
// 合格の基準（測る前に決めたもの）：
//  1 主の札（押さなくても見える所）に「勝つと レリック」「全員全快」。欠けているときだけ「倒れた仲間も戻る」。最後の主は「勝つと 踏破」だけ。320・390幅、日英で札からはみ出さない
//  2 主に勝ったあとの報酬：欠けていても4つ目は「鍛錬」（「呼び戻す」は出ない）。主でない地点では「呼び戻す」（v5.10.96）
//  3 報酬のあと：倒れた本人が戻る（同じ名前・強化と最大HPはそのまま・HPは全快・溜め0）。人数は4人まで。知らない仲間は増えない。倒れた記録（gone）から外れる
//  4 2人倒れて1人分の枠がほかの仲間で埋まっているとき：空きの分（1人）だけ、あとに倒れた方が戻る
//  5 だれも倒れていないとき：全員全快だけで、人は増えない
//  6 一度倒れて戻った遠征を踏破しても「誰も欠けず」は取れない。倒れた人数にも数える
//  8 本当に主と戦って勝ったとき、倒れた人の行は「倒れた」が1行だけ（「灯の光から外れた」は出ない）。報酬→地図まで進むと戻っている
//  7 地図まで進んで閉じて開き直しても、戻った4人のまま。ページのエラーなし
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
const EN = process.env.RB_LANG === 'en', base = testPage({ name: 't51092' + (EN ? 'e' : '') + '.html' }), errs = [], JA = /[ぁ-んァ-ヶ一-龠]/;
async function open(b, o = {}) {
  const ctx = await b.newContext({ viewport: { width: o.w || 390, height: o.h || 844 }, reducedMotion: 'reduce' }); const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript((en) => { try { localStorage.setItem('rb-story', '1'); localStorage.setItem('rb-story2', '1'); localStorage.setItem('rb-ending', '1'); if (en) localStorage.setItem('rb-set', JSON.stringify({ lang: 'en' })); } catch (e) { /* */ } }, false);
  await p.goto(base); await p.waitForTimeout(400); await p.click('#cover'); await p.waitForTimeout(250); await p.click('#begin'); await p.waitForTimeout(500);
  return { ctx, p };
}
// step の手前まで進め、fall 人を倒れたことにして地図を出す
const go = (p, step, fall) => p.evaluate(([step, fall]) => { const R = window.__rb, run = R.run; let cur = 'start'; const path = []; for (let i = 1; i < step; i++) { cur = R.ROUTE.nodes[cur].next[0]; path.push(cur); }
  run.path = path; run.node = step - 1; run.choices = R.routeChoices();
  const out = []; for (let k = 0; k < fall; k++) { const m = run.members.pop(); m.bonus.hp = 7; m.up = { atk: 3 }; R.applyAge(m, true); m.hp = 0; m.chg = 2; m.fate = 'fallen'; m.lastWord = 'あ'; run.gone.push(m); run.events.push('地点1　' + m.name + '（' + m.jname + '）が倒れた「あ」'); out.push({ name: m.name, max: m.max, up: JSON.stringify(m.up) }); }
  run.members.forEach((m) => { m.hp = 3; }); R.expShowMap([]); return out; }, [step, fall]);
const card = (p) => p.evaluate(() => { const c = document.querySelector('#rvCards .rv-card'), r = c.getBoundingClientRect(); return { k: [...c.querySelectorAll('.rv-k i')].map((e) => e.textContent.trim()), out: [...c.querySelectorAll('.rv-k i')].filter((e) => { const q = e.getBoundingClientRect(); return !q.width || q.right > r.right || q.bottom > r.bottom || q.left < r.left; }).length, d: (c.querySelector('.rv-d') || {}).textContent, go: (() => { const g = document.getElementById('rvGo').getBoundingClientRect(); return g.bottom <= innerHeight + 1; })() }; });
const pay = async (p) => { await p.evaluate(() => { const R = window.__rb, c = R.run.choices[0]; const id = R.routeNodeId(c); R.run.map[id] = Object.assign({}, R.run.map[id], { rw: 'relic' }); R.run.pendId = id; R.expReward([]); }); await p.waitForTimeout(300); const n = await p.evaluate(() => [...document.querySelectorAll('#rvCards .rv-card .rv-txt b')].map((e) => e.textContent)); return n; };
const team = (p) => p.evaluate(() => { const r = window.__rb.run; return { m: r.members.map((m) => ({ name: m.name, hp: m.hp, max: m.max, up: JSON.stringify(m.up || {}), chg: m.chg || 0, fate: m.fate || '' })), gone: r.gone.map((m) => m.name), ev: document.getElementById('rvEvents').textContent, log: r.events.slice(-1)[0] }; });
(async () => {
  const b = await launch();
  for (const [w, h] of [[320, 568], [390, 844]]) for (const en of [EN]) { const tag = w + (en ? '・英語' : '');
    for (const [step, fall] of [[4, 0], [4, 2], [8, 1], [20, 1]]) { const { ctx, p } = await open(b, { w, h, en }); await go(p, step, fall); await p.waitForTimeout(300); const c = await card(p), t = c.k.join('｜');
      const want = en ? !JA.test(t) && !JA.test(c.d) && c.k.length === (step === 20 ? 2 : fall ? 4 : 3) : step === 20 ? /勝つと\s*踏破/.test(t) && !/レリック|全快|戻る/.test(t) : /勝つと\s*レリック/.test(t) && /全員全快/.test(t) && /倒れた仲間も戻る/.test(t) === fall > 0 && /倒れた仲間も戻ってくる/.test(c.d);
      ok(want && !c.out && c.go, '1 ' + tag + ' 地点' + step + '・倒れ' + fall + '：' + t + (c.out ? ' はみ出し' + c.out : '') + (en ? ' / ' + c.d : '')); await ctx.close(); } }
  if (!EN) for (const fall of [0, 1, 3]) { const { ctx, p } = await open(b); const names0 = await p.evaluate(() => window.__rb.run.members.map((m) => m.name).sort().join());
    const out = await go(p, 4, fall), n = await pay(p); ok(n.length === 4 && /鍛錬/.test(n[3]) && !n.some((x) => /補充|呼び戻す/.test(x)), '2 主のあと（倒れ' + fall + '）の報酬：' + n.join('｜'));
    await p.click('#rvCards .rv-card[data-i="0"]'); await p.waitForTimeout(500); const t = await team(p);
    ok(t.m.length === 4 && t.m.map((m) => m.name).sort().join() === names0 && t.m.every((m) => m.hp === m.max && !m.fate && !m.chg) && !t.gone.length && out.every((o) => t.m.some((m) => m.name === o.name && m.up === o.up && m.max >= o.max)) && (fall ? /灯のそばに戻ってきた/.test(t.ev) && /が戻った$/.test(t.log) : !/戻/.test(t.ev)) && !/合流/.test(t.ev), (fall ? '3' : '5') + ' 倒れ' + fall + '人：同じ4人が全快でそろう ' + t.m.map((m) => m.name + m.hp + '/' + m.max).join(' ') + '「' + t.ev.slice(0, 90) + '」');
    if (fall === 1) { const s0 = JSON.stringify(t.m); await p.reload(); await p.waitForTimeout(400); await p.click('#cover'); await p.waitForTimeout(250); await p.click('#resume'); await p.waitForTimeout(700); const u = await team(p); ok(JSON.stringify(u.m) === s0 && !u.gone.length, '7 閉じて開き直しても同じ4人 ' + u.m.map((m) => m.name).join());
      const e = await p.evaluate(() => { const R = window.__rb; R.run.node = 19; R.expEnd(true, []); const m = JSON.parse(localStorage.getItem('rb-exp')); return { ach: m.ach, fal: m.hist[0].fal }; }); ok(e.ach.first && !e.ach.nofall && e.fal === 1, '6 一度倒れて戻った遠征：「誰も欠けず」は取れず、倒れた人数は1 ' + JSON.stringify(e)); }
    await ctx.close(); }
  if (!EN) { const { ctx, p } = await open(b); const out = await go(p, 4, 2); const nm = await p.evaluate(() => { const R = window.__rb, m = R.newMember('archer', 25); R.run.members.push(m); return m.name; }); await pay(p); await p.click('#rvCards .rv-card[data-i="0"]'); await p.waitForTimeout(500); const t = await team(p);
    ok(t.m.length === 4 && t.m.some((m) => m.name === nm) && t.m.some((m) => m.name === out[1].name) && t.gone.join() === out[0].name, '4 空き1つ：あとに倒れた' + out[1].name + 'だけ戻る ' + t.m.map((m) => m.name).join() + ' 残り ' + t.gone.join()); await ctx.close(); }
  if (!EN) { const { ctx, p } = await open(b); await go(p, 2, 1); await p.evaluate(() => { const R = window.__rb, c = R.run.choices.find((x) => x.type === 'battle') || R.run.choices[0], id = R.routeNodeId(c); R.run.map[id] = Object.assign({}, R.run.map[id], { rw: 'relic' }); R.run.pendId = id; R.expReward([]); }); await p.waitForTimeout(300);
    const n = await p.evaluate(() => [...document.querySelectorAll('#rvCards .rv-card .rv-txt b')].map((e) => e.textContent)); ok(/呼び戻す/.test(n[n.length - 1]), '2 主でない地点：欠けていれば「呼び戻す」（v5.10.96） ' + n.join('｜')); await ctx.close(); }
  { const { ctx, p } = await open(b); await go(p, 4, 0); await p.evaluate(() => { const R = window.__rb, c = R.run.choices[0], id = R.routeNodeId(c); R.run.map[id] = Object.assign({}, R.run.map[id], { rw: 'relic' }); R.run.members.forEach((m) => { m.hp = m.max; }); R.expEnterT(c); }); await p.waitForTimeout(600);
    await p.evaluate(() => { const b = document.getElementById('foeIntro'); if (b && !b.hidden) b.click(); }); await p.waitForTimeout(200);
    await p.click('#btnStart'); await p.waitForFunction(() => window.__rb.phase === 'choose', null, { timeout: 30000 });
    const who = await p.evaluate(() => { const R = window.__rb; R.enemy.hp = 1; R.enemy.def = 0; const back = R.grid[2].filter(Boolean)[0] || R.grid[1].filter(Boolean)[0]; back.hp = -999; R.run.members.forEach((m) => { m.atk = 99; }); return back.name; });
    await p.click('#btnStay'); await p.waitForFunction(() => window.__rb.phase === 'over' && !document.getElementById('runv').hidden, null, { timeout: 40000 }); await p.waitForTimeout(500);
    const L = await p.evaluate(() => [...document.querySelectorAll('#rvWin .ws-dead')].map((e) => e.textContent)), txt = L.join('／');
    if (EN) ok(!JA.test(txt) && / fell\. /.test(txt), '8 英語：' + txt); else ok(L.filter((x) => x.includes(who) && /倒れた/.test(x)).length === 1 && !/灯の光から外れた/.test(txt), '8 主に勝った画面の行：' + txt);
    await p.evaluate(() => { window.__rbPhaseFree = true; }); for (let k = 0; k < 8; k++) { if (await p.evaluate(() => { const c = document.querySelector('#rvCards .rv-card[data-i="0"]'); return !!c && c.getBoundingClientRect().height > 0 && getComputedStyle(document.getElementById('rvCards')).visibility !== 'hidden'; })) break; await p.evaluate(() => { (document.querySelector('#rvCards .rv-cta') || document.getElementById('runv')).click(); }); await p.waitForTimeout(400); }
    await p.evaluate(() => document.querySelector('#rvCards .rv-card[data-i="0"]').click()); await p.waitForTimeout(800); const t = await team(p);
    ok(t.m.length === 4 && t.m.every((m) => m.hp === m.max) && t.m.some((m) => EN || m.name === who) && !(EN && JA.test(t.ev)), '8 報酬のあと：' + who + 'が戻って4人とも全快「' + t.ev.slice(0, 140) + '」'); await ctx.close(); }
  ok(!errs.length, '7 ページのエラーなし ' + errs.slice(0, 3).join(' / '));
  await b.close(); console.log(fails ? '不合格 ' + fails : '全て合格'); process.exit(fails ? 1 : 0);
})();
