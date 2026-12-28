# ==== 試作5（2026-12-28 Jiro さん承認「1」）：ランダムの技のターンは、当たり方を全部計算して「最悪」を札に出す。戦闘の結果には触れない
r("          if (L.length !== 1) { if (i > 0) rmaybe = true; break; }\n          hit(F, act, f, L[0], true);","          if (L.length !== 1 && !luckPick) { if (i > 0) rmaybe = true; break; }\n          let k = 0; if (L.length !== 1) { const q = luckPick.at++; k = luckPick.seq[q] || 0; luckPick.n[q] = L.length; }   // 最悪を調べるとき：決めた順に当てる\n          hit(F, act, f, L[k], true);")
r("  function incoming(src, fresh, entering) {\n","  let luckPick = null;   // ランダムの当たり方を1通りずつ決めて数えるとき（luckAll）だけ入る\n  function incoming(src, fresh, entering) {\n    if (luckPick) luckPick.at = 0;\n")
r("  function outlook(src, fresh, ent) {\n","""  /* ランダムの技（試作5）：当たり方は多くて数通りなので全部数え、仲間ごとの最悪・敵の残りHPの最悪を札に出す。
     o.maybe＝結果が当たり方で変わるか、koMaybe＝誰かが倒れる当たり方があるか、foeMaybe＝敵の残りHPが変わるか */
  function outlook(src, fresh, ent) {
    const L = outlook0(src, fresh, ent); if (enemy.party || !(L.o.maybe || L.foeMaybe || L.koMaybe)) return L;
    const us = units(src).map(({ u }) => u), at = new Map(us.map((u) => [u, { from: u.hp, lo: Infinity, hi: -1, st: u.hp }]));
    let fLo = Infinity, fHi = -1, mend = 0, seq = [], cnt = 0, W = null;
    try {
      for (;;) {
        luckPick = { seq, n: [], at: 0 }; const K = outlook0(src, fresh, ent), n = luckPick.n; cnt += 1;
        const hp = new Map(us.map((u) => [u, u.hp])); K.heals.forEach((h) => hp.set(h.u, h.from + h.g)); us.forEach((u) => { at.get(u).st = hp.get(u); });
        K.hurt.forEach((h) => hp.set(h.u, Math.max(0, hp.get(h.u) - h.d))); us.forEach((u) => { const a = at.get(u), v = hp.get(u); a.lo = Math.min(a.lo, v); a.hi = Math.max(a.hi, v); });
        fLo = Math.min(fLo, K.left); if (K.left > fHi) { fHi = K.left; mend = K.mended; W = K; }
        const s = n.map((_, i) => seq[i] || 0); let i = s.length - 1; while (i >= 0 && s[i] + 1 >= n[i]) i -= 1; if (i < 0 || cnt >= 300) break; seq = s.slice(0, i).concat(s[i] + 1);
      }
    } finally { luckPick = null; }
    L.hurt = us.filter((u) => at.get(u).lo < at.get(u).st).map((u) => { const a = at.get(u); return { n: u.name, u, d: a.st - a.lo, heal: a.st - a.from, ko: a.hi <= 0, luck: a.lo !== a.hi, koM: a.lo <= 0 && a.hi > 0, lo: a.lo, hi: a.hi }; }).sort((x, y) => (x.lo > 0) - (y.lo > 0) || y.d - x.d);
    L.foeMaybe = fLo !== fHi; L.left = fHi; L.leftBest = fLo; L.mended = mend; L.dealt = W.dealt; L.who = W.who;
    L.koMaybe = L.hurt.some((h) => h.koM); L.o.maybe = L.foeMaybe || L.hurt.some((h) => h.luck); L.luckN = cnt;
    return L;
  }
  function outlook0(src, fresh, ent) {
""")
# 3ターン先の見込み（陣立て）は、今までどおりの数え方のまま
r("L = outlook(g, t === 1 || rot, rot), a = curAct()","L = outlook0(g, t === 1 || rot, rot), a = curAct()")
# 札
r("  const ocNum = (a, b, g) =>","  const OC_WORST = '<small class=\"oc-w\">' + (EN ? 'worst ' : '最悪') + '</small>';\n  const ocNum = (a, b, g) =>")
r("' + ocNum(T.hp, L.left) + (fq ? OC_LUCK : '') + '</b>'","' + ocNum(T.hp, (fq ? OC_WORST : '') + L.left) + '</b>'")
r("data-say=\"敵 HP ' + T.hp + 'から' + L.left +","data-say=\"敵 HP ' + T.hp + 'から' + (fq ? '最悪' : '') + L.left +")
r("' HP ' + x.u.hp + 'から' + aft + (x.heal ?","' HP ' + x.u.hp + 'から' + (x.luck ? '最悪' : '') + aft + (x.heal ?")
r("(x.ko ? '、倒れる' : '') + (!k && L.o.maybe ? '、運しだい' : '')","(x.ko ? '、倒れる' : x.koM ? '、倒れるかも' : '') + (x.luck ? '、当たり方は運しだい' : '')")
r("ocNum(x.u.hp, aft, x.heal) + (!k && L.o.maybe ? OC_LUCK : '')","ocNum(x.u.hp, (x.luck ? OC_WORST : '') + aft, x.luck ? 0 : x.heal)")
r("  const OC_EMP = (rot) =>","  // 当たり方しだいで倒れる仲間がいる札（試作5）：溜めの行の場所に、名前で出す\n  const ocLuk = (L) => !!L && L.hurt.some((h) => h.koM), ocLukTag = (L) => { const k = L.hurt.filter((h) => h.koM), t = k.length === 1 ? (EN ? tr(k[0].n) + ' may fall' : k[0].n + 'が倒れるかも') : (EN ? k.length + ' may fall' : k.length + '人が倒れるかも'); return '<span class=\"oc-tag\" data-say=\"' + k.map((h) => h.n).join('・') + 'が倒れるかもしれない\"><i class=\"lk-l\">' + t + '</i><i class=\"lk-s\">' + (EN ? 'KO?' : '倒？') + '</i></span>'; };\n  const OC_EMP = (rot) =>")
r("lit = [false, false, false], cost = [null, null, null];\n","lit = [false, false, false], cost = [null, null, null], luk = [null, null, null];\n")
r("cost = [ocCost(Lr) ? Lr : null, ocCost(Ls) ? Ls : null, null];","cost = [ocCost(Lr) ? Lr : null, ocCost(Ls) ? Ls : null, null]; luk = [ocLuk(Lr) ? Lr : null, ocLuk(Ls) ? Ls : null, null];")
r("cost = [null, null, ocCost(Lp) ? Lp : null];","cost = [null, null, ocCost(Lp) ? Lp : null]; luk = [null, null, ocLuk(Lp) ? Lp : null];")
r("b.classList.toggle('emp', emp[i]); });\n    if (pr && tut","b.classList.toggle('emp', emp[i]); luk[i] = luk[i] && !cost[i] && !emp[i] ? luk[i] : null; b.classList.toggle('luk', !!luk[i]); });\n    if (pr && tut")
r("if (cost[2]) hp += ocTag(cost[2]);","if (cost[2]) hp += ocTag(cost[2]); if (luk[0]) hr += ocLukTag(luk[0]); if (luk[1]) hs += ocLukTag(luk[1]); if (luk[2]) hp += ocLukTag(luk[2]);")
r(".oc-luck s { text-decoration: none; }",".oc-luck s { text-decoration: none; }\n.oc-r.oc-l b small.oc-w { display: inline !important; font-size: 12px; font-weight: 700; margin: 0 1px 0 0; opacity: 1; } .dock .btn.oc.luk .oc-chg { visibility: hidden; } .oc-tag .lk-s { display: none; } @media (max-height: 700px) { .oc-tag .lk-l { display: none; } .oc-tag .lk-s { display: inline; } }")
# 狙いの説明文：隊にいない職業の名前は出さない
r("(act.rule === 'job' ? '狙い　攻撃列に' + act.job + 'がいないため、HPが最も少ない' + t.u.name : ","(")
r("n.rule === 'job' ? n.job + '（いなければ攻撃列のHP最低）'","n.rule === 'job' ? (jobIn(n.job) ? n.job + '（いなければ攻撃列のHP最低）' : '攻撃列でHPがいちばん低い仲間')")
r("  const aimOf = (n) =>","  const jobIn = (j) => !run || !run.members || run.members.some((m) => m.hp > 0 && m.jname === j);\n  const aimOf = (n) =>")
r("    if (a.rule === 'job') return a.job + 'を狙う","    if (a.rule === 'job' && !jobIn(a.job)) return ruleShort(Object.assign({}, a, { rule: 'lowhp' }));   // 試作5：隊にいない職業の名前は出さない\n    if (a.rule === 'job') return a.job + 'を狙う")
