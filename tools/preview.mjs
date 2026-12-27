// 試作の置き場（2026-12-17 Jiro さん承認：案3）。いまの作業中の index.html を preview/index.html に写す。
//   本番（ルートの index.html）は変えない。全テストは流さない（本番に入れるときに流す）。
//   ・<base href="../"> で、絵・フォントは本番と同じものを使う。音は preview/snd/ に写して使う（新しい音を試せるように）
//   ・保存（localStorage）は名前の頭に "pv:" を付けて本番と分ける
//   ・key(i) も印を外した名前で返す（記録のリセットが試作の保存を見つけられるように。本番の保存は live: を付けて返し、消す対象から外す。2026-12-28）
//   ・オフライン用の仕組み（サービスワーカー）は登録しない
//   ・画面の左下に「試作 ver …」の札
//   node tools/preview.mjs [メモ]   → preview/index.html を書く（コミットと push は別）
import fs from 'fs';
import path from 'path';
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
let s = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const ver = (/APP_VERSION = '([^']+)'/.exec(s) || [])[1] || '?';
const note = (process.argv[2] || '').replace(/[<>&"]/g, '');
const stamp = new Date(Date.now() + 9 * 3600e3).toISOString().slice(5, 16).replace('T', ' ');
const head = '<head>\n<base href="../">\n<script>/* 試作：保存を本番と分ける */(function(){var P="pv:",S=Storage.prototype,g=S.getItem,s=S.setItem,r=S.removeItem;S.getItem=function(k){return g.call(this,P+k)};S.setItem=function(k,v){return s.call(this,P+k,v)};S.removeItem=function(k){return r.call(this,P+k)};var y=S.key;S.key=function(i){var k=y.call(this,i);return k===null?null:k.indexOf(P)===0?k.slice(P.length):"live:"+k};window.__rbPreview=true;})();</script>';
const n0 = s.length;
s = s.replace('<head>', head);
s = s.replace(/<title>/, '<title>【試作】');
s = s.replace("if (!itch && 'serviceWorker' in navigator", "if (false && !itch && 'serviceWorker' in navigator");
const badge = '<div id="pvBadge" style="position:fixed;left:6px;bottom:calc(6px + env(safe-area-inset-bottom));z-index:99999;pointer-events:none;font:700 11px/1.3 sans-serif;color:#1b1206;background:#f6c35a;border-radius:6px;padding:2px 6px;opacity:.92;box-shadow:0 1px 4px rgba(0,0,0,.5)">試作 ver ' + ver + ' · ' + stamp + (note ? ' · ' + note : '') + '</div>';
s = s.replace('</body>', badge + '\n</body>');
// 音は試作の中の preview/snd/ から読む（新しい音を本番に入れる前に試作で聞けるように。2026-12-18）
s = s.split("url: 'snd/").join("url: 'preview/snd/");
if (s.length === n0 || !s.includes('if (false && !itch') || !s.includes('<base href="../">')) { console.error('試作の書き換えができなかった（index.html の形が変わった？）'); process.exit(1); }
fs.mkdirSync(path.join(ROOT, 'preview'), { recursive: true });
fs.mkdirSync(path.join(ROOT, 'preview', 'snd'), { recursive: true });
for (const f of fs.readdirSync(path.join(ROOT, 'snd'))) fs.copyFileSync(path.join(ROOT, 'snd', f), path.join(ROOT, 'preview', 'snd', f));
fs.writeFileSync(path.join(ROOT, 'preview', 'index.html'), s);
console.log('preview/index.html を書いた（ver ' + ver + '・' + stamp + (note ? '・' + note : '') + '）');
