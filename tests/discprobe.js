// 開示の前後で盤面（敵・列・マス・仲間・枠）が動くかを測る道具（計測用。run-all には入れない）
//   使い方：node tests/discprobe.js [出力フォルダ]
//   流れ A：チュートリアルを通し、戦闘中の各段で盤面の箱（x/y/w/h）を最初の段と比べる
//   流れ B：遠征の最初の戦闘：陣立て → 戦闘開始（地点の帯）→ 初回のヒント札 → 閉じる → 敵の詳細 → 仲間の詳細 → 勝利の直前と直後
//   出力：動いた所の一覧（場面・要素・差px）と、各場面の画面写真
const fs = require('fs'), path = require('path');
const { launch, testPage, tutWalk } = require('./_env');
const OUT = process.argv[2] || '/tmp/discprobe'; fs.mkdirSync(OUT, { recursive: true });
const url = testPage({ html: fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'), name: 'discprobe.html' });
const SIZES = (process.env.SIZES || '320x568,375x667,390x844').split(',').map((s) => s.split('x').map(Number));
const SNAP = () => {
  const o = {}, $ = (id) => document.getElementById(id);
  const R = (k, e) => { if (!e || e.offsetParent === null) return; const r = e.getBoundingClientRect(); if (!r.width && !r.height) return; o[k] = [r.x, r.y, r.width, r.height].map((v) => Math.round(v)); };
  const an = document.getAnimations().map((a) => { const t = a.currentTime, run = a.playState === 'running'; try { a.pause(); a.currentTime = 0; } catch (e) { /* */ } return { a, t, run }; });   // 揺れ（呼吸の動き）を止めた位置で測る
  R('敵の舞台', $('stage')); R('敵の絵', $('eart')); R('盤', $('board'));
  document.querySelectorAll('#board .strip').forEach((e, i) => R('列' + i, e));
  document.querySelectorAll('#board .slot').forEach((e) => R('マス' + e.dataset.r + e.dataset.c, e));
  document.querySelectorAll('#board .slot .tok').forEach((e) => { const s = e.closest('.slot'); R('仲間@' + s.dataset.r + s.dataset.c, e); o.cls = o.cls || {}; o.cls['仲間@' + s.dataset.r + s.dataset.c] = e.className + ' | ' + getComputedStyle(e).transform; });
  o.info = { fit: $('app').classList.contains('fit'), cell: $('board').style.getPropertyValue('--cell'), stH: Math.round($('stage').getBoundingClientRect().height), tip: !$('tip').hidden, sh: document.documentElement.scrollHeight, cls: $('app').className, bookH: Math.round($('book').getBoundingClientRect().height), dockH: Math.round($('dock').getBoundingClientRect().height), dockTop: Math.round($('dock').getBoundingClientRect().top), bookC: $('book').className + ':' + $('book').innerHTML.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 60), bookSH: $('book').style.height };
  R('記録の枠', $('book')); R('下のボタンの段', $('dock'));
  an.forEach(({ a, t, run }) => { try { a.currentTime = t; if (run) a.play(); } catch (e) { /* */ } });
  return o;
};
function diff(a, b) {   // 記録の枠・下のボタンの段は盤面ではないので差に入れない（大きさは別に出す）   // a→b で動いた要素（両方にあるものだけ。位置が変わったマスの仲間は「仲間@rc」が別名になるので比べない）
  const d = [];
  for (const k of Object.keys(a)) if (k !== 'info' && k !== 'cls' && b[k] && !/記録の枠|下のボタンの段/.test(k)) { const m = a[k].map((v, i) => b[k][i] - v); if (m.some((v) => Math.abs(v) > 0)) d.push(k + ' ' + JSON.stringify(m) + (a.cls && a.cls[k] ? '  〔' + a.cls[k] + ' → ' + ((b.cls || {})[k] || '') + '〕' : '')); }
  return d;
}
(async () => {
  const b = await launch({ files: true }); const rep = [];
  for (const [W, H] of SIZES) {
    const tag = W + 'x' + H;
    // ---- A チュートリアル
    {
      const ctx = await b.newContext({ viewport: { width: W, height: H }, isMobile: true, hasTouch: true });
      const p = await ctx.newPage();
      await p.goto(url); await p.waitForTimeout(400); await p.click('#cover'); await p.waitForTimeout(300); await p.click('#beginTut'); await p.waitForTimeout(1300);
      let base = null, n = 0;
      await tutWalk(p, 'free', async (pp, st) => {
        n++; await pp.waitForTimeout(450);   // 開いた窓の動きが落ち着いてから
        const s = await pp.evaluate(SNAP), ph = await pp.evaluate(() => window.__rb && window.__rb.phase);
        if (ph === 'prep' || !s['盤']) return;
        if (!base) { base = { s, n, t: st.text }; await pp.screenshot({ path: OUT + '/' + tag + '_A_base.png' }); return; }
        const d = diff(base.s, s);
        if (d.length) { rep.push({ tag, flow: 'A チュートリアル', at: n + '「' + st.text.slice(0, 16) + '」', vs: base.n + '「' + base.t.slice(0, 12) + '」', d }); await pp.screenshot({ path: OUT + '/' + tag + '_A_' + n + '.png' }); }
      });
      await ctx.close();
    }
    // ---- B 遠征の最初の戦闘
    {
      const ctx = await b.newContext({ viewport: { width: W, height: H }, isMobile: true, hasTouch: true });
      await ctx.addInitScript(() => { try { localStorage.setItem('rb-exp', JSON.stringify({ runs: 1, best: 6 })); } catch (e) { /* */ } });
      const p = await ctx.newPage();
      await p.goto(url); await p.waitForTimeout(400); await p.click('#cover'); await p.waitForTimeout(300); await p.click('#begin'); await p.waitForTimeout(1000);
      await p.click('#rvCards .rv-card[data-i="0"], #rvCards .rv-cta').catch(() => {}); await p.waitForTimeout(1200);
      for (let i = 0; i < 4; i++) { if (await p.evaluate(() => !!(window.__rb.run && window.__rb.run.map))) break; await p.evaluate(() => { const g = document.getElementById('rvGo'); if (g && g.getBoundingClientRect().width > 0) g.click(); else { const c = document.querySelector('#rvCards .rv-card[data-i="0"], #rvCards .rv-cta'); if (c) c.click(); } }); await p.waitForTimeout(900); }
      await p.evaluate(() => { const R = window.__rb; const ids = Object.keys(R.run.map).filter((id) => R.run.map[id].foe && R.routeChoice(id).type === 'battle'); const id = ids[0]; const c = R.routeChoice(id); R.run.node = c.step - 1; R.run.enemy = R.expEnemy(c.step, c.variant, R.run.map[id].foe); document.getElementById('runv').hidden = true; R.toPrepForTest(); });
      await p.waitForTimeout(1500);
      const snaps = [];
      const shot = async (name) => { await p.waitForTimeout(400); const s = await p.evaluate(SNAP); const vis = await p.evaluate(() => ['tip', 'chapter', 'coach', 'peek', 'foeSheet', 'esheet'].filter((id) => { const e = document.getElementById(id); return e && !e.hidden && e.offsetParent !== null; }).join(',')); snaps.push({ name, s, vis }); await p.screenshot({ path: OUT + '/' + tag + '_B_' + snaps.length + '.png' }); };
      await shot('陣立て');
      await p.click('#btnStart'); await p.waitForTimeout(250); await shot('戦闘開始の直後（地点の帯）');
      for (let i = 0; i < 12; i++) { const v = await p.evaluate(() => { const t = document.getElementById('tip'); return t && !t.hidden; }); if (v) break; await p.waitForTimeout(400); }
      await shot('初回のヒント札が開いている');
      await p.evaluate(() => { const t = document.getElementById('tip'); const btn = t && t.querySelector('button'); if (btn) btn.click(); });
      await p.waitForTimeout(800); await shot('ヒント札を閉じたあと（判断の場面）');
      await p.evaluate(() => { const t = document.getElementById('tip'); if (t && !t.hidden) { const btn = t.querySelector('button'); if (btn) btn.click(); } });
      await p.waitForTimeout(600); await shot('判断の場面（落ち着いたあと）');
      await p.click('#stage', { position: { x: 30, y: 60 } }).catch(() => {}); await shot('敵の詳細を開いた');
      await p.keyboard.press('Escape'); await p.evaluate(() => { document.querySelectorAll('.sheet-x, #esClose, .es-close').forEach((e) => e.click()); }); await p.waitForTimeout(500); await shot('敵の詳細を閉じた');
      const tk = await p.evaluate(() => { const t = document.querySelector('#board .slot .tok'); if (!t) return null; const r = t.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
      if (tk) { await p.touchscreen.tap(tk.x, tk.y); await shot('仲間をタップ（仲間の詳細）'); await p.touchscreen.tap(tk.x, tk.y); await p.waitForTimeout(400); }
      await p.evaluate(() => { const R = window.__rb; R.enemy.hp = 1; R.render(); });
      await shot('勝利の直前');
      await p.evaluate(() => { const x = document.getElementById('btnStay'); if (x && !x.hidden) x.click(); });
      for (let i = 0; i < 20; i++) { await p.waitForTimeout(300); const won = await p.evaluate(() => window.__rb.phase !== 'choose' && window.__rb.enemy && window.__rb.enemy.hp <= 0); if (won) break; }
      await p.waitForTimeout(200); await shot('勝利の直後（勝利画面への遷移の前）');
      for (let i = 1; i < snaps.length; i++) {
        const d = diff(snaps[i - 1].s, snaps[i].s);
        rep.push({ tag, flow: 'B 遠征の戦闘', info: [snaps[i - 1].s.info, snaps[i].s.info], at: snaps[i - 1].name + ' → ' + snaps[i].name, vis: snaps[i].vis, d, below: ['記録の枠', '下のボタンの段'].map((k) => k + (snaps[i].s[k] ? snaps[i].s[k][3] : '-')).join(' ') });
      }
      await ctx.close();
    }
  }
  fs.writeFileSync(OUT + '/report.json', JSON.stringify(rep, null, 1));
  if (process.env.INFO) for (const r of rep) if (r.info) console.log('INFO', r.at, JSON.stringify(r.info));
  for (const r of rep) console.log(r.tag, r.flow, r.at, r.vs ? '（基準 ' + r.vs + '）' : '', r.vis ? '[見えている：' + r.vis + ']' : '', r.below || '', '\n   ', r.d.length ? r.d.slice(0, 8).join('\n    ') + (r.d.length > 8 ? '\n    ほか ' + (r.d.length - 8) : '') : '動きなし');
  await b.close();
})();
