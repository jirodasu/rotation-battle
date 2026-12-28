// v5.11.3（2026-12-28 Jiro さん承認）
// 合格の基準（測る前に決めたもの）：
//  1 運しだいの技：実際の結果が、札の「最悪」より悪くなる・札に無い仲間のHPが変わる、が0件（最後のターンも比べる）
//  2 倒れる当たり方があるときは、札に「倒れるかも」が出る。無いときは出ない
//  3 敵の予告の吹き出し：当たる仲間の名前が実際と同じ・隊にいない職業の名前が出ない・すべての狙い方で、盤に重ならず画面からはみ出さない
//  4 320・375・390px で札の文字が切れない・見出しに重ならない。ページのエラーなし
const { launch, testPage, OUT } = require('./_env'), fs = require('fs'), path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
const DIR = path.join(OUT, 'v5113'); fs.mkdirSync(DIR, { recursive: true });
const TIPS = JSON.stringify(Object.fromEntries('stars gauge bind entry charge pierce stamina trinity bench combo hmIntro lamp rel stayed mid highhp doom gate einfo swap23 swapmv whirl5 sup17 spd24 res20 cut21 fall27 entry26'.split(' ').map((k) => [k, 1])));
const closeTip = (p) => p.evaluate(() => { const t = document.getElementById('tip'); if (t && !t.hidden) document.getElementById('tipOk').click(); });
const settle = async (p) => { for (let i = 0; i < 400; i++) { const x = await p.evaluate(() => window.__rb.phase); if (x === 'choose' || x === 'over') return x; await p.waitForTimeout(40); await closeTip(p); } return '時間切れ'; };
const enter = (p, st, o) => p.evaluate(([st, o]) => { const R = window.__rb; R.beginExp('std', 1); let cur = 'start'; const path = []; for (let i = 1; i < st; i++) { cur = R.ROUTE.nodes[cur].next[0]; path.push(cur); } R.run.path = path; R.run.node = st - 1; R.run.relics = o.relics || []; R.run.choices = R.routeChoices(); R.expEnterT(R.run.choices.find((c) => c.type === 'battle'));
  const g = R.grid, us = o.lay.flat().filter(Boolean).map((k) => R.run.members.find((m) => m.name === k)); for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) { const k = o.lay[r][c]; g[r][c] = k ? us.find((u) => u.name === k) : null; }
  R.run.members.forEach((m) => { m.hp = Math.min(m.max, (o.hp && o.hp[m.name]) || m.max); }); R.enemy.pattern = o.pattern.map((a) => Object.assign({ glyph: '撃' }, a)); R.enemy.hp = R.enemy.max = o.ehp || 300; R.render(); }, [st, o]);
const read = (p, rot) => p.evaluate((rot) => { const R = window.__rb, L = rot ? R.outlook(R.previewGrid(), true, true) : R.outlook(R.grid, false, false), o = {}; window.__us = R.units().map((x) => x.u); window.__last = {}; window.__us.forEach((u) => { o[u.name] = [u.hp, u.hp]; let v = u.hp; window.__last[u.name] = v; Object.defineProperty(u, 'hp', { configurable: true, enumerable: true, get: () => v, set: (x) => { v = x; if (R.phase !== 'over') window.__last[u.name] = Math.max(0, x); } }); });   /* 勝った瞬間のHP：戦闘後の回復が入る前の値を覚える */ L.heals.forEach((h) => { o[h.u.name] = [h.from + h.g, h.from + h.g]; }); L.hurt.forEach((h) => { const v = Math.max(0, Math.min(h.u.max, h.u.hp + (h.heal || 0)) - h.d); o[h.u.name] = [v, h.luck ? h.hi : v]; });
  return { hp: o, foe: [L.leftBest == null ? L.left : L.leftBest, L.left], may: L.hurt.filter((h) => h.koM).map((h) => h.n), luck: !!L.o.maybe, card: [...document.querySelectorAll(rot ? '#ocRot [data-say]' : '#ocStay [data-say]')].map((e) => e.dataset.say).join('／') }; }, rot);
