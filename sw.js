/* 灯を継ぐ隊列 -LAST ROTATION-（旧名：ローグライク・ローテーションバトル） — オフラインでも遊べるようにするためのサービスワーカー */
const VERSION = 'rb-6.6.0';
const SHELL = ['./', './index.html', './frame.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png', './favicon-32.png', './img/bg_title.webp', './img/bg_tall.webp', './img/bg_wide.webp', './img/ground.webp', './fonts/ShipporiMincho-700.woff', './fonts/ShipporiMincho-800.woff', './fonts/ZenKaku-500.woff', './fonts/ZenKaku-700.woff', './fonts/ZenKaku-900.woff', './snd/vo_warrior.mp3', './snd/vo_knight.mp3', './snd/vo_samurai.mp3', './snd/vo_archer.mp3', './snd/vo_witch.mp3', './snd/vo_cleric.mp3', './snd/vo_monk.mp3', './snd/se_rotate.wav', './snd/se_stay.wav', './snd/se_tap.wav', './snd/se_page.wav', './snd/se_pick.wav', './snd/se_swap.wav', './snd/se_nope.wav', './snd/se_go.wav', './snd/se_start.wav', './snd/se_atk_warrior.wav', './snd/se_atk_knight.wav', './snd/se_atk_samurai.wav', './snd/se_atk_witch.wav', './snd/se_atk_cleric.wav', './snd/se_atk_monk.wav', './snd/se_atk_archer.wav', './snd/se_entry_warrior.wav', './snd/se_entry_knight.wav', './snd/se_entry_samurai.wav', './snd/se_entry_witch.wav', './snd/se_entry_cleric.wav', './snd/se_entry_monk.wav', './snd/se_entry_archer.wav', './snd/se_hurt.wav', './snd/se_smash.wav', './snd/se_finish.wav', './snd/se_down.wav', './snd/se_guard.wav', './snd/se_foe_bite.wav', './snd/se_foe_club.wav', './snd/se_foe_horn.wav', './snd/se_foe_dragon.wav', './snd/se_foe_man.wav', './snd/se_charge_up.wav', './snd/se_charge_release.wav', './snd/se_foe_charge.wav', './snd/se_foe_drone.wav', './snd/se_heavy.wav', './snd/se_save.wav', './snd/se_entry_cue.wav', './snd/se_buff.wav', './snd/se_heal.wav', './snd/se_recruit.wav', './snd/se_event.wav', './snd/se_chapter.wav', './snd/se_inherit.wav', './snd/se_fallen.wav', './snd/se_win.wav', './snd/se_lose.wav', './snd/se_ending.wav', './snd/bgm_battle.mp3', './snd/bgm_title.mp3', './snd/bgm_choice.mp3', './snd/bgm_boss.mp3', './snd/bgm_talk.mp3', './snd/bgm_ending.mp3'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  // v5.10.2：消すのは、この作品が今まで使ってきた名前（rb-5.10.1・rb-v3 など）の古い版だけ。
  //   GitHub Pages では別のリポジトリのゲームも同じオリジン（jirodasu.github.io）なので、ほかの名前のキャッシュは消さない
  const OURS = /^rb-v?\d+(\.\d+)*$/;
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => OURS.test(k) && k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  // 旧版（/classic/）はこのサービスワーカーでは扱わない（本体の保存済みページを旧版で上書きしないため）
  if (url.pathname.includes('/classic/')) return;
  // 試作の置き場（/preview/。v5.10.60）も扱わない。試作のページを本体の保存済みページとして保存しないため
  if (url.pathname.includes('/preview/')) return;
  // ページ本体は新しい版を優先し、オフラインなら保存済みの版を使う
  if (req.mode === 'navigate') {
    // v5.9.22：PC の入れ物（frame.html）は別に保存する。以前は、どのページも index.html として保存していた
    const key = /\/frame\.html$/.test(url.pathname) ? './frame.html' : './index.html';
    e.respondWith(fetch(req).then((res) => { caches.open(VERSION).then((c) => c.put(key, res.clone())); return res; }).catch(() => caches.match(key)));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req)));
});
