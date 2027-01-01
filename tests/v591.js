// v5.9.1 冒頭の物語を、小学生にも分かる言葉に（2026-11-18 ユーザー承認の文）
// 合格の基準（測る前に決めたもの）：
//  1 物語は初めの4枚・続きの3枚のまま。承認した文になり、前の難しい言い回し（尽きぬ富・ほつれた・あまたの・喰らった）は残っていない
//  2 320×568・375×667・390×844 で、4枚とも（v6.0.0：続きの3枚は出さない）文が画面からはみ出さない（横にも縦にもスクロールしない）
//  3 ページのエラーなし
const fs = require('fs'), path = require('path');
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
(async () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const want = ['「宝がほしい」<br>「人をさがしたい」<br>「たのまれて来た」', '地の底の聖堂<em>「環廊」</em>。', '一人でずっと前を歩けば、', '<em>だから、交代で前に立つ。</em>', '有名になりたい者。', 'こぼれた灯を食べたけものたちが、', 'それでも、灯は消えていない。'];
  const old = ['お前の名前、何だっけ', '「最初の灯」を手に入れると', '名前を少しずつ燃やして', '底の灯に名前を取られ', '元の名前', '尽きぬ富', 'ほつれた道', 'あまたの冒険者', '喰らった獣', 'その名は<em>「環廊」</em>。', 'だれかが倒れたら、<br>次の人がその灯を持つ。', '心当たりは', 'なにか、心当たり', '名前を取り返すために、', '前で戦った仲間の名前だった', '名前を消す線がのびていく', '灯の火が、底のほうへ', '手をにぎった。<br>すると'];   // v6.5.0：本編ストーリーの直し
  ok(want.every((w) => src.includes(w)) && old.every((w) => !src.includes(w)), '1 承認した文になり、前の言い回しは残っていない');
  const b = await launch();
  for (const [w, h] of [[320, 568], [375, 667], [390, 844]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' }); const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('rb-story', '1'); localStorage.setItem('rb-story2', '1'); localStorage.setItem('rb-swapdemo', '1'); } catch (e) { /* */ } });
    await p.goto(testPage()); await p.waitForTimeout(400); await p.click('#cover').catch(() => {}); await p.waitForTimeout(300);
    await p.evaluate(() => document.getElementById('storyBtn').click()); await p.waitForTimeout(300); await p.evaluate(() => document.querySelector('#slList .sl-item[data-k="open"]').click()); await p.waitForTimeout(300);   // v5.10：物語は一覧から開く
    const bad = []; let n = 0;
    for (let i = 0; i < 4; i++) {
      const m = await p.evaluate(() => { const t = document.getElementById('stTxt'), r = t.getBoundingClientRect(), s = document.getElementById('story'); return { sw: s.scrollWidth > s.clientWidth, sh: s.scrollHeight > s.clientHeight + 1, l: r.left, r: r.right, b: r.bottom, w: innerWidth, h: innerHeight, dots: document.querySelectorAll('#stDots i').length }; });
      n = m.dots; if (m.sw || m.sh || m.l < 0 || m.r > m.w || m.b > m.h) bad.push(i + 1);
      if (i < 3) { await p.mouse.click(w / 2, h / 2); await p.waitForTimeout(150); }
    }
    ok(n === 4 && !bad.length, '2 ' + w + '×' + h + '：4枚とも収まる' + (bad.length ? '（はみ出し ' + bad.join(',') + '枚目）' : ''));
    ok(!errs.length, '3 ' + w + ' エラーなし ' + errs.join(' / ')); await ctx.close();
  }
  await b.close(); console.log(fails ? '不合格 ' + fails + ' 件' : '全て合格'); process.exit(fails ? 1 : 0);
})();
