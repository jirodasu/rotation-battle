// 合成の効果音を OfflineAudioContext で書き出す（計測用。run-all には入れない）
//   出力：OUTDIR/<名前>.wav と list.json（録音ファイルを鳴らしたかどうか）
const fs = require('fs'), path = require('path');
const { launch, testPage } = require('./_env');
const OUTDIR = process.argv[2] || '/tmp/synwav';
fs.mkdirSync(OUTDIR, { recursive: true });
let s = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
s = s.replace('  function beginMain(sqId, legacy) {', `  window.__syn = {
    async run(fn, sec) {
      const SR = 44100, oc = new OfflineAudioContext(2, Math.round(SR * (sec + 0.3)), SR); oc.resume = () => Promise.resolve(); Object.defineProperty(oc, 'currentTime', { get: () => 0.3 });   // 出口の圧縮が立ち上がってから鳴らす
      const sv = { ac, bus, noiseBuf }; ac = oc; buildBus(); const used = [];
      const pf = window.__rbSnd; window.__rbSnd = used;
      try { new Function('SFX', 'return (' + fn + ')(SFX)')(SFX); } finally { ac = sv.ac; bus = sv.bus; noiseBuf = sv.noiseBuf; window.__rbSnd = pf; }
      const b = await oc.startRendering();
      return { used: used.filter((k) => sndBuf[k]), L: Array.from(b.getChannelData(0)), R: Array.from(b.getChannelData(1)) };
    }
  };
  function beginMain(sqId, legacy) {`);
const url = testPage({ html: s, name: 'synprobe.html' });
const LIST = [
  ['tap', 'S.tap()', 1], ['stay', 'S.stay()', 2], ['save', 'S.save()', 3], ['entry', 'S.entry(0)', 2], ['retire', 'S.retire()', 3],
  ['year1', 'S.year(1)', 4], ['year5', 'S.year(5)', 4], ['fallen', 'S.fallen()', 4], ['event', 'S.event()', 3], ['recruit', 'S.recruit()', 3],
  ['inherit', 'S.inherit()', 4], ['swap', 'S.swap(0,1)', 2], ['pick', 'S.pick(0)', 2], ['story', 'S.story(0)', 4], ['ending', 'S.ending(0)', 6],
  ['page', 'S.page()', 2], ['nope', 'S.nope()', 2], ['start', 'S.start()', 4], ['go', 'S.go()', 3], ['hit', 'S.hit(false)', 2], ['hitBig', 'S.hit(true)', 2],
  ['hurt', 'S.hurt()', 2], ['buff', 'S.buff()', 2], ['guard', 'S.guard()', 2], ['heal', 'S.heal()', 3], ['charge', 'S.charge()', 2],
  ['rotate', 'S.rotate()', 2], ['combo1', 'S.combo(1,false)', 3], ['combo2', 'S.combo(2,false)', 3], ['combo3', 'S.combo(3,true)', 3],
  ['lampPass', 'S.lampPass()', 3], ['smash', 'S.smash()', 2], ['finish', 'S.finish()', 3], ['down', 'S.down()', 3],
  ['win', 'S.win()', 5], ['lose', 'S.lose()', 5], ['chapter', 'S.chapter()', 5],
];
function wav(file, L, R) {
  const n = L.length, b = Buffer.alloc(44 + n * 4);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22);
  b.writeUInt32LE(44100, 24); b.writeUInt32LE(44100 * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) { const c = (v) => Math.max(-32768, Math.min(32767, Math.round(v * 32767))); b.writeInt16LE(c(L[i]), 44 + i * 4); b.writeInt16LE(c(R[i]), 46 + i * 4); }
  fs.writeFileSync(file, b);
}
(async () => {
  const b = await launch({ files: true });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(url); await p.waitForTimeout(400); await p.click('#cover'); await p.waitForTimeout(3000);
  const meta = {};
  for (const [name, fn, sec] of LIST) {
    try { const r = await p.evaluate(([f, sc]) => window.__syn.run('(S) => ' + f, sc), [fn, sec]); wav(path.join(OUTDIR, name + '.wav'), r.L, r.R); meta[name] = r.used; }
    catch (e) { meta[name] = 'ERR ' + e.message.slice(0, 120); }
  }
  fs.writeFileSync(path.join(OUTDIR, 'list.json'), JSON.stringify(meta, null, 1));
  console.log(JSON.stringify(meta)); console.log('errors', errs.length, errs.slice(0, 3));
  await b.close();
})();
