// Génère le site final dans dist/ à partir de src/ (pages statiques)
// et de content/ (produits et catégories modifiés via le CMS).
// Toute donnée invalide fait échouer le build : Vercel garde alors la version en ligne.
import { readFileSync, writeFileSync, readdirSync, mkdirSync, rmSync, cpSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'src');
const OUT = join(ROOT, 'dist');
const SITE = 'https://fiveunion.fr';
const SANS_BATTERIE = ['fixes', 'ecrans'];

// ---------- lecture et validation des données ----------
const fail = (msg) => { console.error('ERREUR : ' + msg); process.exit(1); };
const readJson = (p) => { try { return JSON.parse(readFileSync(p, 'utf8')); } catch (e) { fail(`${p} illisible (${e.message})`); } };

const cats = readJson(join(ROOT, 'content/categories.json')).categories;
const catById = Object.fromEntries(cats.map((c) => [c.id, c]));

const ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const IMG_RE = /^[a-z0-9][a-z0-9._-]*\.(webp|png|jpe?g|avif)$/i;
const str = (v, f, id, opt) => {
  if (v === null || v === undefined || v === '') { if (opt) return null; fail(`${id} : champ « ${f} » obligatoire`); }
  if (typeof v !== 'string' || v.length > 200) fail(`${id} : champ « ${f} » invalide`);
  return v.trim();
};
const num = (v, f, id, opt) => {
  if (v === null || v === undefined || v === '') { if (opt) return null; fail(`${id} : champ « ${f} » obligatoire`); }
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0 || n > 1e6) fail(`${id} : champ « ${f} » doit être un nombre positif`);
  return n;
};

const dir = join(ROOT, 'content/produits');
const produits = readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => {
  const r = readJson(join(dir, f));
  const id = r.id;
  if (typeof id !== 'string' || !ID_RE.test(id)) fail(`${f} : identifiant « ${id} » invalide (minuscules, chiffres et tirets uniquement)`);
  if (f !== id + '.json') fail(`${f} : le nom du fichier doit être ${id}.json`);
  if (!catById[r.cat]) fail(`${id} : catégorie « ${r.cat} » inconnue`);
  if (r.actif === false) return null; // produit masqué
  const p = {
    id, cat: r.cat,
    marque: str(r.marque, 'marque', id), modele: str(r.modele, 'modele', id),
    cpu: str(r.cpu, 'cpu', id, true), ram: num(r.ram, 'ram', id, true), ssd: num(r.ssd, 'ssd', id, true),
    ecran: str(r.ecran, 'ecran', id, true), os: str(r.os, 'os', id, true),
    prix: num(r.prix, 'prix', id), neuf: num(r.neuf, 'neuf', id), stock: num(r.stock, 'stock', id),
    usage: Array.isArray(r.usage) ? r.usage.map((u) => str(u, 'usage', id)) : [],
  };
  if (p.neuf <= p.prix) fail(`${id} : le prix neuf doit être supérieur au prix reconditionné`);
  if (r.image) {
    const img = String(r.image).replace(/^\/?(img\/)?/, '');
    if (!IMG_RE.test(img.replace(/^produits\//, '')) || img.includes('..')) fail(`${id} : image « ${r.image} » invalide`);
    if (!existsSync(join(SRC, 'img', img))) fail(`${id} : image ${img} introuvable`);
    p.img = img;
  }
  return { ordre: num(r.ordre ?? 9999, 'ordre', id), p };
}).filter(Boolean).sort((a, b) => a.ordre - b.ordre || a.p.id.localeCompare(b.p.id)).map((x) => x.p);

if (!produits.length) fail('aucun produit actif');

// ---------- utilitaires de rendu ----------
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ESC[c]);
const escText = (s) => String(s).replace(/[&<>]/g, (c) => ESC[c]);
const fmt = (n) => n.toLocaleString('fr-FR');
const save = (p) => Math.round((1 - p.prix / p.neuf) * 100);
const imgOf = (p) => p.img || catById[p.cat].img;
const nom = (p) => p.marque + ' ' + p.modele;

// JSON au format « json.dumps » (séparateurs ", " et ": "), sûr dans une balise <script>
const pyJson = (v) => {
  if (v === null) return 'null';
  if (Array.isArray(v)) return '[' + v.map(pyJson).join(', ') + ']';
  if (typeof v === 'object') return '{' + Object.entries(v).map(([k, x]) => JSON.stringify(k) + ': ' + pyJson(x)).join(', ') + '}';
  return JSON.stringify(v).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
};
// littéral JS pour data.js
const jsLit = (v) => {
  if (v === null) return 'null';
  if (Array.isArray(v)) return '[' + v.map(jsLit).join(', ') + ']';
  if (typeof v === 'string') return "'" + v.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/</g, '\\x3c').replace(/[\n\r\u2028\u2029]/g, ' ') + "'";
  return String(v);
};
const jsObj = (o) => '{ ' + Object.entries(o).map(([k, v]) => k + ': ' + jsLit(v)).join(', ') + ' }';

// ---------- 1. copie de src/ ----------
rmSync(OUT, { recursive: true, force: true });
cpSync(SRC, OUT, { recursive: true });
rmSync(join(OUT, 'produits'), { recursive: true, force: true });
mkdirSync(join(OUT, 'produits'));

