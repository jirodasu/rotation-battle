// v5.10.95 「第n章」「章の主」をやめて場所の名前と「主」に・地図の円の中は全部同じ青・地点3の大技は20
// 合格の基準：
//  1 遠征の画面（地図の全地点・戦闘の帯と「i」・主に勝ったあと・遊び方・図鑑・隊と深さ・実績）に「第n章」「章の主」「Chapter」が出ない
//  2 場所の名前は出る（地図の見出し・戦闘の札）。英語に日本語が残らない
//  3 地図のどの円も、中の色が同じ青。縁は 次に行ける＝金・いまいる＝白・強敵＝赤のまま
//  4 地点3の主ジャイアントの「ぶちかまし」は深さ1だけ19（v5.10.98。深さ2からは20＝v51098 で確かめる）、ほかの地点の威力は v5.10.93 のまま
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
const EN = process.env.RB_LANG === 'en', BAD = /第[0-9一二三四]章|章の主|[Cc]hapter|\bCh\.\d/, JA = /[ぁ-んァ-ヶ一-龠]/;
(async () => {
  const b = await launch(), errs = []; const c = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }), p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('rb-story', '1'); localStorage.setItem('rb-story2', '1'); window.__rbPhaseFree = true; }); await p.goto(testPage({ name: 't51095' + (EN ? 'e' : '') + '.html' })); await p.waitForTimeout(500);
  const all = async (tag, sel) => { await p.waitForTimeout(350); const t = await p.evaluate((sel) => [...document.querySelectorAll(sel)].map((e) => e.textContent + ' ' + [...e.querySelectorAll('[aria-label]')].map((x) => x.getAttribute('aria-label')).join(' ')).join(' '), sel); const m = BAD.exec(t), j = EN && JA.exec(t.replace(/日本語/g, '')); ok(t.length > 10 && !m && !j, '1 ' + tag + (m ? '：' + t.slice(Math.max(0, m.index - 20), m.index + 25) : '') + (j ? ' 日本語：' + t.slice(Math.max(0, j.index - 20), j.index + 40) : '')); return t; };
  await p.click('#cover'); await p.waitForTimeout(300); await p.click('#begin'); await p.waitForTimeout(600);
  const fills = new Set(), rims = { avail: new Set(), here: new Set(), el: new Set() };
  for (let st = 1; st <= 20; st++) { await p.evaluate((st) => { const R = window.__rb; let cur = 'start'; const path = []; for (let i = 1; i < st; i++) { const nx = R.ROUTE.nodes[cur].next; cur = nx[nx.length - 1 - (i % 2 ? 0 : nx.length - 1)]; path.push(cur); } R.run.path = path; R.run.hist = path.map(() => 'battle'); R.run.node = st - 1; R.run.choices = R.routeChoices(); R.expShowMap(st > 3 ? [] : []); }, st);
    const t = await all('地図 地点' + st, '#runv'); if (!EN) ok(t.includes(['祈りの間', '貝殻の書庫', '影の回廊', '灯の消えた礼拝堂', '魔王の眠る祭壇'][Math.floor((st - 1) / 4)]), '2 地点' + st + ' 場所の名前が出る');
    const f = await p.evaluate(() => [...document.querySelectorAll('svg.rt-a .rt-n.mk:has(.seal):not(.gone)')].map((g) => { const e = g.querySelector('.seal'), s = getComputedStyle(e); return { f: s.fill, r: s.stroke, c: g.getAttribute('class') }; })); f.forEach((x) => { fills.add(x.f); if (/\bhere\b/.test(x.c)) rims.here.add(x.r); else if (/\bel\b/.test(x.c)) rims.el.add(x.r); else if (/avail/.test(x.c)) rims.avail.add(x.r); }); }
  ok(fills.size === 1, '3 円の中は、選ばなかった道（灰色）のほかは同じ色 ' + [...fills]); ok(rims.here.size === 1 && [...rims.here][0] === 'rgb(255, 255, 255)' && ![...rims.avail].includes('rgb(255, 255, 255)') && ![...rims.el].some((x) => rims.avail.has(x)), '3 縁：いま ' + [...rims.here] + ' ／次 ' + [...rims.avail] + ' ／強敵 ' + [...rims.el]);
  // 主に勝ったあと（場所を抜ける）
  await p.evaluate(() => { const R = window.__rb; let cur = 'start'; const path = []; for (let i = 1; i < 4; i++) { cur = R.ROUTE.nodes[cur].next[0]; path.push(cur); } R.run.path = path; R.run.node = 3; R.run.choices = R.routeChoices(); const m = R.run.members.pop(); m.hp = 0; m.fate = 'fallen'; R.run.gone.push(m); const c = R.run.choices[0], id = R.routeNodeId(c); R.run.map[id] = Object.assign({}, R.run.map[id], { rw: 'relic' }); R.run.pendId = id; R.expReward([]); }); await p.waitForTimeout(300); await p.click('#rvCards .rv-card[data-i="0"]'); const pass = await all('主に勝って次の場所へ', '#runv'); ok(EN ? /Passed through/.test(pass) : /祈りの間を抜けた。灯が大きく燃えて、全員/.test(pass), '1 抜けた文');
  // 戦闘
  for (const st of [2, 4, 20]) { await p.evaluate((st) => { const R = window.__rb; let cur = 'start'; const path = []; for (let i = 1; i < st; i++) { cur = R.ROUTE.nodes[cur].next[0]; path.push(cur); } R.run.path = path; R.run.node = st - 1; path.concat(R.ROUTE.nodes[cur].next).forEach((x) => { if (R.run.map[x]) R.run.map[x] = Object.assign({}, R.run.map[x], { variant: null }); }); R.run.choices = R.routeChoices(); R.expEnterT(R.run.choices.find((c) => c.type === 'battle')); }, st); await p.waitForTimeout(900); const t = await all('戦闘 地点' + st, '#app .plate, #chapter, #foeIntro, #sheet, .sheet'); 
    if (st === 4) { const q = await p.evaluate(() => { const E = window.__rb.enemy, out = []; const w = (o) => { if (o && typeof o === 'object') { if (o.name === 'ぶちかまし') out.push(o.dmg); Object.values(o).forEach((v) => typeof v === 'object' && w(v)); } }; w(E.pattern || E.pat || E.acts); return out; }); ok(q.length && q.every((x) => x === 15), '4 ぶちかまし（v6.0.0 の深さ1の主は15）' + q); } }
  const d = await p.evaluate(() => window.__rb.EXP && window.__rb.EXP.dmg); if (d) ok(d.join() === '0.6,0.6,0.6,0.49,0.68,0.68,0.68,0.62,0.7,0.7,0.7,0.8,0.88,0.88,0.88,1.12,0.82,0.82,0.82,0.9', '4 地点ごとの威力 ' + d.join());
  await all('遊び方・設定・物語・図鑑（作ってある画面の文字）', '#help, #settings, .modal, [role="dialog"]');
  ok(!errs.length, 'ページのエラーなし ' + errs.slice(0, 3).join(' / ')); await b.close(); console.log(fails ? '不合格 ' + fails : '全て合格'); process.exit(fails ? 1 : 0);
})();
