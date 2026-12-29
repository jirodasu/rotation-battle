// v6.0.0 深さごとの物語・灯を持つ人の選択・2つの結末・道中のひとこと
//  1 深さ1〜4を越えた地図で、主役7人それぞれの物語が出る。どの枚も文が画面からはみ出さず、ボタンと重ならない（320・375・390幅、日本語と英語）
//  2 深さ4のあとは、灯を持つ人を選ばないと先へ進まない（絵のタップ・Escでは進まない）。選んだ人が残る
//  3 結末は選び方で2つ。どちらも最後まで進み、「結果へ」で閉じる。見た記録が残り、タイトルの「物語」から読み返せる
//  4 地図の道中のひとことが、札・ボタン・「詳しく」と重ならない
//  5 同じ主役で2回目は、「ひと息」の1枚だけ。英語に日本語が残らない。ページのエラーなし
process.env.RB_STORY = '1';
const { launch, testPage } = require('./_env');
let ng = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) ng++; };
const EN = process.env.RB_LANG === 'en';
(async () => {
  const b = await launch(), url = testPage({ name: 't601' + (EN ? 'e' : '') + '.html' });
  for (const [w, h] of EN ? [[320, 568], [390, 844]] : [[320, 568], [375, 667], [390, 844]]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce', hasTouch: true }), p = await c.newPage(), errs = [], bad = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript(() => { ['rb-story', 'rb-story2', 'rb-swapdemo', 'rb-firstmap', 'rb-v6'].forEach((k) => localStorage.setItem(k, '1')); window.__rbDive = true; });
    await p.goto(url); await p.waitForTimeout(500);
    const chk = (tag, en) => p.evaluate(([tag, en]) => { const e = document.getElementById('stTxt'), g = document.createRange(), v = []; g.selectNodeContents(e); const r = g.getBoundingClientRect(); if (r.left < 4 || r.right > innerWidth - 4) v.push('横 ' + Math.round(r.left) + '-' + Math.round(r.right));
      [...document.querySelectorAll('#stGo,#stRest,#stAskX,#stAskY,#stTap')].forEach((b) => { if (b.hidden || !b.offsetParent || !b.textContent) return; const q = b.getBoundingClientRect(); if (q.bottom > innerHeight - 2 || q.top < r.bottom - 2) v.push(b.id + ' ' + Math.round(q.top) + '-' + Math.round(q.bottom) + ' 文' + Math.round(r.bottom)); });
      const t = document.getElementById('story').innerText; if (en && /[ぁ-んァ-ヶ一-龠]/.test(t)) v.push('日本語 ' + t.match(/.{0,10}[ぁ-んァ-ヶ一-龠].{0,10}/)[0]); if (/\{[XY]\}|undefined/.test(t)) v.push('名前の穴'); return v.length ? tag + ' ' + v.join(',') : ''; }, [tag, en]);
    const open = () => p.evaluate(() => !document.getElementById('story').hidden);
    const step = () => p.evaluate(() => { const g = document.getElementById('stGo'); (g.hidden ? document.getElementById('story') : g).click(); });
    let pages = 0, stuck = 0, second = true;
    for (const [sq, x, pick] of [['std', 'cleric', 'x'], ['fast', 'archer', 'y'], ['guard', 'knight', 'x'], ['twin', 'witch', 'y'], ['std', 'warrior', 'y'], ['std', 'samurai', 'x'], ['guard', 'monk', 'y']]) {
      await p.evaluate(([q, x]) => { __rb.beginExp(q, 1); document.getElementById('runv').hidden = true; __rb.run.ft = { [x]: 12 }; }, [sq, x]);
      for (const n of [4, 8, 12, 16]) {
        await p.evaluate((n) => __rb.goT(n), n); await p.waitForTimeout(60);
        let k = 0; for (; k < 8 && await open(); k++) { pages++; await p.waitForTimeout(40); const o = await chk([sq, x, n, k].join('-'), EN); if (o) bad.push(o);
          if (await p.evaluate(() => !document.getElementById('stAsk').hidden)) { await p.evaluate(() => document.getElementById('story').click()); await p.keyboard.press('Escape'); if (!(await p.evaluate(() => !document.getElementById('stAsk').hidden))) stuck++; await p.click(pick === 'x' ? '#stAskX' : '#stAskY'); } else await step(); await p.waitForTimeout(30); }
        if (k !== (n === 16 ? 5 : 4)) bad.push([sq, x, n].join('-') + ' 枚数 ' + k);
      }
      const r = await p.evaluate(() => [__rb.run.dvx, __rb.run.dvc].join()); if (r !== x + ',' + pick) bad.push('主役・選択 ' + r);
      for (const n of [1, 2, 3, 5, 6, 7, 9, 10, 11, 13, 14, 15, 17, 18, 19]) { await p.evaluate((n) => __rb.goT(n), n); await p.waitForTimeout(40);
        const q = await p.evaluate((en) => { const e = document.querySelector('.dv-road'), m = document.getElementById('rvMore'); if (!e) return 'ひとことが無い'; const g = document.createRange(); g.selectNodeContents(e); const a = g.getBoundingClientRect(), b = m.getBoundingClientRect(), go = document.getElementById('rvGo').getBoundingClientRect(), cs = [...document.querySelectorAll('#rvCards .rv-card')].pop().getBoundingClientRect();
          return (a.right > b.left + 1 && a.bottom > b.top && a.top < b.bottom ? '「詳しく」に重なる ' : '') + (a.top < cs.bottom - 1 ? '札に重なる ' : '') + (a.bottom > go.top + 1 ? 'ボタンに重なる ' : '') + (en && /[ぁ-んァ-ヶ一-龠]/.test(e.innerText) ? '日本語 ' : ''); }, EN); if (q) bad.push(['道', x, n, q].join(' ')); }
      if (x === 'cleric') { await p.evaluate(() => { __rb.beginExp('std', 1); document.getElementById('runv').hidden = true; __rb.run.ft = { cleric: 12 }; __rb.goT(4); }); await p.waitForTimeout(80); second = await p.evaluate(() => document.querySelectorAll('#stDots i').length === 1); await step(); }
    }
    ok(!bad.length, w + ' 1・4・5 物語 ' + pages + '枚と道中のひとこと ' + bad.length + '件 ' + bad.slice(0, 6).join(' ／ ')); ok(!stuck, w + ' 2 灯を持つ人は、選ぶまで進まない'); ok(second, w + ' 5 同じ主役の2回目は1枚だけ');
    for (const v of ['x', 'y']) { await p.evaluate((v) => { __rb.beginExp('std', 1); document.getElementById('runv').hidden = true; Object.assign(__rb.run, { ft: { warrior: 9 }, dvx: 'warrior', dvc: v }); __rb.openEndT([]); }, v); let k = 0; const e = []; for (; k < 9 && await open(); k++) { await p.waitForTimeout(40); const o = await chk('結末' + v + k, EN); if (o) e.push(o); await step(); await p.waitForTimeout(30); } ok(k === 6 && !e.length, w + ' 3 結末' + v + ' ' + k + '枚 ' + e.join(' ／ ')); }
    await p.reload(); await p.waitForTimeout(500); await p.evaluate(() => document.getElementById('cover').click()); await p.waitForTimeout(200);
    for (const k of ['dv1', 'dv4', 'endx', 'endy']) { await p.evaluate((k) => { if (document.getElementById('storyList').hidden) document.getElementById('storyBtn').click(); document.querySelector('[data-k=' + k + ']').click(); }, k); await p.waitForTimeout(100); let n = 0; const e = []; for (; n < 30 && await open(); n++) { const o = await chk('読み返し' + k + n, EN); if (o) e.push(o); await step(); await p.waitForTimeout(20); } ok(n >= 6 && n < 30 && !e.length, w + ' 3 読み返し ' + k + ' ' + n + '枚 ' + e.slice(0, 3).join(' ／ ')); }
    ok(!errs.length, w + ' 5 ページのエラーなし ' + errs.slice(0, 3).join(' / ')); await c.close();
  }
  await b.close();
  if (!EN) { console.log('-- 英語'); const r = require('child_process').spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { RB_LANG: 'en' }), stdio: 'inherit' }); if (r.status) ng++; }
  console.log(ng ? '不合格 ' + ng + ' 件' : '全て合格'); process.exit(ng ? 1 : 0);
})();
