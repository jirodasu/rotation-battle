// v5.10.88 残りの合成音16本を録音した音（ElevenLabs）に差し替え
// 合格の基準（測る前に決めたもの）：
//  1 音源が読める環境：16本とも読み込まれる
//  2 それぞれの場面で、自分の録音1つだけ鳴る（合成音を重ねない）。無音でない・音割れしない（頂点0.95以下）
//  3 高さの決まり：突入の合図は列ごとに上がる、溜めがたまる音は段ごとに上がり「回さない」の音の0.5秒後、物語は獣の場面が低い、結末の最初のページは低い
//  4 物語4・結末2は継承の音、物語のほかのページは物語の音、結末の最後は結末の旋律
//  5 勝利・全滅は、鳴り終わるまで次の曲を待たせる（sfxHold が録音の長さぶん先になる）
//  6 音源が読めない環境では、以前どおり合成音で鳴る
//  7 ページのエラーなし
const fs = require('fs'), path = require('path');
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
let s = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
s = s.replace('  function enterRun() {', `  window.__snd88 = {
    files: () => Object.keys(sndBuf),
    hold: () => sfxHold,
    async run(fn, secs) {
      const SR = 44100, oc = new OfflineAudioContext(2, Math.round(SR * (secs || 1.5)), SR); oc.resume = () => Promise.resolve();
      const sv = { ac, bus, noiseBuf, sfxHold }; ac = oc; buildBus(); const bufs = [], starts = [], rates = []; let ret, hold;
      const cbs = oc.createBufferSource.bind(oc); oc.createBufferSource = () => { const x = cbs(); const st = x.start.bind(x); x.start = (...a) => { const k = Object.keys(sndBuf).find((n) => sndBuf[n] === x.buffer); bufs.push(k || 'synth'); starts.push(+(a[0] || 0).toFixed(3)); rates.push(+x.playbackRate.value.toFixed(4)); return st(...a); }; return x; };
      const co = oc.createOscillator.bind(oc); oc.createOscillator = () => { const x = co(); const st = x.start.bind(x); x.start = (...a) => { bufs.push('synth'); return st(...a); }; return x; };
      sfxHold = 0;
      try { ret = new Function('SFX', 'return (' + fn + ')(SFX)')(SFX); hold = sfxHold; } finally { ac = sv.ac; bus = sv.bus; noiseBuf = sv.noiseBuf; sfxHold = sv.sfxHold; }
      const b = await oc.startRendering(), L = b.getChannelData(0), R = b.getChannelData(1); let pk = 0, sq = 0;
      for (let i = 0; i < b.length; i++) { const v = Math.max(Math.abs(L[i]), Math.abs(R[i])); if (v > pk) pk = v; sq += (L[i] * L[i] + R[i] * R[i]) / 2; }
      return { ret, peak: pk, rms: Math.sqrt(sq / b.length), bufs: [...new Set(bufs)], starts, rates, hold };
    }
  };
  function enterRun() {`);
