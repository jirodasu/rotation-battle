// メグリン投稿の門番チェック A1（2026-12-18・公開版で流す。合否はこの1本の中だけ。全テストの一覧には入れない）
//  1 チュートリアル：決めた順の説明が全部出て（大技の予告・回す・回復列・入った瞬間の技）、自由場面まで進んでから決着する。
//    自由場面に入る前に敵が倒れていないこと。自由場面に入った時点の敵のHPも記録する
//  2 遠征（深さ1・標準の隊）を3戦以上：毎ターン、選ぶ方の札の「敵 HP 前→後」「仲間 HP 前→後（回復を含む）」が、選んだあとの実際と一致。
//    札の溜めの行（回さない：「溜めNからM」、回す：「名前が溜めNを使う」）も、実際（攻撃列の仲間の溜め・記録の「溜めNを放つ」）と一致
//  3 回復列の回復が札に出たターンの数を数える（0なら「出ていない」と報告する）
const { launch, testPage, tutWalk } = require('./_env');
let fail = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fail++; };
const TIPS = JSON.stringify({ stars: 1, gauge: 1, bind: 1, entry: 1, charge: 1, pierce: 1, stamina: 1, combo: 1, hmIntro: 1, trinity: 1, bench: 1, einfo: 1, gate: 1, lamp: 1, stayed: 1, mid: 1, highhp: 1, doom: 1, rel: 1, entry26: 1 });
async function waitChoose(p) { for (let i = 0; i < 200; i++) { const s = await p.evaluate(() => [window.__rb.phase, !document.getElementById('tip').hidden]); if (s[1]) await p.click('#tipOk').catch(() => {}); else if (s[0] === 'choose' || s[0] === 'over') return s[0]; await p.waitForTimeout(100); } return 'timeout'; }
(async () => {
  const b = await launch();
  // 1 チュートリアル
  { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(testPage()); await p.waitForTimeout(400); await p.click('#cover'); await p.waitForTimeout(300); await p.click('#beginTut'); await p.waitForTimeout(300);
    const pre = await tutWalk(p, 'free');
    const atFree = await p.evaluate(() => ({ ph: window.__rb.phase, foe: window.__rb.enemy.hp, max: window.__rb.enemy.max, turn: window.__rb.turn }));
    const rest = await tutWalk(p, 'end');
    const t = pre.concat(rest).map((x) => x.text);
    const need = ['次のターンに大技が来る', '後ろの列にも仲間がいる', '「回さない」を選ぶと、攻撃列の仲間に溜めが1つたまる', '「回す」で隊列を回す。並びが1段ずつずれる', 'いちばん下の列では、HPが戻る', '上の列に入った瞬間に技が出る'];
    const miss = need.filter((x) => !t.includes(x));
    ok(!miss.length, '1 チュートリアルの説明が全部出た' + (miss.length ? '（出なかった：' + miss.join('／') + '）' : ''));
    ok(atFree.ph === 'choose' && atFree.foe > 0, '1 自由場面に入る前に敵が倒れていない（自由場面の始めで敵 HP ' + atFree.foe + '／' + atFree.max + '・' + atFree.turn + 'ターン目）');
    const end = await p.evaluate(() => ({ res: !document.getElementById('result').hidden, foe: window.__rb.enemy.hp }));
    ok(end.res, '1 最後まで進んで決着した（敵 HP ' + end.foe + '）');
    console.log('  手順：' + t.join(' > '));
    ok(!errs.length, '1 エラーなし ' + errs.join(' / ')); await ctx.close(); }
  // 2・3 遠征
  { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript((t) => { try { localStorage.setItem('rb-tips', t); localStorage.setItem('rb-swapdemo', '1'); } catch (e) { /* なし */ } }, TIPS);
    await p.goto(testPage()); await p.waitForTimeout(400); await p.click('#cover'); await p.waitForTimeout(300);
    await p.evaluate(() => window.__rb.beginExp('std', 1)); await p.waitForTimeout(600);
    const bad = [], st = { battles: 0, turns: 0, foe: 0, ally: 0, heal: 0, chgStay: 0, chgRot: 0, skip: 0 };
    for (let n = 0; n < 7; n++) {
      await p.evaluate(() => window.__rb.beginExp('std', 1)); await p.waitForTimeout(500);   // 戦闘ごとに隊を作り直す（前の戦闘で倒れた仲間が抜けたままにならないように）
      await p.evaluate((n) => { const R = window.__rb; R.run.members.forEach((m) => { m.hp = n < 3 ? Math.max(1, m.max - 10) : m.max; }); R.run.node = [0, 1, 2, 0, 0, 1, 2][n];   /* 回復列の回復が札に出る場面を作るため、少し傷を付けて始める */ R.run.enemy = R.expEnemy(R.run.node + 1, null, n % 3); if (n >= 3) R.grid.flat().forEach((u) => { if (u) { u.max += 60; u.hp = u.max; } });   /* 後半は倒れないように最大HPを足す（溜めの行を、攻撃列の仲間が生きたまま何度も比べるため。予告の計算は同じ） */ document.getElementById('runv').hidden = true; R.toPrepForTest(); }, n);
      await p.waitForTimeout(300); await p.click('#btnStart'); if (await waitChoose(p) !== 'choose') continue; st.battles++;
      for (let k = 0; k < 30; k++) {
        const rot = (k % 4 === 2 || k % 4 === 3) && await p.evaluate(() => !document.getElementById('btnRotate').disabled);
        const card = await p.evaluate((rot) => { const R = window.__rb, box = document.getElementById(rot ? 'ocRot' : 'ocStay'); const g = (k) => { const e = box && box.querySelector('[data-k="' + k + '"]'); return e ? e.dataset.say || '' : ''; };
          const front = R.grid[0].filter((u) => u && u.hp > 0).map((u) => u.chg || 0), fids = R.grid[0].filter((u) => u && u.hp > 0).map((u) => u.name).join(',');
          return { foe: g('foe'), hurt: g('hurt'), chg: g('chg'), turn: R.turn, units: R.units().map((x) => ({ n: x.u.name, hp: x.u.hp })), front: Math.max(0, ...front), fids, party: !!R.enemy.party }; }, rot);
        await p.click(rot ? '#btnRotate' : '#btnStay'); const ph = await waitChoose(p);
        const af = await p.evaluate(() => { const R = window.__rb; return { fids: R.grid[0].filter((u) => u && u.hp > 0).map((u) => u.name).join(','), foe: R.enemy.hp, units: R.units().map((x) => ({ n: x.u.name, hp: x.u.hp })), front: Math.max(0, ...R.grid[0].filter((u) => u && u.hp > 0).map((u) => u.chg || 0)), g: R.grid.map((r) => r.map((u) => u ? u.name + ':' + (u.chg || 0) + '/' + u.hp : '-')), log: R.log.slice(-25).join('\n'), turn: R.turn }; });
        st.turns++; (st.cs = st.cs || {})[(rot ? 'R:' : 'S:') + (card.chg || '(なし)').replace(/[0-9]/g, 'N')] = ((st.cs || {})[(rot ? 'R:' : 'S:') + (card.chg || '(なし)').replace(/[0-9]/g, 'N')] || 0) + 1;
        const won = ph === 'over';
        if (/運しだい/.test(card.foe + card.hurt) || card.party) { st.skip++; if (won) break; continue; }
        const mf = /HP (\d+)から(\d+)/.exec(card.foe);
        if (mf) { st.foe++; if (+mf[2] !== af.foe && !(won && af.foe <= 0 && +mf[2] <= 0)) bad.push(['敵', card.foe, '実際' + af.foe, 'T' + card.turn, rot ? '回す' : '回さない']); }
        const ma = /^(.+?) HP (\d+)から(\d+)/.exec(card.hurt);
        if (ma && !won) { st.ally++; if (/回復/.test(card.hurt)) st.heal++; const u = af.units.find((x) => x.n === ma[1]); const real = u ? u.hp : 0; if (real !== +ma[3] && !(/倒れる/.test(card.hurt) && real <= 0)) bad.push(['仲間', card.hurt, '実際' + real, 'T' + card.turn]); }
        const mc = /^溜め(\d+)から(\d+)/.exec(card.chg), mu = /が溜め(\d+)を使う/.exec(card.chg);
        if (!rot && mc && !won && card.fids && af.fids === card.fids) { st.chgStay++;   /* 攻撃列の仲間が倒れたターンは比べない（倒れると溜めは消える決まり） */ if (af.front !== +mc[2]) bad.push(['溜め（回さない）', card.chg, '実際' + af.front, 'T' + card.turn + '→' + af.turn, 'n' + n, card.front, JSON.stringify(af.g)]); }
        if (rot && mu) { st.chgRot++; if (!new RegExp('が溜め' + mu[1] + 'を放つ').test(af.log)) bad.push(['溜め（回す）', card.chg, '記録に「溜め' + mu[1] + 'を放つ」なし']); }
        if (won) break;
      }
    }
    ok(st.battles >= 3 && bad.length === 0, '2 予告の札と実際が一致（敵・仲間・溜め） ' + JSON.stringify(st) + (bad.length ? ' 不一致 ' + JSON.stringify(bad.slice(0, 5)) : ''));
    ok(st.chgRot > 0, '2 溜めを使うターンを確かめた（' + st.chgRot + '回）');
    console.log('  3 回復列の回復が札に出たターン：' + st.heal + '（仲間の行を比べた ' + st.ally + ' ターンのうち）');
    ok(!errs.length, '2 エラーなし ' + errs.join(' / ')); await ctx.close(); }
  await b.close();
  console.log(fail ? '不合格 ' + fail + ' 件' : '全て合格'); process.exit(fail ? 1 : 0);
})();
