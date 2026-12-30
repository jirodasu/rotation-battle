// v6.2.0 溜めの固有差（2026-12-30 承認）
//  1 7つの職業：「回さない」を4回選んだときの溜め。戦士・騎士は 1・2・3・3、ほかの5つは 1・1・1・1。駒の丸（入った数＋空）は 3つ／1つ。札の行は「0→1」、満タンで「最大」
//  2 予告の敵HPと実際が一致。1つ溜めたサムライの一撃は +100%、戦士は +50%（記録の文と札の行）。演出の足し算の倍率も同じ
//  3 札の金の枠：1つで満タンの仲間では付かない。戦士の溜め3で付く
//  4 詳細のHPの下の溜めの字：7つの職業で出て、詳細の枠からはみ出さず、札は折れない（320×568・375×667・390×844、日本語と英語。英語に日本語が残らない）
//  5 前の版の保存（サムライの溜め3）を開くと1になり、戦士の3はそのまま
//  6 ページのエラーなし
const fs = require('fs'), path = require('path'); const { launch, testPage } = require('./_env'); const OUT = path.join(__dirname, 'out');
const enUrl = () => { testPage(); fs.writeFileSync(path.join(OUT, 't620en.html'), fs.readFileSync(path.join(OUT, 't.html'), 'utf8').replace(/<script>window\.__rbLang = "[a-z]+";<\/script>/, '<script>window.__rbLang = "en";</script>')); return 'file://' + path.join(OUT, 't620en.html'); };
let fail = 0, JOBS = null; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fail++; };
const TIPS = JSON.stringify({ stars: 1, gauge: 1, bind: 1, entry: 1, charge: 1, pierce: 1, stamina: 1, combo: 1, hmIntro: 1, trinity: 1, bench: 1, einfo: 1, gate: 1, lamp: 1, stayed: 1, mid: 1, highhp: 1, doom: 1, rel: 1, entry26: 1 });
const ALL = ['warrior', 'knight', 'samurai', 'archer', 'witch', 'cleric', 'monk'], BIG = ['warrior', 'knight'];
async function waitChoose(p) { for (let i = 0; i < 250; i++) { const s = await p.evaluate(() => [window.__rb.phase, !document.getElementById('tip').hidden]); if (s[1]) await p.click('#tipOk'); else if (s[0] === 'choose' || s[0] === 'over') return s[0]; await p.waitForTimeout(100); } return 'timeout'; }
async function open(b, w, h, en) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }); const p = await ctx.newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message));
  await p.addInitScript(([t, l]) => { try { localStorage.setItem('rb-tips', t); localStorage.setItem('rb-swapdemo', '1'); if (l) { window.__rbLang = 'en'; localStorage.setItem('rb-set', JSON.stringify({ lang: 'en' })); } } catch (e) { /* なし */ } }, [TIPS, en]);
  await p.goto(en ? enUrl() : testPage()); await p.waitForTimeout(400); await p.click('#cover'); await p.waitForTimeout(300); return p;
}
// 4人の職業を決めて（攻撃列2人）、倒れない敵と戦う
async function battle(p, jobs) {
  await p.evaluate(() => window.__rb.beginExp('std', 1)); await p.waitForTimeout(500);
  await p.evaluate(([jobs, JB]) => { const R = window.__rb; R.run.node = R.EXP.chiefs[0]; R.run.enemy = R.expEnemy(R.run.node + 1, null, 0); R.run.enemy.hp = R.run.enemy.max = 2000; document.getElementById('runv').hidden = true; R.toPrepForTest();
    const us = R.grid.flat().filter(Boolean); us.forEach((u, i) => { const J = JB.find((x) => x.id === jobs[i]); ['cls', 'atk', 'ranged', 'atkSup', 'defSup', 'heal', 'rest', 'spd', 'hits'].forEach((k) => { u[k] = J[k]; }); u.entry = Object.assign({}, J.entry); u.id = u.job = J.id; u.jname = J.name; u.hp = u.max = 999; });
    for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) R.grid[r][c] = us[r * 2 + c] || null; R.render(); }, [jobs, JOBS]);
  await p.waitForTimeout(200); await p.click('#btnStart'); return waitChoose(p);
}
const st = (p) => p.evaluate(() => { const R = window.__rb, q = (s) => (document.querySelector(s) || {}).textContent || null;
  const D = (u) => { const el = document.querySelector('#board .tok[data-id="' + u.uid + '"] .uchg'); return el ? el.querySelectorAll('s').length + '/' + (el.querySelectorAll('s').length + el.querySelectorAll('u').length) : '-'; };
  const m = /から(\d+)/.exec((document.querySelector('#ocRot [data-k="foe"]') || { dataset: { say: '' } }).dataset.say);
  return { u: R.grid.flat().filter(Boolean).map((u) => ({ job: u.job, chg: u.chg || 0, dots: D(u) })), front: R.grid[0].filter(Boolean).map((u) => u.job), stay: [...document.querySelectorAll('#ocStay [data-k^="chg"] b')].map((e) => e.textContent), rot: [...document.querySelectorAll('#ocRot [data-k^="chg"] b')].map((e) => e.textContent), gold: document.getElementById('btnRotate').classList.contains('chgmax'), fc: m ? +m[1] : null, hp: R.enemy.hp }; });
