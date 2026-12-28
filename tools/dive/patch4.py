# ==== 試作4（2026-12-28）：物語を「前に立たせた仲間の名前が消えていく」1本の謎に作り直す
_a=s.index("  const DV_TITLE = ["); _b=s.index("  let stPages = STORY, stEnd = false;",_a)
s=s[:_a]+open('/home/claude/conv/story4.js').read()+s[_b:]
r("    dv2b: { bg: [112, 780, 800], dim: 0.85, vig: 'radial-gradient(50% 45% at 50% 70%, rgba(110,224,222,.2), transparent 75%)', sq: 1, lamp: [[50, 30, 16, 0.8]] },","    dv2b: { bg: [112, 780, 800], dim: 0.6, vig: 'radial-gradient(50% 45% at 50% 50%, rgba(255,214,140,.2), transparent 75%)' },")
r("    dv1b: { bg: [312, 465, 400], dim: 0.95, vig: 'radial-gradient(40% 45% at 50% 50%, rgba(255,200,110,.24), transparent 75%)', sq: 1 },","    dv1b: { bg: [312, 250, 400], dim: 0.75, vig: 'radial-gradient(45% 50% at 50% 50%, rgba(255,200,110,.3), transparent 75%)' },")
r("    dv4b: { bg: [112, 780, 800], dim: 0.6, who: [['f_master', 32, 90, 34, 0]], lamp: [[42, 58, 18, 1, [74, 96]]] }","    dv4b: { bg: [302, 507, 420], dim: 0.9, one: 1 },\n    dvE1: { bg: [302, 507, 420], dim: 1, vig: 'radial-gradient(48% 52% at 50% 50%, rgba(255,214,140,.4), transparent 75%)', one: 1 },\n    dvE2: { bg: [302, 507, 420], dim: 1, vig: 'radial-gradient(48% 52% at 50% 50%, rgba(255,214,140,.35), transparent 75%)', sq: 3 },\n    dvE3: { bg: [162, 330, 700], dim: 0.95 }")
# 場面：頁ごとに主役（X）を持つ。影の場面は4つ見せてから、主役の影だけ消す
r("run && run.sq) || dvSq)) || XSQ[0]).party.map((q) => q[0])) : null;","run && run.sq) || dvSq)) || XSQ[0]).party.map((q) => q[0])) : null;\n    const sqX = sqW ? sqW.indexOf(dvC.x) : -1;")
r("(q) => q.id === ((run && run.sq) || dvSq)","(q) => q.id === dvC.sq")
r("    if (S.sq === 2) [22, 50, 78].forEach((x, i) => { h += '<div class=\"sc-ch wsh\" style=\"left:' + (x + 3) + '%;top:80%;width:30%\">' + mimuSVG(sqW[i],","    if (S.sq >= 2) sqW.forEach((j, i) => { h += '<div class=\"sc-ch wsh' + (i === sqX ? (S.sq === 2 ? ' gone' : ' back') : '') + '\" style=\"left:' + (14 + i * 24) + '%;top:72%;width:23%\">' + mimuSVG(j,")
r("    (sqW ? sqW.map((j, i) => [j, 20 + i * 20, 93, 22, i > 1 ? 1 : 0]) : S.who || [])","    (sqW ? sqW.map((j, i) => [j, 20 + i * 20, 95, 20, i > 1 ? 1 : 0]) : S.one ? [[dvC.x, 50, 94, 36, 0]] : S.who || [])")
r("    return h;\n  }\n  /* ===== 踏破の結末","    if (DV_OVER[k]) h += DV_OVER[k]();\n    return h;\n  }\n  /* ===== 踏破の結末")
# 頁の進み方
r("    stI = i; const pg = stPages[i], last = i === stPages.length - 1;","    stI = i; const pg = stPages[i], last = i === stPages.length - 1; if (pg.c) dvC = pg.c;\n    $('stAsk').hidden = !pg.ask; if (pg.ask) $('stAskY').textContent = dvS('{Y}が代わりに持つ');")
r("    $('stTap').textContent = last ? '' : 'タップで次へ';","    $('stTap').textContent = last || pg.ask ? '' : 'タップで次へ';")
r("$('stSkip').hidden = !!(last && stDive);\n","$('stSkip').hidden = !!((last && stDive) || pg.ask);\n")
r("$('stDots').hidden = !!(last && stDive);","$('stDots').hidden = !!((last && stDive) || pg.ask); if (stRep || (stEnd && stOff < 0)) $('stNum').hidden = true;")
r("ev.target.closest('#stSkip, #stGo, #stRest')) return; if (stI","ev.target.closest('#stSkip, #stGo, #stRest, #stAsk') || stPages[stI].ask) return; if (stI")
r("if (stDive && stI < stPages.length - 1) { storyShow(stPages.length - 1); return; }","if (stDive && stI < stPages.length - 1) { const q = stPages.findIndex((p) => p.ask); storyShow(q >= 0 ? q : stPages.length - 1); return; }")
r("    if ((ev.key === 'Enter' || ev.key === ' ' || ev.key === 'ArrowRight') && document.activeElement !== $('stSkip')","    if (stPages[stI].ask) return;   // 選ぶ場面：ボタンだけで進む\n    if ((ev.key === 'Enter' || ev.key === ' ' || ev.key === 'ArrowRight') && document.activeElement !== $('stSkip')")
r("if (ev.key === 'Escape') { ev.preventDefault(); $('stSkip').click(); return; }","if (ev.key === 'Escape') { ev.preventDefault(); if (!stPages[stI].ask) $('stSkip').click(); return; }")
r("  $('stRest').addEventListener('click',","  [['stAskX', 'x'], ['stAskY', 'y']].forEach(([id, v]) => $(id).addEventListener('click', () => { if (!run || !stPages[stI].ask) return; run.dvc = v; expSave(); SFX.go(); storyShow(stI + 1); }));   // 灯を持つ人：強さは変わらず、結末だけが変わる\n  $('stRest').addEventListener('click',")
r("o = dvSeen(); o[d + ':' + sq] = 1; try { localStorage.setItem('rb-dive-st', JSON.stringify(o)); } catch (e) { /* 保存できない */ } stDive = 0;","o = dvC; dvPut(d + ':' + o.x, { y: o.y, sq }); stDive = 0;")
r("    <button class=\"btn primary big st-go\" id=\"stGo\"","    <div class=\"st-ask\" id=\"stAsk\" hidden><button class=\"btn big\" id=\"stAskX\" type=\"button\">今の仲間が持つ</button><button class=\"btn big\" id=\"stAskY\" type=\"button\"></button><small>強さは変わりません。結末が変わります</small></div>\n    <button class=\"btn primary big st-go\" id=\"stGo\"")
# 前に立ったターンを数える（試作の保存にだけ入る）
r("    phase = 'resolve';\n    Music.set('resolve');\n    sel = null; inspect = null;","    if (run && run.mode === 'exp' && !tut && !opd) { run.ft = run.ft || {}; grid[0].forEach((u) => { if (u && u.hp > 0 && u.name === HOUSE[u.job]) run.ft[u.job] = (run.ft[u.job] || 0) + 1; }); }\n    phase = 'resolve';\n    Music.set('resolve');\n    sel = null; inspect = null;")
r("""106.6, 106.6, 78, 'mimuOL', '<ellipse class="cb-sh\"""","""106.6, 106.6, 78, 'mimuOL', dvNoSh(u) ? '' : '<ellipse class="cb-sh\"""")
r("      (o.map && EXPM() ? '<button type=\"button\" class=\"rv-more\"","      (o.map && EXPM() ? dvRoad() + '<button type=\"button\" class=\"rv-more\"")
# 結末：選んだ人で2つに分かれる。どちらも、まだ見ていなければ流す
r("  const endingSeen = () => { try { return !!localStorage.getItem('rb-dive-end'); } catch (e) { return true; } };","  const endKey = () => 'end:' + ((run && run.dvc) || 'x');\n  const endingSeen = () => !!dvSeen()[endKey()];")
r("try { localStorage.setItem(stEnd ? 'rb-dive-end' : stCont","if (stEnd && !stRep) dvPut(endKey(), Object.assign({}, dvC)); try { if (!stEnd && !stRep) localStorage.setItem(stCont")
r("stPages = STORY; stEnd = false; stCont = false; stOff = 0;","stPages = STORY; stEnd = false; stCont = false; stRep = false; stOff = 0;")
_a=s.index("    return [\n      { a: 'bottom', t: '門をくぐり"); _b=s.index("    ];\n  }",_a)+len("    ];\n  }")
s=s[:_a]+"""    if (run && !stRep) { const x = dvPick(), sq = run.sq || 'std'; dvC = { x, y: dvMate(x, sq), sq, v: run.dvc || 'x' }; }
    const A = dvC.v !== 'y';
    return dvSub([
      { a: 'bottom', t: '門をくぐり、<br>環廊の底へ。<br>そこに<em>「最初の灯」</em>はあった。' },
      { a: 'ring', t: '宝の山ではなかった。<br>たくさんの灯が輪になって、<br>小さな声で<em>だれかの名前</em>を<br>呼びつづけていた。' }
    ].concat(fallen.length ? [{ a: 'names', t: nm + '――<br>道の途中で渡された灯も、<br>その輪の中にあった。' }] : [], [
      { a: 'dvE1', t: A ? '名前を取られた仲間が、<br>持っていた灯を輪に近づけた。<br>すると、灯がいっせいに呼んだ。<br><em>「{X}！」</em>' : '{Y}は灯を置いて、<br>仲間の手をにぎった。<br>すると、名前が口から出た。<br><em>「{X}！」</em>' },
      { a: 'dvE2', t: '{X}の影が戻ってきた。<br>名前は、消えたのではない。<br>次の者が来るまで、<br><em>底の灯があずかっていた</em>のだ。' },
      { a: 'rise', t: 'ずっとなくならない宝とは、<br>受け渡されてきた<em>この灯</em>のこと。<br>灯は、また次の者へ。' },
      { a: 'dvE3', t: A ? '帰り道の壁に、<br>新しい名前が一つあった。<br>{X}の字で書いてあるのに、<br><em>{X}も知らない名前</em>だった。' : '帰り道の壁を見ると、<br>{X}の名前の線は消えていた。<br>そのかわり、{Y}の名前に<br><em>短い線が引かれていた</em>。' }
    ]));
  }"""+s[_b:]
