  const DV_TITLE = ['消された名前', '同じ名前の本', '消えた影', '呼べない名前'];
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
  const DV_ROAD = { 1: '壁に、知らない名前がほってある。', 2: 'どの名前も、線で消されている。', 3: '風もないのに、奥の扉がゆれた。',
    5: '四人なのに、足音が五つ聞こえる。', 6: 'だれかが{X}を呼んだ。仲間の声ではない。', 7: '一つだけ、あたたかい本がある。',
    9: '{X}の足もとにだけ、灯が当たらない。', 10: 'ふり返ると、足あとは三人ぶんしかない。', 11: '{X}の返事が、少しおくれて聞こえる。',
    13: 'だれかが「来ないで」と祈っている。', 14: '{X}の名前が、すぐに出てこなかった。', 15: '壁の{X}の線が、また長くなった。',
    17: '名前のわからない仲間が、前を歩く。', 18: '灯の火が、底のほうへ引かれている。', 19: '底から、四人を呼ぶ声がする。' };
  function dvRoad() { if (!run || run.mode !== 'exp' || !DV_ROAD[run.node]) return ''; if (run.node > 4) dvC = { x: dvPick(), y: dvMate(dvPick(), run.sq || 'std'), sq: run.sq || 'std' }; return '<p class="dv-road">' + dvS(DV_ROAD[run.node]) + '</p>'; }
  const DV_PAGES = [
    [{ a: 'dv1', t: '巨人を倒すと、うしろの扉が<br>ひとりでに閉まった。<br>もう、来た道には戻れない。' },
      { a: 'dv1b', t: '壁に、四人の名前があった。<br>ほられたばかりの字だ。<br>その中で<em>{X}の名前だけが、<br>線で消されていた</em>。' }],
    [{ a: 'dv2', t: '書守は倒れても、<br>古い本をはなさなかった。<br>中を見られたくなかったようだ。' },
      { a: 'dv2b', t: '本には「{X}」という名前が<br>いくつもならんでいた。<br>どれも線で消されている。<br><em>最後の一つは、まだ途中だった</em>。' }],
    [{ a: 'dv3', t: '番人が消えて、頭巾が残った。<br>中には、だれもいない。<br>それなのに<em>{X}の声</em>がした。<br>「こっちへ来るな」' },
      { a: 'dv3b', t: 'けれど{X}は、<br>ひとことも話していない。<br>壁を見ると、<br><em>{X}の影だけが消えていた</em>。' }],
    [{ a: 'dv4', t: '先代のオリが、<br>{X}の手をつかんだ。<br>「灯を長く持った者は、<br><em>底の灯に名前を取られます</em>」' },
      { a: 'dv4b', t: '三人は、となりの仲間を<br>呼ぼうとして気づいた。<br>顔も声も知っているのに、<br><em>名前だけが出てこない</em>。' }]
  ];
  const DV_REST = ['消されていたのは、いちばん長く<br>前で戦った仲間の名前だった。', '{X}が前で戦うほど、<br>名前を消す線がのびていく。', '底のほうから、<br>まだ{X}の声がする。', '底の灯が、四人を待っている。'];
  // 1人ずつの言葉（試作6で会話に直した）：y が先に声をかけ、x（名前が消えていく本人）が答える。組み合わせが変わっても通じるように、
  //   y の用件は深さごとに同じにする。1＝心当たりはあるか／2＝前にも来たのか／3＝今の声は本人だった／4＝名前が出てこない
  const DV_SAY = {
    warrior: { y: ['{X}の名前だけ消されてる。<br>心当たりはあるか？', 'ぜんぶ{X}の名前だ。<br>前にも、ここへ来たのか？', '今のは{X}の声だった。<br>だが、お前はだまっていた。', 'お前の名前が出てこない。<br>……くそ、なんでだ。'],
      x: ['いや、ない。<br>気にするな。先へ行くぞ。', '来たのは初めてだ。<br>……なら、こいつらはだれだ？', 'おれはここにいる。<br>影がなくても、灯は持てる。', '気にするな。<br>名前がなくても、戦える。'] },
    samurai: { y: ['{X}の名だけ消されておる。<br>心当たりはござらぬか？', 'どれも{X}の名でござる。<br>前にも来たのでござるか？', '今のは{X}の声。<br>だが、口は動いておらなんだ。', '顔も声もわかる。<br>だが、名だけが出てこぬ。'],
      x: ['心当たりはござらぬ。<br>気味が悪い。先を急ごう。', '拙者は初めてでござる。<br>では、この者たちはだれだ？', '拙者はここにおる。<br>なのに、影だけがない。', '名がなくとも、刀はふれる。<br>心配はいらぬ。'] },
    witch: { y: ['{X}の名前だけ消されているわ。<br>何か、心当たりはある？', 'ぜんぶ{X}の名前ね。<br>前にも来たことがあるの？', '今の、{X}の声だったわ。<br>でも、あなたはだまっていた。', 'あなたの名前が出てこないの。<br>さっきまで呼んでいたのに。'],
      x: ['ないわ。<br>失礼ないたずらね。', 'いいえ、初めてよ。<br>この人たちは、だれなのかしら。', '影がないと、落ち着かないわ。<br>わたし、ここにいるわよね？', 'いいのよ。<br>でも、早くおもい出してね。'] },
    cleric: { y: ['{X}の名前だけ……。<br>何か、心当たりはありますか？', 'どれも{X}の名前です。<br>前にも、来たのですか？', '今のは{X}の声でした。<br>でも、話していませんよね？', 'ごめんなさい。<br>あなたの名前が出てきません。'],
      x: ['いいえ、ありません。<br>……でも、少しこわいですね。', '私は初めてです。でも、<br>先代も「オリ」でした。', '私は、ここにいますよ。<br>どうか、手をはなさないで。', 'いいのですよ。<br>きっと、先代も同じでした。'] },
    archer: { y: ['{X}の名前だけ消えてる。<br>ねえ、心当たりはある？', 'これ、ぜんぶ{X}の名前だよ。<br>前にも来たの？', '今の、{X}の声だよね？<br>でも、しゃべってなかったよ。', 'あれ？　名前が出てこない。<br>さっきまで呼んでたのに！'],
      x: ['ないよ。<br>なんで、わたしだけなの？', '来てないよ、初めてだもん。<br>じゃあ、この人たちはだれ？', '影がない……。<br>わたし、ここにいるよね？', 'わすれちゃったの？<br>……いいよ。あとで呼んでね。'] },
    knight: { y: ['{X}の名前だけ消されている。<br>心当たりはあるか？', 'すべて{X}の名前だ。<br>前にも来たことがあるのか？', '今の声は{X}だった。<br>だが、口は動いていない。', 'すまない。<br>お前の名前が出てこない。'],
      x: ['いや、ない。気にするな。<br>私が前に立つ。', '私は初めてだ。<br>では、この者たちはだれだ？', '影がなくても、盾は持てる。<br>心配はいらない。', '名前はあとでいい。<br>私のうしろにいろ。'] },
    monk: { y: ['{X}殿の名だけ消えております。<br>何か、心当たりは？', 'どれも{X}殿のお名前ですな。<br>前にもいらしたので？', '今のは{X}殿の声。<br>しかし、だまっておられましたな。', 'すみませぬ。<br>お名前が、どうしても出ませぬ。'],
      x: ['ありませんな。<br>喝！　気にせず進みましょう。', '拙僧は初めてです。<br>では、この方々はどなたで？', '影が消えるとは。<br>修行が足りませんかな。', 'どうか、お気になさらず。<br>先へ進みましょう。'] }
  };
  const dvSeen = () => { try { return JSON.parse(localStorage.getItem('rb-dive-st6') || '{}') || {}; } catch (e) { return {}; } };
  const dvPut = (k, v) => { const o = dvSeen(); o[k] = v; try { localStorage.setItem('rb-dive-st6', JSON.stringify(o)); } catch (e) { /* 保存できない */ } };
  const dvSub = (ps) => ps.map((p) => ({ a: p.a, t: dvS(p.t), c: Object.assign({}, dvC) }));
  function dvTalkPage(d) {
    const { x, y } = dvC, sc = 'dvT' + x + y;
    if (!STORY_SC[sc]) STORY_SC[sc] = { bg: [302, 507, 420], dim: 0.8, vig: 'radial-gradient(42% 50% at 50% 50%, rgba(255,214,140,.3), transparent 75%)', who: [[y, 27, 94, 34, 0], [x, 73, 94, 34, 1]] };
    return { a: sc, t: dvS(dvL('{Y}', DV_SAY[y].y[d - 1]) + dvL(d === 4 ? '？？？' : '{X}', DV_SAY[x].x[d - 1])), c: Object.assign({}, dvC) };
  }
  const dvRestPage = (d) => ({ a: dvTalkPage(d).a, t: '<span class="st-prog" role="img" aria-label="深さ' + d + 'まで越えた">' + [1, 2, 3, 4, 5].map((k) => '<i class="' + (k <= d ? 'd' : k === d + 1 ? 'n' : '') + '">' + k + '</i>').join('') + '</span>' + dvS(DV_REST[d - 1]) + '<br>次は深さ' + (d + 1) + '<br><em>「' + chName(d) + '」</em>', c: Object.assign({}, dvC) });
  const dvAskPage = () => ({ a: 'dv4b', ask: 1, t: dvS('名前を取られた仲間が、<br>まだ灯を持っている。<br><em>だれが灯を持って底へ行く？</em>'), c: Object.assign({}, dvC) });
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
