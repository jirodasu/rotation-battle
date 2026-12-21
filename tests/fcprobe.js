// v5.10.44 調べもの（合否なし）：レリックを1つずつ持たせて、予告と実際を突き合わせる。CFG=none,shield,... DEPTHS=1,2 NB=戦闘数
// v5.8.22 検証・実装指示書（2026-11-17 23:59）の自動トラック。戦闘の数値・行動順・戦闘後の回復・セーブの鍵は変えていない
// 合格の基準（測る前に決めたもの）：
//  1 予告と実際（項目2・9）：深さ3・深さ4・?deep4・?lamp で、決断パネルの予告（受ける・倒れる・敵の残りHP）と、選んだあとの実際が全ターン一致（運しだいの技・三位一体のターンは除く）。比べたターンは各70以上
//  1b 灯喰いの亜種：仲間が倒れる見込みのターンも、予告の敵の残りHPが実際と一致する（倒れた仲間の灯を喰らう回復を含む）
//  2 地図の札と戦闘（項目12）：深さ1〜4・?lamp・?deep4、休んだ回数0/2、祝福（ward）あり/なしで、地図の札のHPと戦闘のHPが全て一致。画面の札の文字と、入った戦闘の敵パネルの数字も一致
//  3 タイトル（狭い縦持ち 320・375・390）：チュートリアルの説明が切れない（2026-12-06：横持ちの確認は外した）
//  4 地図（390×844）：目標の吹き出しが札に重ならない。「？」は札より手前で押せる（2026-12-06：横持ちは外した）
//  5 タイトルの導線（項目7・8）：保存なしは「環廊へ」が金（主）、保存ありは「続きから」が金・「環廊へ」は暗い板。設定・物語を開いて閉じるとタイトルに戻り、ボタンが押せる
//  6 戦闘前の「並びを回す」（項目10）：ボタンに「気力いらず」。回しても戦闘開始の気力は同じ
//  7 空列の注意（項目13）：回すと攻撃列が空になる場面で、押す前に「受けるダメージは2倍」の吹き出し（最初の2回）と、読み上げのラベル
//  8 札の数字（項目11）：赤い数字の説明のあと、剣の数字の説明が1回、1ターンに1つだけ（v5.10.25：「あと○発」の札と説明はやめた）出る
//  9 どれもページのエラーなし。変えた画面を 320・375・390px で撮る（tests/out/v5822/）
const { launch, testPage, OUT } = require(require('path').resolve('tests/_env'));
const fs = require('fs'), path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
const DIR = path.join(OUT, 'v5822'); fs.mkdirSync(DIR, { recursive: true });
const TIPS = '{"stars":1,"gauge":1,"bind":1,"entry":1,"charge":1,"pierce":1,"stamina":1,"trinity":1,"bench":1,"combo":1,"hmIntro":1,"lamp":1,"rel":1,"stayed":1,"mid":1}';
const W4 = { runs: 5, clears: 4, best: 13, ach: { first: 1, mid: 1 }, won: { 'std:1': 1, 'std:2': 1, 'std:3': 1 } };
async function open(b, o) {
  o = o || {};
  const ctx = await b.newContext({ viewport: { width: o.w || 390, height: o.h || 844 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  const p = await ctx.newPage(); p.__errs = []; p.on('pageerror', (e) => p.__errs.push(e.message));
  const seed = Object.assign({ 'rb-tips': TIPS, 'rb-swapdemo': '1', 'rb-ending': '1', 'rb-story': '1', 'rb-firstmap': '1', 'rb-teach-inc': '3', 'rb-teach-hold': '1', 'rb-teach-num': '{"dm":1,"n":1}', 'rb-teach-empty': '2' }, o.seed || {});
  await p.addInitScript((s) => { try { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); Object.keys(s).forEach((k) => { if (s[k] == null) localStorage.removeItem(k); else localStorage.setItem(k, s[k]); }); } catch (e) { /* */ } }, seed);
  await p.goto(testPage() + (o.q || '')); await p.waitForTimeout(350); await p.click('#cover').catch(() => {}); await p.waitForTimeout(400);
  return { ctx, p };
}
// 2回目からの遠征は、最初に灯の祝福（1つ選ぶ）が出る。選んで地図へ
const toMap = async (p) => { await p.click('#begin'); await p.waitForTimeout(700); if (await p.evaluate(() => !document.getElementById('runv').classList.contains('is-map'))) { await p.evaluate(() => { const c = document.querySelector('#rvCards .rv-card, #rvCards .rv-cta'); if (c) { c.click(); if (c.classList.contains('rv-cta')) { const d = document.querySelector('#rvCards .rv-card'); if (d) d.click(); } } }); await p.waitForTimeout(700); } };
const phaseIs = async (p, list, n) => { for (let i = 0; i < (n || 400); i++) { const x = await p.evaluate(() => window.__rb.phase); if (list.includes(x)) return x; await p.waitForTimeout(30); } return null; };
const NB = +(process.env.NB || 8);
const CFGS = (process.env.CFG || 'none,shield,veil,cloak,whet,bell,stance,incense,cup,lens,fang,stone,shield+cloak+whet').split(',');
(async () => {
  const b = await launch(); let total = 0;
  for (const cfg of CFGS) for (const depth of (process.env.DEPTHS || '1,2').split(',').map(Number)) {
    const { ctx, p } = await open(b, { seed: { 'rb-exp': JSON.stringify(W4) } });
    await p.evaluate(([d, rel]) => { document.getElementById('runv').hidden = true; window.__rb.beginExp('std', d); window.__rb.run.relics = rel; }, [depth, cfg === 'none' ? [] : cfg.split('+')]); await p.waitForTimeout(300);
    const bad = [], stat = { battles: 0, turns: 0, cmp: 0, ko: 0 };
    for (let n = 0; n < NB; n++) {
      await p.evaluate((n) => { const R = window.__rb; R.run.map = R.expFill(); const ids = Object.keys(R.run.map).filter((id) => R.ROUTE.nodes[id] && R.run.map[id].foe != null && R.routeChoice(id).type === 'battle'); const id = ids[(n * 3) % ids.length]; const c = R.routeChoice(id);
        R.run.members.forEach((m) => { m.hp = m.max; }); R.run.node = c.step - 1; R.run.enemy = R.expEnemy(c.step, c.variant, R.run.map[id].foe); document.getElementById('runv').hidden = true; R.toPrepForTest(); }, n);
      stat.battles++; await p.waitForTimeout(200); await p.click('#btnStart').catch(() => {});
      for (let t = 0; t < 30; t++) {
        if (await phaseIs(p, ['choose', 'over']) !== 'choose') break;
        if (await p.evaluate(() => !document.getElementById('tip').hidden)) { await p.evaluate(() => document.getElementById('tipOk').click()); await p.waitForTimeout(100); continue; }
        const snap = await p.evaluate((rot) => { const R = window.__rb; const useRot = rot && !document.getElementById('btnRotate').disabled;
          const L = useRot ? R.outlook(R.previewGrid(), true, true) : R.outlook(R.grid, false, false);
          const us = R.units().map((x) => x.u); window.__snap = { us };
          const box = document.getElementById(useRot ? 'ocRot' : 'ocStay'); const say = [...box.querySelectorAll('[data-say]')].map((e) => e.getAttribute('data-say'));
          const want = []; if (L.T) want.push('敵 HP ' + L.T.hp + 'から' + L.left); 
          const shown = say.join(' | ');
          window.__disp = { shown, calcLeft: L.left, calcHurt: L.hurt.map((h) => h.n + ' ' + h.u.hp + '→' + Math.max(0, Math.min(h.u.max, h.u.hp + (h.heal || 0)) - h.d)).join(',') };
          return { disp: window.__disp, useRot, skip: L.o.maybe || L.foeMaybe || !!R.enemy.party, hurt: L.hurt.map((h) => ({ n: h.n, d: h.d, heal: h.heal, ko: h.ko, hp: h.u.hp, max: h.u.max })), left: L.left, foe0: R.enemy.hp, hp0: us.map((u) => u.hp), names: us.map((u) => u.name), turn: R.turn }; }, Math.random() < 0.5);
        await p.click(snap.useRot ? '#btnRotate' : '#btnStay').catch(() => {});
        await phaseIs(p, ['choose', 'over'], 600);
        const af = await p.evaluate(() => ({ hp1: window.__snap.us.map((u) => u.hp), foe1: window.__rb.enemy.party ? null : window.__rb.enemy.hp, ph: window.__rb.phase, turn: window.__rb.turn, tip: !document.getElementById('tip').hidden }));
        // 押したときにヒントが開いていて、手が届かなかった（ターンが進んでいない）ときは照合しない（display と同じ。v5.8.17 の学び）
        if (af.ph === 'choose' && af.turn === snap.turn) { stat.noAct = (stat.noAct || 0) + 1; if (af.tip) await p.evaluate(() => document.getElementById('tipOk').click()); continue; }
        stat.turns++;
        if (snap.skip) { if (af.ph === 'over') break; continue; }
        stat.cmp++; if (stat.cmp === 2) console.log('見本', JSON.stringify(snap.disp));
        { const D = snap.disp, mFoe = D.shown.match(/敵 HP (\d+)から(\d+)/); if (mFoe && +mFoe[2] !== D.calcLeft) bad.push(['表示と計算がちがう 敵', D.shown, '計算' + D.calcLeft]);
          (D.calcHurt ? D.calcHurt.split(',') : []).forEach((x) => { const [nm, v] = x.split(' '); const m = D.shown.match(new RegExp(nm + ' HP (\\d+)から(\\d+)')); if (m && m[1] + '→' + m[2] !== v) bad.push(['表示と計算がちがう 味方', nm, m[0], '計算' + v]); }); }
        const won = af.ph === 'over';   // 勝った回は戦闘後の回復が入るので、仲間のHPは比べない（敵の残りHPは比べる）
        snap.hurt.forEach((h) => { const i = snap.names.indexOf(h.n); if (i < 0 || won) return; const pred = Math.max(0, Math.min(h.max, h.hp + (h.heal || 0)) - h.d); if (h.ko) stat.ko++; if (af.hp1[i] !== pred && !(h.ko && af.hp1[i] <= 0)) bad.push(['味方', h.n, '予告' + pred, '実際' + af.hp1[i], 'T' + snap.turn]); });
        snap.names.forEach((nm, i) => { if (!won && !snap.hurt.some((h) => h.n === nm) && af.hp1[i] < snap.hp0[i]) bad.push(['予告なしで減った', nm, snap.hp0[i], af.hp1[i]]); });
        if (af.foe1 != null && af.foe1 !== snap.left) bad.push(['敵', '前' + snap.foe0, '予告' + snap.left, '実際' + af.foe1, 'T' + snap.turn + '→' + af.turn, snap.useRot ? '回す' : '維持']);
        if (won) break;
      }
    }
    total += bad.length;
    console.log((bad.length ? 'NG ' : 'OK ') + cfg + ' 深さ' + depth + ' ' + JSON.stringify(stat) + (bad.length ? ' ' + JSON.stringify(bad.slice(0, 5)) : '') + (p.__errs.length ? ' ERR ' + p.__errs.join('/') : ''));
    await ctx.close();
  }
  await b.close(); console.log('不一致の合計', total);
})();
