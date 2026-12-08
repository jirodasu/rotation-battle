#!/bin/sh
# itch.io に上げる zip を作る（ブラウザで遊ぶ HTML のゲームとして上げる）
#   使い方：sh tools/itch_build.sh 出力先.zip
#   中身：index.html と、それが読む音・絵・字形（snd・img・fonts）とアイコン。
#   sw.js は入れない（itch.io の上ではオフライン用の仕組みを登録しない。index.html 側でも止めている）。
#   テスト・道具・classic（古い版）は入れない。
set -e
OUT=${1:-rotation-battle-itch.zip}
case "$OUT" in /*) ;; *) OUT="$PWD/$OUT" ;; esac
cd "$(dirname "$0")/.."
mkdir -p "$(dirname "$OUT")"; rm -f "$OUT"
zip -qr "$OUT" index.html frame.html manifest.webmanifest apple-touch-icon.png favicon-32.png icon-192.png icon-512.png icon-maskable-512.png snd img fonts -x '*.DS_Store'
ls -l "$OUT"
