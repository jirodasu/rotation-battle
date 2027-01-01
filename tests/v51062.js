// v5.10.62 設定のデバッグ欄（2026-12-18 Jiro さんの依頼）
//  1 設定のいちばん下に「デバッグ」の欄がある（このゲームについて の下）。入力欄は画面の中に収まる（320・390）
//  2 初めて遊ぶ状態で「ai」と入れると、全ての隊・深さ1〜5（v5.10.89 で深さ5が開いた。準備中の深さがあれば除く）・全ての会話が開く。出発の準備に全部の隊と深さが出る
//  3 知らないコマンドは「知らないコマンド」と出て、記録は変わらない
//  4 英語版でも文字が訳されて出る。ページのエラーなし
const { launch, testPage } = require('./_env');
let fail = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fail++; };
async function open(b, w, h, lang) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  if (lang) process.env.RB_LANG = lang;
  await p.goto(testPage(lang ? { name: 't51062' + lang + '.html' } : undefined)); delete process.env.RB_LANG; await p.waitForTimeout(400); await p.click('#cover'); await p.waitForTimeout(400);
  await p.evaluate(() => { document.getElementById('settings').hidden = false; }); await p.waitForTimeout(200);
  return { ctx, p, errs };
}
(async () => {
  const b = await launch();
  for (const [w, h] of [[320, 568], [390, 844]]) {
    const { ctx, p, errs } = await open(b, w, h);
    const lay = await p.evaluate(() => { const d = document.querySelector('.set-dbg'), a = document.querySelector('.set-about'), i = document.getElementById('setDbg'), g = document.getElementById('setDbgGo');
      i.scrollIntoView(); const r = i.getBoundingClientRect(), q = g.getBoundingClientRect();
      return { after: !!(a.compareDocumentPosition(d) & Node.DOCUMENT_POSITION_FOLLOWING), last: d.nextElementSibling && d.nextElementSibling.classList.contains('h-foot'), inView: r.left >= 0 && q.right <= innerWidth + 1, h: Math.round(r.height), bh: Math.round(q.height) }; });
    ok(lay.after && lay.last && lay.inView && lay.h >= 44 && lay.bh >= 44, `1 ${w}×${h} 設定のいちばん下にデバッグ欄・画面に収まる・押せる高さ44px ` + JSON.stringify(lay));
    if (w === 390) {
      await p.fill('#setDbg', 'xyz'); await p.click('#setDbgGo'); await p.waitForTimeout(150);
      const r3 = await p.evaluate(() => ({ note: document.getElementById('setDbgNote').textContent, meta: localStorage.getItem('rb-exp') }));
      ok(r3.note === '知らないコマンド' && !r3.meta, '3 知らないコマンドは記録を変えない ' + JSON.stringify(r3));
      await p.type('#setDbg', 'ai'); await p.waitForTimeout(200);
      const r2 = await p.evaluate(() => { const m = JSON.parse(localStorage.getItem('rb-exp') || '{}'); return { note: document.getElementById('setDbgNote').textContent, val: document.getElementById('setDbg').value, bought: Object.keys(m.bought || {}).sort(), deep: Object.values(m.deep || {}).join(), st: Object.keys(JSON.parse(localStorage.getItem('rb-dive-st7') || '{}')).length, talk: Object.keys((m.zk || {}).talk || {}).length, clears: m.clears }; });
      ok(r2.note === '全ての深さ・隊・会話を開いた' && r2.val === '' && r2.bought.join() === 'fast,guard,twin' && r2.deep === '5,5,5,5' && r2.st === 44 /* 主役7人×4つの深さ＋結末2つ＋テストの土台が入れる、結末の組14 */ && r2.talk >= 4 && r2.clears >= 1, '2 「ai」で全ての隊・深さ・会話が開く ' + JSON.stringify(r2));
      await p.evaluate(() => { document.getElementById('settings').hidden = true; });
      const dep = await p.evaluate(() => { const R = window.__rb; R.startFlow ? 0 : 0; document.querySelector('#begin') && document.querySelector('#begin').click(); return new Promise((ok) => setTimeout(() => ok({ sq: document.querySelectorAll('#runv [data-sq]:not(.lock):not([disabled])').length, dep: [...document.querySelectorAll('#runv [data-depth]')].filter((e) => !e.disabled && !e.classList.contains('lock')).length, txt: (document.getElementById('runv') || {}).textContent || '' }), 800)); });
      await p.click('#runv >> text=速攻の隊').catch(() => {}); await p.waitForTimeout(500);
      const t2 = await p.evaluate(() => (document.getElementById('runv') || {}).textContent || '');
      ok(['速攻の隊', '堅守の隊', '双魔の隊'].every((k) => dep.txt.includes(k)) && (dep.txt.match(/踏破済み/g) || []).length === 4 && !/未解禁/.test(dep.txt) && /出発の前に|どちらへ/.test(t2), '2 出発の準備に全部の隊が踏破済みで並び、選ぶと始まる ' + t2.replace(/\s+/g, ' ').slice(0, 200));
    }
    ok(!errs.length, `4 ${w}×${h} エラーなし ` + errs.join(' / ')); await ctx.close();
  }
  { const { ctx, p, errs } = await open(b, 390, 844, 'en');
    const t = await p.evaluate(() => ({ h: document.querySelector('.set-dbg h3').textContent, ph: document.getElementById('setDbg').getAttribute('placeholder'), go: document.getElementById('setDbgGo').textContent }));
    await p.type('#setDbg', 'ai'); await p.waitForTimeout(200); const note = await p.evaluate(() => document.getElementById('setDbgNote').textContent);
    ok(t.h === 'Debug' && t.ph === 'Command' && t.go === 'Run' && note === 'Opened all depths, squads and talks', '4 英語版 ' + JSON.stringify([t, note]));
    ok(!errs.length, '4 英語版 エラーなし ' + errs.join(' / ')); await ctx.close(); }
  await b.close();
  console.log(fail ? '不合格 ' + fail + ' 件' : '全て合格'); process.exit(fail ? 1 : 0);
})();
