// v5.10.36 段階的開示のチュートリアルと、本編の「初めて」のヒント（2026-12-10 承認の1〜28）
// 合格の基準（測る前に決めたもの）：
//  1 チュートリアルの見出し・帯は、承認した順（1〜15）に1つずつ出る。見出しは1行だけ（本文・「つぎへ」なし）、40字以内
//  2 12 までは補助列・回復列が暗く（不透明度 0.3 未満）、13 まで「回す」は出ない。「戦闘開始」は出ない。1ターン目は予告（赤い数字・頭の上の記号）を出さない
//  3 頭の上の記号の数字は、赤い数字（実際に受けるダメージ）と同じ。ためのターンは「…」
//  4 光っている所を見出しが隠さない（390・320）。見るだけの見出しと帯は時間で消えず、タップで次へ（v5.10.37）。そのタップで下の部品は動かない
//  5 本編：気力のヒントは出ない（v5.10.54 から遠征は溜め。以前は「気力」を見ていない人に「回すと●を2つ使う」）
//  6 押せない「回す」は灰色（grayscale）。縛られたときは糸の絵（::after）。結果の予告（ボタンの数字）は v5.10.40 からいつも出す
//  7 英語：新しい見出し・帯・ヒントに日本語が残らない
//  8 ページのエラーなし
const { launch, testPage, tutWalk } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
const WANT = [   // v5.10.64（2026-12-19 承認）：A 目的とクリア → B 戦闘の基本 → C キャラ紹介 → D 溜めと回す → E 溜め攻撃
  '地の底の大聖堂「環廊」を、4人の仲間で下っていく', '目指すのは、いちばん深くに眠る「最初の灯」', '道には20の地点がある。5つの場所の終わりには、強い敵（主）がいる',
  '20番目の地点の主を倒せば、遠征クリア', '戦闘で4人とも倒れたら、遠征はそこで終わり', 'この練習では、1回の戦闘の戦い方を覚える',
  '敵のHPを0にすれば、この戦闘は勝ち', '攻撃列の仲間が、敵を攻撃する', '「回さない」：並びはそのままで、1ターン進む', '敵も攻撃してくる',
  '灯の光で、敵の影が先に動く。頭の上の記号が次の行動', '記号の横の数字は、その攻撃のダメージを表す', '赤い数字が出た仲間が、そのダメージを受ける',
  'HPが0になると、その仲間は倒れる', '次のターンに大技が来る', '補助列と回復列にも仲間がいる',
  'トワ（戦士）：HPがいちばん多い（48）。前に立って攻撃を受ける役', 'サギリ（サムライ）：攻撃力も素早さもいちばん高い。でもHPは少ない（26）',
  'サギリが補助列にいると、攻撃列のトワの攻撃が+5（11→16）', 'カスガイ（騎士）：補助列にいると、攻撃列の仲間が受けるダメージを8へらす',
  'オリ（神官）：回復列にいると、毎ターン自分のHPを戻し、同じ列のほかの仲間のHPも戻す', '灯は攻撃列でいちばん熱い。だから前は戦い、補助列は助け、回復列は休む',
  '「回さない」を選ぶと、灯の熱が攻撃列の仲間に移り、溜めが1つたまる（駒の印が増える）', '戦士と騎士の溜めは3つまで。ほかの仲間は1つで満タン。回しても消えない', '「回す」：並びが1段ずつずれる。攻撃列の仲間は回復列へ',
  '回復列では、HPが戻る', '溜めを持った仲間が回って一周し、攻撃列に戻ってくると…', '戻って最初の一撃が、溜め1つにつき+50%強くなる（溜め2つなら2倍）'];
