#!/usr/bin/env bash
# 全テストを2段で流す（v5.5.6。以前は1本ずつ順番に、約50分）
#   1段目：速さ・動きの時間に関係しないテストを、JOBS 本ずつ並べて流す（既定は CPU の数）
#   2段目：速さ・動きの時間を測るテスト（STAGE2）だけを、ほかに何も動いていない状態で1本ずつ流す。並べると揺れるため
#   bash tests/run-all.sh          # 全部（fuzz も入る）
#   NOFUZZ=1 bash tests/run-all.sh # fuzz を外す（既定は入る。FUZZ_RUNS=ラン数 既定1（v5.10.60 で2→1。時間を減らすため） / FUZZ_LIMIT=秒 既定900。打ち切りは不合格として数える）
#   JOBS=1 bash tests/run-all.sh   # 以前と同じく全部を1本ずつ
# 結果のまとめ（2026-11-02）：
#   tests/out/summary.md  … テストごとの時間・合否・落ちた行を1枚に（毎回上書き）。遅い順の上位も出す
#   tests/out/history.tsv … 日時・コミット・テスト・秒・終了コードを1行ずつ足していく（揺れの記録。消さない）
cd "$(dirname "$0")/.." || exit 2
LIST="v600 v601 v602 v603 v611 v620 v621 v625 v630 v640 v642 v644 v660 dive_forecast dive_reported reg nav tutheal layout phonefit route speed skin expedition expparity gaugeui refill world ux2 sound wording settings trinity display battlesave fixes updates fx audit depth ui522 v530 v531 v532 v533 v534 tune v536 v537 v538 v539 v5310 v540 v541 v542 v543 v544 v547 v548 v549 v550 v555 v556 v557 v558 v561 v562 v563 v564 v565 v566 v567 v568 v570 v571 v572 v573 v574 v575 v57tip v576 v577 v578 v580 v581 v584 v585 v586 v587 v5814 v5815 v5816 v5817 v5818 v5819 v5821 v5822 v590 v591 v592 v593 v594 v595 v596 v597 v598 v599 v5910 v5911 v5912 v5913 v5914 v5915 v5916 v5917 v5918 v5919 v5920 v5922 v510 v5106 v5107 v51013 v51014 v51015 v51017 v5109 v51011 v51012 v51018 v51019 v51020 v51021 v51022 v51023 v51024 v51025 v51026 v51028 v51029 v51030 v51031 v51032 v51033 v51034 v51035 v51036 fontcover v51038 v51040 v51041 v51042 v51043 v51044 v51046 v51047 v51048 v51049 v51050 v51051 v51052 v51054 v51055 v51056 v51057 v51057u v51059 v51062 v51069 v51070 v51071 v51072 v51073 v51074 v51075 v51077 v51078 v51079 v51079b v51080 v51081 v51082 v51083 v51084 v51085 v51086 v51087 v51088 v51089 v51091 v51092 v51094 v51095 v51096 v51097 v51099 v5111 v5112 v5113 fuzz" # v650（あだ名の隊）は、v6.6.0 であだ名をなくしたので外した。騎士団の30年専用のテスト(rogue・squads・telemetry)は、モードの削除に合わせて外した。v583・v588・v589・v5810・v5811（コードで描いた骨組みの攻撃の動き）は、v5.10.0 で絵が MiMU に替わり骨組みを使わなくなったので外した。lamp・v5813（灯の試作 ?lamp。v5.10.63 で削った）も外した。v545・v552（一巡りの灯）は、v5.10.59 で灯をなくしたので外した。v51053（列の溜めの目盛り・?charge の試作）は、v5.10.59 で溜めを仲間ごとにしたので外した（新しい溜めは v51059）
[ -n "$ONLY" ] && LIST="$ONLY"   # ONLY="reg nav" のように、流すテストを絞れる（まとめの確かめ・短いテスト用）
# fuzz（でたらめ操作）も既定で流す（2026-11-03。入っていなかったため、壊れても8日間気づかなかった）。NOFUZZ=1 で外せる
[ -n "$NOFUZZ" ] && LIST="${LIST/ fuzz/}"
LIMIT="${FUZZ_LIMIT:-900}"
mkdir -p tests/out
SUM="tests/out/summary.md"; HIST="tests/out/history.tsv"; ROWS="tests/out/.rows.tsv"; : > "$ROWS"
[ -f "$HIST" ] || printf 'date\tcommit\ttest\tsec\texit\tng\n' > "$HIST"
COMMIT="$(git rev-parse --short HEAD 2>/dev/null || echo '-')$(git diff --quiet 2>/dev/null || echo '+変更あり')"
BRANCH="$(git rev-parse --abbrev-ref HEAD 2>/dev/null || echo '-')"
START="$(date '+%Y-%m-%d %H:%M:%S')"; T0=$(date +%s)
# 2段目に回す：速さ・時間を測るテスト（speed・fx・v542 の数え上げ0.35秒）、並べると揺れたことのあるテスト（layout）、動きの途中を測るテスト（v537・v538）
STAGE2="${STAGE2:-speed fx layout v537 v538 v542 v578 audit battlesave reg expedition}"
JOBS="${JOBS:-$(nproc 2>/dev/null || echo 2)}"
S1=""; S2=""
for t in $LIST; do case " $STAGE2 " in *" $t "*) S2="$S2 $t";; *) S1="$S1 $t";; esac; done
# 1段目は長いものから流す（並べたときに、最後に長いのが1本だけ残らないように）
S1=" $(for t in fuzz expedition; do case " $S1 " in *" $t "*) printf '%s ' "$t";; esac; done)$(for t in $S1; do case "$t" in fuzz|expedition) ;; *) printf '%s ' "$t";; esac; done)"
run_one() {
  local t="$1" log="tests/out/$1.log" s code sec ng
  s=$(date +%s)
  if [ "$t" = fuzz ]; then timeout "$LIMIT" node tests/$t.js "${FUZZ_RUNS:-1}" >"$log" 2>&1; elif [ "$t" = expedition ]; then timeout 1500 node tests/$t.js >"$log" 2>&1; elif false || [ "$t" = v5822 ] || [ "$t" = v601 ]; then timeout 900 node tests/$t.js >"$log" 2>&1; else timeout 600 node tests/$t.js >"$log" 2>&1; fi   # expedition は10地点を通しで遊ぶので長い（重い時は9分を超える）
  code=$?
  sec=$(( $(date +%s) - s ))
  ng=$(grep -c "  NG" "$log")
  # 不合格の行（NG・FAIL・不合格）と末尾を残す。並べて流すので、1本ぶんをまとめて出す
  { echo "== $t（${sec}秒・終了コード $code）"; grep -E "NG|不合格|FAIL|Error" "$log" | head -20; tail -3 "$log"; } 
  printf '%s\t%s\t%s\t%s\t%s\t%s\n' "$(date '+%Y-%m-%d %H:%M')" "$COMMIT" "$t" "$sec" "$code" "$ng" >> "$HIST"
  printf '%s\t%s\t%s\t%s\n' "$t" "$sec" "$code" "$ng" > "tests/out/.row.$t"
}
echo "-- 1段目（${JOBS}本ずつ並べて）:$S1"
for t in $S1; do
  run_one "$t" &
  while [ "$(jobs -rp | wc -l)" -ge "$JOBS" ]; do wait -n; done
