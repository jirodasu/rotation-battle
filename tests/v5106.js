// v5.10.6 空想曲線 vol.23 Dark の部品を本採用（フラグなしでいつも出る）
//  1 html に kuso が付き、会話の窓・名前札・次への印・決断の札の枠・敵のHPの枠が素材。札は角を落とし、回すと維持の枠は同じ青灰（v5.10.57 から。金は溜め最大のときだけ）
//  2 会話：枠の高さはページを送っても変わらない／名前札は話す人の側／文は2行まで／「とばす」の位置は main と同じ（320・375・390）
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs'); const { execSync } = require('child_process');
let ng = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) ng++; };
const ROOT = path.resolve(__dirname, '..'), OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const MAIN = path.join(ROOT, '.main-v5106.html');   // 書体（fonts/）を同じように読むため、index.html と同じ場所に置く（終わったら消す）
fs.writeFileSync(MAIN, execSync('git show main:index.html', { cwd: ROOT, maxBuffer: 1 << 28 }));
const CUR = path.join(ROOT, 'index.html');
const META = { runs: 3, clears: 1, ach: { first: 1 }, won: { 'std:1': 1 }, zk: { seen: {}, kill: {}, talk: { 1: 1 } } };
(async () => {
  const b = await chromium.launch();
  const open = async (file, q, w = 390, h = 844) => {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, locale: 'ja-JP', isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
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
  {
    const { p, errs, ctx } = await open(CUR, '');
    const L = await look(p);
    ok(/\bkuso\b/.test(L.cls), '1 kuso の印が付く ' + L.cls);
    ok(/data:image\/webp/.test(L.box) && /data:image\/webp/.test(L.name) && /data:image\/webp/.test(L.next), '1 会話の窓・名前札・次への印が素材');
    ok(/data:image\/webp/.test(L.rotA) && /data:image\/webp/.test(L.stayA) && /data:image\/webp/.test(L.ebarB), '1 決断の札の枠・敵のHPの枠が素材');
    ok(/polygon/.test(L.rot) && /polygon/.test(L.stay), '1 札の角を落とす');
    const src = await p.evaluate(() => [getComputedStyle(document.getElementById('btnRotate'), '::after').borderImageSource.slice(0, 120), getComputedStyle(document.getElementById('btnStay'), '::after').borderImageSource.slice(0, 120)]);
    // v5.10.57（UI指示書v2 A1）：回す札は金で推さない。溜めが最大でないときは、回すと維持の枠は同じ青灰（金の枠は溜め最大のときだけ。v51057u が確かめる）
    ok(src[0] === src[1], '1 溜めが最大でないとき、回すと維持の枠は同じ（青灰）');
    ok(!errs.length, '1 エラーなし ' + errs.join(' / '));
    await ctx.close();
  }
  for (const [w, h] of [[320, 640], [375, 812], [390, 844]]) {
    const m = await open(MAIN, '', w, h); const mainSkip = await m.p.evaluate(() => JSON.stringify(document.getElementById('tkSkip').getBoundingClientRect())); await m.ctx.close();
    const { p, errs, ctx } = await open(CUR, '', w, h);
    const pages = [];
    for (let k = 0; k < 10; k++) {
      pages.push(await p.evaluate(() => { const bx = document.querySelector('.tk-box').getBoundingClientRect(), nm = document.getElementById('tkName').getBoundingClientRect(), t = document.getElementById('tkTxt'), lh = parseFloat(getComputedStyle(t).lineHeight);
        return { h: Math.round(bx.height), side: document.getElementById('talkView').classList.contains('sp-l') ? 'l' : 'r', nl: nm.left - bx.left, nr: bx.right - nm.right, lines: Math.round(t.getBoundingClientRect().height / lh), skip: JSON.stringify(document.getElementById('tkSkip').getBoundingClientRect()) }; }));
      await p.mouse.click(w / 2, h / 2); await p.waitForTimeout(260);
      if (await p.evaluate(() => document.getElementById('talkView').hidden)) break;
    }
    ok(pages.length >= 8 && pages.every((x) => x.h === pages[0].h), '2 ' + w + ' 枠の高さが変わらない ' + pages.map((x) => x.h).join(','));
    ok(pages.every((x) => (x.side === 'l' ? x.nl < x.nr : x.nr < x.nl)), '2 ' + w + ' 名前札は話す人の側 ' + pages.map((x) => x.side + Math.round(x.nl) + '/' + Math.round(x.nr)).join(','));
    ok(pages.every((x) => x.lines <= 2), '2 ' + w + ' 文は2行まで ' + pages.map((x) => x.lines).join(''));
    ok(pages.every((x) => x.skip === mainSkip), '2 ' + w + ' 「とばす」の位置は main と同じ');
    ok(!errs.length, '2 ' + w + ' エラーなし ' + errs.join(' / '));
    await ctx.close();
  }
  await b.close(); try { fs.unlinkSync(MAIN); } catch (e) { /* */ }
  console.log(ng ? '不合格 ' + ng + ' 件' : '全て合格'); process.exit(ng ? 1 : 0);
})();