(async () => {
  JOBS = (await import('../tools/sim.mjs')).JOBS;
  const b = await launch(); const errs = [];
  { const p = await open(b, 390, 844);
    // 1
    const got = {}, dots = {}, stay = {};
    for (const pair of [['warrior', 'samurai'], ['knight', 'archer'], ['witch', 'cleric'], ['monk', 'samurai']]) {
      await battle(p, pair.concat(ALL.filter((j) => !pair.includes(j)).slice(0, 2)));
      const s0 = await st(p); s0.front.forEach((j, i) => { got[j] = []; stay[j] = [s0.stay[i]]; });
      for (let k = 0; k < 4; k++) { await p.click('#btnStay'); await waitChoose(p); const s = await st(p); s.u.filter((x) => pair.includes(x.job)).forEach((x) => { got[x.job].push(x.chg); dots[x.job] = (dots[x.job] || []).concat(x.dots); }); s.front.forEach((j, i) => stay[j].push(s.stay[i])); }
    }
    for (const j of ALL) { const big = BIG.includes(j);
      ok(got[j].join() === (big ? '1,2,3,3' : '1,1,1,1') && dots[j].slice(-4).join() === (big ? '1/3,2/3,3/3,3/3' : '1/1,1/1,1/1,1/1') && /0→1/.test(stay[j][0]) && /最大/.test(stay[j][4]) && /最大/.test(stay[j][1]) === !big, '1 ' + j + ' 溜め ' + got[j] + '・丸 ' + dots[j].slice(-4) + '・札 ' + stay[j].join('｜')); }
    // 2・3
    for (const [j, n, pct, gold] of [['samurai', 1, 100, false], ['witch', 1, 100, false], ['archer', 2, 100, false], ['cleric', 1, 100, false], ['monk', 1, 100, false], ['warrior', 1, 50, false], ['warrior', 3, 150, true], ['knight', 3, 150, true]]) {
      await battle(p, [j, null, 'knight', 'warrior'].map((x, i) => x || ALL.filter((y) => y !== j)[i]));
      await p.evaluate((j) => { const R = window.__rb; const L = R.grid.flat().filter(Boolean), me = L.find((u) => u.job === j), rest = L.filter((u) => u !== me); R.grid[0][0] = me; R.grid[0][1] = null; R.grid[1][0] = rest[0]; R.grid[1][1] = null; R.grid[2][0] = rest[1]; R.grid[2][1] = rest[2]; R.render(); }, j);
      for (let k = 0; k < n; k++) { await p.click('#btnStay'); await waitChoose(p); }
      let bad = []; for (let k = 0; k < 2; k++) { const a = await st(p); await p.click('#btnRotate'); await waitChoose(p); const z = await st(p); if (a.fc != null && a.fc !== z.hp) bad.push([a.fc, z.hp]); }
      const a = await st(p), l0 = await p.evaluate(() => window.__rb.log.length); await p.click('#btnRotate'); await waitChoose(p); const z = await st(p);
      const lg = await p.evaluate(() => window.__rb.log.slice(-60).join('\n'));
      ok(!bad.length && a.fc != null && a.fc === z.hp && a.rot.some((t) => t.endsWith('一撃+' + pct + '%')) && new RegExp('を放つ。最初の一撃が\\+' + pct + '%').test(lg), '2 ' + j + ' 溜め' + n + '回：予告 ' + a.fc + '・実際 ' + z.hp + '・札 ' + a.rot + (bad.length ? ' 途中の不一致 ' + JSON.stringify(bad) : ''));
      ok(a.gold === gold, '3 ' + j + ' 一撃+' + pct + '%：金の枠 ' + a.gold);
    }
    // 5
    await battle(p, ['samurai', 'warrior', 'cleric', 'witch']); await p.click('#btnStay'); await waitChoose(p);
    const n5 = await p.evaluate(() => { let n = 0; for (const k of Object.keys(localStorage)) { try { const o = JSON.parse(localStorage.getItem(k)); if (o && o.battle && o.battle.units) { Object.values(o.battle.units).forEach((x) => { if (x.chg) { x.chg = 3; n++; } }); window.__k = [k, JSON.stringify(o)]; } } catch (e) { /* 別の形 */ } } return n; });
    await p.evaluate(() => { const [k, v] = window.__k; localStorage.setItem(k, v); });
    await p.reload(); await p.waitForTimeout(500); await p.click('#cover'); await p.waitForTimeout(400);
    const has = await p.evaluate(() => { const e = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /つづき|続き|再開/.test(x.textContent)); if (e) { e.click(); return e.id + ' ' + e.textContent.trim().slice(0, 20); } return [...document.querySelectorAll('button')].filter((x) => x.offsetParent).map((x) => x.id).join(); });
    await waitChoose(p); const s5 = await st(p), g = (j) => (s5.u.find((x) => x.job === j) || {}).chg;
    ok(n5 === 2 && g('samurai') === 1 && g('warrior') === 3, '5 前の版の溜め3：サムライ ' + g('samurai') + '・戦士 ' + g('warrior') + '（書き換え ' + n5 + '人・' + has + '）');
    errs.push(...p.errs); await p.context().close(); }
  // 4
  for (const en of [false, true]) for (const [w, h] of [[320, 568], [375, 667], [390, 844]]) {
    const p = await open(b, w, h, en), rows = [];
    for (const jobs of [['warrior', 'samurai', 'archer', 'witch'], ['knight', 'cleric', 'monk', 'samurai']]) {
      await battle(p, jobs);
      for (const j of jobs) { rows.push(await p.evaluate((j) => { const R = window.__rb, u = R.grid.flat().find((x) => x && x.job === j); document.querySelector('#board .tok[data-id="' + u.uid + '"]').click(); return u.uid; }, j)); await p.waitForTimeout(250);
        rows[rows.length - 1] = await p.evaluate((j) => { const pk = document.getElementById('peek'), e = pk.querySelector('.pk-chg'); if (!e || pk.hidden) return { j, none: 1 }; const a = pk.getBoundingClientRect(), r = e.getBoundingClientRect(); return { j, t: e.textContent, in: r.top >= a.top && r.bottom <= a.bottom + 0.5 && r.right <= a.right && r.left >= a.left, by: +(a.bottom - r.bottom).toFixed(1), h: Math.round(r.height), tag: Math.max(...[...pk.querySelectorAll('.uc-tag')].map((x) => x.scrollHeight)), ov: (() => { const id = pk.querySelector('.uc-tags'), L = [...id.children].map((x) => x.getBoundingClientRect()); return L.some((q) => q.right > r.left && q.left < r.right && q.bottom > r.top && q.top < r.bottom); })(), grid: +(a.bottom - pk.querySelector('.pk-grid').getBoundingClientRect().bottom).toFixed(1) }; }, j);
        if (process.env.SHOT) await p.screenshot({ path: 'tests/out/v620_' + (en ? 'en' : 'ja') + '_' + w + '_' + j + '.png' });
        await p.evaluate(() => { const x = document.querySelector('#peek .pk-x'); if (x) x.click(); }); await p.waitForTimeout(80); }
    }
    const want = (r) => (r.t || '') === (BIG.includes(r.j) ? (en ? 'Chg 3: +150%' : '溜め3つで+150%') : (en ? 'Chg 1: +100%' : '溜め1つで+100%'));
    ok(rows.length === 8 && rows.every((r) => !r.none && r.in && !r.ov && r.tag <= 26 && want(r) && (!en || !/[ぁ-んァ-ヶ一-龠]/.test(r.t))), '4 詳細の溜めの行 ' + (en ? '英語 ' : '日本語 ') + w + '×' + h + ' ' + JSON.stringify(rows.filter((r) => r.none || !r.in || r.ov || r.tag > 26 || !want(r)).concat(rows.slice(0, 2))));
    errs.push(...p.errs); await p.context().close(); }
  ok(!errs.length, '6 エラーなし ' + errs.join(' / '));
  await b.close(); console.log(fail ? '不合格 ' + fail + ' 件' : '全て合格'); process.exit(fail ? 1 : 0);
})();
