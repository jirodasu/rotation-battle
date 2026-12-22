// v5.10.57 UI指示書v2（動画レビューの6点）
//  A1 戦闘中の「回す」札は金で塗らない：回さない札と背景の明るさが同じ（相対輝度の差0.05以内）。溜めが最大のときだけ枠が金（chgmax）
//  A2 札の文字と状態の文字（無傷など）：背景に対して 4.5:1 以上
//  B1 突入した2人の数字が同時に出ても重ならない（320px）。内訳は11px以上
//  C1 演出中の下の枠に、いま起きたことが1件だけ出る（過去の分は積まない）。決断の札と演出の枠で盤面が動かない
//  C2 報酬の画面に続きがあるとき、下の端をぼかす（more）。長押しで説明の札に i の印
//  C3 戦闘中の空きマスの点線は薄い（idle）。陣立てでは今までどおり
const { launch, testPage } = require('./_env');
let fail = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fail++; };
const TIPS = JSON.stringify({ stars: 1, gauge: 1, bind: 1, entry: 1, charge: 1, pierce: 1, stamina: 1, combo: 1, hmIntro: 1, trinity: 1, bench: 1, einfo: 1, gate: 1, lamp: 1, stayed: 1, mid: 1, highhp: 1, doom: 1, rel: 1, sup17: 1, entry26: 1, heal14: 1 });
async function open(b, w, h) {
  const ctx = await b.newContext({ viewport: { width: w || 375, height: h || 812 }, isMobile: true, hasTouch: true });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript((t) => { try { localStorage.setItem('rb-tips', t); localStorage.setItem('rb-swapdemo', '1'); } catch (e) { /* なし */ } }, TIPS);
  await p.goto(testPage()); await p.waitForTimeout(400); await p.click('#cover'); await p.waitForTimeout(300);
  await p.evaluate(() => window.__rb.beginExp('std', 1)); await p.waitForTimeout(600);
  return { ctx, p, errs };
}
async function waitChoose(p) { for (let i = 0; i < 200; i++) { const s = await p.evaluate(() => [window.__rb.phase, !document.getElementById('tip').hidden]); if (s[1]) await p.click('#tipOk'); else if (s[0] === 'choose' || s[0] === 'over') return s[0]; await p.waitForTimeout(100); } return 'timeout'; }
const toBattle = async (p, hp, vid) => {
  await p.evaluate(([hp, vid]) => { const R = window.__rb; R.run.enemy = R.expEnemy(1, null, 0); if (hp) R.run.enemy.hp = R.run.enemy.max = hp; document.getElementById('runv').hidden = true; R.toPrepForTest();
    if (vid) { const u = R.grid.flat().filter(Boolean); const g = R.grid; for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) g[r][c] = null; g[0][0] = u[0]; g[1][0] = u[1]; g[1][1] = u[2]; g[2][0] = u[3]; }   // 動画の並び：攻撃1・補助2・回復1
    R.render(); }, [hp || 0, !!vid]);
  await p.waitForTimeout(300);
  const prep = await p.evaluate(() => [...document.querySelectorAll('.sock')].map((e) => e.classList.contains('idle')));
  await p.click('#btnStart'); await waitChoose(p);
  return prep;
};
// 札の背景の明るさ：画面の画素から測る（枠の飾りを避けて、札の中の文字のない所。いちばん下の行の右側：溜めの行の文字は左に寄る）
const lum = (rgb) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }; return 0.2126 * f(rgb[0]) + 0.7152 * f(rgb[1]) + 0.0722 * f(rgb[2]); };
const cr = (a, b) => { const x = Math.max(a, b), y = Math.min(a, b); return (x + 0.05) / (y + 0.05); };
const parse = (s) => (s.match(/\d+(\.\d+)?/g) || []).slice(0, 3).map(Number);
async function cardBg(p, id) {
  const r = await p.evaluate((id) => { const q = document.getElementById(id).getBoundingClientRect(); return { x: q.x, y: q.y, w: q.width, h: q.height }; }, id);
  const buf = await p.screenshot({ clip: { x: r.x + r.w * 0.84, y: r.y + r.h - 22, width: 6, height: 6 } });
  return p.evaluate(async (b64) => { const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; let s = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) { s[0] += d[i]; s[1] += d[i + 1]; s[2] += d[i + 2]; } const n = d.length / 4; return s.map((x) => Math.round(x / n)); }, buf.toString('base64'));
}
(async () => {
  const b = await launch();
  // A1・A2・C1・C3
  { const { ctx, p, errs } = await open(b);
    const prep = await toBattle(p, 900);
    ok(prep.length > 0 && prep.every((x) => !x), 'C3 陣立ての空きマスは今までどおり（idle なし） ' + prep.length);
    const sock = await p.evaluate(() => { const e = document.querySelector('.sock'); return e ? [e.classList.contains('idle'), getComputedStyle(e).borderTopColor] : null; });
    ok(sock && sock[0] && /0\.2\)/.test(sock[1]), 'C3 戦闘中の空きマスの点線は薄い ' + JSON.stringify(sock));
    const bgR = await cardBg(p, 'btnRotate'), bgS = await cardBg(p, 'btnStay');
    const dl = Math.abs(lum(bgR) - lum(bgS));
    ok(dl <= 0.05, 'A1 回す札と回さない札の背景の明るさの差 ' + dl.toFixed(3) + ' ' + JSON.stringify([bgR, bgS]));
    const tx = await p.evaluate(() => ['btnRotate', 'btnStay'].map((id) => [...document.querySelectorAll('#' + id + ' .oc-r b, #' + id + ' .oc-r i')].map((e) => getComputedStyle(e).color)));
    const worst = Math.min(...tx[0].map((c) => cr(lum(parse(c)), lum(bgR))), ...tx[1].map((c) => cr(lum(parse(c)), lum(bgS))));
    ok(worst >= 4.5, 'A2 札の文字と状態の文字のコントラスト（最小） ' + worst.toFixed(2));
    ok(await p.evaluate(() => !document.getElementById('btnRotate').classList.contains('chgmax')), 'A1 溜め0では金の枠なし');
    const boxes0 = await p.evaluate(() => ['eart', 'board'].map((id) => { const e = document.getElementById(id) || document.querySelector('.' + id); if (!e) return null; let x = 0, y = 0; for (let q = e; q; q = q.offsetParent) { x += q.offsetLeft; y += q.offsetTop; } return [x, y, e.offsetWidth, e.offsetHeight].join(','); }));   // 揺れの動き（transform）は除いて、置き場所と大きさ
    // 演出中の枠
    await p.click('#btnStay');
    let logs = [];
    for (let i = 0; i < 40; i++) { const t = await p.evaluate(() => { const e = document.getElementById('skLog'); return e && !document.getElementById('btnSkip').hidden ? e.textContent : null; }); if (t != null && t && logs[logs.length - 1] !== t) logs.push(t); await p.waitForTimeout(100); }
    const one = await p.evaluate(() => { const e = document.getElementById('skLog'); return e.classList.contains('sum') ? e.querySelectorAll('.sm-h').length === 1 && e.children.length === 2 : e.childNodes.length <= 1; });
    ok(logs.length >= 1 && one, 'C1 演出中の枠に、いま起きたことが1件だけ出る ' + JSON.stringify(logs.slice(0, 4)));
    const boxes1 = await p.evaluate(() => ['eart', 'board'].map((id) => { const e = document.getElementById(id) || document.querySelector('.' + id); if (!e) return null; let x = 0, y = 0; for (let q = e; q; q = q.offsetParent) { x += q.offsetLeft; y += q.offsetTop; } return [x, y, e.offsetWidth, e.offsetHeight].join(','); }));   // 揺れの動き（transform）は除いて、置き場所と大きさ
    ok(JSON.stringify(boxes0) === JSON.stringify(boxes1), 'C1 決断と演出で敵・盤面の位置と大きさが同じ ' + JSON.stringify([boxes0, boxes1]));
    await waitChoose(p);
    for (let k = 0; k < 2; k++) { await p.click('#btnStay'); await waitChoose(p); }
    const c3 = await p.evaluate(() => { const R = window.__rb; R.grid[1].forEach((u) => { if (u) u.chg = 3; }); R.render(); return document.getElementById('btnRotate').classList.contains('chgmax'); });   // v5.10.59：金の枠は、次に攻撃列へ入る仲間（補助列）の溜めが最大のとき
    ok(c3, 'A1 入る仲間の溜め3で回す札の枠が金（chgmax）');
    await p.waitForTimeout(900);   // 札の数字が入り終わり、回せるようになった瞬間の光（glint）が消えてから測る
    const bgR3 = await cardBg(p, 'btnRotate');
    ok(Math.abs(lum(bgR3) - lum(bgS)) <= 0.05, 'A1 溜め3でも札全体は金で塗らない ' + JSON.stringify(bgR3));
    ok(!errs.length, 'エラーなし ' + errs.join(' / '));
    await ctx.close(); }
  // B1 数字の重なり（320px・突入2人が同時に攻撃）
  { const { ctx, p, errs } = await open(b, 320, 568);
    await toBattle(p, 900, true);
    await p.evaluate(() => { window.__pops = []; new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => { if (n.classList && n.classList.contains('pop')) { const t = performance.now(); setTimeout(() => { const r = n.getBoundingClientRect(), tx = n.querySelector('svg text'); let w = r.width; try { if (tx) w = tx.getBBox().width; } catch (e) { /* なし */ } window.__pops.push({ t, cls: n.className, x: parseFloat(n.style.left), y: parseFloat(n.style.top), w, fs: parseFloat(getComputedStyle(n).fontSize), txt: n.textContent }); }, 30); } }))).observe(document.getElementById('fx'), { childList: true }); });
    for (let k = 0; k < 2; k++) { await p.click('#btnStay'); await waitChoose(p); }
    await p.evaluate(() => { window.__pops = []; });
    await p.click('#btnRotate'); await waitChoose(p); await p.waitForTimeout(200);
    const pops = await p.evaluate(() => window.__pops);
    if (process.env.DBG) console.log(JSON.stringify(pops.map((q) => [q.cls, q.txt.slice(0, 20), Math.round(q.x)])));
    const big = pops.filter((q) => /\bdmg\b/.test(q.cls) && /\bbig\b/.test(q.cls));
    let lap = 0; for (let i = 0; i < big.length; i++) for (let j = i + 1; j < big.length; j++) { const A = big[i], B = big[j]; if (Math.abs(A.t - B.t) < 1300 && Math.abs(A.y - B.y) < 70 && Math.abs(A.x - B.x) < (A.w + B.w) / 2) lap++; }
    ok(big.length >= 2 && lap === 0, 'B1 320px で敵の上の数字が重ならない（' + big.length + '個・重なり' + lap + '） ' + JSON.stringify(big.map((q) => [q.txt, Math.round(q.x), Math.round(q.w)])));
    const sub = pops.filter((q) => /\bsub\b/.test(q.cls));
    ok(sub.every((q) => q.fs >= 11), 'B1 内訳の文字は11px以上 ' + [...new Set(sub.map((q) => q.fs))].join(','));
    ok(!errs.length, 'エラーなし ' + errs.join(' / '));
    await ctx.close(); }
  // C2 報酬の画面
  { const { ctx, p, errs } = await open(b, 375, 812);
    await toBattle(p, 900);
    await p.evaluate(() => { window.__rb.enemy.hp = 1; window.__rb.render(); });
    await p.click('#btnStay');
    for (let i = 0; i < 80; i++) { if (await p.evaluate(() => !document.getElementById('runv').hidden && (document.querySelectorAll('#rvCards .rv-card').length || document.querySelector('#rvCards .rv-cta')))) break; await p.waitForTimeout(150); }
    if (await p.$('#rvCards .rv-cta')) { await p.click('#rvCards .rv-cta'); }   // v5.10.74：勝利まとめ→「報酬を選ぶ」で報酬選択
    await p.waitForTimeout(1500);
    const r = await p.evaluate(() => { const c = document.querySelector('#runv .r-card'); return { more: c.classList.contains('more'), sc: c.scrollHeight > c.clientHeight + 8, info: document.querySelectorAll('#rvCards .rv-card.hd .rv-info').length, hd: document.querySelectorAll('#rvCards .rv-card.hd').length }; });
    ok(r.more === r.sc, 'C2 続きがあるときだけ下の端をぼかす ' + JSON.stringify(r));
    await p.evaluate(() => { const c = document.querySelector('#runv .r-card'); c.scrollTop = c.scrollHeight; }); await p.waitForTimeout(200);
    ok(await p.evaluate(() => !document.querySelector('#runv .r-card').classList.contains('more')), 'C2 いちばん下まで送ると、ぼかしが消える');
    ok(r.info > 0 && r.info <= r.hd, 'C2 長押しで説明の札に i の印 ' + r.info + '/' + r.hd);
    ok(!errs.length, 'エラーなし ' + errs.join(' / '));
    await ctx.close(); }
  await b.close();
  console.log(fail ? 'FAIL ' + fail : 'ALL OK');
  process.exit(fail ? 1 : 0);
})();
