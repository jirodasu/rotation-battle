// v5.10.11 公開版の確認3件
//  1 勝利の画面で倒れた仲間がいたら、最初の段は名簿（v5.10.17 から回復の説明の行があればその行）のすぐ下に「〜は帰らなかった。」と最期の言葉が全文見える（320×568・375×667・390×844）。
//    報酬の札は次の段（タップ）で出て、選ぶと地図へ進める
//  2 効果音0にすると、冒頭の物語の音（合成の効果音とその残響）が無音になる。効果音を戻すと鳴る。BGMの音量は別に変えられる
//  3 設定の「このゲームについて」：絵と音の説明が分かれ、音は録音音源と合成音の両方を書く
process.env.RB_PHASE_HOLD = '1';   // 段階的開示を実際のとおりに（段を分けて）出す
const fs = require('fs'), path = require('path');
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
let s = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
s = s.replace('  function beginMain(sqId, legacy) {', `  window.__snd11 = {
    async sfx(fn, sfxVol, sec) { const SR = 44100, oc = new OfflineAudioContext(2, Math.ceil(SR * sec), SR); oc.resume = () => Promise.resolve(); const sv = { ac, bus, noiseBuf, v: SET.sfx }; ac = oc; SET.sfx = sfxVol; buildBus(); try { fn(); } finally { ac = sv.ac; bus = sv.bus; noiseBuf = sv.noiseBuf; SET.sfx = sv.v; } const b = await oc.startRendering(); let pk = 0; for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > pk) pk = v; } } return pk; },
    story: (i, v) => window.__snd11.sfx(() => SFX.story(i), v, 3),
    page: (v) => window.__snd11.sfx(() => SFX.page(), v, 2)
  };
  function beginMain(sqId, legacy) {`);
