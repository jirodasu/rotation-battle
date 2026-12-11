// バグ探しの巡回（v5.10.42・合否は付けない調べもの）：チュートリアルを通してから、遠征を自動で遊び回り、
//   場面が変わるたびに「画面の横のはみ出し・画面の外へ出た文字・欠けた文字・ほかの物に隠れた文字・重なったボタン・小さすぎる字・ページのエラー」を集める。
//   見つかった種類ごとに最初の1枚を、その要素を赤枠で囲んで tests/out/sweep/ に保存し、一覧を tests/out/sweep/report.json に書く。
//   node tests/sweep.js [幅x高さ ...]（既定 320x568 375x667 390x844）  STEPS=操作の回数（既定 260）  SEED=乱数
const fs = require('fs'), path = require('path');
const { launch, testPage, tutWalk } = require('./_env');
const OUT = path.join(__dirname, 'out', process.env.SWEEP_DIR || 'sweep'); fs.mkdirSync(OUT, { recursive: true });
const sizes = (process.argv.slice(2).length ? process.argv.slice(2) : ['320x568', '375x667', '390x844']).map((s) => s.split('x').map(Number));
const STEPS = +(process.env.STEPS || 260);
let seed = +(process.env.SEED || 7); const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const NOCLICK = ['setReset', 'rcGo', 'ncGo', 'installBtn', 'snd', 'coQuit'];
const found = new Map();
// ページ内：見えている要素を調べる
const AUDIT = () => {
  const W = innerWidth, H = innerHeight, out = [];
  const desc = (e) => (e.id ? '#' + e.id : e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '')) + ' 「' + (e.textContent || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 24) + '」';
  const shown = (e) => { const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false; for (let x = e; x && x.nodeType === 1; x = x.parentElement) { const c = getComputedStyle(x); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity < 0.05) return false; } return r.bottom > 0 && r.top < H && r.right > 0 && r.left < W; };
  const sig = [...document.querySelectorAll('body > *, #app > *, .dock > *')].filter((e) => !e.hidden && e.id && shown(e)).map((e) => e.id).sort().join(',');
  if (document.documentElement.scrollWidth > W + 1) out.push({ k: 'docOverflow', d: '画面が横にはみ出す ' + document.documentElement.scrollWidth + '>' + W });
  const texts = []; const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); const seen = new Set();
  while (tw.nextNode()) { const t = tw.currentNode; if (!t.textContent.trim()) continue; const e = t.parentElement; if (!e || seen.has(e) || e.closest('svg,script,style,[aria-hidden="true"]')) continue; seen.add(e); if (shown(e)) texts.push(e); }
  // 隠れた文字は pointer-events を全部有効にして、文字の中心で一番上の要素を見る
  const st = document.createElement('style'); st.textContent = '*{pointer-events:auto!important}'; document.head.appendChild(st);
  for (const e of texts) {
    const r = e.getBoundingClientRect(), c = getComputedStyle(e);
    if (r.right > W + 1 || r.left < -1) out.push({ k: 'offscreen', d: '画面の外へ出た文字 ' + desc(e) + ' [' + Math.round(r.left) + '〜' + Math.round(r.right) + ']', el: e });
    if (parseFloat(c.fontSize) < 10) out.push({ k: 'tiny', d: '10px未満の字 ' + parseFloat(c.fontSize) + 'px ' + desc(e), el: e });
    if ((e.scrollWidth > e.clientWidth + 1 && c.overflow !== 'visible' && e.clientWidth > 0) || (e.scrollHeight > e.clientHeight + 2 && /hidden|clip/.test(c.overflowY) && e.clientHeight > 0 && !/auto|scroll/.test(c.overflowY)))
      out.push({ k: c.textOverflow === 'ellipsis' ? 'ellipsis' : 'clip', d: (c.textOverflow === 'ellipsis' ? '…で省いた文字 ' : '欠けた文字 ') + desc(e) + ' ' + e.scrollWidth + '/' + e.clientWidth, el: e });
    const cx = Math.min(W - 1, Math.max(0, r.left + r.width / 2)), cy = Math.min(H - 1, Math.max(0, r.top + r.height / 2));
    const top = document.elementFromPoint(cx, cy);
    if (top && top !== e && !e.contains(top) && !top.contains(e)) {
      const tc = getComputedStyle(top);
      const ownText = [...top.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      const clear = (tc.backgroundColor === 'rgba(0, 0, 0, 0)' || tc.backgroundColor === 'transparent') && tc.backgroundImage === 'none' && !ownText && top.tagName !== 'IMG' && top.tagName !== 'CANVAS' && top.tagName !== 'image';
      const fxLayer = top.closest('#fx, .fx, .pop, .dmg, .float');   // 一瞬だけ出るダメージの数字・演出は除く
      if (!clear && !fxLayer) out.push({ k: 'covered', d: '隠れた文字 ' + desc(e) + ' ← ' + desc(top), el: e });
    }
  }
  document.querySelectorAll('body *').forEach((e) => { const c = getComputedStyle(e); if (!/auto|scroll/.test(c.overflowY) || e.scrollHeight <= e.clientHeight + 4 || e.clientHeight < 20 || !shown(e)) return; if (e === document.scrollingElement) return;
    out.push({ k: 'scrollbox', d: '中を送らないと全部見えない枠 ' + desc(e).slice(0, 40) + ' ' + e.scrollHeight + '/' + e.clientHeight, el: e }); });
  const onTop = (e) => { const r = e.getBoundingClientRect(), t = document.elementFromPoint(Math.min(W - 1, r.left + r.width / 2), Math.min(H - 1, Math.max(0, r.top + r.height / 2))); return !!t && (t === e || e.contains(t)); };
  const btns = [...document.querySelectorAll('button,[role=button]')].filter((b) => shown(b) && !b.disabled && onTop(b));
  for (let i = 0; i < btns.length; i++) for (let j = i + 1; j < btns.length; j++) {
    const a = btns[i], b = btns[j]; if (a.contains(b) || b.contains(a)) continue; const p = a.getBoundingClientRect(), q = b.getBoundingClientRect();
    const ix = Math.max(0, Math.min(p.right, q.right) - Math.max(p.left, q.left)), iy = Math.max(0, Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top));
    if (ix * iy > 0.2 * Math.min(p.width * p.height, q.width * q.height)) out.push({ k: 'btnOverlap', d: '重なったボタン ' + desc(a) + ' × ' + desc(b), el: a });
  }
  st.remove();
  window.__sweepEls = out.map((o) => o.el);
  return { sig, items: out.map((o, i) => ({ k: o.k, d: o.d, i })) };
};
async function snap(p, w, h, label) {
  const r = await p.evaluate(AUDIT).catch((e) => { console.log('AUDIT エラー', label, e.message.split('\n')[0]); return null; }); if (!r) return;
  for (const it of r.items) {
    const key = it.k + '|' + it.d.replace(/\d+(\/\d+)?/g, '#');
    if (found.has(key)) { found.get(key).n++; if (!found.get(key).sizes.includes(w)) found.get(key).sizes.push(w); continue; }
    const file = 'f' + String(found.size + 1).padStart(3, '0') + '_' + it.k + '_' + w + '.jpg';
    await p.evaluate((i) => { const e = window.__sweepEls[i]; if (e) { e.__ol = e.style.outline; e.style.outline = '3px solid red'; } }, it.i).catch(() => {});
    await p.screenshot({ path: path.join(OUT, file), type: 'jpeg', quality: 70 }).catch(() => {});
    await p.evaluate((i) => { const e = window.__sweepEls[i]; if (e) e.style.outline = e.__ol || ''; }, it.i).catch(() => {});
    found.set(key, { k: it.k, d: it.d, where: label + ' / ' + r.sig, sizes: [w], n: 1, file });
  }
}
const SM = () => { const R = window.__rb, g = R.grid, e = R.enemy; if (!e || !e.pattern) return false; const act = e.pattern[(R.turn - 1) % e.pattern.length]; const front = []; for (let c = 0; c < R.cols; c++) if (g[0][c]) front.push(g[0][c]); if (!front.length) return true; if (act && act.dmg) { const low = front.reduce((a, b) => (b.hp < a.hp ? b : a)); if (low.hp <= act.dmg * (act.hits || 1)) return true; } return front.reduce((s, u) => s + u.hp / u.max, 0) / front.length < 0.5; };
(async () => {
  const b = await launch(); const errs = [];
  for (const [w, h] of sizes) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true }); const p = await ctx.newPage();
    p.on('dialog', (d) => { errs.push(w + ' ダイアログ: ' + d.message()); d.dismiss().catch(() => {}); }); p.on('pageerror', (e) => errs.push(w + ': ' + e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/favicon|net::ERR|Failed to load resource|CORS policy/.test(m.text())) errs.push(w + ' console: ' + m.text()); });
    await p.goto(testPage({ name: 'sweep' + w + '.html' })); await p.waitForTimeout(500);
    await snap(p, w, h, 'タイトル（タップ前）'); await p.click('#cover').catch(() => {}); await p.waitForTimeout(500); await snap(p, w, h, 'タイトル');
    // チュートリアル：出た見出しごとに調べる
    await p.click('#beginTut').catch(() => {});
    let n = 0; await tutWalk(p, 'end', async (pp, s) => { if (n++ % 2 === 0) await snap(pp, w, h, 'チュートリアル：' + (s.text || '').slice(0, 16)); }).catch((e) => errs.push(w + ' tutWalk: ' + e.message.split('\n')[0]));
    console.log('チュートリアル終わり', w, n); await p.waitForTimeout(800); await snap(p, w, h, 'チュートリアルの結果');
    // 遠征：タイトルへ戻って始め、遊び回る
    await p.evaluate(() => { const hb = document.getElementById('homeBtn'); if (hb && !hb.hidden) hb.click(); }).catch(() => {}); await p.waitForTimeout(600);
    await p.evaluate(() => { const c = document.getElementById('cover'); if (c && !c.hidden) document.getElementById('begin').click(); }).catch(() => {}); await p.waitForTimeout(800);
    let lastSig = '', stuck = 0; const T0 = Date.now(); console.log('遠征を開始', w);
    for (let s = 0; s < STEPS; s++) {
      const st = await p.evaluate(() => { const $ = (id) => document.getElementById(id); const R = window.__rb; return { ph: R ? R.phase : '', tip: !$('tip').hidden, choose: !$('btnRotate').hidden && getComputedStyle($('dock')).visibility !== 'hidden', dis: $('btnRotate').disabled, cover: !$('cover').hidden,
        sig: [...document.querySelectorAll('body > *, #app > *')].filter((e) => !e.hidden && e.id && e.getBoundingClientRect().height > 0 && getComputedStyle(e).display !== 'none').map((e) => e.id).sort().join(',') + '|' + (R ? R.phase : '') }; }).catch(() => null);
      if (!st) { console.log('state NG at', s); break; }
      if (process.env.SWEEP_LOG) console.log(s, ((Date.now() - T0) / 1000).toFixed(0) + 's', st.sig.slice(0, 80));
      if (st.sig !== lastSig || s % 15 === 0) { await snap(p, w, h, '遠征 ' + s); lastSig = st.sig; }
      if (st.tip) { const ok = await p.click('#tipOk', { timeout: 1500 }).then(() => true).catch(() => false); if (!ok) { stuck++; await p.evaluate(() => { for (const id of ['helpClose', 'setClose', 'zkX', 'logX', 'slX', 'cardClose']) { const e = document.getElementById(id); if (e && e.offsetParent) e.click(); } }).catch(() => {}); if (stuck === 3) { errs.push(w + ' 案内の「わかった」が押せない状態が続いた（' + st.sig.slice(0, 70) + '）'); await snap(p, w, h, '案内が押せない'); } } else stuck = 0; await p.waitForTimeout(150); continue; }
      if (st.cover) { await p.evaluate(() => { const r = document.getElementById('resume'); (r && !r.hidden ? r : document.getElementById('begin')).click(); }).catch(() => {}); await p.waitForTimeout(800); continue; }
      if (st.choose) { const rot = await p.evaluate(SM).catch(() => false); await p.click(rot && !st.dis ? '#btnRotate' : '#btnStay').catch(() => {}); await p.waitForTimeout(200); continue; }
      // 押せる物を集めて1つ押す（主要なボタンを多めに）
      const cands = await p.evaluate((NO) => {
        const shown = (e) => { const r = e.getBoundingClientRect(); if (r.width < 4 || r.height < 4 || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) return false; for (let x = e; x && x.nodeType === 1; x = x.parentElement) { const c = getComputedStyle(x); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity < 0.05) return false; } const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!t && (t === e || e.contains(t) || t.contains(e)); };
        const els = [...document.querySelectorAll('button,[role=button],a[href="#"],.node,[data-go],[data-pick],[onclick]')].filter((e) => !e.disabled && !NO.includes(e.id) && !/削除|消す|消して|リセット|English/.test(e.textContent) && shown(e));
        window.__cands = els; return els.map((e, i) => ({ i, pri: /primary|go|gold/.test(e.className) || e.id === 'next' || e.id === 'btnStart' || e.id === 'rvGo' }));
      }, NOCLICK).catch(() => []);
      if (!cands.length) { await p.waitForTimeout(300); continue; }
      const pri = cands.filter((c) => c.pri); const pick = pri.length && rnd() < 0.6 ? pri[Math.floor(rnd() * pri.length)] : cands[Math.floor(rnd() * cands.length)];
      await p.evaluate((i) => window.__cands[i].click(), pick.i).catch(() => {}); await p.waitForTimeout(350);
    }
    await ctx.close();
    report();
  }
  await b.close();
  report(true);
  function report(fin) {
  const list = [...found.values()];
  fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify({ errs, list }, null, 1));
  const by = {}; list.forEach((x) => { by[x.k] = (by[x.k] || 0) + 1; });
  console.log('種類ごとの件数', JSON.stringify(by), 'エラー', errs.length);
  errs.slice(0, 20).forEach((e) => console.log('ERR', e));
  if (fin) list.filter((x) => x.k !== 'ellipsis').forEach((x) => console.log(x.file, x.sizes.join('/'), x.d, '｜', x.where.slice(0, 90)));
  }
})();
