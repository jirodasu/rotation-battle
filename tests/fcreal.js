// v5.10.44 調べもの（合否なし・run-all には入れない）：本当の遠征の流れで、ボタンの予告と実際の結果を毎ターン突き合わせる。node tests/fcreal.js .   RUNS=回数 RMOFF=1（演出あり）
// 本当の遠征の流れ（地図→陣立て→戦闘→報酬・休息→…）で、ボタンに出ている予告と実際の結果を毎ターン突き合わせる調べもの
//   node fcreal.js <作業フォルダ>   RUNS=回数  SEED=乱数
const path = require('path'); process.chdir(process.argv[2]);
const { launch, testPage } = require(path.resolve('tests/_env'));
const RUNS = +(process.env.RUNS || 3); let seed = +(process.env.SEED || 11);
const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const TIPS = '{"stars":1,"gauge":1,"bind":1,"entry":1,"charge":1,"pierce":1,"stamina":1,"trinity":1,"bench":1,"combo":1,"hmIntro":1,"lamp":1,"rel":1,"stayed":1,"mid":1}';
(async () => {
  const b = await launch(); const bad = [], stat = { runs: 0, battles: 0, turns: 0, cmp: 0 };
  for (let r = 0; r < RUNS; r++) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: process.env.RMOFF ? 'no-preference' : 'reduce' }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('dialog', (d) => d.dismiss().catch(() => {}));
    await p.addInitScript((t) => { try { if (sessionStorage.getItem('s')) return; sessionStorage.setItem('s', '1'); ['rb-swapdemo', 'rb-ending', 'rb-story', 'rb-firstmap'].forEach((k) => localStorage.setItem(k, '1')); } catch (e) { /* */ } }, TIPS);
    await p.goto(testPage({ name: 'fcreal' + r + '.html' }) + (process.env.Q ? '?' + process.env.Q : ''));   // Q=charge：溜めの試作で測る await p.waitForTimeout(400); await p.click('#cover').catch(() => {}); await p.waitForTimeout(300);
    await p.evaluate(() => document.getElementById('begin').click()); await p.waitForTimeout(800); stat.runs++;
    let lastTurnKey = '', idle = 0;
    for (let step = 0; step < 700; step++) {
      const st = await p.evaluate(() => { const $ = (i) => document.getElementById(i), R = window.__rb, vis = (e) => e && !e.hidden && e.offsetParent !== null;
        return { ph: R && R.phase, tip: !$('tip').hidden, choose: vis($('btnStay')) && R.phase === 'choose', prep: vis($('btnStart')) && R.phase === 'prep', res: vis($('result')), cover: vis($('cover')), runv: vis($('runv')), turn: R && R.turn, ended: !!(R && !R.run) }; }).catch(() => null);
      if (!st) break;
      if (st.cover && step > 5) break;   // 遠征が終わってタイトルに戻った
      if (st.tip && !(st.choose && rnd() < 0.7)) { await p.evaluate(() => document.getElementById('tipOk').click()); await p.waitForTimeout(120); continue; }
      if (st.choose) {
        const smart = await p.evaluate(() => { const R = window.__rb, g = R.grid, e = R.enemy; if (!e || !e.pattern) return false; const L0 = R.outlook(R.grid, false, false), L1 = R.outlook(R.previewGrid(), true, true); const ko0 = L0.hurt.some((h) => h.ko), ko1 = L1.hurt.some((h) => h.ko); if (ko0 && !ko1) return true; if (!ko0 && ko1) return false; return L1.hurt.reduce((s, h) => s + h.d, 0) < L0.hurt.reduce((s, h) => s + h.d, 0); }).catch(() => false);
        const useRot = rnd() < 0.25 ? rnd() < 0.5 : smart;
        const snap = await p.evaluate((rot) => { const $ = (i) => document.getElementById(i), R = window.__rb; const rb = $('btnRotate'); const useRot = rot && !rb.disabled && !rb.hidden;
          const box = $(useRot ? 'ocRot' : 'ocStay'); const say = [...box.querySelectorAll('[data-say]')].map((e) => e.getAttribute('data-say'));
          const L = useRot ? R.outlook(R.previewGrid(), true, true) : R.outlook(R.grid, false, false);
          const us = R.units().map((x) => x.u); window.__snap = { us }; const chg = window.__rbChg ? window.__rbChg().charge : null;
          return { chg, tipOpen: !document.getElementById('tip').hidden, tipT: document.getElementById('tipT').textContent, useRot, say, maybe: L.o.maybe || L.foeMaybe || !!R.enemy.party, foe0: R.enemy.hp, hp0: us.map((u) => u.hp), names: us.map((u) => u.name), turn: R.turn, ename: R.enemy.name, node: R.run && R.run.node, relics: (R.run && R.run.relics || []).join('+') }; }, useRot);
        await p.evaluate((rot) => document.getElementById(rot ? 'btnRotate' : 'btnStay').click(), snap.useRot);
        for (let i = 0; i < 600; i++) { const ph = await p.evaluate(() => window.__rb.phase); if (ph === 'choose' || ph === 'over') break; await p.waitForTimeout(30); }
        await p.waitForTimeout(80);
        const af = await p.evaluate(() => ({ hp1: window.__snap.us.map((u) => u.hp), foe1: window.__rb.enemy.hp, ph: window.__rb.phase, turn: window.__rb.turn }));
        if (af.ph === 'choose' && af.turn === snap.turn) continue;   // 押せていない
        stat.turns++;
        if (snap.maybe) continue;
        if (snap.chg != null) { const k = (snap.useRot ? 'rot' : 'stay') + snap.chg; stat.chg = stat.chg || {}; stat.chg[k] = (stat.chg[k] || 0) + 1; }
        stat.cmp++; if (snap.tipOpen) stat.withTip = (stat.withTip || 0) + 1;
        const won = af.ph === 'over';
        const where = (snap.tipOpen ? '［案内「' + snap.tipT + '」を開いたまま］' : '') + snap.ename + ' 地点' + (snap.node + 1) + ' T' + snap.turn + ' ' + (snap.useRot ? '回す' : '回さない') + (snap.relics ? ' [' + snap.relics + ']' : '');
        snap.say.forEach((s) => {
          let m = s.match(/^敵 HP (\d+)から(\d+)/); if (m) { if (+m[2] !== af.foe1 && !(+m[2] === 0 && af.foe1 <= 0)) { const x = { where, 予告: s, 実際: '敵 ' + af.foe1 }; bad.push(x); console.log('ずれ', JSON.stringify(x)); } return; }
          m = s.match(/^(\S+) HP (\d+)から(-?\d+)/); if (m && !won) { const i = snap.names.indexOf(m[1]); if (i >= 0 && Math.max(0, +m[3]) !== Math.max(0, af.hp1[i]) && !(/倒れる/.test(s) && af.hp1[i] <= 0)) { const x = { where, 予告: s, 実際: m[1] + ' ' + af.hp1[i] }; bad.push(x); console.log('ずれ', JSON.stringify(x)); } }
        });
        continue;
      }
      if (st.prep) { if (rnd() < 0.15) { await p.evaluate(() => { const b = document.getElementById('btnPrepRot'); if (b && !b.hidden && !b.disabled) b.click(); }); await p.waitForTimeout(200); } await p.evaluate(() => document.getElementById('btnStart').click()); stat.battles++; await p.waitForTimeout(400); continue; }
      if (await p.evaluate(() => { const n = document.getElementById('next'); return !!n && !n.hidden && n.offsetParent !== null; })) { await p.evaluate(() => document.getElementById('next').click()); await p.waitForTimeout(500); continue; }
      if (st.res) { await p.evaluate(() => { const n = document.getElementById('next'); if (n && !n.hidden) n.click(); }); await p.waitForTimeout(500); continue; }
      if (st.ph === 'resolve') { await p.waitForTimeout(100); continue; }
      // 地図・報酬・休息・出来事：押せる物から1つ（地図の地点・札・主なボタンを優先）
      const did = await p.evaluate((x) => {
        const shown = (e) => { const r = e.getBoundingClientRect(); if (r.width < 4 || r.height < 4) return false; for (let y = e; y && y.nodeType === 1; y = y.parentElement) { const c = getComputedStyle(y); if (c.display === 'none' || c.visibility === 'hidden') return false; } const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!t && (t === e || e.contains(t)); };
        const pick = (sel) => [...document.querySelectorAll(sel)].filter((e) => !e.disabled && shown(e) && !/削除|リセット|やめる|あきらめ|English|タイトル/.test(e.textContent) && !['homeBtn', 'setReset', 'snd', 'installBtn', 'coQuit'].includes(e.id));
        let c = pick('#hmGo, #runv .rv-card:not(.done):not(.locked), #runv .node.open, #runv .node.next, #runv [data-go]');
        if (!c.length) c = pick('#runv button.gold, #runv .btn.gold, #runv button.primary, #rvGo, #runv .rv-skip');
        if (!c.length) c = pick('#runv button, #runv [role=button]');
        if (!c.length) c = pick('.sheet:not([hidden]) button, button.gold');
        if (!c.length) c = pick('button, [role=button]').filter((e) => !['logBtn', 'spdBtn', 'helpBtn', 'rvHelp', 'rvMore', 'stage', 'zukanBtn', 'setBtn'].includes(e.id) && !e.classList.contains('slot'));
        if (!c.length) return '';
        const e = c[Math.floor(x * c.length)]; e.click(); return (e.id || e.className || e.tagName) + ':' + e.textContent.trim().slice(0, 12);
      }, rnd()).catch(() => '');
      if (!did) { idle++; if (idle > 40) { console.log('止まった', JSON.stringify(st)); console.log(await p.evaluate(() => [...document.querySelectorAll('button,[role=button]')].filter((e) => e.offsetParent && !e.disabled).map((e) => (e.id || e.className.split(' ')[0]) + ':' + e.textContent.trim().slice(0, 10)).join(' | '))); await p.screenshot({ path: '../fcstuck.jpg', type: 'jpeg', quality: 60 }); break; } } else idle = 0;
      await p.waitForTimeout(350);
    }
    console.log('遠征', r + 1, JSON.stringify(stat), '不一致', bad.length);
    if (errs.length) console.log('ERR', errs.slice(0, 3).join(' / '));
    await ctx.close();
  }
  await b.close();
  console.log(JSON.stringify(stat), '不一致', bad.length);
  bad.slice(0, 20).forEach((x) => console.log('  ', JSON.stringify(x)));
})();
