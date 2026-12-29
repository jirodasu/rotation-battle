// v5.10.30 英語対応（版1：仕組み・タイトル・設定・戦闘の画面）
//  1 何も選んでいなければ日本語のまま（端末の言語が日本語のとき。v5.10.31 から、日本語以外の端末は英語で始まる：v51031）
//  2 設定に「言語」の行。English を押すと保存（rb-set.lang）して読み込み直し、英語になる。ほかの設定は消えない
//  3 英語のとき：タイトル・設定・戦闘の画面（欄のボタン・盤・上の帯・敵の予告）に日本語が残らない。ページのエラーなし
//  4 訳の型：数字・名前の入る文、正規表現の文、文をつないだものが訳せる
//  5 日本語に戻すと、元の日本語の画面に戻る
const fs = require('fs'), path = require('path');
const { launch, testPage, OUT, clickDock } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
const JP = /[぀-ヿ㐀-鿿]/;
// 言語を決めない（テスト用の __rbLang を外した）ページ
testPage();
const raw = fs.readFileSync(path.join(OUT, 't.html'), 'utf8').replace(/<script>window\.__rbLang = "[a-z]+";<\/script>/, '');
const url = 'file://' + path.join(OUT, 't51030.html'); fs.writeFileSync(path.join(OUT, 't51030.html'), raw);
(async () => {
  const b = await launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'ja-JP', reducedMotion: 'reduce' });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { try { if (localStorage.getItem('test-seeded')) return; localStorage.setItem('test-seeded', '1'); localStorage.setItem('rb-tips', JSON.stringify({ stars: 1, gauge: 1, bind: 1, entry: 1, charge: 1, pierce: 1, stamina: 1, trinity: 1, bench: 1, combo: 1, hmIntro: 1 })); localStorage.setItem('rb-swapdemo', '1'); localStorage.setItem('rb-set', JSON.stringify({ bgm: 0.5, sfx: 1, vib: true, text: 1, bg: true })); } catch (e) { /* */ } });
  await p.goto(url); await p.waitForTimeout(600);
  const E = (f, a) => p.evaluate(f, a);
  // 1
  const s1 = await E(() => ({ lang: document.documentElement.lang, nav: navigator.language, t: document.querySelector('.c-title').textContent }));
  ok(s1.lang === 'ja' && s1.t === '灯を継ぐ隊列', '1 何も選んでいなければ日本語（端末 ' + s1.nav + '）');
  // 2
  await p.click('#cover'); await p.waitForTimeout(800);
  await p.click('#setBtn'); await p.waitForTimeout(400);
  const s2 = await E(() => { const r = document.getElementById('setLang'); return { has: !!r, pressed: r && [...r.querySelectorAll('button')].map((x) => x.dataset.lang + ':' + x.getAttribute('aria-pressed')).join() }; });
  ok(s2.has && s2.pressed === 'ja:true,en:false', '2 設定に言語の行（日本語が選ばれている） ' + s2.pressed);
  await Promise.all([p.waitForNavigation({ timeout: 8000 }).catch(() => {}), p.click('#setLang [data-lang="en"]')]);
  await p.waitForTimeout(900);
  const s3 = await E(() => ({ lang: document.documentElement.lang, set: JSON.parse(localStorage.getItem('rb-set') || '{}'), t: document.querySelector('.c-title').textContent, k: document.querySelector('.c-kicker').textContent, title: document.title }));
  ok(s3.lang === 'en' && s3.set.lang === 'en' && s3.t === 'LAST ROTATION' && /Carry the Flame/.test(s3.k) && /LAST ROTATION/.test(s3.title), '2 English で保存して読み込み直し、英語のタイトル ' + JSON.stringify([s3.t, s3.k]));
  ok(s3.set.bgm === 0.5 && s3.set.text === 1, '2 ほかの設定はそのまま');
  // 3 タイトル・設定
  if (await E(() => document.getElementById('cover').classList.contains('gate'))) { await p.click('#cover'); await p.waitForTimeout(800); }
  const jpIn = (sels) => E((ss) => { const JP = /[぀-ヿ㐀-鿿]/; const out = []; ss.forEach((s) => document.querySelectorAll(s).forEach((el) => { if (el.closest('[hidden]') || el.closest('[data-noi18n]')) return; const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { if (n.parentNode.closest('[hidden],[data-noi18n],script,style')) continue; if (JP.test(n.nodeValue)) out.push(n.nodeValue.trim().slice(0, 30)); } ['aria-label', 'title'].forEach((a) => el.querySelectorAll('[' + a + ']').forEach((x) => { if (JP.test(x.getAttribute(a)) && !x.closest('[hidden]')) out.push('@' + a + ':' + x.getAttribute(a).slice(0, 30)); })); })); return [...new Set(out)]; }, sels);
  const t1 = await jpIn(['.c-inner']);
  ok(!t1.length, '3 タイトルに日本語が残らない ' + JSON.stringify(t1));
  await p.click('#setBtn'); await p.waitForTimeout(400);
  const t2 = await jpIn(['#settings .set-list', '#settings .set-rst', '#settings .h-foot']);
  ok(!t2.length, '3 設定に日本語が残らない（日本語のボタン以外） ' + JSON.stringify(t2));
  await p.click('#setClose'); await p.waitForTimeout(300);
  // 3 戦闘
  await p.click('#begin'); await p.waitForTimeout(900);
  if (await E(() => !document.getElementById('newConf').hidden)) { await p.click('#ncGo'); await p.waitForTimeout(600); }
  await p.click('#rvCards .rv-card[data-i="0"], #rvCards .rv-cta').catch(() => {}); await p.click('#rvGo').catch(() => {}); await p.waitForTimeout(1300);
  const t3 = await jpIn(['#dock', '#board', '.top', '#stage .plate', '#ticket']);
  ok(!t3.length, '3 陣立ての画面に日本語が残らない ' + JSON.stringify(t3));
  await clickDock(p, '#btnStart'); await p.waitForTimeout(3500);
  for (let i = 0; i < 4; i++) { await p.click('#tipOk', { timeout: 500 }).catch(() => {}); await p.waitForTimeout(200); }
  const lbl = await E(() => ({ rot: document.querySelector('#btnRotate .rot-lbl').textContent, stay: document.querySelector('#btnStay .oc-h').textContent }));
  ok(/Rotate/.test(lbl.rot) && /Hold/.test(lbl.stay), '3 回す・維持のボタンが英語 ' + JSON.stringify(lbl));
  const t4 = await jpIn(['#dock', '#board', '.top', '#stage .plate', '#ticket', '#book']);
  ok(!t4.length, '3 戦闘の画面に日本語が残らない ' + JSON.stringify(t4));
  await p.click('#stage'); await p.waitForTimeout(500);
  const t5 = await jpIn(['#foeSheet']);
  ok(!t5.length, '3 敵の詳細に日本語が残らない ' + JSON.stringify(t5));
  await p.click('#foeBg').catch(() => {}); await p.waitForTimeout(300);
  // 2〜3ターン遊ぶ
  for (let k = 0; k < 3; k++) { await clickDock(p, '#btnStay').catch(() => {}); await p.waitForTimeout(2600); for (let i = 0; i < 3; i++) await p.click('#tipOk', { timeout: 300 }).catch(() => {}); }
  const t6 = await jpIn(['#dock', '#board', '.top', '#ticket']);
  ok(!t6.length, '3 何ターンか進めても日本語が残らない ' + JSON.stringify(t6));
  ok(!errs.length, '3 ページのエラーなし ' + JSON.stringify(errs));
  // 4 訳の型
  const p2 = await (await b.newContext()).newPage();
  process.env.RB_LANG = 'en'; await p2.goto(testPage({ name: 't51030en.html' })); delete process.env.RB_LANG; await p2.waitForTimeout(400);
  const cases = [
    ['敵の予告：かみつき。狙い　戦士（一）', 'Enemy forecast: Bite. Target: Warrior (1)'],
    ['貝殻の書庫', 'Shell Archive'],
    ['トワに21ダメージ（防御補助が効かない）（突入技-2）', 'Towa takes 21 damage (DEF Support doesn\'t apply) (Vanguard -2)'],
    ['この並びで戦闘開始：敵 HP 81から53、サギリ HP 26から14', 'Start Battle: Foe HP 81→53, Sagiri HP 26→14'],
    ['7ターンで撃破・しのいだ2回・いちばん活躍 サギリ。', 'Defeated in 7 turns · Saved ×2 · MVP: Sagiri.'],
    ['群れの一つ目の巨人のなぎはらい！', 'Swarming One-Eyed Giant: Mow Down!'],
    ['主が待つ。　隊の育ち：技の強化 1回・最大⁠HP⁠+3', 'The boss awaits. Squad growth: skill boost ×1 · Max HP +3'],
    ['攻撃列 左側 トワ HP48', 'Attack row, L: Towa HP 48']
  ];
  const got = await p2.evaluate((cs) => cs.map(([k]) => window.__rbI18n.tr(k)), cases);
  cases.forEach(([k, want], i) => ok(got[i] === want, '4 ' + k.slice(0, 18) + ' → ' + got[i]));
  // 5 日本語に戻す
  await p.click('#homeBtn').catch(() => {}); await p.waitForTimeout(800);
  await p.evaluate(() => { const o = JSON.parse(localStorage.getItem('rb-set') || '{}'); o.lang = 'ja'; localStorage.setItem('rb-set', JSON.stringify(o)); });
  await p.goto(url); await p.waitForTimeout(600);
  const s5 = await E(() => ({ lang: document.documentElement.lang, t: document.querySelector('.c-title').textContent, b: document.getElementById('begin').textContent }));
  ok(s5.lang === 'ja' && s5.t === '灯を継ぐ隊列' && /環廊へ/.test(s5.b), '5 日本語に戻すと元の画面 ' + JSON.stringify(s5));
  await b.close();
  console.log(fails ? '不合格 ' + fails : '全て合格'); process.exit(fails ? 1 : 0);
})();
