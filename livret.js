'use strict';
const pages = Array.from(document.querySelectorAll('.pages > article'));
const controls = document.querySelector('#controls');
const jump = document.querySelector('#jump');
const select = document.querySelector('#sommaire');
const counter = document.querySelector('#counter');
const prev = document.querySelector('#prev');
const next = document.querySelector('#next');
const status = document.querySelector('#cache');
let current = 0;
function render(index, focus) {
  current = index;
  pages.forEach((p,i) => { p.hidden = i !== index; });
  select.value = pages[index].id;
  prev.disabled = index === 0;
  next.disabled = index === pages.length - 1;
  counter.textContent = (index+1) + ' / ' + pages.length;
  if (focus) {
    window.scrollTo(0,0);
    pages[index].querySelector('h1,h2').focus({preventScroll:true});
  }
}
function indexFromHash() { return Math.max(0, pages.findIndex(p => '#' + p.id === location.hash)); }
function go(index) {
  if (index < 0 || index >= pages.length || index === current) return;
  if (location.protocol === 'file:') location.hash = pages[index].id;
  else history.pushState(null,'','#'+pages[index].id);
  render(index,true);
}
prev.addEventListener('click', () => go(current-1));
next.addEventListener('click', () => go(current+1));
select.addEventListener('change', () => go(pages.findIndex(p=>p.id===select.value)));
const route = () => { const i = indexFromHash(); if (i !== current) render(i,true); };
window.addEventListener('popstate',route);
window.addEventListener('hashchange',route);
render(indexFromHash(),false);
controls.hidden = false;
jump.hidden = false;
function badge(message,ready) {
  status.hidden = false;
  status.textContent = message;
  status.dataset.ready = ready ? 'yes' : 'no';
}
if (location.protocol === 'file:') {
  badge('Aperçu privé · version sur fichier',false);
} else if ('serviceWorker' in navigator && window.isSecureContext) {
  badge('Préparation du hors-ligne…',false);
  let live = false;
  let checking = false;
  const timer = setTimeout(() => { if (!live) badge('Hors-ligne non confirmé · rouvre avec Internet',false); },12000);
  const check = () => {
    const sw = navigator.serviceWorker.controller;
    if (!sw || checking || live) return;
    checking = true;
    const channel = new MessageChannel();
    const timeout = setTimeout(() => { channel.port1.close(); checking = false; },4500);
    channel.port1.onmessage = event => {
      clearTimeout(timeout); channel.port1.close(); checking = false;
      if (event.data?.type === 'LIVRET_CACHE' && event.data.complete === true) {
        live = true; clearTimeout(timer); badge('Livret disponible hors ligne',true);
      } else {
        badge('Hors-ligne non confirmé · rouvre avec Internet',false);
      }
    };
    sw.postMessage({type:'LIVRET_CACHE_CHECK'},[channel.port2]);
  };
  navigator.serviceWorker.addEventListener('controllerchange',check);
  navigator.serviceWorker.register('./sw.js').then(() => navigator.serviceWorker.ready).then(check).catch(() => {
    clearTimeout(timer); badge('Hors-ligne indisponible sur ce navigateur',false);
  });
  window.addEventListener('pageshow',check);
} else {
  badge('Pour le hors-ligne, ouvrir le lien HTTPS',false);
}
