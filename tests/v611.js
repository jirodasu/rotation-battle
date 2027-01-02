// v6.1.0 仲間の話（踏破するたびに、主役と相棒の話が1話ずつ進む）。
// 合格の基準（指示書 2026-12-29）：
//  1 踏破で主役と相棒の2人が1話ずつ進み、負けでは進まない
//  2 3話終わった人の番は、同じ隊の「開いた話が少ない人→隊の並び順」に回る。1回で同じ人を2つ進めない。隊の全員が終わっていても止まらず、ほかの隊に残っていれば1行出す
//  3 踏破の直後にページを開き直しても、開いた話が残り、二重に進まない
//  4 cs の無い古い保存・こわれた cs でも起動する（全員0話、または直して読む）
//  5 札は1枚ずつ（主役→相棒→結果）。「あとで」は一覧に「まだ読んでいない」。次の札は、読んでいない前の話から
//  6 21話を読むと最後の1話「灯の番」が開き、17枚を最後まで進む（v6.6.0）
//  8 英語：21話・札・一覧・最後の1話に日本語が残らず、せりふは2行まで・はみ出さない
//  7 21話の全部のせりふが 320×568・390×844 で2行まで・はみ出さない。表情の絵が出る
const { launch, testPage, OUT } = require('./_env');
const fs = require('fs'), path = require('path');
const enUrl = () => { testPage(); fs.writeFileSync(path.join(OUT, 't611en.html'), fs.readFileSync(path.join(OUT, 't.html'), 'utf8').replace(/<script>window\.__rbLang = "[a-z]+";<\/script>/, '<script>window.__rbLang = "en";</script>')); return 'file://' + path.join(OUT, 't611en.html'); };
let ng = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) ng++; };
const J = ['warrior', 'knight', 'samurai', 'archer', 'witch', 'cleric', 'monk'];
(async () => {
  const b = await launch(), errs = [];
  const open = async (meta, o = {}) => { const c = await b.newContext({ viewport: { width: o.w || 390, height: o.h || 844 }, reducedMotion: 'reduce', hasTouch: true }), p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript(([m, t]) => { if (t) window.__rbTalk = true; if (!localStorage.getItem('test-seeded')) { localStorage.setItem('test-seeded', '1'); if (m) localStorage.setItem('rb-exp', JSON.stringify(m)); localStorage.setItem('rb-story', '1'); } }, [meta, !!o.talk]);
    if (o.en) await p.addInitScript(() => { window.__rbLang = 'en'; localStorage.setItem('rb-set', JSON.stringify({ lang: 'en' })); }); await p.goto(o.en ? enUrl() : testPage()); await p.waitForTimeout(400); await p.click('#cover').catch(() => {}); await p.waitForTimeout(250); return p; };
  const cs = (p) => p.evaluate(() => (JSON.parse(localStorage.getItem('rb-exp') || '{}').cs) || null);
  const end = async (p, sq, lead, clear) => { await p.evaluate(([sq, lead, clear]) => { const R = window.__rb; R.beginExp(sq, 1); R.run.ft = { [lead]: 9 }; R.run.dvc = 'x'; R.run.node = clear ? 19 : 6; R.expEndT(clear, []); }, [sq, lead, clear]); await p.waitForTimeout(350); };
  const full = (n, r) => Object.fromEntries(J.map((j) => [j, r === undefined ? n : r]));

  // 1・3
  let p = await open({ runs: 2, clears: 1, ach: { first: 1 } });
  await end(p, 'std', 'warrior', false); ok((await cs(p)) === null, '1 負けでは進まない（cs は作られない）');
  await end(p, 'std', 'warrior', true); let z = await cs(p);
  ok(z.open.warrior === 1 && z.open.cleric === 1 && J.filter((j) => z.open[j]).length === 2 && !z.read.warrior, '1 踏破で主役（トワ）と相棒（オリ）が1話ずつ。前からの踏破は数えない ' + JSON.stringify(z.open));
  await p.reload(); await p.waitForTimeout(500); ok(JSON.stringify((await cs(p)).open) === JSON.stringify(z.open) && await p.evaluate(() => !localStorage.getItem('rb-exp-save')), '3 開き直しても同じ・続きから二重に進まない'); await p.close();

  // 2
  p = await open({ runs: 5, clears: 4, ach: { first: 1 }, cs: { open: { warrior: 3, cleric: 1, samurai: 2, witch: 2 }, read: {}, fin: '' } });
  await end(p, 'std', 'warrior', true); z = await cs(p); ok(z.open.warrior === 3 && z.open.samurai === 3 && z.open.cleric === 2 && z.open.witch === 2, '2 3話終わった主役の番が、残っている仲間へ ' + JSON.stringify(z.open));
  { const r = await p.evaluate(() => { const R = window.__rb, f = R.csAdvanceT, o = (open) => { const m = { cs: { open } }; return Object.assign(f(m, ...o.a), { open: m.cs.open }); };
      const t = (open, x, y, sq) => { o.a = [x, y, sq]; return o(open); };
      return { a: t({ warrior: 3, cleric: 0, samurai: 2, witch: 1 }, 'warrior', 'cleric', 'std'), b: t({ warrior: 3, cleric: 3, samurai: 1, witch: 1 }, 'warrior', 'cleric', 'std'), c: t({ warrior: 3, cleric: 3, samurai: 3, witch: 2 }, 'warrior', 'cleric', 'std'),
        d: t({ warrior: 3, cleric: 3, samurai: 3, witch: 3 }, 'warrior', 'cleric', 'std'), e: t({ warrior: 3, cleric: 3, samurai: 3, witch: 3, archer: 3, knight: 3, monk: 3 }, 'warrior', 'cleric', 'std'), f: t({}, 'samurai', 'archer', 'fast'), g: t({ samurai: 3, archer: 2, witch: 3 }, 'samurai', 'archer', 'fast'), order: R.dvJobsT('std') }; });
    // a：主役が3話済み→相棒以外も含めて少ない順。cleric(0)が主役の番で進み、相棒 cleric はもう使ったので witch(1)
    ok(JSON.stringify(r.a.got) === '["cleric","witch"]', '2 少ない人が先・同じ人は2つ進まない ' + JSON.stringify(r.a.got));
    ok(JSON.stringify(r.b.got) === JSON.stringify(r.order.filter((j) => j === 'samurai' || j === 'witch')), '2 同じ数なら隊の並び順 ' + JSON.stringify([r.b.got, r.order]));
    ok(r.c.got.length === 1 && r.c.got[0] === 'witch' && r.c.rest, '2 1人しか残っていなければ1話だけ（知らせの1行あり）');
    ok(!r.d.got.length && r.d.rest && !r.e.got.length && !r.e.rest, '2 隊の全員が終わっていても止まらない。ほかの隊に残っているときだけ知らせる');
    ok(r.f.open.samurai === 1 && r.f.open.archer === 1 && JSON.stringify(r.g.got) === '["archer"]', '2 同じ職が2人いる隊でも、同じ人の話は1回に1つ'); }
  await p.close();
  p = await open({ runs: 9, clears: 8, ach: { first: 1 }, cs: { open: { warrior: 3, cleric: 3, samurai: 3, witch: 3 }, read: {}, fin: '' } }); await end(p, 'std', 'warrior', true);
  ok(await p.evaluate(() => !document.getElementById('runv').hidden && /ほかの隊に、まだ話が残っている/.test(document.getElementById('runv').textContent)), '2 結果の画面に「ほかの隊に、まだ話が残っている」'); await p.close();

  // 4
  for (const [nm, bad] of [['cs なし', undefined], ['cs が文字', 'x'], ['cs が null', null], ['数が範囲の外', { open: { warrior: 9, cleric: -2, monk: 'a', knight: 1.7 }, read: { warrior: 7, cleric: 3 }, fin: 'zzz' }], ['open が配列', { open: [1, 2], read: 3 }]]) {
    p = await open({ runs: 1, clears: 1, ach: { first: 1 }, cs: bad }); const r = await p.evaluate(() => { const z = window.__rb.csGetT(); document.getElementById('storyBtn').click(); return { z, n: document.querySelectorAll('#slList .sl-item[data-k^="cs"]').length }; });
    ok(r.n === 8 && J.every((j) => r.z.open[j] >= 0 && r.z.open[j] <= 3 && r.z.read[j] <= r.z.open[j]) && r.z.fin === '' && (nm !== '数が範囲の外' || (r.z.open.warrior === 3 && r.z.open.knight === 1 && r.z.open.monk === 0)), '4 ' + nm + ' でも起動して一覧が出る'); await p.close(); }

  // 5
  p = await open({ runs: 3, clears: 2, ach: { first: 1 }, zk: { seen: {}, kill: {}, talk: {} } }, { talk: true });
  const card = () => p.evaluate(() => { const c = document.getElementById('talkCard'); return c.hidden ? null : [document.getElementById('tcSmall').textContent, document.getElementById('tcTitle').textContent, document.getElementById('tcWho').textContent].join('|'); });
  await end(p, 'std', 'warrior', true);
  if (await p.evaluate(() => !document.getElementById('story').hidden)) { await p.click('#stSkip'); await p.waitForTimeout(300); }
  ok((await card()) === '仲間の話|「1枚多い皿」|トワの話　1 / 3', '5 結末のあと、主役の札 ' + await card());
  await p.click('#tcLater'); await p.waitForTimeout(200); ok((await card()) === '仲間の話|「うそが下手」|オリの話　1 / 3', '5 次に相棒の札 ' + await card());
  await p.click('#tcGo'); await p.waitForTimeout(300); ok(await p.evaluate(() => !document.getElementById('talkView').hidden && document.getElementById('talkView').classList.contains('inn') && document.getElementById('tkSmall').textContent === 'オリの話　1 / 3'), '5 会話の小見出し・宿の色');
  for (let i = 0; i < 12; i++) { await p.waitForTimeout(240); await p.mouse.click(195, 400); } await p.waitForTimeout(300);
  z = await cs(p); ok(z.read.cleric === 1 && z.read.warrior === 0 && !(await card()) && await p.evaluate(() => !document.getElementById('runv').hidden && document.getElementById('talkView').hidden), '5 読んだ話だけ記録・結果の画面へ ' + JSON.stringify(z.read));
  ok(await p.evaluate(() => !Object.keys((JSON.parse(localStorage.getItem('rb-exp')).zk || {}).talk || {}).length), '5 隊の会話の記録（zk.talk）には書かない');
  await end(p, 'std', 'warrior', true); if (await p.evaluate(() => !document.getElementById('story').hidden)) { await p.click('#stSkip'); await p.waitForTimeout(300); }
  ok((await cs(p)).open.warrior === 2 && /1枚多い皿/.test(await card() || ''), '5 「あとで」の話が残っていれば、次の札はその話から ' + await card());
  await p.click('#tcLater'); await p.waitForTimeout(200); await p.click('#tcLater'); await p.waitForTimeout(300);
  await p.evaluate(() => { window.__rb.goTitle(); }); await p.waitForTimeout(300); await p.evaluate(() => document.getElementById('storyBtn').click()); await p.waitForTimeout(200);
  ok(await p.evaluate(() => { const e = document.querySelector('#slList [data-k="cs:warrior"]'); return /トワの話　2 \/ 3/.test(e.textContent) && /まだ読んでいない/.test(e.textContent) && document.querySelector('#slList [data-k="cs:monk"]').classList.contains('lock'); }), '5 一覧に「トワの話　2 / 3・まだ読んでいない」。0話の人は押せない');
  await p.evaluate(() => document.querySelector('#slList [data-k="cs:warrior"]').click()); await p.waitForTimeout(150);
  ok(await p.evaluate(() => { const r = [...document.querySelectorAll('#slList [data-k^="cst:"]')]; return r.length === 3 && !r[0].classList.contains('lock') && r[1].classList.contains('lock') && /前の話を読むと開く/.test(r[1].textContent) && /？？？/.test(r[2].textContent); }), '5 1人の3話：読む順に開く');
  await p.evaluate(() => document.querySelector('#slList [data-k="csb"]').click()); ok(await p.evaluate(() => !!document.querySelector('#slList [data-k="open"]')), '5 「物語の一覧へ」で戻る'); await p.close();

  // 6（v6.6.0：最後の1話「灯の番」は17枚。選ぶ場面はなく、閉じると読んだことになる。前の版の最後の1話を読んだ人にも「まだ読んでいない」と出す）
  for (const [fin0, w, h] of [['', 320, 568], ['keep', 390, 844]]) {
    p = await open({ runs: 20, clears: 19, ach: { first: 1 }, cs: { open: full(3), read: Object.assign(full(3), { monk: 2 }), fin: fin0 } }, { talk: true, w, h });
    const keep = () => p.evaluate(() => JSON.stringify([localStorage.getItem('rb-story'), localStorage.getItem('rb-story2'), Object.keys(JSON.parse(localStorage.getItem('rb-dive-st7') || '{}')).filter((k) => k !== 'fin')])), st0 = await keep();
    await p.evaluate(() => document.getElementById('storyBtn').click()); ok(await p.evaluate(() => document.querySelector('#slList [data-k="csfin"]').classList.contains('lock')), '6 20話では最後の1話は開かない');
    await p.evaluate(() => document.querySelector('#slList [data-k="cs:monk"]').click()); await p.evaluate(() => document.querySelector('#slList [data-k="cst:monk:3"]').click()); await p.waitForTimeout(300); await p.click('#tkSkip'); await p.waitForTimeout(300);
    ok(/最後の1話\|「灯の番」/.test(await p.evaluate(() => document.getElementById('talkCard').hidden ? '' : document.getElementById('tcSmall').textContent + '|' + document.getElementById('tcTitle').textContent)), '6 21話目を読むと、続けて最後の1話の札' + (fin0 ? '（前の版で読んだ人も）' : ''));
    await p.click('#tcLater'); await p.waitForTimeout(200); await p.evaluate(() => { if (document.getElementById('storyList').hidden) document.getElementById('storyBtn').click(); const b = document.querySelector('#slList [data-k="csb"]'); if (b) b.click(); }); await p.waitForTimeout(150); ok(/まだ読んでいない/.test(await p.evaluate(() => document.querySelector('#slList [data-k="csfin"]').textContent)), '6 「あとで」なら一覧に「まだ読んでいない」');
    await p.evaluate(() => document.querySelector('#slList [data-k="csfin"]').click()); await p.waitForTimeout(300); let over = '', txt = [];
    const look = () => p.evaluate(() => { const t = document.getElementById('stTxt'), r = t.getBoundingClientRect(), g = [...document.querySelectorAll('#stGo,#stTap')].find((e) => !e.hidden && e.offsetParent && e.textContent), q = g && g.getBoundingClientRect(); return [(r.right > innerWidth + 1 || r.left < -1 || (q && (q.bottom > innerHeight + 1 || r.bottom > q.top + 2))) ? t.textContent.slice(0, 12) : '', t.textContent, document.getElementById('stAsk').hidden]; });
    for (let i = 0; i < 17; i++) { const r = await look(); over += r[0]; txt.push(r[1]); if (!r[2]) over += '選ぶ場面'; if (i < 16) { await p.mouse.click(160, 200); await p.waitForTimeout(120); } }
    ok(/細い道/.test(txt[0]) && /大もりでいいな/.test(txt[6]) && /きのこ/.test(txt[11]) && /何度も直したさ/.test(txt[7]) && /ただのいびきだ/.test(txt[16]) && !over, '6 17枚を最後まで進む・はみ出さない ' + over); await p.click('#stGo'); await p.waitForTimeout(250);
    ok((await cs(p)).fin === (fin0 || 'end') && await p.evaluate(() => !document.getElementById('storyList').hidden && !/まだ読んでいない/.test(document.querySelector('#slList [data-k="csfin"]').textContent)), '6 読んだ印が付き、一覧に戻る。前の版の記録は変えない');
    ok(st0 === await keep(), '6 ほかの物語の既読は変えない'); await p.close();
  }

  // v6.2.2：前の版の保存で、開いた数・読んだ数・最後の選びがそのまま残る（改訂版の文に差し替えても、読んだ話は読んだまま）
  { const o0 = { warrior: 3, knight: 2, samurai: 1, archer: 0, witch: 3, cleric: 2, monk: 1 }, r0 = { warrior: 2, knight: 2, samurai: 0, archer: 0, witch: 3, cleric: 1, monk: 1 };
    p = await open({ runs: 9, clears: 6, ach: { first: 1 }, cs: { open: o0, read: r0, fin: 'keep' } }); await p.evaluate(() => { window.__rb.goTitle(); document.getElementById('storyBtn').click(); }); await p.waitForTimeout(200); await p.evaluate(() => document.querySelector('#slList [data-k="cs:warrior"]').click()); await p.waitForTimeout(150);
    const z2 = await cs(p), tt = await p.evaluate(() => [...document.querySelectorAll('#slList [data-k^="cst:"]')].map((e) => e.textContent).join('|')); ok(JSON.stringify([z2.open, z2.read, z2.fin]) === JSON.stringify([o0, r0, 'keep']) && /1枚多い皿.*大もり1回券.*こげてない菓子/.test(tt), '前の版の保存：開いた数・読んだ数・最後の選びが同じで、新しい題で読み返せる ' + JSON.stringify(z2.read) + ' ' + tt); await p.close(); }

  // 7
  for (const [w, h] of [[320, 568], [390, 844]]) { p = await open({ runs: 1, clears: 1, ach: { first: 1 } }, { w, h }); let n = 0; const bad = [];
    for (const j of J) for (const k of [1, 2, 3]) { const L = await p.evaluate(([j, k]) => { const t = window.__rb.csTalkT(j, k); window.__rb.talkPlayT(t); return t.lines.length; }, [j, k]); if (L < 8 || L > 12) bad.push(j + k + ' ' + L + 'せりふ');
      for (let i = 0; i < L; i++) { await p.waitForTimeout(230); const r = await p.evaluate(() => { const e = document.getElementById('tkTxt'), q = e.getBoundingClientRect(), bx = document.querySelector('.tk-box').getBoundingClientRect(), side = document.getElementById('talkView').classList.contains('sp-l') ? '#tkL' : '#tkR'; return { n: Math.round(q.height / parseFloat(getComputedStyle(e).lineHeight)), o: q.right > bx.right + 1, f: [...document.querySelectorAll(side + ' g[data-m$="Face"] image[data-l]')].filter((x) => +getComputedStyle(x).opacity > 0.5).length, t: e.textContent }; }); n++; if (r.n > 2 || r.o || r.f !== 1 || r.t.length > 30) bad.push(j + k + '-' + (i + 1) + JSON.stringify(r)); await p.mouse.click(w / 2, h / 2); } await p.waitForTimeout(230); }
    ok(n === 252 && !bad.length, '7 ' + w + '×' + h + '：せりふ' + n + '　' + bad.slice(0, 4).join(' ')); await p.close(); }
  // 8
  const JA = /[\u3040-\u30ff\u3400-\u9fff]/;
  for (const [w, h] of [[320, 568], [390, 844]]) { p = await open({ runs: 20, clears: 19, ach: { first: 1 }, cs: { open: full(3), read: Object.assign(full(3), { monk: 1 }), fin: '' } }, { w, h, en: true, talk: true }); let n = 0; const bad = [];
    for (const j of J) for (const k of [1, 2, 3]) { const L = await p.evaluate(([j, k]) => { const t = window.__rb.csTalkT(j, k); window.__rb.talkPlayT(t); return t.lines.length; }, [j, k]);
      for (let i = 0; i < L; i++) { await p.waitForTimeout(240); const r = await p.evaluate(() => { const e = document.getElementById('tkTxt'), q = e.getBoundingClientRect(), bx = document.querySelector('.tk-box').getBoundingClientRect(), f = document.querySelector('.tk-foot').getBoundingClientRect(); return { n: Math.round(q.height / parseFloat(getComputedStyle(e).lineHeight)), o: q.right > bx.right + 1 || q.bottom > f.top + 1, t: document.getElementById('talkView').innerText }; }); n++; if (r.n > 2 || r.o || JA.test(r.t)) bad.push(j + k + '-' + (i + 1) + JSON.stringify(r)); await p.mouse.click(w / 2, h / 2); } await p.waitForTimeout(240); }
    ok(n === 252 && !bad.length, '8 英語 ' + w + '×' + h + '：せりふ' + n + '・合わない ' + bad.length + '　' + bad.slice(0, 6).join(' '));
    await p.evaluate(() => { const m = JSON.parse(localStorage.getItem('rb-exp')); m.cs.read = Object.assign({}, m.cs.open, { monk: 1 }); localStorage.setItem('rb-exp', JSON.stringify(m)); document.getElementById('storyBtn').click(); }); await p.waitForTimeout(250);
    const tx = []; const grab = async (sel) => { const r = await p.evaluate((q) => { const e = document.querySelector(q); return { t: e.innerText, w: [...e.querySelectorAll('*')].some((x) => x.getBoundingClientRect().right > innerWidth + 1 && x.textContent) }; }, sel); if (JA.test(r.t)) tx.push(r.t.match(/.{0,14}[\u3040-\u30ff\u3400-\u9fff].{0,14}/)[0]); if (r.w) tx.push('はみ出し ' + sel); };
    await grab('#storyList'); await p.evaluate(() => document.querySelector('#slList [data-k="cs:monk"]').click()); await p.waitForTimeout(150); await grab('#storyList');
    for (const k of [2, 3]) { await p.evaluate((k) => document.querySelector('#slList [data-k="cst:monk:' + k + '"]').click(), k); await p.waitForTimeout(250); await p.click('#tkSkip'); await p.waitForTimeout(250); }
    await grab('#talkCard'); await p.click('#tcGo'); await p.waitForTimeout(250);
    const pg = async () => { await grab('#story'); const o = await p.evaluate(() => { const r = document.getElementById('stTxt').getBoundingClientRect(), g = [...document.querySelectorAll('#stGo,#stAsk,#stTap')].find((e) => !e.hidden && e.offsetParent && e.textContent), q = g && g.getBoundingClientRect(); return r.right > innerWidth + 1 || r.left < -1 || (q && (q.bottom > innerHeight + 1 || r.bottom > q.top + 2)); }); if (o) tx.push('重なり ' + (await p.textContent('#stTxt')).slice(0, 20)); };
    for (let i = 0; i < 17; i++) { await pg(); if (i < 16) await p.mouse.click(w / 2, 200); await p.waitForTimeout(120); }
    ok(!tx.length, '8 英語 ' + w + '×' + h + '：一覧・札・最後の1話 ' + tx.join(' ／ ')); await p.close(); }
  p = await open({ runs: 9, clears: 8, ach: { first: 1 }, cs: { open: { warrior: 3, cleric: 3, samurai: 3, witch: 3 }, read: {}, fin: '' } }, { en: true, w: 320, h: 568 }); await end(p, 'std', 'warrior', true);
  ok(await p.evaluate(() => /Other squads still have stories to tell/.test(document.getElementById('runv').textContent)), '8 英語：結果の1行'); await p.close();
  ok(!errs.length, 'ページのエラーなし ' + errs.slice(0, 3).join(' / ')); await b.close(); console.log(ng ? '不合格 ' + ng + ' 件' : '全て合格'); process.exit(ng ? 1 : 0);
})();
