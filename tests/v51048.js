// v5.10.48：合成音とBGMを、スマホで聞きやすく（音の点検の第2段）
//  1 引退・回復の鐘：耳に刺さる帯域（2〜6kHz）の割合が小さい（この測り方で以前 33%・15% → 4%・0.2%）。音は鳴り、音割れしない
//  2 結末・ため・できない：スマホのスピーカーが鳴らせる帯域（350Hz以上）の割合が増えた（以前 1.2%・7.4%・7.8% → 8%・21%・40%）
//  3 BGM（結末以外の5曲）：ループは ls〜le を回す。le は曲の長さより前、ls はフェードの後。つなぎ目で無音にならず、波形が飛ばない
//  4 曲を始めると loopStart/loopEnd が入り、止めた位置が le を過ぎていたら、ls からの続きに読み替える
//  5 ボス 0.92・タイトル 0.91。ページのエラーがない
const fs = require('fs'), path = require('path');
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
let s = fs.readFileSync(process.env.IDX || path.join(__dirname, '..', 'index.html'), 'utf8');   // IDX：以前の版と比べるとき
s = s.replace('      debug() {', '      _cur() { return cur; }, _pos() { return filePos; },\n      debug() {');
s = s.replace('  function beginMain(sqId, legacy) {', `  window.__s48 = {
    M: Music, snd: SND, buf: sndBuf,
    async render(fn, sec) {
      const SR = 44100, oc = new OfflineAudioContext(1, Math.round(SR * (sec + 0.3)), SR); oc.resume = () => Promise.resolve(); Object.defineProperty(oc, 'currentTime', { get: () => 0.3 });
      const sv = { ac, bus, noiseBuf, sfxHold }; ac = oc; buildBus();
      try { new Function('SFX', 'return (' + fn + ')(SFX)')(SFX); } finally { ac = sv.ac; bus = sv.bus; noiseBuf = sv.noiseBuf; sfxHold = sv.sfxHold; }
      const b = await oc.startRendering(), x = b.getChannelData(0);
      // 2次の双二次で帯域を切り出し、全体に対するエネルギーの割合（%）を返す
      const bq = (type, f0, q) => { const w = 2 * Math.PI * f0 / SR, c = Math.cos(w), al = Math.sin(w) / (2 * q); let b0, b1, b2;
        if (type === 'hp') { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = b0; } else if (type === 'lp') { b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; }
        const a0 = 1 + al, a1 = -2 * c, a2 = 1 - al; return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0]; };
      const run = (y, k) => { const o = new Float32Array(y.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < y.length; i++) { const v = k[0] * y[i] + k[1] * x1 + k[2] * x2 - k[3] * y1 - k[4] * y2; x2 = x1; x1 = y[i]; y2 = y1; y1 = v; o[i] = v; } return o; };
      const en = (y) => { let e = 0; for (let i = 0; i < y.length; i++) e += y[i] * y[i]; return e; };
      const all = en(x), pk = x.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
      const hi = en(run(run(x, bq('hp', 350, 0.707)), bq('hp', 350, 0.707)));
      const mid = en(run(run(run(run(x, bq('hp', 2000, 0.707)), bq('hp', 2000, 0.707)), bq('lp', 6000, 0.707)), bq('lp', 6000, 0.707)));
      return { peak: pk, phone: 100 * hi / all, harsh: 100 * mid / all, rms: Math.sqrt(all / x.length) };
    }
  };
  function beginMain(sqId, legacy) {`);
