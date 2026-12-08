// v5.10.35 英語版の通しプレイで見つけた崩れと訳し残し（表示だけ）
//  1 訳：控え欄「出撃 4/7」、タイトルの副題が短い、「Recovery row」が残っていない、補助の「使い切り」の札
//  2 結果の行：「Unlocked: 」・「You have 2 · 」のあとに空白、実績どうしの区切り
//  3 戦闘（320×568）：長い敵の名前が枠に収まる、ログが1行（折り返さない）、技の説明が折り返す、名前の欄が広い
//  4 地図の「Chapter Boss in N stop(s)」
//  6 設定の説明の小さい文に字間が付かない・言語と文字の大きさのボタン、留守番へのボタンは押せる広さが44px
//  5 ページのエラーなし
process.env.RB_LANG = 'en';
const fs = require('fs'), path = require('path');
const { launch, testPage } = require('./_env');
let fails = 0; const ok = (c, m) => { console.log((c ? '  OK  ' : '  NG  ') + m); if (!c) fails++; };
const src = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
(async () => {
  const b = await launch(); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }); const p = await ctx.newPage();
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(testPage()); await p.waitForTimeout(800);
  const t = await p.evaluate(() => { const tr = window.__rbI18n.tr; return { bench: tr('出撃 4/7'), cover: tr('4人で下る　地点7まで行くと新しい隊'), un: tr('開いた：'), have: tr('いま2枚・') }; });
  ok(t.bench === 'Fighting 4/7' && t.cover === 'Party of 4 · Stop 7: new squad' && !/Recovery/.test(src), '1 控え欄・副題・Heal row ' + JSON.stringify(t));
  ok(/used'/.test(src) && src.includes("tr(y.x.name) + ' · used'"), '1 補助の使い切りの札が英語');
  ok(t.un === 'Unlocked: ' && / · $/.test(t.have) && src.includes("join(EN ? '<span> · </span>' : '')"), '2 結果の行の空白と区切り ' + JSON.stringify([t.un, t.have]));
  await p.click('#cover').catch(() => {}); await p.waitForTimeout(400); await p.click('#begin').catch(() => {}); await p.waitForTimeout(1800);
  const r = await p.evaluate(async () => {
    const en = document.getElementById('ename'); en.textContent = 'Swarming Armored Crooked-Nose Archivist'; en.classList.add('long');
    window.__rbEnameFit(); const fit = en.scrollWidth <= en.clientWidth + 1;
    const lp = document.createElement('p'); document.querySelector('#book') && document.querySelector('#book').classList.add('locked');
    const box = document.querySelector('.logbox') || document.createElement('div'); if (!box.isConnected) { box.className = 'logbox'; document.getElementById('book').appendChild(box); }
    box.appendChild(lp); lp.textContent = 'x';
    const ws = getComputedStyle(lp).whiteSpace;
    const sp = document.createElement('span'); sp.className = 'ep-n'; const s2 = document.createElement('span'); sp.appendChild(s2); document.body.appendChild(sp);
    const ep = getComputedStyle(s2).whiteSpace;
    const oc = document.createElement('div'); oc.className = 'oc-r oc-l'; const i = document.createElement('i'); oc.appendChild(i); document.body.appendChild(oc);
    return { fit, ws, ep, mw: getComputedStyle(i).maxWidth };
  });
  ok(r.fit, '3 長い敵の名前が枠に収まる');
  ok(r.ws === 'nowrap' && r.ep === 'normal' && parseFloat(r.mw) > 4.6 * 12, '3 ログは1行・技の説明は折り返す・名前の欄が広い ' + JSON.stringify(r));
  ok(src.includes("(fz === RUN.nodes ? 'Final Boss' : 'Chapter Boss') + '</b> in '"), '4 地図の「Chapter Boss in N stop(s)」');
  const g = await p.evaluate(() => { const sm = document.querySelector('#settings .set-row small');
    const bo = document.createElement('button'); bo.className = 'bn-out'; document.body.appendChild(bo);
    return { ls: getComputedStyle(sm).letterSpacing, seg: getComputedStyle(document.querySelector('.set-seg button'), '::after').top, bn: parseFloat(getComputedStyle(bo, '::after').height) || 0 }; });
  ok((g.ls === 'normal' || parseFloat(g.ls) < 1) && g.seg === '-3px' && g.bn >= 44, '6 設定の字間・押せる広さ ' + JSON.stringify(g));
  ok(!errs.length, '5 ページのエラーなし ' + errs.join(' / '));
  await b.close();
  console.log(fails ? '不合格 ' + fails : '全て合格'); process.exit(fails ? 1 : 0);
})();
