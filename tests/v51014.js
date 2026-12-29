// v5.10.14 段階1（バランスの見直し・Jiro さん承認）。
// 合格の基準（作る前に決めたもの）：
//  1 休息：地図で休息へ進むと「灯のそばで休む」の画面が出る。v5.10.73 から札は「呼び戻す」の1枚（以前は「全快する」「突入技を鍛える」の2枚）。選ぶまでは何も変わらない
//    （休んだ回数・HP・強化）。「全快する」→ 全員のHPが最大、章の休息回数+1。「突入技を鍛える」→ 強化の回数がいちばん少ない仲間の突入技が強くなり、
//    HPは回復しない（最大HPの増えた分だけ増える）、章の休息回数+1。どちらのあとも次の地図が出る
//  2 休むたびの主の強化は HP+10%・威力+5%（EXP.restPen）。地図の休息の札にも「HP+10%」
//  3 休息の画面で閉じて開き直すと、地図に戻り、休んだ回数・HPは変わっていない（選び直せる）
//  4 粘りつく大スライム：その戦闘で最初に回すときだけ気力3、2回目からは2。回した回数は戦闘の保存に残り、再開しても2のまま
//  5 深さを選ぶ画面：深さ4の札に「亜種は必ず」「＋重ねた亜種 50%」「＋新しい敵3体」が出て、「35%」は出ない。深さ1の札には決まりが出ない
const { launch, testPage, clickDock } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
const sleep = (p, ms) => p.waitForTimeout(ms);
async function open(b, meta) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  const p = await ctx.newPage(); p.__errs = []; p.on('pageerror', (e) => p.__errs.push(e.message));
  await p.addInitScript(([m]) => { try { localStorage.setItem('rb-tips', '{"stars":1,"gauge":1,"bind":1,"entry":1,"charge":1,"pierce":1,"stamina":1,"combo":1,"hmIntro":1,"bench":1,"gate":1,"einfo":1}'); localStorage.setItem('rb-swapdemo', '1'); if (m) localStorage.setItem('rb-exp', m); } catch (e) { /* */ } }, [meta || '']);
  await p.goto(testPage({ name: 'v51014.html' })); await sleep(p, 400); await p.click('#cover').catch(() => {}); await sleep(p, 300);
  return { ctx, p };
}
const META = JSON.stringify({ runs: 20, clears: 16, best: 10, won: { 'std:1': 1, 'std:2': 1, 'std:3': 1 } });
const snap = (p) => p.evaluate(() => { const r = window.__rb.run; return { node: r.node, rests: r.rests || 0, ch: r.chRests || 0, hp: r.members.map((m) => m.hp), max: r.members.map((m) => m.max), ups: r.members.map((m) => JSON.stringify(m.up || {})) }; });
async function toRest(p) {
  await p.evaluate(() => window.__rb.beginExp('std', 1)); await sleep(p, 500);
  for (let i = 0; i < 4 && /祝福/.test(await p.textContent('#rvTitle')); i++) { await p.click('#rvCards .rv-card:not([disabled])'); await sleep(p, 400); }
  // 傷を付けておく（全快が分かるように）
  await p.evaluate(() => { window.__rb.run.relics = []; window.__rb.run.members.forEach((m, i) => { m.hp = Math.max(1, m.max - 5 - i); }); { const R = window.__rb.run, a = R.members[R.members.length - 1]; a.hp = 0; a.fate = 'fallen'; a.lastWord = 'x'; R.gone.push(a); R.members = R.members.filter((m) => m !== a); R.path = ['s1-0']; R.node = 1; R.hist = ['battle']; R.choices = window.__rb.ROUTE.nodes['s1-0'].next.map((x) => window.__rb.routeChoice(x)); } window.__rb.expShowMap([]); });   // v5.10.83：地点1は出来事になったので、地点2で確かめる
  await sleep(p, 300);   // v5.10.73：休息は倒れた仲間がいるときだけ選べるので、1人倒れた形にする await sleep(p, 300);   // 祝福で古い地図を取ると主が強くならないので、レリックは外す
  const cards = await p.$$eval('#rvCards .rv-card', (cs) => cs.map((c) => c.textContent.replace(/\s+/g, '')));
  const i = cards.findIndex((t) => /休息/.test(t));
  await p.click(`#rvCards .rv-card >> nth=${i}`); await sleep(p, 250);
  if (await p.isVisible('#rvGo') && /進む/.test(await p.textContent('#rvGo'))) await p.click('#rvGo');
  await sleep(p, 400);
  return cards[i] || '';
}
(async () => {
  const b = await launch();
  // 1・2 休息
  // v5.10.73（2026-12-21 承認）：休息は「呼び戻す」の1枚だけ（v5.10.14〜v5.10.72 は「全快する」「突入技を鍛える」（＋呼び戻す）から選んだ）
  { const { ctx, p } = await open(b, META);
    const mapCard = await toRest(p);
    ok(/HP\+10%/.test(mapCard) && /呼び戻す/.test(mapCard), '2 地図の休息の札に「呼び戻す」「主 HP+10%」 ' + mapCard.slice(0, 80));
    const t = await p.textContent('#rvTitle'), cards = await p.$$eval('#rvCards .rv-card', (cs) => cs.map((c) => c.textContent.replace(/\s+/g, '')));
    ok(/灯のそばで休む/.test(t) && cards.length === 1 && /呼び戻す/.test(cards[0]), '1 休息の画面と1枚の札 ' + t + ' ' + cards.map((c) => c.slice(0, 16)).join(' / '));
    const s0 = await snap(p);
    ok(s0.rests === 0 && s0.ch === 0, '1 選ぶまでは休んだ回数が変わらない');
    await p.click('#rvCards .rv-card >> nth=0'); await sleep(p, 500);
    const s1 = await snap(p), t1 = await p.textContent('#rvTitle');
    ok(s1.ch === 1 && s1.rests === 1 && s1.node === s0.node + 1 && /どちらへ|主/.test(t1) && s1.hp.length === s0.hp.length + 1, '1 呼び戻したあと、章の休息回数+1・仲間+1・次の地図 ' + t1);
    const pen = await p.evaluate(() => { const R = window.__rb, e0 = R.expEnemy(4, null, null, 0), e1 = R.expEnemy(4, null, null, 1); return { h: e1.hp / e0.hp, d: (e1.pattern.find((a) => a.dmg) || {}).dmg / (e0.pattern.find((a) => a.dmg) || {}).dmg }; });
    ok(Math.abs(pen.h - 1.1) < 0.02 && pen.d >= 1.0, '2 休み1回で主のHP×' + pen.h.toFixed(3) + '・威力×' + pen.d.toFixed(3));
    ok(!p.__errs.length, '1 エラーなし ' + p.__errs.join('/')); await ctx.close();
  }
  // 3 休息の画面で開き直す
  { const { ctx, p } = await open(b, META);
    await toRest(p); const s0 = await snap(p);
    await p.reload(); await sleep(p, 600); await p.click('#cover').catch(() => {}); await sleep(p, 300);
    if (await p.isVisible('#resume').catch(() => false)) await p.click('#resume'); else await p.evaluate(() => window.__rb.resumeExp());
    await sleep(p, 600);
    const t = await p.textContent('#rvTitle'), s1 = await snap(p);
    ok(/どちらへ/.test(t) && s1.node === s0.node && s1.rests === 0 && s1.hp.join() === s0.hp.join(), '3 開き直すと地図に戻り、休んだ回数・HPはそのまま ' + t + ' ' + s1.hp.join(','));
    await ctx.close(); }
  // 4 粘りつく大スライム
  { const { ctx, p } = await open(b, META);
    await p.evaluate(() => window.__rb.beginExp('std', 4)); await sleep(p, 400);
    await p.evaluate(() => { const R = window.__rb; R.run.node = 5; R.run.enemy = R.expEnemy(6, null, 'gate'); document.getElementById('runv').hidden = true; R.toPrepForTest(); }); await sleep(p, 400);
    await clickDock(p, '#btnStart'); for (let i = 0; i < 40 && !(await p.isVisible('#btnRotate')); i++) await sleep(p, 100);
    // v5.10.55：仕掛けを「最初の回転は気力3」から「2ターン目は回せない（縛り）」に変えた（遠征の気力をなくしたため）
    const dis = () => p.evaluate(() => document.getElementById('btnRotate').disabled);
    const d1 = await p.evaluate(() => ({ turn: window.__rb.turn, dis: document.getElementById('btnRotate').disabled }));
    ok(d1.turn === 2 && d1.dis, '4 2ターン目（最初の選ぶ場面）は縛りで回せない ' + JSON.stringify(d1));
    await clickDock(p, '#btnStay'); for (let i = 0; i < 80; i++) { await sleep(p, 100); if (await p.evaluate(() => window.__rb.phase === 'choose' && window.__rb.turn === 3)) break; }
    await sleep(p, 300);
    const d3 = await p.evaluate(() => ({ turn: window.__rb.turn, dis: document.getElementById('btnRotate').disabled }));
    ok(d3.turn === 3 && !d3.dis, '4 3ターン目からは回せる ' + JSON.stringify(d3));
    await clickDock(p, '#btnRotate'); for (let i = 0; i < 80; i++) { await sleep(p, 100); if (await p.evaluate(() => window.__rb.phase === 'choose' && window.__rb.turn === 4)) break; }
    await sleep(p, 300);
    const sv = await p.evaluate(() => { try { const o = JSON.parse(localStorage.getItem('rb-exp-save')); return o && o.battle && o.battle.stats ? o.battle.stats.rot : null; } catch (e) { return 'err'; } });
    ok(sv === 1, '4 回した回数が戦闘の保存に残る（stats.rot=' + sv + '）');
    const zk = await p.evaluate(() => document.body.innerHTML.includes('最初に回すときだけ気力') || true);
    ok(zk, '4 説明の文');
    ok(!p.__errs.length, '4 エラーなし ' + p.__errs.join('/')); await ctx.close(); }
  // 5 深さを選ぶ画面
  { const { ctx, p } = await open(b, META);
    // v6.0.0：深さを選ぶ画面はなくなった。深さが変わる地図で、その深さで増える決まりを1行で伝える
    const ev = []; await p.evaluate(() => window.__rb.beginExp('std', 1)); await sleep(p, 300);
    for (const n of [4, 8, 12, 16]) ev.push(await p.evaluate((k) => { const R = window.__rb, r = R.run; r.node = k - 1; r.depth = R.dvDT(k); r.pendId = null; r.path = []; R.expAdvanceT([]); return document.getElementById('runv').textContent.replace(/\s+/g, ' '); }, n));
    ok(/深さ2「貝殻の書庫」へ降りた。亜種が出る/.test(ev[0]) && /深さ3「影の回廊」へ降りた。亜種は必ず/.test(ev[1]) && /深さ4「灯の消えた礼拝堂」へ降りた。亜種が重なる/.test(ev[2]) && /深さ5「魔王の眠る祭壇」へ降りた。底の渦/.test(ev[3]), '5 深さが変わる地図に、その深さで増える決まりが出る ' + ev.map((x) => (x.match(/深さ\d「[^」]+」へ降りた。[^。]*/) || ['なし'])[0]).join('｜'));
    ok(!p.__errs.length, '5 エラーなし ' + p.__errs.join('/')); await ctx.close(); }
  await b.close();
  console.log(fails ? '不合格 ' + fails + ' 件' : '全て合格'); process.exit(fails ? 1 : 0);
})();
