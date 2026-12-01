(function(){
  var P = window.FU_PRODUITS || [], C = window.FU_CATS || [];
  var KEY = 'fu-devis-v3';
  var fmt = function(n){ return n.toLocaleString('fr-FR'); };
  var byId = function(id){ return P.find(function(p){ return p.id === id; }); };
  var cat = function(id){ return C.find(function(c){ return c.id === id; }) || {}; };
  var save = function(p){ return Math.round((1 - p.prix / p.neuf) * 100); };
  var esc = function(s){ return String(s).replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); };
  var ARR = '<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function idx(el){ Array.from(el.children).forEach(function(c, k){ c.style.setProperty('--i', k % 8); }); }
  window.FU_idx = idx;
  window.FU_count = function(el, to, suffix){
    if (RM){ el.textContent = fmt(to) + suffix; return; }
    var from = +(el.dataset.v || 0), t0 = performance.now(), d = 700;
    (function step(t){ var k = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - k, 3);
      el.textContent = fmt(Math.round(from + (to - from) * e)) + suffix; if (k < 1) requestAnimationFrame(step); else el.dataset.v = to; })(t0);
  };

  /* liste de devis : stockage local, toujours protégé */
  function load(){ try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch(e){ return mem; } }
  var mem = {};
  function store(d){ mem = d; try { localStorage.setItem(KEY, JSON.stringify(d)); } catch(e){} badge(); }
  function count(){ var d = load(), n = 0; for (var k in d) n += d[k].q; return n; }
  function badge(){
    var n = count();
    document.querySelectorAll('[data-count]').forEach(function(b){ b.textContent = n; });
  }
  function add(id, q, cfg, src){
    var d = load(); var k = id + (cfg ? '|' + cfg : '');
    d[k] = { id: id, q: (d[k] ? d[k].q : 0) + q, cfg: cfg || '' };
    store(d);
    var b = document.querySelector('.devis-btn'); if (b){ b.classList.remove('bump'); void b.offsetWidth; setTimeout(function(){ b.classList.add('bump'); }, RM ? 0 : 650); }
    if (src && b && !RM){
      var r1 = src.getBoundingClientRect(), r2 = b.getBoundingClientRect(), f = document.createElement('img');
      f.src = src.currentSrc || src.src; f.className = 'fly'; f.style.left = (r1.left + r1.width / 2 - 45) + 'px'; f.style.top = (r1.top + r1.height / 2 - 35) + 'px';
      document.body.appendChild(f);
      requestAnimationFrame(function(){ requestAnimationFrame(function(){ f.style.transform = 'translate(' + (r2.left + r2.width / 2 - r1.left - r1.width / 2) + 'px,' + (r2.top + r2.height / 2 - r1.top - r1.height / 2) + 'px) scale(.25) rotate(-12deg)'; f.style.opacity = '.3'; }); });
      setTimeout(function(){ f.remove(); }, 850);
    }
    toast(q + ' × ' + byId(id).modele + ' ajouté' + (q > 1 ? 's' : '') + ' à votre demande');
  }
  var tt;
  function toast(msg){
    var t = document.getElementById('toast'); if (!t) return;
    t.querySelector('span').textContent = msg; t.classList.add('on');
    clearTimeout(tt); tt = setTimeout(function(){ t.classList.remove('on'); }, 3200);
  }

  /* carte produit */
  function card(p){
    var c = cat(p.cat);
    var sp = [p.cpu, p.ram ? p.ram + ' Go RAM' : null, p.ssd ? p.ssd + ' Go SSD' : null, p.ecran].filter(Boolean).slice(0, 3).map(esc).join('<br>');
    return '<article class="pc spot">' +
      '<a class="ph bg-' + c.teinte + '" href="produits/' + p.id + '"><span class="save">−' + save(p) + ' %</span><span class="grade">Grade A</span><img src="img/' + (p.img || c.img) + '" alt="' + esc(p.marque + ' ' + p.modele) + '" loading="lazy"></a>' +
      '<div class="bd"><span class="br">' + esc(p.marque) + '</span><h4><a href="produits/' + p.id + '">' + esc(p.modele) + '</a></h4><div class="sp">' + sp + '</div>' +
      '<div class="pr"><b>' + fmt(p.prix) + ' €</b><small>HT</small><s>' + fmt(p.neuf) + ' € neuf</s></div>' +
      '<div class="stk">' + p.stock + ' en stock à Aubagne</div>' +
      '<div class="act"><button class="btn btn-line add" data-add="' + p.id + '">Ajouter au devis</button></div></div></article>';
  }

  document.addEventListener('click', function(e){
    var a = e.target.closest('[data-add]');
    if (a){ e.preventDefault(); add(a.dataset.add, 1, '', a.closest('.pc') && a.closest('.pc').querySelector('.ph img')); a.classList.add('done'); a.textContent = 'Ajouté ✓'; setTimeout(function(){ a.classList.remove('done'); a.textContent = 'Ajouter au devis'; }, 1800); }
    var bg = e.target.closest('.burger'); if (bg){ document.getElementById('drawer').classList.add('open'); if (bg.classList.contains('s-mob')) setTimeout(function(){ document.querySelector('#drawer input').focus(); }, 350); }
    var x = e.target.closest('.drawer .x'); if (x) document.getElementById('drawer').classList.remove('open');
  });

  /* recherche d'en-tête */
  document.querySelectorAll('.search').forEach(function(f){
    f.addEventListener('submit', function(e){ e.preventDefault(); var v = f.querySelector('input').value.trim(); location.href = 'catalogue' + (v ? '?q=' + encodeURIComponent(v) : ''); });
  });

  /* sélections de l'accueil */
  document.querySelectorAll('[data-picks]').forEach(function(el){
    var ids = el.dataset.picks.split(',');
    el.innerHTML = ids.map(function(i){ return card(byId(i)); }).join('');
  });
  document.querySelectorAll('[data-from]').forEach(function(el){
    var m = Math.min.apply(null, P.filter(function(p){ return p.cat === el.dataset.from; }).map(function(p){ return p.prix; }));
    el.textContent = 'dès ' + fmt(m) + ' € HT';
  });

  /* calculette de reprise (estimation grossière, à caler avec Five Union) */
  var cq = document.getElementById('c-q'), ca = document.getElementById('c-a');
  if (cq){
    var upd = function(){
      var q = +cq.value, age = +ca.value;
      var unit = [0, 210, 160, 110, 70, 40, 20][age] || 20;
      document.getElementById('c-qv').textContent = q + ' postes';
      document.getElementById('c-av').textContent = age + (age > 1 ? ' ans' : ' an');
      var cr = document.getElementById('c-r'); if (!cr.querySelector('span')) cr.innerHTML = '≈ <span>0</span> €<small>ordre de grandeur indicatif, confirmé après audit</small>';
      FU_count(cr.querySelector('span'), Math.round(q * unit / 10) * 10, '');
    };
    cq.oninput = ca.oninput = upd; upd();
  }

  /* catalogue */
  var grid = document.getElementById('cat-grid');
  if (grid){
    var qs = new URLSearchParams(location.search);
    var st = { cats: qs.get('cat') ? [qs.get('cat')] : [], marques: [], usage: '', q: (qs.get('q') || '').toLowerCase(), tri: 'pop', max: 2000 };
    var fc = document.getElementById('f-cats'), fm = document.getElementById('f-marques'), fu = document.getElementById('f-usage');
    fc.innerHTML = C.map(function(c){ var n = P.filter(function(p){ return p.cat === c.id; }).length; return '<label class="chk"><input type="checkbox" value="' + c.id + '"' + (st.cats.indexOf(c.id) > -1 ? ' checked' : '') + '>' + esc(c.nom) + '<span>' + n + '</span></label>'; }).join('');
    var ms = Array.from(new Set(P.map(function(p){ return p.marque; })));
    fm.innerHTML = ms.map(function(m){ return '<label class="chk"><input type="checkbox" value="' + esc(m) + '">' + esc(m) + '<span>' + P.filter(function(p){ return p.marque === m; }).length + '</span></label>'; }).join('');
    var us = Array.from(new Set([].concat.apply([], P.map(function(p){ return p.usage; }))));
    fu.innerHTML = '<button class="on" data-u="">Tous</button>' + us.map(function(u){ return '<button data-u="' + esc(u) + '">' + esc(u) + '</button>'; }).join('');
    var mx = document.getElementById('f-max'), mxv = document.getElementById('f-maxv');
    var title = document.getElementById('cat-title');
    function render(){
      var r = P.filter(function(p){
        return (!st.cats.length || st.cats.indexOf(p.cat) > -1) && (!st.marques.length || st.marques.indexOf(p.marque) > -1) &&
          (!st.usage || p.usage.indexOf(st.usage) > -1) && p.prix <= st.max &&
          (!st.q || (p.marque + ' ' + p.modele + ' ' + p.cpu + ' ' + cat(p.cat).nom).toLowerCase().indexOf(st.q) > -1);
      });
      if (st.tri === 'asc') r.sort(function(a, b){ return a.prix - b.prix; });
      if (st.tri === 'desc') r.sort(function(a, b){ return b.prix - a.prix; });
      if (st.tri === 'save') r.sort(function(a, b){ return save(b) - save(a); });
      grid.innerHTML = r.length ? r.map(card).join('') : '<div class="empty">Rien ne correspond à ces filtres. Dites-nous ce qu’il vous faut, on le source : <a class="link" href="devis">demande sur mesure</a></div>';
      if (window.FU_idx) FU_idx(grid); document.getElementById('cnt').textContent = r.length + ' modèle' + (r.length > 1 ? 's' : '') + ' disponible' + (r.length > 1 ? 's' : '');
      if (title) title.textContent = st.cats.length === 1 ? cat(st.cats[0]).nom : (st.q ? '« ' + st.q + ' »' : 'Tout le matériel');
    }
    fc.onchange = function(){ st.cats = Array.from(fc.querySelectorAll('input:checked')).map(function(i){ return i.value; }); render(); };
    fm.onchange = function(){ st.marques = Array.from(fm.querySelectorAll('input:checked')).map(function(i){ return i.value; }); render(); };
    fu.onclick = function(e){ var b = e.target.closest('button'); if (!b) return; fu.querySelectorAll('button').forEach(function(x){ x.classList.remove('on'); }); b.classList.add('on'); st.usage = b.dataset.u; render(); };
    mx.oninput = function(){ st.max = +mx.value; mxv.textContent = 'jusqu’à ' + fmt(st.max) + ' € HT'; render(); };
    document.getElementById('tri').onchange = function(e){ st.tri = e.target.value; render(); };
    document.querySelector('.f-toggle').onclick = function(){ document.querySelector('.filters').classList.toggle('open'); };
    var si = document.querySelector('.search input'); if (si && st.q) si.value = st.q;
    render();
  }

  /* fiche produit */
  var pp = document.getElementById('pp');
  if (pp){
    var p = byId(pp.dataset.id || new URLSearchParams(location.search).get('id')) || P[0], c = cat(p.cat);
    document.title = p.marque + ' ' + p.modele + ' reconditionné grade A | Five Union';
    var mode = 'achat', q = 5, ramUp = 0, ssdUp = 0;
    function unit(){ return p.prix + ramUp + ssdUp; }
    function remise(){ return q >= 50 ? .08 : q >= 10 ? .04 : 0; }
    function draw(){
      var u = Math.round(unit() * (1 - remise()));
      var loyer = Math.round(u / 30);
      document.getElementById('pp-price').innerHTML = mode === 'achat'
        ? '<b>' + fmt(u) + ' €</b><span>HT / unité</span><s>' + fmt(p.neuf) + ' € neuf</s><span class="save">−' + Math.round((1 - u / p.neuf) * 100) + ' %</span>'
        : '<b>' + fmt(loyer) + ' €</b><span>HT / mois / unité, sur 36 mois</span>';
      document.getElementById('pp-vol').textContent = mode === 'achat'
        ? 'Total indicatif pour ' + q + ' unités : ' + fmt(u * q) + ' € HT'
        : 'Loyer indicatif pour ' + q + ' unités : ' + fmt(loyer * q) + ' € HT / mois';
      document.querySelectorAll('.tiers div').forEach(function(t){ t.classList.toggle('on', +t.dataset.min <= q && q < +t.dataset.max); });
    }
    var specs = [['Marque', p.marque], ['Processeur', p.cpu], ['Mémoire', p.ram ? p.ram + ' Go' : null], ['Stockage', p.ssd ? p.ssd + ' Go SSD' : null], ['Écran', p.ecran], ['Système', p.os], ['Grade', 'A Premium'], ['Batterie', ['portables','mac','smartphones','tablettes'].indexOf(p.cat) > -1 ? 'Au-dessus de 80 % de capacité' : null], ['Usages', p.usage.join(', ')]].filter(function(s){ return s[1]; });
    var opts = '';
    if (p.ram && p.cat !== 'mac') opts += '<div class="opt"><h5>Mémoire</h5><div class="chips" data-o="ram"><button class="on" data-v="0">' + p.ram + ' Go</button><button data-v="60">' + (p.ram * 2) + ' Go +60 €</button></div></div>';
    if (p.ssd && p.cat === 'portables') opts += '<div class="opt"><h5>Stockage</h5><div class="chips" data-o="ssd"><button class="on" data-v="0">' + p.ssd + ' Go</button><button data-v="45">' + (p.ssd * 2 >= 1000 ? '1 To' : (p.ssd * 2) + ' Go') + ' +45 €</button></div></div>';
    pp.innerHTML =
      '<div class="pp-visual bg-' + c.teinte + '"><span class="grade">Grade A</span><img src="img/' + (p.img || c.img) + '" alt="' + esc(p.marque + ' ' + p.modele) + '"></div>' +
      '<div><span class="eyebrow">' + esc(c.nom) + '</span><h1 class="h">' + esc(p.marque + ' ' + p.modele) + '</h1>' +
      '<p class="lead">Idéal pour : ' + esc(p.usage.join(', ').toLowerCase()) + '. Reconditionné grade A dans notre atelier d’Aubagne.</p>' +
      '<div class="mode" id="mode"><button class="on" data-m="achat">Acheter</button><button data-m="loc">Louer</button></div>' +
      '<div class="price" id="pp-price"></div><div class="vol" id="pp-vol"></div>' + opts +
      '<div class="qty"><div class="stepper"><button data-s="-1" aria-label="Moins">−</button><input id="q" inputmode="numeric" value="5" aria-label="Quantité"><button data-s="1" aria-label="Plus">+</button></div><button class="btn btn-teal" id="pp-add">Ajouter à ma demande de devis ' + ARR + '</button></div>' +
      '<div class="tiers"><div data-min="1" data-max="10"><b>1 à 9</b>prix catalogue</div><div data-min="10" data-max="50"><b>10 à 49</b>−4 % indicatif</div><div data-min="50" data-max="100000"><b>50 et plus</b>−8 % indicatif</div></div>' +
      '<div class="assur"><div><svg viewBox="0 0 24 24"><path d="M12 3l7 3v6c0 4.5-3 7.6-7 9-4-1.4-7-4.5-7-9V6z" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>Garantie incluse, durée indiquée sur le devis</div><div><svg viewBox="0 0 24 24"><path d="M4 12l5 5L20 6" fill="none" stroke="currentColor" stroke-width="2"/></svg>Données effacées, rapport fourni</div><div><svg viewBox="0 0 24 24"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>Livraison convenue avec vous</div><div><svg viewBox="0 0 24 24"><path d="M4 4v6h6M20 20v-6h-6M5 15a7 7 0 0 0 12 3M19 9A7 7 0 0 0 7 6" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>Reprise de vos anciens postes déduite</div></div>' +
      '<div class="gA"><b>Grade A Premium, ce que ça veut dire</b><p>Écran : pas de rayures, pixels morts ou traces blanches. Coque et clavier : micro-rayures possibles, pas d’usure, pas de chocs ni de casse. <a class="link" href="rachat-parc-informatique#grille">Voir la grille complète</a></p></div><dl class="specs">' + specs.map(function(s){ return '<div><dt>' + s[0] + '</dt><dd>' + esc(s[1]) + '</dd></div>'; }).join('') + '</dl></div>';
    var qi = document.getElementById('q');
    pp.addEventListener('click', function(e){
      var s = e.target.closest('[data-s]'); if (s){ q = Math.max(1, q + +s.dataset.s); qi.value = q; draw(); }
      var m = e.target.closest('[data-m]'); if (m){ mode = m.dataset.m; document.querySelectorAll('#mode button').forEach(function(b){ b.classList.toggle('on', b === m); }); draw(); }
      var o = e.target.closest('[data-o] button'); if (o){ var g = o.parentNode; g.querySelectorAll('button').forEach(function(b){ b.classList.toggle('on', b === o); }); if (g.dataset.o === 'ram') ramUp = +o.dataset.v; else ssdUp = +o.dataset.v; draw(); }
      if (e.target.closest('#pp-add')) add(p.id, q, [ramUp ? 'RAM ×2' : '', ssdUp ? 'SSD ×2' : '', mode === 'loc' ? 'Location' : ''].filter(Boolean).join(', '), document.querySelector('.pp-visual img'));
    });
    qi.oninput = function(){ q = Math.max(1, parseInt(qi.value, 10) || 1); draw(); };
    draw();
    var sim = document.querySelector('[data-similar]');
    if (sim) sim.innerHTML = P.filter(function(x){ return x.cat === p.cat && x.id !== p.id; }).concat(P.filter(function(x){ return x.cat !== p.cat; })).slice(0, 4).map(card).join('');
  }

  /* page devis */
  var dl = document.getElementById('dv-lines');
  if (dl){
    function drawDv(){
      var d = load(), keys = Object.keys(d), tot = 0, n = 0;
      if (!keys.length){
        dl.innerHTML = '<div class="empty-dv"><h3>Votre demande est vide.</h3><p class="lead" style="margin:0 auto 22px">Ajoutez du matériel depuis le catalogue, ou décrivez simplement votre besoin dans le formulaire : on s’occupe du reste.</p><a class="btn btn-dark" href="catalogue">Voir le catalogue ' + ARR + '</a></div>';
        document.getElementById('dv-sum').style.display = 'none'; return;
      }
      dl.innerHTML = keys.map(function(k){
        var it = d[k], p = byId(it.id); if (!p) return ''; var c = cat(p.cat); tot += p.prix * it.q; n += it.q;
        return '<div class="ln"><a class="th bg-' + c.teinte + '" href="produits/' + p.id + '"><img src="img/' + (p.img || c.img) + '" alt=""></a><div><h4>' + esc(p.marque + ' ' + p.modele) + '</h4><div class="sp">' + fmt(p.prix) + ' € HT / u.' + (it.cfg ? ', ' + esc(it.cfg) : '') + '</div><button class="rm" data-rm="' + esc(k) + '">Retirer</button></div>' +
          '<div class="stepper"><button data-k="' + esc(k) + '" data-d="-1" aria-label="Moins">−</button><input value="' + it.q + '" data-qk="' + esc(k) + '" inputmode="numeric" aria-label="Quantité"><button data-k="' + esc(k) + '" data-d="1" aria-label="Plus">+</button></div>' +
          '<div class="tot">' + fmt(p.prix * it.q) + ' €</div></div>';
      }).join('');
      var rem = n >= 50 ? .08 : n >= 10 ? .04 : 0;
      var s = document.getElementById('dv-sum'); s.style.display = '';
      s.innerHTML = '<div><span>' + n + ' appareil' + (n > 1 ? 's' : '') + '</span><span>' + fmt(tot) + ' € HT</span></div>' +
        (rem ? '<div class="neg"><span>Remise volume indicative (−' + rem * 100 + ' %)</span><span>−' + fmt(Math.round(tot * rem)) + ' € HT</span></div>' : '<div><small>Dès 10 appareils, une remise volume s’applique.</small></div>') +
        '<div class="t"><span>Estimation</span><span>' + fmt(Math.round(tot * (1 - rem))) + ' € HT</span></div><small>Prix confirmés sur le devis officiel, reprise de vos anciens postes déduite si vous la demandez.</small>';
    }
    dl.addEventListener('click', function(e){
      var d = load();
      var b = e.target.closest('[data-d]'); if (b){ var k = b.dataset.k; d[k].q = Math.max(1, d[k].q + +b.dataset.d); store(d); drawDv(); }
      var r = e.target.closest('[data-rm]'); if (r){ delete d[r.dataset.rm]; store(d); drawDv(); }
    });
    dl.addEventListener('change', function(e){ var i = e.target.closest('[data-qk]'); if (i){ var d = load(); d[i.dataset.qk].q = Math.max(1, parseInt(i.value, 10) || 1); store(d); drawDv(); } });
    drawDv();
    var rp = document.getElementById('rp'); rp.onchange = function(){ document.querySelector('.reprise-f').classList.toggle('on', rp.checked); };
    if (new URLSearchParams(location.search).get('reprise')) { rp.checked = true; rp.onchange(); }
    document.getElementById('dv-form').addEventListener('submit', function(e){
      e.preventDefault();
      document.querySelector('#dv-form .fields').style.display = 'none';
      document.querySelectorAll('#dv-form > .btn, #dv-form > .fine, #dv-form > h3, #dv-form > p').forEach(function(x){ x.style.display = 'none'; });
      document.querySelector('.ok-box').classList.add('on');
    });
  }

  /* ---------- mouvement ---------- */
  // titres mot à mot (garde les balises internes)
  document.querySelectorAll('.split').forEach(function(h){
    var i = 0;
    (function walk(node){
      Array.from(node.childNodes).forEach(function(n){
        if (n.nodeType === 3){
          var parts = n.textContent.split(/(\s+)/), frag = document.createDocumentFragment();
          parts.forEach(function(p){
            if (!p) return;
            if (/^\s+$/.test(p)){ frag.appendChild(document.createTextNode(p)); return; }
            var w = document.createElement('span'); w.className = 'w';
            var inner = document.createElement('span'); inner.textContent = p; inner.style.setProperty('--i', i++);
            w.appendChild(inner); frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
      });
    })(h);
  });
  document.querySelectorAll('[data-stagger]').forEach(idx);
  var sel = '.rv,.split,[data-stagger],.giant,.fan,.collage,.banner,.rail';
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function(es){ es.forEach(function(en){ if (en.isIntersecting){ en.target.classList.add('in'); io.unobserve(en.target); } }); }, { rootMargin: '0px 0px -10% 0px' }) : null;
  document.querySelectorAll(sel).forEach(function(el){
    if (el.closest('.hero') && el.classList.contains('split')) return;
    io ? io.observe(el) : el.classList.add('in');
  });
  // filet de sécurité : un défilement rapide (ancre, clavier) ne doit rien laisser invisible
  var pend = Array.from(document.querySelectorAll(sel)).filter(function(el){ return !(el.closest('.hero') && el.classList.contains('split')); }), swT = 0;
  function sweep(){ swT = 0; var vh = innerHeight; pend = pend.filter(function(el){ if (el.classList.contains('in')) return false; if (el.getBoundingClientRect().top < vh){ el.classList.add('in'); if (io) io.unobserve(el); return false; } return true; }); if (!pend.length) removeEventListener('scroll', onSc); }
  function onSc(){ if (!swT) swT = setTimeout(sweep, 120); }
  addEventListener('scroll', onSc, { passive: true }); addEventListener('load', sweep);
  // entrée du héros
  requestAnimationFrame(function(){ setTimeout(function(){ document.body.classList.add('ready'); document.querySelectorAll('.hero .split').forEach(function(h){ h.classList.add('in'); }); }, 80); });
  // halo qui suit la souris
  var hr = 0;
  document.addEventListener('pointermove', function(e){
    if (hr) return; var s = e.target.closest && e.target.closest('.pc'); if (!s) return;
    hr = requestAnimationFrame(function(){ hr = 0; var r = s.getBoundingClientRect(); s.style.setProperty('--mx', (e.clientX - r.left) + 'px'); s.style.setProperty('--my', (e.clientY - r.top) + 'px'); });
  }, { passive: true });
  // compteur animé

  /* animations continues en pause hors écran */
  if ('IntersectionObserver' in window){
    var po = new IntersectionObserver(function(es){ es.forEach(function(en){ en.target.classList.toggle('paused', !en.isIntersecting); }); });
    document.querySelectorAll('.logos,.reel,.hero').forEach(function(el){ po.observe(el); });
  }

  /* carte de l'atelier : MapLibre + OpenFreeMap, recolorée aux couleurs Five Union */
  var mp = document.getElementById('map');
  function initMap(){
    if (!window.maplibregl || mp._done) return; mp._done = true;
    var ll = [+mp.dataset.lng, +mp.dataset.lat];
    var small = innerWidth < 620;
    var m = new maplibregl.Map({ container: mp, style: 'https://tiles.openfreemap.org/styles/positron', center: small ? [ll[0], ll[1] + .0012] : [ll[0] - .0035, ll[1] + .0008], zoom: 15.2, attributionControl: false, cooperativeGestures: true });
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right');
    m.on('style.load', function(){
      m.getStyle().layers.forEach(function(l){
        try {
          if (l.type === 'background') m.setPaintProperty(l.id, 'background-color', '#F4F1EA');
          if (/water/.test(l.id) && l.type === 'fill') m.setPaintProperty(l.id, 'fill-color', '#BFEFEA');
          if (/water/.test(l.id) && l.type === 'line') m.setPaintProperty(l.id, 'line-color', '#9fe3dc');
          if (/park|landuse|landcover|wood|grass/.test(l.id) && l.type === 'fill') m.setPaintProperty(l.id, 'fill-color', '#E9EEE2');
          if (/building/.test(l.id) && l.type === 'fill') m.setPaintProperty(l.id, 'fill-color', '#EAE5DA');
          if (/highway|road|street|motorway|trunk|primary|secondary|tertiary|minor|service|path|bridge|tunnel/.test(l.id) && l.type === 'line' && !/casing/.test(l.id)) m.setPaintProperty(l.id, 'line-color', '#ffffff');
          if (l.type === 'symbol' && l.layout && l.layout['text-field']) { m.setPaintProperty(l.id, 'text-color', '#6b7178'); m.setPaintProperty(l.id, 'text-halo-color', '#F4F1EA'); }
          if (/poi/.test(l.id)) m.setLayoutProperty(l.id, 'visibility', 'none');
        } catch(e){}
      });
    });
    var el = document.createElement('div'); el.className = 'fu-pin';
    el.innerHTML = '<span class="pulse"></span><span class="dot"><svg viewBox="125 88.5 125 104"><path fill="#fff" d="' + document.querySelector('#mk path').getAttribute('d') + '"/></svg></span>';
    new maplibregl.Marker({ element: el }).setLngLat(ll).addTo(m);
  }
  if (mp){
    var tryMap = function(){ if (window.maplibregl) initMap(); else setTimeout(tryMap, 120); };
    if ('IntersectionObserver' in window){ var mo = new IntersectionObserver(function(es){ if (es[0].isIntersecting){ mo.disconnect(); tryMap(); } }, { rootMargin: '300px' }); mo.observe(mp); } else tryMap();
  }
  var sc = function(){ document.body.classList.toggle('scrolled', scrollY > 8); }; addEventListener('scroll', sc, { passive: true }); sc();
  badge();
})();

