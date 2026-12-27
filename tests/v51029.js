// v5.10.29 音の点検（深さ1の通しプレイ）で見つかった所の直し
//  1 勝利・敗北の曲：約4dB下げた（ピークが小さく、無音ではない）。鳴り終わるまで次の曲を始めない（勝利2.3秒・敗北2.8秒）
//  2 戦死の鐘：勝利の曲の最中に呼ばれたら、鳴り終わってから鳴らす
//  3 録音した曲は止めた位置の続きから0.8秒で入る（結末の曲だけは毎回頭から）
//  4 1回のタップで鳴る画面の音は1つだけ（めくる＋強化＋入団 → 入団だけ）。1つだけなら今までどおり鳴る
//  5 回す・しのいだを約3dB上げた（敵の大技の予告は測り直したら小さくなかったので据え置き）。設定の音の説明が今の音源に合っている
//  6 実際の戦闘で勝って報酬の画面へ進んでも、ページのエラーがない
const fs = require('fs'), path = require('path');
const { launch, testPage, clickDock } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
let s = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
s = s.replace('      debug() {', '      _cur() { return cur; }, _pos() { return filePos; },\n      debug() {');
s = s.replace('  function enterRun() {', `  window.__snd29 = {
    M: Music, X: SFX, hold: () => sfxHold - ac.currentTime, now: () => ac.currentTime, cur: () => Music._cur(), pos: () => Music._pos(), g: (k) => SND[k].g,
    spy() { const L = window.__spy = []; ['xylo', 'swish', 'wood', 'bell', 'marimba'].forEach((k) => { const f = INST[k]; INST[k] = function (...a) { L.push(k + ':' + a[1]); return f.apply(this, a); }; });
      const d0 = duck; duck = (a, b) => { L.push('duck:' + a + ',' + b); return d0(a, b); }; },
    async render(fn, sec) {
      const SR = 44100, oc = new OfflineAudioContext(2, SR * sec, SR); oc.resume = () => Promise.resolve();
      const sv = { ac, bus, noiseBuf, sfxHold }; ac = oc; buildBus();
      try { new Function('SFX', 'return (' + fn + ')(SFX)')(SFX); } finally { ac = sv.ac; bus = sv.bus; noiseBuf = sv.noiseBuf; sfxHold = sv.sfxHold; }
      const b = await oc.startRendering(), L = b.getChannelData(0); let pk = 0, sq = 0;
      for (let i = 0; i < b.length; i++) { const v = Math.abs(L[i]); if (v > pk) pk = v; sq += L[i] * L[i]; }
      return { peak: pk, rms: Math.sqrt(sq / b.length) };
    }
  };
  function enterRun() {`);
