// v5.10.5 空想曲線 vol.23 Dark の仮当て（?uivol23）
//  1 フラグなし：html に印が付かず、会話の窓・決断の札・敵のHPの見た目（計算後のスタイル）が main と同じ
//  2 ?uivol23=1／=2：印が付き、会話の窓・名前札・次への印・決断の札の枠・敵のHPの枠が素材に変わる
//  3 会話：枠の高さはページを送っても変わらない／名前札は話す人の側／文は2行まで／「とばす」の位置は今のまま（320・375・390）
//  4 =2 の札は角を落とす（clip-path）、=1 は落とさない。金の枠は回す（と、維持しかできないときの維持）だけ
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs'); const { execSync } = require('child_process');
let ng = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) ng++; };
const ROOT = path.resolve(__dirname, '..'), OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const MAIN = path.join(ROOT, '.main-v5105.html');   // 書体（fonts/）を同じように読むため、index.html と同じ場所に置く（終わったら消す）
fs.writeFileSync(MAIN, execSync('git show main:index.html', { cwd: ROOT, maxBuffer: 1 << 28 }));
const CUR = path.join(ROOT, 'index.html');
const META = { runs: 3, clears: 1, ach: { first: 1 }, won: { 'std:1': 1 }, zk: { seen: {}, kill: {}, talk: { 1: 1 } } };
(async () => {
  const b = await chromium.launch();
  const open = async (file, q, w = 390, h = 844) => {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
    await ctx.addInitScript((m) => { try { localStorage.setItem('rb-story', '1'); localStorage.setItem('rb-exp', JSON.stringify(m)); } catch (e) { /* */ } }, META);
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto('file://' + file + q); await p.waitForTimeout(400); await p.click('#press').catch(() => {}); await p.waitForTimeout(1200);
    await p.click('#storyBtn'); await p.waitForTimeout(300); await p.click('#slList .sl-item[data-k="1"]'); await p.waitForTimeout(500);
    return { p, errs, ctx };
  };
  const look = (p) => p.evaluate(() => {
    const cs = (sel, pe) => { const e = document.querySelector(sel); if (!e) return null; const s = getComputedStyle(e, pe || null); return [s.backgroundImage, s.backgroundColor, s.borderTopWidth, s.borderImageSource, s.borderRadius, s.padding, s.width, s.height, s.top, s.left, s.right, s.clipPath, s.content].join('|'); };
    return { cls: document.documentElement.className, box: cs('.tk-box'), name: cs('#tkName'), next: cs('.tk-next'), foot: cs('.tk-foot'), skip: cs('#tkSkip'), rot: cs('#btnRotate'), rotA: cs('#btnRotate', '::after'), stay: cs('#btnStay'), stayA: cs('#btnStay', '::after'), ebar: cs('.ebar'), ebarB: cs('.ebar', '::before') };
  });
  { // 1
    const a = await open(MAIN, ''), c = await open(CUR, '');
    const la = await look(a.p), lc = await look(c.p);
    ok(!/uiv23/.test(lc.cls), '1 フラグなしでは印が付かない ' + lc.cls);
    const diff = Object.keys(la).filter((k) => k !== 'cls' && la[k] !== lc[k]);
    ok(!diff.length, '1 フラグなしの見た目が main と同じ ' + JSON.stringify(diff.map((k) => [k, la[k], lc[k]])));
    ok(!a.errs.length && !c.errs.length, '1 エラーなし ' + a.errs.concat(c.errs).join(' / '));
    await a.ctx.close(); await c.ctx.close();
  }
  for (const v of ['1', '2']) for (const [w, h] of [[320, 640], [375, 812], [390, 844]]) {
    const off = await open(CUR, '', w, h); const offSkip = await off.p.evaluate(() => JSON.stringify(document.getElementById('tkSkip').getBoundingClientRect())); await off.ctx.close();
    const { p, errs, ctx } = await open(CUR, '?uivol23=' + v, w, h);
    const L = await look(p);
    if (w === 390) {
      ok(L.cls.includes('uiv23') && L.cls.includes('uiv23-' + v), '2 =' + v + ' 印が付く ' + L.cls);
      ok(/data:image\/webp/.test(L.box) && /data:image\/webp/.test(L.name) && /data:image\/webp/.test(L.next), '2 =' + v + ' 会話の窓・名前札・次への印が素材');
      ok(/data:image\/webp/.test(L.rotA) && /data:image\/webp/.test(L.stayA) && /data:image\/webp/.test(L.ebarB), '2 =' + v + ' 決断の札の枠・敵のHPの枠が素材');
      ok(v === '2' ? /polygon/.test(L.rot) && /polygon/.test(L.stay) : !/polygon/.test(L.rot), '4 =' + v + ' 角を落とすのは =2 だけ');
      const src = await p.evaluate(() => [getComputedStyle(document.getElementById('btnRotate'), '::after').borderImageSource.slice(0, 120), getComputedStyle(document.getElementById('btnStay'), '::after').borderImageSource.slice(0, 120)]);
      ok(src[0] !== src[1], '4 =' + v + ' 回すと維持の枠は別（金と青灰）');
    }
    const pages = [];
    for (let k = 0; k < 10; k++) {
      pages.push(await p.evaluate(() => { const bx = document.querySelector('.tk-box').getBoundingClientRect(), nm = document.getElementById('tkName').getBoundingClientRect(), t = document.getElementById('tkTxt'), lh = parseFloat(getComputedStyle(t).lineHeight);
        return { h: Math.round(bx.height), side: document.getElementById('talkView').classList.contains('sp-l') ? 'l' : 'r', nl: nm.left - bx.left, nr: bx.right - nm.right, lines: Math.round(t.getBoundingClientRect().height / lh), skip: JSON.stringify(document.getElementById('tkSkip').getBoundingClientRect()) }; }));
      await p.mouse.click(w / 2, h / 2); await p.waitForTimeout(260);
      if (await p.evaluate(() => document.getElementById('talkView').hidden)) break;
    }
    ok(pages.length >= 8 && pages.every((x) => x.h === pages[0].h), '3 =' + v + ' ' + w + ' 枠の高さが変わらない ' + pages.map((x) => x.h).join(','));
    ok(pages.every((x) => (x.side === 'l' ? x.nl < x.nr : x.nr < x.nl)), '3 =' + v + ' ' + w + ' 名前札は話す人の側 ' + pages.map((x) => x.side + Math.round(x.nl) + '/' + Math.round(x.nr)).join(','));
    ok(pages.every((x) => x.lines <= 2), '3 =' + v + ' ' + w + ' 文は2行まで ' + pages.map((x) => x.lines).join(''));
    ok(pages.every((x) => x.skip === offSkip), '3 =' + v + ' ' + w + ' 「とばす」の位置は今のまま');
    ok(!errs.length, '3 =' + v + ' ' + w + ' エラーなし ' + errs.join(' / '));
    await ctx.close();
  }
  await b.close(); try { fs.unlinkSync(MAIN); } catch (e) { /* */ }
  console.log(ng ? '不合格 ' + ng + ' 件' : '全て合格'); process.exit(ng ? 1 : 0);
})();