// ---------- 2. data.js ----------
writeFileSync(join(OUT, 'assets/data.js'),
  '/* Catalogue indicatif de la maquette : modèles et prix HT à remplacer par le stock réel de Five Union. */\n' +
  'window.FU_CATS = [\n' + cats.map((c) => '  ' + jsObj(c)).join(',\n') + '\n];\n\n' +
  'window.FU_PRODUITS = [\n' + produits.map((p) => '  ' + jsObj(p)).join(',\n') + '\n];\n');

// ---------- 3. fiches produits ----------
const tpl = readFileSync(join(ROOT, 'templates/produit.html'), 'utf8');
for (const p of produits) {
  const c = catById[p.cat];
  const n = nom(p);
  const specs = [['Marque', p.marque], ['Processeur', p.cpu], ['Mémoire', p.ram != null ? p.ram + ' Go' : null],
    ['Stockage', p.ssd != null ? p.ssd + ' Go SSD' : null], ['Écran', p.ecran], ['Système', p.os], ['Grade', 'A Premium'],
    ['Batterie', SANS_BATTERIE.includes(p.cat) ? null : 'Au-dessus de 80 % de capacité']]
    .filter(([, v]) => v != null).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('');
  const usage = p.usage.length ? `Idéal pour : ${esc(p.usage.map((u) => u.toLowerCase()).join(', '))}. ` : '';
  const main = `<div class="crumbs"><a href="./">Accueil</a> / <a href="catalogue?cat=${c.id}">${esc(c.nom)}</a> / ${esc(n)}</div>\n` +
    `  <div class="pp" id="pp" data-id="${p.id}" style="margin-top:22px"><div class="pp-visual bg-${c.teinte}"><span class="grade">Grade A</span>` +
    `<img src="img/${imgOf(p)}" alt="${esc(n)} reconditionné"></div><div><span class="eyebrow">${esc(c.nom)}</span><h1 class="h">${esc(n)}</h1>` +
    `<p class="lead">${usage}Reconditionné grade A dans notre atelier d’Aubagne.</p>` +
    `<div class="price"><b>${fmt(p.prix)} €</b><span>HT / unité</span><s>${fmt(p.neuf)} € neuf</s></div><dl class="specs">${specs}</dl></div></div>`;
  const ld = { '@context': 'https://schema.org', '@type': 'Product', name: n + ' reconditionné', brand: { '@type': 'Brand', name: p.marque },
    image: `${SITE}/img/${imgOf(p)}`, description: n + ' reconditionné grade A pour les entreprises, contrôlé dans l’atelier Five Union d’Aubagne.',
    offers: { '@type': 'Offer', price: p.prix, priceCurrency: 'EUR', itemCondition: 'https://schema.org/RefurbishedCondition',
      availability: p.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock', seller: { '@type': 'Organization', name: 'Five Union' } } };
  const html = tpl
    .replace('{{TITLE}}', () => escText(`${n} reconditionné grade A, prix HT | Five Union`))
    .replace('{{META_DESC}}', () => `<meta name="description" content="${esc(`${n} reconditionné grade A pour les entreprises : ${fmt(p.prix)} € HT, contrôlé à Aubagne, devis en ligne et reprise de votre ancien parc.`)}">`)
    .replace('{{LDJSON}}', () => pyJson(ld))
    .replace('{{MAIN}}', () => main);
  writeFileSync(join(OUT, 'produits', p.id + '.html'), html);
}

// ---------- 4. grille pré-rendue du catalogue (SEO) ----------
const card = (p) => {
  const c = catById[p.cat];
  const sp = [p.cpu, p.ram ? p.ram + ' Go RAM' : null, p.ssd ? p.ssd + ' Go SSD' : null, p.ecran].filter(Boolean).slice(0, 3).map(esc).join('<br>');
  return '<article class="pc spot">' +
    `<a class="ph bg-${c.teinte}" href="produits/${p.id}"><span class="save">−${save(p)} %</span><span class="grade">Grade A</span><img src="img/${imgOf(p)}" alt="${esc(nom(p))} reconditionné" loading="lazy"></a>` +
    `<div class="bd"><span class="br">${esc(p.marque)}</span><h4><a href="produits/${p.id}">${esc(p.modele)}</a></h4><div class="sp">${sp}</div>` +
    `<div class="pr"><b>${fmt(p.prix)} €</b><small>HT</small><s>${fmt(p.neuf)} € neuf</s></div>` +
    `<div class="stk">${p.stock} en stock à Aubagne</div>` +
    `<div class="act"><button class="btn btn-line add" data-add="${p.id}">Ajouter au devis</button></div></div></article>`;
};
const catPath = join(OUT, 'catalogue.html');
let cat = readFileSync(catPath, 'utf8');
const A = 'id="cat-grid" data-stagger>';
const i = cat.indexOf(A) + A.length, j = cat.indexOf('</div>\n      <div class="lot-banner">', i);
if (i < A.length || j < 0) fail('grille du catalogue introuvable dans catalogue.html');
writeFileSync(catPath, cat.slice(0, i) + produits.map(card).join('') + cat.slice(j));

// ---------- 5. sitemap ----------
const smPath = join(OUT, 'sitemap.xml');
const sm = readFileSync(smPath, 'utf8');
const re = /<url><loc>[^<]*\/produits\/[^<]*<\/loc><\/url>/g;
const first = sm.search(re);
const urls = produits.map((p) => `<url><loc>${SITE}/produits/${p.id}</loc></url>`).join('');
const cleaned = sm.replace(re, '');
const at = first >= 0 ? first : cleaned.indexOf('</urlset>');
writeFileSync(smPath, cleaned.slice(0, at) + urls + cleaned.slice(at));

console.log(`OK : ${produits.length} produits générés dans dist/`);