done
wait
echo "-- 2段目（1本ずつ、ほかに何も動かさずに）:$S2"
for t in $S2; do run_one "$t"; done
# 3段目（v5.10.60・2026-12-17 Jiro さん承認：案2）：1段目・2段目で落ちたテストを、ほかに何も動かさずに1本ずつもう一度流す。
#   2回目に合格したものは「流し直しで合格」として、まとめに必ず書く（1回目の記録は tests/out/<名前>.first.log と history.tsv に残る）。NORETRY=1 で流し直さない
RETRY=""
if [ -z "$NORETRY" ]; then
  R3=""; for t in $S1 $S2; do f="tests/out/.row.$t"; [ -f "$f" ] || continue; IFS=$'\t' read -r _ _ code _ < "$f"; [ "$code" != 0 ] && R3="$R3 $t"; done
  [ -n "$R3" ] && echo "-- 3段目（落ちたものを1本ずつ流し直す）:$R3"
  for t in $R3; do cp "tests/out/$t.log" "tests/out/$t.first.log"; run_one "$t"; IFS=$'\t' read -r _ _ code _ < "tests/out/.row.$t"; [ "$code" = 0 ] && RETRY="$RETRY $t"; done
fi
fail=0; failed=""
for t in $S1 $S2; do f="tests/out/.row.$t"; [ -f "$f" ] || continue; cat "$f" >> "$ROWS"; rm -f "$f"; IFS=$'\t' read -r _ _ code _ < <(cat "$ROWS" | tail -1); if [ "$code" != 0 ]; then fail=$((fail+1)); failed="$failed $t(exit=$code)"; fi; done
TOTAL=$(( $(date +%s) - T0 ))
# ---- まとめを書く ----
{
  echo "# テスト結果のまとめ"
  echo
  echo "- 開始：$START　所要：$((TOTAL / 60))分$((TOTAL % 60))秒"
  echo "- ブランチ：$BRANCH　コミット：$COMMIT　並べた本数：$JOBS（2段目：$S2 ）"
  if [ $fail -eq 0 ]; then echo "- 結果：**全て合格**（$(wc -l < "$ROWS")本）"; else echo "- 結果：**不合格 $fail 本**：$failed"; fi
  [ -n "$RETRY" ] && echo "- 流し直しで合格（1回目は不合格。揺れの記録）：$RETRY"
  echo
  if [ $fail -ne 0 ]; then
    echo "## 落ちたテスト"
    echo
    while IFS=$'\t' read -r t sec code ng; do
      [ "$code" = 0 ] && continue
      why="終了コード $code"; [ "$code" = 124 ] && why="時間切れ"
      echo "### $t（$why・NG $ng 件・${sec}秒）"
      echo
      echo '```'
      { grep -E "  NG|不合格|FAIL|Error|Timeout|exceeded|tests/[a-z0-9]+\.js:[0-9]+" "tests/out/$t.log" | head -8; } | cut -c1-300
      echo '```'
      echo
    done < "$ROWS"
  fi
  echo "## 遅い順（上位10本）"
  echo
  echo "| テスト | 秒 | 結果 |"
  echo "|---|---:|---|"
  sort -t$'\t' -k2,2nr "$ROWS" | head -10 | while IFS=$'\t' read -r t sec code ng; do echo "| $t | $sec | $([ "$code" = 0 ] && echo 合格 || echo "不合格($code)") |"; done
  echo
  echo "## 全部（実行順）"
  echo
  echo "| テスト | 秒 | 結果 | NG |"
  echo "|---|---:|---|---:|"
  while IFS=$'\t' read -r t sec code ng; do echo "| $t | $sec | $([ "$code" = 0 ] && echo 合格 || echo "不合格($code)") | $ng |"; done < "$ROWS"
  echo
  echo "## これまでに落ちた回数（history.tsv より、多い順）"
  echo
  awk -F'\t' 'NR>1 { n[$3]++; if ($5 != 0) f[$3]++ } END { for (t in f) printf "| %s | %d / %d 回 |\n", t, f[t], n[t] }' "$HIST" | sort -t'|' -k3,3nr | head -10 | { echo "| テスト | 落ちた / 流した |"; echo "|---|---|"; cat; }
} > "$SUM"
rm -f "$ROWS"
echo
if [ $fail -eq 0 ]; then echo "全て合格${RETRY:+（流し直しで合格：$RETRY）}"; else echo "不合格 $fail 本:$failed"; fi
echo "まとめ：$SUM"
exit $((fail>0))
