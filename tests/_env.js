// テスト共通：Playwright と Chromium の場所、テスト用ページ（中身を見るためのフックを足したコピー）を用意する
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const PW = process.env.PLAYWRIGHT_PATH || '/home/claude/.npm-global/lib/node_modules/playwright';
const { chromium, devices } = require(PW);
const CHROME = process.env.CHROME_PATH || (fs.existsSync('/opt/pw-browsers/chromium-1194/chrome-linux/chrome') ? '/opt/pw-browsers/chromium-1194/chrome-linux/chrome' : undefined);
const OUT = path.join(__dirname, 'out');
fs.mkdirSync(OUT, { recursive: true });
// window.__rb から本番モードの状態に触れるようにしたコピー（ゲーム本体は書き換えない）
//   opt.html と opt.name を渡すと、その中身（前の版の index.html など）で別名のコピーを作る（v5.10.8：前の版の保存を作るため）
function testPage(opt) {
  let s = opt && opt.html ? opt.html : fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  s = s.replace('  function enterRun() {', "  window.__rb = { introT: () => showFoeIntro(null, false), csAdvanceT: (m, x, y, sq) => csAdvance(m, x, y, sq), csGetT: () => csGet(), get voT() { return { VO, VO_Z, VO_DIE, VO_HEAL, CAMP, html: (t) => jaWrap(voQ(t)), nm: (j) => voNm(j), line: (j, t) => jaWrap(voNm(j) + (EN ? ' ' : '') + voQ(t)), camp: () => campNext(), last: JOB_LAST, AT: VO_AT, SND, play: (j, k) => voPlay(j, k, true), buf: () => sndBuf, tips: (seen, used) => tipList(curAct(), seen || {}, used || {}), setSel: (v) => { sel = v; }, fell: (v) => { if (v != null) fellOnce = v; return fellOnce; }, check: () => tipsCheck(curAct()), key: () => tipKey, force: (k) => { hideTip(); localStorage.setItem('rb-tips', '{}'); Object.keys(tipSession).forEach((x) => { delete tipSession[x]; }); Object.keys(TIPS).forEach((x) => { if (x !== k) tipSession[x] = 1; }); tipCnt = { run: null, node: -1, n: 0, turn: -1 }; tipsCheck(curAct()); return tipKey; }, spots: (k) => tipSpots(k).length }; }, csTalkT: (j, n) => csTalk(j, n), talkPlayT: (t) => talkPlay(t, () => {}), dvJobsT: (sq) => dvJobs(sq), goT: (n) => { let c = 'start'; const pa = []; for (let i = 0; i < n; i++) { c = ROUTE.nodes[c].next[0]; pa.push(c); } run.path = pa; run.node = n; run.hist = pa.map(() => 'battle'); run.depth = dvD(n + 1); run.choices = routeChoices(); expShowMap([]); }, openEndT: (f) => openEnding(f || [], () => {}), retryShowT: (e) => retryShow(e || []), expAdvanceT: (e) => expAdvance(e), finishT: (r) => finish(r), expEndT: (c, e) => expEnd(c, e), dvDT: (n) => dvD(n), sqOpenT: () => xState(xmeta()), xTagT: () => xTag(), dbgAll: () => { document.getElementById('setDbg').value = 'ai'; dbgRun(); }, dvAllT: () => { const o = []; Object.keys(HOUSE).forEach((x) => { const q = XSQ.find((v) => dvJobs(v.id).includes(x)); dvC = { x, y: dvMate(x, q.id), sq: q.id }; [1, 2, 3, 4].forEach((d) => { DV_PAGES[d - 1].forEach((g) => o.push(dvS(g.t))); o.push(dvTalkPage(d).t, dvRestPage(d).t.replace(/^<span[^>]*>/, '')); }); Object.values(DV_ROAD).forEach((t) => o.push(dvS(t))); o.push(dvAskPage().t); ['x', 'y'].forEach((v) => { dvC.v = v; const r0 = stRep; stRep = true; endingPages(['オリ', 'トワ']).forEach((g) => o.push(g.t)); stRep = r0; }); }); return o; }, /* v6.0.0 */ form3T: (g) => form3(g), formOfT: (k) => formOf(k), formsPutT: (g) => formsPut(g), rwOfT: (id) => rwOf(id), /* v5.10.85 */ get run() { return run; }, expRestT: (c) => expRest(c), expEnterT: (c) => expEnter(c), /* v5.10.73 */ runGridT: () => runGrid(),   /* v5.10.69：休息の呼び戻しのテスト用 */ relFree, relGet, expEvent, expFillT: () => expFill(), rtInfoT: (id) => rtInfo(id), get grid() { return grid; }, get lamp() { return 0; }, set lamp(v) { /* v5.10.63：灯の試作はなくした */ }, get stayN() { return stayN; }, set stayN(v) { stayN = v; },  ROUTE, routeValidate, routeCanMove, routeCur, routeNodeId, routePick, routeChoices, routeFill, applyAge, showEnding, goTitle, beginExp, resumeExp, expSaved, expEnemy, expFill, expEnd, expAfterBattle, expReward, expShowMap, get EXP() { return EXP; }, get enemy() { return enemy; }, get cols() { return COLS; }, get turn() { return turn; }, get gauge() { return gauge; }, setGauge: (g) => { gauge = g; render(); }, render: () => render(), get bus() { return bus; }, get SET() { return SET; }, lastWordOf, get JOB_LAST() { return JOB_LAST; }, toPrepForTest: () => toPrep(false), TRI, pickTarget, targetFoe, foeWarn, foeById, foeHit, foeShare, incoming, expDmg, previewGrid, units, setTurn: (t) => { turn = t; render(); }, get phase() { return phase; }, get tgtId() { return tgtId; }, get log() { return logLines; }, get previewOn() { return previewOn; }, get combo() { return 0; }, get SFX() { return SFX; }, setCombo: (v) => { /* v5.10.63：一巡りの灯はなくした */ }, comboFull: () => false, get comboFire() { return false; }, expCard, routeChoice, actHit, expIsChief: (s) => expIsChief(s), finishForTest: (r) => finish(r), enemyCardHTML: () => enemyCardHTML(), hitColumn: (c, d, p, b) => hitColumn(c, d, p, b), finisherFX: (e) => finisherFX(e), foeEl: (f) => foeEl(f), setPhase: (x) => { phase = x; }, incoming: (g, f, e) => incoming(g, f, e), actHit: (F, a) => actHit(F, a), setTgt: (id) => { tgtId = id; }, actOf: (F) => actOf(F), foeList: () => foeList(), foeWarn: () => foeWarn(), say: (t) => say(t), openLog: (on) => openLog(on), outlook: (g, f, e) => outlook(g, f, e), fxList: (pl) => fxList(pl), get fxCur() { return fxCur; }, get fxWin() { return fxWin; }, get fxSeq() { return fxSeq; }, fxBreakdown: (u, r, c) => fxBreakdown(u, r, c), setPreview: (v) => { previewOn = v; render(); }, newMember: (id, a) => newMember(id, a) } ; window.__M = Music;\n  function enterRun() {");
  // RB_KEEP_WIN=1：遠征の途中の勝利でも、以前の勝利パネルを出す（v5.3.3）。戦闘そのものを測るテストが、勝敗をパネルで待てるように。
  //   勝利→報酬の新しい流れは tests/v533.js・expedition.js・battlesave.js などが本来の動きで確かめる
  // v5.10.85：報酬の種類が道で決まる形（3択）は RB_RW3=1 のテスト（v51085・expedition と fuzz の2回目）で確かめる。ほかのテストは4種類から1つの形（前の版で始めた遠征の続きと同じ）で流す
  if (!process.env.RB_RW3) s = s.replace('rw3: true', 'rw3: false');
  if (process.env.RB_KEEP_WIN) s = s.replace('<head>', '<head><script>window.__rbKeepWinPanel = true;</script>');
  // 言語（v5.10.30）：テストは日本語で開く（端末の言語・保存に関係なく）。RB_LANG=en で英語
  s = s.replace('<head>', '<head><script>window.__rbLang = ' + JSON.stringify(process.env.RB_LANG || 'ja') + ';</script>');
  // 説明の文（見出し・帯）は v5.10.37 からタップで次へ進む。テストは 0.9 秒で自動で進める（opt.bandTap でタップ待ちのまま開く）
  if (!(opt && opt.bandTap)) s = s.replace('<head>', '<head><script>window.__rbBandAuto = true;</script>');
  if (!(opt && opt.opening)) s = s.replace('<head>', '<head><script>window.__rbNoOpening = true;</script>');
  if (!(opt && opt.foeIntro)) s = s.replace('<head>', '<head><script>window.__rbNoFoeIntro = true;</script>');   // v5.10.65：戦闘前の敵の紹介は、それを確かめるテスト（v51065.js）だけで出す   // v5.10.40：オープニングの実演は、それを確かめるテストだけで動かす
  // 並べて流す（run-all の1段目）ときに、ほかのテストが書きかけのページを読まないよう、別名に書いてから置き換える（v5.5.6）。中身はどのテストでも同じ
  const p = path.join(OUT, opt && opt.name ? opt.name : process.env.RB_KEEP_WIN ? 'tk.html' : 't.html'), tmp = p + '.' + process.pid; fs.writeFileSync(tmp, s); fs.renameSync(tmp, p);
  try { const tj = path.join(OUT, 'tune.js'), tt = tj + '.' + process.pid; fs.copyFileSync(path.join(ROOT, 'tune.js'), tt); fs.renameSync(tt, tj); } catch (e) { /* 調整モードの道具（v5.3.4）。無ければ読まない */ }
  // 表紙の絵とボタンの板（v5.8.4）：ページは tests/out/ に書くので、img/ も横に置く（無いと背景が読めない）
  //   録音した音源（v5.10.9）の snd/ も同じように置く（読めるのは launch({ files: true }) で開いたときだけ。ほかのテストは以前の合成音のまま）
  for (const dir of ['img', 'snd']) try { const di = path.join(OUT, dir); fs.mkdirSync(di, { recursive: true }); for (const f of fs.readdirSync(path.join(ROOT, dir))) { const src = path.join(ROOT, dir, f), dst = path.join(di, f); if (!fs.existsSync(dst) || fs.statSync(dst).size !== fs.statSync(src).size) { const t = dst + '.' + process.pid; fs.copyFileSync(src, t); fs.renameSync(t, dst); } } } catch (e) { /* 絵・音が無くても他のテストは動く */ }
  return 'file://' + p;
}
const indexURL = 'file://' + path.join(ROOT, 'index.html');
// 冒頭の物語（v5.5.8）は、初めて「環廊へ」を押したときに出る。ほかのテストは「もう見た」から始める（物語は tests/v558.js が確かめる）。
//   RB_STORY=1 のときだけ、まだ見ていない状態のまま開く
const SEEN_STORY = () => { try { for (const k of ['rb-story', 'rb-ending', 'rb-story2', 'rb-firstmap']) if (!localStorage.getItem(k)) localStorage.setItem(k, '1'); if (!localStorage.getItem('rb-dive-st7')) { const o = {}; for (const v of ['x', 'y']) { o['end:' + v] = { x: 'warrior', y: 'cleric', sq: 'std', v }; for (const j of ['warrior', 'knight', 'samurai', 'archer', 'witch', 'cleric', 'monk']) o['end:' + v + ':' + j] = 1; } localStorage.setItem('rb-dive-st7', JSON.stringify(o)); } } catch (e) { /* 保存できない */ } };   // 冒頭の物語と踏破の結末は見たことにする。初回に地図を飛ばす（v5.8.7）のも済んだことにする（RB_STORY=1 なら初めての人と同じ）
/* 読み込みの最初に保存へ書く addInitScript は、同じタブでは最初の1回だけ流す（v5.5.9）。
   file:// では、すでに保存があるページの読み込みの最初に localStorage へ書くと、保存が消えることがあった（v5.5.8 の調べ）。
   テストの種まき（ヒントの既読など）は1回入れれば残るので、読み込み直しのたびに書き直さない。読み込みのたびに要る関数の定義など（保存に書かないもの）はそのまま毎回流す。
   RB_INIT_EVERY=1 で以前と同じ（毎回流す） */
