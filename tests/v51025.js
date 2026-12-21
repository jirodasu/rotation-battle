// v5.10.25 敵の「速」「防」を絵に、「あと○発」をやめる（表示だけ。数値・ルール・セーブは変えない）
//  1 敵の札：素早さは矢印、防御は盾の絵。字（速・防）は出さず、数字はそのまま。読み上げには「素早さ」「防御」の言葉を残す
//  2 敵が複数の札（fc-sub）も同じ絵を使う（字の「速」「防」が無い）
//  3 盤：HPが少なくて攻撃を受ける仲間がいても「あと○発」の札は出ない。赤い数字（-9 など）は今まで通り
//  4 「あと○発」の説明の吹き出しも出ない。エラーなし。390px で撮る
//  5 仲間の行動順の番号は、敵の「行動順」の番号と同じ色（いま動く人の金色は別）
//  6 敵の行動の札に内側の白い枠線（::after の枠）が無い
//  7 背景：光輪・星・漂う粒・遠くのアーチ・章の模様は出さない。章の色（.chl の背景）と地平の飾り（.chl::after）、手前の柱（.sky::after）は残る
const fs = require('fs'), path = require('path');
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
const src = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const url = testPage({ name: 't51025.html' });
const TIPS = JSON.stringify({ stars: 1, gauge: 1, bind: 1, entry: 1, charge: 1, pierce: 1, stamina: 1, trinity: 1, bench: 1, combo: 1, hmIntro: 1 });
(async () => {
  const b = await launch(); const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript((t) => { try { localStorage.setItem('rb-tips', t); localStorage.setItem('rb-swapdemo', '1'); localStorage.setItem('rb-story', '1'); localStorage.setItem('rb-teach-inc', '9'); localStorage.setItem('rb-teach-num', '{"dm":1}'); } catch (e) { /* */ } }, TIPS);
  await p.goto(url); await p.waitForTimeout(300); await p.click('#cover'); await p.waitForTimeout(300);
  await p.click('#begin'); await p.waitForSelector('#rvCards .rv-card[data-i="0"], #rvCards .rv-cta', { state: 'visible', timeout: 30000 }); await p.click('#rvCards .rv-card[data-i="0"], #rvCards .rv-cta'); await p.click('#rvGo'); await p.waitForTimeout(1500);
  await p.click('#btnStart'); await p.waitForSelector('#btnRotate:not([hidden])', { timeout: 60000 });
  const e1 = await p.evaluate(() => { const e = document.getElementById('espd'), sp = [...e.children]; return { txt: e.textContent, svgs: e.querySelectorAll('.sic svg').length, lab: sp.map((x) => x.getAttribute('aria-label')), spd: window.__rb.enemy.spd, def: window.__rb.enemy.def, h: [...e.querySelectorAll('.sic')].map((x) => Math.round(x.getBoundingClientRect().height)) }; });
  ok(e1.svgs === 2 && !/[速防]/.test(e1.txt) && e1.txt === String(e1.spd) + String(e1.def) && e1.lab[0] === '素早さ' + e1.spd && e1.lab[1] === '防御' + e1.def && e1.h.every((x) => x >= 10 && x <= 18), '1 敵の札：矢印と盾の絵＋数字（字は無し・読み上げは言葉） ' + JSON.stringify(e1));
  const fc = src.slice(src.indexOf('<span class="fc-sub">'), src.indexOf('<span class="fc-st">'));
  ok(fc.includes('ICON.spd') && fc.includes('ICON.shield') && !/<small>[速防]<\/small>/.test(fc), '2 敵が複数の札も同じ絵（字の「速」「防」なし）');
  let seen = [], tips = [];
  for (let t = 0; t < 4; t++) {
    if (await p.evaluate(() => window.__rb.phase) !== 'choose') break;
    await p.evaluate(() => { window.__rb.grid.flat().filter(Boolean).forEach((u) => { u.hp = Math.min(u.hp, 10); }); window.__rb.render(); }); await p.waitForTimeout(900);
    seen.push(await p.evaluate(() => ({ inc: [...document.querySelectorAll('#board .inc')].map((x) => x.textContent), n: document.querySelectorAll('.inc-n').length, ah: /あと\d+発/.test(document.getElementById('board').textContent) })));
    tips.push(await p.evaluate(() => { const n = document.querySelector('#numTip.on'); return n ? n.textContent : ''; }));
    if (t === 0) { fs.mkdirSync(path.join(__dirname, 'out', 'v51025'), { recursive: true }); await p.screenshot({ path: path.join(__dirname, 'out', 'v51025', 'battle_390x844.png') }); }
    await p.click('#btnStay'); for (let k = 0; k < 80; k++) { await p.waitForTimeout(250); const ph = await p.evaluate(() => window.__rb.phase); if (ph === 'choose' || ph === 'over') break; }
  }
  ok(seen.length > 0 && seen.some((x) => x.inc.length) && seen.every((x) => x.n === 0 && !x.ah), '3 HPが少なくても「あと○発」は出ず、赤い数字は出る ' + JSON.stringify(seen));
  ok(tips.every((x) => !/発/.test(x)), '4 「あと○発」の説明は出ない ' + JSON.stringify(tips));
  const col = await p.evaluate(() => { const bg = (e) => e && getComputedStyle(e).backgroundColor; const a = [...document.querySelectorAll('#board .tok .nm .odn:not([hidden]):not(.now)')].map(bg); return { foe: bg(document.querySelector('.e-ord .odn:not(.now)')) || bg(document.querySelector('.e-ord .odn')), ally: a }; });
  ok(col.ally.length > 0 && col.ally.every((c) => c === 'rgb(126, 29, 20)'), '5 仲間の行動順の番号は敵と同じ赤 ' + JSON.stringify(col));
  const tk = await p.evaluate(() => { const t = document.querySelector('.ticket'); const a = t && getComputedStyle(t, '::after'); return a ? { content: a.content, bw: a.borderTopWidth, bs: a.borderTopStyle } : null; });
  ok(!!tk && (tk.content === 'none' || tk.bs === 'none' || tk.bw === '0px'), '6 敵の行動の札に内側の白い枠線が無い ' + JSON.stringify(tk));
  const bgs = await p.evaluate(() => { const d = (sel, pe) => { const e = document.querySelector(sel); return e ? getComputedStyle(e, pe || null).display : 'なし'; }; const ch = document.body.dataset.ch || '0'; return { sun: d('.scene .sun'), stars: d('.scene .stars'), mist: d('.scene .miasma'), far: d('.scene .sky', '::before'), pat: d('.scene .chl.c' + ch, '::before'), near: d('.scene .sky', '::after'), deco: d('.scene .chl.c' + ch, '::after'), tint: getComputedStyle(document.querySelector('.scene .chl.c' + ch)).backgroundImage.slice(0, 15) }; });
  ok(['sun', 'stars', 'mist', 'far', 'pat'].every((k) => bgs[k] === 'none') && bgs.near !== 'none' && bgs.deco !== 'none' && /gradient/.test(bgs.tint), '7 背景：光輪・星・粒・遠くのアーチ・模様は出さず、章の色・地平の飾り・手前の柱は残る ' + JSON.stringify(bgs));
  ok(!errs.length, '4 ページのエラーなし ' + errs.join('/'));
  await b.close();
  console.log(fails ? '不合格 ' + fails : '全て合格'); process.exit(fails ? 1 : 0);
})();
