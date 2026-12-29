// v5.10.52：開示で盤面を伸縮させない（指示書 2026-12-13）
//  320×568・375×667・390×844 の3つで、盤面（敵の舞台・敵の絵・盤・列・マス・仲間）の位置と大きさが、次の前後で 0px も変わらない
//  1 遠征の戦闘：陣立て → 戦闘開始の直後 → 最初の判断の場面 → 敵の詳細を開く → 閉じる → 仲間の詳細 → 勝利の直後
//    （以前：戦闘開始で舞台 +37〜+88px・マス 65→78px など、最初の判断で下のボタンの段が伸びて盤 -17〜-30px）
//  2 チュートリアル：戦闘中のどの段でも、最初の段と同じ（以前：320・375 で「回す」「回さない」が出ると盤 -17px）
//  3 仲間の大きさは、小さい画面でも陣立てと戦闘で同じ 1倍（以前は戦闘だけ 0.94 倍で、動きが出ると 1倍に戻っていた）
//  4 下のボタンの段の高さは、戦闘開始の時点で決まっている（あとから伸びない）。ページのエラーなし
//  ※敵の絵・仲間の呼吸の揺れ（アニメーション）は止めた位置で測る。行動の動きの最中は測らない
const fs = require('fs'), path = require('path');
const { launch, testPage, tutWalk, clickDock } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
const url = testPage({ html: fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'), name: 't51052.html' });
const SNAP = () => {
  const o = {}, $ = (id) => document.getElementById(id);
  const an = document.getAnimations().map((a) => { const t = a.currentTime, run = a.playState === 'running'; try { a.pause(); a.currentTime = 0; } catch (e) { /* */ } return { a, t, run }; });
  const R = (k, e) => { if (!e || e.offsetParent === null) return; const r = e.getBoundingClientRect(); if (!r.width && !r.height) return; o[k] = [r.x, r.y, r.width, r.height].map((v) => Math.round(v)); };
  R('舞台', $('stage')); R('敵の絵', $('eart')); R('盤', $('board'));
  document.querySelectorAll('#board .strip').forEach((e, i) => R('列' + i, e));
  document.querySelectorAll('#board .slot').forEach((e) => R('マス' + e.dataset.r + e.dataset.c, e));
  document.querySelectorAll('#board .slot .tok').forEach((e) => { const s = e.closest('.slot'); o['仲間' + s.dataset.r + s.dataset.c] = [e.offsetWidth, e.offsetHeight, getComputedStyle(e).scale]; });
  an.forEach(({ a, t, run }) => { try { a.currentTime = t; if (run) a.play(); } catch (e) { /* */ } });
  o.dock = $('dock').style.minHeight;
  return o;
};
const diff = (a, b) => Object.keys(a).filter((k) => k !== 'dock' && b[k] && JSON.stringify(a[k]) !== JSON.stringify(b[k])).map((k) => k + JSON.stringify(a[k]) + '→' + JSON.stringify(b[k]));
(async () => {
  const b = await launch({ files: true });
  for (const [W, H] of [[320, 568], [375, 667], [390, 844]]) {
    const tag = W + '×' + H;
    // 1
    {
      const ctx = await b.newContext({ viewport: { width: W, height: H }, isMobile: true, hasTouch: true });
      await ctx.addInitScript(() => { try { localStorage.setItem('rb-exp', JSON.stringify({ runs: 1, best: 6 })); } catch (e) { /* */ } });
      const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
      await p.goto(url); await p.waitForTimeout(400); await p.click('#cover'); await p.waitForTimeout(300); await p.click('#begin'); await p.waitForTimeout(1000);
      await p.click('#rvCards .rv-card[data-i="0"], #rvCards .rv-cta').catch(() => {}); await p.waitForTimeout(1200);
      for (let i = 0; i < 4; i++) { if (await p.evaluate(() => !!(window.__rb.run && window.__rb.run.map))) break; await p.evaluate(() => { const g = document.getElementById('rvGo'); if (g && g.getBoundingClientRect().width > 0) g.click(); else { const c = document.querySelector('#rvCards .rv-card[data-i="0"], #rvCards .rv-cta'); if (c) c.click(); } }); await p.waitForTimeout(900); }
      await p.evaluate(() => { const R = window.__rb; const ids = Object.keys(R.run.map).filter((id) => R.run.map[id].foe && R.routeChoice(id).type === 'battle'); const id = ids[0]; const c = R.routeChoice(id); R.run.node = c.step - 1; R.run.enemy = R.expEnemy(c.step, c.variant, R.run.map[id].foe); document.getElementById('runv').hidden = true; R.toPrepForTest(); });
      await p.waitForTimeout(1500);
      const S = [], at = async (name) => { await p.waitForTimeout(400); S.push({ name, s: await p.evaluate(SNAP) }); };
      await at('陣立て');
      await clickDock(p, '#btnStart'); await p.waitForTimeout(120); await at('戦闘開始の直後');
      for (let i = 0; i < 30; i++) { if (await p.evaluate(() => window.__rb.phase === 'choose' && !document.getElementById('btnStay').hidden)) break; await p.waitForTimeout(300); }
      await p.evaluate(() => { const t = document.getElementById('tip'); if (t && !t.hidden) t.querySelector('button').click(); });
      await at('最初の判断の場面');
      await p.click('#stage', { position: { x: 30, y: 60 } }).catch(() => {}); await at('敵の詳細');
      await p.keyboard.press('Escape'); await p.evaluate(() => { document.querySelectorAll('.sheet-x, #esClose, .es-close').forEach((e) => e.click()); }); await at('敵の詳細を閉じた');
      const tk = await p.evaluate(() => { const t = document.querySelector('#board .slot .tok'); const r = t.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
      await p.touchscreen.tap(tk.x, tk.y); await at('仲間の詳細'); await p.touchscreen.tap(tk.x, tk.y); await p.waitForTimeout(300);
      await p.evaluate(() => { const R = window.__rb; R.enemy.hp = 1; R.render(); });
      await p.evaluate(() => { const x = document.getElementById('btnStay'); if (x && !x.hidden) x.click(); });
      for (let i = 0; i < 20; i++) { await p.waitForTimeout(300); if (await p.evaluate(() => window.__rb.enemy && window.__rb.enemy.hp <= 0)) break; }
      await at('勝利の直後');
      const bad = []; for (let i = 1; i < S.length; i++) { const d = diff(S[0].s, S[i].s); if (d.length) bad.push(S[i].name + '：' + d.slice(0, 3).join(' ')); }
      ok(bad.length === 0, tag + ' 1 遠征の戦闘：陣立てから勝利まで盤面が 0px も動かない（' + S.map((x) => x.name).join('→') + '） ' + bad.slice(0, 2).join(' / '));
      const tokSc = Object.keys(S[0].s).filter((k) => /^仲間/.test(k)).map((k) => S[0].s[k][2]);
      ok(tokSc.length > 0 && tokSc.every((v) => v === 'none'), tag + ' 3 仲間の大きさ（scale）' + JSON.stringify([...new Set(tokSc)]));
      ok(!!S[1].s.dock && S[1].s.dock === S[2].s.dock, tag + ' 4 下のボタンの段の高さは戦闘開始の時点で決まる ' + JSON.stringify([S[1].s.dock, S[2].s.dock]));
      ok(errs.length === 0, tag + ' 4 ページのエラーなし ' + errs.slice(0, 2).join(' / '));
      await ctx.close();
    }
    // 2
    {
      const ctx = await b.newContext({ viewport: { width: W, height: H }, isMobile: true, hasTouch: true });
      const p = await ctx.newPage();
      await p.goto(url); await p.waitForTimeout(400); await p.click('#cover'); await p.waitForTimeout(300); await p.click('#beginTut'); await p.waitForTimeout(1300);
      let base = null; const bad = []; let n = 0;
      await tutWalk(p, 'free', async (pp, st) => { await pp.waitForTimeout(450); const ph = await pp.evaluate(() => window.__rb && window.__rb.phase); if (ph === 'prep') return; const s = await pp.evaluate(SNAP); if (!s['盤']) return; n++; if (!base) { base = s; return; } const d = diff(base, s); if (d.length) bad.push(st.text.slice(0, 12) + '：' + d.slice(0, 2).join(' ')); });
      ok(n >= 5 && bad.length === 0, tag + ' 2 チュートリアルの戦闘：どの段でも盤面が最初の段と同じ（' + n + '段） ' + bad.slice(0, 2).join(' / '));
      await ctx.close();
    }
  }
  await b.close();
  console.log(fails ? 'NG ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
