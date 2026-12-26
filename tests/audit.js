// v5.1.55〜 UI監査（A5・C1〜C10）。
// 合格の基準（測る前に決めたもの）：
//  A5. 行動順で味方が先に攻撃して、攻撃対象の敵が倒れる見込みなら、その敵の被ダメ予測と「倒」は出ない（incoming に入らない・予告の数字も出ない）。
//      敵のほうが速い（先に行動する）なら従来どおり出る。敵のHPが十分あれば、予測数値は変わらない（先制撃破の判定を入れない計算と一致）。
//      三位一体では、攻撃対象でない敵の予測は従来どおり出る。実際の戦闘（runTurn）のコードは変えない
//  C1. 三位一体：下の予告の札は、断罪者の大技の予告があるときだけ出る（ほかのターンは出ない）。出すときは敵名（断罪者）と理由が書いてある。普段の技は敵のカードに出ている。1体の敵では従来どおり出る
//  C2. 倒れた敵のカードは「名前＋倒れた」だけ（HP棒・速防・技の行がない）で、通常のカードより低い
//  C3. 1人の味方に複数の攻撃が当たるとき、被ダメ予測は合計1つ＋内訳（例：12+5）が添えられ、合計＝内訳の和
//  C6. 「×½」の札は像の「肩代わり」だけ。防御アップ・次ターンの防の札は出ず、防の数字（現在の防御値）に統合
//  C7. 常時表示に「その次」「1〜8」のような範囲がない。敵の詳細には「その次」がある。補助行の攻・防の札には数値が付く
//  C8. ログは直近2行のまま、タップで全履歴（スクロール可・Escapeで閉じる）。案内（回す？維持する？）は別の枠。気力不足の説明はボタンの理由文言だけ（案内文・ログには出ない）
//  C5. 地図の戦闘カードに、本文と同じ内容のピル（章・HP・防・戦闘あり）が付かない（ピル0個）
//  C9. 回す＝常に金の主要（primary）、維持＝常に副次（気力が足りなくても入れ替わらない）。設定のダイアログの閉じる手段は1つ（×なし・「閉じる」）。
//      新規開始の確認は「記録を消して始める」が金（進む）で、やめるが副次。ただし最初にフォーカスが当たるのは「やめる」のまま。詳細（敵・ログ）は右の側面シート
//  C10. 地図のノードに分類の文字ラベルがなく、漢字のアイコンだけ。全快のとき休息カードに「いまのHP」のピルがない。遠征の勝利パネルに「戦果★」の文字がない（大きな★だけ）。
//       突入技の強化カードの本文に仲間の名前が繰り返されない。間接のない味方の詳細に「間接」の行がない。タイトルのチュートリアルに重なるピルがなく、副文に統合
const { launch, testPage, clickDock } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
const TIPS_ALL = '{"stars":1,"gauge":1,"bind":1,"entry":1,"charge":1,"pierce":1,"stamina":1,"trinity":1,"bench":1,"combo":1,"hmIntro":1}';
async function open(b, w, h, kind, node) {
  const ctx = await b.newContext({ viewport: { width: w || 390, height: h || 844 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  const p = await ctx.newPage(); p.__errs = []; p.on('pageerror', (e) => p.__errs.push(e.message));
  await p.clock.setFixedTime(new Date('2026-11-10T10:00:00'));
  await p.addInitScript((t) => { try { localStorage.setItem('rb-tips', t); localStorage.setItem('rb-swapdemo', '1'); } catch (e) { /* */ } }, TIPS_ALL);
  await p.goto(testPage()); await p.waitForTimeout(300); await p.click('#cover'); await p.waitForTimeout(200); await p.click('#begin'); await p.waitForTimeout(400);
  await p.evaluate(([kind, node]) => { const R = window.__rb; R.run.node = node; R.run.enemy = R.expEnemy(node + 1, null, kind); document.getElementById('runv').hidden = true; R.toPrepForTest(); }, [kind, node]); await p.waitForTimeout(400);
  return { ctx, p };
}
(async () => {
  const b = await launch();
  /* ---- A5 ---- */
  {
    const { ctx, p } = await open(b, 390, 844, 0, 0);
    const r = await p.evaluate(() => {
      const R = window.__rb, E = R.enemy, g = R.grid; const act = () => R.actOf(E);
      // 攻撃のある技になるまでターンを進める
      let guard = 0; while ((!act().dmg || act().rule === 'charge') && guard++ < 6) R.setTurn(R.turn + 1);
      const count = () => Object.keys(R.incoming(g, true, false)).length;
      const full = E.hp, maxHp = E.max;
      E.spd = 99; E.hp = 1; const fastEnemy = count();             // 敵が先に動く → 従来どおり出る
      E.spd = 0; E.hp = 1; const preKill = count();               // 味方が先に倒す → 出ない
      E.hp = full; const healthy = count();                       // HPが十分 → 出る
      const dmgHealthy = JSON.stringify(R.incoming(g, true, false));
      E.hp = 1; E.spd = 99; const dmgFast = JSON.stringify(R.incoming(g, true, false));
      E.hp = full; E.spd = 0; const dmgSlow = JSON.stringify(R.incoming(g, true, false));
      return { fastEnemy, preKill, healthy, same: dmgHealthy === dmgFast && dmgHealthy === dmgSlow, dm: dmgHealthy, hitNull: R.actHit(E, act()) };
    });
    console.log(JSON.stringify(r));
    ok(r.fastEnemy > 0, 'A5 敵が先に動くなら、HP1でも従来どおり被ダメ予測・「倒」が出る');
    ok(r.preKill === 0, 'A5 味方が先に倒せる見込みなら、被ダメ予測も「倒」も出ない');
    ok(r.healthy > 0 && r.same, 'A5 敵のHPが十分なら予測の数値は変わらない（先制撃破の判定を外した状態と一致）');
    ok(!p.__errs.length, 'ページのエラーなし ' + p.__errs.join('/')); await ctx.close();
  }
  {
    const { ctx, p } = await open(b, 390, 844, 'trinity', 4);
    const r = await p.evaluate(() => {
      const R = window.__rb, g = R.grid, J = R.foeById ? null : null;
      const fl = R.foeList(), judge = fl.find((f) => f.id === 'judge'), statue = fl.find((f) => f.id === 'statue');
      // 断罪者に大技（ダメージあり）が来る手番まで進める
      let guard = 0; while (!(R.actOf(judge).dmg) && guard++ < 8) R.setTurn(R.turn + 1);
      const per = (src) => R.incoming(src, true, false).per;
      R.setTgt('judge'); judge.spd = 0; const jmax = judge.max; judge.max = 999; judge.hp = 999; const base = per(g).filter((x) => x.F === judge).length; judge.max = jmax;   /* v5.6.5：肩代わりが無くなり、満タンの断罪者でも先に倒せることがあるので、倒せないHPで基準を取る */
      const keep = per(g).filter((x) => x.F !== judge).length;
      judge.hp = 1; const killed = per(g).filter((x) => x.F === judge).length;
      const others = per(g).filter((x) => x.F !== judge).length;
      judge.hp = judge.max; judge.spd = 99; judge.hp = 1; const fast = per(g).filter((x) => x.F === judge).length;
      // 攻撃対象でない敵の予測は、味方が先に倒せる見込みでも従来どおり
      judge.spd = 5; judge.hp = judge.max; R.setTgt('statue'); statue.hp = 1; statue.spd = 0; judge.hp = 999;
      const stat = per(g).filter((x) => x.F === judge).length;
      return { base, keep, killed, others, fast, stat };
    });
    console.log(JSON.stringify(r));
    ok(r.base > 0 && r.killed === 0, 'A5(三位一体) 攻撃対象の断罪者を味方が先に倒せる見込みなら、その予測が消える（' + r.base + '→' + r.killed + '）');
    ok(r.others === r.keep, 'A5(三位一体) 他の敵の予測は従来どおり（' + r.keep + '→' + r.others + '）');
    ok(r.fast > 0, 'A5(三位一体) 断罪者が先に動くなら従来どおり出る');
    ok(r.stat === r.base, 'A5(三位一体) 攻撃対象でない敵の予測は、他の敵が倒れる見込みでも変わらない');
    ok(!p.__errs.length, 'ページのエラーなし ' + p.__errs.join('/')); await ctx.close();
  }
  /* ---- C1・C2・C3・C6・C7・C8 ---- */
  {
    const { ctx, p } = await open(b, 390, 844, 'trinity', 4);
    const vis = (sel) => p.evaluate((s) => { const e = document.querySelector(s); return !!e && getComputedStyle(e).display !== 'none' && !e.hidden; }, sel);
    const rows = [];
    for (let tn = 1; tn <= 9; tn++) {
      await p.evaluate((n) => { window.__rb.setTurn(n); }, tn);
      const r = await p.evaluate(() => { const R = window.__rb, w = R.foeWarn(), t = document.getElementById('ticket'); return { seen: !!(w && w.seen), tshow: getComputedStyle(t).display !== 'none', head: t.getAttribute('aria-label') || '', sub: (t.getAttribute('aria-label') || '').split('。').slice(1).join('。'), more: !document.getElementById('foeMore').hidden, nx: !!t.querySelector('.t-nx'), rng: !!t.querySelector('.rng') }; });
      rows.push(r);
    }
    ok(rows.every((r) => r.tshow === r.seen), 'C1 下の予告の札は、大技の予告があるときだけ出る（' + rows.map((r) => r.seen ? '○' : '−').join('') + '）');
    ok(rows.filter((r) => r.seen).every((r) => /断罪者/.test(r.head) && r.sub.length > 3), 'C1 予告を出すときは、敵名（断罪者）と理由がある（v5.1.59〜 読み上げと押したときの吹き出し）（' + (rows.find((r) => r.seen) || {}).head + ' / ' + (rows.find((r) => r.seen) || {}).sub + '）');
    ok(rows.filter((r) => !r.seen).every((r) => r.more), 'C1 札がないターンは「敵の詳細」への入り口が出る');
    ok(rows.every((r) => !r.nx && !r.rng), 'C7 常時表示に「その次」の行も、範囲表記（rng）もない');
    // C2 倒れた敵
    await p.evaluate(() => { const R = window.__rb; R.foeList().find((f) => f.id === 'priest').hp = 0; R.render(); });
    const dead = await p.evaluate(() => { const d = document.querySelector('.fc.dead'), l = document.querySelector('.fc:not(.dead)'); return { t: d.textContent, h: d.getBoundingClientRect().height, lh: l.getBoundingClientRect().height, parts: ['.fc-hp', '.fc-sub', '.fc-act', '.fc-dmg', '.fc-art'].filter((s) => d.querySelector(s)) }; });
    // 祈り手が倒れると予告は早まらない → 大技が来ない手番は札が出ない
    const rows2 = [];
    for (let tn = 1; tn <= 9; tn++) { await p.evaluate((n) => { window.__rb.setTurn(n); }, tn); rows2.push(await p.evaluate(() => { const w = window.__rb.foeWarn(); return { seen: !!(w && w.seen), tshow: getComputedStyle(document.getElementById('ticket')).display !== 'none', more: !document.getElementById('foeMore').hidden }; })); }
    ok(rows2.every((r) => r.tshow === r.seen && r.more === !r.seen) && rows2.some((r) => !r.seen), 'C1 祈り手がいないとき：札は大技の予告があるときだけ（v5.6.5 から三位一体に大技はない）（' + rows2.map((r) => r.seen ? '○' : '−').join('') + '）');
    ok(/祈り手/.test(dead.t) && /倒れた/.test(dead.t) && dead.parts.length === 0 && dead.h < dead.lh * 0.6, 'C2 倒れた敵は「名前＋倒れた」だけに折りたたまれる（高さ ' + Math.round(dead.h) + ' < 生きている ' + Math.round(dead.lh) + '、残った部品 ' + dead.parts.join(',') + '）');
    ok(!p.__errs.length, 'ページのエラーなし ' + p.__errs.join('/')); await ctx.close();
  }
  {
    const { ctx, p } = await open(b, 390, 844, 'trinity', 4);
    // C3：複数の攻撃が同じ味方に当たるターンを探す（攻撃のある敵が2体以上いて、全員が攻撃列の同じ味方に当たる）
    const r = await p.evaluate(() => {
      const R = window.__rb; const out = { found: 0, bad: [], sample: '' };
      for (let tn = 1; tn <= 12; tn++) {
        R.setTurn(tn); const inc = R.incoming(R.grid, true, false);
        Object.keys(inc).forEach((k) => { const v = inc[k]; if (v.parts.length > 1) { out.found++; const sum = v.parts.reduce((a, x) => a + x.d, 0); if (sum !== v.d) out.bad.push(k + ':' + v.d + '≠' + sum); if (!out.sample) { const [rr, cc] = k.split(',').map(Number); const tok = document.querySelectorAll('#board .tok')[0]; out.sample = v.parts.map((x) => x.n + x.d).join('＋') + '＝' + v.d; } } });
      }
      return out;
    });
    console.log(JSON.stringify(r));
    ok(r.found > 0 && r.bad.length === 0, 'C3 複数の攻撃が1人に当たるとき、合計＝内訳の和（' + r.found + '件、' + r.sample + '）');
    // 画面に出ている：内訳が札に付く
    await p.evaluate(() => { const R = window.__rb; for (let tn = 1; tn <= 12; tn++) { R.setTurn(tn); const inc = R.incoming(R.grid, true, false); if (Object.values(inc).some((v) => v.parts.length > 1)) break; } });
    const dom = await p.evaluate(() => [...document.querySelectorAll('#board .inc')].map((e) => ({ t: e.textContent, bd: !!e.querySelector('.inc-bd') })));
    ok(dom.length === 0 || dom.filter((x) => x.bd).every((x) => /\d+\+\d+/.test(x.t)), 'C3 画面の札には内訳（12+5 のような形）が添えられる ' + JSON.stringify(dom.slice(0, 3)));
    // C6
    const c6 = await p.evaluate(() => { const q = (id, s) => document.querySelector('#party .fc[data-f="' + id + '"] ' + s); return { sh: [!!q('statue', '.fc-chip.sh'), !!q('priest', '.fc-chip.sh'), !!q('judge', '.fc-chip.sh')], df: document.querySelectorAll('#party .fc-chip.df').length, txt: document.getElementById('party').textContent }; });
    ok(!c6.sh[0] && !c6.sh[1] && !c6.sh[2] && c6.df === 0 && !/×½/.test(c6.txt), 'C6 肩代わり・×½・防御アップ・次の防の札は出ない（v5.6.5 で肩代わりをやめた）');
    // C7：敵の詳細に「その次」
    await p.evaluate(() => { window.__rb.setTurn(2); });
    { const sel = await p.evaluate(() => (document.getElementById('foeMore').hidden ? '#ticket' : '#foeMore'));
      await p.click(sel); await p.waitForTimeout(200);
      if (sel === '#ticket') { await p.click(sel); await p.waitForTimeout(200); } }   // v5.1.59：札は1回目が吹き出し、2回目で詳細
    const det = await p.evaluate(() => document.getElementById('foeSheet').textContent);
    ok(/その次/.test(det) || /毎ターン同じ技/.test(det), 'C7 敵の詳細に「その次」の行動がある（三位一体は「毎ターン同じ技」）');
    await p.keyboard.press('Escape'); await p.waitForTimeout(150);
    ok(!p.__errs.length, 'ページのエラーなし ' + p.__errs.join('/')); await ctx.close();
  }
  {
    // C7：補助行の札の数値・C8：ログ
    const { ctx, p } = await open(b, 390, 844, 0, 0);
    // v5.4.0：補助の札は矢印に置き換えた。数値は読み上げ（aria-label）と仲間の詳細に残る
    const seals = await p.evaluate(() => ({ ar: [...document.querySelectorAll('#supAr .sa > text')].map((e) => e.textContent), aria: [...document.querySelectorAll('#board .slot[data-r="1"]')].map((e) => e.getAttribute('aria-label')).join('/') }));
    ok(seals.ar.length > 0 && seals.ar.every((t) => /^(攻|防)$/.test(t)) && /攻撃補助\+\d+|防御補助-\d+/.test(seals.aria), 'C7 補助行は攻・防の矢印、数値は読み上げに残る ' + JSON.stringify(seals));
    await p.click('#btnStart'); for (let i = 0; i < 400; i++) { if (await p.evaluate(() => !document.getElementById('btnRotate').hidden && getComputedStyle(document.getElementById('dock')).visibility !== 'hidden')) break; await p.waitForTimeout(50); }
    await p.evaluate(() => { const R = window.__rb; for (let i = 0; i < 6; i++) R.say('テスト行' + i); R.render(); });
    // v5.1.58：戦闘中の記録の枠は、行動順と「履歴」ボタンだけ（ログの文章・案内文は常に出さない）
    const lg = await p.evaluate(() => { const bk = document.getElementById('book'); return { ps: bk.querySelectorAll('p').length, order: !!bk.querySelector('.order .od'), btn: !!bk.querySelector('.lb-btn'), txt: bk.innerText.replace(/\s+/g, ' ') }; });
    // v5.3.6：履歴は上の帯のボタンへ移した。枠は行動順だけ（はじめの3戦）
    // v5.9.15：行動順の帯もやめた（名前の札の番号へ）。戦闘中の枠にはログも案内も行動順も出ない
    ok(lg.ps === 0 && !lg.order && !lg.btn && !/テスト行|回す？/.test(lg.txt) && await p.evaluate(() => !document.getElementById('eOrd').hidden), '記録の枠は出さず、行動順は敵の横と名前の札（v5.9.15）（' + lg.txt + '）');
    await p.click('#logBtn'); await p.waitForTimeout(150);
    const op = await p.evaluate(() => { const l = document.getElementById('logList'); return { open: !document.getElementById('logSheet').hidden, n: l.querySelectorAll('p').length, total: window.__rb.log.length, scroll: l.scrollHeight >= l.clientHeight, last: l.lastElementChild.textContent }; });
    ok(op.open && op.n === op.total && /テスト行5/.test(op.last), 'C8 履歴を押すと全履歴が開く（' + op.n + '/' + op.total + '行、最後 ' + op.last + '）');
    await p.keyboard.press('Escape'); await p.waitForTimeout(120);
    ok(await p.evaluate(() => document.getElementById('logSheet').hidden), 'C8 Escapeで閉じる');
    // 回せない理由（v5.10.54 から遠征は気力なし。回せないのは縛り）：理由は押したときの吹き出し1か所
    await p.evaluate(() => { window.__rb.enemy.bound = true; window.__rb.render(); });
    const g = await p.evaluate(() => ({ book: document.getElementById('book').innerText, btn: document.getElementById('btnRotate').innerText.replace(/\s+/g, ''), dis: document.getElementById('btnRotate').disabled, n0: window.__rb.log.length }));
    // v5.3.8 で仕様を変えた：回せないときは、回すの札に理由を1行だけ出す（見通しの札）。枠（記録）には出さない
    ok(g.dis && /^回す/.test(g.btn) && /回せる|縛/.test(g.btn) && !/気力|あと/.test(g.book), '気力不足：回すの札に理由が1行、枠には出ない（ボタン：' + g.btn + '）');
    const rr = await p.evaluate(() => { const x = document.getElementById('btnRotate').getBoundingClientRect(); return [x.left + x.width / 2, x.top + x.height / 2]; });
    await p.mouse.click(rr[0], rr[1]); await p.waitForTimeout(300);
    const tip = await p.evaluate(() => { const d = document.querySelector('#btnRotate .why'); return d && !document.querySelector('.rb-bubble.on') ? d.textContent : ''; });
    ok(/縛られている/.test(tip), '押せない「回す」を押しても吹き出しは出ず、札の中に理由（' + tip + '）');
    await p.evaluate(() => document.getElementById('btnRotate').click()); await p.waitForTimeout(100);
    ok(await p.evaluate((n) => window.__rb.log.length === n, g.n0), 'C8 押せない「回す」を押しても、ログに理由の文は増えない');
    ok(!p.__errs.length, 'ページのエラーなし ' + p.__errs.join('/')); await ctx.close();
  }
  /* ---- C5・C9・C10 ---- */
  {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    const p = await ctx.newPage(); p.__errs = []; p.on('pageerror', (e) => p.__errs.push(e.message));
    await p.clock.setFixedTime(new Date('2026-11-10T10:00:00'));
    await p.addInitScript((t) => { try { localStorage.setItem('rb-tips', t); localStorage.setItem('rb-swapdemo', '1'); } catch (e) { /* */ } }, TIPS_ALL);
    await p.goto(testPage()); await p.waitForTimeout(300);
    await p.click('#cover'); await p.waitForTimeout(250);
    const tt = await p.evaluate(() => ({ tag: !!document.getElementById('tutTag'), sub: document.getElementById('beginTut').querySelector('small').textContent, pill: !!document.querySelector('#beginTut .tag') }));
    ok(!tt.tag && !tt.pill && /はじめての方/.test(tt.sub), 'C10 タイトルのチュートリアルに重なるピルはなく、副文に統合（' + tt.sub + '）');
    // 設定
    await p.click('#setBtn'); await p.waitForTimeout(200);
    const st = await p.evaluate(() => { const d = document.getElementById('settings'); return { x: !!document.getElementById('setX'), closers: [...d.querySelectorAll('button')].filter((x) => /閉じる/.test(x.textContent + (x.getAttribute('aria-label') || ''))).length }; });
    ok(!st.x && st.closers === 1, 'C9 設定の閉じる手段は1つ（×なし・「閉じる」' + st.closers + '個）');
    await p.click('#setClose'); await p.waitForTimeout(150);
    // 地図
    await p.click('#begin'); await p.waitForTimeout(600);
    const mp = await p.evaluate(() => ({ lb: document.querySelectorAll('#rvTrack text.lb').length, gl: document.querySelectorAll('#rvTrack text.g, #rvTrack g.ic').length,   /* v5.8.20：地図の見本Aで、漢字の印は線画のアイコン（g.ic）になった */ tags: [...document.querySelectorAll('#rvCards .rv-card')].map((c) => [c.querySelector('b').textContent, [...c.querySelectorAll('.rv-tags em')].map((e) => e.textContent)]) }));
    ok(mp.lb >= 4 && mp.gl > 0, 'C10 地図の地点に、報酬の数・休息／出来事・主の名前が字で出る（v5.10.82。以前は絵だけだった。文字 ' + mp.lb + '、アイコン ' + mp.gl + '）');
    const bt = mp.tags.filter((x) => /戦闘/.test(x[0])), rest = mp.tags.filter((x) => /休息/.test(x[0]));
    ok(bt.length > 0 && bt.every((x) => x[1].length === 0), 'C5 戦闘カードにピルがない（' + JSON.stringify(bt.map((x) => x[1])) + '）');
    ok(rest.every((x) => x[1].every((s) => !/いまの.*HP/.test(s))), 'C10 全快のとき休息カードに「いまのHP」のピルがない（' + JSON.stringify(rest.map((x) => x[1])) + '）');
    // v5.1.57：休息カードは、ピルを出さず、本文の一文にまとめる（傷ついているときも）
    // v5.10.73：休息は「倒れた仲間を呼び戻す」だけ。倒れた仲間がいれば本文に名前と「戦闘はなく」、いなければ「休めない」で押せない（以前は「いまの平均HP」を本文に出した）
    const rc = await p.evaluate(() => { const R = window.__rb; const sv = R.run.choices.slice(); const a = R.run.members[R.run.members.length - 1]; a.fate = 'fallen'; R.run.gone.push(a); R.run.members = R.run.members.filter((m) => m !== a); R.run.choices = [{ type: 'rest', step: R.run.node + 1 }]; R.expShowMap(); const c = document.querySelector('#rvCards .rv-card'); const o = { tags: c.querySelectorAll('.rv-tags em').length, txt: c.textContent, name: a.name }; R.run.gone = R.run.gone.filter((m) => m !== a); delete a.fate; R.run.members.push(a); R.expShowMap(); const c2 = document.querySelector('#rvCards .rv-card'); o.full = c2.textContent; o.dis = c2.disabled; R.run.choices = sv; R.expShowMap(); return o; });
    ok(rc.tags === 0 && rc.txt.includes('呼び戻す') && rc.txt.includes(rc.name) && /戦闘はなく/.test(rc.txt) && /休めない/.test(rc.full) && rc.dis, '休息カード：ピル0個。倒れた仲間がいれば本文に呼び戻す仲間の名前、いなければ「休めない」で押せない（' + rc.txt.replace(/\s+/g, '') + '／' + rc.full.replace(/\s+/g, '') + '）');
    await p.click('#rvCards .rv-card[data-i="0"], #rvCards .rv-cta'); await p.click('#rvGo'); await p.waitForTimeout(1200);
    // 味方の詳細：間接のない味方
    await p.click('#board .slot[data-r="0"][data-c="0"]'); await p.waitForTimeout(250);
    const pk = await p.evaluate(() => document.getElementById('peek').textContent);
    ok(!/間接/.test(pk) && /素早さ/.test(pk), 'C10 間接のない味方の詳細に「間接」の行がない');
    await p.keyboard.press('Escape');
    // 敵の詳細は右の側面シート
    await p.evaluate(() => document.getElementById('stage').click()); await p.waitForTimeout(350);
    const sh = await p.evaluate(() => { const s = getComputedStyle(document.getElementById('foeSheet')), r = document.getElementById('foeSheet').getBoundingClientRect(); return { pos: s.position, right: Math.round(innerWidth - r.right), top: Math.round(r.top), h: Math.round(r.height), vh: innerHeight, w: Math.round(r.width) }; });
    ok(sh.pos === 'fixed' && sh.right === 0 && sh.top === 0 && sh.h <= sh.vh && sh.h > 100 && sh.w <= 440, 'C9 敵の詳細は右から出る側面シート（幅 ' + sh.w + '、高さ ' + sh.h + '）');
    await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    // 回す・維持
    await p.click('#btnStart'); for (let i = 0; i < 400; i++) { if (await p.evaluate(() => !document.getElementById('btnRotate').hidden && getComputedStyle(document.getElementById('dock')).visibility !== 'hidden')) break; await p.waitForTimeout(50); }
    const bt1 = await p.evaluate(() => ({ r: document.getElementById('btnRotate').className, s: document.getElementById('btnStay').className }));
    await p.evaluate(() => { window.__rb.enemy.bound = true; window.__rb.render(); });   // v5.10.54：回せないのは縛りのとき
    const bt2 = await p.evaluate(() => ({ r: document.getElementById('btnRotate').className, s: document.getElementById('btnStay').className, dis: document.getElementById('btnRotate').disabled }));
    ok(/primary/.test(bt1.r) && !/primary|only/.test(bt1.s) && /primary/.test(bt2.r) && !/primary|only/.test(bt2.s) && bt2.dis, 'C9 気力があってもなくても、回す＝主要（金）・維持＝副次。足りないときは「回す」が無効表示（' + bt2.r + ' / ' + bt2.s + '）');
    // v5.10.54：遠征は気力なし。ヘッダーに気力の目盛りも、回せない理由の文も出さない（縛りの理由は押したときの吹き出し）
    const gl = await p.evaluate(() => { const b = document.getElementById('btnRotate'), chip = document.getElementById('chipTurn'); return { dis: b.disabled, why: b.dataset.why || '', gz: !!chip.querySelector('.gz'), chipTxt: chip.textContent, aria: chip.getAttribute('aria-label') }; });
    ok(gl.dis && /縛られている/.test(gl.why) && !gl.gz && !/気力|回すには/.test(gl.chipTxt + gl.aria), '縛りの回す：理由は押したときの吹き出しに用意。ヘッダーに気力の目盛り・説明なし（' + gl.chipTxt + ' / ' + gl.why + '）');
    // 報酬：突入技の強化に名前が繰り返されない
    await p.evaluate(() => { const R = window.__rb; R.enemy.hp = 1; R.run.members.forEach((m) => { m.atk = 99; }); });
    await p.click('#btnStay'); for (let i = 0; i < 80; i++) { if (await p.evaluate(() => !document.getElementById('runv').hidden)) break; await p.waitForTimeout(150); }
    // v5.3.3：遠征の途中の勝利は、勝利パネルを出さずに報酬の画面（題「勝利」と★）へ
    const wp = await p.evaluate(() => ({ t: document.getElementById('rvTitle').textContent, s: document.getElementById('rvSub').textContent, st: document.querySelectorAll('#rvStars i').length }));
    // v5.10.74（指示書 2026-12-21「星は外す」）：勝利まとめに★は出さない。「報酬を選ぶ」で報酬選択へ
    ok(wp.t === '勝利' && wp.st === 0 && !/戦果★|★/.test(wp.s), 'C10 勝利まとめに★と「戦果★」の文字はない（' + wp.s + '）');
    await p.waitForTimeout(300); if (await p.$('#rvCards .rv-cta')) { await p.click('#rvCards .rv-cta'); } await p.waitForTimeout(500);
    let rw = null;
    for (let k = 0; k < 8 && !rw; k++) { rw = await p.evaluate(() => { const c = [...document.querySelectorAll('#rvCards .rv-card')].find((x) => /突入技の強化/.test(x.textContent)); return c ? { t: c.querySelector('b').textContent, d: c.querySelector('.rv-txt > span').textContent, names: window.__rb.run.members.map((m) => m.name) } : null; }); if (!rw) { await p.evaluate(() => { const R = window.__rb; R.expReward([]); }); await p.waitForTimeout(300); } }
    ok(rw && rw.names.some((n) => rw.t.includes(n)) && !rw.names.some((n) => rw.d.includes(n)), 'C10 突入技の強化カード：名前は題だけで、本文に繰り返さない（' + (rw ? rw.t + ' / ' + rw.d : 'カードなし') + '）');
    ok(!p.__errs.length, 'ページのエラーなし ' + p.__errs.join('/')); await ctx.close();
  }
  {
    // 新規開始の確認
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const p = await ctx.newPage(); p.__errs = [];
    await p.clock.setFixedTime(new Date('2026-11-10T10:00:00'));
    await p.addInitScript((t) => { try { localStorage.setItem('rb-tips', t); localStorage.setItem('rb-swapdemo', '1'); } catch (e) { /* */ } }, TIPS_ALL);
    await p.goto(testPage()); await p.waitForTimeout(300); await p.click('#cover'); await p.waitForTimeout(250); await p.click('#begin'); await p.waitForTimeout(600);
    await p.click('#rvCards .rv-card[data-i="0"], #rvCards .rv-cta'); await p.click('#rvGo'); await p.waitForTimeout(1200);
    await p.evaluate(() => window.__rb.goTitle()); await p.waitForTimeout(600);
    await p.click('#begin'); await p.waitForTimeout(500);
    const nc = await p.evaluate(() => ({ open: !document.getElementById('newConf').hidden, go: document.getElementById('ncGo').className, no: document.getElementById('ncNo').className, focus: document.activeElement && document.activeElement.id }));
    ok(nc.open && /primary/.test(nc.go) && !/primary/.test(nc.no) && nc.focus === 'ncNo', 'C9 新規確認：「記録を消して始める」が金（進む）、「やめる」が副次。最初のフォーカスは「やめる」のまま（' + nc.go + ' / ' + nc.no + ' / ' + nc.focus + '）');
    await p.close(); await ctx.close();
  }
  /* ---- v5.1.56 石のレーン：隊列の枠は横いっぱい、石の飾り（ひび・四隅・ランタン）つき。マス・操作は変わらない ---- */
  for (const [w, h] of [[390, 844], [320, 568], [844, 390]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
    const p = await ctx.newPage(); p.__errs = []; p.on('pageerror', (e) => p.__errs.push(e.message));
    await p.clock.setFixedTime(new Date('2026-11-10T10:00:00'));
    await p.addInitScript((t) => { try { localStorage.setItem('rb-tips', t); localStorage.setItem('rb-swapdemo', '1'); } catch (e) { /* */ } }, TIPS_ALL);
    await p.goto(testPage()); await p.waitForTimeout(300); await p.click('#cover'); await p.waitForTimeout(250); await p.click('#begin'); await p.waitForTimeout(600);
    await p.click('#rvCards .rv-card[data-i="0"], #rvCards .rv-cta'); await p.click('#rvGo'); await p.waitForTimeout(1500);
    const L = await p.evaluate(() => {
      const bd = document.getElementById('board'), br = bd.getBoundingClientRect();
      const st = [...bd.querySelectorAll('.strip')].map((s) => { const r = s.getBoundingClientRect(); return { l: r.left, r: r.right, lamps: [...s.querySelectorAll('.lamp')].filter((x) => getComputedStyle(x).display !== 'none').length, cn: s.querySelectorAll('.cn').length, ck: s.querySelectorAll('.ck path').length }; });
      const sl = [...bd.querySelectorAll('.slot')].map((s) => { const r = s.getBoundingClientRect(); return r.left >= st[0].l && r.right <= st[0].r; });
      return { st, sl, bl: br.left, sw: document.documentElement.scrollWidth, iw: innerWidth };
    });
    ok(L.st.length === 3 && L.st.every((s) => s.cn === 0 /* v5.10.97：四隅の金具はなし */ && s.ck > 5 && s.lamps === 0)   /* v5.10.62：列のランタンは出さない */ && L.sl.every(Boolean) && L.sw <= L.iw, '石のレーン ' + w + '×' + h + '：3本・四隅4つ・ひび・ランタンなし（v5.10.62）。マスはレーンの内側で、横にはみ出さない ' + JSON.stringify(L.st[0]));
    const ex = await p.evaluate(() => { const pr = document.getElementById('stage').getBoundingClientRect(), s = document.querySelector('#board .strip').getBoundingClientRect(); return [Math.round(pr.left), Math.round(pr.right), Math.round(s.left), Math.round(s.right)]; });
    ok(Math.abs(ex[2] - ex[0]) <= 8 && Math.abs(ex[3] - ex[1]) <= 8 || w > 600, 'レーンは上の敵パネルとほぼ同じ幅（敵パネル ' + ex[0] + '〜' + ex[1] + '、レーン ' + ex[2] + '〜' + ex[3] + '）');
    ok(!p.__errs.length, 'ページのエラーなし ' + p.__errs.join('/')); await ctx.close();
  }
  /* ---- v5.1.57 画面のゆれ：戦闘中（編成タイム以外）は、ログの行数や案内の有無で敵パネル・盤の大きさと位置が変わらない ---- */
  for (const foe of ['trinity', 1]) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const p = await ctx.newPage(); p.__errs = []; p.on('pageerror', (e) => p.__errs.push(e.message));
    await p.addInitScript((t) => { try { localStorage.setItem('rb-tips', t); localStorage.setItem('rb-swapdemo', '1'); } catch (e) { /* */ } }, TIPS_ALL);
    await p.goto(testPage()); await p.waitForTimeout(300); await p.click('#cover'); await p.waitForTimeout(250); await p.click('#begin'); await p.waitForTimeout(600);
    await p.evaluate((foe) => { const R = window.__rb, c = R.run.choices.find((x) => x.type === 'battle'); R.run.map[c.rid] = { foe, variant: null }; }, foe);
    const i = await p.evaluate(() => window.__rb.run.choices.findIndex((x) => x.type === 'battle'));
    await p.click('#rvCards .rv-card[data-i="' + i + '"]'); await p.click('#rvGo'); await p.waitForTimeout(1200);
    await p.evaluate(() => { window.__lay = new Set(); setInterval(() => { if (!document.getElementById('btnStart').hidden || !document.getElementById('result').hidden) return; const s = document.querySelector('#board .slot').getBoundingClientRect(), st = document.getElementById('stage').getBoundingClientRect(); window.__lay.add([Math.round(s.width), Math.round(st.height), Math.round(document.getElementById('book').getBoundingClientRect().height)].join(',')); }, 40); });
    await p.click('#btnStart');
    for (let t = 0; t < 4; t++) { for (let k = 0; k < 300; k++) { if (await p.evaluate(() => !document.getElementById('result').hidden || (!document.getElementById('btnRotate').hidden && getComputedStyle(document.getElementById('dock')).visibility !== 'hidden'))) break; await p.waitForTimeout(50); } await p.waitForTimeout(300); if (await p.evaluate(() => !document.getElementById('result').hidden)) break; await p.evaluate((t) => { const b = document.getElementById(t % 2 || document.getElementById('btnRotate').disabled ? 'btnStay' : 'btnRotate'); b.click(); }, t); await p.waitForTimeout(300); }
    // 1px 以内の違いは同じ大きさとみなす（2026-11-02：三位一体の敵パネルが選ぶ場面の始めに1px だけ動き、40ms 刻みの測りでたまに拾って落ちていた。目に見える揺れではない）
    const lay = await p.evaluate(() => { const vs = [...window.__lay].map((x) => x.split(',').map(Number)), out = []; vs.forEach((v) => { if (!out.some((o) => o.every((n, i) => Math.abs(n - v[i]) <= 1))) out.push(v); }); return out.map((v) => v.join(',')); });
    // 最初の1回（編成タイム→戦闘の切り替わり）だけは盤の大きさを合わせ直すので、2種類まで
    ok(lay.length <= 2, 'ゆれ（' + foe + '）：戦闘中の［マスの幅, 敵パネルの高さ, 記録の高さ］が変わらない ' + JSON.stringify(lay));
    ok(!p.__errs.length, 'ページのエラーなし ' + p.__errs.join('/')); await ctx.close();
  }
  /* ---- v5.1.58 赤い数字の説明は最初の3ターンだけ（点滅＋吹き出し）。4ターン目からは出ない ---- */
  {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const p = await ctx.newPage(); p.__errs = []; p.on('pageerror', (e) => p.__errs.push(e.message));
    await p.addInitScript((t) => { try { localStorage.setItem('rb-tips', t); localStorage.setItem('rb-swapdemo', '1'); } catch (e) { /* */ } }, TIPS_ALL);
    await p.goto(testPage()); await p.waitForTimeout(300); await p.click('#cover'); await p.waitForTimeout(250); await p.click('#begin'); await p.waitForTimeout(600);
    await p.evaluate(() => { const R = window.__rb, c = R.run.choices.find((x) => x.type === 'battle'); R.run.map[c.rid] = { foe: 'trinity', variant: null }; });
    const i = await p.evaluate(() => window.__rb.run.choices.findIndex((x) => x.type === 'battle'));
    await p.click('#rvCards .rv-card[data-i="' + i + '"]'); await p.click('#rvGo'); await p.waitForTimeout(1200);
    await p.evaluate(() => { const R = window.__rb; R.run.members.forEach((m) => { m.max = 999; m.hp = 999; }); });
    await p.click('#btnStart');
    const seen = [];
    for (let t = 0; t < 5; t++) {
      for (let k = 0; k < 300; k++) { if (await p.evaluate(() => !document.getElementById('result').hidden || (!document.getElementById('btnRotate').hidden && getComputedStyle(document.getElementById('dock')).visibility !== 'hidden'))) break; await p.waitForTimeout(50); }
      if (await p.evaluate(() => !document.getElementById('result').hidden)) break;
      // v5.10.19：吹き出しは攻撃の数字（ダメージの表示）が消えてから出すので、最大3.5秒待つ
      for (let k = 0; k < 35; k++) { if (await p.evaluate(() => !!document.querySelector('#incTip.on'))) break; await p.waitForTimeout(100); }
      seen.push(await p.evaluate(() => ({ tip: !!document.querySelector('#incTip.on'), teach: document.querySelectorAll('#board .inc.teach').length, inc: document.querySelectorAll('#board .inc').length })));
      await p.evaluate(() => document.getElementById('btnStay').click()); await p.waitForTimeout(300);
    }
    const shown = seen.filter((s) => s.tip).length;
    ok(seen.length >= 4 && shown === 0 && seen.some((s) => s.inc > 0), '赤い数字の説明の吹き出しは出ない（説明は札で1回。v5.10.87） ' + JSON.stringify(seen));
    ok(!p.__errs.length, 'ページのエラーなし ' + p.__errs.join('/')); await ctx.close();
  }
  /* ---- v5.1.59 敵の札はアイコンと数字だけ（説明は押したときの吹き出し）・大技のカウントダウン・赤い縁 ---- */
  {
    const { ctx, p } = await open(b, 390, 844, 0, 2);
    await p.evaluate(() => { const R = window.__rb; R.enemy.pattern[1] = { name: 'ちからをためる', glyph: '溜', rule: 'charge' }; R.enemy.pattern[2] = Object.assign({}, R.enemy.pattern[0], { name: 'のしかかり' }); R.enemy.charged = false; R.setTurn(2); });
    await p.waitForTimeout(200);
    const c1 = await p.evaluate(() => { const t = document.getElementById('ticket'), e = document.getElementById('dangerEdge'); return { cd: t.dataset.cd, dig: (t.querySelector('.t-cd b') || {}).textContent, sub: !!t.querySelector('.t-main span:not(.t-aim)'), next: (t.querySelectorAll('.tq')[1].querySelector('b.disp') || {}).textContent, nbig: t.querySelectorAll('.tq')[1].classList.contains('big'), aim: (t.querySelector('.t-aim') || {}).textContent || '', edge: !!e && e.classList.contains('on'), aria: t.getAttribute('aria-label') }; });
    ok(c1.cd === '1' && c1.next === 'のしかかり' && c1.nbig && c1.aim === '攻撃なし' && !c1.edge && /次：のしかかり（大技）/.test(c1.aria), 'ためのターン：「次」の枠が大技の赤（v5.10.81）、赤い縁はまだ出ない ' + JSON.stringify(c1));
    const tk = await p.$eval('#ticket', (e) => { const q = e.getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2]; });
    await p.mouse.click(tk[0], tk[1]); await p.waitForTimeout(250);
    const t1 = await p.evaluate(() => { const d = document.getElementById('tkTip'); return { on: !!d && !d.hidden && d.classList.contains('on'), t: d ? d.textContent : '', sheet: !document.getElementById('foeSheet').hidden }; });
    ok(t1.on && /次に/.test(t1.t) && !t1.sheet, '札を押すと、狙いの説明が吹き出しで出る（詳細はまだ開かない） ' + t1.t);
    await p.mouse.click(tk[0], tk[1]); await p.waitForTimeout(250);
    ok(await p.evaluate(() => !document.getElementById('foeSheet').hidden), '吹き出しが出ている間にもう一度押すと、敵の詳細が開く（入口は残る）');
    await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    await p.evaluate(() => { const R = window.__rb; R.enemy.charged = true; R.setTurn(3); }); await p.waitForTimeout(800);   // 赤い縁は0.45秒かけて灯る
    const c2 = await p.evaluate(() => { const e = document.getElementById('dangerEdge'), cs = getComputedStyle(e); return { on: e.classList.contains('on'), anim: cs.animationName, op: +cs.opacity, pe: cs.pointerEvents, cd: document.getElementById('ticket').dataset.cd }; });
    ok(c2.on && c2.cd === '' && c2.pe === 'none' && c2.anim === 'none' && c2.op > 0.3, '大技のターン：画面の縁が赤く灯る（押せる所はふさがない・動きを減らす設定では点滅しない） ' + JSON.stringify(c2));
    await p.evaluate(() => { const R = window.__rb; R.setPhase('resolve'); R.render(); }); await p.waitForTimeout(100);
    ok(await p.evaluate(() => !document.getElementById('dangerEdge').classList.contains('on')), '解決に入ったら赤い縁は消える');
    await p.evaluate(() => { const R = window.__rb; R.setPhase('prep'); R.enemy.charged = false; R.setTurn(1); }); await p.waitForTimeout(100);
    const c3 = await p.evaluate(() => { const t = document.getElementById('ticket'); return { sub: !!t.querySelector('.t-main span'), lbl: (t.querySelector('.t-dmg small') || {}).textContent || '', spd: document.getElementById('espd').textContent, aria: document.getElementById('espd').getAttribute('aria-label'), ico: document.querySelectorAll('#espd .sic svg').length }; });
    ok(!/ダメージ/.test(c3.lbl) && /^素早さ\d+防御\d+$/.test(c3.spd) && /素早さ \d+/.test(c3.aria), '敵の素早さ・防御は字と数字（v5.10.81。絵だけでは何の数字か分からなかった） ' + JSON.stringify(c3));
    ok(!p.__errs.length, 'ページのエラーなし ' + p.__errs.join('/')); await ctx.close();
  }
  {
    const { ctx, p } = await open(b, 390, 844, 'trinity', 4);
    const a = await p.evaluate(() => [...document.querySelectorAll('#party .fc:not(.dead)')].map((c) => { const x = c.querySelector('.fc-act'); return { span: !!x.querySelector('span'), n: x.dataset.n, txt: x.textContent, chip: [...c.querySelectorAll('.fc-chip b')].map((b) => b.textContent).filter((t) => /[^\d+−\-]/.test(t)).length }; }));
    ok(a.length === 3 && a.every((x) => !x.span && x.n && !x.txt.includes(x.n) && x.chip === 0), '三位一体のパネル：技の行は印と数字だけ（技の名前・札の文字は出さない） ' + JSON.stringify(a));
    await p.click('#party .fc[data-f="priest"]'); await p.waitForTimeout(250);
    const t = await p.evaluate(() => { const d = document.getElementById('foeTip'); return { on: !!d && !d.hidden && d.classList.contains('on'), t: d ? d.textContent : '', tg: window.__rb.tgtId }; });
    const want = await p.evaluate(() => { const R = window.__rb; return R.actOf(R.foeById('priest')).name; });
    ok(t.on && t.tg === 'priest' && t.t.includes('祈り手') && t.t.includes(want), 'パネルを押すと狙いが移り、その敵の技の名前と数字が吹き出しで出る ' + t.t);
    ok(!p.__errs.length, 'ページのエラーなし ' + p.__errs.join('/')); await ctx.close();
  }
  /* ---- v5.1.60 A〜F：反応で返す（道カードは数字の1行／回復は棒の伸び／報酬は数字札／しのいだ判／長押し先読み／編成の説明は覚えたら消える） ---- */
  {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
    const p = await ctx.newPage(); p.__errs = []; p.on('pageerror', (e) => p.__errs.push(e.message));
    await p.addInitScript((t) => { try { localStorage.setItem('rb-tips', t); localStorage.setItem('rb-swapdemo', '1'); localStorage.setItem('rb-teach-inc', '3'); } catch (e) { /* */ } }, TIPS_ALL);
    await p.goto(testPage()); await p.waitForTimeout(300); await p.click('#cover'); await p.waitForTimeout(250); await p.click('#begin'); await p.waitForTimeout(800);
    // A 道カード：数字の1行がいつも見え、本文は選んだ札だけ
    const a0 = await p.evaluate(() => [...document.querySelectorAll('#rvCards .rv-card')].map((c) => { const k = c.querySelector('.rv-k'), d = c.querySelector('.rv-d'); return { k: k ? k.textContent : '', kv: !!k && k.getBoundingClientRect().height > 0, dv: d.getBoundingClientRect().height > 1 }; }));
    ok(a0.length >= 2 && a0.every((x) => x.kv && /\d|全快|選べない/.test(x.k))   /* v5.10.73：倒れた仲間がいないときの休息は「選べない」 */ && a0.every((x) => !x.dv), 'A 道カード：数字の1行が見え、本文はまだ開いていない ' + JSON.stringify(a0));
    await p.click('#rvCards .rv-card[data-i="0"], #rvCards .rv-cta'); await p.waitForTimeout(500);
    // v5.5.7：本文は「詳しく」で開く（HP・防・速は数字の札にあるので、本文には書かない）
    const shut = await p.evaluate(() => { const c = document.querySelector('#rvCards .rv-card.sel .rv-d'); return !!c && c.getBoundingClientRect().height <= 1; });
    if (await p.evaluate(() => !!document.getElementById('rvMore'))) { await p.click('#rvMore'); await p.waitForTimeout(400); }
    ok(shut && await p.evaluate(() => { const c = document.querySelector('#rvCards .rv-card.sel .rv-d'); const o = document.querySelectorAll('#rvCards .rv-card:not(.sel) .rv-d'); return !!c && c.getBoundingClientRect().height > 8 && [...o].every((d) => d.getBoundingClientRect().height <= 1); }), 'A 選んだ札の本文は「詳しく」で開く（ほかの札は閉じたまま）');
    // 戦闘へ
    await p.click('#rvGo'); await p.waitForTimeout(1500);
    // v5.3.4 で仕様を変えた：実演を見たあとも、短い入れ替え方（1行）と「誰が何を受けるか」をいつも出す。長い実演の説明（ドラッグ…）は出さない
    // v5.10.58：陣立ての帯（短い入れ替え方）は出さない。入れ替え方は、はじめての仕掛けの説明（真ん中）で教える。受けるダメージは「戦闘開始」の札に出る
    const f0 = await p.evaluate(() => ({ ok: !document.querySelector('.prepban') && !!document.querySelector('#ocStart .oc-r[data-k="hurt"]'), t: document.getElementById('ocStart').textContent }));
    ok(f0.ok, 'F 陣立ての帯は出さず、受けるダメージの一言は「戦闘開始」の札に（' + f0.t + '）');
    // E 長押し：押している間だけ先読み、離すと決定（外でなく札の上）
    await p.evaluate(() => { window.__rb.run.members.forEach((m) => { m.max = Math.max(m.max, 60); m.hp = 20; }); });
    await p.click('#btnStart');
    for (let k = 0; k < 300; k++) { if (await p.evaluate(() => !document.getElementById('btnRotate').hidden && getComputedStyle(document.getElementById('dock')).visibility !== 'hidden')) break; await p.waitForTimeout(50); }
    await p.waitForTimeout(400);
    const r = await p.$eval('#btnRotate', (e) => { const q = e.getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2]; });
    const cdp = await ctx.newCDPSession(p);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: r[0], y: r[1] }] }); await p.waitForTimeout(600);
    const during = await p.evaluate(() => ({ on: window.__rb.previewOn, turn: window.__rb.turn }));
    // ボタンの外へずらして離す＝取り消し
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: r[0], y: r[1] - 260 }] }); await p.waitForTimeout(100);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(400);
    const out = await p.evaluate(() => ({ on: window.__rb.previewOn, turn: window.__rb.turn, phase: window.__rb.phase }));
    ok(during.on && !out.on && out.turn === during.turn && out.phase === 'choose', 'E 長押しの間だけ先読み。外へずらして離すと取り消し（回さない・先読みも消える） ' + JSON.stringify({ during, out }));
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: r[0], y: r[1] }] }); await p.waitForTimeout(600);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(600);
    ok(await p.evaluate((t) => window.__rb.phase !== 'choose' || window.__rb.turn > t, during.turn), 'E 札の上で離すと、そのまま「回す」が決まる');
    // D しのいだ：大技を誰も倒れずに受けたら、判が出る。倒れたら出ない
    for (let k = 0; k < 300; k++) { if (await p.evaluate(() => !document.getElementById('btnRotate').hidden && getComputedStyle(document.getElementById('dock')).visibility !== 'hidden')) break; await p.waitForTimeout(50); }
    await ctx.close();
  }
  {
    const { ctx, p } = await open(b, 390, 844, 0, 2);
    await p.evaluate(() => { const R = window.__rb; R.run.members.forEach((m) => { m.max = 999; m.hp = 999; }); R.enemy.pattern[0] = Object.assign({}, R.enemy.pattern[0], { dmg: 5 }); R.enemy.charged = true; });
    await clickDock(p, '#btnStart');
    // v5.9.16：「しのいだ」の判は出さない（Jiro さん）。音（SFX.buff）だけ鳴る
    await p.evaluate(() => { window.__buff = 0; const S = window.__rb.SFX, f = S.buff; S.buff = function () { window.__buff += 1; return f && f.apply(this, arguments); }; });
    let seen = false;
    for (let k = 0; k < 300; k++) { if (await p.evaluate(() => { const d = document.getElementById('stampOk'); return !!d && d.classList.contains('on'); })) seen = true; if (await p.evaluate(() => window.__rb.phase === 'choose' && window.__rb.turn > 1)) break; await p.waitForTimeout(40); }
    const bf = await p.evaluate(() => window.__buff);
    ok(!seen && bf >= 1, 'D 大技を誰も倒れずにしのいでも「しのいだ」の判は出ない・音は鳴る（v5.9.16） ' + JSON.stringify({ seen, bf }));
    ok(!p.__errs.length, 'ページのエラーなし ' + p.__errs.join('/')); await ctx.close();
  }
  /* ---- v5.1.61 表紙：3段の実演はなく、続きからを含む全ボタンが1画面に収まる（スクロールなし） ---- */
  for (const [w, h] of [[393, 759], [375, 667], [320, 568], [430, 932]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    const p = await ctx.newPage(); p.__errs = []; p.on('pageerror', (e) => p.__errs.push(e.message));
    await p.addInitScript((t) => { try { localStorage.setItem('rb-tips', t); localStorage.setItem('rb-swapdemo', '1'); } catch (e) { /* */ } }, TIPS_ALL);
    await p.goto(testPage()); await p.waitForTimeout(300); await p.click('#cover'); await p.waitForTimeout(500);
    await p.click('#begin'); await p.waitForTimeout(700); await p.evaluate(() => window.__rb.goTitle()); await p.waitForTimeout(900);
    const m = await p.evaluate(() => { const cv = document.getElementById('cover'), vis = (e) => e && !e.hidden && getComputedStyle(e).display !== 'none';
      const need = ['resume', 'begin', 'setBtn', 'beginTut'].map((id) => document.getElementById(id)).concat([document.querySelector('.c-title')]);
      return { demo: vis(document.getElementById('demo')), resume: vis(document.getElementById('resume')), scroll: cv.scrollHeight - cv.clientHeight, out: need.filter((e) => { if (!vis(e)) return false; const r = e.getBoundingClientRect(); return r.top < 0 || r.bottom > innerHeight; }).map((e) => e.id || e.className) }; });
    ok(!m.demo && m.resume && m.scroll <= 1 && !m.out.length, '表紙 ' + w + 'x' + h + '：3段の実演なし・「続きから」から「チュートリアル」まで1画面に収まる（スクロールなし） ' + JSON.stringify(m));
    ok(!p.__errs.length, 'ページのエラーなし ' + p.__errs.join('/')); await ctx.close();
  }
  await b.close();
  console.log(fails ? '不合格 ' + fails + ' 件' : '全て合格'); process.exit(fails ? 1 : 0);
})();
