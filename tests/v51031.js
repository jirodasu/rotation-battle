// v5.10.31 英語対応（版2：端末の言語・残りの画面・itch.io）
//  1 言語を選んでいなければ端末の言語で決まる：英語の端末は英語、日本語の端末は日本語。設定で選んだほうが優先
//  2 英語のとき：図鑑（仲間・敵）・実績と記録・はじめからやり直す の確認に日本語が残らない
//  3 訳の型：遠征の記録・計算の内訳・亜種の説明・レリック
//  4 itch.io の上ではオフライン用の仕組みを登録しない（index.html の判定）
const fs = require('fs'), path = require('path');
const { launch, testPage, OUT } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
testPage();
const raw = fs.readFileSync(path.join(OUT, 't.html'), 'utf8').replace(/<script>window\.__rbLang = "[a-z]+";<\/script>/, '');
const url = 'file://' + path.join(OUT, 't51031.html'); fs.writeFileSync(path.join(OUT, 't51031.html'), raw);
const META = JSON.stringify({ runs: 20, clears: 16, best: 10, won: { 'std:1': 1, 'std:2': 1, 'std:3': 1, 'std:4': 1, 'fast:1': 1, 'tank:1': 1 }, ach: { first: 1, mid: 1, nolose: 1, three: 1 }, bought: { fast: 1, tank: 1, twin: 1 } });
const SEEN = () => { try { localStorage.setItem('rb-tips', JSON.stringify({ stars: 1, gauge: 1, bind: 1, entry: 1, charge: 1, pierce: 1, stamina: 1, trinity: 1, bench: 1, combo: 1, hmIntro: 1 })); localStorage.setItem('rb-swapdemo', '1'); localStorage.setItem('rb-story', '1'); } catch (e) { /* */ } };
(async () => {
  const b = await launch();
  const open = async (locale, set) => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, locale, reducedMotion: 'reduce' });
    const p = await ctx.newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message));
    await p.addInitScript(SEEN); if (set) await p.addInitScript((s) => { try { localStorage.setItem('rb-set', s); } catch (e) { /* */ } }, JSON.stringify(set));
    await p.goto(url); await p.waitForTimeout(600); return p;
  };
  const head = (p) => p.evaluate(() => ({ lang: document.documentElement.lang, t: document.querySelector('.c-title').textContent }));
  // 1
  let p = await open('en-US'); let h = await head(p);
  ok(h.lang === 'en' && h.t === 'LAST ROTATION', '1 英語の端末・未選択は英語 ' + JSON.stringify(h));
  await p.context().close();
  p = await open('ja-JP'); h = await head(p);
  ok(h.lang === 'ja' && h.t === '灯を継ぐ隊列', '1 日本語の端末・未選択は日本語 ' + JSON.stringify(h));
  await p.context().close();
  p = await open('en-US', { bgm: 0.5, sfx: 1, vib: true, text: 1, bg: true, lang: 'ja' }); h = await head(p);
  ok(h.lang === 'ja', '1 英語の端末でも、日本語を選んでいれば日本語 ' + h.lang);
  await p.context().close();
  p = await open('ja-JP', { bgm: 0.5, sfx: 1, vib: true, text: 1, bg: true, lang: 'en' }); h = await head(p);
  ok(h.lang === 'en', '1 日本語の端末でも、English を選んでいれば英語 ' + h.lang);
  await p.context().close();
  // 2 英語の画面
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'en-US', reducedMotion: 'reduce' });
  await ctx.addInitScript(SEEN); await ctx.addInitScript((m) => { try { if (!sessionStorage.getItem('seed')) { localStorage.setItem('rb-exp', m); sessionStorage.setItem('seed', '1'); } } catch (e) { /* */ } }, META);
  p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(url); await p.waitForTimeout(700);
  if (await p.evaluate(() => document.getElementById('cover').classList.contains('gate'))) { await p.click('#cover'); await p.waitForTimeout(700); }
  const jpIn = (sel) => p.evaluate((s) => { const JP = /[぀-ヿ㐀-鿿]/; const out = []; document.querySelectorAll(s).forEach((el) => { if (el.closest('[hidden]')) return; const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { if (n.parentNode.closest('[hidden],[data-noi18n],script,style')) continue; if (JP.test(n.nodeValue)) out.push(n.nodeValue.trim().slice(0, 30)); } }); return [...new Set(out)]; }, sel);
  // 図鑑
  await p.click('#zukanBtn'); await p.waitForTimeout(500);
  const zk = [];
  for (const tab of ['#zkT0', '#zkT1']) {
    await p.click(tab).catch(() => {}); await p.waitForTimeout(300);
    zk.push(...await jpIn('#zukan'));
    const n = await p.evaluate(() => document.querySelectorAll('#zkGrid > *').length);
    for (let i = 0; i < Math.min(n, 8); i++) { await p.click('#zkGrid > *:nth-child(' + (i + 1) + ')').catch(() => {}); await p.waitForTimeout(250); zk.push(...await jpIn('#zukan')); await p.click('#zkBack').catch(() => {}); await p.waitForTimeout(200); }
  }
  ok(!zk.length, '2 図鑑に日本語が残らない ' + JSON.stringify([...new Set(zk)].slice(0, 8)));
  await p.click('#zkX').catch(() => {}); await p.waitForTimeout(300);
  // はじめからやり直す
  await p.click('#setBtn'); await p.waitForTimeout(400); await p.click('#setReset'); await p.waitForTimeout(400);
  const rs = await jpIn('#rstConf');
  ok(!rs.length, '2 はじめからやり直すの確認に日本語が残らない ' + JSON.stringify(rs));
  await p.click('#rcNo').catch(() => {}); await p.click('#setClose').catch(() => {}); await p.waitForTimeout(300);
  ok(!errs.length, '2 ページのエラーなし ' + JSON.stringify(errs));
  // 3 訳の型
  const cases = [
    ['フィン　8 － 防御0（眼鏡-2）', 'Finn  8 − DEF 0 (Spectacles -2)'],
    ['重ね鎧の灯喰いの鼻曲がりの書守は力をためている。次のターンに大技が来る。', 'Double-Armored Flame-Eating Crooked-Nose Archivist is charging power. A Heavy Attack is coming next turn.'],
    ['敵の予告：つつき。狙い　HP最低のオリ（右）。終の刻まであと2ターン', 'Enemy forecast: Peck. Target: lowest-HP Ori (R). Final Hour in 2 turn(s)'],
    ['騎士の「盾構え」が強くなる（同じ側の被ダメージ-7）。最大HP+7。HPは回復しない。', 'Knight\'s "Shield Up" grows stronger (same side dmg taken -7). Max HP +7. HP doesn\'t recover.'],
    ['レリック「癒しの杯」「静けさの衣」', 'Relics "Healing Chalice" "Robe of Stillness"'],
    ['補助列 右側 ロイ HP20 攻撃補助+7 防御補助-7', 'Support row, R: Roy HP 20, ATK Support +7, DEF Support -7'],
    ['地点2　トワ（戦士）が隊を離れ、ニカワ（僧侶）が加わった', 'Stop 2 Towa (Warrior) left the squad; Nikawa (Monk) joined']
  ];
  const got = await p.evaluate((cs) => cs.map(([k]) => window.__rbI18n ? window.__rbI18n.tr(k) : null), cases);
  if (got[0] === null) {   // テスト用の口は __rbLang のときだけ。英語の口で引き直す
    const p2 = await (await b.newContext()).newPage(); process.env.RB_LANG = 'en'; await p2.goto(testPage({ name: 't51031en.html' })); delete process.env.RB_LANG; await p2.waitForTimeout(400);
    const g2 = await p2.evaluate((cs) => cs.map(([k]) => window.__rbI18n.tr(k)), cases); g2.forEach((x, i) => { got[i] = x; });
  }
  cases.forEach(([k, want], i) => ok(got[i] === want, '3 ' + k.slice(0, 16) + ' → ' + got[i]));
  // 4 itch.io の判定
  const src = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const m = /const itch = (.+?);\n/.exec(src);
  ok(!!m, '4 itch.io の判定がある');
  if (m) {
    const f = new Function('location', 'return ' + m[1] + ';');
    const on = ['html-classic.itch.zone', 'v6p9d9t4.ssl.hwcdn.net', 'jirodasu.itch.io'].map((h) => f({ hostname: h })), off = ['jirodasu.github.io', 'localhost', 'itch.zone.example.com'].map((h) => f({ hostname: h }));
    ok(on.every(Boolean) && !off.some(Boolean), '4 itch.io の上だけ true ' + JSON.stringify([on, off]));
    ok(/if \(!itch && 'serviceWorker' in navigator/.test(src), '4 itch.io の上では sw.js を登録しない');
  }
  await b.close();
  console.log(fails ? '不合格 ' + fails : '全て合格'); process.exit(fails ? 1 : 0);
})();
