// v5.10.9 録音した音源（ElevenLabs）への差し替え：回す・維持・通常戦闘のBGM
//  1 音源が読める環境：snd/ の3つが読み込まれ、通常戦闘では録音した曲（fbattle）が1本鳴る。準備はこもらせ、選択・自動進行は全開
//  2 回す・維持は録音した音で鳴る（無音でない・音割れしない）。回すは押すたびに高さが巡る（0→+4→+7半音）
//  3 報酬・地図（march）は以前の合成の曲のまま。戦闘が終わると録音した曲は止まる
//  4 音源が読めない環境（既定の起動）では、以前どおり合成音で鳴り、エラーにならない
const fs = require('fs'), path = require('path');
const { launch, testPage, OUT, clickDock } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
let s = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
// 効果音を1つだけ、オフラインで録音して音量を測る（tests/sound.js と同じ方法）。rate を見るため playbackRate も記録する
s = s.replace('  function enterRun() {', `  window.__snd9 = {
    st(b) { const n = b.length, L = b.getChannelData(0), R = b.getChannelData(Math.min(1, b.numberOfChannels - 1)); let pk = 0, sq = 0; for (let i = 0; i < n; i++) { const v = Math.max(Math.abs(L[i]), Math.abs(R[i])); if (v > pk) pk = v; sq += (L[i] * L[i] + R[i] * R[i]) / 2; } return { peak: pk, rms: Math.sqrt(sq / n) }; },
    async sfx(name, sec) { const SR = 44100, oc = new OfflineAudioContext(2, Math.ceil(SR * sec), SR); oc.resume = () => Promise.resolve(); const sv = { ac, bus, noiseBuf }; ac = oc; buildBus(); const rates = []; const cbs = oc.createBufferSource.bind(oc); oc.createBufferSource = () => { const x = cbs(); const st = x.start.bind(x); x.start = (...a) => { rates.push(+x.playbackRate.value.toFixed(3)); return st(...a); }; return x; }; let r; try { SFX[name](); } finally { ac = sv.ac; bus = sv.bus; noiseBuf = sv.noiseBuf; } r = this.st(await oc.startRendering()); r.rates = rates; return r; },
    files: () => Object.keys(sndBuf),
    // 回すの音を、highshelf あり／なしで録音し、高い帯域（5kHz より上だけ通す）の大きさを比べる
    async shelfCheck() { const SR = 44100, hi = async (shelf) => { const oc = new OfflineAudioContext(1, SR, SR), s = oc.createBufferSource(), hp = oc.createBiquadFilter(); s.buffer = sndBuf.rotate; hp.type = 'highpass'; hp.frequency.value = 5000; let n = s; if (shelf) { const h = oc.createBiquadFilter(); h.type = 'highshelf'; h.frequency.value = 4000; h.gain.value = SND.rotate.shelf; s.connect(h); n = h; } n.connect(hp); hp.connect(oc.destination); s.start(0); const b = await oc.startRendering(), d = b.getChannelData(0); let q = 0; for (let i = 0; i < d.length; i++) q += d[i] * d[i]; return Math.sqrt(q / d.length); }; return { withShelf: await hi(true), noShelf: await hi(false) }; }
  };
  function enterRun() {`);
