# ==== 5.11.3／試作6（2026-12-28 Jiro さん依頼）：敵の予告を押したときの吹き出しを、ふつうの文にする（計算は変えない）
r("  function bubble(text, el, ms, id) {\n","""  /* 予告の吹き出しの文。1行目＝だれに当たるか、2行目から＝狙い方とダメージが増える条件。
     英語と3体の戦いは、今までの文（dataset.why）のまま */
  function tkSay(why) {
    if (EN || enemy.party) return why + '（もう一度で詳細）';
    const gh = showGhost(), g = gh ? previewGrid() : grid, fr = frontRow(g), a = curAct(), row = ROWLBL[fr], end = 'もう一度押すと、くわしく見られる。';
    if (fr < 0) return why + '\\n' + end;
    const pre = phase === 'choose' ? (gh ? '回すと、' : '回さないと、') : 'この並びだと、', st = startHp(g, fr, gh), L = [];
    if (a.rule === 'charge') { const n = nextAct(); L.push('このターンは力をためるだけで、攻撃してこない。'); if (n && n.dmg) L.push('次に「' + n.name + '」が来る。'); }
    else if (a.rule === 'bind') L.push('このターンは攻撃してこない。', '次のターンは、隊列を回せなくなる。');
    else if (a.rule === 'selfheal') L.push('このターンは攻撃してこない。', '敵が自分のHPを' + Math.round(a.rate * 100) + '%回復する。');
    else {
      const f = targetInfo(a, g, null, (u) => st.get(u)), to = f.row != null ? f.row : fr, u = f.cols && f.cols.length ? g[to][f.cols[0]] : null;
      if (a.rule === 'random') L.push(pre + row + 'のだれかに' + a.hits + '回当たる。', 'だれに当たるかは、運しだい。');
      else if (a.rule === 'all') L.push(pre + row + 'の全員に当たる。');
      else if (a.rule === 'back' || a.rule === 'mid') { const n = ROWLBL[a.rule === 'back' ? 2 : 1]; L.push(u ? pre + n + 'の全員に当たる。' : pre + 'だれにも当たらない。'); if (!u) L.push(n + 'の仲間を狙う技。'); }
      else if (u) { L.push(pre + u.name + 'に当たる。'); L.push(a.rule === 'job' && (u.jname || u.name) === a.job ? a.job + 'を狙う技。' : row + 'でHPがいちばん' + (a.rule === 'highhp' ? '多い' : '少ない') + '仲間を狙う技。'); }
      if (fr > 0 && a.rule !== 'back' && (u || a.rule === 'random')) L.push('攻撃列にだれもいないので、ダメージ2倍。');
      if (a.vsEntered && fr === 0) L.push('攻撃列に入った直後の仲間には、ダメージ' + a.vsEntered + '倍。');
      if (a.vsStayed && fr === 0) L.push('回さずに残った仲間には、ダメージ' + a.vsStayed + '倍。');
    }
    if (innerHeight <= 700 && L.length > 2) return L.join('\\n');   // 背の低い画面で3行あるときは、盤に重ならないよう最後の案内を省く
    return L.concat(end).join('\\n');
  }
  function bubble(text, el, ms, id) {
""")
r("bubble(tk.dataset.why + '（もう一度で詳細）', tk, 0, 'tkTip')","bubble(tkSay(tk.dataset.why), tk, 0, 'tkTip')")
r(".rb-bubble { text-wrap: pretty; }",".rb-bubble { text-wrap: pretty; } #tkTip { white-space: pre-line; max-width: min(92vw, 340px); } @media (max-height: 700px) { #tkTip { font-size: 13px; line-height: 1.35; padding: 5px 10px; } }")