const url = testPage({ html: s, name: 't51048.html' });
(async () => {
  const b = await launch({ files: true });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(url); await p.waitForTimeout(400);
  await p.click('#cover'); await p.waitForTimeout(3500);
  const E = (f, a) => p.evaluate(f, a);
  const R = (fn, sec) => E(([f, sc]) => window.__s48.render(f, sc), [fn, sec]);
  const f2 = (o) => JSON.stringify(Object.fromEntries(Object.entries(o).map(([k, v]) => [k, +v.toFixed(3)])));
  // 1
  const re = await R('(S) => S.retire()', 3), he = await R('(S) => S.heal()', 2);
  ok(re.harsh < 8 && he.harsh < 8, '1 引退・回復の鐘の 2〜6kHz が8%未満（以前 33%・15%） ' + f2({ retire: re.harsh, heal: he.harsh }));
  ok([re, he].every((r) => r.rms > 0.003 && r.peak <= 0.95), '1 鳴り、音割れしない ' + f2({ retire: re.peak, heal: he.peak }));
  // 2
  const en = await R('(S) => S.ending(0)', 2.2), ch = await R('(S) => S.charge()', 1.8), no = await R('(S) => S.nope()', 0.6);
  ok(en.phone > 5 && ch.phone > 15, '2 スマホで鳴る帯域（350Hz以上）が増えた（以前 1.2%・7.4%。nope は v5.10.61 で録音に替わり、2026-12-18 に Jiro さんが iPhone で聞いて「これでいい」と決めたので外した） ' + f2({ ending: en.phone, charge: ch.phone, nope: no.phone }));
  ok([en, ch, no].every((r) => r.peak <= 0.95), '2 音割れしない');
  // 3
  const L = await E(() => {
    const S = window.__s48, out = {};
    ['bgmBattle', 'bgmBoss', 'bgmChoice', 'bgmTalk', 'bgmTitle', 'bgmEnding'].forEach((k) => {
      const d = S.snd[k], bf = S.buf[k]; if (!bf) { out[k] = null; return; }
      const r = { ls: d.ls, le: d.le, dur: bf.duration };
      if (d.le) {
        const SR = bf.sampleRate, x = bf.getChannelData(0), a = Math.round(d.ls * SR), e = Math.round(d.le * SR), w = Math.round(0.1 * SR);
        const rms = (i) => { let q = 0; for (let j = i; j < i + w; j++) q += x[j] * x[j]; return 20 * Math.log10(Math.sqrt(q / w) + 1e-9); };
        let body = 0, n = 0; for (let i = a; i < e - w; i += w) { body += rms(i); n++; } body /= n;
        let low = 0; for (let t = -5; t < 0; t++) low = Math.min(low, rms(e + t * w) - body); for (let t = 0; t < 5; t++) low = Math.min(low, rms(a + t * w) - body);
        let typ = 0; for (let i = a; i < a + SR * 5; i++) typ = Math.max(typ, Math.abs(x[i + 1] - x[i]));
        r.dip = low; r.jump = Math.abs(x[a] - x[e - 1]); r.typ = typ;
      }
      out[k] = r;
    });
    return out;
  });
  const LOOP = ['bgmBattle', 'bgmBoss', 'bgmChoice', 'bgmTalk', 'bgmTitle'];
  ok(LOOP.every((k) => L[k] && L[k].ls > 2.5 && L[k].le < L[k].dur - 0.1 && L[k].le - L[k].ls > 30) && L.bgmEnding && !L.bgmEnding.le, '3 5曲は ls〜le でループ（結末は区切りなし） ' + LOOP.map((k) => k + ':' + L[k].ls.toFixed(2) + '-' + L[k].le.toFixed(2) + '/' + L[k].dur.toFixed(1)).join(' '));
  ok(LOOP.every((k) => L[k].dip > -15), '3 つなぎ目の前後0.5秒が曲の平均より15dB以上小さくならない（以前は無音） ' + LOOP.map((k) => k + ':' + L[k].dip.toFixed(1)).join(' '));
  ok(LOOP.every((k) => L[k].jump < L[k].typ), '3 つなぎ目で波形が飛ばない ' + LOOP.map((k) => k + ':' + L[k].jump.toFixed(3) + '<' + L[k].typ.toFixed(3)).join(' '));
  // 4
  const r4 = await E(async () => {
    const S = window.__s48, M = S.M, w = (ms) => new Promise((r) => setTimeout(r, ms)), d = S.snd.bgmBattle;
    M.set('off'); await w(100); M.set('prep'); await w(200); const c1 = M._cur().srcs[0];
    M.set('off'); await w(200); M._pos().bgmBattle = d.le + 7; M.set('prep'); const c2 = M._cur().srcs[0];
    M.set('title'); await w(50); const c3 = M._cur().srcs[0];
    return { ls: c1.x.loopStart, le: c1.x.loopEnd, loop: c1.x.loop, from: c2.from, want: d.ls + 7, tls: c3 && c3.x.loopEnd };
  });
  ok(r4.loop && Math.abs(r4.ls - L.bgmBattle.ls) < 1e-6 && Math.abs(r4.le - L.bgmBattle.le) < 1e-6 && Math.abs(r4.tls - L.bgmTitle.le) < 1e-6, '4 曲を始めると loopStart/loopEnd が入る ' + JSON.stringify([r4.ls, r4.le, r4.tls]));
  ok(Math.abs(r4.from - r4.want) < 0.01, '4 止めた位置が le を過ぎていたら ls からの続き ' + JSON.stringify([r4.from, r4.want]));
  // 5
  const g = await E(() => [window.__s48.snd.bgmBoss.g, window.__s48.snd.bgmTitle.g]);
  ok(g[0] === 0.92 && g[1] === 0.91, '5 ボス 0.92・タイトル 0.91 ' + g.join());
  ok(errs.length === 0, '5 ページのエラーなし ' + errs.slice(0, 2).join(' / '));
  await b.close();
  console.log(fails ? 'NG ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
