// 試作：遠征（第1章）の自動プレイ。ゲーム本体の EXP / JOBS / ENEMIES / RULES を読み、同じ規則で戦わせる。
// （以前の30年モード用の runsim.mjs は v5.10.76 で削除）年齢・引退・入団はない。回転レリック・突入技の強化・「縛る」敵を含む。
//   node tools/expsim.mjs [回数=200] [EXP の上書きJSON]
// 事前に決めた合格線（戦略書「試作の合格線」）で判定する。
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { JOBS, ENEMIES, RULES } from './sim.mjs';

const SRC = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'index.html'), 'utf8');
function grab(name) {
  const m = SRC.match(new RegExp('const ' + name + ' = ([\\[{][\\s\\S]*?\\n  [\\]}]);'));
  return m ? Function('"use strict"; return (' + m[1] + ');')() : null;
}
export const EXP = grab('EXP');
const VARIANTS = grab('VARIANTS');
const BOSS = grab('BOSS');
function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

// 回転コンボ（v5.4.5）の発動回数を数える（report で「発動の平均回数／戦」を出すため）
export const CSTAT = { fires: 0, battles: 0 };
// 灯（段階2の試し・2026-11-15）：受け渡しの回数・そのときの段の合計・最大段での受け渡しの回数（report で標準の平均を出す）
export const LSTAT = { on: false, n: 0, sum: 0, top: 0 };
// 溜め（試作 ?charge・2026-12-13）：回したときの溜め（0〜cap）の回数・回さないが続いた長さの分布・突入技の回数・戦闘のターン数
export const CHSTAT = { on: false, rotAt: [0, 0, 0, 0], streak: {}, entries: 0, turns: 0, battles: 0, rots: 0, stays: 0 };
// 突入技の強化（回転コンボの発動）：数値効果を mul 倍。攻撃回数（速射）は追加ヒットを +1。速さ（居合の先行）は対象外。端数は四捨五入
export function boostEntry(e, mul) {
  const o = Object.assign({}, e);
  ['atk', 'guard', 'heal', 'teamGuard'].forEach((k) => { if (o[k]) o[k] = Math.round(o[k] * mul); });
  if (o.hits && mul >= 2) o.hits += 1;   // 速射の追加ヒットは×2以上のときだけ（回転コンボの×2と同じ）
  return o;
}
// ---- 1戦（tools/sim.mjs の battle と同じ規則＋盤の幅・回転レリック・縛り・回転コンボ） ----
export function battle(en, party, policy, o) {
  const COLS = o.cols, R = RULES, rand = rng(o.seed || 1), rel = new Set(o.relics || []), RD = Object.fromEntries((o.relicDefs || EXP.relics).map((x) => [x.id, x]));
  const empty = () => Array.from({ length: 3 }, () => Array(COLS).fill(null));
  const unitsOf = (g) => { const a = []; for (let r = 0; r < 3; r++) for (let c = 0; c < COLS; c++) if (g[r][c]) a.push({ u: g[r][c], r, c }); return a; };
  const frontRow = (g) => { for (let r = 0; r < 3; r++) if (g[r].some(Boolean)) return r; return -1; };
  let grid = empty();
  party.forEach((p) => { grid[p.r][p.c] = Object.assign({}, p, { atkReady: true, defReady: true, entered: false }); });
  const e = Object.assign({}, en, { hpNow: en.hp, charged: false, pattern: en.pattern.map((a) => Object.assign({}, a)) });
  let fallen = 0, stay = 0, bound = false;
  // 実験用（ゲームには無い）：o.rot = { start, gain, cost, cap } … 回すには気力が要る。毎ターン gain 回復、回すと cost 消費
  const RT = o.rot || null; let gauge = RT ? RT.start : 0, rots = 0;   // rots：この戦闘で回した回数（v5.10.14）
  // 回転コンボ：o.combo = { max, mul }。回すたびに+1、満タンになった回転で入った仲間の突入技を強化して0に戻す。戦闘ごとに0から
  const CB = o.combo || null; let combo = 0; const boosted = new Map(); if (CB) CSTAT.battles++;
  // 灯：o.lamp = { start, gain, max, atk, mul:[段0,段1,…], after, fall }。攻撃列に宿り、維持で育ち（攻撃列の攻撃+atk×段）、回すと入った仲間の突入技を mul[段] 倍にして after 段に戻る
  const CG = o.charge || null, TY = (u) => (CG.by && CG.by[u.job || u.id]) || CG; let charge = 0, streakN = 0; const chg = new Map(); if (CHSTAT.on) CHSTAT.battles++;   /* 数えるのは CHSTAT.on のときだけ（溜めなしの比べる相手も同じ数え方） */   // 溜め（試作）：回さないで+1（最大 cap）、回すと入った仲間の突入技の攻撃を ×(1+per×溜め) 切り上げ
  const LP = o.lamp || null, lmax = LP ? LP.max + (rel.has('wick') ? 1 : 0) : 0; let lamp = LP ? LP.start : 0;   /* 発動の平均は、コンボのある戦闘（第2章から）だけで数える */
  const eaten = () => { if (e.eat && e.hpNow > 0) { e.hpNow = Math.min(e.hp, e.hpNow + Math.round(e.hp * e.eat.heal)); e.pattern.forEach((a) => { if (a.dmg) a.dmg += e.eat.dmg; }); } };   // 灯喰いの（v5.6.7）
  const RN = (id, k) => (rel.has(id) && RD[id] ? RD[id][k] || 0 : 0);   // v5.8.0 の回転レリック（研ぎ石・癒しの杯・守りの外套・静けさの衣・見抜きの眼鏡・狩人の牙）
  const hpMap = () => { const m = {}; unitsOf(grid).forEach(({ u }) => { m[u.uid] = u.hp; }); return m; };
  for (let turn = 1; turn <= 40; turn++) {
    if (CHSTAT.on) CHSTAT.turns++;
    if (turn > 1) {
      const back = []; for (let c = 0; c < COLS; c++) if (grid[2][c]) back.push(grid[2][c]);
      back.forEach((u) => { u.hp = Math.min(u.max, u.hp + (u.rest || 0) + RN('cup', 'rest')); });
      back.filter((h) => h.heal > 0).forEach((h) => back.forEach((u) => { if (u !== h) u.hp = Math.min(u.max, u.hp + h.heal); }));
      if (o.buddy) back.filter((h) => h.heal > 0).forEach((h) => { for (let c = 0; c < COLS; c++) { const u = grid[0][c]; if (u) u.hp = Math.min(u.max, u.hp + h.heal); } });   // バディ（試作）：後ろの回復役は前の仲間も回復する
    }
    const ent = new Map();
    unitsOf(grid).forEach(({ u, r }) => { if (r === 0 && u.entered && u.entry) { let x = boosted.has(u) && boosted.get(u) !== 1 ? boostEntry(u.entry, boosted.get(u)) : u.entry; if (chg.has(u) && x.atk && CG.mode !== 'first') x = Object.assign({}, x, { atk: Math.ceil(x.atk * (1 + CG.per * chg.get(u))) }); ent.set(u, x); if (CHSTAT.on) CHSTAT.entries++; } });
    ent.forEach((x) => { if (x.heal) for (let c = 0; c < COLS; c++) { const u = grid[0][c]; if (u) u.hp = Math.min(u.max, u.hp + x.heal); } });
    const actors = [{ kind: 'e', spd: e.spd }];
    unitsOf(grid).forEach(({ u, r, c }) => { if (r === 0 || (r === 1 && u.ranged > 0)) actors.push({ kind: 'p', u, r, c, spd: u.spd + ((ent.get(u) && ent.get(u).spd) || 0) }); });
    actors.sort((x, y) => y.spd - x.spd || (x.kind === 'p' ? -1 : 1));
    let act = e.pattern[(turn - 1) % e.pattern.length];
    if (e.starve && act.rule === 'charge' && e.hpNow * 2 < e.hp) { const b = e.pattern[turn % e.pattern.length]; if (b && b.dmg) act = Object.assign({}, b, { big: true }); }   // 飢えた（v5.6.7）
    const guardCol = {}; let whirled = false;
    unitsOf(grid).forEach(({ u, r, c }) => {
      if (r !== 0) return;
      if (ent.get(u) && ent.get(u).guard) guardCol[c] = (guardCol[c] || 0) + ent.get(u).guard;
      if (u.entered && rel.has('shield')) guardCol[c] = (guardCol[c] || 0) + RD.shield.guard;
      if (!u.entered && rel.has('veil')) guardCol[c] = (guardCol[c] || 0) + RD.veil.guard;
    });
    const teamGuard = [...ent.values()].reduce((s, x) => s + (x.teamGuard || 0), 0);
    const stayAtk = (rel.has('stance') ? Math.min(RD.stance.stayMax, stay * RD.stance.stayAtk) : 0) + (LP ? lamp * LP.atk : 0);
    for (const a of actors) {
      if (a.kind === 'e') {
        if (act.rule === 'charge') { e.charged = true; whirled = true; continue; }
        if (act.rule === 'selfheal') { e.hpNow = Math.min(e.hp, e.hpNow + Math.round(e.hp * act.rate)); continue; }   // v5.10.85：祈り手の自分の回復
        if (act.rule === 'bind') { bound = true; continue; }
        e.charged = false;
        const hit = (col) => {
          const fr = frontRow(grid); if (fr < 0 || !grid[fr][col]) return;
          const v = grid[fr][col]; let d = act.dmg;
          if (fr > 0) d *= 2;
          else {
            if (act.vsEntered && v.entered) d = Math.round(d * act.vsEntered);   // 実験用：入ったばかりの仲間に大きく当たる
            if (act.vsStayed && !v.entered && turn > 1) d = Math.round(d * act.vsStayed);   // 第4章の試作（影縫い）：前のターンも攻撃列にいた仲間に大きく当たる
            if (o.solo && act.rule === 'all' && grid[0].filter(Boolean).length === 1) d = Math.round(d * o.solo);   // 案（2026-12-17）：攻撃列が1人だと「攻撃列の全員」が1人に集まる（×solo）
            const m = grid[1][col];
            if (!act.pierce && m && m.defReady && m.defSup > 0) { d -= m.defSup + RN('cloak', 'def'); m.defReady = false; }
            d -= (guardCol[col] || 0) + teamGuard;
          }
          d = Math.max(1, d); v.hp = Math.max(0, v.hp - d);
          if (v.hp === 0) { grid[fr][col] = null; fallen++; eaten(); if (LP && fr === 0) lamp = Math.max(0, lamp - (LP.fall || 0)); }
        };
        const fr = frontRow(grid); if (fr < 0) return { win: false, turns: turn, fallen, hp: hpMap() };
        if (act.rule === 'back') {   // 尾払い（v5.6.6）：回復列の全員。回復列が先頭の列なら、ふつうの全体攻撃（2倍）と同じ
          if (fr === 2) { unitsOf(grid).filter((x) => x.r === 2).map((x) => x.c).forEach(hit); }
          else for (let c = 0; c < COLS; c++) { const v = grid[2][c]; if (!v) continue; v.hp = Math.max(0, v.hp - Math.max(1, act.dmg)); if (v.hp === 0) { grid[2][c] = null; fallen++; eaten(); } }
          if (!unitsOf(grid).length) return { win: false, turns: turn, fallen, hp: hpMap() };
          continue;
        }
        if (act.rule === 'mid') {   // 第4章の試作（鱗粉）：補助列の全員。前列がいても届く（防御補助は効かない）。補助列が先頭の列なら、ふつうの全体攻撃（2倍）と同じ。補助列が空なら当たらない
          if (fr === 1) { unitsOf(grid).filter((x) => x.r === 1).map((x) => x.c).forEach(hit); }
          else if (fr === 0) for (let c = 0; c < COLS; c++) { const v = grid[1][c]; if (!v) continue; v.hp = Math.max(0, v.hp - Math.max(1, act.dmg)); if (v.hp === 0) { grid[1][c] = null; fallen++; eaten(); } }
          if (!unitsOf(grid).length) return { win: false, turns: turn, fallen, hp: hpMap() };
          continue;
        }
        const L = unitsOf(grid).filter((x) => x.r === fr);
        if (act.rule === 'random') { for (let i = 0; i < act.hits; i++) { const f2 = frontRow(grid); if (f2 < 0) break; const L2 = unitsOf(grid).filter((x) => x.r === f2); hit(L2[Math.floor(rand() * L2.length)].c); } }
        else if (act.rule === 'all') L.map((x) => x.c).forEach(hit);
        else {
          let t = act.rule === 'job' ? L.find((x) => (x.u.jname || x.u.name) === act.job) : null;
          if (!t && act.rule === 'highhp') t = L.reduce((p, q) => (q.u.hp > p.u.hp ? q : p));   // 深さ4の番兵（ゲームの highhp）
          if (!t) t = L.reduce((p, q) => (q.u.hp < p.u.hp ? q : p));
          for (let i = 0; i < (act.hits || 1); i++) hit(t.c);
        }
        if (!unitsOf(grid).length) return { win: false, turns: turn, fallen, hp: hpMap() };
      } else {
        const { u, r, c } = a;
        if (grid[r][c] !== u) continue;
        let power, sup = 0;
        if (r === 0) {
          power = u.atk + stayAtk + RN('whet', 'atk');
          const m = grid[1][c];
          if (m && m.atkReady && m.atkSup > 0) { sup = m.atkSup; m.atkReady = false; }
          const x = ent.get(u);
          if (x) power += x.hits ? 0 : (x.atk || 0) + (rel.has('bell') ? RD.bell.entryAtk : 0);   // 速射の強化の攻撃+は1本目だけ（v5.9.4）。勢いの鐘も1本目だけ（v5.9.9。下の x1）
        } else power = u.ranged;
        const hitsN = (u.hits || 1) + ((ent.get(u) && ent.get(u).hits) || 0);
        const dfn = e.layer && r === 0 && u.entered ? 0 : Math.max(0, e.def - RN('lens', 'def'));   // 重ね鎧の（v5.6.7）：入ったばかりの仲間は防御を無視
        if (e.variant) power += RN('fang', 'atk');   // 狩人の牙（v5.8.0）：亜種への攻撃は1回ごとに+
        const x1 = r === 0 && ent.get(u) && ent.get(u).hits ? (ent.get(u).atk || 0) + (rel.has('bell') ? RD.bell.entryAtk : 0) : 0;
        // 溜めの案（2026-12-14・試算だけ）：CG.mode==='first' のとき、回された仲間の最初の一撃（突入技の上がる分を含む）に倍率。order 'pre'＝補助を足す前にかける／'post'＝足したあと
        const CM = CG && CG.mode === 'first' && r === 0 && chg.has(u) ? 1 + TY(u).per * chg.get(u) : 1;
        let tot = 0; for (let i = 0; i < hitsN; i++) { const raw = i === 0 ? (CM === 1 ? power + sup + x1 : CG.order === 'post' ? Math.ceil((power + sup + x1) * CM) : Math.ceil((power + x1) * CM) + sup) : power; tot += Math.max(1, raw - dfn); }
        e.hpNow -= tot;
        if (e.hpNow <= 0) return { win: true, turns: turn, fallen, hp: hpMap() };
      }
    }
    // 深さ5「底の渦」（v5.10.89・ゲームの whirlParty と同じ）：敵がためたターンの終わりに、回復列→攻撃列→補助列→回復列。回復列が空なら空回り。突入技・補助の再使用はなし
    if (o.whirl && whirled && grid[2].some(Boolean)) { const n = empty(); for (let c = 0; c < COLS; c++) { n[0][c] = grid[2][c]; n[1][c] = grid[0][c]; n[2][c] = grid[1][c]; } grid = n; }
    unitsOf(grid).forEach(({ u }) => { u.entered = false; });
    if (o.buddy) for (let c = 0; c < COLS; c++) if (!grid[0][c] && grid[2][c]) { grid[0][c] = grid[2][c]; grid[2][c] = null; }   // バディ：前が倒れたら、ターンの終わりに後ろの仲間が前に出る（ゲームと同じ）
    boosted.clear(); chg.clear();
    if (RT) gauge = Math.min(RT.cap, gauge + RT.gain);
    if (e.bindTurn && turn + 1 === e.bindTurn) bound = true;   // 粘りつく大スライム（v5.10.55）：次のターン（2ターン目）は回せない
    const RC = RT ? (e.rotCost && !rots ? e.rotCost : RT.cost) : 0; const canRot = !bound && (!RT || gauge >= RC); bound = false;   // 粘りつく大スライム：最初に回すときだけ気力が増える（v5.10.14）
    const pair = !o.buddy || unitsOf(grid).length >= 2;
    if (canRot && pair && policy({ grid, turn, enemy: e, cols: COLS, lamp, lmax, buddy: !!o.buddy, charge: CG && CG.unit ? Math.max(0, ...grid[0].filter(Boolean).map((u) => u.chgS || 0)) : charge, ccap: CG ? CG.cap : 0 })) {
      const n = empty();
      if (o.buddy) for (let c = 0; c < COLS; c++) { n[0][c] = grid[2][c]; n[2][c] = grid[0][c]; }   // バディ：前と後ろの交代
      else for (let c = 0; c < COLS; c++) { n[0][c] = grid[1][c]; n[1][c] = grid[2][c]; n[2][c] = grid[0][c]; }
      if (rel.has('incense')) for (let c = 0; c < COLS; c++) { const u = n[2][c]; if (u) u.hp = Math.min(u.max, u.hp + RD.incense.backHeal); }
      grid = n; stay = 0; rots++; if (RT) gauge -= RC;
      unitsOf(grid).forEach(({ u, r }) => { u.atkReady = true; u.defReady = true; u.entered = r === 0; });
      // 満タンに「なった」回転で発動して0に戻る（ゲームと同じ。設計書の数値はこの読み方で再現する：発動0.92回／戦）
      if (CG && CG.unit) unitsOf(grid).forEach(({ u, r }) => { if (r === 0 && u.chgS > 0) { chg.set(u, u.chgS); u.chgS = 0; } });   // 溜め・本人（案 2026-12-17）：攻撃列で待った本人に溜まり、一周して攻撃列に戻ったときに使う
      else if (CG) unitsOf(grid).forEach(({ u, r }) => { if (r === 0 && charge > 0) chg.set(u, charge); });
      if (CHSTAT.on) { CHSTAT.rotAt[charge]++; CHSTAT.rots++; if (streakN) CHSTAT.streak[streakN] = (CHSTAT.streak[streakN] || 0) + 1; }
      charge = 0; streakN = 0;
      if (CB) { combo++; if (combo >= CB.max) { unitsOf(grid).forEach(({ u, r }) => { if (r === 0) boosted.set(u, CB.mul); }); combo = 0; CSTAT.fires++; } }
      if (LP) {
        const m = LP.mul[Math.min(lamp, LP.mul.length - 1)] || 1;
        unitsOf(grid).forEach(({ u, r }) => { if (r === 0) boosted.set(u, m); });
        if (LSTAT.on) { LSTAT.n++; LSTAT.sum += lamp; if (lamp >= lmax) LSTAT.top++; }
        lamp = LP.after;
      }
    } else { stay++; if (LP) lamp = Math.min(lmax, lamp + LP.gain); if (CG && CG.unit) grid[0].forEach((u) => { if (u) u.chgS = Math.min(TY(u).cap, (u.chgS || 0) + 1); }); else if (CG) charge = Math.min(CG.cap, charge + 1); streakN++; if (CHSTAT.on) CHSTAT.stays++; }
  }
  return { win: false, turns: 40, fallen, hp: hpMap(), timeout: true };
}