/* v3.5 : FAQ en accordéon animé, une seule réponse ouverte à la fois */
(function(){
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function anim(d, open){
    var a = d.querySelector('.ans'); if (!a) { d.open = open; return; }
    if (RM){ d.open = open; return; }
    if (d._a) d._a.cancel();
    if (open){
      d.open = true; var h = a.scrollHeight;
      d._a = a.animate([{ height: '0px', opacity: 0, transform: 'translateY(-6px)' }, { height: h + 'px', opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' });
      d._a.onfinish = function(){ d._a = null; };
    } else {
      var h2 = a.offsetHeight; d.classList.add('closing');
      d._a = a.animate([{ height: h2 + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 320, easing: 'cubic-bezier(.4,0,.2,1)' });
      d._a.onfinish = function(){ d.open = false; d.classList.remove('closing'); d._a = null; };
    }
  }
  document.querySelectorAll('details').forEach(function(d){
    d.querySelector('summary').addEventListener('click', function(e){
      e.preventDefault();
      var willOpen = !d.open || d.classList.contains('closing');
      if (willOpen){
        Array.from(d.parentNode.children).forEach(function(o){ if (o !== d && o.tagName === 'DETAILS' && o.open && !o.classList.contains('closing')) anim(o, false); });
        d.classList.remove('closing');
      }
      anim(d, willOpen);
    });
  });
})();
