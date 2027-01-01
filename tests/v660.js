// v6.6.0 新しい物語「また揺れたら」（枚数・はみ出し・英語は v601・v561・v611）
//  1 名前の札は、どの深さでも本名（前の版のあだ名・線・かすれが無い）。足もとの影も消えない
//  2 古い設定の文（名前が消える・最初の灯・修繕座）が、ゲームの中に残っていない。英語の文に印の書きまちがいが無い
//  3 隊ごとの主役と相手役の全部の組で、深さ1〜4の会話が出る。オリのいる隊だけ、深さ4で神官の手を取る
//  4 結末：拾う物は主役ごと、灯を置いた人のひとことは置いた人ごとに変わる。倒れて町へ戻った仲間は、灯を置かない・物を拾わない
//  5 揺れは物語の3枚だけ。動きを減らす設定では揺れない
//  6 結末は、主役と置いた人の組ごとに初めての1回だけ流れる。前の版の途中の遠征（選んだ人あり）も結末まで進む
const { launch, testPage } = require('./_env'), fs = require('fs'), path = require('path');
let ng = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) ng++; };
const NAME = { warrior: 'トワ', samurai: 'サギリ', witch: 'ネムリ', cleric: 'オリ', archer: 'ツムギ', knight: 'カスガイ', monk: 'ニカワ' };
const ITEM = { warrior: '兄の兜', archer: '青い羽の矢筒', cleric: '師匠の手紙', samurai: '古い金貨', witch: '光るきのこ', knight: '知らない名前の札', monk: '扉の小さな金具' };
const PUT = { warrior: 'よく寝ろ', samurai: '三歩下がる', witch: 'よく眠れて', cleric: 'おやすみなさい', archer: '寝てる子は', knight: '魔王、就寝', monk: '小声でも' };
const SQ = { warrior: 'std', samurai: 'std', witch: 'std', cleric: 'std', archer: 'fast', knight: 'guard', monk: 'guard' };
(async () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8').split('\n').filter((l) => l.length < 60000 && !/^\s*(\/\/|\/\*)/.test(l)).map((l) => l.replace(/\/\*.*?\*\//g, '').replace(/ {2,}\/\/ .*$/, '')).join('\n');
  const old = ['「最初の灯」', '元の名前', '名前を取り戻', '名前を取られ', '修繕座', '消された名前', '呼べない名前', '敵になった仲間', '敵になった師匠', '灯の光から外れた', 'First Flame', 'Hey, you there'].filter((w) => src.includes(w));
  ok(!old.length, '2 古い設定の文が残っていない ' + old); ok(!/<\s*<br>|<br>em>/.test(src), '2 英語の印の書きまちがいが無い');
  const b = await launch(), errs = [], url = testPage({ name: 'v660.html' });
  const open = async (rm) => { const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: rm })).newPage(); p.on('pageerror', (e) => errs.push(e.message)); await p.addInitScript(() => { window.__rbDive = true; }); await p.goto(url); await p.waitForTimeout(500); await p.evaluate(() => { document.getElementById('cover').hidden = true; document.body.classList.remove('is-cover'); }); return p; };
  let p = await open('reduce');
  { const bad = []; for (const x of Object.keys(NAME)) for (const n of [2, 5, 9, 13, 17, 19]) { const r = await p.evaluate(([sq, x, n]) => { const R = __rb; R.beginExp(sq, 1); const r = R.run; r.node = n; r.depth = R.dvDT(n + 1); r.dvx = x; r.dvs = Math.floor(n / 4); r.enemy = R.expEnemy(n + 1, null, 0); document.getElementById('runv').hidden = true; R.toPrepForTest(); R.render(); return [...document.querySelectorAll('#board .tok')].filter((t) => t.querySelector('.nm')).map((t) => { const u = R.units().map((v) => v.u).find((v) => v.uid === t.dataset.id), e = t.querySelector('.nm'); return [u.name, e.querySelector('b').textContent, /cut/.test(e.className), t.querySelectorAll('.cb-sh').length]; }); }, [SQ[x], x, n]); if (r.length !== 4 || r.some((q) => q[0] !== q[1] || q[2] || q[3] !== 1)) bad.push(x + n + JSON.stringify(r)); }
    ok(!bad.length, '1 どの深さでも本名・影あり ' + bad.slice(0, 2)); }
  const pages = async () => { const o = []; for (let i = 0; i < 12; i++) { const r = await p.evaluate(() => { const g = (i) => document.getElementById(i); if (g('story').hidden) return null; const q = { t: g('stTxt').innerText.replace(/\n+/g, '／'), q: /nq/.test(g('story').className + g('stArt').className), ask: !g('stAsk').hidden }; (q.ask ? g(window.__pick || 'stAskX') : g('stGo').hidden ? g('story') : g('stGo')).click(); return q; }); if (!r) break; o.push(r); await p.waitForTimeout(20); } return o; };
  const dive = async (sq, x) => { const o = []; await p.evaluate(([sq, x]) => { const R = __rb; R.beginExp(sq, 1); document.getElementById('runv').hidden = true; R.run.ft = { [x]: 9 }; R.run.dvx = x; }, [sq, x]); for (const n of [4, 8, 12, 16]) { await p.evaluate((n) => __rb.goT(n), n); await p.waitForTimeout(40); o.push(await pages()); } return o; };
  { const bad = []; let n = 0; for (const [sq, jobs] of await p.evaluate(() => ['std', 'fast', 'guard', 'twin'].map((q) => [q, __rb.dvJobsT(q)]))) for (const x of jobs) { await p.evaluate(() => localStorage.setItem('rb-dive-st7', '{}')); const r = await dive(sq, x); n++; const all = r.flat().map((q) => q.t).join('｜');
      if (r.map((q) => q.length).join() !== '4,4,4,7' || /\{|undefined/.test(all) || /オリが、神官の手を取った/.test(all) !== jobs.includes('cleric') || !all.includes(NAME[x] + 'がさがしていた') || !r[3][5].ask) bad.push(sq + x + r.map((q) => q.length)); if (r.flat().some((q) => q.q)) bad.push('揺れ' + x); }
    ok(n >= 11 && !bad.length, '3 主役と相手役の' + n + '組で話がそろう ' + bad.slice(0, 3)); }
  { const bad = []; const end = async (sq, x, c, dead) => { await p.evaluate(([sq, x, c, dead]) => { const R = __rb; localStorage.setItem('rb-dive-st7', '{}'); R.beginExp(sq, 1); document.getElementById('runv').hidden = true; Object.assign(R.run, { ft: { [x]: 9 }, dvx: x, dvc: c }); R.openEndT(dead); }, [sq, x, c, dead]); await p.waitForTimeout(30); return (await pages()).map((q) => q.t); };
    for (const x of Object.keys(NAME)) for (const c of ['x', 'y']) { const t = await end(SQ[x], x, c, []), who = t[2].split('／')[0], j = Object.keys(NAME).find((k) => NAME[k] === who); if (t.length !== 6 || (c === 'x') !== (who === NAME[x]) || !t[1].startsWith(who) || !t[2].includes(PUT[j]) || !t[4].includes(ITEM[x]) || t[5].includes('今度は、' + who)) bad.push(x + c + t.join('｜')); }
    for (const [c, dead] of [['x', ['トワ']], ['y', ['オリ']], ['y', ['トワ', 'オリ']], ['x', ['オリ', 'ネムリ', 'サギリ']]]) { const t = await end('std', 'warrior', c, dead); if (t.length !== 7 || dead.some((d) => t[1].startsWith(d) || t[2].startsWith(d) || t[5].includes(d + 'は'))) bad.push(c + dead + t.join('｜')); }
    ok(!bad.length, '4 拾う物・灯を置いた人のひとこと・倒れた仲間 ' + bad.slice(0, 2)); }
  await p.context().close(); p = await open('no-preference');
  { await p.evaluate(() => localStorage.setItem('rb-dive-st7', '{}')); const r = await dive('std', 'warrior'), f = r.map((q) => q.map((z, i) => (z.q ? i + 1 : 0)).filter(Boolean).join()).join('/'); ok(f === '1/1//4', '5 揺れるのは、深さ1と2の1枚目・深さ4の大地震の1枚だけ ' + f);
    ok(await p.evaluate(() => { __rb.render(); return !document.querySelector('#stage .nq1, #board .nq1, .nq2, .nq3') || document.getElementById('story').hidden; }), '5 戦闘の画面は揺れない'); }
  { const fin = (x, c) => p.evaluate(([x, c]) => { const R = __rb; R.beginExp('std', 1); Object.assign(R.run, { node: 19, ft: { [x]: 9 }, dvx: x, dvc: c }); R.expEndT(true, []); return !document.getElementById('story').hidden; }, [x, c]); const o = [];
    for (const [x, c] of [['warrior', 'x'], ['warrior', 'x'], ['warrior', 'y'], ['samurai', 'x'], ['samurai', 'x']]) { o.push(await fin(x, c)); await pages(); await p.waitForTimeout(60); } ok(o.join() === 'true,false,true,true,false', '6 結末は、組ごとに初めての1回だけ ' + o); }
  ok(!errs.length, 'エラーなし ' + errs.slice(0, 2)); await b.close(); console.log(ng ? '不合格 ' + ng + ' 件' : '全て合格'); process.exit(ng ? 1 : 0);
})();
