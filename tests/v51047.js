// v5.10.47：効果音を整える・突入技を見せ場に（面白さの分析 A ＋ 音の作り直しの第1段）
// 合格の基準（測る前に決めたもの）：
//  1. 回して突入技が出ると、金の札（.pop.sub.ent「突入！技の名前」）が出る
//  2. snd/ の効果音25個が、ページの中で全部読める（decodeAudioData が通る）。どれもピークが -0.9dBFS 以下（割れない）
//  3. 整えた音で、刺さる帯域（2〜6kHz）が「回す」で 5% 以下、騎士・サムライの攻撃と突入技・守り・噛みつきで 30% 以下
//  4. ページのエラーなし
const { launch, testPage } = require('./_env');
const fs = require('fs'), path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
const TIPS = '{"stars":1,"gauge":1,"bind":1,"entry":1,"charge":1,"pierce":1,"stamina":1,"trinity":1,"bench":1,"combo":1,"hmIntro":1,"gauge18":1,"res20":1,"swap23":1,"einfo":1,"entry26":1}';
(async () => {
  const b = await launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript((t) => { try { localStorage.setItem('rb-tips', t); } catch (e) { /* */ } }, TIPS);
  await p.goto(testPage({ name: 'v51047.html' })); await p.waitForTimeout(500); await p.click('#cover').catch(() => {}); await p.waitForTimeout(300); await p.click('#begin'); await p.waitForTimeout(1000);
  await p.evaluate(() => { document.getElementById('runv').hidden = true; window.__rb.toPrepForTest(); }); await p.waitForTimeout(600);
  await p.click('#btnStart'); for (let i = 0; i < 120; i++) { if (await p.evaluate(() => window.__rb.phase === 'choose')) break; await p.waitForTimeout(100); }
  await p.evaluate(() => { window.__ent = ''; new MutationObserver(() => { const e = document.querySelector('.pop.sub.ent'); if (e && !window.__ent) window.__ent = e.textContent; }).observe(document.body, { childList: true, subtree: true }); document.getElementById('btnRotate').click(); });
  for (let i = 0; i < 200; i++) { if (await p.evaluate(() => !!window.__ent || window.__rb.phase === 'choose' || window.__rb.phase === 'over')) break; await p.waitForTimeout(25); }
  const ent = await p.evaluate(() => window.__ent);
  ok(/^突入！/.test(ent), '1 回すと金の札「' + ent + '」が出る');
  // 2・3：音のファイル（ページの外で読み、ページの中で decode）
  const dir = path.join(__dirname, '..', 'snd'); const files = fs.readdirSync(dir).filter((f) => /^se_.*\.wav$/.test(f));
  const res = [];
  for (const f of files) {
    const b64 = fs.readFileSync(path.join(dir, f)).toString('base64');
    res.push(await p.evaluate(async ([name, d]) => { try { const bin = Uint8Array.from(atob(d), (c) => c.charCodeAt(0)); const ac = new OfflineAudioContext(1, 48000, 48000); const buf = await ac.decodeAudioData(bin.buffer);
      const x = buf.getChannelData(0); let pk = 0; for (let i = 0; i < x.length; i++) pk = Math.max(pk, Math.abs(x[i]));
      // 2〜6kHz の割合：素朴な DFT を 2048 点の窓で、いちばん大きい窓だけ
      const N = 2048, sr = buf.sampleRate; let best = 0, bi = 0; for (let s = 0; s + N < x.length; s += N / 2) { let e = 0; for (let i = 0; i < N; i++) e += x[s + i] * x[s + i]; if (e > best) { best = e; bi = s; } }
      let tot = 0, hb = 0; for (let k = 1; k < N / 2; k++) { let re = 0, im = 0; for (let i = 0; i < N; i++) { const w = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N), v = x[bi + i] * w, a = 2 * Math.PI * k * i / N; re += v * Math.cos(a); im -= v * Math.sin(a); } const pw = re * re + im * im, fq = k * sr / N; tot += pw; if (fq > 2000 && fq < 6000) hb += pw; }
      return { name, ok: true, pk: 20 * Math.log10(pk + 1e-9), harsh: hb / (tot || 1) * 100 }; } catch (e) { return { name, ok: false, err: String(e) }; } }, [f, b64]));
  }
  const bad = res.filter((r) => !r.ok || r.pk > -0.9);
  ok(files.length >= 25 && !bad.length, '2 効果音 ' + files.length + ' 個が読めて、ピークは -0.9dBFS 以下 ' + JSON.stringify(bad.slice(0, 3)));
  const get = (n) => res.find((r) => r.name === n) || {};
  const lim = { 'se_rotate.wav': 5, 'se_atk_knight.wav': 30, 'se_atk_samurai.wav': 30, 'se_entry_knight.wav': 30, 'se_entry_samurai.wav': 30, 'se_guard.wav': 30, 'se_foe_bite.wav': 30 };
  const over = Object.entries(lim).filter(([n, v]) => !(get(n).harsh <= v)).map(([n]) => n + ' ' + (get(n).harsh || 0).toFixed(1) + '%');
  ok(!over.length, '3 刺さる帯域（2〜6kHz）が目安以下 ' + JSON.stringify(Object.keys(lim).map((n) => n.replace(/se_|\.wav/g, '') + ' ' + (get(n).harsh || 0).toFixed(1) + '%')));
  ok(errs.length === 0, '4 ページのエラーなし ' + errs.join(' / '));
  await b.close();
  console.log(fails ? '不合格 ' + fails + ' 件' : '全て合格'); process.exit(fails ? 1 : 0);
})();
