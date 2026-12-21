const { launch, indexURL } = require('./_env');
(async () => {
  const b = await launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  // v5.10.65：手を加えないページ（indexURL）では、チュートリアルの前にオープニングの実演（DEMO）が流れる。
  // 実演の長さしだいで「終了」が30秒以内に出ず止まっていたので、実演はタップで飛ばし、最初の見出しが出るまで待つ
  const skipDemo = async () => {
    // 実演の中と、練習の最初には敵の紹介（v5.10.65）も出る。実演の幕が出ていれば幕を（実演を飛ばす）、なければ紹介を押す
    for (let i = 0; i < 40; i++) {
      const st = await p.evaluate(() => ({ fi: !document.getElementById('foeIntro').hidden, veil: !document.getElementById('opdVeil').hidden, q: !!document.getElementById('coQuit').offsetParent }));
      if (st.q && !st.fi && !st.veil) break;
      if (st.veil) await p.click('#opdVeil', { timeout: 5000 }).catch(() => {}); else if (st.fi) await p.click('#foeIntro', { timeout: 5000 }).catch(() => {});   // 実演の幕が上にあれば幕を先に（実演の紹介は幕の下で自動で閉じる）
      await p.waitForTimeout(500);
    }
    await p.waitForSelector('#coQuit', { state: 'visible', timeout: 15000 });
  };
  await p.goto(indexURL); await p.waitForTimeout(400);
  // tutorial -> quit -> title -> main -> home -> tutorial again
  await p.click('#cover'); await p.waitForTimeout(300); await p.click('#beginTut'); await p.waitForTimeout(1200); await skipDemo();
  await p.click('#coQuit'); await p.waitForTimeout(600);   // v5.10.36：「つぎへ」は無い。最初の見出しから「終了」
  const t1 = await p.evaluate(() => !document.getElementById('cover').hidden && document.body.classList.contains('is-cover'));
  await p.click('#cover'); await p.waitForTimeout(300); await p.click('#begin'); await p.waitForTimeout(900); await p.click('#rvCards .rv-card[data-i="0"], #rvCards .rv-cta'); await p.click('#rvGo'); await p.waitForTimeout(900);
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
  await p.click('#cover'); await p.waitForTimeout(300); await p.click('#beginTut'); await p.waitForTimeout(1200); await skipDemo();
  const coach = await p.evaluate(() => document.getElementById('coTitle').textContent);
  console.log({ quitToTitle: t1, mainChip: chip, homeDisabledDuringResolve: disabledDuring, homeToTitle: t2, tutorialRestart: coach, errs });
  await b.close();
})();
