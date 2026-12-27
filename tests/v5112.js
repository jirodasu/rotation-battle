// v5.11.2 最後の合成音2つ（敵がためている間のうなり・強い一撃の低い音）を録音した音（ElevenLabs）に差し替え
// 合格の基準（測る前に決めたもの）：
//  1 音源が読める環境：2本とも読み込まれ、うなり・強い一撃とも合成音を鳴らさない。頂点0.95以下
//  2 うなりは、鳴り始めて3秒後と8秒後（ループの継ぎ目の後）で音量の差が 6dB 以内、止めると1.5秒で消える
//  3 音量：以前の合成音と比べて ±4dB（耳の重みづけの代わりに 200〜4000Hz で測る）
//  4 音源が読めない環境では、以前どおり合成音で鳴る
//  5 設定の音の説明が、今の音に合う。ページのエラーなし
const fs = require('fs'), path = require('path');
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
let s = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
s = s.replace('  function enterRun() {', `  window.__snd112 = {
    files: () => Object.keys(sndBuf),
    async run(fn, secs, noFile) {
      const SR = 44100, oc = new OfflineAudioContext(2, Math.round(SR * secs), SR); oc.resume = () => Promise.resolve();
      const sv = { ac, bus, noiseBuf }, keep = {}; if (noFile) noFile.forEach((k) => { keep[k] = sndBuf[k]; delete sndBuf[k]; });
      ac = oc; buildBus(); const bufs = [], co = oc.createOscillator.bind(oc), cb = oc.createBufferSource.bind(oc);
      oc.createOscillator = () => { const x = co(), st = x.start.bind(x); x.start = (...a) => { bufs.push('synth'); return st(...a); }; return x; };
      oc.createBufferSource = () => { const x = cb(), st = x.start.bind(x); x.start = (...a) => { bufs.push(Object.keys(sndBuf).find((k) => sndBuf[k] === x.buffer) || 'noise'); return st(...a); }; return x; };
      try { new Function('SFX', 'drone', fn)(SFX, (on) => Music.__drone(on)); } finally { ac = sv.ac; bus = sv.bus; noiseBuf = sv.noiseBuf; Object.assign(sndBuf, keep); }
      const b = await oc.startRendering(), o2 = new OfflineAudioContext(1, b.length, SR), n = o2.createBufferSource(), h = o2.createBiquadFilter(), l = o2.createBiquadFilter();
      h.type = 'highpass'; h.frequency.value = 200; l.type = 'lowpass'; l.frequency.value = 4000; n.buffer = b; n.connect(h); h.connect(l); l.connect(o2.destination); n.start(); const f = (await o2.startRendering()).getChannelData(0), L = b.getChannelData(0);
      const db = (a, z) => { let q = 0; const i0 = Math.round(a * SR), i1 = Math.min(f.length, Math.round(z * SR)); for (let i = i0; i < i1; i++) q += f[i] * f[i]; return +(10 * Math.log10(q / (i1 - i0) + 1e-12)).toFixed(1); };
      let pk = 0; for (let i = 0; i < L.length; i++) pk = Math.max(pk, Math.abs(L[i]));
      const t = []; for (let a = 0; a + 0.5 <= secs; a += 0.5) t.push(db(a, a + 0.5)); let m = -120; for (let a = 0; a + 0.1 <= secs; a += 0.05) m = Math.max(m, db(a, a + 0.1));
      return { bufs: [...new Set(bufs)], peak: +pk.toFixed(3), half: t, max01: m };
    }
  };
  function enterRun() {`);
// うなりは Music の中にあるので、テストのページにだけ入口を足す
s = s.replace("      charge(on) { charged = !!on; if (!can()) return; setDrone(charged); applyMix(0.4); },", "      __drone(on) { drone = null; setDrone(on); },\n      charge(on) { charged = !!on; if (!can()) return; setDrone(charged); applyMix(0.4); },");
const url = testPage({ html: s, name: 't5112.html' });
(async () => {
  for (const files of [true, false]) {
    const tag = files ? '読める' : '読めない', b = await launch({ files }), p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(), errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(url); await p.waitForTimeout(400); await p.click('#cover'); await p.waitForTimeout(files ? 4000 : 600);
    const run = (fn, secs, no) => p.evaluate(([f, x, n]) => window.__snd112.run(f, x, n), [fn, secs, no || null]);
    const fl = await p.evaluate(() => window.__snd112.files());
    const D = await run('drone(true)', 9), H = await run("SFX.attack('warrior', true)", 1), N = await run("SFX.attack('warrior', false)", 1);
    if (files) {
      const D0 = await run('drone(true)', 9, ['foe_drone']);
      const HN = await run("SFX.attack('warrior', true)", 1, ['heavy']);
      ok(fl.includes('foe_drone') && fl.includes('heavy'), '1 [読める] 2本とも読み込まれる');
      ok(D.bufs.join() === 'foe_drone' && D.peak <= 0.95 && D.peak > 0.01, '1 [読める] うなりは録音だけ ' + JSON.stringify([D.bufs, D.peak]));
      ok(!H.bufs.includes('synth') && H.bufs.includes('heavy') && H.bufs.includes('atk_warrior') && H.peak <= 0.95 && !N.bufs.includes('heavy'), '1 [読める] 強い一撃は録音だけ、ふつうの一撃には重ねない ' + JSON.stringify([H.bufs, H.peak, N.bufs]));
      ok(Math.abs(D.half[6] - D.half[16]) <= 6, '2 うなりの音量は続く 3秒 ' + D.half[6] + 'dB・8秒 ' + D.half[16] + 'dB ' + JSON.stringify(D.half));
      const av = (x) => x.slice(6).reduce((a, c) => a + c, 0) / x.slice(6).length;
      ok(Math.abs(av(D.half) - av(D0.half)) <= 4, '3 うなりの音量は前と同じくらい 前 ' + av(D0.half).toFixed(1) + 'dB・今 ' + av(D.half).toFixed(1) + 'dB');
      ok(Math.abs(H.max01 - HN.max01) <= 4, '3 強い一撃の音量は前と同じくらい 前 ' + HN.max01 + 'dB・今 ' + H.max01 + 'dB');
    } else ok(fl.length === 0 && D.bufs.includes('synth') && H.bufs.includes('synth'), '4 [読めない] 合成音で鳴る ' + JSON.stringify([D.bufs, H.bufs]));
    const tx = await p.evaluate(() => document.documentElement.innerHTML.includes('BGMと効果音は、すべて録音音源を使用しています。'));
    ok(tx, '5 [' + tag + '] 設定の音の説明'); ok(!errs.length, '5 [' + tag + '] ページのエラーなし ' + errs.slice(0, 2).join(' / '));
    await b.close();
  }
  console.log(fails ? '不合格 ' + fails : '全て合格'); process.exit(fails ? 1 : 0);
})();
