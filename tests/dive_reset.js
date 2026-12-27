// 試作のリセット：試作の記録だけが消え、設定と本番の保存は残る（node tests/dive_reset.js [webkit]）
const fs=require('fs'),path=require('path'),http=require('http'),ROOT=path.join(__dirname,'..');
const TY={'.html':'text/html; charset=utf-8','.js':'text/javascript','.webp':'image/webp','.png':'image/png','.woff':'font/woff'};
const srv=http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u.endsWith('/'))u+='index.html';if(u==='/404blank.html'){r.setHeader('content-type','text/html');r.end('<p>.');return;}const p=path.join(ROOT,path.normalize(u));if(!p.startsWith(ROOT)||!fs.existsSync(p)){r.statusCode=404;r.end();return;}r.setHeader('content-type',TY[path.extname(p)]||'application/octet-stream');fs.createReadStream(p).pipe(r);});
let ng=0;const ok=(c,m)=>{console.log((c?'  OK  ':'  NG  ')+m);if(!c)ng++;};
(async()=>{await new Promise(z=>srv.listen(0,'127.0.0.1',z));const U='http://127.0.0.1:'+srv.address().port+'/';
let b;if(process.argv[2]==='webkit'){const pw=require(require.resolve('playwright',{paths:[ROOT,'/usr/lib/node_modules','/usr/local/lib/node_modules',...(process.env.NODE_PATH||'').split(':')]}));b=await pw.webkit.launch();}else b=await require('./_env').launch();
for(const [w,h] of [[320,568],[375,667],[390,844]]){const c=await b.newContext({viewport:{width:w,height:h},locale:'ja-JP',hasTouch:true}),p=await c.newPage();p.on('pageerror',e=>ok(false,'エラー '+e.message));
const raw=()=>p.evaluate(()=>{const o={};for(const k of Object.keys(localStorage))o[k]=localStorage[k];return o;});
await p.goto(U+'404blank.html');await p.waitForTimeout(400);
await p.evaluate(()=>{const s=(k,v)=>localStorage.setItem(k,v);s('rb-exp-save','本番');s('rb-exp','本番');s('rb-stars','本番');s('pv:rb-story','1');s('pv:rb-dive',JSON.stringify({runs:7}));s('pv:rb-dive-st','{"1:std":1}');s('pv:rb-dive-end','1');s('pv:rb-tips','{"stars":1}');s('pv:rb-snd','0');});
await p.goto(U+'preview/');await p.waitForTimeout(1500);const v=await p.evaluate(()=>!!document.getElementById('setReset'));ok(v,w+' 試作が開く');
await p.evaluate(()=>document.getElementById('setReset').click());await p.waitForTimeout(900);
const g=await p.evaluate(()=>{const e=document.getElementById('rcGo'),r=e.getBoundingClientRect(),t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return {on:!e.disabled,hit:!!t&&(t===e||e.contains(t)),txt:document.getElementById('rcBody').innerText.replace(/\s+/g,' ')};});
ok(g.on&&g.hit,w+' 「すべて消す」が見えて押せる');ok(/7回/.test(g.txt),w+' 確認に試作の記録が出る');
await Promise.all([p.waitForNavigation({timeout:8000}).catch(()=>ok(false,w+' 開き直さない')),p.click('#rcGo')]);await p.waitForTimeout(1800);
const a=await raw(),m=a['pv:rb-dive']?JSON.parse(a['pv:rb-dive']):{};
ok(/\/preview\/$/.test(p.url()),w+' 試作のまま開き直す');
ok(!a['pv:rb-dive-st']&&!a['pv:rb-dive-end']&&!a['pv:rb-story']&&!a['pv:rb-dive-save']&&m.runs===1&&!Object.keys(m.won||{}).length&&m.bought.twin===1&&!/stars/.test(a['pv:rb-tips']||''),w+' 試作の記録と既読が消え、全解放の始まりに戻る');
ok(a['pv:rb-snd']==='0',w+' 音の設定は残る');ok(['rb-exp-save','rb-exp','rb-stars'].every(k=>a[k]==='本番'),w+' 本番の保存は残る');
if(w===390){console.log('  試作の記録の中身 '+a['pv:rb-dive']);await p.screenshot({path:'/tmp/rst.png'});console.log('  残り '+Object.keys(a).join(' '));}
await c.close();}await b.close();srv.close();console.log(ng?'不合格 '+ng+' 件':'全て合格');process.exit(ng?1:0);})();
