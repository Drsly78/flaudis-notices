// ═══ 🧾 Espace SAV de l'app Entrepôt — CONSULTATION SEULE (téléphone) ═══
// Fichier à part : il n'est chargé que si on ouvre l'espace SAV. Rien ici n'écrit quoi que ce soit.
// Accès : le compte de l'app + un code SAV tapé une fois par téléphone (le code n'est écrit nulle part ici).
(function () {
  'use strict';
  const API = window.PREPA_API || 'https://flaudis-server-production.up.railway.app';
  const racine = document.getElementById('sec-sav');
  if (!racine || racine.dataset.pret) return;
  racine.dataset.pret = '1';

  // ── petits outils ──
  const $ = s => racine.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} }
  };
  const sansAccent = v => String(v || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const contient = (o, q) => !q || sansAccent(Object.values(o).join(' ')).includes(q);
  // « 2026-12-07 » → « 07/12/26 » ; une date déjà en français reste telle quelle
  const dateFr = v => { const m = String(v || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? m[3] + '/' + m[2] + '/' + m[1].slice(2) : String(v || ''); };
  const jourLong = iso => { const d = new Date(iso + 'T12:00:00'); const t = d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }); return t.charAt(0).toUpperCase() + t.slice(1); };
  function toast(m) {
    document.querySelectorAll('.sv-toast').forEach(t => t.remove());
    const t = document.createElement('div'); t.className = 'sv-toast'; t.textContent = m;
    document.body.appendChild(t); setTimeout(() => t.remove(), 1800);
  }

  // ── style (tout est préfixé #sec-sav : rien ne touche au reste de l'app) ──
  const css = document.createElement('style');
  css.textContent = `
  #sec-sav{--sv-u:#ef4444;--sv-its:#a78bfa;--sv-ok:#22c55e;--sv-att:#facc15;--sv-bleu:#60a5fa;--sv-mono:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:15px;line-height:1.4;padding-bottom:60px;}
  #sec-sav[hidden],#sec-sav [hidden]{display:none !important;}
  #sec-sav button,#sec-sav input,#sec-sav select{font-family:'DM Sans',sans-serif;}
  #sec-sav .sv-login{max-width:340px;margin:12vh auto 0;padding:0 22px;text-align:center;}
  #sec-sav .sv-login .ic{font-size:44px;}
  #sec-sav .sv-login h2{font-family:'Bebas Neue',sans-serif;letter-spacing:2px;font-size:30px;color:var(--orange);margin:6px 0 2px;}
  #sec-sav .sv-login p{color:var(--muted);font-size:13px;margin-bottom:18px;}
  #sec-sav .sv-login input{width:100%;padding:15px;text-align:center;font-size:22px;letter-spacing:5px;font-family:var(--sv-mono);text-transform:uppercase;background:var(--surface);border:1px solid var(--border);border-radius:12px;color:var(--text);outline:none;}
  #sec-sav .sv-login input:focus{border-color:var(--orange);}
  #sec-sav .sv-login button{width:100%;margin-top:10px;padding:14px;border:0;border-radius:12px;background:var(--orange);color:#fff;font-size:15px;font-weight:700;cursor:pointer;}
  #sec-sav .sv-login .err{color:#f87171;font-size:13px;margin-top:10px;min-height:18px;}
  #sec-sav .sv-head{position:sticky;top:var(--topbar-h);z-index:100;background:var(--bg);border-bottom:1px solid var(--border);}
  #sec-sav .sv-nav{display:flex;gap:6px;overflow-x:auto;padding:10px 12px 8px;scrollbar-width:none;-webkit-overflow-scrolling:touch;}
  #sec-sav .sv-nav::-webkit-scrollbar{display:none;}
  #sec-sav .sv-nav button{flex:0 0 auto;border:1px solid var(--border);background:var(--surface);color:var(--muted);font-weight:700;font-size:13px;padding:9px 13px;border-radius:999px;cursor:pointer;white-space:nowrap;}
  #sec-sav .sv-nav button.on{background:var(--orange);border-color:var(--orange);color:#fff;}
  #sec-sav .sv-nav button i{font-style:normal;margin-left:6px;background:rgba(255,255,255,.16);border-radius:999px;padding:1px 7px;font-size:11px;}
  #sec-sav .sv-outils{max-width:760px;margin:0 auto;padding:2px 12px 10px;display:flex;flex-direction:column;gap:8px;}
  #sec-sav .sv-outils:empty{display:none;}
  #sec-sav .sv-seg{display:flex;background:var(--surface);border:1px solid var(--border);border-radius:11px;padding:3px;gap:3px;}
  #sec-sav .sv-seg button{flex:1;border:0;background:none;color:var(--muted);font-weight:700;font-size:13px;padding:9px 6px;border-radius:8px;cursor:pointer;white-space:nowrap;}
  #sec-sav .sv-seg button.on{background:var(--surface2);color:var(--text);box-shadow:inset 0 0 0 1px var(--border);}
  #sec-sav .sv-seg button.on[data-c="u"]{color:var(--sv-u);} #sec-sav .sv-seg button.on[data-c="its"]{color:var(--sv-its);}
  #sec-sav .sv-seg button i{font-style:normal;opacity:.75;margin-left:4px;font-size:11px;}
  #sec-sav .sv-champ{position:relative;}
  #sec-sav .sv-champ input,#sec-sav .sv-champ select{width:100%;padding:13px 40px 13px 14px;background:var(--surface);border:1px solid var(--border);border-radius:12px;color:var(--text);font-size:16px;outline:none;-webkit-appearance:none;appearance:none;}
  #sec-sav .sv-champ input:focus,#sec-sav .sv-champ select:focus{border-color:var(--orange);}
  #sec-sav .sv-champ .x{position:absolute;right:4px;top:50%;transform:translateY(-50%);border:0;background:none;color:var(--muted);font-size:18px;padding:8px 10px;cursor:pointer;}
  #sec-sav .sv-champ .fl{position:absolute;right:14px;top:50%;transform:translateY(-50%);color:var(--muted);pointer-events:none;font-size:12px;}
  #sec-sav .sv-corps{max-width:760px;margin:0 auto;padding:12px 12px 0;}
  #sec-sav .sv-info{color:var(--muted);font-size:12.5px;margin:0 2px 10px;display:flex;justify-content:space-between;gap:10px;align-items:center;}
  #sec-sav .sv-info b{color:var(--text);}
  #sec-sav .sv-vide{text-align:center;color:var(--muted);padding:44px 20px;font-size:14px;}
  #sec-sav .sv-vide .ic{font-size:34px;display:block;margin-bottom:8px;opacity:.8;}
  #sec-sav .sv-groupe{font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);margin:16px 2px 8px;display:flex;align-items:center;gap:8px;}
  #sec-sav .sv-groupe::after{content:'';flex:1;height:1px;background:var(--border);}
  #sec-sav .sv-carte{background:var(--surface);border:1px solid var(--border);border-left:4px solid var(--c,var(--border));border-radius:14px;padding:13px 14px;margin-bottom:10px;animation:fadeIn .18s ease both;}
  #sec-sav .sv-l1{display:flex;align-items:center;gap:8px;justify-content:space-between;min-height:24px;}
  #sec-sav .sv-titre{font-size:17px;font-weight:700;line-height:1.25;overflow-wrap:anywhere;margin-top:6px;}
  #sec-sav .sv-ens{display:inline-block;font-size:10px;font-weight:800;letter-spacing:.06em;padding:2px 7px;border-radius:6px;white-space:nowrap;}
  #sec-sav .sv-ens.u{background:rgba(239,68,68,.15);color:var(--sv-u);} #sec-sav .sv-ens.its{background:rgba(167,139,250,.16);color:var(--sv-its);}
  #sec-sav .sv-pastille{flex:0 0 auto;font-size:11px;font-weight:800;padding:4px 9px;border-radius:999px;white-space:nowrap;background:var(--pb,rgba(148,163,184,.16));color:var(--pc,#cbd5e1);}
  #sec-sav .sv-ref{font-family:var(--sv-mono);font-size:14px;font-weight:700;color:#ffb37f;margin-top:7px;overflow-wrap:anywhere;}
  #sec-sav .sv-txt{font-size:14px;color:#d4d4d4;margin-top:3px;overflow-wrap:anywhere;}
  #sec-sav .sv-kv{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;}
  #sec-sav .sv-kv span,#sec-sav .sv-kv button{font-size:12px;background:var(--surface2);border:1px solid var(--border);border-radius:8px;padding:5px 8px;color:var(--text);line-height:1.2;}
  #sec-sav .sv-kv em{font-style:normal;color:var(--muted);font-size:10.5px;display:block;margin-bottom:1px;}
  #sec-sav .sv-kv button{cursor:pointer;text-align:left;font-family:var(--sv-mono);}
  #sec-sav .sv-kv button:active{border-color:var(--orange);}
  #sec-sav .sv-ligne{display:flex;align-items:center;gap:8px;margin-top:10px;padding:9px 10px;border-radius:10px;font-size:13px;background:var(--lb,rgba(34,197,94,.1));color:var(--lc,#86efac);flex-wrap:wrap;}
  #sec-sav .sv-ligne button{margin-left:auto;font-family:var(--sv-mono);font-size:13px;font-weight:700;background:rgba(0,0,0,.25);border:1px solid rgba(255,255,255,.14);color:inherit;border-radius:8px;padding:5px 9px;cursor:pointer;}
  #sec-sav .sv-rouge{margin-top:9px;font-size:12.5px;font-weight:700;color:#fca5a5;background:rgba(239,68,68,.12);border:1px solid rgba(239,68,68,.35);border-radius:9px;padding:7px 10px;}
  #sec-sav .sv-liens{display:flex;gap:8px;margin-top:11px;flex-wrap:wrap;}
  #sec-sav .sv-liens a{flex:1 1 auto;text-align:center;text-decoration:none;font-size:13px;font-weight:700;padding:10px 12px;border-radius:10px;border:1px solid var(--border);background:var(--surface2);color:var(--text);white-space:nowrap;}
  #sec-sav .sv-liens a.tel{background:rgba(34,197,94,.14);border-color:rgba(34,197,94,.4);color:#86efac;font-size:15px;}
  #sec-sav details.sv-plus{margin-top:10px;border-top:1px dashed var(--border);padding-top:8px;}
  #sec-sav details.sv-plus summary{cursor:pointer;color:var(--muted);font-size:12.5px;font-weight:700;list-style:none;}
  #sec-sav details.sv-plus summary::-webkit-details-marker{display:none;}
  #sec-sav details.sv-plus summary::before{content:'▸ ';} #sec-sav details.sv-plus[open] summary::before{content:'▾ ';}
  #sec-sav .sv-msg{white-space:pre-wrap;font-size:13px;color:#cfcfcf;background:var(--surface2);border-radius:9px;padding:10px;margin-top:8px;overflow-wrap:anywhere;}
  #sec-sav .sv-refs{margin-top:8px;display:grid;grid-template-columns:1fr auto;gap:5px 12px;font-size:13px;}
  #sec-sav .sv-refs b{font-family:var(--sv-mono);font-weight:600;overflow-wrap:anywhere;} #sec-sav .sv-refs span{color:var(--muted);text-align:right;white-space:nowrap;}
  #sec-sav .sv-hist{display:flex;gap:10px;align-items:flex-start;padding:10px 12px;background:var(--surface);border:1px solid var(--border);border-left:4px solid var(--c,#64748b);border-radius:12px;margin-bottom:7px;}
  #sec-sav .sv-hist .h{font-family:var(--sv-mono);font-size:12px;color:var(--muted);padding-top:2px;flex:0 0 auto;}
  #sec-sav .sv-hist .t{font-size:13.5px;overflow-wrap:anywhere;} #sec-sav .sv-hist .t small{display:block;font-size:10px;font-weight:800;letter-spacing:.06em;color:var(--c,#94a3b8);margin-bottom:2px;}
  #sec-sav .sv-encore{display:block;width:100%;margin:12px 0;padding:13px;border-radius:12px;border:1px solid var(--border);background:var(--surface);color:var(--text);font-weight:700;font-size:14px;cursor:pointer;}
  #sec-sav .sv-pied{text-align:center;color:#5f5f5f;font-size:11.5px;margin:22px 0 0;}
  #sec-sav .sv-pied button{background:none;border:0;color:#7a7a7a;text-decoration:underline;cursor:pointer;font-size:11.5px;}
  .sv-toast{position:fixed;left:50%;bottom:26px;transform:translateX(-50%);background:#fff;color:#111;font-weight:700;font-size:13px;padding:10px 16px;border-radius:999px;z-index:9999;box-shadow:0 6px 24px rgba(0,0,0,.5);font-family:'DM Sans',sans-serif;}
  `;
  document.head.appendChild(css);

  racine.innerHTML = `
  <div class="sv-login" id="sv-login" hidden>
    <form id="sv-login-form" autocomplete="off">
      <div class="ic">🧾</div>
      <h2>Espace SAV</h2>
      <p>Consultation des dossiers — réservé au SAV</p>
      <input id="sv-code" maxlength="12" placeholder="CODE" autocapitalize="characters" autocorrect="off" spellcheck="false"/>
      <button type="submit">Entrer</button>
      <div class="err" id="sv-login-err"></div>
    </form>
  </div>
  <div id="sv-app" hidden>
    <div class="sv-head">
      <div class="sv-nav" id="sv-nav"></div>
      <div class="sv-outils" id="sv-outils"></div>
    </div>
    <div class="sv-corps" id="sv-corps"></div>
    <div class="sv-pied">Consultation seule — rien n'est modifié depuis ici · <button id="sv-sortir">Oublier le code sur ce téléphone</button></div>
  </div>`;

  // ── connexion ──
  let CODE = (store.get('savCode') || '').toUpperCase();
  async function api(ecran, corps) {
    const jeton = typeof fbJeton === 'function' ? await fbJeton() : '';
    const r = await fetch(API + '/sav-mobile/' + ecran, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + jeton, 'x-sav-code': CODE },
      body: JSON.stringify(corps || {})
    });
    let d = {};
    try { d = await r.json(); } catch (e) {}
    if (r.status === 401 && d.quoi === 'code') { sortir('Code incorrect ou changé — saisis le nouveau code.'); throw new Error('code'); }
    if (!r.ok || d.error) throw new Error(d.error || ('Erreur ' + r.status));
    return d;
  }
  function sortir(msg) {
    CODE = ''; store.set('savCode', null);
    $('#sv-app').hidden = true; $('#sv-login').hidden = false;
    $('#sv-login-err').textContent = msg || '';
    setTimeout(() => { if (!racine.hidden) $('#sv-code').focus(); }, 50);
  }
  $('#sv-login-form').addEventListener('submit', async e => {
    e.preventDefault();
    const v = $('#sv-code').value.trim().toUpperCase();
    if (!v) return;
    CODE = v; $('#sv-login-err').textContent = 'Vérification…';
    try { await api('entrer'); store.set('savCode', CODE); $('#sv-code').value = ''; $('#sv-login-err').textContent = ''; ouvrir(); }
    catch (err) { if (err.message !== 'code') $('#sv-login-err').textContent = err.message; }
  });
  $('#sv-sortir').addEventListener('click', () => sortir(''));

  // ── copier un numéro en le touchant ──
  racine.addEventListener('click', e => {
    const b = e.target.closest('[data-copie]');
    if (!b) return;
    const v = b.dataset.copie;
    (navigator.clipboard ? navigator.clipboard.writeText(v) : Promise.reject()).then(() => toast('Copié : ' + v)).catch(() => toast(v));
  });

  // ── briques d'affichage ──
  const COUL = { u: 'var(--sv-u)', its: 'var(--sv-its)' };
  const ens = (e, classe) => '<span class="sv-ens ' + classe + '">' + esc(e) + '</span>';
  const pastille = (texte, fond, encre) => texte ? '<span class="sv-pastille" style="--pb:' + fond + ';--pc:' + encre + '">' + esc(texte) + '</span>' : '';
  // Décision → libellé clair + couleur (même logique dans toute l'app SAV : vert = remboursé, orange = pièce, jaune = en attente, rouge = refus)
  function decision(v) {
    const d = sansAccent(v).replace(/_/g, ' ');
    if (!d) return pastille('À traiter', 'rgba(148,163,184,.16)', '#cbd5e1');
    if (/rembours|avoir/.test(d)) return pastille(/avoir/.test(d) ? 'Avoir' : 'Remboursement', 'rgba(34,197,94,.16)', '#86efac');
    if (/envoi piece|remplacement|accessoire/.test(d)) return pastille(/remplacement/.test(d) ? 'Remplacement accessoire' : 'Envoi pièce', 'rgba(232,97,26,.18)', '#ffb37f');
    if (/demande renvoi/.test(d)) return pastille('Demande de renvoi', 'rgba(250,204,21,.16)', '#fde047');
    if (/retour/.test(d)) return pastille('Retour en l\'état', 'rgba(96,165,250,.16)', '#93c5fd');
    if (/echange/.test(d)) return pastille('Échange', 'rgba(96,165,250,.16)', '#93c5fd');
    if (/refus/.test(d)) return pastille('Refus', 'rgba(239,68,68,.16)', '#fca5a5');
    return pastille(String(v), 'rgba(148,163,184,.16)', '#cbd5e1');
  }
  const tete = (enseigne, classe, titre, droite) => '<div class="sv-l1">' + ens(enseigne, classe) + (droite || '') + '</div><div class="sv-titre">' + titre + '</div>';
  const kv = (lib, val, copie) => !val ? '' : copie
    ? '<button data-copie="' + esc(val) + '"><em>' + esc(lib) + '</em>' + esc(val) + '</button>'
    : '<span><em>' + esc(lib) + '</em>' + esc(val) + '</span>';
  const suivi = (date, tracking, transporteur) => !tracking ? '' :
    '<div class="sv-ligne">🚚 Expédié' + (date ? ' le ' + esc(dateFr(date)) : '') + (transporteur ? ' · ' + esc(transporteur) : '') + '<button data-copie="' + esc(tracking) + '">' + esc(tracking) + '</button></div>';
  const lien = (url, texte, classe) => url ? '<a' + (classe ? ' class="' + classe + '"' : '') + ' href="' + esc(url) + '" target="_blank" rel="noopener">' + texte + '</a>' : '';
  const vide = (icone, texte) => '<div class="sv-vide"><span class="ic">' + icone + '</span>' + texte + '</div>';
  const champ = (id, placeholder, valeur) => '<div class="sv-champ"><input id="' + id + '" type="search" inputmode="search" placeholder="' + esc(placeholder) + '" value="' + esc(valeur || '') + '" autocomplete="off" autocorrect="off" spellcheck="false"/></div>';
  const segment = (id, choix, actif) => '<div class="sv-seg" id="' + id + '">' + choix.map(c => '<button data-v="' + c[0] + '"' + (c[3] ? ' data-c="' + c[3] + '"' : '') + (c[0] === actif ? ' class="on"' : '') + '>' + c[1] + (c[2] != null ? '<i>' + c[2] + '</i>' : '') + '</button>').join('') + '</div>';
  let ROUGE = [];
  const cleMag = v => sansAccent(v).replace(/[^a-z0-9]+/g, ' ').trim();
  function surveille(magasin) {
    const k = cleMag(magasin); if (!k) return '';
    const r = ROUGE.find(x => { const c = cleMag(x.magasin); return c && (c === k || k.endsWith(' ' + c.replace(/^\d+\s+/, '')) || c.endsWith(' ' + k.replace(/^\d+\s+/, ''))); });
    return r ? '<div class="sv-rouge">🔴 Magasin sous surveillance' + (r.depuis ? ' depuis le ' + esc(dateFr(r.depuis)) : '') + (r.motif ? ' — ' + esc(r.motif) : '') + '</div>' : '';
  }
  const PAR_PAGE = 40;
  function liste(items, rendu, cle) {
    const montre = ETAT.montre[cle] || PAR_PAGE;
    return items.slice(0, montre).map(rendu).join('') + (items.length > montre ? '<button class="sv-encore" data-encore="' + cle + '">Afficher la suite (' + (items.length - montre) + ' de plus)</button>' : '');
  }

  // ── cartes ──
  const carteU = r => '<div class="sv-carte" style="--c:' + COUL.u + '">' +
    tete(r.enseigne || 'U', 'u', esc(r.departement_ville || '—'), decision(r.decision)) +
    '<div class="sv-ref">' + esc(r.ref_produit || '') + '</div>' + (r.piece ? '<div class="sv-txt">' + esc(r.piece) + '</div>' : '') +
    '<div class="sv-kv">' + kv('Reçu le', dateFr(r.date_reception)) + kv('Dossier', r.numero_dossier, true) + kv('FLA', r.fla, true) + kv('Accord', r.accord, true) + kv('N° Wisen', r.wisen, true) + '</div>' +
    (r.tracking ? suivi(r.date_envoi, r.tracking) : (/envoi/.test(String(r.decision)) ? '<div class="sv-ligne" style="--lb:rgba(250,204,21,.1);--lc:#fde047">⏳ Pas encore de numéro de suivi</div>' : '')) +
    (r.revers_url ? '<div class="sv-liens">' + lien(r.revers_url, 'Ouvrir sur Revers.io ↗') + '</div>' : '') + '</div>';
  const carteIts = r => '<div class="sv-carte" style="--c:' + COUL.its + '">' +
    tete('INTERSPORT', 'its', esc(r.magasin || '—'), decision(r.decision)) +
    '<div class="sv-ref">' + esc(r.reference || '') + (r.quantite && String(r.quantite) !== '1' ? ' × ' + esc(r.quantite) : '') + '</div>' + (r.pannes ? '<div class="sv-txt">' + esc(r.pannes) + '</div>' : '') +
    '<div class="sv-kv">' + kv('Demande du', r.date_reception) + kv('N° interne', r.numero, true) + kv('Accord', r.accord, true) + kv('Objet du mail', r.objet_mail) + '</div>' +
    suivi(r.date_expe, r.tracking, r.transporteur) + surveille(r.magasin) + '</div>';
  const carteRenvoi = r => '<div class="sv-carte" style="--c:' + COUL.u + '">' +
    tete(r.enseigne || 'U', 'u', esc(r.ville || '—'), r.statut === 'recu' ? pastille('Produit reçu' + (r.recu_fr ? ' le ' + r.recu_fr : ''), 'rgba(34,197,94,.16)', '#86efac') : pastille('Attend le produit', 'rgba(250,204,21,.16)', '#fde047')) +
    '<div class="sv-ref">' + esc(r.ref || '') + (r.qte && String(r.qte) !== '1' ? ' × ' + esc(r.qte) : '') + '</div>' + (r.panne ? '<div class="sv-txt">' + esc(r.panne) + '</div>' : '') +
    '<div class="sv-kv">' + kv('Demandé le', r.cree_fr) + kv('Dossier', r.cnb, true) + kv('FLA', r.fla, true) + kv('Accord', r.accord, true) + kv('Transporteur', r.transporteur) + kv('Produit', r.ddp ? 'DDP' : 'FOB') + '</div>' +
    (r.message ? '<details class="sv-plus"><summary>Message envoyé au magasin</summary><div class="sv-msg">' + esc(r.message) + '</div></details>' : '') +
    (r.revers_url ? '<div class="sv-liens">' + lien(r.revers_url, 'Ouvrir sur Revers.io ↗') + '</div>' : '') + '</div>';
  const carteItsAttente = r => '<div class="sv-carte" style="--c:' + COUL.its + '">' +
    tete('INTERSPORT', 'its', esc(r.magasin || '—'), decision(r.etat)) +
    '<div class="sv-ref">' + esc(r.reference || '') + '</div>' + (r.pannes ? '<div class="sv-txt">' + esc(r.pannes) + '</div>' : '') +
    '<div class="sv-kv">' + kv('Demande du', r.date) + kv('N° interne', r.numero, true) + kv('Reçu le', r.recu) + kv('Objet du mail', r.objet) + '</div>' +
    (r.commentaire ? '<div class="sv-msg">' + esc(r.commentaire) + '</div>' : '') + surveille(r.magasin) + '</div>';
  const TCHAT = { '1': ['Message envoyé', 'rgba(96,165,250,.16)', '#93c5fd'], '2': ['Le magasin a répondu', 'rgba(34,197,94,.16)', '#86efac'], '3': ['Discussion fermée', 'rgba(148,163,184,.16)', '#cbd5e1'] };
  const carteDemande = (r, refus) => { const t = TCHAT[String(r.tchat)]; return '<div class="sv-carte" style="--c:' + (refus ? '#ef4444' : 'var(--sv-bleu)') + '">' +
    tete(r.magasin || 'U', 'u', esc(r.ville || '—'), t ? pastille(t[0], t[1], t[2]) : pastille(refus ? 'Refus' : 'En attente', 'rgba(250,204,21,.16)', '#fde047')) +
    '<div class="sv-ref">' + esc(r.ref || '') + (r.qte && String(r.qte) !== '1' ? ' × ' + esc(r.qte) : '') + '</div>' +
    '<div class="sv-kv">' + kv(refus ? 'Refusé le' : 'Demandé le', r.date) + kv('Dossier', r.cnb, true) + kv('FLA', r.fla, true) + '</div>' +
    (r.demande ? '<details class="sv-plus"><summary>' + (refus ? 'Message de refus' : 'Question posée au magasin') + '</summary><div class="sv-msg">' + esc(r.demande) + '</div></details>' : '') +
    (r.revers_url ? '<div class="sv-liens">' + lien(r.revers_url, 'Ouvrir sur Revers.io ↗') + '</div>' : '') + '</div>'; };
  const carteMagasin = (m, its) => { const adr = [m.adresse, [m.cp, m.ville].filter(Boolean).join(' ')].filter(Boolean).join(', ');
    return '<div class="sv-carte" style="--c:' + (its ? COUL.its : COUL.u) + '">' +
    tete(its ? 'INTERSPORT' : (m.enseigne || 'U').toUpperCase(), its ? 'its' : 'u', esc(m.ville || m.nom || '—') + (m.dept ? ' <span style="color:var(--muted);font-weight:500">(' + esc(m.dept) + ')</span>' : '')) +
    (m.nom ? '<div class="sv-txt" style="color:var(--muted);font-size:12.5px">' + esc(m.nom) + '</div>' : '') +
    (adr ? '<div class="sv-txt" style="margin-top:8px">📍 ' + esc(adr) + '</div>' : '<div class="sv-txt" style="margin-top:8px;color:var(--muted)">Adresse non renseignée dans l\'annuaire</div>') +
    (its ? surveille(m.nom_sheet || m.ville) : '') +
    '<div class="sv-liens">' + (m.tel ? lien('tel:' + String(m.tel).replace(/[^\d+]/g, ''), '📞 ' + esc(m.tel), 'tel') : '') +
      (adr ? lien('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent((m.nom || '') + ' ' + adr), '🗺 Itinéraire') : '') +
      (m.email ? lien('mailto:' + m.email, '✉️ E-mail') : '') + '</div>' +
    ((m.tel || m.email) ? '<div class="sv-kv">' + kv('Copier le téléphone', m.tel, true) + kv('Copier l\'e-mail', m.email, true) + '</div>' : '') + '</div>'; };
  const carteEnvoi = x => { const its = /intersport/i.test(x.enseigne || '');
    return '<div class="sv-carte" style="--c:' + (its ? COUL.its : COUL.u) + '">' +
    tete(its ? 'INTERSPORT' : (x.enseigne || 'U'), its ? 'its' : 'u', esc(x.magasin || '—')) +
    '<div class="sv-ref">' + esc(x.ref || '') + '</div>' + (x.piece ? '<div class="sv-txt">' + esc(x.piece) + '</div>' : '') +
    '<div class="sv-kv">' + kv('Dossier', x.usv, true) + kv('FLA', x.fla, true) + kv('N° interne', x.numero, true) + '</div>' +
    suivi('', x.tracking, x.transporteur) + (x.revers_url ? '<div class="sv-liens">' + lien(x.revers_url, 'Ouvrir sur Revers.io ↗') + '</div>' : '') + '</div>'; };
  const carteConteneur = (k, q) => { const pcs = (k.produits || []).reduce((n, p) => n + (parseInt(p.qte) || 0), 0);
    const trouve = q ? (k.produits || []).filter(p => sansAccent(p.ref).includes(q)) : [];
    return '<div class="sv-carte" style="--c:#f59e0b">' +
    '<div class="sv-l1"><span class="sv-ens" style="background:rgba(245,158,11,.16);color:#fcd34d">CONTENEUR</span>' + pastille(k.date_arrivee ? 'Arrivé le ' + k.date_arrivee : 'Date inconnue', 'rgba(245,158,11,.16)', '#fcd34d') + '</div><div class="sv-titre">' + esc(k.facture || '—') + '</div>' +
    (k.op ? '<div class="sv-txt">' + esc(k.op) + '</div>' : '') +
    '<div class="sv-kv">' + kv('Gamme', k.gamme) + kv('Conteneur', k.conteneurs, true) + kv('Références SAV', (k.produits || []).length + ' · ' + pcs + ' pcs') + '</div>' +
    (trouve.length ? '<div class="sv-ligne" style="--lb:rgba(245,158,11,.12);--lc:#fcd34d">' + trouve.map(p => '<b style="font-family:var(--sv-mono)">' + esc(p.ref) + '</b> × ' + esc(p.qte)).join(' &nbsp;·&nbsp; ') + '</div>' : '') +
    (k.commentaire ? '<div class="sv-msg">' + esc(k.commentaire) + '</div>' : '') +
    ((k.produits || []).length ? '<details class="sv-plus"><summary>Voir les ' + k.produits.length + ' référence' + (k.produits.length > 1 ? 's' : '') + '</summary><div class="sv-refs">' + k.produits.map(p => '<b>' + esc(p.ref) + '</b><span>× ' + esc(p.qte) + '</span>').join('') + '</div></details>' : '') + '</div>'; };
  const HIST = { u: ['SYSTÈME U', '#ef4444'], its: ['INTERSPORT', '#a78bfa'], prepa: ['PRÉPA', '#22c55e'], expe: ['EXPÉDITION', '#60a5fa'], trm: ['CONTENEUR', '#f59e0b'], rapport: ['RAPPORT', '#94a3b8'] };

  // ── état et écrans ──
  const ETAT = { onglet: store.get('savOnglet') || 'recherche', montre: {}, seq: 0,
    rech: { univers: store.get('savUnivers') === 'its' ? 'its' : 'su', q: '', res: null, total: 0 },
    att: { quoi: store.get('savAttente') || 'renvois', q: '', d: null },
    anu: { enseigne: store.get('savEnseigne') === 'its' ? 'its' : 'u', q: '', res: null },
    env: { iso: '', q: '', d: null }, trm: { q: '', d: null }, hist: { q: '', items: null, fin: true } };
  const ONGLETS = [['recherche', '🔎 Recherche'], ['attente', '⏳ En attente'], ['annuaire', '📒 Annuaire'], ['envois', '🚚 Envois'], ['conteneurs', '📦 Conteneurs'], ['historique', '📜 Historique']];
  const corps = h => { $('#sv-corps').innerHTML = h; };
  const charge = () => corps(vide('⏳', 'Chargement…'));
  const erreur = e => { if (e.message !== 'code') corps(vide('⚠️', esc(e.message || 'Erreur') + '<br><button class="sv-encore" data-refaire="1" style="max-width:220px;margin:14px auto 0">Réessayer</button>')); };
  function nav() {
    const n = ETAT.att.d ? ETAT.att.d.renvois.length + ETAT.att.d.intersport.length + ETAT.att.d.infos.length + ETAT.att.d.refus.length : null;
    $('#sv-nav').innerHTML = ONGLETS.map(o => '<button data-o="' + o[0] + '"' + (o[0] === ETAT.onglet ? ' class="on"' : '') + '>' + o[1] + (o[0] === 'attente' && n != null ? '<i>' + n + '</i>' : '') + '</button>').join('');
    const actif = $('#sv-nav .on'); if (actif && actif.scrollIntoView) actif.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  let minuteur = null;
  const plusTard = (fn, ms) => { clearTimeout(minuteur); minuteur = setTimeout(fn, ms); };

  const ECRANS = {
    recherche: {
      outils() { const e = ETAT.rech; return segment('sv-rech-seg', [['su', 'Système U', null, 'u'], ['its', 'Intersport', null, 'its']], e.univers) + champ('sv-rech-q', e.univers === 'its' ? 'Ville, référence, n° ITS, date…' : 'Ville, USV, FLA, référence, date…', e.q); },
      brancher() {
        $('#sv-rech-seg').addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; ETAT.rech.univers = b.dataset.v; store.set('savUnivers', b.dataset.v); ETAT.rech.res = null; dessiner(); if (ETAT.rech.q.trim().length >= 2) this.chercher(); });
        $('#sv-rech-q').addEventListener('input', ev => { ETAT.rech.q = ev.target.value; plusTard(() => this.chercher(), 380); });
      },
      async chercher() {
        const e = ETAT.rech, q = e.q.trim(), moi = ++ETAT.seq;
        if (q.length < 2) { e.res = null; return this.rendre(); }
        charge();
        try { const d = await api('recherche', { q, univers: e.univers }); if (moi !== ETAT.seq) return; e.res = d.resultats || []; e.total = d.total || e.res.length; if (d.rouge) ROUGE = d.rouge; ETAT.montre.rech = PAR_PAGE; this.rendre(); }
        catch (err) { if (moi === ETAT.seq) erreur(err); }
      },
      rendre() {
        const e = ETAT.rech;
        if (!e.res) return corps(vide('🔎', 'Tape une ville, un numéro de dossier, une référence ou une date.<br>Les accents et les majuscules ne comptent pas.'));
        if (!e.res.length) return corps(vide('🤷', 'Aucun dossier pour « ' + esc(e.q.trim()) + ' » chez ' + (e.univers === 'its' ? 'Intersport' : 'Système U') + '.'));
        corps('<div class="sv-info"><span><b>' + e.total + '</b> dossier' + (e.total > 1 ? 's' : '') + ' · du plus récent au plus ancien</span>' + (e.total > e.res.length ? '<span>' + e.res.length + ' affichables</span>' : '') + '</div>' +
          liste(e.res, e.univers === 'its' ? carteIts : carteU, 'rech'));
      },
      ouvrir() { this.rendre(); }
    },
    attente: {
      outils() { const e = ETAT.att, d = e.d || {}; const n = k => d[k] ? d[k].length : null;
        return segment('sv-att-seg', [['renvois', 'Renvois U', n('renvois'), 'u'], ['intersport', 'Intersport', n('intersport'), 'its'], ['infos', 'Infos', n('infos')], ['refus', 'Refus', n('refus')]], e.quoi) + champ('sv-att-q', 'Filtrer : ville, référence, numéro…', e.q); },
      brancher() {
        $('#sv-att-seg').addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; ETAT.att.quoi = b.dataset.v; store.set('savAttente', b.dataset.v); ETAT.montre.att = PAR_PAGE; dessiner(); });
        $('#sv-att-q').addEventListener('input', ev => { ETAT.att.q = ev.target.value; this.rendre(); });
      },
      async charger() { if (!ETAT.att.d) charge(); try { const d = await api('attente'); ETAT.att.d = d; ROUGE = d.rouge || ROUGE; nav(); if (ETAT.onglet !== 'attente') return; $('#sv-outils').innerHTML = this.outils(); this.brancher(); this.rendre(); } catch (err) { if (!ETAT.att.d) erreur(err); } },
      rendre() {
        const e = ETAT.att; if (!e.d) return;
        const q = sansAccent(e.q.trim()), l = (e.d[e.quoi] || []).filter(x => contient(x, q));
        const noms = { renvois: ['renvoi U en attente', 'renvois U en attente'], intersport: ['Intersport en attente', 'Intersport en attente'], infos: ['demande d\'info en cours', 'demandes d\'info en cours'], refus: ['refus en cours', 'refus en cours'] }[e.quoi];
        if (!l.length) return corps(vide('✅', q ? 'Rien ne correspond à ce filtre.' : 'Rien en attente ici.'));
        const rendu = { renvois: carteRenvoi, intersport: carteItsAttente, infos: r => carteDemande(r, false), refus: r => carteDemande(r, true) }[e.quoi];
        corps('<div class="sv-info"><span><b>' + l.length + '</b> ' + noms[l.length > 1 ? 1 : 0] + '</span><span>au dernier relevé PC</span></div>' + liste(l, rendu, 'att'));
      },
      ouvrir() { if (ETAT.att.d) this.rendre(); else this.charger(); }
    },
    annuaire: {
      outils() { const e = ETAT.anu; return segment('sv-anu-seg', [['u', 'Magasins U', null, 'u'], ['its', 'Intersport', null, 'its']], e.enseigne) + champ('sv-anu-q', 'Ville ou code postal…', e.q); },
      brancher() {
        $('#sv-anu-seg').addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; ETAT.anu.enseigne = b.dataset.v; store.set('savEnseigne', b.dataset.v); ETAT.anu.res = null; dessiner(); if (ETAT.anu.q.trim().length >= 2) this.chercher(); });
        $('#sv-anu-q').addEventListener('input', ev => { ETAT.anu.q = ev.target.value; plusTard(() => this.chercher(), 380); });
      },
      async chercher() {
        const e = ETAT.anu, q = e.q.trim(), moi = ++ETAT.seq;
        if (q.length < 2) { e.res = null; return this.rendre(); }
        charge();
        try { const d = await api('annuaire', { q, enseigne: e.enseigne }); if (moi !== ETAT.seq) return; e.res = d.magasins || []; if (d.rouge) ROUGE = d.rouge; this.rendre(); }
        catch (err) { if (moi === ETAT.seq) erreur(err); }
      },
      rendre() {
        const e = ETAT.anu;
        if (!e.res) return corps(vide('📒', 'Tape une ville pour avoir l\'adresse et le téléphone du magasin.<br>Touche le numéro pour appeler.'));
        if (!e.res.length) return corps(vide('🤷', 'Aucun magasin trouvé pour « ' + esc(e.q.trim()) + ' ».'));
        corps('<div class="sv-info"><span><b>' + e.res.length + '</b> magasin' + (e.res.length > 1 ? 's' : '') + '</span></div>' + e.res.map(m => carteMagasin(m, e.enseigne === 'its')).join(''));
      },
      ouvrir() { this.rendre(); }
    },
    envois: {
      outils() { const e = ETAT.env, j = (e.d && e.d.jours) || [];
        return '<div class="sv-champ"><select id="sv-env-jour">' + (j.length ? j.map(x => '<option value="' + x.iso + '"' + (x.iso === e.iso ? ' selected' : '') + '>' + esc(jourLong(x.iso)) + ' — ' + x.n + ' ligne' + (x.n > 1 ? 's' : '') + '</option>').join('') : '<option>Chargement…</option>') + '</select><span class="fl">▼</span></div>' + champ('sv-env-q', 'Filtrer : ville, référence, suivi…', e.q); },
      brancher() {
        $('#sv-env-jour').addEventListener('change', ev => { ETAT.env.iso = ev.target.value; this.charger(); });
        $('#sv-env-q').addEventListener('input', ev => { ETAT.env.q = ev.target.value; this.rendre(); });
      },
      async charger() { charge(); try { const d = await api('envois', { jour: ETAT.env.iso }); ETAT.env.d = d; ETAT.env.iso = d.iso || ''; ETAT.montre.env = PAR_PAGE; $('#sv-outils').innerHTML = this.outils(); this.brancher(); this.rendre(); } catch (err) { erreur(err); } },
      rendre() {
        const e = ETAT.env; if (!e.d) return;
        const q = sansAccent(e.q.trim()), l = (e.d.lignes || []).filter(x => contient(x, q));
        if (!l.length) return corps(vide('📭', q ? 'Rien ne correspond à ce filtre.' : 'Aucun envoi enregistré ce jour-là.'));
        const its = l.filter(x => /intersport/i.test(x.enseigne || '')), u = l.filter(x => !/intersport/i.test(x.enseigne || ''));
        const colis = new Set(l.map(x => x.tracking)).size;
        corps('<div class="sv-info"><span><b>' + colis + '</b> colis · ' + l.length + ' ligne' + (l.length > 1 ? 's' : '') + '</span><span>' + u.length + ' U · ' + its.length + ' Intersport</span></div>' +
          (u.length ? '<div class="sv-groupe">Système U — ' + u.length + '</div>' + u.map(carteEnvoi).join('') : '') +
          (its.length ? '<div class="sv-groupe">Intersport — ' + its.length + '</div>' + its.map(carteEnvoi).join('') : ''));
      },
      ouvrir() { if (ETAT.env.d) this.rendre(); else this.charger(); }
    },
    conteneurs: {
      outils() { return champ('sv-trm-q', 'Référence, facture, n° de conteneur…', ETAT.trm.q); },
      brancher() { $('#sv-trm-q').addEventListener('input', ev => { ETAT.trm.q = ev.target.value; ETAT.montre.trm = PAR_PAGE; this.rendre(); }); },
      async charger() { charge(); try { const d = await api('conteneurs'); const tri = v => { const m = String(v || '').match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})/); return m ? (m[3].length === 2 ? '20' + m[3] : m[3]) + m[2].padStart(2, '0') + m[1].padStart(2, '0') : ''; };
        ETAT.trm.d = (d.conteneurs || []).sort((a, b) => tri(b.date_arrivee).localeCompare(tri(a.date_arrivee))); this.rendre(); } catch (err) { erreur(err); } },
      rendre() {
        const e = ETAT.trm; if (!e.d) return;
        const q = sansAccent(e.q.trim()).replace(/\s+/g, ''), brut = sansAccent(e.q.trim());
        const l = e.d.filter(k => !q || sansAccent([k.facture, k.conteneurs, k.op, k.gamme].join(' ')).includes(brut) || (k.produits || []).some(p => sansAccent(p.ref).replace(/\s+/g, '').includes(q) || String(p.ean || '') === q));
        if (!l.length) return corps(vide('🤷', q ? 'Aucun conteneur avec « ' + esc(e.q.trim()) + ' ».' : 'Aucun conteneur enregistré.'));
        corps('<div class="sv-info"><span><b>' + l.length + '</b> arrivage' + (l.length > 1 ? 's' : '') + ' · du plus récent au plus ancien</span></div>' + liste(l, k => carteConteneur(k, q), 'trm'));
      },
      ouvrir() { if (ETAT.trm.d) this.rendre(); else this.charger(); }
    },
    historique: {
      outils() { return champ('sv-hist-q', 'Filtrer : ville, numéro, référence…', ETAT.hist.q); },
      brancher() { $('#sv-hist-q').addEventListener('input', ev => { ETAT.hist.q = ev.target.value; plusTard(() => this.charger(false), 420); }); },
      async charger(suite) {
        const e = ETAT.hist, moi = ++ETAT.seq;
        if (!suite) { e.items = null; charge(); }
        try { const d = await api('historique', { q: e.q.trim(), avant: suite && e.items && e.items.length ? e.items[e.items.length - 1].id : 0 }); if (moi !== ETAT.seq) return;
          e.items = (suite ? e.items : []).concat(d.items || []); e.fin = !!d.fin || !(d.items || []).length; this.rendre(); }
        catch (err) { if (moi === ETAT.seq) erreur(err); }
      },
      rendre() {
        const e = ETAT.hist; if (!e.items) return;
        if (!e.items.length) return corps(vide('📜', e.q.trim() ? 'Aucune action ne correspond.' : 'Aucune action enregistrée pour l\'instant.'));
        let h = '', jour = '';
        const auj = new Date().toLocaleDateString('en-CA'), hier = new Date(Date.now() - 864e5).toLocaleDateString('en-CA');
        e.items.forEach(it => {
          if (it.jour !== jour) { jour = it.jour; h += '<div class="sv-groupe">' + (jour === auj ? 'Aujourd\'hui — ' : jour === hier ? 'Hier — ' : '') + esc(jourLong(jour)) + '</div>'; }
          const t = HIST[it.type] || [String(it.type || 'action').toUpperCase(), '#94a3b8'];
          h += '<div class="sv-hist" style="--c:' + t[1] + '"><div class="h">' + esc(it.heure || '') + '</div><div class="t"><small>' + t[0] + '</small>' + esc(it.texte || '') + '</div></div>';
        });
        corps(h + (e.fin ? '' : '<button class="sv-encore" data-plus-ancien="1">Voir plus ancien</button>'));
      },
      ouvrir() { if (ETAT.hist.items) this.rendre(); else this.charger(false); }
    }
  };

  function dessiner() {
    const ec = ECRANS[ETAT.onglet] || ECRANS.recherche;
    nav();
    $('#sv-outils').innerHTML = ec.outils();
    ec.brancher();
    ec.ouvrir();
  }
  $('#sv-nav').addEventListener('click', e => {
    const b = e.target.closest('button[data-o]'); if (!b) return;
    ETAT.onglet = b.dataset.o; store.set('savOnglet', ETAT.onglet); ETAT.seq++;
    dessiner(); window.scrollTo(0, 0);
    if (ETAT.onglet === 'attente' && ETAT.att.d) ECRANS.attente.charger();   // on rafraîchit en arrivant, la liste reste affichée pendant ce temps
  });
  $('#sv-corps').addEventListener('click', e => {
    const plus = e.target.closest('[data-encore]');
    if (plus) { ETAT.montre[plus.dataset.encore] = (ETAT.montre[plus.dataset.encore] || PAR_PAGE) + PAR_PAGE; (ECRANS[ETAT.onglet] || ECRANS.recherche).rendre(); return; }
    if (e.target.closest('[data-plus-ancien]')) { ECRANS.historique.charger(true); return; }
    if (e.target.closest('[data-refaire]')) { const ec = ECRANS[ETAT.onglet]; (ec.chercher || ec.charger).call(ec); }
  });

  let ouvert = false;
  function ouvrir() {
    $('#sv-login').hidden = true; $('#sv-app').hidden = false;
    if (!ECRANS[ETAT.onglet]) ETAT.onglet = 'recherche';
    dessiner();
    if (!ouvert) { ouvert = true; if (ETAT.onglet !== 'attente') api('attente').then(d => { ETAT.att.d = d; ROUGE = d.rouge || ROUGE; nav(); }).catch(() => {}); }
  }
  // Appelé par l'app à chaque fois qu'on arrive sur l'espace SAV
  window.savDemarrer = function () {
    if (!CODE) return sortir('');
    if (!ouvert) ouvrir();
    else if (ETAT.onglet === 'attente') ECRANS.attente.charger();
  };
  window.savDemarrer();
})();
