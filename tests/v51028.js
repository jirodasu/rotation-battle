// v5.10.28 突入技7つと戦闘の手応え9つを録音した音（ElevenLabs）に差し替え
//  1 音源が読める環境：16個とも読み込まれる
//  2 突入技：7人それぞれ自分の録音1つだけ鳴り、音のいちばん大きいところが命中（0.5秒後）に重なるよう、鳴らし始めがずれる。無音でない・音割れしない
//  3 アーチャーは放つたびに1本ぶんの音。2本目は少し高い
//  4 受けた・大技・とどめ・倒れた・防いだ・敵の攻撃4つ：それぞれ自分の録音1つだけ鳴る（合成音を重ねない）。ためた大技は少し低く大きい
//  5 音源が読めない環境では、以前どおり合成音で鳴り、突入技の音は「鳴らせなかった」を返す（攻撃の音が代わりに鳴る）
//  6 実際の戦闘で回して突入しても、ページのエラーがない。突入した仲間は突入技の音が鳴り、その命中で攻撃の音を重ねない
const fs = require('fs'), path = require('path');
const { launch, testPage, clickDock } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
let s = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
s = s.replace('  function beginMain(sqId, legacy) {', `  window.__snd28 = {
    files: () => Object.keys(sndBuf),
    async run(fn) {
      const SR = 44100, oc = new OfflineAudioContext(2, SR * 1.5, SR); oc.resume = () => Promise.resolve();
      const sv = { ac, bus, noiseBuf }; ac = oc; buildBus(); const bufs = [], starts = [], rates = []; let ret;
      const cbs = oc.createBufferSource.bind(oc); oc.createBufferSource = () => { const x = cbs(); const st = x.start.bind(x); x.start = (...a) => { const k = Object.keys(sndBuf).find((n) => sndBuf[n] === x.buffer); bufs.push(k || 'synth'); starts.push(+(a[0] || 0).toFixed(3)); rates.push(+x.playbackRate.value.toFixed(3)); return st(...a); }; return x; };
      try { ret = new Function('SFX', 'return (' + fn + ')(SFX)')(SFX); } finally { ac = sv.ac; bus = sv.bus; noiseBuf = sv.noiseBuf; }
      const b = await oc.startRendering(), L = b.getChannelData(0), R = b.getChannelData(1); let pk = 0, sq = 0, at = 0;
      for (let i = 0; i < b.length; i++) { const v = Math.max(Math.abs(L[i]), Math.abs(R[i])); if (v > pk) { pk = v; at = i / SR; } sq += (L[i] * L[i] + R[i] * R[i]) / 2; }
      return { ret, peak: pk, at: +at.toFixed(3), rms: Math.sqrt(sq / b.length), bufs, starts, rates };
    }
  };
  function beginMain(sqId, legacy) {`);
