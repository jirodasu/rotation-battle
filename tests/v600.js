// v6.0.0 深さ1〜5を続けて潜る20地点の遠征：引き継ぎ・隊の解放・1度だけのやり直し・結果の記録
//  1 初めての人：標準の隊だけ。深さ2・3・4を越えて終わると 速攻・堅守・双魔 が開き、結果の画面に出る
//  2 前から遊んでいる人：開いていた隊・踏破の記録が残る。10地点の途中保存は終わり、知らせは1回だけ
//  3 深さ2に入ったあとの負けで「やり直す」が出る。選ぶと、入ったときの隊・HP・レリック・成長・地図に戻る。2回目の負けには出ない。閉じて開き直しても同じ
//  4 深さ1の負けには出ない。「ここで終わる」で終わりの画面。やり直した遠征は「誰も欠けず」にならない
//  5 英語で、お知らせ・やり直し・深さごとの物語・結末・図鑑・記録に日本語が残らない（RB_LANG=en）
process.env.RB_V6NOTE = '1';
const { launch, testPage } = require('./_env');
let ng = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) ng++; };
const EN = process.env.RB_LANG === 'en', JA = /[ぁ-んァ-ヶ一-龠]/;
(async () => {
  const b = await launch(), url = testPage({ name: 't600' + (EN ? 'e' : '') + '.html' }), errs = [];
  const open = async (seed) => { const c = await b.newContext({ viewport: { width: 375, height: 667 }, reducedMotion: 'reduce' }), p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript((s) => { const k = { 'rb-story': '1', 'rb-story2': '1', 'rb-firstmap': '1' }; Object.assign(k, s); if (localStorage.getItem('t-seeded')) return; localStorage.setItem('t-seeded', '1'); /* 開き直したときに、昔の保存を書き戻さない（v6.4.0）。file:// の再読み込みでは sessionStorage が消えることがあるので、印は localStorage に置く（v6.4.3） */ for (const x in k) localStorage.setItem(x, k[x]); }, seed || {}); await p.goto(url); await p.waitForTimeout(400); return p; };
  const LS = (p, k) => p.evaluate((x) => JSON.parse(localStorage.getItem(x) || 'null'), k);
  const start = async (p) => { await p.click('#cover').catch(() => {}); await p.waitForTimeout(200); await p.click('#begin'); await p.waitForTimeout(400); };
  const txt = (p, s) => p.evaluate((q) => document.querySelector(q).innerText, s);
  // 地点 n まで進んだことにして（主を倒した直後と同じ流れ）、その先の戦闘で負ける
  const go = (p, n) => p.evaluate((k) => { const R = window.__rb, r = R.run; r.node = k - 1; r.depth = R.dvDT(k); r.pendId = null; r.path = []; R.expAdvanceT([]); }, n);
  const lose = async (p) => { await p.evaluate(() => { const R = window.__rb; R.expEnterT(R.run.choices.find((x) => x.type === 'battle')); }); await p.waitForTimeout(300); await p.evaluate(() => { const t = document.getElementById('tip'); if (t) t.hidden = true; document.getElementById('btnStart').click(); });
    await p.waitForFunction(() => window.__rb.phase === 'choose', null, { timeout: 30000 }); await p.evaluate(() => { const R = window.__rb; R.run.members.forEach((m) => { m.hp = 0; }); R.finishT('lose'); }); };
  const press = async (p) => { await p.waitForTimeout(300); await p.evaluate(() => { document.getElementById('next').click(); }); await p.waitForTimeout(400); };
  {
    const p = await open(); await start(p);
    ok(await p.evaluate(() => !!window.__rb.run && window.__rb.run.sq === 'std' && window.__rb.run.f === 20 && window.__rb.ROUTE.nodes && true), '1 初めての人は、隊を選ばず標準で始まる');
    await lose(p); await press(p); const t = await txt(p, '#runv'); ok(!/やり直/.test(t.replace(/やり直しなし/g, '')) && !/Restart/.test(t), '4 深さ1の負けには、やり直しが出ない');
    ok(!(await LS(p, 'rb-exp-save')), '4 遠征が終わると途中保存は消える'); await p.context().close();
  }
  for (const [node, id, nm] of [[8, 'fast', '速攻の隊'], [12, 'guard', '堅守の隊'], [16, 'twin', '双魔の隊']]) {
    const p = await open(); await start(p); await go(p, node); await lose(p); await press(p);
    let t = await txt(p, '#runv'); ok(EN ? /Restart Depth/.test(t) && !JA.test(t) : /最初からやり直す/.test(t), '3 地点' + node + 'のあとの負けで、やり直しが出る' + (EN ? ' ' + (t.match(/.{0,12}[ぁ-んァ-ヶ一-龠].{0,12}/) || '') : ''));
    await p.click('#runv .rv-skip[data-i="-1"]'); await p.waitForTimeout(500); t = await txt(p, '#runv'); const m = await LS(p, 'rb-exp');
    ok((EN || t.includes(nm)) && m.deep.std === node / 4 && m.ach[{ fast: 'mid', guard: 'd3', twin: 'd4' }[id]] === 1 && !m.ach.first, '1 深さ' + node / 4 + 'を越えて終わると ' + nm + ' が開く');
    if (EN) ok(!JA.test(t), '5 結果の画面 ' + (t.match(/.{0,12}[ぁ-んァ-ヶ一-龠].{0,12}/) || '')); 
    const sq = await p.evaluate(() => window.__rb.sqOpenT()); ok(sq.join() === ['std', 'fast', 'guard', 'twin'].slice(0, node / 4).join(), '1 開いている隊 ' + sq); await p.context().close();
  }
  {
    const p = await open(); await start(p); await p.evaluate(() => { const r = window.__rb.run; r.members[0].hp = 9; r.members[1].bonus.hp = 6; r.relics.push('bell'); r.ft = { warrior: 5 }; });
    await go(p, 4); const pick = () => p.evaluate(() => { const r = window.__rb.run; return JSON.stringify([r.node, r.depth, r.members.map((m) => [m.job, m.hp, m.max, m.r, m.c, m.entry, m.bonus]), r.relics, r.map, r.ft, r.rests, r.chRests, r.path, r.choices.map((c) => c.type)]); });
    const a = await pick(); await p.evaluate(() => { const r = window.__rb.run; r.relics.push('whet'); r.members[2].hp = 1; r.members[3].bonus.hp = 9; r.ft.warrior = 99; r.rests = 3; });
    await lose(p); await press(p); const sv = await LS(p, 'rb-exp-save'); ok(sv && sv.run.rt === 1 && sv.run.node === 4 && !sv.battle, '3 負けた時点で、戻ったあとの状態が保存される');
    await p.click('#rvCards .rv-card'); await p.waitForTimeout(500); const z = await pick(); ok(z === a, '3 入ったときの隊・HP・レリック・成長・地図に戻る');
    if (z !== a) console.log(a.slice(0, 900), '\n', z.slice(0, 900));
    await p.reload(); await p.waitForTimeout(500); await p.click('#cover').catch(() => {}); await p.waitForTimeout(200); if (await p.evaluate(() => !document.getElementById('cover').classList.contains('out'))) await p.click('#resume', { timeout: 5000 }); await p.waitForTimeout(500); ok((await pick()) === a, '3 閉じて開き直しても同じ');
    await go(p, 8); await lose(p); await press(p); ok(!/最初からやり直す|Restart/.test(await txt(p, '#runv')) && !(await LS(p, 'rb-exp-save')), '3 2回目の負けには出ず、遠征が終わる'); await p.context().close();
  }
  {
    const p = await open(); await start(p); await go(p, 4); await p.evaluate(() => { window.__rb.run.rt = 1; }); await p.evaluate(() => { const R = window.__rb; R.run.node = 19; R.run.gone = []; R.expEndT(true, []); }); await p.waitForTimeout(400);
    const m = await LS(p, 'rb-exp'); ok(m.clears === 1 && m.deep.std === 5 && m.ach.first && !m.ach.nofall, '4 やり直して踏破：踏破は数え、「誰も欠けず」にはならない'); await p.context().close();
  }
  const OLD = (o) => ({ 'rb-exp': JSON.stringify(Object.assign({ runs: 12, clears: 3, best: 10, ach: { mid: 1, first: 1 }, won: { 'std:1': 2, 'std:2': 1 }, bought: {}, spent: 0, zk: { seen: { rat: 1 }, kill: { rat: 4 }, talk: {} } }, o)) });
  {
    const p = await open(Object.assign(OLD({}), { 'rb-exp-save': JSON.stringify({ v: '5.11.3', rseed: 1, uidSeq: 4, run: { mode: 'exp', node: 5, depth: 2, members: [{ uid: 1, job: 'warrior', hp: 3, max: 30 }] }, battle: { at: 'choose' } }) }));
    ok(await p.evaluate(() => document.getElementById('resume').hidden) && !(await LS(p, 'rb-exp-save')), '2 10地点の途中保存は終わり、「続きから」は出ない');
    await start(p); let t = await txt(p, '#runv'); ok(EN ? /A new expedition/.test(t) && /has ended/.test(t) && !JA.test(t) : /新しい遠征/.test(t) && /終わりになりました/.test(t), '2 お知らせが出る ' + (EN ? (t.match(/.{0,12}[ぁ-んァ-ヶ一-龠].{0,12}/) || '') : ''));
    await p.click('#runv .rv-skip[data-i="-1"]'); await p.waitForTimeout(400); t = await txt(p, '#runv'); ok((await p.evaluate(() => window.__rb.sqOpenT())).join() === 'std,fast,guard' && (EN || /どの隊で下る/.test(t)), '2 開いていた隊は、開いたまま'); if (EN) ok(!JA.test(t), '5 出発の準備 ' + (t.match(/.{0,12}[ぁ-んァ-ヶ一-龠].{0,12}/) || ''));
    const m = await LS(p, 'rb-exp'); ok(m.runs === 12 && m.clears === 3 && m.won['std:1'] === 2 && m.zk.kill.rat === 4, '2 これまでの記録は、そのまま');
    await p.click('#runv .rv-aux'); await p.waitForTimeout(300); t = await txt(p, '#runv'); ok(EN ? !JA.test(t) : /前の遠征で踏破3回/.test(t), '2 記録の画面に、前の遠征の踏破が分けて出る ' + (EN ? (t.match(/.{0,12}[ぁ-んァ-ヶ一-龠].{0,12}/) || '') : ''));
    await p.reload(); await p.waitForTimeout(400); await start(p); ok(!/新しい遠征|A new expedition/.test(await txt(p, '#runv')), '2 知らせは1回だけ'); await p.context().close();
  }
  { const p = await open(OLD({ ach: { mid: 1, first: 1, nofall: 1 } })); ok((await p.evaluate(() => window.__rb.sqOpenT())).join() === 'std,fast,guard,twin', '2 勲章を3枚持っていた人には、双魔も開く'); await p.context().close(); }
  { const p = await open(OLD({ clears: 0, best: 2, ach: {}, won: {} })); ok((await p.evaluate(() => window.__rb.sqOpenT())).join() === 'std', '2 開いていなかった人は、標準だけ'); await p.context().close(); }
  if (EN) {   // 物語・結末・道中のひとこと・図鑑を全部出して、日本語が残らないか
    const p = await open(OLD({})); await p.click('#cover').catch(() => {}); await p.waitForTimeout(200);
    const r = await p.evaluate(async () => { const R = window.__rb, bad = [], J = /[ぁ-んァ-ヶ一-龠？]/, z = () => new Promise((f) => setTimeout(f, 0)); for (const t of R.dvAllT()) if (J.test(t)) bad.push(t);
      R.dbgAll(); document.getElementById('storyBtn').hidden = false; document.getElementById('storyBtn').click(); await z(); await z(); { const t = document.getElementById('storyList').innerText; if (J.test(t)) bad.push('物語の一覧 ' + t.split('\n').filter((x) => J.test(x)).join('|')); } document.getElementById('slX').click();
      document.getElementById('zukanBtn').click(); await z(); for (const tab of ['zkT0', 'zkT1']) { document.getElementById(tab).click(); await z(); await z(); const n = document.querySelectorAll('#zkGrid .zk-card').length; for (let i = 0; i < n; i++) { document.getElementById(tab).click(); await z(); document.querySelectorAll('#zkGrid .zk-card')[i].click(); await z(); await z(); const t = document.getElementById('zkDetail').innerText; if (J.test(t)) bad.push('図鑑 ' + t.split('\n').filter((x) => J.test(x)).join('|')); } }
      return bad; }); ok(!r.length, '5 物語・図鑑に日本語が残らない ' + r.slice(0, 12).join(' // ')); await p.context().close();
  }
  ok(!errs.length, 'ページのエラーなし ' + errs.slice(0, 3).join(' / ')); await b.close(); if (!EN) { console.log('-- 英語'); const r = require('child_process').spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { RB_LANG: 'en' }), stdio: 'inherit' }); if (r.status) ng++; }
  console.log(ng ? '不合格 ' + ng + ' 件' : '全て合格'); process.exit(ng ? 1 : 0);
})();