// ---- 戦い方 ----
export const STAY = () => false;
// v5.10.85：考えて選ぶ人（報酬）。レリックを4つまで先に、次に突入技。欠けていれば仲間
const RL_RANK = ['incense', 'shield', 'cup', 'lens', 'bell', 'stance', 'whet', 'veil', 'fang', 'chart', 'cloak', 'stone'];
export const THINK = {
  type: (T, s) => (s.relics.length < 4 ? ['relic', 'up', 'big'] : ['up', 'big', 'relic']).find((t) => T.includes(t)),
  item: (L, s) => L.find((x) => x.k === 'back') || L.filter((x) => x.k === 'relic').sort((a, b) => RL_RANK.indexOf(a.r.id) - RL_RANK.indexOf(b.r.id))[0] || L.filter((x) => x.k === 'up').sort((a, b) => (a.m.ups || 0) - (b.m.ups || 0))[0] || L.find((x) => x.k === 'heal') || L[0]
};
export const SMART = (s) => {
  const g = s.grid, e = s.enemy, act = e.pattern[s.turn % e.pattern.length];
  if (s.buddy) {   // バディ：前が次の攻撃で倒れそうで、後ろのほうがHPが多いなら交代。前のHPが半分を切り、後ろが十分なら交代
    const f = g[0][0], b = g[2][0]; if (!f || !b) return false;
    const d = act.dmg ? act.dmg * (act.hits || 1) : 0;
    if (d && f.hp <= d && b.hp > d) return true;
    return f.hp / f.max < 0.45 && b.hp / b.max > 0.75;
  }
  const front = []; for (let c = 0; c < s.cols; c++) if (g[0][c]) front.push(g[0][c]);
  if (!front.length) return true;
  if (act.dmg && act.rule === 'mid') {   // 第4章の試作：補助列が倒れそうなら回す（回すと回復列の仲間が補助列に来る）
    const mid = []; for (let c = 0; c < s.cols; c++) if (g[1][c]) mid.push(g[1][c]);
    if (mid.some((u) => u.hp <= act.dmg)) return true;
  }
  if (act.dmg && act.rule !== 'mid') {
    const d = act.dmg * (act.hits || 1) * (act.vsStayed && s.turn >= 1 ? act.vsStayed : 1);   // 影縫い：居続けると×2（予告に出るので標準の遊び方も読む）
    if (act.rule === 'all' && front.some((u) => u.hp <= act.dmg)) return true;
    const low = front.reduce((a, b) => (b.hp < a.hp ? b : a));
    if (low.hp <= d) return true;
  }
  return front.reduce((s2, u) => s2 + u.hp / u.max, 0) / front.length < 0.5;
};

