const { launch, indexURL } = require('./_env');
(async () => {
  const b = await launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(indexURL); await p.waitForTimeout(400);
  // tutorial -> quit -> title -> main -> home -> tutorial again
  await p.click('#cover'); await p.waitForTimeout(300); await p.click('#beginTut'); await p.waitForTimeout(1200);
  await p.click('#coQuit'); await p.waitForTimeout(600);   // v5.10.36：「つぎへ」は無い。最初の見出しから「終了」
  const t1 = await p.evaluate(() => !document.getElementById('cover').hidden && document.body.classList.contains('is-cover'));
  await p.click('#cover'); await p.waitForTimeout(300); await p.click('#begin'); await p.waitForTimeout(900); await p.click('#rvCards .rv-card[data-i="0"]'); await p.click('#rvGo'); await p.waitForTimeout(900);
  if (await p.evaluate(() => !document.getElementById('foeIntro').hidden)) { await p.click('#foeIntro'); await p.waitForTimeout(1100); }   // v5.10.64：戦闘前の敵の紹介をタップして陣立てへ
  const chip = await p.evaluate(() => document.getElementById('chipTurn').textContent);
  await p.click('#btnStart'); await p.waitForTimeout(300);
  const disabledDuring = await p.evaluate(() => document.getElementById('homeBtn').disabled);
  for (let i = 0; i < 300; i++) {   // v5.10.37：初めての帯（タップで消える）が出たらタップする
    const st = await p.evaluate(() => ({ band: document.getElementById('tutBand').classList.contains('tap'), rot: !document.getElementById('btnRotate').hidden }));
    if (st.rot) break; if (st.band) { await p.mouse.click(10, 400); await p.waitForTimeout(300); } else await p.waitForTimeout(100);
  }
  await p.waitForSelector('#btnRotate:not([hidden])', { timeout: 30000 }); await p.waitForTimeout(400);
  // 案内は上の帯の上に出る（v5.2.2）。閉じてから押す。重いときは案内が遅れて出るので、少し待って続けて出る分も閉じる（v5.6.5：「気力」の案内が遅れて出て、ホームを押せなかった）
  for (let i = 0; i < 12; i++) { if (await p.evaluate(() => !document.getElementById('tip').hidden)) { await p.click('#tipOk'); await p.waitForTimeout(250); continue; } await p.waitForTimeout(150); }
  await p.click('#homeBtn'); await p.waitForTimeout(600);
  const t2 = await p.evaluate(() => !document.getElementById('cover').hidden);
  await p.click('#cover'); await p.waitForTimeout(300); await p.click('#beginTut'); await p.waitForTimeout(1200);
  const coach = await p.evaluate(() => document.getElementById('coTitle').textContent);
  console.log({ quitToTitle: t1, mainChip: chip, homeDisabledDuringResolve: disabledDuring, homeToTitle: t2, tutorialRestart: coach, errs });
  await b.close();
})();