let initSeq = 0;
const onceInit = (orig) => async (script, arg) => {
  if (process.env.RB_INIT_EVERY || typeof script !== 'function' || !/localStorage\.(setItem|clear|removeItem)/.test(script.toString())) return orig(script, arg);
  const k = '__rbInit' + (++initSeq);
  return orig('(() => { try { if (sessionStorage.getItem(' + JSON.stringify(k) + ')) return; sessionStorage.setItem(' + JSON.stringify(k) + ', "1"); } catch (e) { /* */ } (' + script.toString() + ')(' + (arg === undefined ? '' : JSON.stringify(arg)) + '); })()');
};
const guardPage = (p) => { p.addInitScript = onceInit(p.addInitScript.bind(p)); return p; };
const guardCtx = (c) => { c.addInitScript = onceInit(c.addInitScript.bind(c)); const cnp = c.newPage.bind(c); c.newPage = async () => guardPage(await cnp()); return c; };
// opt.files（v5.10.9）：file:// のページから snd/ の音源を読めるようにする（XMLHttpRequest が file:// を読めるように起動する）。
//   既定では読めず、ゲームは以前の合成音で鳴る（ほかのテストの音・時間の基準を変えないため）
const launch = async (opt) => {
  const b = await chromium.launch({ executablePath: CHROME, args: opt && opt.files ? ['--allow-file-access-from-files'] : [] });
  // 端末の言語（v5.10.31）：日本語の端末として開く（言語を選んでいなければ端末の言語で決まるため）。locale を渡せば、そちらを使う
  // 段階的開示（v5.8.17）：結果の画面などはタップで1段ずつ出る。ほかのテストは、すぐ全部見える・押せるように外す（読み込みのたびに入れる）。
  //   RB_PHASE_HOLD=1 のときだけ本来の動き（tests/v5816.js・v5817.js が確かめる）
  // v5.10.82：報酬は「行を押す→下のボタンで決める」の2段。ほかのテストは行を押したら決まる形で流す（2段は RB_RW2=1 の tests/v51082.js が確かめる）
  const free = async (c) => { if (!process.env.RB_RW2) await c.addInitScript(() => { window.__rbRw1 = true; }); if (!process.env.RB_PHASE_HOLD) await c.addInitScript(() => { window.__rbPhaseFree = true; }); return c; };
  { const nc0 = b.newContext.bind(b), np0 = b.newPage.bind(b); b.newContext = async (o) => guardCtx(await free(await nc0(Object.assign({ locale: 'ja-JP' }, o)))); b.newPage = async (o) => { const pg = await np0(Object.assign({ locale: 'ja-JP' }, o)); await free(pg); return guardPage(pg); }; }
  if (process.env.RB_STORY) return b;
  // ページの読み込みが終わってから書く（goto・reload のあと）。読み込みの最初（addInitScript）で書くと、file:// では
  //   すでにある保存が消えることがあった（v5.5.8 の全テストで、読み込み直しのあとの「続きから」が3〜4本で消えた）
  const patch = (p) => { for (const m of ['goto', 'reload']) { const f = p[m].bind(p); p[m] = async (...a) => { const r = await f(...a); try { await p.evaluate(SEEN_STORY); if (!process.env.RB_V6NOTE) await p.evaluate(() => localStorage.removeItem('rb-v6note'));   /* v6.0.0：「新しい遠征」のお知らせ（1回だけ）は tests/v600.js だけが確かめる */ } catch (e) { /* 閉じたページ */ } return r; }; } return p; };
  const nc = b.newContext.bind(b), np = b.newPage.bind(b);
  b.newContext = async (o) => { const c = await nc(o); const cnp = c.newPage.bind(c); c.newPage = async () => patch(await cnp()); return c; };
  b.newPage = async (o) => patch(await np(o));
  return b;
};
// v5.10.13：縦画面のヒント札は、回す・維持／戦闘開始の欄の上に出る（「わかった」を親指の位置に）。
// 案内のあいだは欄を押せないので、欄を押す前に案内を閉じる（プレイヤーと同じ手順）
async function closeTip(p) { for (let i = 0; i < 6; i++) { const on = await p.evaluate(() => { const t = document.getElementById('tip'); return !!t && !t.hidden; }); if (!on) return; await p.click('#tipOk').catch(() => {}); await p.waitForTimeout(250); } }
// 欄のボタンを押す。押す直前に次の案内が出てきたら、閉じてから押し直す
async function clickDock(p, sel) { for (let i = 0; i < 5; i++) { await closeTip(p); try { await p.click(sel, { timeout: 3000 }); return; } catch (e) { if (i === 4) throw e; } } }
// v5.10.36 のチュートリアルを、光っているボタンだけを押して進める。出た見出し（coach）・帯・ヒントを順に集める
//   until: 'free'（自由に遊べる所まで）・'end'（結果の画面まで）・見出しの文字列（その見出しが出たら止める）
//   onStep: 見出しや帯が新しく出るたびに呼ぶ（p, {kind, text}）。自由になってからは、攻撃列が危なければ回し、そうでなければ維持する
// v5.10.65：戦闘前の敵の紹介が出ていたらタップで閉じ、「戦闘開始」の文字が消えるまで待つ（手を加えないページ indexURL で開くテスト用）
async function introTap(p) {
  if (await p.evaluate(() => { const o = document.getElementById('foeIntro'); return !!o && !o.hidden; })) { await p.click('#foeIntro'); await p.waitForTimeout(1100); }
}
async function tutWalk(p, until = 'free', onStep = null, max = 1200) {
  const seen = []; let last = '';
  for (let i = 0; i < max; i++) {
    if (await p.evaluate(() => { const o = document.getElementById('foeIntro'); return !!o && !o.hidden && !o.classList.contains('auto'); })) { await p.click('#foeIntro').catch(() => {}); await p.waitForTimeout(300); continue; }   // v5.10.64：戦闘前の敵の紹介はタップで閉じる
    const st = await p.evaluate(() => {
      const $ = (id) => document.getElementById(id), off = (id) => $(id).hidden || $(id).classList.contains('tut-off');
      return { co: $('coach').hidden ? '' : $('coTitle').textContent, band: $('tutBand').hidden ? '' : $('tutBand').textContent, tip: $('tip').hidden ? '' : $('tipT').textContent,
        res: !$('result').hidden, ph: window.__rb ? window.__rb.phase : (getComputedStyle($('dock')).visibility === 'hidden' ? 'resolve' : 'choose'), s: !off('btnStay'), r: !off('btnRotate') && !$('btnRotate').disabled };
    });
    const k = st.co ? 'coach:' + st.co : st.band ? 'band:' + st.band : st.tip ? 'tip:' + st.tip : '';
    if (k && k !== last) { last = k; const kind = k.split(':')[0], text = k.slice(kind.length + 1); seen.push({ kind, text }); if (onStep) await onStep(p, { kind, text }); if (until !== 'free' && until !== 'end' && text === until) return seen; }
    if (!k) last = '';
    if (st.res) { if (until === 'end') return seen; return seen; }
    if (st.tip) { await p.click('#tipOk').catch(() => {}); await p.waitForTimeout(200); continue; }
    if ((st.co && !st.s && !st.r) || st.band) {   // タップ待ちの説明（自動で進まないページ）なら、画面をタップする
      const tapWait = await p.evaluate(() => document.getElementById('coach').classList.contains('tap') || document.getElementById('tutBand').classList.contains('tap'));
      if (tapWait) { await p.mouse.click(10, 300).catch(() => {}); await p.waitForTimeout(250); continue; }
    }
    if (st.ph === 'choose' || st.ph === 'prep') {
      if (st.s && st.r) { if (until === 'free') return seen;
        const rot = await p.evaluate(() => { const R = window.__rb; if (!R) return false; const f = R.units().filter((x) => x.r === 0), n = R.units().filter((x) => x.r === 1); return f.some((x) => x.u.hp < 13) && n.every((x) => x.u.hp >= 13); });
        await p.click(rot ? '#btnRotate' : '#btnStay').catch(() => {});
      } else if (st.s) await p.click('#btnStay').catch(() => {});
      else if (st.r) await p.click('#btnRotate').catch(() => {});
    }
    await p.waitForTimeout(150);
  }
  return seen;
}
module.exports = { introTap, chromium, devices, launch, testPage, indexURL, OUT, ROOT, closeTip, clickDock, tutWalk };
