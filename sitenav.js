/* =====================================================================
   BACK, FORWARD, HOME, MENU: the big buttons on every page.
   The site keeps its own list of the last 10 places you were (this
   tab only), so Back returns you to the exact page, slide, 360 spot and
   scroll position you just left, and Forward undoes a Back.
   Pages with the menu (portal.js) get the buttons; the presentation and
   360 viewers load this file only so they are remembered in the list.
   ===================================================================== */
(function(){
  var KEY = 'fsnav', GO = 'fsnav-go', MAX = 11;   // where you are now + 10 backs
  /* not inside a 360 or page that this site embeds in itself */
  try {
    if(/[#&]skip=1/.test(location.hash)) return;
    if(window.parent !== window && window.parent.location.host === location.host) return;
  } catch(e){}   // embedded on another website: carry on as normal
  var me = document.currentScript, BASE = me ? me.src.replace(/sitenav\.js.*$/, '') : '';
  var S = null;
  try { S = window.sessionStorage; S.setItem('fsnav-test', '1'); S.removeItem('fsnav-test'); } catch(e){ S = null; }

  function load(){ try { var d = JSON.parse(S.getItem(KEY)); if(d && d.list) return d; } catch(e){} return { list:[], i:-1 }; }
  function save(d){ try { S.setItem(KEY, JSON.stringify(d)); } catch(e){} }
  function takeGo(){ var g = null; try { g = S.getItem(GO); S.removeItem(GO); } catch(e){} return g; }
  var stableY = window.scrollY || 0, yTimer = null;
  window.addEventListener('scroll', function(){ clearTimeout(yTimer); yTimer = setTimeout(function(){ stableY = window.scrollY; }, 200); }, { passive:true });

  function restore(y){
    var n = 0;
    (function t(){ window.scrollTo(0, y); if(Math.abs(window.scrollY - y) > 4 && n++ < 25) setTimeout(t, 120); })();   // the page may still be growing as pictures load
  }
  /* called when a page opens, or when a jump within the page happens */
  function arrive(prevY){
    if(!S) return;
    var d = load(), go = takeGo(), here = location.href;
    if(go !== null && d.list[+go]){                                   // came here with our Back or Forward
      d.i = +go; d.list[d.i].u = here; save(d); restore(d.list[d.i].y || 0); return;
    }
    if(d.list[d.i] && d.list[d.i].u === here) return;                 // a reload
    if(d.list[d.i - 1] && d.list[d.i - 1].u === here){ d.i--; save(d); return; }   // the browser's own back
    if(d.list[d.i + 1] && d.list[d.i + 1].u === here){ d.i++; save(d); return; }   // the browser's own forward
    if(d.list[d.i] && prevY !== undefined) d.list[d.i].y = prevY;
    d.list = d.list.slice(0, d.i + 1);
    d.list.push({ u:here, t:document.title, y:0 });
    if(d.list.length > MAX) d.list = d.list.slice(d.list.length - MAX);
    d.i = d.list.length - 1; save(d);
  }
  /* remember exactly where you were (the slide or 360 spot may have changed the address) */
  function leave(){
    if(!S) return;
    var d = load(), e = d.list[d.i];
    /* a 360 spot: come back straight into the view, not its title page */
    var u = location.href;
    if(/\/scan\/(index\.html)?#/.test(u) && /[#&]s=/.test(u) && !/[#&]skip=/.test(u)) u += '&skip=2';
    if(e){ e.u = u; e.y = Math.round(window.scrollY); e.t = document.title; save(d); }
  }
  function goTo(n){
    var d = load(); if(!d.list[n]) return;
    leave();
    try { S.setItem(GO, String(n)); } catch(e){}
    if(d.list[n].u === location.href) location.reload(); else location.href = d.list[n].u;
  }
  arrive();
  window.addEventListener('pagehide', leave);
  window.addEventListener('pageshow', function(e){ if(e.persisted){ arrive(); paint(); } });
  window.addEventListener('hashchange', function(){ arrive(stableY); paint(); });

  /* ---------- the buttons (pages that have the menu) ---------- */
  var back, fwd;
  function name(e){ return e && e.t ? e.t.split('·')[0].trim() : ''; }
  function paint(){
    if(!back) return;
    if(!S){ back.disabled = fwd.disabled = false; return; }
    var d = load(), b = d.list[d.i - 1], f = d.list[d.i + 1];
    back.disabled = !b; fwd.disabled = !f;
    back.title = b ? 'Back to ' + name(b) : 'Nothing to go back to yet';
    fwd.title = f ? 'Forward to ' + name(f) : 'Nothing ahead yet';
  }
  var ICON = {
    back:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    fwd:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    home:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 11L12 4l8.5 7M6 9.5V20h4.5v-5.5h3V20H18V9.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>'
  };
  function build(){
    var menu = document.querySelector('.pmenu-btn');
    if(!menu || document.querySelector('.fsnav')) return;
    var bar = document.createElement('div'); bar.className = 'fsnav'; bar.setAttribute('role', 'navigation'); bar.setAttribute('aria-label', 'Back, forward, home and menu');
    back = document.createElement('button'); back.type = 'button'; back.className = 'fsn-back'; back.innerHTML = ICON.back + '<b>Back</b>';
    fwd = document.createElement('button'); fwd.type = 'button'; fwd.className = 'fsn-fwd'; fwd.innerHTML = ICON.fwd + '<b>Forward</b>';
    var home = document.createElement('a'); home.className = 'fsn-home'; home.href = BASE; home.title = 'Home'; home.innerHTML = ICON.home + '<b>Home</b>';
    back.setAttribute('aria-label', 'Back'); fwd.setAttribute('aria-label', 'Forward'); home.setAttribute('aria-label', 'Home');
    back.addEventListener('click', function(){ if(!S) return history.back(); goTo(load().i - 1); });
    fwd.addEventListener('click', function(){ if(!S) return history.forward(); goTo(load().i + 1); });
    var lab = document.createElement('b'); lab.textContent = 'Menu'; menu.appendChild(lab); menu.title = 'Menu: every page';
    bar.appendChild(back); bar.appendChild(fwd); bar.appendChild(home); bar.appendChild(menu);
    document.body.appendChild(bar);
    document.documentElement.classList.add('has-fsnav');
    paint();
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
  window.FSNav = { paint:paint };
})();
