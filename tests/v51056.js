// v5.10.56 ボタン・丸ボタン・窓・設定のスイッチとスライダーを空想曲線 vol.23 Dark に（2026-12-14 承認：角を落とした長方形・紺の窓・スイッチとスライダーも替える）
//  1 タイトル：環廊へ（主のボタン）は明るい板（--ku-btn2）、設定・図鑑・チュートリアルは暗い板（--ku-btn）。生成AI製の btn_gold・btn_dark を読み込まない
//  2 地図・戦闘：ふつうのボタンは暗い板、主のボタンは明るい板。右上の丸ボタンは丸い枠（--ku-circ）。回す／回さないの札は前のまま（--ku-fs/--ku-fg）
//  3 窓（ヒントの札・地図の札・設定・あそびかた）は紺の窓（--ku-win）。窓を替えても、ヒントの札の位置と大きさは変わらない（枠の幅は0のまま絵だけ重ねる）
//  4 設定：スイッチはオン／オフの絵（--ku-tgon/--ku-tgoff）。押すと絵が入れ替わる。スライダーのつまみは菱形（--ku-knob）
//  5 320×568・390×844 で横にはみ出さない。エラーなし
const { launch, testPage } = require('./_env');
let fail = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fail++; };
const TIPS = JSON.stringify({ stars: 1, gauge: 1, bind: 1, entry: 1, charge: 1, pierce: 1, stamina: 1, combo: 1, hmIntro: 1, trinity: 1, bench: 1, einfo: 1, lamp: 1 });
// 要素の絵が、どの部品（--ku-xxx）かを返す
const KIND = () => { window.__kind = (el, prop) => { const s = getComputedStyle(el)[prop || 'borderImageSource'] || ''; const cs = getComputedStyle(document.documentElement);
  for (const v of ['btn2', 'btn', 'circ', 'win', 'tgon', 'tgoff', 'knob', 'fs', 'fg']) { const t = cs.getPropertyValue('--ku-' + v).trim(); if (t && s.includes(t.slice(60, 120))) return v; } return s.slice(0, 30) || 'none'; }; };
