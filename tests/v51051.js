// v5.10.51：練習（チュートリアル）の戦闘でも、行動順・ログ・「回す？回さない？」の枠を出さない
//  1 練習の戦闘の間（決まった流れ・自由に遊べる所とも）、記録の枠（#book）は空で見えない
//  2 敵の頭の上の記号（#tutIntent）が、見えている間はいつも画面の中で、上の帯（ホーム・履歴・音のボタン）より下（iPhone の縦 393×759：上下の安全域を除いた高さ）
//    以前は記録の枠の分だけ敵の絵が上に押され、記号が上の帯に重なって、iPhone では画面の上の外に切れた
//  3 自由に遊べる所では、名前の札の番号と敵の「行動順」で順番を見せる
//  4 ページのエラーなし
const fs = require('fs'), path = require('path');
const { launch, testPage, tutWalk } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
const url = testPage({ html: fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'), name: 't51051.html' });
(async () => {
  const b = await launch({ files: true });
  for (const [w, h] of [[393, 759], [375, 667]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(url); await p.waitForTimeout(400); await p.click('#cover'); await p.waitForTimeout(300); await p.click('#beginTut'); await p.waitForTimeout(1300);
    const book = [], out = [];
    const look = async (pp, st) => {
      const r = await pp.evaluate(() => { const bk = document.getElementById('book'), ti = document.getElementById('tutIntent'), ph = window.__rb ? window.__rb.phase : '';
        const q = ti && !ti.hidden && ti.offsetParent !== null ? ti.getBoundingClientRect() : null;
        const tb = document.querySelector('.top').getBoundingClientRect().bottom;
        return { tb: Math.round(tb), ph, txt: bk.innerText.trim(), vis: bk.offsetParent !== null && bk.getBoundingClientRect().height > 0, ti: q ? [Math.round(q.top), Math.round(q.bottom), Math.round(q.left), Math.round(q.right)] : null, H: innerHeight, W: innerWidth };
      });
      if (r.ph !== 'prep' && (r.vis || r.txt)) book.push(st.text.slice(0, 14) + ':' + r.txt.slice(0, 20));
      if (r.ti && (r.ti[0] < r.tb - 2 || r.ti[0] < 0 || r.ti[1] > r.H || r.ti[2] < 0 || r.ti[3] > r.W)) out.push(st.text.slice(0, 14) + ':' + JSON.stringify(r.ti));
      return r;
    };
    let tiSeen = 0;
    await tutWalk(p, 'free', async (pp, st) => { const r = await look(pp, st); if (r.ti) tiSeen++; });
    await p.waitForTimeout(800);
    const fr = await look(p, { text: '自由' });
    ok(book.length === 0 && !fr.vis && !fr.txt, w + '×' + h + ' 1 練習の戦闘で記録の枠を出さない ' + JSON.stringify(book.slice(0, 3)));
    ok(tiSeen > 0 && out.length === 0, w + '×' + h + ' 2 敵の頭の上の記号は画面の中（見えた場面 ' + tiSeen + '） ' + JSON.stringify(out.slice(0, 3)));
    const od = await p.evaluate(() => ({ mine: [...document.querySelectorAll('#board .odn')].filter((e) => !e.hidden).length, foe: !document.getElementById('eOrd').hidden }));
    ok(od.mine > 0 && od.foe, w + '×' + h + ' 3 自由に遊べる所で名前の札の番号と敵の「行動順」 ' + JSON.stringify(od));
    ok(errs.length === 0, w + '×' + h + ' 4 ページのエラーなし ' + errs.slice(0, 2).join(' / '));
    await ctx.close();
  }
  await b.close();
  console.log(fails ? 'NG ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