const url = testPage({ html: s, name: 't5109.html' });
(async () => {
  for (const files of [true, false]) {
    const tag = files ? '読める' : '読めない';
    const b = await launch({ files });
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('rb-tips', JSON.stringify({})); } catch (e) { /* */ } });
    await p.goto(url); await p.waitForTimeout(400);
    await p.click('#cover'); await p.waitForTimeout(files ? 2500 : 600);
    const fl = await p.evaluate(() => window.__snd9.files().sort().join(','));
    if (files) ok(fl === 'atk_archer,atk_cleric,atk_knight,atk_monk,atk_samurai,atk_warrior,atk_witch,bgmBattle,bgmBoss,bgmChoice,bgmEnding,bgmTalk,bgmTitle,buff,chapter,charge_release,charge_up,down,ending,entry_archer,entry_cleric,entry_cue,entry_knight,entry_monk,entry_samurai,entry_warrior,entry_witch,event,fallen,finish,foe_bite,foe_charge,foe_club,foe_dragon,foe_drone,foe_horn,foe_man,go,guard,heal,heavy,hurt,inherit,lose,nope,page,pick,recruit,rotate,save,smash,start,stay,swap,tap,vo_archer,vo_cleric,vo_knight,vo_monk,vo_samurai,vo_warrior,vo_witch,win'   /* v6.4.0：仲間の声7本を追加 */   /* v5.10.61：操作音7つ（go・nope・page・pick・start・swap・tap）を追加 */   /* v5.10.21：攻撃音7つを追加。v5.10.28：突入技7つと戦闘の9つを追加 */, '1 [' + tag + '] 3つの音源が読み込まれる ' + fl); else ok(fl === '', '4 [' + tag + '] 音源は読まれない（合成音のまま） ' + fl);
    // 効果音の録音（2）
    const rot = []; for (let i = 0; i < 3; i++) rot.push(await p.evaluate(() => window.__snd9.sfx('rotate', 2.2)));
    const stay = await p.evaluate(() => window.__snd9.sfx('stay', 1.4));
    ok(rot.every((r) => r.rms > 0.004 && r.peak <= 0.95), '2 [' + tag + '] 回すの音：無音でない・音割れしない ' + rot.map((r) => r.rms.toFixed(4) + '/' + r.peak.toFixed(3)).join(' '));
    if (files) {   // v5.10.10：回すの音は 4kHz より上を約3dB削る（highshelf -3dB）。削らない場合と比べて、高い帯域が小さくなっていること
      const hs = await p.evaluate(() => window.__snd9.shelfCheck());
      ok(hs.withShelf < hs.noShelf * 0.85 && hs.withShelf > hs.noShelf * 0.55, '2 [' + tag + '] 回すの高い帯域（6kHz前後）が約3dB小さい ' + hs.withShelf.toFixed(4) + ' / 削らない ' + hs.noShelf.toFixed(4));
    }
    ok(stay.rms > 0.004 && stay.peak <= 0.95, '2 [' + tag + '] 維持の音：無音でない・音割れしない ' + stay.rms.toFixed(4) + '/' + stay.peak.toFixed(3));
    if (files) {
      const rr = rot.map((r) => r.rates.join('+'));
      const want = [[1, 1.122, 1.26], [1.122, 1.26, 1], [1.26, 1, 1.122]];   // v5.10.10：0→+2→+4半音
      ok(want.some((w) => w.join(',') === rot.map((r) => r.rates[0]).join(',')), '2 [' + tag + '] 回すは押すたびに高さが巡る（0→+2→+4半音） ' + rr.join(' / '));
      ok(rot.every((r) => r.rates.length === 1) && stay.rates.length === 1, '2 [' + tag + '] 回す・維持は録音した音1つだけ（合成音を重ねない）');
    }
    // 戦闘へ（1・3）
    await p.click('#begin'); await p.waitForTimeout(900);
    const march = await p.evaluate(() => window.__M.debug());
    await p.click('#rvCards .rv-card[data-i="0"], #rvCards .rv-cta'); await p.click('#rvGo'); await p.waitForTimeout(1800);
    const prep = await p.evaluate(() => window.__M.debug());
    if (files) {
      ok(!files || march.group === 'ftitle' || march.group === 'fchoice', '3 [' + tag + '] 戦闘の前（隊選び）は録音したタイトル・報酬の曲（v5.10.16） ' + march.state + '/' + march.group);
      ok(prep.state === 'prep' && prep.group === 'fbattle' && prep.playing === 1, '1 [' + tag + '] 戦闘の準備で録音した曲が1本鳴る ' + prep.state + '/' + prep.group + '/' + prep.playing);
      ok(prep.lp < 3000 && prep.gains.file > 0.5 && prep.gains.file < 0.9, '1 [' + tag + '] 準備は少し小さく・こもらせる lp=' + prep.lp + ' 音量=' + prep.gains.file);
    } else ok(prep.group === 'battle', '4 [' + tag + '] 読めないときの戦闘は以前の合成の曲 ' + prep.group);
    await p.click('#btnStart'); await p.waitForSelector('#btnRotate:not([hidden]), #result:not([hidden]), #runv:not([hidden])', { timeout: 60000 });
    await p.waitForTimeout(800);
    const cho = await p.evaluate(() => window.__M.debug());
    if (files) ok(cho.group === 'fbattle' && cho.playing === 1 && cho.lp > 15000, '1 [' + tag + '] 選択の段階も同じ曲のまま（こもりなし） ' + cho.state + '/' + cho.group + ' lp=' + cho.lp + ' 音量=' + (cho.gains && cho.gains.file));
    // 維持を押して進め、決着まで（同じ曲が途切れずに続くか・終わると止まるか）
    let restarts = 0, lastSrc = null;
    for (let k = 0; k < 40; k++) {
      const st = await p.evaluate(() => ({ ph: window.__rb.phase, d: window.__M.debug() }));
      if (files && st.d.group === 'fbattle') { if (lastSrc && st.d.playing !== 1) restarts++; lastSrc = 1; }
      if (st.ph === 'over' || await p.evaluate(() => !document.getElementById('runv').hidden || !document.getElementById('result').hidden)) break;
      const can = await p.evaluate(() => { const s = document.getElementById('btnStay'); return s && !s.hidden && !s.disabled; });
      if (can) { await clickDock(p, '#btnStay'); } await p.waitForTimeout(700);
    }
    await p.waitForTimeout(1200);
    const end = await p.evaluate(() => window.__M.debug());
    ok(end.group !== 'fbattle' && (!files || end.state === 'off' || end.group === 'fchoice' || end.group === 'ftitle'), '3 [' + tag + '] 戦闘が終わると戦闘の曲は止まり、報酬・地図は録音した報酬の曲（v5.10.16） ' + end.state + '/' + end.group);
    ok(!errs.length, '[' + tag + '] ページのエラーなし ' + JSON.stringify(errs));
    await b.close();
  }
  console.log(fails ? '不合格 ' + fails : '全て合格'); process.exit(fails ? 1 : 0);
})();