const url = testPage({ html: s, name: 't51088.html' });
const NEW = ['charge_up', 'charge_release', 'foe_charge', 'save', 'entry_cue', 'buff', 'heal', 'recruit', 'event', 'chapter', 'inherit', 'fallen', 'win', 'lose', 'ending'].sort();
const CALLS = { save: 'S.save()', entry_cue: 'S.entry(0)', fallen: 'S.fallen()', event: 'S.event()', recruit: 'S.recruit()', inherit: 'S.inherit()', ending: 'S.ending(3)', buff: 'S.buff()', heal: 'S.heal()', foe_charge: 'S.charge()', charge_up: 'S.combo(1, false)', charge_release: 'S.combo(2, true)', win: 'S.win()', lose: 'S.lose()', chapter: 'S.chapter()' };
(async () => {
  for (const files of [true, false]) {
    const tag = files ? '読める' : '読めない';
    const b = await launch({ files });
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(url); await p.waitForTimeout(400); await p.click('#cover'); await p.waitForTimeout(files ? 4000 : 600);
    const fl = await p.evaluate((n) => window.__snd88.files().filter((k) => n.includes(k)).sort(), NEW);
    const run = (fn, secs) => p.evaluate(([f, x]) => window.__snd88.run(f, x), [fn, secs]);
    const r = {}; for (const k of NEW) r[k] = await run('(S) => ' + CALLS[k], k === 'ending' ? 6.5 : 3);
    if (files) {
      ok(fl.join() === NEW.join(), '1 [' + tag + '] 新しい音15本が読み込まれる ' + fl.length + '本');
      const bad = NEW.filter((k) => !(r[k].bufs.join() === k && r[k].rms > 0.001 && r[k].peak <= 0.95));
      ok(!bad.length, '2 [' + tag + '] 15の場面で自分の録音1つだけ・無音でない・音割れしない ' + (bad.map((k) => k + ':' + r[k].bufs.join('+') + '/' + r[k].peak.toFixed(2)).join(' ') || NEW.map((k) => k + ':' + r[k].peak.toFixed(2)).join(' ')));
      const ent = []; for (let c = 0; c < 4; c++) ent.push((await run('(S) => S.entry(' + c + ')')).rates[0]);
      const up = []; for (let c = 1; c <= 3; c++) up.push(await run('(S) => S.combo(' + c + ', false)'));
      const st = {}, sb = []; for (const i of [0, 1, 2, 3, 4, 5, 6]) { const x = await run('(S) => S.story(' + i + ')'); st[i] = x.rates[0]; sb.push(x.bufs.join()); }
      const en0 = await run('(S) => S.ending(0)');
      ok(ent[0] < ent[1] && ent[1] < ent[2] && ent[2] < ent[3], '3 [' + tag + '] 突入の合図は列ごとに上がる ' + ent.join(' '));
      ok(up[0].rates[0] < up[1].rates[0] && up[1].rates[0] < up[2].rates[0] && up.every((x) => Math.abs(x.starts[0] - 0.5) < 0.02), '3 [' + tag + '] 溜めの音は段ごとに上がり、0.5秒後 ' + up.map((x) => x.rates[0] + '@' + x.starts[0]).join(' '));
      // v5.10.90：物語のページと結末の最初の2枚は、メニューのボタンの音（tap）。物語の録音（se_story）はやめた
      const en1 = await run('(S) => S.ending(1)');
      ok(Object.values(st).every((x) => x === 1) && sb.every((x) => x === 'tap') && en0.bufs.join() === 'tap' && en1.bufs.join() === 'tap', '3 [' + tag + '] 物語のページと結末の最初の2枚はボタンの音 ' + sb.join() + ' / ' + en0.bufs.join() + ' ' + en1.bufs.join());
      const e2 = await run('(S) => S.ending(2)');
      ok(e2.bufs.join() === 'inherit' && r.ending.bufs.join() === 'ending', '4 [' + tag + '] 結末の受け継ぐ場面は継承の音、最後は結末の旋律');
      ok(r.win.hold > 2 && r.lose.hold > 2, '5 [' + tag + '] 勝利・全滅は鳴り終わるまで次の曲を待たせる ' + r.win.hold.toFixed(2) + ' / ' + r.lose.hold.toFixed(2));
    } else {
      ok(fl.length === 0, '6 [' + tag + '] 新しい音は読まれない');
      const bad = NEW.filter((k) => !(r[k].bufs.every((x) => x === 'synth') && r[k].rms > 0.0005));
      ok(!bad.length, '6 [' + tag + '] 15の場面とも以前の合成音で鳴る ' + bad.join(','));
    }
    ok(!errs.length, '7 [' + tag + '] ページのエラーなし ' + errs.join('/'));
  // v5.10.97 人間型の敵の攻撃音：通常・大技・像（低い）・祈り手（高い）。ほかの敵の音は変わらない
  { const R = {}; for (const [k, f] of [['m', "S.foe('man', false)"], ['big', "S.foe('man', true)"], ['st', "S.foe('man:0.86', false)"], ['pr', "S.foe('man:1.12', false)"], ['horn', "S.foe('horn', false)"]]) R[k] = await p.evaluate((x) => window.__snd88.run('(S) => ' + x, 1.2), f);
    if (Object.values(R).every((x) => x.bufs.join() === 'synth')) ok(R.m.peak > 0.02, 'v5.10.97 音のファイルが読めないときも、合成の音が鳴る'); else ok(['m', 'big', 'st', 'pr'].every((k) => R[k].bufs.join() === 'foe_man') && R.m.rates[0] === 1 && R.big.rates[0] === 0.88 && R.st.rates[0] === 0.86 && R.pr.rates[0] === 1.12 && R.horn.bufs.join() === 'foe_horn', 'v5.10.97 人間型の敵の音 ' + JSON.stringify(['m', 'big', 'st', 'pr', 'horn'].map((k) => [k, R[k].bufs.join(), R[k].rates[0], R[k].starts[0], R[k].peak.toFixed(2)]))); ok(R.m.peak <= 1 && R.big.peak <= 1, 'v5.10.97 音が割れない'); }
    await ctx.close(); await b.close();
  }
  console.log(fails ? '不合格 ' + fails : '全て合格'); process.exit(fails ? 1 : 0);
})();
