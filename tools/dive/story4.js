  const DV_TITLE = ['線のある名前', '同じ名前の本', '足りない影', '呼べない名前'];
  const dvL = (n, t) => '<span class="dl"><b>' + n + '</b>' + t + '</span>';
  // 試作4：話の主役は「いちばん長く攻撃列に立った仲間」（X）。遊び方で変わる。Y は X に声をかける相手
  let dvC = { x: 'warrior', y: 'cleric', sq: 'std' };
  const DV_PAIR = { warrior: ['cleric', 'witch'], cleric: ['warrior', 'witch'], samurai: ['archer', 'witch', 'warrior'], archer: ['samurai'], knight: ['monk', 'witch'], monk: ['knight'], witch: ['warrior', 'knight', 'archer', 'samurai'] };
  const dvJobs = (sq) => (XSQ.find((q) => q.id === sq) || XSQ[0]).party.map((p) => p[0]).filter((j, i, a) => a.indexOf(j) === i);
  const dvPick = () => { const js = dvJobs(run.sq || 'std'), f = run.ft || {}; if (run.dvx && js.includes(run.dvx)) return run.dvx; return js.reduce((a, b) => ((f[b] || 0) > (f[a] || 0) ? b : a)); };
  const dvMate = (x, sq) => { const js = dvJobs(sq); return (DV_PAIR[x] || []).find((j) => js.includes(j)) || js.find((j) => j !== x); };
  const dvS = (t) => t.replace(/\{X\}/g, HOUSE[dvC.x]).replace(/\{Y\}/g, HOUSE[dvC.y]);
  // 影：書守を倒したあとの深さ3から、主役の足もとの影だけが消える（見た目だけ。気づいた人への先ぶれ）
  const dvNoSh = (u) => !!(run && run.mode === 'exp' && run.dvx && run.node >= 8 && (u.job || u.id) === run.dvx && u.name === HOUSE[run.dvx]);
  // 道中のひとこと：地図の「詳しく」の左に1行だけ。押さなくてよい
  const DV_ROAD = { 1: '壁に、だれかの名前がある。', 2: '名前は、どれも線で消されていた。', 3: '奥の扉が、風もないのにゆれた。',
    5: '足音が、五人ぶん聞こえる。', 6: '{X}を呼ぶ声。だれも呼んでいない。', 7: 'ひとつだけ、あたたかい本がある。',
    9: '灯が、{X}の足もとだけ照らさない。', 10: '来た道の足あとは、三人ぶんだった。', 11: '{X}の返事が、少しおくれて聞こえる。',
    13: 'だれかが祈っている。「来ないで」と。', 14: 'きのうの{X}の顔が、おもい出せない。', 15: '壁の{X}の線が、またのびた。',
    17: '名前のない仲間が、先を歩いている。', 18: '灯が、底のほうへかたむいている。', 19: '下から、四人を呼ぶ声がする。' };
  function dvRoad() { if (!run || run.mode !== 'exp' || !DV_ROAD[run.node]) return ''; if (run.node > 4) dvC = { x: dvPick(), y: dvMate(dvPick(), run.sq || 'std'), sq: run.sq || 'std' }; return '<p class="dv-road">' + dvS(DV_ROAD[run.node]) + '</p>'; }
  const DV_PAGES = [
    [{ a: 'dv1', t: '巨人が倒れると、うしろの扉が<br>ひとりでに閉まった。<br>来た道の灯が、<br>ひとつずつ消えていく。' },
      { a: 'dv1b', t: '壁に、四人の名前がほってある。<br>まだ新しい傷だ。<br>その中で、<br><em>{X}の名にだけ線がある</em>。' }],
    [{ a: 'dv2', t: '書守は、古い本を<br>かかえたまま倒れていた。<br>だれにも見せまいとするように。' },
      { a: 'dv2b', t: 'どのページにも、同じ名前。<br>ぜんぶ、線で消されている。<br>さいごのひとつだけ、<br>まだ<em>線が半分</em>だった。' }],
    [{ a: 'dv3', t: '番人が消え、頭巾が残った。<br>からっぽの中から、<br><em>{X}の声</em>がした。<br>「まだ、来るな」' },
      { a: 'dv3b', t: '{X}は、しゃべっていない。<br>壁にうつる影は、三つ。<br><em>{X}の影だけが、ない</em>。' }],
    [{ a: 'dv4', t: '先代のオリは倒れながら、<br>{X}の手をつかんだ。<br>「灯を長く持った者から、<br><em>名前を取られるのです</em>」' },
      { a: 'dv4b', t: '三人が、名を呼ぼうとした。<br>声が出ない。<br>ずっととなりにいた、<br>この人の<em>名前がわからない</em>。' }]
  ];
  const DV_REST = ['いちばん長く前に立ったのは、<br>{X}だった。', '{X}が前に立つたび、<br>線はのびていく。', '{X}の声は、<br>まだ底から聞こえている。', '灯が、底へ引かれている。'];
  // 1人ずつの言葉：x＝自分の名前が消えていくとき、y＝消えていく仲間へ
  const DV_SAY = {
    warrior: { x: ['かまうな。ただの傷だ。', 'おれは、こんな本に<br>名を書いた覚えはない。', 'おれは、ここにいる。<br>……いるよな？', '……今、おれを呼んだか？'],
      y: ['{X}、うしろを見るな。<br>戻る道は、もうない。', '線が動いてる。<br>{X}、本からはなれろ。', '全員、灯からはなれるな。<br>{X}、おれの前を歩け。', 'おまえの名は……くそ、<br>さっきまで言えたのに。'] },
    samurai: { x: ['拙者の名に線とは、<br>気の早い者がおる。', '同じ名の者が、これほど。<br>……拙者は、何人めだ？', '足もとが軽い。<br>影とは、重いものだったか。', '名がなくとも、刃はふれる。<br>……手は、ふるえておるが。'],
      y: ['傷はまだ新しい。<br>{X}を知る者が近くにおる。', 'すみのあとが、まだぬれておる。<br>{X}、拙者のうしろへ。', '今の声、たしかに{X}。<br>では、となりにいるのは……。', '顔はわかる。声もわかる。<br>名だけが、出てこぬ……。'] },
    witch: { x: ['あら、わたしだけ特別？<br>……うれしくないわね。', 'ぜんぶ、わたしの字だわ。<br>書いたゆめなら、見たけれど。', '眠いの。影のほうが、<br>先に眠ってしまったみたい。', 'ねえ、だれか呼んで。<br>呼ばれないと、眠ってしまう。'],
      y: ['線を引いた、指のあと。<br>{X}の手と、同じ形よ。', '見て。{X}の線だけ、<br>今ものびているわ。', '灯を動かしても同じ。<br>{X}の影だけ、生まれないの。', 'わすれる魔法なら知っているわ。<br>でも、これは魔法じゃない。'] },
    cleric: { x: ['だいじょうぶです。<br>……少し、さむいだけですよ。', '先代も、オリでした。<br>その前も……ずっと、オリ？', 'わたしの声でしたね。<br>とても、かなしそうな……。', '先代も、こうやって<br>わすれられたのですね。'],
      y: ['この傷は、今日のものです。<br>{X}、手を見せてください。', '{X}、あなたの前にも、<br>{X}がいたのですか……？', '祈っても、影が戻りません。<br>{X}、手をはなさないで。', 'ごめんなさい……。<br>あなたの名を、祈れません。'] },
    archer: { x: ['なんで、わたしだけ？<br>……風が、答えてくれない。', 'これ、わたしの字だよ。<br>でも、書いた覚えがない……。', 'やだ。足もと、見たくない。', 'みんな、なんでだまってるの？<br>わたしだよ。わたしは……。'],
      y: ['{X}の名前だけ……。<br>ねえ、前に来たことあるの？', '風がないのに、<br>{X}のページがめくれたよ。', '{X}の声、下から聞こえた。<br>ここにいるのに、なんで？', '待って、今言うから。<br>えっと……あれ……？'] },
    knight: { x: ['線の一本で、<br>私の盾は下がらない。', '前に立つほど、消えるのか。<br>……それでも、私が前だ。', '影がなくても、盾は持てる。<br>前を見ろ。', '名はわすれていい。<br>私のうしろにいろ。'],
      y: ['扉は、外から閉められた。<br>{X}を知る者がいる。', '{X}、少し下がれ。<br>これ以上、線をのばすな。', '{X}、私の影に入れ。<br>二人でひとつなら、足りる。', '守ると言った相手の名を、<br>私は……言えないのか。'] },
    monk: { x: ['喝！　……と言っても、<br>線は消えませんな。', '拙僧が、こんなに大勢。<br>悪いゆめでしょうか。', 'いちばんうしろの拙僧に、<br>うしろから声がしましたぞ。', '合掌。……はて、<br>だれのために、でしたかな。'],
      y: ['まだ生きているお人に、<br>線を引くとは。{X}殿……。', '{X}殿と同じ名のお人らは、<br>どこへ行かれたのでしょう。', '拙僧が灯を持ちます。<br>{X}殿、壁を見ないでくだされ。', '喝！　おもい出せ、拙僧！<br>……出てきませぬ。'] }
  };
  const dvSeen = () => { try { return JSON.parse(localStorage.getItem('rb-dive-st4') || '{}') || {}; } catch (e) { return {}; } };
  const dvPut = (k, v) => { const o = dvSeen(); o[k] = v; try { localStorage.setItem('rb-dive-st4', JSON.stringify(o)); } catch (e) { /* 保存できない */ } };
  const dvSub = (ps) => ps.map((p) => ({ a: p.a, t: dvS(p.t), c: Object.assign({}, dvC) }));
  function dvTalkPage(d) {
    const { x, y } = dvC, sc = 'dvT' + x + y;
    if (!STORY_SC[sc]) STORY_SC[sc] = { bg: [302, 507, 420], dim: 0.8, vig: 'radial-gradient(42% 50% at 50% 50%, rgba(255,214,140,.3), transparent 75%)', who: [[y, 27, 94, 34, 0], [x, 73, 94, 34, 1]] };
    return { a: sc, t: dvS(dvL('{Y}', DV_SAY[y].y[d - 1]) + dvL(d === 4 ? '？？？' : '{X}', DV_SAY[x].x[d - 1])), c: Object.assign({}, dvC) };
  }
  const dvRestPage = (d) => ({ a: dvTalkPage(d).a, t: '<span class="st-prog" role="img" aria-label="深さ' + d + 'まで越えた">' + [1, 2, 3, 4, 5].map((k) => '<i class="' + (k <= d ? 'd' : k === d + 1 ? 'n' : '') + '">' + k + '</i>').join('') + '</span>' + dvS(DV_REST[d - 1]) + '<br>次は深さ' + (d + 1) + '<br><em>「' + chName(d) + '」</em>', c: Object.assign({}, dvC) });
  const dvAskPage = () => ({ a: 'dv4b', ask: 1, t: dvS('灯を持っているのは、<br>名前のない仲間。<br><em>だれが灯を持って進む？</em>'), c: Object.assign({}, dvC) });
  let stDive = 0, dvSq = 'std';
  // 深さを越えた直後の地図で1回だけ：その主役で初めてなら物語、もう見た主役なら「ひと息」の1枚。深さ4のあとは、灯を持つ人を毎回選ぶ
  function diveStory() {
    if (qaOn || !run || (navigator.webdriver && !window.__rbDive)) return false;
    const d = EXP.chiefs.indexOf(run.node) + 1; if (d < 1 || d >= EXP.chiefs.length || run.dvs === d) return false;
    const x = dvPick(), sq = run.sq || 'std'; run.dvx = x; dvC = { x, y: dvMate(x, sq), sq };
    stPages = (dvSeen()[d + ':' + x] ? [] : dvSub(DV_PAGES[d - 1]).concat([dvTalkPage(d)])).concat(d === 4 ? [dvAskPage()] : [], [dvRestPage(d)]);
    stDive = d; stOff = 0; $('story').setAttribute('aria-label', '深さ' + d + 'の物語'); openStory(() => {}); return true;
  }
  const dvWho = (d) => Object.keys(HOUSE).filter((j) => dvSeen()[d + ':' + j]);
  function diveReplay(d) {
    const seen = dvSeen(); stPages = [];
    dvWho(d).forEach((x, i) => { const v = seen[d + ':' + x]; dvC = { x, y: v.y, sq: v.sq }; stPages = stPages.concat(dvSub(i ? DV_PAGES[d - 1].slice(1) : DV_PAGES[d - 1]), [dvTalkPage(d)]); });
    stOff = 0; stRep = true; $('story').setAttribute('aria-label', '深さ' + d + 'の物語'); openStory(null);
  }
  let stRep = false;
  // 場面の上に重ねる絵：壁の名前・本のページ・消える名札。線は、その場で引かれる
  const DV_OVER = {
    dv1b: () => '<div class="dv-wall">' + (XSQ.find((q) => q.id === dvC.sq) || XSQ[0]).party.map((p, i, a) => { const j = p[0], dup = a.findIndex((q) => q[0] === j) !== i; const m = dup && run && run.members ? run.members.filter((u) => u.job === j)[1] : null; return '<span class="' + (j === dvC.x && !dup ? 'cut' : '') + '">' + (dup ? (m ? m.name : '・・・') : HOUSE[j]) + '</span>'; }).join('') + '</div>',
    dv2b: () => '<div class="dv-book">' + Array.from({ length: 12 }, (_, i) => '<span class="' + (i < 11 ? 'old' : 'half') + '">' + HOUSE[dvC.x] + '</span>').join('') + '</div>',
    dv4b: () => '<div class="dv-tag">' + [...HOUSE[dvC.x]].map((c, i) => '<i style="animation-delay:' + (0.7 + i * 0.35).toFixed(2) + 's">' + c + '</i>').join('') + '</div>'
  };
