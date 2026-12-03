// v5.10.18 録音した曲：最後の戦い（ボス）・会話・結末
//  1 最後の戦い（boss）の準備・選択・自動進行で、録音したボスの曲が1本ループで鳴る。準備はこもらせる
//  2 会話を開くと会話の曲（ループ）、閉じると開く前の曲に戻る
//  3 結末を開くと結末の曲（ループしない）、閉じるとタイトルの曲
//  4 音源が読めない起動では、以前どおり（ボス・結末は合成の曲、会話は曲を変えない）でエラーにならない
const fs = require('fs'), path = require('path');
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
let s = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
s = s.replace('  function beginMain(sqId, legacy) {', `  window.__t18 = { talk: () => talkPlay({ d: 1, title: 'テスト', who: ['warrior', 'cleric'], lines: [['l', 'normal', 'あ'], ['r', 'normal', 'い']] }, null), talkEnd: () => talkEnd(), ending: () => openEnding([], () => {}), closeStory: () => closeStory(true) };
  function beginMain(sqId, legacy) {`);
const url = testPage({ html: s, name: 't51018.html' });
(async () => {
  for (const files of [true, false]) {
    const tag = files ? '読める' : '読めない';
    const b = await launch({ files }); const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(url); await p.waitForTimeout(400); await p.click('#cover'); await p.waitForTimeout(files ? 4000 : 600);
    const D = () => p.evaluate(() => window.__M.debug());
    const d0 = await D();
    if (files) ok(['bgmBoss', 'bgmTalk', 'bgmEnding'].every((k) => d0.files.indexOf(k) >= 0), '[' + tag + '] ボス・会話・結末の音源が読み込まれる ' + d0.files.join(','));
    // 1
    await p.evaluate(() => { window.__M.boss(true); window.__M.set('prep'); }); await p.waitForTimeout(2000);   // こもりは 0.35秒の時定数で下がる
    const b1 = await D();
    await p.evaluate(() => window.__M.set('choose')); await p.waitForTimeout(2000); const b2 = await D();
    if (files) { ok(b1.group === 'fboss' && b1.playing === 1 && b1.loop === true && b1.lp < 3000, '1 [' + tag + '] 最後の戦いの準備：ボスの曲がループで1本・こもらせる ' + b1.group + ' loop=' + b1.loop + ' lp=' + b1.lp);
      ok(b2.group === 'fboss' && b2.lp > 15000, '1 [' + tag + '] 選択でも同じ曲のまま（こもりなし） ' + b2.group + ' lp=' + b2.lp); }
    else ok(b1.group === 'boss', '4 [' + tag + '] 最後の戦いは以前の合成の曲 ' + b1.group);
    await p.evaluate(() => { window.__M.boss(false); window.__M.set('march'); }); await p.waitForTimeout(500);
    // 2
    const before = (await D()).state;
    await p.evaluate(() => window.__t18.talk()); await p.waitForTimeout(600); const t1 = await D();
    await p.evaluate(() => window.__t18.talkEnd()); await p.waitForTimeout(600); const t2 = await D();
    if (files) { ok(t1.state === 'talk' && t1.group === 'ftalk' && t1.loop === true, '2 [' + tag + '] 会話を開くと会話の曲（ループ） ' + t1.state + '/' + t1.group);
      ok(t2.state === before && t2.group === 'fchoice', '2 [' + tag + '] 閉じると前の曲に戻る ' + before + '→' + t2.state + '/' + t2.group); }
    else ok(t1.state === before, '4 [' + tag + '] 読めないときは会話で曲を変えない ' + t1.state);
    // 3
    await p.evaluate(() => window.__t18.ending()); await p.waitForTimeout(600); const e1 = await D();
    await p.evaluate(() => window.__t18.closeStory()); await p.waitForTimeout(600); const e2 = await D();
    if (files) ok(e1.state === 'ending' && e1.group === 'fending' && e1.loop === false, '3 [' + tag + '] 結末を開くと結末の曲（ループしない） ' + e1.group + ' loop=' + e1.loop);
    else ok(e1.group === 'ending', '4 [' + tag + '] 読めないときの結末は以前の合成の曲 ' + e1.group);
    ok(e2.state === 'title', '3 [' + tag + '] 結末を閉じるとタイトルの曲 ' + e2.state + '/' + e2.group);
    ok(!errs.length, '[' + tag + '] ページのエラーなし ' + errs.join('/'));
    await b.close();
  }
  console.log(fails ? '不合格 ' + fails : '全て合格'); process.exit(fails ? 1 : 0);
})();