const url = testPage({ html: s, name: 't51028.html' });
const IDS = ['warrior', 'knight', 'samurai', 'witch', 'cleric', 'monk'];
const HIT = ['hurt', 'smash', 'finish', 'down', 'guard'];
const FOES = ['bite', 'club', 'horn', 'dragon'];
const NEW = IDS.concat('archer').map((i) => 'entry_' + i).concat(HIT, FOES.map((f) => 'foe_' + f)).sort();
(async () => {
  for (const files of [true, false]) {
    const tag = files ? '読める' : '読めない';
    const b = await launch({ files });
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('rb-tips', JSON.stringify({ stars: 1, gauge: 1, bind: 1, entry: 1, charge: 1, pierce: 1, stamina: 1, trinity: 1, bench: 1, combo: 1, hmIntro: 1 })); localStorage.setItem('rb-swapdemo', '1'); localStorage.setItem('rb-story', '1'); } catch (e) { /* */ } });
    await p.goto(url); await p.waitForTimeout(400);
    await p.click('#cover'); await p.waitForTimeout(files ? 3000 : 600);
    const fl = await p.evaluate((n) => window.__snd28.files().filter((k) => n.includes(k)).sort(), NEW);
    const run = (fn) => p.evaluate((f) => window.__snd28.run(f), fn);
    const ent = {}; for (const id of IDS.concat('archer')) ent[id] = await run(`(S) => S.entryHit('${id}', 0.5)`);
    const shot0 = await run('(S) => S.entryShot(0)'), shot1 = await run('(S) => S.entryShot(1)');
    const hit = {}; for (const k of HIT) hit[k] = await run(`(S) => S.${k}()`);
    const foe = {}; for (const k of FOES) { foe[k] = await run(`(S) => S.foe('${k}', false)`); foe[k + '!'] = await run(`(S) => S.foe('${k}', true)`); }
    if (files) {
      ok(fl.join() === NEW.join(), '1 [' + tag + '] 新しい音16個が読み込まれる ' + fl.length + '個');
      const PEAK = { warrior: 0.06, knight: 0.08, samurai: 0.15, witch: 0.12, cleric: 0.31, monk: 0.08, archer: 0.05 };
      ok(IDS.concat('archer').every((i) => ent[i].ret === true && ent[i].bufs.join() === 'entry_' + i), '2 [' + tag + '] 突入技は7人それぞれ自分の録音1つだけ ' + IDS.map((i) => i + ':' + ent[i].bufs.join('+')).join(' '));
      ok(IDS.every((i) => Math.abs(ent[i].starts[0] - (0.5 - PEAK[i])) < 0.02), '2 [' + tag + '] 鳴らし始めは命中0.5秒から頂点の分だけ前 ' + IDS.map((i) => i + ':' + ent[i].starts[0]).join(' '));
      ok(IDS.every((i) => Math.abs(ent[i].at - 0.5) < 0.12), '2 [' + tag + '] 実際の音の頂点が命中の近く ' + IDS.map((i) => i + ':' + ent[i].at).join(' '));
      ok(IDS.concat('archer').every((i) => ent[i].rms > 0.002 && ent[i].peak <= 0.95), '2 [' + tag + '] 無音でない・音割れしない ' + IDS.concat('archer').map((i) => ent[i].peak.toFixed(2)).join(' '));
      ok(shot0.bufs.join() === 'entry_archer' && shot1.bufs.join() === 'entry_archer' && shot1.rates[0] > shot0.rates[0], '3 [' + tag + '] アーチャーは1本ずつ・2本目は高い ' + JSON.stringify([shot0.rates, shot1.rates]));
      ok(HIT.every((k) => hit[k].bufs.join() === k && hit[k].rms > 0.002 && hit[k].peak <= 0.95), '4 [' + tag + '] 受けた・大技・とどめ・倒れた・防いだは録音1つだけ ' + HIT.map((k) => k + ':' + hit[k].bufs.join('+') + '/' + hit[k].peak.toFixed(2)).join(' '));
      ok(FOES.every((k) => foe[k].bufs.join() === 'foe_' + k && foe[k].peak <= 0.95 && foe[k + '!'].peak <= 0.98), '4 [' + tag + '] 敵の攻撃4つは録音1つだけ ' + FOES.map((k) => k + ':' + foe[k].bufs.join('+') + '/' + foe[k + '!'].peak.toFixed(2)).join(' '));
      ok(FOES.every((k) => foe[k + '!'].rates[0] < 1 && foe[k + '!'].rms > foe[k].rms), '4 [' + tag + '] ためた大技は少し低く大きい');
    } else {
      ok(fl.length === 0, '5 [' + tag + '] 新しい音は読まれない');
      ok(IDS.every((i) => ent[i].ret === false && ent[i].bufs.length === 0), '5 [' + tag + '] 突入技の音は「鳴らせなかった」を返す');
      ok(HIT.concat(FOES).every((k) => { const r = hit[k] || foe[k]; return r.bufs.every((x) => x === 'synth') && r.rms > 0.001 && r.peak <= 0.95; }), '5 [' + tag + '] 以前の合成音で鳴る');
    }
    // 6 実際の戦闘：回して突入させる
    await p.evaluate(() => { window.__rbSnd = []; });
    await p.click('#begin'); await p.waitForTimeout(900);
    await p.click('#rvCards .rv-card[data-i="0"], #rvCards .rv-cta'); await p.click('#rvGo'); await p.waitForTimeout(1500);
    await p.click('#btnStart'); await p.waitForSelector('#btnRotate:not([hidden]), #result:not([hidden]), #runv:not([hidden])', { timeout: 60000 });
    for (let k = 0; k < 8; k++) {
      const st = await p.evaluate(() => { const r = document.getElementById('btnRotate'), s = document.getElementById('btnStay'); return { rot: r && !r.hidden && !r.disabled, stay: s && !s.hidden && !s.disabled }; });
      if (st.rot) await clickDock(p, '#btnRotate'); else if (st.stay) await clickDock(p, '#btnStay');
      await p.waitForTimeout(2500);
    }
    const log = await p.evaluate(() => window.__rbSnd);
    if (files) ok(log.some((k) => k.startsWith('entry_')), '6 [' + tag + '] 回して突入すると突入技の音が鳴る ' + [...new Set(log)].join(','));
    ok(!errs.length, '6 [' + tag + '] 戦闘で回して突入してもページのエラーなし ' + JSON.stringify(errs));
    await b.close();
  }
  console.log(fails ? '不合格 ' + fails : '全て合格'); process.exit(fails ? 1 : 0);
})();