const url = testPage({ html: s, name: 't51029.html' });
(async () => {
  const b = await launch({ files: true });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('rb-tips', JSON.stringify({ stars: 1, gauge: 1, bind: 1, entry: 1, charge: 1, pierce: 1, stamina: 1, trinity: 1, bench: 1, combo: 1, hmIntro: 1 })); localStorage.setItem('rb-swapdemo', '1'); localStorage.setItem('rb-story', '1'); } catch (e) { /* */ } });
  await p.goto(url); await p.waitForTimeout(400);
  await p.click('#cover'); await p.waitForTimeout(3000);
  const E = (f, a) => p.evaluate(f, a);
  await E(() => { window.Music = window.__snd29.M; window.SFX = window.__snd29.X; });
  // 1 勝利・敗北の音量（以前の式で鳴らした値と比べる：W=0.63 で約4dB下がる）
  const win = await E(() => window.__snd29.render('(S) => S.win()', 3.2)), lose = await E(() => window.__snd29.render('(S) => S.lose()', 3.6));
  const fin = await E(() => window.__snd29.render('(S) => S.smash()', 1.5));
  console.log('    参考 RMS 勝利' + win.rms.toFixed(4) + ' 敗北' + lose.rms.toFixed(4) + ' 大技' + fin.rms.toFixed(4));
  ok(win.rms > 0.002 && lose.rms > 0.002 && win.peak <= 0.95 && lose.peak <= 0.95, '1 勝利・敗北の曲は鳴り、音割れしない ' + JSON.stringify([win.peak.toFixed(2), lose.peak.toFixed(2)]));
  const r1 = await E(async () => { const S = window.__snd29; await Music.set('off'); SFX.win(); const h = S.hold(); Music.set('march'); const c = S.cur(); return { h, wait: c.srcs[0] ? c.srcs[0].t0 - S.now() : null }; });
  ok(r1.h > 2.1 && r1.h < 2.5 && r1.wait > 2.0, '1 勝利の曲は約2.3秒。報酬の曲はその後から始まる ' + JSON.stringify(r1));
  const r2 = await E(() => { const S = window.__snd29; SFX.lose(); return S.hold(); });
  ok(r2 > 2.2 && r2 < 3.0, '1 敗北の曲は約2.8秒（v5.10.88：録音が読めていれば録音の長さ約2.35秒）、次の曲を待たせる ' + r2.toFixed(2));
  await p.waitForTimeout(3200);
  // 2 戦死の鐘
  await E(() => window.__snd29.spy());
  const r3 = await E(async () => { const L = window.__spy; L.length = 0; SFX.win(); L.length = 0; SFX.fallen(); const early = L.filter((x) => x.startsWith('duck:0.35,2.6')).length; await new Promise((r) => setTimeout(r, 2600)); return { early, late: L.filter((x) => x.startsWith('duck:0.35,2.6')).length }; });
  ok(r3.early === 0 && r3.late === 1, '2 勝利の曲の最中の戦死の鐘は、鳴り終わってから1回 ' + JSON.stringify(r3));
  const r3b = await E(() => { const L = window.__spy; L.length = 0; SFX.fallen(); return L.filter((x) => x.startsWith('duck:0.35,2.6')).length; });
  ok(r3b === 1, '2 勝利の曲が無いときは、すぐ鳴る');
  // 3 続きから
  await p.waitForTimeout(500);
  const r4 = await E(async () => {
    const S = window.__snd29, w = (ms) => new Promise((r) => setTimeout(r, ms));
    Music.set('off'); await w(100); Music.set('prep'); await w(3000); Music.set('off'); await w(200);
    const pos = S.pos().bgmBattle; Music.set('prep'); const c = S.cur().srcs[0];
    await w(300); const g0 = c.fg.gain.value; await w(900); const g1 = c.fg.gain.value;
    Music.set('ending'); const e = S.cur().srcs[0];
    return { pos, from: c.from, k: c.k, g0, g1, gv: S.g('bgmBattle'), endFrom: e.from };
  });
  ok(r4.k === 'bgmBattle' && r4.pos > 2.5 && Math.abs(r4.from - r4.pos) < 0.01, '3 戦闘曲は止めた位置（約3秒）の続きから ' + JSON.stringify([r4.pos, r4.from]));
  ok(r4.g0 > 0.02 && r4.g0 < r4.gv * 0.7 && Math.abs(r4.g1 - r4.gv) < 0.02, '3 続きからは0.8秒で入る（0.3秒後はまだ小さく、1.2秒後に元の音量） ' + JSON.stringify([r4.g0, r4.g1]));
  ok(r4.endFrom === 0, '3 結末の曲は毎回頭から');
  await E(() => Music.set('title'));
  // 4 1タップ1音
  const r5 = await E(async () => { const L = window.__spy, w = (ms) => new Promise((r) => setTimeout(r, ms)); L.length = 0; window.__rbSnd = []; SFX.page(); SFX.buff(); SFX.recruit(); await w(80); const a = L.slice(), fa = window.__rbSnd.slice(); L.length = 0; window.__rbSnd = []; SFX.tap(); await w(80); return { a, fa, b: L.slice(), f: window.__rbSnd.slice() }; });
  ok(r5.a.join() === 'xylo:77,xylo:81,xylo:84,xylo:89,bell:93' || (r5.fa.join() === 'recruit' && !r5.a.length), '4 めくる＋強化＋入団が重なったら入団だけ（v5.10.88：録音の入団が読めていればそれ1つ） ' + JSON.stringify([r5.a, r5.fa]));
  ok(r5.b.join() === 'wood:1900' || (r5.f.join() === 'tap' && !r5.b.length), '4 1つだけなら今までどおり鳴る（v5.10.61：録音の tap が読めていればそれ、読めていなければ合成音） ' + JSON.stringify([r5.b, r5.f]));
  // 5 音量・説明
  const save = await E(() => window.__snd29.render('(S) => S.save()', 1.2)), ch = await E(() => window.__snd29.render('(S) => S.charge()', 1.6));
  const rg = await E(() => window.__snd29.g('rotate'));
  ok(Math.abs(rg - 2.26) < 0.001 && save.rms > 0.003 && save.peak < 0.9 && ch.rms > 0.003 && ch.peak < 0.9, '5 回す（2.26）・しのいだが鳴り、予告とも音割れしない ' + JSON.stringify([save.peak.toFixed(2), ch.peak.toFixed(2)]));
  const txt = await E(() => [...document.querySelectorAll('dd')].map((d) => d.textContent).find((t) => /録音音源/.test(t)) || '');
  ok(txt === 'BGMと効果音は、すべて録音音源を使用しています。', '5 設定の音の説明が今の音源に合っている ' + txt.slice(0, 30));
  // 6 実際の戦闘で勝つまで
  await p.click('#begin'); await p.waitForTimeout(900);
  await p.click('#rvCards .rv-card[data-i="0"], #rvCards .rv-cta').catch(() => {}); await p.click('#rvGo').catch(() => {}); await p.waitForTimeout(1500);
  await p.click('#btnStart');
  let won = false;
  for (let k = 0; k < 40 && !won; k++) {
    await p.waitForTimeout(1500);
    const st = await E(() => ({ rv: !document.getElementById('runv').hidden && /勝利/.test(document.getElementById('rvTitle').textContent), rot: !document.getElementById('btnRotate').hidden && !document.getElementById('btnRotate').disabled, stay: !document.getElementById('btnStay').hidden && !document.getElementById('btnStay').disabled }));
    if (st.rv) { won = true; break; }
    if (st.stay) await clickDock(p, '#btnStay').catch(() => {}); else if (st.rot) await clickDock(p, '#btnRotate').catch(() => {});
  }
  ok(won, '6 戦闘に勝って報酬の画面へ進む');
  ok(!errs.length, '6 ページのエラーなし ' + JSON.stringify(errs));
  await b.close();
  console.log(fails ? '不合格 ' + fails : '全て合格'); process.exit(fails ? 1 : 0);
})();