// ---- 1ラン（全3章・10地点。地点 cfg.chiefs が章の主、最後は毒竜） ----
function member(job, r, c, uid, cfg) {
  const j = JOBS.find((x) => x.id === job);
  // name は個人名、jname は職業名（ゲームの本番と同じ）。「職業を狙う」攻撃は jname で照合する
  return Object.assign({}, j, { uid, name: '団員' + uid, jname: j.name, job, r, c, max: j.hp, hp: j.hp, entry: Object.assign({}, j.entry) });
}
export const chapterOf = (step, cfg) => cfg.chiefs.findIndex((c) => step <= c);
// 亜種（vkey）は VARIANTS をそのまま使う。rests：その章で休んだ回数（章の主は休むたびに強くなる：cfg.restPen）
export function enemyAt(step, k, cfg, vkey, rests = 0) {
  const ch = chapterOf(step, cfg), chief = cfg.chiefs.includes(step), key = chief ? cfg.chiefFoe[ch] : k;
  const base = key === 'boss' ? BOSS : typeof key === 'number' ? ENEMIES[key] : cfg[key];
  const vs = vkey ? String(vkey).split('+').filter((k) => VARIANTS[k]) : [];
  const v = vs.length ? vs.reduce((o, k) => { const x = Object.assign({}, VARIANTS[k], (cfg.vtune || {})[k] || {}); return { hp: o.hp * (x.hp || 1), dmg: o.dmg * (x.dmg || 1), def: o.def + (x.def || 0), eat: o.eat || x.eat, starve: o.starve || x.starve, layer: o.layer || x.layer }; }, { hp: 1, dmg: 1, def: 0 }) : null;   // 深さ3は亜種を2つ。cfg.vtune で亜種の数値を試せる
  const t = step - 1, rp = chief && cfg.restPen ? cfg.restPen : null;
  const dm = (cfg.deepMul && cfg.deepMul[cfg.depth || 1]) || { hp: 1, dmg: 1 };   // 深さごとの敵の底上げ（v5.10.96：深さ5）（ゲームの EXP.deepMul と同じ）
  const sd = ((cfg.stepDmg && cfg.stepDmg[cfg.depth || 1]) || {})[step] || cfg.dmg[t];   // v5.10.98：この深さのこの地点だけの威力（ゲームの EXP.stepDmg と同じ）
  const bm = ((cfg.stepMul && cfg.stepMul[cfg.depth || 1]) || {})[step] || { hp: 1, dmg: 1 };   // v5.11.1：この深さのこの主だけの倍率（ゲームの EXP.stepMul と同じ）
  const kh = (rp ? 1 + rp.hp * rests : 1) * bm.hp, kd = (rp ? 1 + rp.dmg * rests : 1) * bm.dmg;
  const lh = cfg.lamp && cfg.lamp.hpMul ? cfg.lamp.hpMul : 1, ld = cfg.lamp && cfg.lamp.dmgMul ? cfg.lamp.dmgMul : 1;   // 灯の試作：敵のHP・技の威力（ゲームの EXP.lampCfg と同じ）
  const pk = chief ? 'chief' + ch : String(key), pat = cfg.patch && cfg.patch[pk] ? cfg.patch[pk] : base.pattern;
  return Object.assign({}, base, { variant: vs.length ? vs.join('+') : null, eat: (v && v.eat) || null, starve: !!(v && v.starve), layer: !!(v && v.layer), def: base.def + ((v && v.def) || 0), hp: Math.round(base.hp * cfg.hp[t] * kh * ((v && v.hp) || 1) * dm.hp * lh), pattern: pat.map((a) => {
    const o = Object.assign({}, a, a.dmg ? { dmg: Math.round(a.dmg * sd * kd * ((v && v.dmg) || 1) * dm.dmg * ld) } : {});
    if (vs.includes('swarm') && o.dmg && (o.rule === 'job' || o.rule === 'lowhp')) Object.assign(o, { rule: 'random', hits: 2, dmg: Math.round(o.dmg * 0.6) });
    if (vs.includes('poison') && o.dmg) o.pierce = true;
    return o;
  }) });
}
export function upgrade(m, U) {
  const e = m.entry;
  if (e.guard) e.guard += U.guard; else if (e.heal) e.heal += U.heal; else if (e.teamGuard) e.teamGuard += U.teamGuard; else e.atk = (e.atk || 0) + U.atk;
  if (e.cap && e.atk > e.cap) e.atk = e.cap;   // 上限のある突入技（踏み込みは+8まで。ゲームの capEntry と同じ。v5.4.3）
}
// 章を越えたとき：全員全快、欠けた仲間の代わりを（職業はでたらめに）4人まで補う。空いたマスに回復列から入れる（ゲームの runGrid と同じ順）
// v5.10.92：代わりは来ない。倒れた仲間（lost）が、あとに倒れた順に戻る
function reinforce(members, cfg, cols, R, uidBase, lost) {
  while (lost && lost.length && members.length < cfg.party.length) { const m = lost.pop(), used = new Set(members.map((x) => x.r + ',' + x.c)); let pos = null; for (const r of [2, 1, 0]) for (let c = 0; c < cols; c++) if (!pos && !used.has(r + ',' + c)) pos = [r, c]; m.r = pos[0]; m.c = pos[1]; members.push(m); }
  members.forEach((m) => { m.hp = m.max; });
  if (lost) return;
  const n = cfg.party.length; let k = 0;
  while (members.length < n) {
    const used = new Set(members.map((m) => m.r + ',' + m.c)); let pos = null;
    for (const r of [2, 1, 0]) for (let c = 0; c < cols; c++) if (!pos && !used.has(r + ',' + c)) pos = [r, c];
    members.push(member(JOBS[Math.floor(R() * JOBS.length)].id, pos[0], pos[1], uidBase + '-' + (k++), cfg));
  }
}
// strat.node(['battle','rest']) / strat.reward(['relic','up','heal'])
export function playRun(seed, policy, strat = {}, over = {}) {
  const cfg = Object.assign({}, EXP, over), R = rng(seed), pick = (a) => a[Math.floor(R() * a.length)];
  if (cfg.charge) cfg.rot = null;   // 溜め（試作）：気力をなくし、毎ターン回せる
  if (cfg.lamp) { cfg.combo = null; cfg.relics = cfg.relics.map((x) => (x.id === 'stance' ? { id: 'wick', name: '灯芯', desc: '灯の最大段+1' } : x)); }
  const BD = over.buddy && over.buddy.pair ? over.buddy : null;   // バディ（試作・2026-12-12 承認）：{ pair:[前の職業, 後ろの職業], hp, dmg（敵の倍率）, train:{ atk, hp }（鍛錬の報酬） }
  const form = BD ? [[BD.pair[0], 0, 0], [BD.pair[1], 2, 0]] : cfg.size === 5 ? cfg.party5 : cfg.party, cols = BD ? 1 : cfg.size === 5 ? 3 : cfg.cols;
  let members = form.map(([j, r, c], i) => member(j, r, c, 'm' + i, cfg));
  const relics = (cfg.startRelics || []).slice(); let fallen = 0, battles = 0, rests = 0, recalls = 0;
  const lost = [];   // v5.10.69：倒れた仲間（倒れた順）。休息で最後に倒れた1人を呼び戻せる（cfg.recall：戻るときの最大HPの割合）
  const met = [];   // 戦った敵の順（v5.10.85）
  // v5.10.85：報酬の3択（ゲームの expReward3）。道で見える2種類から1つ（strat.type(types, 状況)）、中身3つと鍛錬（倒れた仲間がいれば呼び戻す）から1つ（strat.item(候補, 状況)）。どちらも渡さなければでたらめ
  const shuf = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const giveReward3 = (step, ty) => {
    const free = cfg.relics.filter((x) => !relics.includes(x.id) && (cfg.relicAll || !x.unlock)), lack = members.length < cfg.party.length && lost.length > 0 && !(cfg.chiefs.includes(step) && step < cfg.nodes && lost.length), L = [];
    if (ty === 'relic' && !free.length) ty = 'up';
    if (ty === 'relic') shuf(free).slice(0, 3).forEach((x) => L.push({ k: 'relic', r: x }));
    else if (ty === 'up') shuf(members).slice(0, 3).forEach((m) => L.push({ k: 'up', m }));
    else { const rl = cfg.dive ? [] : shuf(free).slice(0, 1); rl.forEach((x) => L.push({ k: 'relic', r: x })); shuf(members).slice(0, (lack ? 2 : 3) - rl.length).forEach((m) => L.push({ k: 'up', m })); L.push({ k: 'big' }); }   // v5.10.96：鍛錬の地点
    if (lack) L.push({ k: 'back' }); else if (ty !== 'big') L.push({ k: 'heal' });
    const c = strat.item ? strat.item(L, { members, relics, party: cfg.party.length }) : pick(L);
    if (c.k === 'relic') { relics.push(c.r.id); if (c.r.hp) members.forEach((m) => { m.max += c.r.hp; m.hp += c.r.hp; }); }
    else if (c.k === 'up') { const m = c.m; upgrade(m, cfg.up); m.ups = (m.ups || 0) + 1; if (cfg.upHp && (!cfg.upHpN || m.ups <= cfg.upHpN)) { m.max += cfg.upHp; m.hp += cfg.upHp; } }
    else if (c.k === 'heal') members.forEach((m) => { m.max += cfg.healMax || 0; });
    else if (c.k === 'big') members.forEach((m) => { m.max += (cfg.healMax || 0) * cfg.bigMul; });
    else { const m = lost.pop(), used = new Set(members.map((x) => x.r + ',' + x.c)); let pos = null; for (const r of [2, 1, 0]) for (let q = 0; q < cols; q++) if (!pos && !used.has(r + ',' + q)) pos = [r, q]; m.r = pos[0]; m.c = pos[1]; m.hp = Math.ceil(m.max * cfg.recall); members.push(m); }   // 呼び戻す
  };
  const giveReward = (step) => {
      if (cfg.rw3 && !strat.reward && !BD) { const T = cfg.chiefs.includes(step) || (cfg.dive && (step === 1 || cfg.chiefs.includes(step - 1))) ? ['relic'] : cfg.dive ? ['up', 'big'] : shuf(['relic', 'up', 'big']).slice(0, 2); giveReward3(step, T.length < 2 ? T[0] : strat.type ? strat.type(T, { members, relics, party: cfg.party.length }) : pick(T)); return; }
      const free = cfg.relics.filter((x) => !relics.includes(x.id) && (cfg.relicAll || !x.unlock));   // v5.8.0：解放のいる回転レリックは relicAll のときだけ（既定は初めから出る4つ＝これまでの数字と同じ）
      const tags = (free.length ? ['relic'] : []).concat(['up', 'heal'], BD ? ['train'] : cfg.swap ? ['swap'] : []);
      let t = strat.reward ? strat.reward(tags, { members }) : pick(tags); if (!tags.includes(t)) t = pick(tags);
      // 入れ替え候補：いまの隊にいない職業から（全職業がいれば全体から）
      const have = new Set(members.map((m) => m.job)), pool = JOBS.filter((j) => !have.has(j.id)), job = (pool.length ? pick(pool) : pick(JOBS)).id;
      if (t === 'train') { const pw = (m) => m.hp * (m.atk + (m.heal || 0) * 2 + 4), m = members.reduce((a, b) => (pw(b) < pw(a) ? b : a)); m.atk += BD.train.atk; m.max += BD.train.hp; m.hp += BD.train.hp; return; }   // 鍛錬：1人の攻撃と最大HPを上げる
      if (t === 'swap' && cfg.refill && members.length < cfg.party.length) {
        // 補充：仲間が欠けているときは、誰も抜けずに空いたマスへ加わる（ゲームの runGrid と同じく回復列→補助列→攻撃列の順で空きを探す）
        const used = new Set(members.map((m) => m.r + ',' + m.c)); let pos = null;
        for (const r of [2, 1, 0]) for (let c = 0; c < cols; c++) if (!pos && !used.has(r + ',' + c)) pos = [r, c];
        const nm = member(job, pos[0], pos[1], 'f' + step, cfg); members.push(nm);
        if (cfg.swapBonus && cfg.refillBonus !== false) { for (let k = 0; k < cfg.swapBonus.ups; k++) upgrade(nm, cfg.up); nm.max += cfg.swapBonus.hp; nm.hp = nm.max; }
        if (cfg.refillMax != null) { nm.max = Math.round(nm.max * cfg.refillMax); nm.hp = nm.max; }   // 補充の仲間は見習い：最大HPが低い
      } else if (t === 'swap') {
        // 誰と入れ替えるか：strat.swapOut（既定は「強さ」がいちばん低い仲間）
        const pw = (m) => m.hp * (m.atk + (m.heal || 0) * 2 + (m.defSup || 0) + 4);
        const out = strat.swapOut ? strat.swapOut(members, job, R) : members.reduce((a, b) => (pw(b) < pw(a) ? b : a));
        const nm = member(job, out.r, out.c, 'w' + step, cfg); members[members.indexOf(out)] = nm;
        if (cfg.swapBonus) { for (let k = 0; k < cfg.swapBonus.ups; k++) upgrade(nm, cfg.up); nm.ups = cfg.swapBonus.ups; nm.max += cfg.swapBonus.hp; nm.hp = nm.max; }   // 新しい仲間は経験を積んでいる
        if (cfg.swapKeep) { for (let k = 0; k < (out.ups || 0); k++) upgrade(nm, cfg.up); nm.ups = out.ups || 0; nm.max += (out.max - JOBS.find((j) => j.id === out.job).hp) ; nm.hp = nm.max; }   // 去る仲間の強化（突入技・最大HP）を引き継ぐ
      } else if (t === 'relic') { const r = pick(free); relics.push(r.id); if (r.hp) members.forEach((m) => { m.max += r.hp; m.hp += r.hp; }); }   // 灯の石：手に入れたとき全員の最大HP+
      else if (t === 'up') { const m = pick(members); upgrade(m, cfg.up); m.ups = (m.ups || 0) + 1; if (cfg.upHp && (!cfg.upHpN || m.ups <= cfg.upHpN)) { m.max += cfg.upHp; m.hp += cfg.upHp; } }   // upHpN：最大HPが増えるのは1人につき最初の upHpN 回だけ（ゲームの EXP.upHpN と同じ。v5.9.20）   // upHp：強化した仲間の最大HPも増やす（ゲームの EXP.upHp と同じ。v5.6.2）
      else if (cfg.healFull === false) members.forEach((m) => { m.max += cfg.healMax || 0; });   // v5.10.73「鍛錬」：全快なし、最大HPだけ+healMax（いまのHPは増えない。ゲームと同じ）
      else members.forEach((m) => { m.max += cfg.healMax || 0; m.hp = m.max; });   // 手当て：全快（＋最大HP）
  };
  let snap = null, retried = 0;   // v6.0.0：1度だけのやり直し（cfg.retry）。深さ2〜5に入ったときの隊へ戻る。乱数は続きから（敵と亜種は引き直し。ゲームでは道と敵は同じ）
  for (let step = 1; step <= cfg.nodes; step++) {
    if (cfg.retry && !retried && cfg.chiefs.includes(step - 1)) snap = JSON.stringify({ step, members, relics, lost, met, rests });
    if (cfg.dive) cfg.depth = chapterOf(step, cfg) + 1;   // 試作（1つの隊で深さ1〜5）：深さは地点で決まる
    const ch = chapterOf(step, cfg), chief = cfg.chiefs.includes(step);
    const type = chief ? 'battle' : (strat.node ? strat.node(['battle', 'rest'], step, R, { members, party: cfg.party.length, lost: lost.length }) : pick(['battle', 'rest']));
    // v5.10.73：休息は呼び戻すだけ（cfg.restRecallOnly）。呼び戻せないときは休息を選べないので、戦闘へ進む（ゲームでは地図の休息が灰色）
    const noRest = type === 'rest' && cfg.restRecallOnly && !(cfg.recall && lost.length && members.length < cfg.party.length);
    if (type === 'rest' && !noRest) { rests++;
      // v5.10.69：呼び戻し（ゲームと同じ）：倒れた仲間がいて空きマスがあれば、最後に倒れた1人を最大HPの cfg.recall 倍（切り上げ）で、回復列→補助列→攻撃列の順の空きへ。
      //   標準の選び方は、呼び戻せるときは呼び戻す（strat.restPick で変えられる）
      const canRecall = cfg.recall && lost.length && members.length < cfg.party.length;
      if (canRecall && (cfg.restRecallOnly || !strat.restPick || strat.restPick({ members, lost }) === 'recall')) {
        const m = lost.pop(), used = new Set(members.map((x) => x.r + ',' + x.c)); let pos = null;
        for (const r of [2, 1, 0]) for (let c = 0; c < cols; c++) if (!pos && !used.has(r + ',' + c)) pos = [r, c];
        m.r = pos[0]; m.c = pos[1]; m.hp = Math.ceil(m.max * cfg.recall); members.push(m); recalls++;
        continue;
      }
      // v5.10.14：休息で「全快」か「突入技を鍛える」（ゲームと同じく強化の回数がいちばん少ない仲間）。標準の選び方は、HPの平均が cfg.restUp（既定0.7）以上なら鍛える
      const av = members.reduce((a, m) => a + m.hp / m.max, 0) / members.length, ru = cfg.restUp == null ? 0.7 : cfg.restUp;
      if (ru && av >= ru) { const m = members.reduce((a, b) => ((b.ups || 0) < (a.ups || 0) ? b : a)); upgrade(m, cfg.up); m.ups = (m.ups || 0) + 1; if (cfg.upHp && (!cfg.upHpN || m.ups <= cfg.upHpN)) { m.max += cfg.upHp; m.hp += cfg.upHp; } }
      else members.forEach((m) => { m.hp = Math.min(m.max, m.hp + Math.ceil(m.max * (cfg.restHeal == null ? 1 : cfg.restHeal))); });
      continue; }
    // v5.10.83：強敵（章に1回。呼び戻せる仲間がいるときは休息になるので選べない）。strat.elite を渡したときだけ選ぶ
    const elite = !chief && cfg.elite && cfg.elite.steps.includes(step) && !(cfg.recall && lost.length && members.length < cfg.party.length) && !!strat.elite && strat.elite({ step, members, party: cfg.party.length });
    battles++;
    // v5.10.85：直前に戦った敵は出さず、できるだけまだ会っていない敵を選ぶ（ゲームの expArrange。cfg.rw3 のとき）。深さ4の章の最初は深さ4の敵
    const pool0 = !cfg.dive && cfg.rw3 && (cfg.depth || 1) >= 4 && cfg.deepFoes && [1, 4, 7].includes(step) ? cfg.deepFoes[ch] : cfg.foes[ch].concat((cfg.depth || 1) >= 4 && cfg.deepFoes ? cfg.deepFoes[ch] : []);
    const pool1 = cfg.rw3 ? [pool0.filter((x) => !met.includes(x)), pool0.filter((x) => x !== met[met.length - 1]), pool0].find((a) => a.length) : pool0;
    const fk = pick(pool1), last = step === cfg.nodes; met.push(chief ? cfg.chiefFoe[ch] : fk);   // v5.10.14：深さ4の新しい敵も候補に（ゲームは章の最初の列に必ず出す。ここでは候補に混ぜるだけ）
    const dp = cfg.depth || 1, VK = Object.keys(VARIANTS).filter((k) => !VARIANTS[k].deep), VKD = Object.keys(VARIANTS);
    const pairV = () => { for (;;) { const a = pick(VKD), b = pick(VKD); if (a !== b && !['armor+layer', 'layer+armor', 'swarm+starve', 'starve+swarm'].includes(a + '+' + b)) return a + '+' + b; } };
    const vk = (!chief || (cfg.chiefVariant && !last)) && R() < (cfg.variantBy ? cfg.variantBy[dp] : dp >= 2 ? 1 : cfg.variantRate) ? ((cfg.variantBy ? (cfg.pairRate || {})[dp] : dp >= 3) && R() < ((cfg.pairRate || {})[dp] != null ? cfg.pairRate[dp] : 0.5) ? pairV() : pick(VK)) : null;   // v5.10.14：重ねる割合はゲームの EXP.pairRate（以前は深さ3から毎回重ねていた）   // 深さ（v5.6.7）：2＝かならず亜種、3＝亜種を2つ重ねる
    const en0 = enemyAt(step, fk, cfg, vk, relics.includes('chart') ? 0 : rests), bseed = Math.floor(R() * 1e9);
    if (elite) { en0.hp = Math.round(en0.hp * cfg.elite.hp); en0.pattern = en0.pattern.map((a) => (a.dmg ? Object.assign({}, a, { dmg: Math.round(a.dmg * cfg.elite.dmg) }) : a)); }
    if (chief && cfg.chiefUp && (cfg.depth || 1) >= cfg.chiefUp.from) en0.hp = Math.round(en0.hp * cfg.chiefUp.hp);   // v5.10.83：深さ2から章の主のHP×1.1
    const en = BD ? Object.assign({}, en0, { hp: Math.round(en0.hp * BD.hp), pattern: en0.pattern.map((a) => (a.dmg ? Object.assign({}, a, { dmg: Math.max(1, Math.round(a.dmg * BD.dmg)) }) : a)) }) : en0;
    const party = () => members.map((m) => Object.assign({}, m, { entry: Object.assign({}, m.entry) }));
    let res;
    if (policy === 'plan' || policy === 'fast') {   // fast：10手の全通りから、勝てる手順のうちいちばん短いもの（同じ手数なら倒れる仲間が少ない方）
      let best = null, sc0 = -1e9;
      for (let mk = 0; mk < 1024; mk++) {
        const r = battle(en, party(), (st) => (st.turn <= 10 ? !!((mk >> (st.turn - 1)) & 1) : SMART(st)), { cols, seed: bseed, relics, rot: cfg.rot, relicDefs: cfg.relics, combo: cfg.combo && ch >= (cfg.combo.from || 0) ? cfg.combo : null, lamp: cfg.lamp || null, charge: cfg.charge || null, buddy: !!BD, solo: cfg.solo || 0, whirl: (cfg.depth || 1) >= 5 });
        const sc = policy === 'fast' ? (r.win ? 1e7 : 0) - r.turns * 1e5 - r.fallen * 1000 + Object.values(r.hp).reduce((a, b) => a + b, 0) : (r.win ? 1e5 : 0) - r.fallen * 1000 + Object.values(r.hp).reduce((a, b) => a + b, 0);
        if (sc > sc0) { sc0 = sc; best = r; }
      }
      res = best;
    } else res = battle(en, party(), policy, { cols, seed: bseed, relics, rot: cfg.rot, relicDefs: cfg.relics, combo: cfg.combo && ch >= (cfg.combo.from || 0) ? cfg.combo : null, lamp: cfg.lamp || null, charge: cfg.charge || null, buddy: !!BD, solo: cfg.solo || 0, whirl: (cfg.depth || 1) >= 5 });
    if (strat.onBattle) strat.onBattle({ step, chief, base: enemyAt(step, fk, cfg, null, 0).name, name: en0.name, variant: vk, res });   // 調べもの用：1戦ごとの結果
    members.forEach((m) => { m.hp = res.hp[m.uid] != null ? res.hp[m.uid] : 0; });
    fallen += members.filter((m) => m.hp <= 0).length;
    members.filter((m) => m.hp <= 0).forEach((m) => lost.push(m));
    members = members.filter((m) => m.hp > 0);
    if ((!res.win || !members.length) && snap && !retried) { const o = JSON.parse(snap); retried = step; members = o.members; lost.splice(0, lost.length, ...o.lost); relics.splice(0, relics.length, ...o.relics); met.splice(0, met.length, ...o.met); rests = o.rests; step = o.step - 1; continue; }
    if (!res.win || !members.length) return { clear: false, reached: step, fallen, battles, relics, rests, recalls, retried };
    members.forEach((m) => { m.hp = Math.min(m.max, m.hp + Math.ceil(m.max * cfg.afterHeal)); });
    if (!last) {
      giveReward(step); if (elite) for (let q = 0; q < cfg.elite.extra; q++) giveReward(step);
      if (chief) { if (BD) members.forEach((m) => { m.hp = m.max; }); else reinforce(members, cfg, cols, R, 's' + step, lost); rests = 0; }   // 章を越えた（バディは仲間を補わず、全快だけ）
    }
  }
  // 第4章（試作・ステージ4設計書 2026-11-16）：cfg.ch4 を渡したときだけ。毒竜のあと「さらに底へ」（倒れた仲間は戻らない・章の主の休みの数え直し）。
  //   地点11・12は新しい敵2種を1回ずつ（どちらが先かは乱数）か休息、地点13は第4章の主。strat.pol4：第4章だけの戦い方（既定は policy）
  if (cfg.ch4) {
    const C4 = cfg.ch4, pol4 = strat.pol4 || policy, c4 = Object.assign({}, cfg, { chiefs: cfg.chiefs.concat([cfg.nodes + 3]), chiefFoe: cfg.chiefFoe.concat([C4.chief]), hp: cfg.hp.concat(C4.hp), dmg: cfg.dmg.concat(C4.dmg) });
    C4.defs && Object.assign(c4, C4.defs);
    rests = 0; const order = R() < 0.5 ? C4.foes.slice() : C4.foes.slice().reverse(); let fi = 0;
    for (let k = 0; k < 3; k++) {
      const step = cfg.nodes + 1 + k, chief = k === 2;
      const type = chief ? 'battle' : (strat.node ? strat.node(['battle', 'rest'], step, R) : pick(['battle', 'rest']));
      if (type === 'rest') { rests++; members.forEach((m) => { m.hp = Math.min(m.max, m.hp + Math.ceil(m.max * (cfg.restHeal == null ? 1 : cfg.restHeal))); }); continue; }
      battles++;
      const fk = chief ? null : order[fi++ % order.length], dp = cfg.depth || 1, VK = Object.keys(VARIANTS).filter((x) => !VARIANTS[x].deep), VKD = Object.keys(VARIANTS);
      const pairV = () => { for (;;) { const a = pick(VKD), b = pick(VKD); if (a !== b && !['armor+layer', 'layer+armor', 'swarm+starve', 'starve+swarm'].includes(a + '+' + b)) return a + '+' + b; } };
      const vk = !chief && R() < (dp >= 2 ? 1 : cfg.variantRate) ? (dp >= 3 ? pairV() : pick(VK)) : null;
      const en = enemyAt(step, fk, c4, vk, relics.includes('chart') ? 0 : rests), bseed = Math.floor(R() * 1e9);
      const party = () => members.map((m) => Object.assign({}, m, { entry: Object.assign({}, m.entry) }));
      const bo = { cols, seed: bseed, relics, rot: cfg.rot, relicDefs: cfg.relics, combo: cfg.combo || null, lamp: cfg.lamp || null, charge: cfg.charge || null };
      let res;
      if (pol4 === 'plan') { let best = null, sc0 = -1e9; for (let mk = 0; mk < 1024; mk++) { const r = battle(en, party(), (st) => (st.turn <= 10 ? !!((mk >> (st.turn - 1)) & 1) : SMART(st)), bo); const sc = (r.win ? 1e5 : 0) - r.fallen * 1000 + Object.values(r.hp).reduce((a, b) => a + b, 0); if (sc > sc0) { sc0 = sc; best = r; } } res = best; }
      else res = battle(en, party(), pol4, bo);
      members.forEach((m) => { m.hp = res.hp[m.uid] != null ? res.hp[m.uid] : 0; });
      fallen += members.filter((m) => m.hp <= 0).length;
      members = members.filter((m) => m.hp > 0);
      if (!res.win || !members.length) return { clear: true, reached: cfg.nodes, fallen, battles, relics, ch4: { win: false, reached: step } };
      members.forEach((m) => { m.hp = Math.min(m.max, m.hp + Math.ceil(m.max * cfg.afterHeal)); });
      if (!chief) giveReward(step);
    }
    return { clear: true, reached: cfg.nodes, fallen, battles, relics, ch4: { win: true, reached: cfg.nodes + 3 } };
  }
  return { clear: true, reached: cfg.nodes, fallen, battles, relics, rests, recalls, retried };
}

