// v5.10.97 予告は「いま・次」の2つ＋「≫」・列の四隅の金具なし・人間型の敵の攻撃音
// 合格の基準（320/375/390幅。日本語と英語）：
//  1 予告は2枠。「≫」は44px以上で、押すと i（敵の絵・名前のタップ）と同じ敵の詳細が開く。中に「いま・次・その次」があり、予告の2つと同じ技・同じ順
//  2 詳細の「その次」まで、開いたとき画面の中に見える（スクロールしなくてよい）
//  3 列の四隅の金具がない
//  4 断罪者・鎮守の像・祈り手の攻撃で foe_man が鳴る（像は低く、祈り手は高く、大技はさらに低い）。ほかの敵は今までの音
//  5 チュートリアルには「≫」が出ない。三位一体は今までの「敵の詳細」のボタン。ページのエラーなし
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
const EN = process.env.RB_LANG === 'en', JA = /[ぁ-んァ-ヶ一-龠]/, TIPS = '{"gauge":1,"swap23":1,"swapmv":1,"einfo":1,"bind":1,"charge":1,"trinity":1,"bench":1,"mid":1,"highhp":1,"doom":1,"pierce":1,"stayed":1,"entry":1,"entry26":1,"spd24":1,"cut21":1,"res20":1,"sup17":1,"gauge18":1,"gauge19":1,"hmIntro":1,"fall27":1}';
(async () => {
  const b = await launch(), url = testPage({ name: 't51097' + (EN ? 'e' : '') + '.html' }), errs = [];
  for (const [w, h] of [[390, 844], [375, 667], [320, 568]]) for (const foe of ['judge', 'gate', 'trinity']) {
    const c = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' }), p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); const S = w + '×' + h + ' ' + foe + ' ';
    await p.addInitScript((t) => { localStorage.setItem('rb-story', '1'); localStorage.setItem('rb-story2', '1'); localStorage.setItem('rb-tips', t); }, TIPS); await p.goto(url); await p.waitForTimeout(400); await p.click('#cover'); await p.waitForTimeout(250); await p.click('#begin'); await p.waitForTimeout(500);
    await p.evaluate((k) => { const R = window.__rb, r = R.run, id = R.routeNodeId(r.choices.find((x) => x.type === 'battle')); r.map[id] = Object.assign({}, r.map[id], { foe: k, variant: null }); r.choices = R.routeChoices(); R.expEnterT(r.choices.find((x) => x.type === 'battle')); }, foe); await p.waitForTimeout(1100);
    await p.evaluate(() => { const q = document.getElementById('foeIntro'); if (q && !q.hidden) q.click(); }); await p.click('#btnStart'); await p.waitForFunction(() => window.__rb.phase === 'choose', null, { timeout: 30000 }); await p.waitForTimeout(700);
    await p.evaluate(() => { const t = document.getElementById('tip'); if (t && !t.hidden) document.getElementById('tipOk').click(); });
    ok(await p.evaluate(() => !document.querySelector('.strip .cn')), S + '3 四隅の金具なし');
    if (foe === 'trinity') { ok(await p.evaluate(() => { const m = document.getElementById('foeMore'); return m.hidden || m.querySelector('.fm-t').offsetWidth > 0; }), S + '5 三位一体は今までのボタン'); await c.close(); continue; }
    const a = await p.evaluate(() => { const m = document.getElementById('foeMore').getBoundingClientRect(); return { t: [...document.querySelectorAll('#ticket .tq')].map((e) => e.querySelector('b.disp:not(.tq-n)').firstChild.textContent), w: m.width, h: m.height, aria: document.getElementById('foeMore').getAttribute('aria-label') }; });
    ok(a.t.length === 2 && a.w >= 44 && a.h >= 44 && (!EN || !JA.test(a.aria)), S + '1 予告2枠と≫ ' + JSON.stringify(a));
    await p.click('#foeMore'); await p.waitForTimeout(400);
    const d = await p.evaluate(() => { const s = document.getElementById('foeSheet'), L = [...s.querySelectorAll('.ep')]; return { open: !s.hidden, n: L.length, lab: L.slice(0, 3).map((e) => e.querySelector('.ep-badge').textContent), nm: L.slice(0, 2).map((e) => e.querySelector('b.disp').lastChild.textContent), see: !!L[2] && L[2].getBoundingClientRect().bottom <= innerHeight, html: s.innerHTML, txt: s.textContent }; });
    ok(d.open && d.n >= 3 && (EN || d.lab.join() === 'いま,次,その次') && d.nm.every((x, i) => x.trim() === a.t[i].trim()) && (!EN || !JA.test(d.txt)), S + '1 詳細の順が予告と同じ ' + d.lab + ' ' + d.nm + (EN ? ' ' + ((/.{0,15}[ぁ-んァ-ヶ一-龠].{0,15}/.exec(d.txt) || [''])[0]) : '')); ok(d.see, S + '2 「その次」が画面の中');
    await p.click('#cardClose'); await p.waitForTimeout(300); await p.click('#eart'); await p.waitForTimeout(400); ok(await p.evaluate((x) => document.getElementById('foeSheet').innerHTML === x && !document.getElementById('foeSheet').hidden, d.html), S + '1 i から開く画面と同じ'); await c.close();
  }
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'index.html'), 'utf8'), v = [...src.matchAll(/name: '(鎮守の像|祈り手|断罪者)'[^\n]*?voice: '([^']+)'/g)].map((m) => m[1] + m[2]);
  ok(v.filter((x) => /^(鎮守の像|祈り手|断罪者)/.test(x)).length === 6 && v.every((x) => x === '鎮守の像man:0.86' || x === '祈り手man:1.12' || x === '断罪者man') && (src.match(/voice: 'man/g) || []).length === 9 /* 影縫いの番人・灯を忘れた亡者・先代オリの3体を足した（v6.0.0） */, '4 人間型の敵だけが新しい音 ' + v);
  ok(/SHELL[^\n]*se_foe_man\.wav/.test(require('fs').readFileSync(require('path').join(__dirname, '..', 'sw.js'), 'utf8')) && /foe_man: \{ url/.test(src), '4 音のファイルが読み込みの一覧にある');
  ok(!errs.length, '5 ページのエラーなし ' + errs.slice(0, 3).join(' / ')); await b.close(); console.log(fails ? '不合格 ' + fails : '全て合格'); process.exit(fails ? 1 : 0);
})();