(async () => {
  const b = await launch();
  for (const [w, h] of [[390, 844], [320, 568]]) {
    const tag = w + '×' + h;
    const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
    const p = await ctx.newPage(); const errs = [], reqs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('request', (r) => reqs.push(r.url()));
    await p.addInitScript((t) => { try { localStorage.setItem('rb-tips', t); localStorage.setItem('rb-swapdemo', '1'); } catch (e) { /* なし */ } }, TIPS);
    await p.goto(testPage()); await p.waitForTimeout(500); await p.evaluate(KIND);
    await p.click('#cover'); await p.waitForTimeout(500);
    const t1 = await p.evaluate(() => ({ begin: __kind(document.getElementById('begin')), set: __kind(document.getElementById('setBtn')), over: document.documentElement.scrollWidth > innerWidth + 1 }));
    ok(t1.begin === 'btn2' && t1.set === 'btn' && !t1.over, tag + ' 1 タイトル：環廊へは明るい板、設定は暗い板 ' + JSON.stringify(t1));
    // 設定
    await p.click('#setBtn'); await p.waitForTimeout(400);
    const s1 = await p.evaluate(() => { const card = document.querySelector('.r-card:not([hidden])') || document.querySelector('[role="dialog"]:not([hidden]) .r-card'); const sw = document.getElementById('setVib'), rng = document.querySelector('.set-row input[type=range]');
      return { card: card ? __kind(card) : 'なし', sw: __kind(sw, 'backgroundImage'), on: sw.getAttribute('aria-checked'), knob: rng ? __kind(rng, 'backgroundImage') : 'なし' }; });
    ok(s1.card === 'win', tag + ' 3 設定の窓は紺の窓 ' + s1.card);
    ok((s1.on === 'true' ? s1.sw === 'tgon' : s1.sw === 'tgoff'), tag + ' 4 スイッチは素材のオン／オフの絵 ' + JSON.stringify(s1));
    await p.click('#setVib'); await p.waitForTimeout(200);
    const s2 = await p.evaluate(() => { const sw = document.getElementById('setVib'); return { sw: __kind(sw, 'backgroundImage'), on: sw.getAttribute('aria-checked') }; });
    ok(s2.on !== s1.on && (s2.on === 'true' ? s2.sw === 'tgon' : s2.sw === 'tgoff'), tag + ' 4 押すと絵が入れ替わる ' + JSON.stringify(s2));
    await p.click('#setVib'); await p.waitForTimeout(150);
    const thumb = await p.evaluate(() => { const r = document.querySelector('.set-row input[type=range]');
      // つまみの絵は ::-webkit-slider-thumb の規則にある
      return [...document.styleSheets].some((ss) => { try { return [...ss.cssRules].some((c) => /slider-thumb/.test(c.selectorText || '') && /--ku-knob/.test(c.cssText)); } catch (e) { return false; } }) && !!r; });
    ok(thumb, tag + ' 4 スライダーのつまみは菱形の絵（--ku-knob）');
    await p.evaluate(() => { const x = [...document.querySelectorAll('button')].find((e) => e.offsetParent && /閉じる/.test(e.textContent)); if (x) x.click(); }); await p.waitForTimeout(300);
    // 地図
    await p.evaluate(() => window.__rb.beginExp('std', 1)); await p.waitForTimeout(800);
    for (let i = 0; i < 5; i++) { if (await p.isVisible('#tip')) await p.click('#tipOk'); await p.waitForTimeout(150); }
    const m1 = await p.evaluate(() => { const c = [...document.querySelectorAll('.rv-card')].find((e) => e.offsetParent); const go = [...document.querySelectorAll('#runv .btn')].find((e) => e.offsetParent);
      return { card: c ? __kind(c) : 'なし', go: go ? __kind(go) : 'なし', over: document.documentElement.scrollWidth > innerWidth + 1 }; });
    ok(m1.card === 'win' && (m1.go === 'btn' || m1.go === 'btn2') && !m1.over, tag + ' 2・3 地図の札は紺の窓、ボタンは素材の板 ' + JSON.stringify(m1));
    // 戦闘：ヒントの札の位置は、窓の絵を外したときと同じ
    await p.evaluate(() => { const R = window.__rb; R.run.enemy = R.expEnemy(1, null, 'gate'); document.getElementById('runv').hidden = true; localStorage.setItem('rb-tips', JSON.stringify(Object.assign(JSON.parse(localStorage.getItem('rb-tips') || '{}'), { gate: 0 }))); R.toPrepForTest(); }); await p.waitForTimeout(500);
    await p.click('#btnStart');
    for (let i = 0; i < 80; i++) { if (await p.evaluate(() => window.__rb.phase === 'choose' && !document.getElementById('tip').hidden)) break; await p.waitForTimeout(100); }
    const b1 = await p.evaluate(() => { const tip = document.getElementById('tip'), r1 = tip.getBoundingClientRect(); const k = __kind(tip);
      document.documentElement.classList.remove('kuso'); const r0 = tip.getBoundingClientRect(); document.documentElement.classList.add('kuso');
      const ib = [...document.querySelectorAll('.icon-btn')].filter((e) => e.offsetParent).map((e) => __kind(e, 'backgroundImage'));
      return { tipOn: !tip.hidden, k, same: Math.abs(r1.top - r0.top) < 1 && Math.abs(r1.height - r0.height) < 1 && Math.abs(r1.width - r0.width) < 1, r1: [Math.round(r1.top), Math.round(r1.height)], r0: [Math.round(r0.top), Math.round(r0.height)], ib, rot: __kind(document.getElementById('btnStay'), 'borderImageSource') }; });
    ok(b1.tipOn && b1.k === 'win', tag + ' 3 ヒントの札は紺の窓 ' + b1.k);
    ok(b1.same, tag + ' 3 窓の絵を重ねても、ヒントの札の位置と大きさは変わらない ' + JSON.stringify([b1.r1, b1.r0]));
    ok(b1.ib.length >= 3 && b1.ib.every((x) => x === 'circ'), tag + ' 2 右上の丸ボタンは丸い枠 ' + b1.ib.join(','));
    const fr = await p.evaluate(() => { const st = getComputedStyle(document.getElementById('btnStay'), '::after').borderImageSource; const cs = getComputedStyle(document.documentElement); return ['fs', 'fg'].some((v) => st.includes(cs.getPropertyValue('--ku-' + v).trim().slice(60, 120))); });
    ok(fr, tag + ' 2 回す／回さないの札の枠は前のまま（--ku-fs/--ku-fg）');
    ok(!reqs.some((u) => /btn_gold|btn_dark/.test(u)), tag + ' 1 生成AI製のボタンの板（btn_gold・btn_dark）を読み込まない');
    ok(!errs.length, tag + ' 5 エラーなし ' + errs.join(' / '));
    await ctx.close();
  }
  await b.close();
  console.log(fail ? '不合格 ' + fail + ' 件' : '全て合格'); process.exit(fail ? 1 : 0);
})();