export function report(n = 200, over = {}) {
  const cfg = Object.assign({}, EXP, over);
  const rate = (pol, strat, N = n) => {
    let c = 0, f = 0; const reach = [0, 0, 0], pass = [0, 0, 0];
    for (let i = 1; i <= N; i++) {
      const r = playRun(i * 7919, pol, strat, over); if (r.clear) c++; f += r.fallen;
      cfg.chiefs.forEach((cs, k) => { const from = k ? cfg.chiefs[k - 1] : 0; if (r.reached > from) { reach[k]++; if (r.clear || r.reached > cs) pass[k]++; } });
    }
    return { clear: c / N, fallen: f / N, chap: pass.map((p, k) => (reach[k] ? p / reach[k] : 0)) };
  };
  function rng2(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  let rr = rng2(12345); const RANDOM = () => rr() < 0.5;
  const out = { stay: rate(STAY), always: rate(() => true), combo: !!cfg.combo }; rr = rng2(12345); out.random = rate(RANDOM);
  CSTAT.fires = 0; CSTAT.battles = 0; Object.assign(LSTAT, { on: true, n: 0, sum: 0, top: 0 }); out.smart = rate(SMART); LSTAT.on = false; out.lamp = cfg.lamp ? { avg: LSTAT.n ? LSTAT.sum / LSTAT.n : 0, top: LSTAT.n ? LSTAT.top / LSTAT.n : 0 } : null; out.fires = CSTAT.battles ? CSTAT.fires / CSTAT.battles : 0; out.plan = rate('plan', {}, Math.min(n, 120));
  out.rewards = { relic: rate(SMART, { reward: () => 'relic' }).clear, up: rate(SMART, { reward: () => 'up' }).clear, heal: rate(SMART, { reward: () => 'heal' }).clear };
  if (over.buddy && over.buddy.pair) out.rewards.train = rate(SMART, { reward: () => 'train' }).clear; else if (cfg.swap) out.rewards.swap = rate(SMART, { reward: () => 'swap' }).clear;
  out.nodes = { fight: rate(SMART, { node: () => 'battle' }).clear, rest: rate(SMART, { node: () => 'rest' }).clear };
  return out;
}
// 事前に決めた合格線（全3章。2026-10-25）
export function judge(o) {
  const rw = Object.values(o.rewards), gap = o.plan.clear - o.smart.clear;
  return [
    ['回さない ≦5%', o.stay.clear <= 0.05],
    ['毎ターン回すだけ ≦15%', o.always.clear <= 0.15],
    ['でたらめ ≦15%', o.random.clear <= 0.15],
    ['標準 最後まで 25〜50%', o.smart.clear >= 0.25 && o.smart.clear <= 0.5],
    ['名人と標準の差 ≦45pt', gap <= 0.45],
    ['各章の突破率（着いた人のうち）50〜90%', o.smart.chap.every((x) => x >= 0.5 && x <= 0.9)],
    ['報酬の差（入れ替えを含む4種） ≦10pt', Math.max(...rw) - Math.min(...rw) <= 0.10],
    ['標準：戦う ≧ 休む', o.nodes.fight >= o.nodes.rest]
  ].concat(o.combo && !o.lamp ? [['回転コンボの発動 0.7〜1.3回／戦（標準）', o.fires >= 0.7 && o.fires <= 1.3]] : [])
   .concat(o.lamp ? [['灯：受け渡しの平均の段 1.6〜2.4（標準）', o.lamp.avg >= 1.6 && o.lamp.avg <= 2.4], ['灯：最大段での受け渡し 15〜40%（標準）', o.lamp.top >= 0.15 && o.lamp.top <= 0.4]] : []);
}

if (process.argv[1] && /(^|[\\/])expsim\.mjs$/.test(process.argv[1])) {
  const n = +(process.argv[2] || 200), over = Object.assign({ size: 4 }, process.argv[3] ? JSON.parse(process.argv[3]) : {});
  const p = (v) => (v * 100).toFixed(1) + '%';
  const o = report(n, over);
  console.log(`== 遠征（全3章・仲間4人・盤 3列×${EXP.cols}）`);
  console.log(`回さない ${p(o.stay.clear)}　毎ターン回す ${p(o.always.clear)}　でたらめ ${p(o.random.clear)}　標準 ${p(o.smart.clear)}（倒れ ${o.smart.fallen.toFixed(2)}人）　名人 ${p(o.plan.clear)}（倒れ ${o.plan.fallen.toFixed(2)}人）`);
  console.log(`標準の章ごとの突破率（着いた人のうち）：${o.smart.chap.map((x, i) => '第' + (i + 1) + '章 ' + p(x)).join('　')}`);
  console.log(`報酬はいつも：レリック ${p(o.rewards.relic)}　突入技の強化 ${p(o.rewards.up)}　手当て ${p(o.rewards.heal)}` + (o.rewards.swap != null ? `　仲間の入れ替え ${p(o.rewards.swap)}` : ''));
  console.log(`地点の選び方：戦闘を常に ${p(o.nodes.fight)}　休息を常に ${p(o.nodes.rest)}`);
  if (o.combo && !o.lamp) console.log(`回転コンボ：発動 ${o.fires.toFixed(2)}回／戦（標準・コンボのある戦闘だけ）`);
  if (o.lamp) console.log(`灯：受け渡しの平均の段 ${o.lamp.avg.toFixed(2)}　最大段での受け渡し ${p(o.lamp.top)}（標準）`);
  judge(o).forEach(([k, v]) => console.log((v ? '  OK  ' : '  NG  ') + k));
}
