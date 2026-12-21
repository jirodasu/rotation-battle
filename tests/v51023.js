// v5.10.23 仲間7人の通常攻撃を録音した音（ElevenLabs）に差し替え
//  1 音源が読める環境：7人それぞれ自分の録音（snd/se_atk_<id>.wav）が1つだけ鳴る（合成音を重ねない）。無音でない・音割れしない
//  2 7人の音量がそろっている（一番大きい0.1秒の音量で、差が 6dB 以内）。強打は通常より大きい
//  3 音源が読めない環境では、以前どおり合成音で鳴り、エラーにならない
//  4 実際の戦闘で攻撃音が鳴ってもページのエラーがない
const fs = require('fs'), path = require('path');
const { launch, testPage, clickDock } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
let s = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
s = s.replace('  function beginMain(sqId, legacy) {', `  window.__snd23 = {
    files: () => Object.keys(sndBuf),
    async atk(id, big) {
      const SR = 44100, oc = new OfflineAudioContext(2, SR, SR); oc.resume = () => Promise.resolve();
      const sv = { ac, bus, noiseBuf }; ac = oc; buildBus(); const bufs = [];
      const cbs = oc.createBufferSource.bind(oc); oc.createBufferSource = () => { const x = cbs(); const st = x.start.bind(x); x.start = (...a) => { const k = Object.keys(sndBuf).find((n) => sndBuf[n] === x.buffer); bufs.push(k || 'synth'); return st(...a); }; return x; };
      try { SFX.attack(id, big); } finally { ac = sv.ac; bus = sv.bus; noiseBuf = sv.noiseBuf; }
      const b = await oc.startRendering(), L = b.getChannelData(0), R = b.getChannelData(1); let pk = 0, sq = 0;
      for (let i = 0; i < b.length; i++) { const v = Math.max(Math.abs(L[i]), Math.abs(R[i])); if (v > pk) pk = v; sq += (L[i] * L[i] + R[i] * R[i]) / 2; }
      // 一番大きい0.1秒の音量（長さの違う音を比べるため。ファイルをそろえたときと同じ測り方）
      const W = Math.floor(SR * 0.1), C = new Float64Array(b.length + 1); for (let i = 0; i < b.length; i++) C[i + 1] = C[i] + (L[i] * L[i] + R[i] * R[i]) / 2;
      let wm = 0; for (let i = 0; i + W <= b.length; i += 220) wm = Math.max(wm, C[i + W] - C[i]);
      return { peak: pk, rms: Math.sqrt(sq / b.length), win: Math.sqrt(wm / W), bufs };
    }
  };
  function beginMain(sqId, legacy) {`);
const url = testPage({ html: s, name: 't51023.html' });
const IDS = ['warrior', 'knight', 'samurai', 'witch', 'cleric', 'monk', 'archer'];
(async () => {
  for (const files of [true, false]) {
    const tag = files ? '読める' : '読めない';
    const b = await launch({ files });
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('rb-tips', JSON.stringify({})); } catch (e) { /* */ } });
    await p.goto(url); await p.waitForTimeout(400);
    await p.click('#cover'); await p.waitForTimeout(files ? 2500 : 600);
    const fl = await p.evaluate(() => window.__snd23.files().filter((k) => k.startsWith('atk_')).sort().join(','));
    const res = {};
    for (const id of IDS) { res[id] = await p.evaluate(([i]) => window.__snd23.atk(i, false), [id]); res[id + '!'] = await p.evaluate(([i]) => window.__snd23.atk(i, true), [id]); }
    const db = (r) => 20 * Math.log10(r.win);
    if (files) {
      ok(fl === IDS.map((i) => 'atk_' + i).sort().join(','), '1 [' + tag + '] 攻撃音7つが読み込まれる ' + fl);
      ok(IDS.every((i) => res[i].bufs.join() === 'atk_' + i), '1 [' + tag + '] 7人それぞれ自分の録音1つだけ鳴る ' + IDS.map((i) => i + ':' + res[i].bufs.join('+')).join(' '));
      ok(IDS.every((i) => res[i].rms > 0.004 && res[i].peak <= 0.95 && res[i + '!'].peak <= 0.95), '1 [' + tag + '] 無音でない・音割れしない ' + IDS.map((i) => res[i].rms.toFixed(4) + '/' + res[i + '!'].peak.toFixed(3)).join(' '));
      const ds = IDS.map((i) => db(res[i])), spread = Math.max(...ds) - Math.min(...ds);
      ok(spread <= 6, '2 [' + tag + '] 7人の音量の差が6dB以内 ' + spread.toFixed(1) + 'dB（' + ds.map((d) => d.toFixed(1)).join(' ') + '）');
      ok(IDS.every((i) => res[i + '!'].rms > res[i].rms * 1.1), '2 [' + tag + '] 強打は通常より大きい');
    } else {
      ok(fl === '', '3 [' + tag + '] 攻撃音は読まれない ' + fl);
      ok(IDS.every((i) => res[i].bufs.every((k) => k === 'synth') && res[i].rms > 0.002 && res[i].peak <= 0.95), '3 [' + tag + '] 以前の合成音で鳴る ' + IDS.map((i) => res[i].rms.toFixed(4)).join(' '));
    }
    // 4 実際の戦闘を少し進める
    await p.click('#begin'); await p.waitForTimeout(900);
    await p.click('#rvCards .rv-card[data-i="0"], #rvCards .rv-cta'); await p.click('#rvGo'); await p.waitForTimeout(1500);
    await p.click('#btnStart'); await p.waitForSelector('#btnRotate:not([hidden]), #result:not([hidden]), #runv:not([hidden])', { timeout: 60000 });
    for (let k = 0; k < 4; k++) { const can = await p.evaluate(() => { const s = document.getElementById('btnStay'); return s && !s.hidden && !s.disabled; }); if (can) await clickDock(p, '#btnStay'); await p.waitForTimeout(1500); }
    ok(!errs.length, '4 [' + tag + '] 戦闘で攻撃してもページのエラーなし ' + JSON.stringify(errs));
    await b.close();
  }
  console.log(fails ? '不合格 ' + fails : '全て合格'); process.exit(fails ? 1 : 0);
})();
