// v5.10.12 予告の敵の残りHP：尾払い（身払い・回復列を狙う技）と亜種「灯喰いの」が重なる場面
//  v5822 が乱数でまれにしか出会えなかった場面を、毎回つくって確かめる
//  1 攻撃列の仲間のHPが低く、身払いが同じ列の回復列の仲間に当たる：予告の敵HPが実際と一致する（以前は攻撃列の仲間が倒れる計算で、灯喰いの回復を足していた）
//  2 逆：身払いで回復列の仲間が倒れる：予告に灯喰いの回復が入り、実際と一致する
//  3 仲間ごとの予告（回復列の仲間が受ける量）も実際と一致。攻撃列の仲間は減らない
//  4 設定の「このゲームについて」に、画面の部品（空想曲線）の行がある
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
const url = testPage();
const TIPS = JSON.stringify({ stars: 1, gauge: 1, bind: 1, entry: 1, charge: 1, pierce: 1, stamina: 1, trinity: 1, bench: 1, combo: 1, hmIntro: 1 });
(async () => {
  const b = await launch();
  for (const sc of [{ name: '1 攻撃列の仲間はHP5・回復列の仲間は満タン', front: 5, back: 'max' }, { name: '2 回復列の仲間が身払いで倒れる', front: 'max', back: 6 }]) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript((t) => { try { localStorage.setItem('rb-tips', t); localStorage.setItem('rb-swapdemo', '1'); localStorage.setItem('rb-story', '1'); } catch (e) { /* */ } }, TIPS);
    await p.goto(url); await p.waitForTimeout(300); await p.click('#cover'); await p.waitForTimeout(300);
    await p.click('#begin'); await p.waitForSelector('#rvCards .rv-card[data-i="0"], #rvCards .rv-cta', { state: 'visible', timeout: 30000 }); await p.click('#rvCards .rv-card[data-i="0"], #rvCards .rv-cta'); await p.click('#rvGo'); await p.waitForTimeout(1500);
    await p.click('#btnStart'); await p.waitForSelector('#btnRotate:not([hidden])', { timeout: 60000 }); await p.waitForTimeout(400);
    const f = await p.evaluate((sc) => { const R = window.__rb, E = R.enemy, G = R.grid;
      E.eat = { heal: 0.15, dmg: 2 }; E.max = 400; E.hp = 300; E.pattern = [{ name: '身払い', glyph: '身', rule: 'back', dmg: 15 }];   // 敵のHPは多めにして、この1ターンで倒れないように
      let col = -1; for (let c = 0; c < R.cols; c++) if (G[2][c] && G[0][c]) { col = c; break; }
      const front = G[0][col], back = G[2][col]; front.hp = sc.front === 'max' ? front.max : sc.front; back.hp = sc.back === 'max' ? back.max : sc.back; R.render();
      const L = R.outlook(G, false, false); window.__w = { front, back, f0: front.hp, b0: back.hp };
      const hb = L.hurt.find((h) => h.u === back);
      return { col, left: L.left, foe0: E.hp, skip: !!(L.o.maybe || L.foeMaybe), backPred: hb ? Math.max(0, Math.min(hb.u.max, hb.u.hp + (hb.heal || 0)) - hb.d) : null, backKo: hb ? !!hb.ko : false, frontHurt: L.hurt.some((h) => h.u === front), names: front.name + '/' + back.name };
    }, sc);
    await p.click('#btnStay');
    for (let k = 0; k < 60; k++) { await p.waitForTimeout(250); const ph = await p.evaluate(() => window.__rb.phase); if (ph === 'choose' || ph === 'over') break; }
    const a = await p.evaluate(() => ({ foe: window.__rb.enemy.hp, front: window.__w.front.hp, back: window.__w.back.hp, f0: window.__w.f0, ph: window.__rb.phase, log: window.__rb.log.slice(-8).join(' / ') }));
    ok(f.col >= 0 && !f.skip && a.ph === 'choose', sc.name + '：場面がつくれた（列' + f.col + '・' + f.names + '）');
    ok(a.foe === f.left, sc.name + '：予告の敵HP ' + f.left + ' ＝ 実際 ' + a.foe + '（前 ' + f.foe0 + '）');
    if (sc.back === 'max') ok(!f.frontHurt && a.front === a.f0, '3 ' + sc.name + '：攻撃列の仲間は予告でも実際でも減らない ' + a.f0 + '→' + a.front);
    ok(f.backPred === Math.max(0, a.back) || (f.backKo && a.back <= 0), '3 ' + sc.name + '：回復列の仲間の予告 ' + f.backPred + (f.backKo ? '（倒）' : '') + ' ＝ 実際 ' + a.back);
    if (sc.back !== 'max') ok(f.backKo && /灯を喰らった/.test(a.log), '2 回復列の仲間が倒れ、灯喰いの回復が入った（' + a.log.slice(0, 120) + '）');
    ok(!errs.length, sc.name + '：ページのエラーなし ' + errs.join('/'));
    if (sc.back === 'max') {   // 4
      const dl = await p.evaluate(() => [...document.querySelectorAll('.set-ver ~ dl dt, .set-ver ~ dl dd')].map((e) => e.textContent.trim()));
      const i = dl.indexOf('画面の部品');
      ok(i >= 0 && dl[i + 1] === '決断の札の枠・HPのゲージ・会話の窓は、空想曲線（こ・ぱんだ）さんの素材を使っています。', '4 設定の「このゲームについて」に画面の部品の行 ' + (dl[i + 1] || ''));
      ok(dl.indexOf('背景・画面の絵') >= 0 && dl.indexOf('背景・画面の絵') < i, '4 絵の行のすぐあとに並ぶ');
    }
    await ctx.close();
  }
  await b.close();
  console.log(fails ? '不合格 ' + fails : '全て合格'); process.exit(fails ? 1 : 0);
})();
