// ব্লাড ডোনার অ্যাপ: অফলাইন ক্যাশ (service worker)
// অ্যাপের নতুন ভার্সন দিলে নিচের V এর সংখ্যা বাড়িয়ে দিন (যেমন v2, v3)
const V='bd-offline-v11';
const CDN=[
  'https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js',
  'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js',
  'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js',
  'https://cdnjs.cloudflare.com/ajax/libs/animejs/3.2.2/anime.min.js'
];
const LOCAL=['./','./blood-donor-app.html','./manifest.json','./icon-192.png','./dalal-alert.jpg'];

self.addEventListener('install',e=>{
  self.skipWaiting();
  e.waitUntil(caches.open(V).then(c=>Promise.all([...LOCAL,...CDN].map(u=>
    fetch(u,{cache:'reload'}).then(r=>{if(r&&r.ok)return c.put(u,r)}).catch(()=>{})))));
});

self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});

async function netFirst(r){
  const c=await caches.open(V);
  try{
    const res=await Promise.race([fetch(r),new Promise((_,j)=>setTimeout(j,5000))]);
    if(res&&res.ok){c.put(r,res.clone()).catch(()=>{});return res}
    throw 0;
  }catch(_){
    return (await c.match(r,{ignoreSearch:true}))||(await c.match('./blood-donor-app.html'))||(await c.match('./'))||Response.error();
  }
}

async function swr(r){
  const c=await caches.open(V);
  const hit=await c.match(r,{ignoreVary:true});
  const net=fetch(r).then(res=>{if(res&&(res.ok||res.type==='opaque'))c.put(r,res.clone()).catch(()=>{});return res}).catch(()=>null);
  return hit||(await net)||Response.error();
}

self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET')return;
  const u=new URL(r.url),same=u.origin===location.origin;
  if(!same&&!CDN.includes(r.url)&&!/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))return; // Firebase ডেটা/লগইন সরাসরি নেটে যাবে
  if(r.mode==='navigate'||(same&&u.pathname.endsWith('.html')))e.respondWith(netFirst(r));
  else e.respondWith(swr(r));
});

// নোটিফিকেশনে চাপ দিলে অ্যাপ খুলবে
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  const url=(e.notification.data&&e.notification.data.url)||'./';
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{
    for(const c of l){if('focus' in c)return c.focus()}
    return self.clients.openWindow(url);
  }));
});
