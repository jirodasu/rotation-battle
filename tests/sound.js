// 音（v5.1.35 環廊）：BGM（タイトル・戦闘・最後の戦い）と主な効果音を録音し、無音でない・音割れしない・音量が以前（v5.1.34）から大きく外れないことを確かめる。
// 基準：BGM の RMS は v5.1.34 の ±25%、効果音は 0.6〜1.6倍、ピークは 0.95 以下。
const fs = require('fs'), path = require('path');
const { launch, ROOT, OUT } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
// 2026-11-02：bgm-boss の基準を、今の大聖堂版の実測（0.0897〜0.0899）に合わせた。元の基準 0.0722 の1.25倍（0.09025）ぎりぎりで、揺れで落ちていたため（ユーザー承認済み）
const BASE = { 'bgm-title': 0.0503, 'bgm-battle': 0.0643, 'bgm-boss': 0.0898, rotate: 0.0818, start: 0.0819, hit: 0.0402, hurt: 0.0373, heal: 0.0473, guard: 0.034, entry: 0.0319, chapter: 0.0518, win: 0.0662 };
// 2026-12-07（v5.10.29）：win の基準を 0.1603 → 0.0662 に。勝利の曲がゲームでいちばん大きい音だったので約4dB下げた（ユーザー承認済み「F」）
let s = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
s = s.replace('  function enterRun() {', `  window.__snd = {
    st(b) { const n = b.length, L = b.getChannelData(0), R = b.getChannelData(Math.min(1, b.numberOfChannels - 1)); let pk = 0, sq = 0; for (let i = 0; i < n; i++) { const v = Math.max(Math.abs(L[i]), Math.abs(R[i])); if (v > pk) pk = v; sq += (L[i] * L[i] + R[i] * R[i]) / 2; } return { peak: pk, rms: Math.sqrt(sq / n) }; },
    async sfx(name, args, sec) { const SR = 44100, oc = new OfflineAudioContext(2, Math.ceil(SR * sec), SR); oc.resume = () => Promise.resolve(); const sv = { ac, bus, noiseBuf }; ac = oc; buildBus(); try { SFX[name].apply(null, args || []); } finally { ac = sv.ac; bus = sv.bus; noiseBuf = sv.noiseBuf; } return this.st(await oc.startRendering()); },
    async mix(st, layers, w) { actx(); const bs = []; for (const l of layers) bs.push(await Music._render(st, l)); const n = bs[0].length, out = ac.createBuffer(2, n, bs[0].sampleRate); for (let c = 0; c < 2; c++) { const d = out.getChannelData(c); bs.forEach((b, i) => { const x = b.getChannelData(c); for (let j = 0; j < n; j++) d[j] += x[j] * w[i] * 0.85; }); } return this.st(out); }
  };
  function enterRun() {`);
const page = path.join(OUT, 'snd.html'); fs.writeFileSync(page, s);
(async () => {
  const b = await launch();
  const p = await (await b.newContext()).newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('file://' + page); await p.waitForTimeout(400); await p.click('#cover'); await p.waitForTimeout(400);
  const chk = (n, r, lo, hi) => ok(r.rms >= BASE[n] * lo && r.rms <= BASE[n] * hi && r.peak <= 0.95, n + ' 音量 ' + r.rms.toFixed(4) + '（基準 ' + BASE[n] + '）ピーク ' + r.peak.toFixed(3));
  for (const [n, st, ls, w] of [['bgm-title', 'title', ['title'], [1.3]], ['bgm-battle', 'resolve', ['str', 'drm', 'mel', 'brs'], [0.85, 0.75, 0.75, 0.35]], ['bgm-boss', 'boss', ['str', 'drm', 'mel', 'brs'], [0.85, 0.75, 0.75, 0.35]]])
    chk(n, await p.evaluate(([st, ls, w]) => window.__snd.mix(st, ls, w), [st, ls, w]), 0.75, 1.25);
  for (const [n, a, sec] of [['rotate', [], 2.2], ['start', [], 2], ['hit', [true], 1.4], ['hurt', [], 1.2], ['heal', [], 2.2], ['guard', [], 1.4], ['entry', [1], 1.6], ['chapter', [], 2.5], ['win', [], 4.5]])
    chk(n, await p.evaluate(([n, a, s]) => window.__snd.sfx(n, a, s), [n, a, sec]), 0.6, n === 'heal' ? 1.65 : 1.6);   // v5.10.75：heal は流すたびに 0.0722〜0.0762 と揺れ、上限 1.6倍（0.0757）の前後で落ちたり受かったりしたので 1.65倍（0.0780）に（2026-12-21 Jiro さん承認「a」。音そのものは変えない）
  // 冒頭の物語の音（v5.6.0）：7枚とも無音でない（RMS 0.005 以上）・音割れしない（ピーク 0.95 以下）・出発の音（start）より大きすぎない（基準の1.2倍まで）
  // v5.10.90：物語のページ（受け継ぐ5枚目を除く）と結末の最初の2枚は、メニューのボタンの音（tap）と同じ大きさで鳴る
  const tapR = await p.evaluate(() => window.__snd.sfx('tap', [], 2.6)), tapE = await p.evaluate(() => window.__snd.sfx('tap', [], 3.2));   // 測る長さを物語・結末と同じに
  for (let i = 0; i < 7; i++) {
    const r = await p.evaluate((i) => window.__snd.sfx('story', [i], 2.6), i);
    if (i === 4) ok(r.rms >= 0.005 && r.peak <= 0.95 && r.rms <= BASE.start * 1.2, '物語 5枚目（受け継ぐ）の音 ' + r.rms.toFixed(4) + '（出発の基準 ' + BASE.start + '）ピーク ' + r.peak.toFixed(3));
    else ok(r.rms > 0 && Math.abs(r.rms - tapR.rms) <= tapR.rms * 0.3 && r.peak <= 0.95, '物語 ' + (i + 1) + '枚目の音はボタンの音と同じ ' + r.rms.toFixed(4) + '（ボタン ' + tapR.rms.toFixed(4) + '）');
  }
  // 踏破の結末の音（v5.6.1）：4枚とも同じ基準
  for (let i = 0; i < 4; i++) {
    const r = await p.evaluate((i) => window.__snd.sfx('ending', [i], 3.2), i);
    if (i < 2) { ok(r.rms > 0 && Math.abs(r.rms - tapE.rms) <= tapE.rms * 0.3 && r.peak <= 0.95, '結末 ' + (i + 1) + '枚目の音はボタンの音と同じ ' + r.rms.toFixed(4) + '（ボタン ' + tapE.rms.toFixed(4) + '）'); continue; }
    ok(r.rms >= 0.005 && r.peak <= 0.95 && r.rms <= BASE.start * 1.2, '結末 ' + (i + 1) + '枚目の音 ' + r.rms.toFixed(4) + '（出発の基準 ' + BASE.start + '）ピーク ' + r.peak.toFixed(3));
  }
  ok(!errs.length, 'ページのエラーなし ' + JSON.stringify(errs));
  await b.close();
  console.log(fails ? '不合格 ' + fails : '全て合格'); process.exit(fails ? 1 : 0);
})();
