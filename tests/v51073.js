// v5.10.73（2026-12-21 承認）：報酬「手当て」→「鍛錬」（全快なし・最大HP+3だけ）／休息は呼び戻すだけ・呼び戻せないときは地図で灰色
// 合格の基準（測る前に決めたもの）：
//  1 勝利の報酬に「鍛錬」の行があり、「手当て」「全快」の文字がない。右端は「最大HP / +3」
//  2 鍛錬を選ぶと、全員の最大HPが+3、いまのHPは変わらない（全快しない）。run.tend が1増える
//  3 倒れた仲間がいないとき、地図の休息の札は押せない（disabled）、地図の地点も選べない（data-pick なし）。expEnter は進まない
//  4 倒れた仲間がいるとき、休息の札は押せて「呼び戻す　名前」が出る。休息の画面の札は「呼び戻す」の1枚だけ（全快・突入技を鍛えるは出ない）
//  5 遊び方の説明（ヘルプ）に「全快」か「1人の突入技を鍛える」が残っていない。ページのエラーなし
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
(async () => {
  const b = await launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { window.__rbPhaseFree = true; });
  await p.goto(testPage({ name: 't51073.html' })); await p.waitForTimeout(400);
  await p.click('#cover'); await p.waitForTimeout(300); await p.click('#begin'); await p.waitForTimeout(800);
  for (let i = 0; i < 6 && !(await p.evaluate(() => !!(window.__rb.run && window.__rb.run.map))); i++) { await p.evaluate(() => { const c = document.querySelector('#rvCards .rv-card[data-i="0"], #rvCards .rv-cta'); if (c) c.click(); const g = document.getElementById('rvGo'); if (g) g.click(); }); await p.waitForTimeout(600); }
  // 1・2 報酬
  const pre = await p.evaluate(() => { const R = window.__rb.run; R.members.forEach((m) => { m.hp = Math.max(1, m.max - 10); }); const c = R.choices[0], id = window.__rb.routeNodeId(c); R.map[id] = Object.assign({}, R.map[id], { rw: 'relic' }); R.pendId = id; window.__rb.expReward([]); return { hp: R.members.map((m) => m.hp), max: R.members.map((m) => m.max), tend: +R.tend || 0 }; });
  await p.waitForTimeout(500);
  const rows = await p.evaluate(() => [...document.querySelectorAll('#rvCards .rv-card')].map((c) => ({ i: c.dataset.i, t: c.innerText.replace(/\s+/g, ' '), lab: (c.querySelector('.rw-lab') || {}).textContent, num: (c.querySelector('.rw-num') || {}).textContent })));
  const tr = rows.find((r) => /鍛錬/.test(r.t));
  ok(tr && !rows.some((r) => /手当て|全快/.test(r.t)) && /^(全員の)?最大HP$/.test(tr.lab) && tr.num === '+3', '1 報酬に「鍛錬」（最大HP +3）。手当て・全快の文字なし ' + JSON.stringify(rows.map((r) => r.t.slice(0, 24))));
  if (tr) { await p.evaluate((i) => document.querySelector('#rvCards .rv-card[data-i="' + i + '"]').click(), tr.i); await p.waitForTimeout(700); }
  const post = await p.evaluate(() => { const R = window.__rb.run; return { hp: R.members.map((m) => m.hp), max: R.members.map((m) => m.max), tend: +R.tend || 0 }; });
  ok(post.max.every((v, k) => v === pre.max[k] + 3) && post.hp.every((v, k) => v === pre.hp[k]) && post.tend === pre.tend + 1, '2 最大HP+3・HPはそのまま・回数+1 ' + JSON.stringify({ pre, post }));
  // 3 倒れた仲間なし：休息が選べない
  const mapNoFall = async () => p.evaluate(() => {
    const R = window.__rb.run, ids = Object.keys(window.__rb.ROUTE.nodes);
    // 休息を含む選択肢を作る（地図の中から、休息の地点とその手前の戦闘の地点を探す）
    const N = window.__rb.ROUTE.nodes, restId = ids.find((id) => N[id].kind === 'camp' && N[id].step >= 2 && R.map[id] && R.map[id].camp === 'rest');
    return restId;
  });
  const restId = await mapNoFall();
  const st = await p.evaluate((rid) => {
    const R = window.__rb.run, N = window.__rb.ROUTE.nodes, n = N[rid];
    const prev = Object.keys(N).find((id) => N[id].next.includes(rid));
    R.path = []; let cur = prev; const back = []; while (cur && cur !== 'start') { back.unshift(cur); cur = Object.keys(N).find((id) => N[id].next.includes(cur)); }
    R.path = back; R.node = n.step - 1; R.choices = window.__rb.routeChoices();
    window.__rb.expShowMap([]);
    const i = R.choices.findIndex((c) => c.type === 'rest');
    const card = document.querySelector('#rvCards .rv-card[data-i="' + i + '"]');
    const pickEl = document.querySelector('#rvTrack [data-pick="' + i + '"]');
    window.__rb.routePick(i);
    const entered = window.__rb.expEnterT(R.choices[i]);
    return { i, n: R.choices.length, types: R.choices.map((c) => c.type), dis: card ? card.disabled : null, txt: card ? card.innerText.replace(/\s+/g, ' ') : '', pick: !!pickEl, sel: window.__rb.run && document.querySelector('#rvCards .rv-card.sel') ? document.querySelector('#rvCards .rv-card.sel').dataset.i : null, entered };
  }, restId);
  ok(st.i >= 0 && st.dis === true && !st.pick && st.sel !== String(st.i) && st.entered === false, '3 倒れた仲間なし：休息の札は押せず、地点も選べず、進めない ' + JSON.stringify(st));
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT });
  // 4 倒れた仲間あり
  const nm = await p.evaluate(() => { const R = window.__rb.run, a = R.members[1]; a.hp = 0; a.fate = 'fallen'; a.lastWord = 'x'; R.gone.push(a); R.members = R.members.filter((m) => m !== a); window.__rb.expShowMap([]); return a.name; });
  await p.waitForTimeout(300);
  const st2 = await p.evaluate(() => { const R = window.__rb.run, i = R.choices.findIndex((c) => c.type === 'rest'), card = document.querySelector('#rvCards .rv-card[data-i="' + i + '"]'); return { i, dis: card.disabled, txt: card.innerText.replace(/\s+/g, ' '), pick: !!document.querySelector('#rvTrack [data-pick="' + i + '"]') }; });
  ok(!st2.dis && st2.pick && st2.txt.includes(nm), '4 倒れた仲間あり：休息の札が押せて名前（' + nm + '）が出る ' + st2.txt.slice(0, 60));
  if (process.env.SHOT2) await p.screenshot({ path: process.env.SHOT2 });
  await p.evaluate(() => window.__rb.expRestT({ step: 3 })); await p.waitForTimeout(500);
  const rc = await p.evaluate(() => [...document.querySelectorAll('#rvCards .rv-card')].filter((c) => +c.dataset.i >= 0).map((c) => c.innerText.replace(/\s+/g, ' ')));
  ok(rc.length === 1 && /呼び戻す/.test(rc[0]) && rc[0].includes(nm), '4 休息の画面は「呼び戻す」の1枚だけ ' + JSON.stringify(rc));
  const help = await p.evaluate(() => document.body.innerHTML.includes('「全快」か「1人の突入技を鍛える」'));
  ok(!help, '5 説明に古い休息の文がない');
  ok(!errs.length, '5 ページのエラーなし ' + errs.join(' / '));
  await b.close(); console.log(fails ? '不合格 ' + fails + ' 件' : '全て合格'); process.exit(fails ? 1 : 0);
})();
