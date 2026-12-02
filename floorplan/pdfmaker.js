/* =====================================================================
   MAKE A PDF: pick views, add black text pages, put them in order,
   name the file, download. Opens from the "Make a PDF" button on the
   floor plan page. The last PDF you made is remembered on this device,
   so you can come back, change it and download it again.

   It uses the page's own lists (VIEWS, IMAGE, VIEW_FLOORS, BASE, triSrc,
   dotSrc, state.pinned) and the jsPDF library, loaded only when needed.
   ===================================================================== */
(function(){
  var JSPDF = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
  var KEY = 'fp-pdfmaker';
  var SIZES = {
    slide:   { label:'Slide, 16:9',          w:960,  h:540 },
    letter:  { label:'Letter, landscape',    w:792,  h:612 },
    tabloid: { label:'Tabloid, 11 x 17',     w:1224, h:792 }
  };
  var DEFAULT_NAME = '150 Worth Avenue, selected views';
  var MAP_ASPECT = 4500 / 3161, TILE = 0.075556, TRI_OPACITY = 0.44;

  /* ---------- saved state ---------- */
  var S = { name:DEFAULT_NAME, size:'slide', plan:true, nums:true, pages:[],
            cover:true, ctitle:'150 Worth Avenue', csub:'Selected views',   // the cover page and its title and subtitle
            cprep:'',                                                        // "Prepared for" line at the foot of the cover (blank = none)
            cstyle:'black', cpic:'V8',                                       // cover: black, white, or a rendering as the picture
            logo:'fs', logoData:'' };                                        // logo: fs (Fairfax & Sammons), mine (uploaded), none
  function load(){ try { var d = JSON.parse(localStorage.getItem(KEY)); if(d && d.pages) S = Object.assign(S, d); } catch(e){} }
  function save(){ try { localStorage.setItem(KEY, JSON.stringify(S)); } catch(e){} }
  load();

  function floorOf(id){ return (typeof VIEW_FLOORS !== 'undefined' && VIEW_FLOORS[id]) || 'First Floor'; }
  function viewPage(id){ var v = VIEWS.find(function(x){ return x.id === id; }); return { k:'view', id:id, title:v ? 'View ' + v.n : id, cap:floorOf(id) }; }
  function textPage(){ return { k:'text', title:'150 Worth Avenue', body:'' }; }

  /* ---------- styles ---------- */
  var css = document.createElement('style');
  css.textContent = [
    '.pm{ position:fixed; inset:0; z-index:9000; display:none; flex-direction:column; background:#F4EFE4; color:#161310; font-family:Inter,sans-serif; }',
    '.pm.on{ display:flex; }',
    '.pm-top{ display:flex; flex-wrap:wrap; align-items:center; gap:8px 10px; padding:12px 16px; background:#161310; color:#F4EFE4; }',
    '.pm-top h2{ margin:0 8px 0 0; font:500 1.35rem/1 "EB Garamond",serif; }',
    '.pm-top label{ display:flex; align-items:center; gap:6px; font-size:.72rem; letter-spacing:.12em; text-transform:uppercase; color:#C9A86A; }',
    '.pm-name{ width:min(340px,60vw); padding:9px 10px; border:1px solid #C9BFA6; background:#fff; color:#161310; font:500 .95rem Inter,sans-serif; }',
    '.pm-size{ padding:8px; border:1px solid #C9BFA6; background:#fff; color:#161310; font:500 .85rem Inter,sans-serif; }',
    '.pm-sp{ flex:1; }',
    '.pm-dl{ padding:12px 18px; background:#C9A86A; border:0; color:#161310; font:700 .9rem Inter,sans-serif; letter-spacing:.04em; }',
    '.pm-dl:disabled{ opacity:.5; }',
    '.pm-x{ padding:12px 16px; background:#fff; border:0; color:#161310; font:700 .9rem Inter,sans-serif; }',
    '.pm-x:hover{ background:#B3261E; color:#fff; }',
    '.pm-add{ display:flex; flex-wrap:wrap; align-items:center; gap:6px 8px; padding:12px 16px; border-bottom:1px solid #C9BFA6; background:#fff; }',
    '.pm-add .lab{ font-size:.7rem; letter-spacing:.16em; text-transform:uppercase; color:#8A6D3B; margin-right:4px; }',
    '.pm-add button{ padding:9px 13px; border:1px solid #161310; background:#fff; color:#161310; font:600 .82rem Inter,sans-serif; }',
    '.pm-add button.big{ background:#161310; color:#F4EFE4; }',
    '.pm-add button.blk{ background:#000; color:#fff; border-color:#000; }',
    '.pm-add button:hover{ background:#8A6D3B; border-color:#8A6D3B; color:#fff; }',
    '.pm-add .chips{ display:flex; flex-wrap:wrap; gap:5px; width:100%; }',
    '.pm-add .chips button{ padding:6px 9px; min-width:40px; border-color:#C9BFA6; font-size:.78rem; }',
    '.pm-add .chips button.in{ background:#ECE4D2; }',
    '.pm-opts{ display:flex; flex-wrap:wrap; gap:6px 18px; width:100%; font-size:.82rem; color:#3A342C; }',
    '.pm-opts label{ display:flex; align-items:center; gap:6px; }',
    '.pm-body{ flex:1; overflow-y:auto; padding:14px 16px 40px; }',
    '.pm-empty{ max-width:520px; margin:40px auto; text-align:center; font:italic 1.15rem/1.5 "EB Garamond",serif; color:#3A342C; }',
    '.pm-list{ display:grid; grid-template-columns:repeat(auto-fill,minmax(250px,1fr)); gap:12px; }',
    '.pm-card{ position:relative; background:#fff; border:1px solid #C9BFA6; display:flex; flex-direction:column; }',
    '.pm-card.drag{ opacity:.4; } .pm-card.over{ outline:3px solid #8A6D3B; }',
    '.pm-n{ position:absolute; top:6px; left:6px; z-index:1; min-width:24px; padding:3px 6px; background:#161310; color:#fff; font:700 .72rem Inter,sans-serif; text-align:center; }',
    '.pm-prev{ aspect-ratio:16/9; background:#ECE4D2; display:flex; align-items:center; justify-content:center; overflow:hidden; cursor:grab; }',
    '.pm-prev img{ width:100%; height:100%; object-fit:cover; display:block; }',
    '.pm-prev.text{ background:#000; color:#fff; flex-direction:column; padding:10px; text-align:center; font:500 1.1rem/1.2 "EB Garamond",serif; }',
    '.pm-prev.text small{ display:block; margin-top:6px; font:400 .7rem/1.3 Inter,sans-serif; color:#C9BFA6; max-height:3.9em; overflow:hidden; }',
    '.pm-f{ display:flex; flex-direction:column; gap:6px; padding:8px 10px; }',
    '.pm-f input, .pm-f textarea{ width:100%; box-sizing:border-box; padding:7px 8px; border:1px solid #C9BFA6; font:500 .86rem Inter,sans-serif; color:#161310; background:#fff; }',
    '.pm-f textarea{ min-height:70px; resize:vertical; font-weight:400; line-height:1.4; }',
    '.pm-f .k{ font-size:.62rem; letter-spacing:.16em; text-transform:uppercase; color:#8A6D3B; }',
    '.pm-tools{ display:flex; gap:6px; padding:0 10px 10px; }',
    '.pm-tools button{ flex:1; height:38px; border:1px solid #C9BFA6; background:#fff; color:#161310; font:700 1rem Inter,sans-serif; }',
    '.pm-tools button:hover:not(:disabled){ background:#161310; color:#fff; border-color:#161310; }',
    '.pm-tools button:disabled{ opacity:.3; }',
    '.pm-tools .rm:hover{ background:#B3261E !important; border-color:#B3261E !important; }',
    '.pm-cover{ display:flex; flex-wrap:wrap; align-items:center; gap:6px 10px; width:100%; padding:8px 10px; background:#000; color:#fff; }',
    '.pm-cover label{ display:flex; align-items:center; gap:6px; font-size:.72rem; letter-spacing:.12em; text-transform:uppercase; color:#C9A86A; }',
    '.pm-cover select{ padding:7px; border:1px solid #555; background:#111; color:#fff; font:500 .85rem Inter,sans-serif; }',
    '.pm-cover .c-up{ padding:8px 11px; border:1px solid #C9A86A; background:#111; color:#C9A86A; font:600 .78rem Inter,sans-serif; cursor:pointer; }',
    '.pm-cover .c-up:hover{ background:#C9A86A; color:#000; }',
    '.pm-cover .c-lp{ height:30px; max-width:90px; object-fit:contain; background:#fff; padding:3px; display:none; }',
    '.pm-cover .c-lp.on{ display:block; }',
    '.pm-cover .grp{ display:flex; flex-wrap:wrap; align-items:center; gap:6px 10px; }',
    '.pm-cover .sep{ width:1px; align-self:stretch; background:#333; margin:0 4px; }',
    '.pm-cover input[type=text]{ width:min(260px,70vw); padding:8px 9px; border:1px solid #555; background:#111; color:#fff; font:500 .9rem Inter,sans-serif; }',
    '.pm-pvb{ padding:12px 16px; background:#fff; border:0; color:#161310; font:700 .9rem Inter,sans-serif; letter-spacing:.04em; }',
    '.pm-pvb:disabled{ opacity:.5; }',
    '.pm-pv{ position:fixed; inset:0; z-index:9050; display:none; flex-direction:column; background:#2a2622; }',
    '.pm-pv.on{ display:flex; }',
    '.pm-pv-top{ display:flex; flex-wrap:wrap; align-items:center; gap:8px; padding:10px 14px; background:#161310; color:#F4EFE4; }',
    '.pm-pv-top h3{ flex:1; margin:0; font:500 1.2rem/1.2 "EB Garamond",serif; }',
    '.pm-pv-top a, .pm-pv-top button{ padding:11px 15px; border:0; background:#fff; color:#161310; font:700 .85rem Inter,sans-serif; text-decoration:none; cursor:pointer; }',
    '.pm-pv-top .dl{ background:#C9A86A; }',
    '.pm-pv iframe{ flex:1; width:100%; border:0; background:#555; }',
    '.pm-busy{ position:fixed; inset:0; z-index:9100; display:none; align-items:center; justify-content:center; background:rgba(22,19,16,.7); color:#fff; font:500 1.2rem "EB Garamond",serif; }',
    '.pm-busy.on{ display:flex; }',
    '@media (max-width:700px){ .pm{ overflow-y:auto; } .pm-body{ flex:none; overflow:visible; } .pm-top{ padding:10px 12px; } .pm-top h2{ width:100%; } .pm-name{ width:100%; flex:1 1 100%; }',
    '  .pm-top label.nm{ flex:1 1 100%; } .pm-sp{ display:none; } .pm-dl, .pm-x{ flex:1; }',
    '  .pm-list{ grid-template-columns:1fr; } .pm-body{ padding:12px 12px 40px; } .pm-add{ padding:10px 12px; } }'
  ].join('\n');
  document.head.appendChild(css);

  /* ---------- the screen ---------- */
  var box = document.createElement('div'); box.className = 'pm'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Make a PDF');
  box.innerHTML =
    '<div class="pm-top"><h2>Make a PDF</h2>' +
    '<label class="nm">File name <input class="pm-name" type="text" maxlength="90"></label>' +
    '<label>Page <select class="pm-size"></select></label><span class="pm-sp"></span>' +
    '<button type="button" class="pm-pvb">Preview</button><button type="button" class="pm-dl">Download PDF</button><button type="button" class="pm-x">Close &#10005;</button></div>' +
    '<div class="pm-add"><div class="pm-cover"><div class="grp"><label><input type="checkbox" class="o-cover"> Cover page</label>' +
    '<label>Style <select class="c-style"><option value="black">Black</option><option value="white">White</option><option value="picture">Picture</option></select></label>' +
    '<label class="c-picw">Picture <select class="c-pic"></select></label>' +
    '<label>Title <input type="text" class="c-title" maxlength="80"></label><label>Subtitle <input type="text" class="c-sub" maxlength="140"></label>' +
    '<label>Prepared for <input type="text" class="c-prep" maxlength="80" placeholder="Leave blank to skip"></label></div>' +
    '<span class="sep"></span><div class="grp"><label>Logo <select class="c-logo"><option value="fs">Fairfax &amp; Sammons</option>' +
    '<option value="mine">My own logo</option><option value="none">No logo</option></select></label>' +
    '<button type="button" class="c-up">Upload a logo</button><input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" class="c-file" hidden>' +
    '<img class="c-lp" alt="Your logo"></div></div>' +
    '<span class="lab">Add</span>' +
    '<button type="button" class="big" data-a="all">All views</button>' +
    '<button type="button" data-a="pinned">My pinned views</button>' +
    '<button type="button" class="blk" data-a="text">+ Black text page</button>' +
    '<button type="button" data-a="clear">Clear all pages</button>' +
    '<div class="chips" aria-label="Add one view"></div>' +
    '<div class="pm-opts"><label><input type="checkbox" class="o-plan"> Show the plan beside each view</label>' +
    '<label><input type="checkbox" class="o-nums"> Page numbers</label></div></div>' +
    '<div class="pm-body"><div class="pm-list"></div><p class="pm-empty">Add views or a black text page above. Then drag pages, or use the arrows, to put them in order.</p></div>';
  var busy = document.createElement('div'); busy.className = 'pm-busy'; busy.textContent = 'Making your PDF…';

  var pv = document.createElement('div'); pv.className = 'pm-pv'; pv.setAttribute('role', 'dialog'); pv.setAttribute('aria-label', 'Preview of the PDF');
  pv.innerHTML = '<div class="pm-pv-top"><h3>Preview</h3><button type="button" class="back">&#8249; Back to editing</button>' +
    '<a class="open" href="#" target="_blank" rel="noopener">Open in a new tab &#8599;</a><button type="button" class="dl">Download PDF</button></div><iframe title="Preview of the PDF"></iframe>';
  document.body.appendChild(box); document.body.appendChild(busy); document.body.appendChild(pv);
  var pvUrl = null;
  pv.querySelector('.back').addEventListener('click', function(){ pv.classList.remove('on'); pv.querySelector('iframe').src = 'about:blank'; });
  pv.querySelector('.dl').addEventListener('click', function(){ make(); });
  var q = function(s){ return box.querySelector(s); };
  var nameIn = q('.pm-name'), sizeIn = q('.pm-size'), list = q('.pm-list'), empty = q('.pm-empty'), chips = q('.chips');
  Object.keys(SIZES).forEach(function(k){ var o = document.createElement('option'); o.value = k; o.textContent = SIZES[k].label; sizeIn.appendChild(o); });
  VIEWS.forEach(function(v){
    var b = document.createElement('button'); b.type = 'button'; b.textContent = v.n; b.title = 'Add view ' + v.n; b.dataset.id = v.id;
    b.addEventListener('click', function(){ S.pages.push(viewPage(v.id)); save(); render(true); });
    chips.appendChild(b);
  });
  nameIn.addEventListener('input', function(){ S.name = nameIn.value; save(); });
  sizeIn.addEventListener('change', function(){ S.size = sizeIn.value; save(); });
  q('.o-plan').addEventListener('change', function(){ S.plan = this.checked; save(); });
  q('.o-nums').addEventListener('change', function(){ S.nums = this.checked; save(); });
  q('.o-cover').addEventListener('change', function(){ S.cover = this.checked; save(); render(); });
  q('.c-title').addEventListener('input', function(){ S.ctitle = this.value; save(); });
  VIEWS.forEach(function(v){ var o = document.createElement('option'); o.value = v.id; o.textContent = 'View ' + v.n; q('.c-pic').appendChild(o); });
  q('.c-style').addEventListener('change', function(){ S.cstyle = this.value; save(); render(); });
  q('.c-pic').addEventListener('change', function(){ S.cpic = this.value; save(); });
  q('.c-logo').addEventListener('change', function(){
    if(this.value === 'mine' && !S.logoData){ q('.c-file').click(); this.value = S.logo; return; }
    S.logo = this.value; save(); render();
  });
  q('.c-up').addEventListener('click', function(){ q('.c-file').click(); });
  /* an uploaded logo is shrunk to at most 900 pixels and kept on this device */
  q('.c-file').addEventListener('change', function(){
    var f = this.files && this.files[0]; this.value = ''; if(!f) return;
    var r = new FileReader();
    r.onload = function(){
      img(r.result).then(function(i){
        var w = i.naturalWidth || 600, h = i.naturalHeight || 300, k = Math.min(1, 900 / Math.max(w, h));
        var c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
        c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
        S.logoData = c.toDataURL('image/png'); S.logo = 'mine'; logoCache = {};
        save(); render();
      }).catch(function(){ alert('That file could not be read as a picture. Try a PNG or JPG.'); });
    };
    r.readAsDataURL(f);
  });
  q('.c-sub').addEventListener('input', function(){ S.csub = this.value; save(); });
  q('.c-prep').addEventListener('input', function(){ S.cprep = this.value; save(); });
  q('.pm-pvb').addEventListener('click', function(){ make('preview'); });
  q('.pm-x').addEventListener('click', close);
  q('.pm-dl').addEventListener('click', make);
  box.querySelectorAll('[data-a]').forEach(function(b){
    b.addEventListener('click', function(){
      var a = b.dataset.a;
      if(a === 'all') VIEWS.forEach(function(v){ S.pages.push(viewPage(v.id)); });
      if(a === 'pinned'){ if(!state.pinned.length){ alert('No views are pinned yet. Click markers on the plan to pin them, or use All views.'); return; } state.pinned.forEach(function(id){ S.pages.push(viewPage(id)); }); }
      if(a === 'text') S.pages.push(textPage());
      if(a === 'clear'){ if(S.pages.length && !confirm('Remove every page from this PDF?')) return; S.pages = []; }
      save(); render(a !== 'clear');
    });
  });
  document.addEventListener('keydown', function(e){ if(e.key === 'Escape' && box.classList.contains('on') && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) close(); });

  var dragFrom = null;
  function render(scrollEnd){
    nameIn.value = S.name; sizeIn.value = S.size; q('.o-plan').checked = S.plan; q('.o-nums').checked = S.nums;
    q('.o-cover').checked = S.cover; q('.c-title').value = S.ctitle || ''; q('.c-sub').value = S.csub || ''; q('.c-prep').value = S.cprep || '';
    q('.c-title').disabled = q('.c-sub').disabled = q('.c-prep').disabled = q('.c-style').disabled = q('.c-pic').disabled = !S.cover;
    q('.c-style').value = S.cstyle || 'black'; q('.c-pic').value = S.cpic || 'V8';
    q('.c-picw').style.display = S.cstyle === 'picture' ? '' : 'none';
    q('.c-logo').value = S.logo || 'fs';
    var lp = q('.c-lp'); lp.classList.toggle('on', S.logo === 'mine' && !!S.logoData); if(S.logoData) lp.src = S.logoData;
    q('.c-up').textContent = S.logoData ? 'Change logo' : 'Upload a logo';
    list.innerHTML = ''; empty.style.display = S.pages.length ? 'none' : 'block';
    var total = S.pages.length + (S.cover && S.pages.length ? 1 : 0);
    q('.pm-dl').disabled = q('.pm-pvb').disabled = !S.pages.length;
    q('.pm-dl').textContent = S.pages.length ? 'Download PDF (' + total + ' page' + (total > 1 ? 's' : '') + ')' : 'Download PDF';
    var inPdf = {}; S.pages.forEach(function(p){ if(p.k === 'view') inPdf[p.id] = 1; });
    chips.querySelectorAll('button').forEach(function(b){ b.classList.toggle('in', !!inPdf[b.dataset.id]); });
    S.pages.forEach(function(p, i){
      var c = document.createElement('div'); c.className = 'pm-card'; c.draggable = true;
      var prev = document.createElement('div'); prev.className = 'pm-prev' + (p.k === 'text' ? ' text' : '');
      if(p.k === 'view'){ var im = new Image(); im.src = IMAGE[p.id]; im.alt = p.title; im.loading = 'lazy'; prev.appendChild(im); }
      else { prev.textContent = p.title || 'Black text page'; var sm = document.createElement('small'); sm.textContent = p.body; prev.appendChild(sm); }
      var n = document.createElement('span'); n.className = 'pm-n'; n.textContent = i + 1 + (S.cover ? 1 : 0);   // page number in the PDF
      var f = document.createElement('div'); f.className = 'pm-f';
      function field(label, key, area){
        var k = document.createElement('span'); k.className = 'k'; k.textContent = label;
        var inp = document.createElement(area ? 'textarea' : 'input'); if(!area) inp.type = 'text'; inp.value = p[key] || '';
        inp.addEventListener('input', function(){
          p[key] = inp.value; save();
          if(p.k === 'text'){ prev.firstChild.nodeValue = p.title || 'Black text page'; prev.querySelector('small').textContent = p.body; }
        });
        f.appendChild(k); f.appendChild(inp);
      }
      if(p.k === 'view'){ field('Title', 'title'); field('Subtitle', 'cap'); }
      else { field('Title', 'title'); field('Text', 'body', true); }
      var t = document.createElement('div'); t.className = 'pm-tools';
      function tool(txt, label, fn, dis, cls){ var b = document.createElement('button'); b.type = 'button'; b.innerHTML = txt; b.title = label; b.setAttribute('aria-label', label); b.disabled = !!dis; if(cls) b.className = cls; b.addEventListener('click', fn); t.appendChild(b); }
      tool('&#8593;', 'Move earlier', function(){ swap(i, i - 1); }, i === 0);
      tool('&#8595;', 'Move later', function(){ swap(i, i + 1); }, i === S.pages.length - 1);
      tool('&#10005;', 'Remove this page', function(){ S.pages.splice(i, 1); save(); render(); }, false, 'rm');
      c.appendChild(n); c.appendChild(prev); c.appendChild(f); c.appendChild(t);
      c.addEventListener('dragstart', function(e){ if(/INPUT|TEXTAREA/.test(e.target.tagName)) return; dragFrom = i; c.classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', String(i)); } catch(x){} });
      c.addEventListener('dragend', function(){ c.classList.remove('drag'); });
      c.addEventListener('dragover', function(e){ if(dragFrom === null) return; e.preventDefault(); c.classList.add('over'); });
      c.addEventListener('dragleave', function(){ c.classList.remove('over'); });
      c.addEventListener('drop', function(e){
        e.preventDefault(); c.classList.remove('over'); if(dragFrom === null || dragFrom === i) return;
        var moved = S.pages.splice(dragFrom, 1)[0]; S.pages.splice(i, 0, moved); dragFrom = null; save(); render();
      });
      list.appendChild(c);
    });
    if(scrollEnd){ var b = q('.pm-body'); b.scrollTop = b.scrollHeight; }
  }
  function swap(i, j){ if(j < 0 || j >= S.pages.length) return; var t = S.pages[i]; S.pages[i] = S.pages[j]; S.pages[j] = t; save(); render(); }

  function open(){
    if(!S.pages.length && state.pinned.length) state.pinned.forEach(function(id){ S.pages.push(viewPage(id)); });
    render(); box.classList.add('on'); document.body.style.overflow = 'hidden'; loadLib();
  }
  function close(){ box.classList.remove('on'); document.body.style.overflow = ''; }

  /* ---------- making the PDF ---------- */
  var libP = null;
  function loadLib(){
    if(window.jspdf) return Promise.resolve();
    if(!libP) libP = new Promise(function(res, rej){ var s = document.createElement('script'); s.src = JSPDF; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
    return libP;
  }
  function img(src){ return new Promise(function(res, rej){ var i = new Image(); i.onload = function(){ res(i); }; i.onerror = rej; i.src = src; }); }
  function jpeg(canvas, q){ return canvas.toDataURL('image/jpeg', q || 0.88); }
  /* a rendering, at most 2200 pixels wide, as a JPEG */
  function photo(src){
    return img(src).then(function(i){
      var k = Math.min(1, 2200 / i.naturalWidth), c = document.createElement('canvas');
      c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k);
      c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
      return { d:jpeg(c, 0.9), w:c.width, h:c.height };
    });
  }
  /* the plan with this view's sightline and number, like the cards on the page */
  var baseP = null;
  function planFor(v){
    baseP = baseP || img(BASE);
    return Promise.all([baseP, img(triSrc(v.id)), img(dotSrc(v.id))]).then(function(a){
      var W = 1400, H = Math.round(W / MAP_ASPECT), c = document.createElement('canvas'), g = c.getContext('2d');
      c.width = W; c.height = H;
      g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
      g.drawImage(a[0], 0, 0, W, H);
      g.globalAlpha = TRI_OPACITY; g.drawImage(a[1], 0, 0, W, H); g.globalAlpha = 1;
      var t = W * TILE; g.drawImage(a[2], v.x / 100 * W - t / 2, v.y / 100 * H - t / 2, t, t);
      return { d:jpeg(c, 0.86), w:W, h:H };
    });
  }
  /* the chosen logo as a PNG; light:true gives a white version of the F&S logo for dark covers
     (an uploaded logo is always used as it is) */
  var logoCache = {};
  function logo(light){
    var src = S.logo === 'none' ? null : (S.logo === 'mine' && S.logoData) ? S.logoData : 'fs-logo-black.png';
    if(!src) return Promise.resolve(null);
    var flip = !!light && src === 'fs-logo-black.png', key = (src === S.logoData ? 'mine' : 'fs') + (flip ? '-w' : '');
    logoCache[key] = logoCache[key] || img(src).then(function(i){
      var c = document.createElement('canvas'); c.width = i.naturalWidth || 600; c.height = i.naturalHeight || 300;
      var g = c.getContext('2d'); g.drawImage(i, 0, 0, c.width, c.height);
      var d = g.getImageData(0, 0, c.width, c.height), a = d.data, x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
      for(var k = 0, px = 0; k < a.length; k += 4, px++){
        if(flip){ a[k] = 255 - a[k]; a[k+1] = 255 - a[k+1]; a[k+2] = 255 - a[k+2]; }
        if(a[k+3] > 12){ var x = px % c.width, y = (px / c.width) | 0; if(x < x0) x0 = x; if(x > x1) x1 = x; if(y < y0) y0 = y; if(y > y1) y1 = y; }
      }
      if(flip) g.putImageData(d, 0, 0);
      if(x1 < 0){ x0 = 0; y0 = 0; x1 = c.width - 1; y1 = c.height - 1; }
      // trim the empty margin around the logo, so it prints at a sensible size
      var t = document.createElement('canvas'); t.width = x1 - x0 + 1; t.height = y1 - y0 + 1;
      t.getContext('2d').drawImage(c, x0, y0, t.width, t.height, 0, 0, t.width, t.height);
      return { d:t.toDataURL('image/png'), w:t.width, h:t.height };
    });
    return logoCache[key];
  }
  function fit(iw, ih, w, h){ var k = Math.min(w / iw, h / ih); return { w:iw * k, h:ih * k }; }
  function fileName(){
    var n = (S.name || '').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim() || DEFAULT_NAME;
    return /\.pdf$/i.test(n) ? n : n + '.pdf';
  }

  function make(mode){
    if(!S.pages.length) return;
    busy.classList.add('on');
    var Z = SIZES[S.size] || SIZES.slide, W = Z.w, H = Z.h;
    loadLib().then(function(){
      var doc = new window.jspdf.jsPDF({ orientation:'landscape', unit:'pt', format:[W, H], compress:true });
      doc.setProperties({ title:S.name || DEFAULT_NAME, author:'Fairfax & Sammons', subject:'150 Worth Avenue, Palm Beach' });
      var chain = Promise.resolve(), off = S.cover ? 1 : 0;
      if(S.cover) chain = Promise.all([logo(S.cstyle !== 'white'), S.cstyle === 'picture' ? photo(IMAGE[S.cpic] || IMAGE.V8) : null])
        .then(function(a){ drawCover(doc, W, H, a[0], a[1]); });
      S.pages.forEach(function(p, i){
        chain = chain.then(function(){
          if(i + off) doc.addPage([W, H], 'landscape');
          if(p.k === 'text') return drawText(doc, p, W, H, i + 1 + off);
          var v = VIEWS.find(function(x){ return x.id === p.id; });
          return Promise.all([photo(IMAGE[p.id]), S.plan ? planFor(v) : null, logo(false)]).then(function(a){ drawView(doc, p, a[0], a[1], a[2], W, H, i + 1 + off); });
        });
      });
      return chain.then(function(){
        if(typeof window.PDFMaker.preview === 'function') return window.PDFMaker.preview(doc, fileName());   // for checking without downloading
        if(mode === 'preview'){
          if(pvUrl) URL.revokeObjectURL(pvUrl);
          pvUrl = URL.createObjectURL(doc.output('blob'));
          pv.querySelector('h3').textContent = 'Preview: ' + fileName() + ', ' + doc.getNumberOfPages() + ' pages';
          pv.querySelector('iframe').src = pvUrl + '#view=FitH';
          pv.querySelector('.open').href = pvUrl;
          pv.classList.add('on');
          return;
        }
        doc.save(fileName());
      });
    }).catch(function(e){
      alert('The PDF could not be made. Check the internet connection and try again.');
      if(window.console) console.error(e);
    }).then(function(){ busy.classList.remove('on'); });
  }

  var INK = [22, 19, 16], BRASS = [138, 109, 59], SOFT = [58, 52, 44], LINE = [201, 191, 166];
  function drawView(doc, p, ph, plan, lg, W, H, n){
    var m = Math.round(H * 0.06), footH = H * 0.06, top = m, bottom = H - m - footH;
    doc.setFillColor(255, 255, 255); doc.rect(0, 0, W, H, 'F');
    var title = p.title || '', cap = p.cap || '';
    if(plan){
      var colW = W * 0.27, imgW = W - 3 * m - colW, imgH = bottom - top;
      var f = fit(ph.w, ph.h, imgW, imgH);
      doc.addImage(ph.d, 'JPEG', m + (imgW - f.w) / 2, top + (imgH - f.h) / 2, f.w, f.h);
      var cx = W - m - colW, lh = 0;
      if(lg){ var lf = fit(lg.w, lg.h, colW * 0.7, H * 0.19); lh = lf.h; doc.addImage(lg.d, 'PNG', cx + (colW - lf.w) / 2, top, lf.w, lf.h); }
      doc.setFont('times', 'normal'); doc.setTextColor.apply(doc, INK); doc.setFontSize(H * 0.052);
      var ty = top + lh + H * (lh ? 0.09 : 0.06);
      doc.text(doc.splitTextToSize(title, colW), cx, ty);
      doc.setFont('times', 'normal'); doc.setFontSize(H * 0.022); doc.setTextColor.apply(doc, BRASS);
      doc.text(doc.splitTextToSize(cap.toUpperCase(), colW), cx, ty + H * 0.05);
      var pw = colW, phh = pw / MAP_ASPECT;
      doc.setDrawColor.apply(doc, LINE); doc.setLineWidth(0.6);
      doc.addImage(plan.d, 'JPEG', cx, bottom - phh, pw, phh); doc.rect(cx, bottom - phh, pw, phh);
    } else {
      var f2 = fit(ph.w, ph.h, W - 2 * m, bottom - top - H * 0.07);
      doc.addImage(ph.d, 'JPEG', (W - f2.w) / 2, top, f2.w, f2.h);
      doc.setFont('times', 'normal'); doc.setTextColor.apply(doc, INK); doc.setFontSize(H * 0.04);
      doc.text(title, (W - f2.w) / 2, top + f2.h + H * 0.055);
      if(cap){ doc.setFont('times', 'normal'); doc.setFontSize(H * 0.02); doc.setTextColor.apply(doc, BRASS);
        doc.text(cap.toUpperCase(), (W + f2.w) / 2, top + f2.h + H * 0.05, { align:'right' }); }
    }
    doc.setDrawColor.apply(doc, LINE); doc.setLineWidth(0.6); doc.line(m, H - m - footH * 0.45, W - m, H - m - footH * 0.45);
    doc.setFont('times', 'normal'); doc.setFontSize(H * 0.018); doc.setTextColor.apply(doc, SOFT);
    doc.text('150 WORTH AVENUE, PALM BEACH', m, H - m + 2);
    doc.text('FAIRFAX & SAMMONS' + (S.nums ? '    ' + n : ''), W - m, H - m + 2, { align:'right' });
  }
  /* the cover: black, white, or a rendering filling the page, with the logo, title and subtitle centred */
  function drawCover(doc, W, H, lg, pic){
    var style = S.cstyle || 'black', light = style !== 'white';
    if(style === 'picture' && pic){
      var k = Math.max(W / pic.w, H / pic.h), pw = pic.w * k, ph = pic.h * k;
      doc.addImage(pic.d, 'JPEG', (W - pw) / 2, (H - ph) / 2, pw, ph);
      doc.setGState(new doc.GState({ opacity:0.55 })); doc.setFillColor(0, 0, 0); doc.rect(0, 0, W, H, 'F'); doc.setGState(new doc.GState({ opacity:1 }));
    } else { doc.setFillColor.apply(doc, light ? [0, 0, 0] : [255, 255, 255]); doc.rect(0, 0, W, H, 'F'); }
    var mw = W * 0.72;
    var title = doc.setFont('times', 'normal').setFontSize(H * 0.075).splitTextToSize(S.ctitle || '', mw);
    var body = S.csub ? doc.setFont('times', 'normal').setFontSize(H * 0.03).splitTextToSize(S.csub, mw) : [];
    var lf = lg ? fit(lg.w, lg.h, W * 0.4, H * 0.27) : null;
    var lH = lf ? lf.h + H * 0.07 : 0, tH = title.length * H * 0.075 * 1.15, bH = body.length * H * 0.03 * 1.5, gap = body.length ? H * 0.07 : 0;
    var y0 = (H - lH - tH - gap - bH) / 2;
    if(lf) doc.addImage(lg.d, 'PNG', (W - lf.w) / 2, y0, lf.w, lf.h);
    var y = y0 + lH + H * 0.06;
    doc.setFont('times', 'normal').setFontSize(H * 0.075).setTextColor.apply(doc, light ? [255, 255, 255] : INK);
    doc.text(title, W / 2, y, { align:'center', lineHeightFactor:1.15 });
    if(body.length){
      var ly = y + tH - H * 0.03;
      doc.setDrawColor.apply(doc, light ? [201, 168, 106] : BRASS).setLineWidth(1); doc.line(W / 2 - 30, ly, W / 2 + 30, ly);
      doc.setFont('times', 'normal').setFontSize(H * 0.03).setTextColor.apply(doc, light ? [236, 228, 210] : SOFT);
      doc.text(body, W / 2, ly + H * 0.07, { align:'center', lineHeightFactor:1.5 });
    }
    if(S.cprep && S.cprep.trim()){
      doc.setFont('times', 'normal').setFontSize(H * 0.024).setTextColor.apply(doc, light ? [170, 164, 152] : [140, 132, 120]);
      doc.text('PREPARED FOR  ' + S.cprep.trim().toUpperCase(), W / 2, H - H * 0.07, { align:'center', charSpace:1.2 });
    }
  }
  function drawText(doc, p, W, H, num){   // num 0 = no page number (the cover)
    doc.setFillColor(0, 0, 0); doc.rect(0, 0, W, H, 'F');
    var mw = W * 0.72, title = doc.setFont('times', 'normal').setFontSize(H * 0.075).splitTextToSize(p.title || '', mw);
    doc.setFont('times', 'normal').setFontSize(H * 0.03);
    var body = p.body ? doc.splitTextToSize(p.body, mw) : [];
    var tH = title.length * H * 0.075 * 1.15, bH = body.length * H * 0.03 * 1.5, gap = body.length ? H * 0.07 : 0;
    var y = (H - tH - gap - bH) / 2 + H * 0.06;
    doc.setFont('times', 'normal').setFontSize(H * 0.075).setTextColor(255, 255, 255);
    doc.text(title, W / 2, y, { align:'center', lineHeightFactor:1.15 });
    if(body.length){
      var ly = y + tH - H * 0.03;
      doc.setDrawColor(201, 168, 106).setLineWidth(1); doc.line(W / 2 - 30, ly, W / 2 + 30, ly);
      doc.setFont('times', 'normal').setFontSize(H * 0.03).setTextColor(236, 228, 210);
      doc.text(body, W / 2, ly + H * 0.07, { align:'center', lineHeightFactor:1.5 });
    }
    if(S.nums && num){ doc.setFontSize(H * 0.018).setTextColor(120, 112, 100); doc.text(String(num), W - H * 0.06, H - H * 0.06 + 2, { align:'right' }); }
  }

  window.PDFMaker = { open:open, close:close };
})();