(async () => {
  const b = await launch();
  for (const [w, h] of [[390, 844], [320, 568]]) {
    const tag = w + '×' + h;
    const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(testPage()); await p.waitForTimeout(400); await p.click('#cover'); await p.waitForTimeout(300); await p.click('#beginTut'); await p.waitForTimeout(300);
    const probe = [];
    const seen = await tutWalk(p, 'end', async (pg, st) => {
      const t0 = Date.now();
      const r = await pg.evaluate(() => {
        const $ = (id) => document.getElementById(id), R = (e) => e.getBoundingClientRect();
        const op = (r) => { const e = document.querySelector('#board .slot[data-r="' + r + '"][data-c="0"]'); return e ? +getComputedStyle(e).opacity : 1; };
        const co = $('coach'), sp = $('spot'), c = R(co), s = sp.hidden ? null : R(sp);
        const inc = document.querySelector('#board .tok .inc'), it = $('tutIntent');
        return { coachOn: !co.hidden, step: $('coStep').textContent, x: $('coText').textContent, nx: !$('coNext').hidden,
          ov: s && !co.hidden ? Math.max(0, Math.min(c.bottom, s.bottom) - Math.max(c.top, s.top)) * Math.max(0, Math.min(c.right, s.right) - Math.max(c.left, s.left)) : 0,
          dark: [op(1), op(2)], rotHidden: $('btnRotate').hidden, startHidden: $('btnStart').hidden,
          incOn: !!inc && getComputedStyle(inc).visibility !== 'hidden', incN: inc ? inc.textContent.replace(/[^0-9]/g, '') : '', intent: it.hidden ? null : it.textContent.trim() };
      });
      probe.push(Object.assign({ text: st.text, kind: st.kind, t0 }, r));
    });
    const texts = seen.map((x) => x.text);
    const idx = WANT.map((t) => texts.indexOf(t));
    ok(idx.every((v, i) => v >= 0 && (i === 0 || v > idx[i - 1])), tag + ' 1 承認した順に1つずつ ' + JSON.stringify(texts.slice(0, 14)));
    const coach = probe.filter((x) => x.kind === 'coach');
    ok(coach.length && coach.every((x) => !x.step && !x.x && !x.nx && x.text.length <= 48), tag + ' 1 見出しは1行だけ（本文・つぎへ なし・48字以内。v5.10.64 のキャラ紹介の文は承認済みで最長47字） ' + JSON.stringify(coach.filter((x) => x.step || x.x || x.nx || x.text.length > 48).map((x) => x.text)));
    const before12 = probe.filter((x) => WANT.indexOf(x.text) >= 0 && WANT.indexOf(x.text) < 9);
    ok(before12.length >= 8 && before12.every((x) => x.dark[0] < 0.3 && x.dark[1] < 0.3 && x.rotHidden && x.startHidden), tag + ' 2 12 までは後ろの列が暗く「回す」「戦闘開始」が出ない ' + JSON.stringify(before12.map((x) => x.dark.map((v) => v.toFixed(2)).join('/') + (x.rotHidden ? '' : ' 回す'))));
    const p1 = probe.find((x) => x.text === WANT[6]), p8 = probe.find((x) => x.text === WANT[12]), p11 = probe.find((x) => x.text === WANT[14]), p13 = probe.find((x) => x.text === WANT[24]);   // v5.10.64：A（目的とクリア）6画面とキャラ紹介が入った分、番号がずれた
    ok(p1 && !p1.incOn && !p1.intent, tag + ' 2 1ターン目は予告を出さない ' + JSON.stringify(p1 && { inc: p1.incOn, intent: p1.intent }));
    ok(p8 && p8.incOn && p8.intent === p8.incN && !!p8.incN, tag + ' 3 頭の上の数字＝赤い数字 ' + JSON.stringify(p8 && { intent: p8.intent, inc: p8.incN }));
    ok(p11 && p11.intent === '…', tag + ' 3 ためのターンは「…」 ' + JSON.stringify(p11 && p11.intent));
    ok(p13 && !p13.rotHidden && p13.dark[0] > 0.9, tag + ' 2 13 で「回す」が出て、後ろの列が明るい ' + JSON.stringify(p13 && { rot: !p13.rotHidden, dark: p13.dark }));
    ok(coach.every((x) => x.ov === 0), tag + ' 4 光っている所を見出しが隠さない ' + JSON.stringify(coach.filter((x) => x.ov).map((x) => x.text + ' ' + Math.round(x.ov))));
    ok(await p.evaluate(() => !document.getElementById('result').hidden), tag + ' 1 最後まで進めた（結果の画面）');
    ok(!errs.length, tag + ' 8 ページのエラーなし ' + errs.join(' / '));
    await ctx.close();
  }
  // 4 タップで次へ（v5.10.37）：見るだけの見出しと帯は、時間では消えない。タップで次へ進み、そのタップで下のボタンは押されない
  { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(testPage({ bandTap: true, name: 'v51036tap.html' })); await p.waitForTimeout(400); await p.click('#cover'); await p.waitForTimeout(300); await p.click('#beginTut'); await p.waitForTimeout(1500);
    const t = () => p.evaluate(() => ({ co: document.getElementById('coach').hidden ? '' : document.getElementById('coTitle').textContent, tap: document.getElementById('coach').classList.contains('tap'), band: document.getElementById('tutBand').hidden ? '' : document.getElementById('tutBand').textContent, bt: document.getElementById('tutBand').classList.contains('tap'), ph: window.__rb.phase, mk: getComputedStyle(document.getElementById('coach'), '::after').content }));
    const a0 = await t(); await p.waitForTimeout(3500); const a1 = await t();
    ok(a0.co === WANT[0] && a1.co === WANT[0] && a1.tap && /▼/.test(a1.mk), '4 見るだけの見出しは時間で消えず、▼が出る ' + JSON.stringify([a0.co, a1.co, a1.mk]));
    await p.touchscreen.tap(195, 420); await p.waitForTimeout(500);
    const a2 = await t();
    ok(a2.co === WANT[1] && a2.ph === 'prep', '4 タップで次の見出しへ（盤をタップしても並べ替えは始まらない） ' + JSON.stringify(a2));
    let a3 = await t();   // 「回さない」で1ターン進む（押すまで待つ）。v5.10.64：その前に見るだけの見出しが続く
    for (let i = 0; i < 12 && a3.co !== WANT[8]; i++) { await p.touchscreen.tap(195, 420); await p.waitForTimeout(500); a3 = await t(); }
    ok(a3.co === WANT[8] && !a3.tap, '4 操作を待つ見出しには▼を出さない ' + JSON.stringify(a3));
    await p.click('#btnStay'); let band = null;
    for (let i = 0; i < 120 && !band; i++) { const x = await t(); if (x.band) band = x; else await p.waitForTimeout(100); }
    await p.waitForTimeout(3500); const b1 = await t();
    ok(band && band.band === WANT[9] && b1.band === WANT[9] && b1.bt, '4 帯も時間では消えず、タップ待ち ' + JSON.stringify({ band: band && band.band, after: b1.band }));
    await p.touchscreen.tap(195, 420); await p.waitForTimeout(800); const b2 = await t();
    ok(!b2.band, '4 帯はタップで消える ' + JSON.stringify(b2.band));
    ok(!errs.length, '8 タップの確かめ：ページのエラーなし ' + errs.join(' / '));
    await ctx.close(); }
  // 5・6 本編のヒント
  for (const [label, tips, used, want] of [['気力を見ていない・回したことがある', { stars: 1, einfo: 1, trinity: 1, bench: 1, combo: 1, hmIntro: 1, rel: 1, swap23: 1, cut21: 1 }, { rot: 1 }, ''], ['気力を見た人', { stars: 1, gauge: 1, einfo: 1, trinity: 1, bench: 1, combo: 1, hmIntro: 1, rel: 1 }, { rot: 1, stay: 1 }, '']]) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript(([t, u]) => { try { localStorage.setItem('rb-tips', t); localStorage.setItem('rb-used', u); localStorage.setItem('rb-swapdemo', '1'); localStorage.setItem('rb-tut', '1'); } catch (e) { /* */ } }, [JSON.stringify(tips), JSON.stringify(used)]);
    await p.goto(testPage()); await p.waitForTimeout(400); await p.click('#cover').catch(() => {}); await p.waitForTimeout(300);
    await p.evaluate(() => { const R = window.__rb; document.getElementById('runv').hidden = true; R.beginExp('std', 2); R.run.node = 1; R.run.enemy = R.expEnemy(2, null, null); document.getElementById('runv').hidden = true; R.toPrepForTest(); R.render(); });
    await p.waitForTimeout(600);
    await p.evaluate(() => { const t = document.getElementById('tipOk'); if (!document.getElementById('tip').hidden) t.click(); });
    await p.waitForTimeout(300);
    await p.click('#btnStart').catch(() => {});
    let tip = '';
    let chooseN = 0;   // 選ぶ場面に入ってから最大6秒待つ（ヒントは演出の数字が消えてから出る）
    for (let i = 0; i < 400; i++) { const st = await p.evaluate(() => ({ ph: window.__rb.phase, tip: document.getElementById('tip').hidden ? '' : document.getElementById('tipT').textContent })); if (st.tip) { tip = st.tip; break; } if (st.ph === 'choose' && ++chooseN > 60) break; await p.waitForTimeout(100); }
    ok(tip === want, '5 ' + label + '：最初の選ぶ場面のヒント「' + tip + '」（期待「' + want + '」）');
    const oc = await p.evaluate(() => { const o = document.querySelector('#btnStay .oc-b'); return o ? getComputedStyle(o).display : 'none'; });
    ok(oc !== 'none', '6 ' + label + '：結果の予告 出す（v5.10.40 からいつも出す）（' + oc + '）');
    if (!want) {   // 押せない「回す」の見た目
      const look = await p.evaluate(async () => { const R = window.__rb; const b = document.getElementById('btnRotate');   // v5.10.54：遠征は気力なし（押せなくなるのは縛りだけ）
        R.enemy.bound = true; R.render(); await new Promise((r) => setTimeout(r, 50)); const f1 = getComputedStyle(b).filter; const a = getComputedStyle(b, '::after'); return { dis: b.disabled, f1, blk: b.dataset.block, after: a.content, bg: a.backgroundImage.slice(0, 30) }; });
      ok(look.dis && /grayscale/.test(look.f1) && look.blk === 'bind' && look.after !== 'none' && /gradient/.test(look.bg), '6 押せない「回す」は灰色、縛りは糸の絵 ' + JSON.stringify(look));
    }
    ok(!errs.length, '8 ' + label + '：ページのエラーなし ' + errs.join(' / '));
    await ctx.close();
  }
  // 7 英語
  { process.env.RB_LANG = 'en';
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage();
    await p.goto(testPage()); await p.waitForTimeout(500);
    const r = await p.evaluate((list) => { const tr = window.__rbI18n.tr; return list.map((s) => [s, tr(s)]); }, WANT.concat(['敵も攻撃してくる', '補助列の仲間は、攻撃列の仲間を助ける', '攻撃列に入った瞬間に技が出る', '結果の予告', '予告の数字', '並べ替え', '速さ', '倒れた仲間', '敵の先の行動']));
    const bad = r.filter(([, e]) => /[぀-ヿ一-鿿]/.test(e));
    ok(!bad.length, '7 英語に日本語が残らない ' + JSON.stringify(bad));
    const hh = await p.evaluate(() => { const H = (s) => { const d = document.createElement('div'); d.innerHTML = s; document.body.appendChild(d); return new Promise((res) => setTimeout(() => { res(d.textContent); d.remove(); }, 60)); };
      return Promise.all(['回すと<em>●を2つ</em>使う。', '<em>●は毎ターン1つ</em>たまる。', 'ボタンに、<em>押したときの結果</em>が出る。', '減ったあとの数字が、<em>本当に受けるダメージ</em>。', '仲間をタップして、<em>入れ替え先をタップ</em>すると、並べ替えられる。', '<em>速い仲間</em>は、敵より先に動く。', 'このターンは<em>回せない</em>。', '<em>全員倒れたら</em>負け。', '敵の名前の横の<em>i</em>で、この敵の<em>先の行動</em>が見られる。'].map(H)); });
    const bad2 = hh.filter((t) => /[぀-ヿ一-鿿]/.test(t));
    ok(!bad2.length, '7 英語のヒントの本文に日本語が残らない ' + JSON.stringify(bad2.length ? bad2 : hh.slice(0, 2)));
    await ctx.close(); }
  await b.close();
  console.log(fails ? '不合格 ' + fails + ' 件' : '全て合格'); process.exit(fails ? 1 : 0);
})();
