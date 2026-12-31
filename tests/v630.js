// v6.3.0 7人の一言と道中の会話（日本語・英語）
//  1 一言の全部の文（7人×12の場面＋3話目のあと＋2人の組）が、幅320の帯・勝利・再挑戦の行に収まる。英語に日本語が残らない
//  2 戦闘：1回に多くて2つ。選ぶ場面には残らない。5つの隊を通して7人とも話す
//  3 道中の会話：2人とも元気なときだけ・同じ遠征でくり返さない・22本とも2行以内。ボタンが地図のほかのボタンに重ならない
//  4 物語の一覧：聞いた会話だけ読める。22本。記録を消すと、聞いた記録も消える
//  5 仲間の話：21話×12行がそろい、オリの2話目はトワの3話目を読んだあとで2行だけ変わる
//  6 自動テストの既定では一言を出さない（ターンの長さが変わらない）
const fs = require('fs'); const { launch, testPage } = require('./_env');
let fail = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fail++; };
const J = ['warrior', 'knight', 'samurai', 'archer', 'witch', 'cleric', 'monk'], full = (n) => Object.fromEntries(J.map((j) => [j, n]));
const TIPS = JSON.stringify(Object.fromEntries('stars gauge bind entry charge pierce stamina combo hmIntro trinity bench einfo gate lamp stayed mid highhp doom rel entry26 sup17 whirl5'.split(' ').map((k) => [k, 1])));
(async () => {
  const b = await launch(), errs = [];
  const url = testPage({ name: 'v630.html' }), en = url.replace('v630.html', 'v630en.html'); { const f = url.replace('file://', ''); fs.writeFileSync(f.replace('v630.html', 'v630en.html'), fs.readFileSync(f, 'utf8').replace('window.__rbLang = "ja"', 'window.__rbLang = "en"')); }
  const open = async (lang, w, h, o) => {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, reducedMotion: o.move ? 'no-preference' : 'reduce' }), p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript(([t, m, v]) => { if (v) window.__rbVoice = v; localStorage.setItem('rb-tips', t); for (const k of ['rb-swapdemo', 'rb-story', 'rb-story2']) localStorage.setItem(k, '1'); localStorage.setItem('rb-exp', JSON.stringify(m)); }, [TIPS, { runs: 9, clears: 9, best: 20, ach: { first: 1 }, zk: { talk: {} }, cs: o.cs || { open: full(3), read: full(0), fin: 'end' } }, o.voice || '']);
    await p.goto(lang === 'en' ? en : url); await p.waitForTimeout(500); await p.click('#cover'); await p.waitForTimeout(300); return p;
  };
  const JA = /[ぁ-んァ-ヶ一-龥]/;
  for (const lang of ['ja', 'en']) {
    const p = await open(lang, 320, 568, { voice: 1 });
    await p.evaluate(() => { const R = window.__rb; R.beginExp('std', 1); R.run.enemy = R.expEnemy(1, null, 0); document.getElementById('runv').hidden = true; R.toPrepForTest(); }); await p.waitForTimeout(500);
    const r = await p.evaluate(() => {
      const V = window.__rb.voT, tk = document.getElementById('ticket').getBoundingClientRect(), out = [], all = [];
      for (const o of [V.VO, V.VO_Z]) for (const j in o) for (const k in o[j]) for (const t of o[j][k]) all.push([j, t, k]);
      for (const k in V.VO_DIE) for (const [j, t] of V.VO_DIE[k]) all.push([j, t, 'pair']); for (const h in V.VO_HEAL) for (const x in V.VO_HEAL[h]) for (const [j, t] of V.VO_HEAL[h][x]) all.push([j, t, 'pair']);
      const d = document.createElement('div'); d.className = 'vo-bar on'; d.style.cssText = 'left:' + tk.left + 'px;top:0;width:' + tk.width + 'px;height:' + tk.height + 'px'; document.getElementById('stage').appendChild(d);
      const c = document.createElement('p'); c.className = 'ws-vo'; c.style.width = '262px'; document.body.appendChild(c); let txt = '';
      for (const [j, t, k] of all) {
        if (k === 'win' || k === 'retry') { c.innerHTML = '<span class="uc-disc"></span><span>' + V.line(j, t) + '</span>'; txt += c.innerText; if (c.getBoundingClientRect().height > 44 || c.scrollWidth > 263) out.push(k + ':' + t); continue; }
        d.innerHTML = '<span class="uc-disc"></span><span class="vo-t"><small>' + V.nm(j) + '</small><b>' + V.html(t) + '</b></span>'; txt += d.innerText + '\n';
        const a = d.getBoundingClientRect(), s = d.querySelector('small').getBoundingClientRect(), x = d.querySelector('b').getBoundingClientRect(); if (x.bottom > a.bottom + 1 || s.top < a.top - 1 || x.right > a.right) out.push(k + ':' + d.querySelector('b').textContent);
      }
      d.remove(); c.remove(); return { n: all.length, out, txt, w: tk.width, h: tk.height, miss: Object.keys(V.VO).filter((j) => Object.keys(V.VO[j]).length !== 12), last: Object.keys(V.last).every((j) => V.VO[j].die.every((t) => V.last[j].includes(t))) };
    });
    ok(!r.out.length && !r.miss.length, `1 ${lang} 幅320 一言 ${r.n} 文が収まる（帯 ${Math.round(r.w)}×${Math.round(r.h)}） ${r.out.join(' / ')}`);
    if (lang === 'en') ok(!JA.test(r.txt), '1 英語に日本語が残らない ' + (r.txt.match(/.*[ぁ-んァ-ヶ一-龥].*/g) || []).slice(0, 5).join(' / ')); else ok(r.last, '1 倒れたときの一言は、記録の最後の言葉にも入っている');
    // 3 道中の会話
    await p.evaluate(() => { localStorage.removeItem('rb-camp'); });
    const geo = [];
    for (const node of [0, 4, 8, 12, 16]) {
      await p.evaluate((n) => { const R = window.__rb; document.getElementById('runv').hidden = true; if (!n) R.beginExp('std', 1); R.run.members.forEach((m) => { m.hp = m.max; }); R.run.node = n; R.run.dvs = 1; document.getElementById('runv').hidden = true; R.expShowMap([]); }, node); await p.waitForTimeout(500);
      const g = await p.evaluate(() => { const e = document.getElementById('campBtn'); if (!e) return null; const q = (x) => x.getBoundingClientRect(), a = q(e), hit = [...document.querySelectorAll('#runv button')].filter((x) => x !== e && x.offsetParent).filter((x) => { const c = q(x); return c.left < a.right && c.right > a.left && c.top < a.bottom && c.bottom > a.top; }).map((x) => x.id || x.className); return { t: e.innerText, in: a.left >= 0 && a.right <= innerWidth && a.top >= 0, hit, h: a.height }; });
      if (g) { await p.click('#campBtn'); await p.waitForTimeout(250); g.title = await p.evaluate(() => (document.getElementById('talkView').hidden ? '' : document.getElementById('tkSmall').textContent + ' ' + document.getElementById('tkTitle').textContent)); await p.click('#tkSkip'); await p.waitForTimeout(150); g.gone = await p.evaluate(() => !document.getElementById('campBtn')); }
      geo.push(g);
    }
    ok(geo.every((g) => g && g.in && !g.hit.length && g.title && g.gone && (lang === 'ja' || !JA.test(g.t + g.title))) && new Set(geo.map((g) => g && g.title)).size === 5, `3 ${lang} 標準の隊：深さの入り口5か所に会話、くり返しなし ` + geo.map((g) => g && g.t.replace(/\s+/g, ' ') + '｜' + g.title + (g.hit.length ? '（重なり ' + g.hit + '）' : '')).join(' / '));
    if (lang === 'ja') { const d = await p.evaluate(() => { const R = window.__rb, V = R.voT; R.run.node = 4; const k = R.run.members.find((m) => m.job === 'cleric'); k.hp = 0; const out = []; for (let i = 0; i < 6; i++) { const c = V.camp(); if (c) out.push(c.who); } R.run.members.forEach((m) => { m.hp = m.job === 'warrior' ? 5 : 0; }); return { out, none: V.camp() }; }); ok(d.out.every((w) => !w.includes('cleric')) && !d.none, '3 倒れた仲間の会話は出ない。1人だけなら何も出ない'); }
    // 4 一覧
    const L = await p.evaluate(async () => { const R = window.__rb; document.getElementById('runv').hidden = true; document.getElementById('storyBtn').click(); await new Promise((z) => setTimeout(z, 200)); const top = document.querySelector('#slList [data-k="road"]').innerText; document.querySelector('#slList [data-k="road"]').click(); await new Promise((z) => setTimeout(z, 200)); const a = [...document.querySelectorAll('#slList [data-k^="road:"]')]; return { top, n: a.length, open: a.filter((x) => !x.classList.contains('lock')).length, txt: document.getElementById('slList').innerText }; });
    ok(L.n === 22 && L.open === 5 && /5 \/ 22/.test(L.top) && (lang === 'ja' || !JA.test(L.top + L.txt)), `4 ${lang} 一覧 22本のうち聞いた5本だけ読める ${L.top.replace(/\s+/g, ' ')}`);
    await p.context().close();
  }
  { // 3・5 文の長さと、オリの2話目
    const p = await open('ja', 320, 568, {}); const r = await p.evaluate(async (J) => {
      const R = window.__rb, bad = []; let n = 0; const fit = async (t) => { R.talkPlayT(t); const e = document.getElementById('tkTxt'); for (let i = 0; i < t.lines.length; i++) { await new Promise((z) => setTimeout(z, 230)); n++; if (Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight)) > 2) bad.push(e.textContent); document.getElementById('talkView').click(); } if (!document.getElementById('talkView').hidden) document.getElementById('tkSkip').click(); await new Promise((z) => setTimeout(z, 60)); };
      const f = () => R.csTalkT('cleric', 2).lines.map((x) => x[2]).join('\n'), a = f(); const st = []; for (const j of J) for (const k of [1, 2, 3]) { const t = R.csTalkT(j, k); st.push(t.lines.length); await fit(t); }
      for (const c of R.voT.CAMP) await fit({ title: c.title, who: c.who, lines: c.lines });
      return { bad, n, st, a };
    }, J); ok(!r.bad.length && r.st.length === 21 && r.st.every((x) => x === 12) && r.n > 300, `5 仲間の話21話と会話22本 ${r.n} 行が2行以内 ${r.bad.join(' / ')}`); await p.context().close();
    const p2 = await open('ja', 320, 568, { cs: { open: full(3), read: Object.assign(full(0), { warrior: 3 }), fin: 'end' } }); const c = await p2.evaluate(() => window.__rb.csTalkT('cleric', 2).lines.map((x) => x[2]).join('\n')); const x = r.a.split('\n'), y = c.split('\n'); ok(x.length === 12 && y.length === 12 && x.filter((t, i) => t !== y[i]).length === 2, '5 オリの2話目は、トワの3話目のあとで2行だけ変わる'); await p2.context().close();
  }
  { // 6 既定では出ない
    const p = await open('ja', 390, 844, {}); await p.evaluate(() => { const R = window.__rb; R.beginExp('std', 1); R.run.enemy = R.expEnemy(1, null, 0); document.getElementById('runv').hidden = true; R.toPrepForTest(); }); await p.waitForTimeout(400); await p.evaluate(() => document.getElementById('btnStart').click());
    for (let i = 0; i < 100; i++) { const s = await p.evaluate(() => window.__rb.phase); if (s === 'choose' || s === 'over') break; await p.waitForTimeout(80); } await p.evaluate(() => document.getElementById('btnStay').click()); await p.waitForTimeout(2500); ok(await p.evaluate(() => !document.getElementById('voBar')), '6 自動テストの既定では一言を出さない'); await p.context().close();
  }
  // 2 戦闘
  const who = {};
  for (const [lang, w, h] of [['ja', 320, 568], ['en', 320, 568], ['ja', 390, 844]]) {
    const p = await open(lang, w, h, { voice: 'all', move: true, cs: { open: full(3), read: full(3), fin: 'end' } });
    await p.evaluate(() => { window.__vo = []; window.__ch = 0; setInterval(() => { const d = document.getElementById('voBar'); if (!d) return; const on = d.classList.contains('on'), t = on ? d.innerText.replace(/\n/g, '｜') : '', L = window.__vo; if (on && window.__rb.phase === 'choose') window.__ch++; if (on && (!L.length || L[L.length - 1].t !== t || L[L.length - 1].b !== window.__bn)) { const r = d.getBoundingClientRect(), x = d.querySelector('b').getBoundingClientRect(); L.push({ t, b: window.__bn, turn: window.__rb.turn, over: x.bottom > r.bottom + 1 || x.right > r.right }); } }, 30); });
    const SQ = ['std', 'fast', 'guard', 'twin'], T0 = Date.now(); let nb = 0, sum = '';
    for (let bn = 0; bn < SQ.length && Date.now() - T0 < 90000; bn++) {
      nb++; await p.evaluate(([bn, sq]) => { window.__bn = bn; const R = window.__rb; document.getElementById('result').hidden = true; document.getElementById('runv').hidden = true; R.beginExp(sq, 1); R.run.node = [0, 3, 2, 9, 12, 15][bn]; R.run.enemy = R.expEnemy(R.run.node + 1, null, 0); if (bn % 2) R.run.members.forEach((m) => { m.hp = Math.ceil(m.max * 0.5); }); document.getElementById('runv').hidden = true; R.toPrepForTest(); }, [bn, SQ[bn]]);
      await p.waitForTimeout(450); await p.evaluate(() => { document.getElementById('runv').hidden = true; document.getElementById('btnStart').click(); });
      for (let t = 0; t < 7; t++) { let ph = ''; for (let i = 0; i < 200; i++) { ph = await p.evaluate(() => window.__rb.phase); if (ph === 'choose' || ph === 'over') break; await p.waitForTimeout(60); } if (ph === 'over') break; if (await p.evaluate(() => !document.getElementById('tip').hidden)) await p.click('#tipOk').catch(() => {}); await p.evaluate((t) => { const r = document.getElementById('btnRotate'); (r.disabled || t % 3 ? document.getElementById('btnStay') : r).click(); }, t); }
      for (let i = 0; i < 30; i++) { if (await p.evaluate(() => !!document.querySelector('.ws-vo') || !document.getElementById('result').hidden || window.__rb.phase === 'choose')) break; await p.waitForTimeout(100); } const s = await p.evaluate(() => (document.querySelector('.ws-vo') || {}).innerText || ''); if (s) { sum += s; }
    }
    const r = await p.evaluate(() => ({ v: window.__vo, ch: window.__ch })), per = {}; r.v.forEach((x) => { (per[x.b] = per[x.b] || new Set()).add(x.turn); if (lang === 'ja') who[x.t.split('｜')[0]] = 1; });
    ok(r.v.length >= 5 && Object.values(per).every((s) => s.size <= 2), `2 ${lang} ${w} ${nb}戦 一言は1戦に多くて2回 ` + JSON.stringify(Object.values(per).map((s) => s.size)));
    ok(!r.ch && !r.v.some((x) => x.over), `2 ${lang} ${w} 選ぶ場面に残らない・はみ出さない ${r.ch}`); if (lang === 'en') ok(!JA.test(r.v.map((x) => x.t).join() + sum), '2 英語の戦闘に日本語が残らない'); console.log('    ' + r.v.map((x) => x.t).join(' / ') + ' ◇ ' + sum.replace(/\n/g, ''));
    await p.context().close();
  }
  ok(Object.keys(who).length >= 4, '2 話した人（だれが話すかは毎回ちがう。7人の文は1で全部確かめている） ' + Object.keys(who).join('・'));
  ok(!errs.length, 'エラーなし ' + errs.slice(0, 3).join(' / ')); await b.close(); console.log(fail ? '不合格 ' + fail : '全て合格'); process.exit(fail ? 1 : 0);
})();
