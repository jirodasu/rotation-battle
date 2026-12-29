// 試作の置き場（2026-12-17 Jiro さん承認：案3）。いまの作業中の index.html を preview/index.html に写す。
//   本番（ルートの index.html）は変えない。全テストは流さない（本番に入れるときに流す）。
//   ・<base href="../"> で、絵・フォントは本番と同じものを使う。音は preview/snd/ に写して使う（新しい音を試せるように）
//   ・保存（localStorage）は名前の頭に "pv:" を付けて本番と分ける
//   ・オフライン用の仕組み（サービスワーカー）は登録しない
//   ・画面の左下に「試作 ver …」の札
//   ・置き場を変えると（例 preview-story）、保存の頭の文字も別になり、書体もその中に写す（新しい字を試せるように）。preview/ は 6.0.0 の前の試作で終わり（2026-12-29）
//   node tools/preview.mjs [メモ] [置き場=preview] [最初に入れておく遠征の記録 JSON]   → preview/index.html を書く（コミットと push は別）
import fs from 'fs';
import path from 'path';
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
let s = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const ver = (/APP_VERSION = '([^']+)'/.exec(s) || [])[1] || '?';
const note = (process.argv[2] || '').replace(/[<>&"]/g, '');
const DIR = process.argv[3] || 'preview', PRE = DIR === 'preview' ? 'pv:' : 'pv-' + DIR.replace(/[^a-z0-9]/g, '') + ':', SEED = process.argv[4] || '';
const stamp = new Date(Date.now() + 9 * 3600e3).toISOString().slice(5, 16).replace('T', ' ');
const head = '<head>\n<base href="../">\n<script>/* 試作：保存を本番と分ける */(function(){var P="' + PRE + '",S=Storage.prototype,g=S.getItem,s=S.setItem,r=S.removeItem;S.getItem=function(k){return g.call(this,P+k)};S.setItem=function(k,v){return s.call(this,P+k,v)};S.removeItem=function(k){return r.call(this,P+k)};var y=S.key;S.key=function(i){var k=y.call(this,i);return k===null?null:k.indexOf(P)===0?k.slice(P.length):"live:"+k};window.__rbPreview=true;' + (SEED ? 'try{if(!localStorage.getItem("rb-exp")){localStorage.setItem("rb-exp",' + JSON.stringify(JSON.stringify(JSON.parse(SEED))) + ');localStorage.setItem("rb-story","1")}}catch(e){}' : '') + '})();</script>';
const n0 = s.length;
s = s.replace('<head>', head);
s = s.replace(/<title>/, '<title>【試作】');
s = s.replace("if (!itch && 'serviceWorker' in navigator", "if (false && !itch && 'serviceWorker' in navigator");
const badge = '<div id="pvBadge" style="position:fixed;left:6px;bottom:calc(6px + env(safe-area-inset-bottom));z-index:99999;pointer-events:none;font:700 11px/1.3 sans-serif;color:#1b1206;background:#f6c35a;border-radius:6px;padding:2px 6px;opacity:.92;box-shadow:0 1px 4px rgba(0,0,0,.5)">試作 ver ' + ver + ' · ' + stamp + (note ? ' · ' + note : '') + '</div>';
s = s.replace('</body>', badge + '\n</body>');
// 音は試作の中の preview/snd/ から読む（新しい音を本番に入れる前に試作で聞けるように。2026-12-18）
if (DIR === 'preview') s = s.split("url: 'snd/").join("url: 'preview/snd/"); else { s = s.replace(/url\((['"]?)fonts\//g, 'url($1' + DIR + '/fonts/'); fs.mkdirSync(path.join(ROOT, DIR, 'fonts'), { recursive: true }); for (const f of fs.readdirSync(path.join(ROOT, 'fonts'))) if (/\.woff2?$/.test(f)) fs.copyFileSync(path.join(ROOT, 'fonts', f), path.join(ROOT, DIR, 'fonts', f)); }
if (s.length === n0 || !s.includes('if (false && !itch') || !s.includes('<base href="../">')) { console.error('試作の書き換えができなかった（index.html の形が変わった？）'); process.exit(1); }
fs.mkdirSync(path.join(ROOT, DIR), { recursive: true });
if (DIR === 'preview') { fs.mkdirSync(path.join(ROOT, DIR, 'snd'), { recursive: true }); for (const f of fs.readdirSync(path.join(ROOT, 'snd'))) fs.copyFileSync(path.join(ROOT, 'snd', f), path.join(ROOT, DIR, 'snd', f)); }
fs.writeFileSync(path.join(ROOT, DIR, 'index.html'), s);
console.log(DIR + '/index.html を書いた（ver ' + ver + '・' + stamp + (note ? '・' + note : '') + '）');