# 物語の一覧
r("const n = XSQ.filter((q) => dvSeen()[(i + 1) + ':' + q.id]).length;","const n = dvWho(i + 1).length;")
r("(n ? '隊の会話 ' + n + ' / ' + XSQ.length + (n < XSQ.length ? '　·　ほかの隊で越えると増える' : '')","(n ? '主役 ' + n + ' / 7人' + (n < 7 ? '　·　前に立つ仲間で変わる' : '')")
r("の主を倒すと開く') + '</small></button>'; }).join('') +","の主を倒すと開く') + '</small></button>'; }).join('') + ['x', 'y'].map((v) => { const e = dvSeen()['end:' + v]; return '<button class=\"sl-item' + (e ? '' : ' lock') + '\" type=\"button\" data-k=\"end' + v + '\"' + (e ? '' : ' aria-disabled=\"true\"') + '><b>結末　' + (e ? (v === 'x' ? '知らない名前' : '短い線') : '？？？') + '</b><small>' + (e ? '踏破の物語' : '深さ4のあとの選び方で変わる') + '</small></button>'; }).join('') +")
r("    if (/^dv/.test(b.dataset.k)) {","    if (/^end/.test(b.dataset.k)) { $('storyList').hidden = true; dvC = Object.assign({}, dvSeen()['end:' + b.dataset.k.slice(3)]); stRep = true; stPages = endingPages([]); stOff = 0; $('story').setAttribute('aria-label', '環廊の結末'); openStory(null); return; }\n    if (/^dv/.test(b.dataset.k)) {")
r(".st-go { width: min(280px, 80vw);",""".st-ask { display: grid; gap: 10px; width: min(300px, 84vw); margin-top: 6px; } .st-ask[hidden] { display: none; } .st-ask small { text-align: center; font: 500 12px var(--sans); color: #b9b3c6; }
.runv.map-a .dv-road { margin: 0 64px -32px 4px; min-height: 32px; display: flex; align-items: center; text-align: left; font: 500 12.5px/1.35 var(--serif); color: #c3bbd2; animation: stIn .9s ease both; } .runv.map-a.more .dv-road { display: none; } .dv-road { margin: 0; }
.dv-wall, .dv-book { position: absolute; inset: 8% 10%; display: grid; place-content: center; font-family: var(--serif); font-weight: 800; color: #e9dcc0; text-shadow: 0 1px 0 #000, 0 0 8px #000; }
.dv-wall { gap: 6px; font-size: 25px; line-height: 1.25; text-align: center; letter-spacing: .12em; } .dv-wall span, .dv-book span { position: relative; justify-self: center; }
.dv-book { grid-template-columns: repeat(3, auto); gap: 7px 16px; inset: 12% 13%; background: linear-gradient(90deg, #cdbb94, #e6d7b3 48%, #a8946c 50%, #e6d7b3 52%, #cdbb94); border-radius: 4px; box-shadow: 0 6px 18px #000; color: #3a2a1a; text-shadow: none; font-size: 17px; line-height: 1.3; }
.dv-wall .cut::after, .dv-book span::after { content: ""; position: absolute; left: -6%; top: 52%; height: 3px; width: 108%; background: #d9573f; border-radius: 2px; transform-origin: 0 50%; } .dv-book .old { opacity: .62; } .dv-book .old::after { background: #5a2018; height: 2px; } .dv-book .half::after { width: 54%; } .dv-book .half { outline: 1.5px solid rgba(217,87,63,.7); outline-offset: 2px; }
.dv-tag { position: absolute; left: 0; right: 0; top: 5%; text-align: center; font: 800 22px/1.3 var(--serif); color: #f2c46a; letter-spacing: .14em; text-shadow: 0 0 6px #000, 0 1px 2px #000; } .dv-tag i { font-style: normal; opacity: 0; }
.sc-ch.wsh.gone { opacity: 0; }
@media (prefers-reduced-motion: no-preference) { .dv-wall .cut::after, .dv-book .half::after { animation: dvCut .9s .7s ease-out both; } .dv-tag i { animation: dvFade .7s both; } .sc-ch.wsh.gone { animation: dvFadeS 1.1s .9s both; } .sc-ch.wsh.back { animation: dvFadeS 1.1s .6s reverse both; } }
@keyframes dvCut { from { transform: scaleX(0); } to { transform: scaleX(1); } } @keyframes dvFade { from { opacity: 1; } to { opacity: 0; } } @keyframes dvFadeS { from { opacity: .62; } to { opacity: 0; } }
.st-go { width: min(280px, 80vw);""")

r("const scH = !stEnd && storyScene(pg.a)","const scH = (!stEnd || /^dvE/.test(pg.a)) && storyScene(pg.a)")