const url = testPage({ html: s, name: 't51011.html' });
const TIPS = JSON.stringify({ stars: 1, gauge: 1, bind: 1, entry: 1, charge: 1, pierce: 1, stamina: 1, trinity: 1, bench: 1, combo: 1, hmIntro: 1 });
(async () => {
  const b = await launch();
  // 1
  for (const [w, h] of [[320, 568], [375, 667], [390, 844]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript((t) => { try { localStorage.setItem('rb-tips', t); localStorage.setItem('rb-swapdemo', '1'); } catch (e) { /* */ } }, TIPS);
    await p.goto(url); await p.waitForTimeout(300); await p.click('#cover'); await p.waitForTimeout(300);
    await p.click('#begin'); await p.waitForTimeout(600);
    for (let k = 0; k < 6 && !(await p.isVisible('#rvCards .rv-card[data-i="0"], #rvCards .rv-cta')); k++) { await p.mouse.click(w / 2, 30); await p.waitForTimeout(400); }
    await p.click('#rvCards .rv-card[data-i="0"], #rvCards .rv-cta'); await p.click('#rvGo'); await p.waitForTimeout(1500);
    await p.click('#btnStart'); await p.waitForSelector('#btnRotate:not([hidden])', { timeout: 60000 }); await p.waitForTimeout(400);
    // 地点1：神官オリが倒れた状態で勝つ（ほかの1人は傷ついていて、勝利後の回復の演出も出る）
    await p.evaluate(() => { const R = window.__rb; const m = R.run.members.find((x) => /オリ/.test(x.name)); m.hp = 0; const t = R.run.members.find((x) => x !== m); t.hp = Math.ceil(t.max / 3); R.finishForTest('win'); });
    await p.waitForFunction(() => !document.getElementById('runv').hidden && document.getElementById('rvTitle').textContent === '勝利', null, { timeout: 15000 }); await p.waitForTimeout(900);
    const r = await p.evaluate(() => { const card = document.querySelector('#runv .r-card'), c = card.getBoundingClientRect(), ro = document.querySelector('#rvWin .ws').getBoundingClientRect(), e = [...document.querySelectorAll('#rvWin .ws-dead')].find((x) => /帰らなかった/.test(x.textContent));   /* v5.10.74：勝利まとめの仲間の行のすぐ下 */ const q = e && e.getBoundingClientRect(); const cards = document.getElementById('rvCards');
      return { txt: e ? e.textContent : '', top: q ? Math.round(q.top) : -1, bot: q ? Math.round(q.bottom) : -1, cTop: Math.round(c.top), cBot: Math.round(c.bottom), vh: innerHeight, roster: Math.round(Math.max(ro.bottom, (() => { const hn = document.getElementById('rvHealNote'); if (!hn || hn.hidden || getComputedStyle(hn).display === 'none') return 0; return hn.getBoundingClientRect().bottom; })())), vis: e ? getComputedStyle(e).visibility : '', cardsShown: !!document.querySelector('#rvCards .rv-card') && getComputedStyle(cards).display !== 'none' && getComputedStyle(cards).visibility !== 'hidden', scroll: card.scrollTop, clip: e ? e.scrollHeight > e.clientHeight + 1 : true }; });
    const tag = w + '×' + h;
    ok(/オリ（神官）は帰らなかった。「.+」/.test(r.txt), '1 [' + tag + '] 最期の言葉の行がある ' + r.txt);
    ok(r.vis === 'visible' && r.top >= r.cTop && r.bot <= Math.min(r.cBot, r.vh) && r.scroll === 0 && !r.clip, '1 [' + tag + '] スクロールせずに全文が枠の中に見える 行' + r.top + '〜' + r.bot + ' 枠' + r.cTop + '〜' + r.cBot + ' 画面' + r.vh);
    ok(r.top - r.roster >= 0 && r.top - r.roster <= 40, '1 [' + tag + '] 名簿のすぐ下に出る（名簿の下端' + r.roster + '→行' + r.top + '）');
    ok(!r.cardsShown, '1 [' + tag + '] 最初の段では報酬の札はまだ出ない（場所も取らない）');
    await p.click('#rvCards .rv-cta'); await p.waitForTimeout(700);   // v5.10.74：「報酬を選ぶ」で報酬選択（以前は画面のタップ）
    const shown = await p.isVisible('#rvCards .rv-card[data-i="0"]');
    ok(shown, '1 [' + tag + '] 「報酬を選ぶ」で報酬の札が出る');
    if (shown) { await p.click('#rvCards .rv-card[data-i="0"]'); await p.waitForTimeout(1500); }
    const map = await p.evaluate(() => !document.getElementById('runv').hidden && document.getElementById('runv').classList.contains('is-map'));
    ok(map, '1 [' + tag + '] 報酬を選ぶと地図へ進む');
    ok(!errs.length, '1 [' + tag + '] ページのエラーなし ' + errs.join('/'));
    await ctx.close();
  }
  // 2・3
  { const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(url); await p.waitForTimeout(300); await p.click('#cover'); await p.waitForTimeout(400);
    for (const i of [0, 1]) {
      const z = await p.evaluate((i) => window.__snd11.story(i, 0), i), on = await p.evaluate((i) => window.__snd11.story(i, 1), i);
      ok(z < 1e-5, '2 物語の音' + i + '：効果音0なら無音（残響も） ピーク ' + z.toExponential(2));
      ok(on > 0.003, '2 物語の音' + i + '：効果音を戻すと鳴る ピーク ' + on.toFixed(4));
    }
    const pz = await p.evaluate(() => window.__snd11.page(0));
    ok(pz < 1e-5, '2 ほかの効果音（ページ）も効果音0で無音 ' + pz.toExponential(2));
    // 設定のつまみで動かす：効果音0・BGM 50 → 設定の値が別々に変わり、その値で鳴らした物語の音は無音、BGMの出口の値は 0.5。
    //   （生きている音の出口の値 AudioParam.value は、テスト中のオフライン録音のあと読み取りが遅れることがあり当てにならないので、
    //     設定の値と、その値で作った音の出口で確かめる。つまみの処理 applySet は効果音の出口と残響の入口の両方に同じ値を掛ける）
    const g = await p.evaluate(async () => { const set = (id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }; const R = window.__rb;
      set('setSfx', 0); set('setBgm', 50); const a = { sfx: R.SET.sfx, bgm: R.SET.bgm, pk: await window.__snd11.story(1, R.SET.sfx) };
      set('setSfx', 100); a.sfx2 = R.SET.sfx; a.bgm2 = R.SET.bgm; a.pk2 = await window.__snd11.story(1, R.SET.sfx); set('setBgm', 100); return a; });
    ok(g.sfx === 0 && g.pk < 1e-5, '2 つまみで効果音0：その設定で物語の音（残響も）が無音 ピーク ' + g.pk.toExponential(2));
    ok(g.bgm === 0.5 && g.bgm2 === 0.5, '2 BGMの音量は効果音と別に変わる ' + g.bgm + '→' + g.bgm2);
    ok(g.sfx2 === 1 && g.pk2 > 0.003, '2 効果音を戻すと鳴る ピーク ' + g.pk2.toFixed(4));
    const code = await p.evaluate(() => document.documentElement.outerHTML.indexOf('bus.revS.gain.setTargetAtTime(SET.sfx') >= 0);
    ok(code, '2 つまみの処理が残響の入口にも効果音の音量を掛ける（applySet）');
    // 3
    const dl = await p.evaluate(() => [...document.querySelectorAll('.set-ver ~ dl dt, .set-ver ~ dl dd')].map((e) => e.textContent.trim()));
    const iE = dl.indexOf('背景・画面の絵'), iS = dl.indexOf('音');
    ok(iE >= 0 && dl[iE + 1] === 'このゲームのために、コードで描いています。', '3 絵の説明が独立している ' + (dl[iE + 1] || ''));
    ok(iS >= 0 && dl[iS + 1] === 'BGMと、戦闘の主な効果音（回す・回さない・攻撃・突入技・被弾・敵の攻撃など）には録音音源を使用し、ほかの効果音はゲーム内で合成した音を使っています。', '3 音の説明が現行の仕様 ' + (dl[iS + 1] || ''));
    ok(!dl.some((t) => /その場で合成しています/.test(t)), '3 古い説明（コードで描き、その場で合成しています）は残っていない');
    ok(!errs.length, '2・3 ページのエラーなし ' + errs.join('/'));
    await ctx.close(); }
  await b.close();
  console.log(fails ? '不合格 ' + fails : '全て合格'); process.exit(fails ? 1 : 0);
})();