const real = (p) => p.evaluate(() => ({ hp: Object.assign({}, window.__last), foe: Math.max(0, window.__rb.enemy.hp) }));
const A = [['トワ', 'サギリ'], ['ネムリ', null], [null, 'オリ']], B = [['サギリ', 'ネムリ'], ['トワ', null], [null, 'オリ']], C = [[null, null], ['ネムリ', 'オリ'], ['トワ', 'サギリ']];
(async () => {
  const b = await launch(), errs = [];
  const open = async (w, h) => { const c = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' }), p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); await p.addInitScript((t) => { ['rb-story', 'rb-story2', 'rb-swapdemo'].forEach((k) => localStorage.setItem(k, '1')); localStorage.setItem('rb-tips', t); window.__rbPhaseFree = window.__rbNoFoeIntro = window.__rbBandAuto = true; }, TIPS);
    await p.goto(testPage({ name: 't5113.html' })); await p.waitForTimeout(400); await p.click('#cover'); await p.waitForTimeout(300); await p.click('#begin'); await p.waitForTimeout(500); return { c, p }; };
  let { c, p } = await open(390, 844), n = 0, last = 0, bad = [], mayN = 0, fell = 0, badMay = [];
  const rnd = [{ name: '乱れ打ち', rule: 'random', hits: 3, dmg: 6 }, { name: '二度打ち', rule: 'random', hits: 2, dmg: 9 }];
  for (let i = 0; i < 14; i++) for (const lay of [A, B]) {
    await enter(p, 3, { lay, pattern: rnd, relics: i % 3 ? [] : ['incense', 'cup'], ehp: i % 2 ? 300 : 26, hp: { トワ: 30, サギリ: 8 + i % 3 * 5, ネムリ: 14, オリ: 12 } }); await closeTip(p); await p.evaluate(() => document.getElementById('btnStart').click()); let ph = await settle(p);
    for (let t = 0; t < 2 && ph === 'choose'; t++) { await closeTip(p); const dis = await p.evaluate(() => document.getElementById('btnRotate').disabled), rot = !dis && t === 1 && i % 2 === 0, s = await read(p, rot);
      if (s.may.length) mayN++; if (s.may.length !== 0 !== /倒れるかも/.test(s.card)) badMay.push(s.card);
      await p.evaluate((r) => document.getElementById(r ? 'btnRotate' : 'btnStay').click(), rot); ph = await settle(p); const a = await real(p); n++; if (ph === 'over') last++;
      const d = Object.keys(s.hp).filter((k) => a.hp[k] < s.hp[k][0] || a.hp[k] > s.hp[k][1]).map((k) => k + ' 予告' + s.hp[k] + ' 実際' + a.hp[k]); if (a.foe < s.foe[0] || a.foe > s.foe[1]) d.push('敵 予告' + s.foe + ' 実際' + a.foe); if (d.length) bad.push(s.card + ' ⇒ ' + d.join('、'));
      Object.keys(a.hp).forEach((k) => { if (a.hp[k] === 0 && s.hp[k][1] > 0) { fell++; if (!s.may.includes(k)) badMay.push(k + 'が予告なしで倒れた'); } }); }
  }
  ok(n >= 25 && last >= 1 && !bad.length, '1 運しだいの技：' + n + 'ターン（最後のターン' + last + '）中、最悪より悪い・予告にない変化 ' + bad.length + ' ' + bad.slice(0, 3).join(' | '));
  ok(mayN >= 5 && fell >= 1 && !badMay.length, '2 「倒れるかも」：出た' + mayN + '回・実際に倒れた' + fell + '人・食い違い' + badMay.length + ' ' + badMay.slice(0, 3).join(' | '));
  await c.close();
  // 3 吹き出し
  const acts = [{ name: '突き', rule: 'lowhp', dmg: 9 }, { name: '大槌', rule: 'job', job: '騎士', dmg: 9 }, { name: 'かみつき', rule: 'job', job: '戦士', dmg: 9 }, { name: '潰し', rule: 'highhp', dmg: 9 }, { name: 'なぎ', rule: 'all', dmg: 5 }, rnd[0], { name: '尾', rule: 'back', dmg: 5 }, { name: '粉', rule: 'mid', dmg: 5 }, { name: '呼び寄せ', rule: 'lowhp', dmg: 6, vsEntered: 2 }, { name: '影縫い', rule: 'lowhp', dmg: 6, vsStayed: 2 }, { name: 'ため', rule: 'charge' }, { name: '縛り', rule: 'bind' }, { name: '祈り', rule: 'selfheal', rate: 0.12 }];
  for (const [w, h] of [[320, 568], [375, 667], [390, 844]]) {
    ({ c, p } = await open(w, h)); const ng = [];
    for (const lay of [A, C]) for (const a of acts) {
      await enter(p, 3, { lay, pattern: [a, a, a], hp: { トワ: 40, サギリ: 20, ネムリ: 15, オリ: 18 } }); await closeTip(p); await p.evaluate(() => { window.__rb.setTurn(2); document.getElementById('btnStart').click(); }); await settle(p); await closeTip(p);
      await p.click('#ticket'); await p.waitForTimeout(260);
      const q = await p.evaluate(() => { const d = document.getElementById('tkTip'), r = d.getBoundingClientRect(), B = document.getElementById('board').getBoundingClientRect(), R = window.__rb, L = R.outlook(R.grid, false, false); return { on: !d.hidden && d.classList.contains('on'), t: d.innerText, l: r.left, r: r.right, top: r.top, b: r.bottom, bd: B.top, hurt: L.hurt.map((h) => h.n) }; }), one = q.t.split('\n')[0];
      if (!q.on || q.l < 0 || q.r > w || q.top < 0 || q.b > q.bd + 1) ng.push(a.name + ' はみ出し・重なり ' + [q.l, q.r, q.top, q.b, q.bd].map(Math.round) + ' ' + q.t.split('\n').length + '行');
      if (/騎士/.test(q.t) || /undefined|null|×|　/.test(q.t)) ng.push(a.name + ' 文 ' + q.t);
      if (['lowhp', 'job', 'highhp'].includes(a.rule) && q.hurt.length === 1 && one !== '回さないと、' + q.hurt[0] + 'に当たる。') ng.push(a.name + ' 名前 ' + one + ' 札 ' + q.hurt);
      if (w === 390 && lay === A) console.log('      ' + a.name + '：' + q.t.replace(/\n/g, '／')); if (a.vsEntered || a.vsStayed) await p.screenshot({ path: path.join(DIR, 'tip' + w + '-' + (lay === A ? 'A' : 'C') + (a.vsEntered ? 'e' : 's') + '.png') });
    }
    ok(!ng.length, '3 ' + w + '×' + h + ' 吹き出し（狙い方' + acts.length + '種×並び2つ） ' + ng.slice(0, 5).join(' | '));
    // 4 札
    const cut = []; for (const lay of [A, B, C]) { await enter(p, 3, { lay, pattern: rnd, ehp: 120, hp: { トワ: 30, サギリ: 10, ネムリ: 12, オリ: 13 } }); await closeTip(p); await p.evaluate(() => document.getElementById('btnStart').click()); await settle(p); await closeTip(p); await p.waitForTimeout(350); await p.screenshot({ path: path.join(DIR, 'card' + w + '-' + [A, B, C].indexOf(lay) + '.png') });
      cut.push(...await p.evaluate(() => { const o = []; ['btnRotate', 'btnStay'].forEach((id) => { const B = document.getElementById(id), q = B.getBoundingClientRect(), g = document.createRange(), T = B.querySelector('.oc-tag'), H = B.querySelector('.oc-h'); B.querySelectorAll('.oc-r:not(.oc-pad), .oc-tag').forEach((e) => { if (!e.offsetParent || getComputedStyle(e).visibility === 'hidden') return; g.selectNodeContents(e); const t = g.getBoundingClientRect(); if (t.width && (t.left < q.left || t.right > q.right)) o.push(id + ' ' + e.textContent); }); if (T && H) { const a = T.getBoundingClientRect(); g.selectNodeContents(H); const h = g.getBoundingClientRect(); if (a.left < h.right - 1 && a.right > h.left && a.top < h.bottom - 2 && a.bottom > h.top + 2) o.push(id + ' 帯が見出しに重なる'); } }); return o; })); }
    ok(!cut.length, '4 ' + w + '×' + h + ' 札の文字切れ・重なりなし ' + cut.join('、')); await c.close();
  }
  ok(!errs.length, 'ページのエラーなし ' + errs.slice(0, 3).join(' / ')); await b.close(); console.log(fails ? '不合格 ' + fails : '全て合格'); process.exit(fails ? 1 : 0);
})();
