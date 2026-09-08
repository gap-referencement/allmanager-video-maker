/* La page de suivi d'une vidéo — vanilla, sans build.
   `/`                : la liste des vidéos suivies
   `/<kind>/<slug>`   : le brief → le loader → la relecture (brouillons, commentaires) → la finale
   L'état vient du serveur (SSE) : la page ne garde rien d'autre que ce qui est en cours de saisie. */
import {KINDS, PHASES, PHASE_LABEL, chapterAt, fmtSeconds, fmtTime, plural, slugify} from '/shared.mjs';

// ---- Petits outils --------------------------------------------------------
const el = (tag, attrs = {}, ...children) => {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value == null || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key === 'style') node.style.cssText = value;
    else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value === true ? '' : value);
  }
  for (const child of children.flat(Infinity)) {
    if (child == null || child === false) continue;
    node.append(child instanceof Node ? child : String(child));
  }
  return node;
};
/** `replaceChildren` natif n'aplatit pas les tableaux et écrit « null » — celui-ci, si. */
const fill = (node, ...children) => {
  node.replaceChildren(...children.flat(Infinity).filter((c) => c != null && c !== false));
};
const clamp01 = (n) => Math.min(1, Math.max(0, n));
const fmtSize = (bytes) => (bytes > 1e6 ? `${(bytes / 1e6).toFixed(1)} Mo` : `${Math.max(1, Math.round(bytes / 1e3))} Ko`);
const fmtInt = (n) => Number(n).toLocaleString('fr-FR');
const relTime = (iso) => {
  const seconds = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (seconds < 50) return "à l'instant";
  if (seconds < 3600) return `il y a ${Math.round(seconds / 60)} min`;
  if (seconds < 86400) return `il y a ${Math.round(seconds / 3600)} h`;
  return `le ${new Date(iso).toLocaleDateString('fr-FR')}`;
};
const clock = (iso) => new Date(iso).toLocaleTimeString('fr-FR', {hour: '2-digit', minute: '2-digit'});
const day = (iso) => new Date(iso).toLocaleDateString('fr-FR', {day: '2-digit', month: '2-digit'});
const toast = (text, kind = '') => {
  const node = el('div', {class: `toast ${kind}`, text});
  document.getElementById('toasts').append(node);
  setTimeout(() => node.remove(), 3200);
};
const request = async (url, options) => {
  const response = await fetch(url, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || response.statusText);
  return data;
};

// ---- La liste : choisir la vidéo sur laquelle travailler -------------------
const TABS = [
  {kind: null, href: '/', label: 'Toutes'},
  {kind: 'marketing', href: '/marketing', label: 'Vidéos marketing'},
  {kind: 'demo', href: '/demo', label: 'Démos produit'},
];

const home = async (only) => {
  const app = document.getElementById('app');
  const list = el('ul', {class: 'home-list'});
  const heading = TABS.find((t) => t.kind === only) ?? TABS[0];
  app.append(
    el('header', {class: 'top'}, el('div', {class: 'top-inner'},
      el('a', {class: 'brand', href: '/'}, el('img', {src: '/brand/logo-horizontal.png', alt: 'All Manager'})),
      el('div', {class: 'title'}, el('div', {class: 'kicker', text: 'Suivi des vidéos'}), el('h1', {text: heading.kind ? heading.label : 'Démos et vidéos marketing'})),
      el('nav', {class: 'switch tabs'}, TABS.map((t) => el('a', {class: t.kind === only ? 'on' : '', href: t.href, text: t.label}))))),
    el('main', {class: 'wrap'},
      el('section', {class: 'card'}, el('h2', {text: 'Sur quelle vidéo voulez-vous travailler ?'}), list),
      el('div', {class: 'how'}, 'Pour lancer une nouvelle vidéo, demandez-la à Claude Code : ', el('code', {text: '/video-marketing'}), ' pour une vidéo promotionnelle, ', el('code', {text: '/video-demo'}), ' pour une démo produit. Il vous renvoie le lien de sa page.'))
  );

  const paintList = async () => {
    const {videos} = await request('/api/videos');
    const shown = only ? videos.filter((v) => v.kind === only) : videos;
    list.replaceChildren();
    if (!shown.length) return list.append(el('li', {class: 'empty', text: 'Aucune vidéo suivie pour le moment.'}));
    const times = new Map();
    for (const v of shown) times.set(v.title, (times.get(v.title) ?? 0) + 1);
    for (const v of shown) {
      const drop = v.disposable
        ? el('button', {class: 'x', type: 'button', title: "Retirer cette vidéo — le brief n'a jamais été envoyé", text: '×', onclick: async (e) => {
            e.preventDefault();
            try {
              await request(`/api/${v.kind}/${v.slug}/tracking`, {method: 'DELETE'});
              toast('Vidéo retirée');
              paintList();
            } catch (error) { toast(error.message, 'error'); }
          }})
        : null;
      list.append(
        el('li', {}, el('a', {href: `/${v.kind}/${v.slug}`},
          el('div', {class: 'kicker', text: v.label}),
          el('h3', {text: v.title || `Nouvelle ${v.label.toLowerCase()}`}),
          el('div', {class: 'status', text: v.status}),
          el('div', {class: 'row'},
            el('span', {class: `pill ${v.phase === 'done' ? 'mint' : v.phase === 'working' ? 'sky' : ''}`, text: PHASE_LABEL[v.phase] ?? v.phase}),
            v.drafts ? el('span', {class: 'pill', text: plural(v.drafts, 'brouillon')}) : null,
            v.open ? el('span', {class: 'pill peach', text: `${v.open} à traiter`}) : null,
            v.title && times.get(v.title) > 1 ? el('small', {text: `commencée le ${day(v.createdAt)}`}) : null,
            el('small', {text: relTime(v.updatedAt)}))),
          drop)
      );
    }
  };
  await paintList();
};

const route = /^\/(demo|marketing)\/([a-z0-9-]+)\/?$/.exec(location.pathname);
if (!route) {
  const onlyKind = /^\/(demo|marketing)\/?$/.exec(location.pathname)?.[1] ?? null;
  home(onlyKind).catch((error) => toast(error.message, 'error'));
} else {
  video(route[1], route[2]);
}

// ---- Le suivi d'une vidéo ----------------------------------------------
function video(kind, slug) {
  const api = (p, options) => request(`/api/${kind}/${slug}${p}`, options);
  const post = (p, body) => api(p, {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify(body ?? {})});
  const fileUrl = (name) => `/files/${kind}/${slug}/out/${encodeURIComponent(name)}`;
  const LOCAL_BRIEF = `tracker:${kind}/${slug}:brief`;
  /** Le fichier téléchargé porte le titre, pas l'identifiant du dossier. */
  const downloadName = () => slugify(S.title || slug) || slug;

  let S = null;
  let P = null;
  let Q = [];
  let HINTS = {};
  let LABEL = '';
  let UNIT = 'chapitre';
  let shownRenders = -1;
  let shownTracks = -1;
  const ui = {editBrief: false, selected: null, stamp: {t: 0, x: null, y: null}, confirmFinal: false, editing: null, track: null};
  const dom = {};

  // -- les rendus : brouillons et finale
  const renderList = () => {
    const list = S.drafts.map((d) => ({on: d.n, label: `Brouillon ${d.n}`, render: d}));
    if (S.final) list.push({on: 'final', label: 'Finale', render: S.final});
    return list;
  };
  const selectedRender = () => renderList().find((r) => r.on === ui.selected) ?? null;
  const commentsOn = (on) => S.comments.filter((c) => c.on === on);
  const openComments = () => S.comments.filter((c) => c.status === 'open');
  const working = () => S.phase === 'working';

  // ---- Montage de la page ---------------------------------------------------
  const mount = () => {
    const app = document.getElementById('app');
    dom.steps = el('ol', {class: 'steps'}, PHASES.map((p) => el('li', {'data-step': p}, el('span', {class: 'n'}), PHASE_LABEL[p])));
    dom.conn = el('div', {class: 'conn', hidden: true, text: 'Connexion perdue — reconnexion…'});
    dom.title = el('h1');
    app.append(
      el('header', {class: 'top'}, el('div', {class: 'top-inner'},
        el('a', {class: 'btn ghost back', href: `/${kind}`, title: 'Voir les autres vidéos'}, el('span', {class: 'arrow', text: '←'}), el('span', {text: 'Voir les autres vidéos'})),
        el('a', {class: 'brand', href: '/'}, el('img', {src: '/brand/logo-horizontal.png', alt: 'All Manager'})),
        el('div', {class: 'title'}, el('div', {class: 'kicker', text: LABEL}), dom.title),
        dom.steps)),
      dom.conn
    );

    dom.banner = el('section', {class: 'card banner', hidden: true});
    dom.brief = el('section', {class: 'card', hidden: true});
    dom.form = buildForm();
    dom.brief.append(el('h2', {text: 'Le brief'}), el('p', {class: 'hint', text: 'Répondez avec vos mots ; Claude fera le reste. Les médias et les liens se déposent dans la carte juste en dessous.'}), dom.form);

    dom.stage = buildStage();
    dom.commentsCard = el('section', {class: 'card', hidden: true});
    dom.musicCard = buildMusic();
    dom.finalCard = el('section', {class: 'card final-card', hidden: true});
    dom.media = buildMedia();
    dom.journal = el('section', {class: 'card', hidden: true});

    app.append(
      el('main', {class: 'wrap'}, dom.banner, dom.stage, dom.brief, dom.commentsCard, dom.musicCard, dom.finalCard, dom.media, dom.journal)
    );
  };

  // ---- Le brief -------------------------------------------------------------
  const buildForm = () => {
    const form = el('form', {class: 'brief-form', onsubmit: submitBrief});
    for (const q of Q) {
      const field = el('div', {class: 'field'});
      field.append(el('label', {class: 'label', for: q.type === 'radio' ? null : `q-${q.key}`}, q.label, q.required ? el('span', {class: 'req', text: ' *'}) : null));
      if (q.hint) field.append(el('p', {class: 'hint', text: q.hint}));
      if (q.type === 'radio') {
        field.append(el('div', {class: 'radios'}, q.options.map((o) => {
          const input = el('input', {type: 'radio', name: q.key, value: o.value, id: `q-${q.key}-${o.value}`});
          return el('label', {class: 'radio', for: input.id}, input, el('span', {class: 'radio-body'}, el('b', {text: o.label}), o.hint ? el('small', {text: o.hint}) : null));
        })));
      } else if (q.type === 'checkbox') {
        const input = el('input', {type: 'checkbox', name: q.key, id: `q-${q.key}`});
        field.append(el('div', {class: 'radios one'}, el('label', {class: 'radio', for: input.id}, input, el('span', {class: 'radio-body'}, el('b', {text: q.box ?? 'Oui'})))));
      } else if (q.type === 'textarea') {
        field.append(el('textarea', {id: `q-${q.key}`, name: q.key, rows: q.rows ?? 4, placeholder: q.placeholder}));
      } else {
        field.append(el('input', {type: 'text', id: `q-${q.key}`, name: q.key, placeholder: q.placeholder}));
      }
      form.append(field);
    }
    dom.submitBrief = el('button', {type: 'submit', class: 'btn primary big', text: 'Envoyer à Claude'});
    dom.cancelBrief = el('button', {type: 'button', class: 'btn ghost', text: 'Annuler', hidden: true, onclick: () => { ui.editBrief = false; paint(); }});
    form.append(el('div', {class: 'actions'}, dom.submitBrief, dom.cancelBrief, el('span', {class: 'form-note', text: 'Vous pourrez le modifier plus tard.'})));
    form.addEventListener('input', () => { saveLocalBrief(); checkForm(); });
    return form;
  };
  const field = (key) => dom.form.querySelector(`[name="${CSS.escape(key)}"]`);
  const formValues = () => {
    const values = {};
    for (const q of Q) {
      if (q.type === 'radio') values[q.key] = dom.form.querySelector(`input[name="${CSS.escape(q.key)}"]:checked`)?.value ?? '';
      else if (q.type === 'checkbox') values[q.key] = Boolean(field(q.key)?.checked);
      else values[q.key] = field(q.key)?.value ?? '';
    }
    return values;
  };
  const fillForm = (values) => {
    for (const q of Q) {
      const value = values?.[q.key] ?? q.default ?? '';
      if (q.type === 'radio') {
        for (const input of dom.form.querySelectorAll(`input[name="${CSS.escape(q.key)}"]`)) input.checked = input.value === value;
      } else if (q.type === 'checkbox') {
        if (field(q.key)) field(q.key).checked = value !== false && value !== '';
      } else if (field(q.key)) {
        field(q.key).value = value;
      }
    }
    checkForm();
  };
  const saveLocalBrief = () => {
    try { localStorage.setItem(LOCAL_BRIEF, JSON.stringify(formValues())); } catch { /* sans importance */ }
  };
  const loadLocalBrief = () => {
    try { return JSON.parse(localStorage.getItem(LOCAL_BRIEF) || 'null'); } catch { return null; }
  };
  const checkForm = () => {
    const values = formValues();
    dom.submitBrief.disabled = Q.some((q) => q.required && !String(values[q.key] ?? '').trim());
  };
  let formFilledFor;
  const syncForm = () => {
    // Le formulaire se remplit une fois par version du brief ; ensuite, on ne touche plus à la saisie.
    const version = S.answeredAt ?? 'none';
    if (formFilledFor === version) return;
    formFilledFor = version;
    fillForm(S.answers ?? loadLocalBrief() ?? null);
  };
  async function submitBrief(event) {
    event.preventDefault();
    dom.submitBrief.disabled = true;
    try {
      const {slug: to} = await post('/answers', {answers: formValues()});
      try { localStorage.removeItem(LOCAL_BRIEF); } catch { /* sans importance */ }
      ui.editBrief = false;
      toast('Brief envoyé à Claude');
      if (to && to !== slug) return follow(to);
      window.scrollTo({top: 0, behavior: 'smooth'});
    } catch (error) {
      toast(error.message, 'error');
      checkForm();
    }
  }

  // ---- Les médias -----------------------------------------------------------
  const buildMedia = () => {
    const details = el('details', {class: 'card media'});
    dom.mediaCount = el('span', {class: 'count', text: '0'});
    details.append(el('summary', {}, el('h2', {text: 'Références et médias'}), dom.mediaCount));
    const body = el('div', {class: 'media-body'});
    body.append(el('p', {class: 'hint', text: HINTS.intro ?? ''}));

    const input = el('input', {type: 'file', multiple: true, hidden: true, onchange: () => { uploadAll([...input.files]); input.value = ''; }});
    const pick = el('label', {text: 'choisissez-les'});
    pick.append(input);
    dom.mediaNote = el('input', {type: 'text', placeholder: 'Une note pour Claude, facultative : « écran des commandes, onglet ARC », « logo à poser en ouverture »…'});
    const drop = el('div', {class: 'drop'},
      el('div', {class: 'lead'}, 'Déposez des fichiers ici ou ', pick, ' — captures, vidéos, PDF, logos, photos.'),
      el('div', {class: 'targets'},
        el('label', {class: 'radio'}, el('input', {type: 'radio', name: 'media-target', value: 'reference', checked: true}), el('span', {class: 'radio-body'}, el('b', {text: 'Référence'}), el('small', {text: HINTS.reference ?? 'Pour montrer à Claude — ne sera pas dans la vidéo.'}))),
        el('label', {class: 'radio'}, el('input', {type: 'radio', name: 'media-target', value: 'asset'}), el('span', {class: 'radio-body'}, el('b', {text: 'À intégrer dans la vidéo'}), el('small', {text: HINTS.asset ?? 'Logo, photo, vidéo — apparaîtra dans la vidéo.'})))),
      dom.mediaNote
    );
    dom.drop = drop;
    for (const type of ['dragenter', 'dragover']) drop.addEventListener(type, (e) => { e.preventDefault(); drop.classList.add('over'); });
    for (const type of ['dragleave', 'drop']) drop.addEventListener(type, (e) => { e.preventDefault(); drop.classList.remove('over'); });
    drop.addEventListener('drop', (e) => uploadAll([...e.dataTransfer.files]));
    body.append(drop);

    const url = el('input', {type: 'url', placeholder: 'Un lien : YouTube, Loom, Vimeo… ou une page web', required: true});
    const note = el('input', {type: 'text', placeholder: 'Note, facultative'});
    body.append(el('form', {class: 'link-form', onsubmit: async (e) => {
      e.preventDefault();
      try {
        await post('/links', {url: url.value, note: note.value});
        url.value = ''; note.value = '';
        toast('Lien ajouté');
      } catch (error) { toast(error.message, 'error'); }
    }}, url, note, el('button', {class: 'btn', type: 'submit', text: 'Ajouter le lien'})));

    dom.uploads = el('ul', {class: 'media-list', hidden: true});
    dom.mediaList = el('ul', {class: 'media-list'});
    body.append(dom.uploads, dom.mediaList);
    details.append(body);
    return details;
  };
  const mediaTarget = () => dom.drop.querySelector('input[name="media-target"]:checked')?.value ?? 'reference';
  const uploadAll = (files) => { for (const file of files) uploadFile(file); };
  const uploadFile = (file) => {
    const bar = el('div');
    const li = el('li', {}, el('div', {class: 'thumb', text: '⬆︎'}), el('div', {}, el('div', {class: 'name', text: file.name}), el('div', {class: 'upload-bar'}, bar)), el('div', {class: 'sub', text: fmtSize(file.size)}));
    dom.uploads.append(li);
    dom.uploads.hidden = false;
    const params = new URLSearchParams({name: file.name, target: mediaTarget(), note: dom.mediaNote.value});
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', `/api/${kind}/${slug}/media?${params}`);
    xhr.upload.onprogress = (e) => { if (e.lengthComputable) bar.style.width = `${Math.round((e.loaded / e.total) * 100)}%`; };
    const finish = () => { li.remove(); dom.uploads.hidden = dom.uploads.children.length === 0; };
    xhr.onload = () => {
      finish();
      if (xhr.status >= 200 && xhr.status < 300) toast(`${file.name} déposé`);
      else toast(`${file.name} : ${JSON.parse(xhr.responseText || '{}').error ?? xhr.statusText}`, 'error');
    };
    xhr.onerror = () => { finish(); toast(`${file.name} : envoi impossible`, 'error'); };
    xhr.send(file);
  };
  const iconFor = (type) => (type.startsWith('video/') ? '🎬' : type === 'application/pdf' ? '📄' : type.startsWith('audio/') ? '🎵' : '📎');
  const paintMedia = () => {
    dom.mediaCount.textContent = String(S.media.length + S.links.length);
    dom.mediaList.replaceChildren();
    for (const m of S.media) {
      const thumb = el('div', {class: 'thumb'}, m.type.startsWith('image/') ? el('img', {src: m.url, alt: ''}) : iconFor(m.type));
      dom.mediaList.append(el('li', {},
        thumb,
        el('div', {}, el('a', {class: 'name', href: m.url, target: '_blank', rel: 'noopener', text: m.name}), el('div', {class: 'sub'}, el('span', {class: `pill ${m.target === 'asset' ? 'cream' : 'sky'}`, text: m.target === 'asset' ? 'à intégrer' : 'référence'}), fmtSize(m.size), m.note ? `« ${m.note} »` : null)),
        el('div', {class: 'right'}, el('button', {class: 'x', title: 'Retirer', text: '×', onclick: () => api(`/media/${m.id}`, {method: 'DELETE'}).catch((e) => toast(e.message, 'error'))}))
      ));
    }
    for (const l of S.links) {
      const d = l.download ?? {};
      const status = d.status === 'done' ? el('span', {class: 'pill mint', text: 'vidéo téléchargée'})
        : d.status === 'downloading' ? el('span', {class: 'pill sky', text: 'téléchargement…'})
          : d.status === 'failed' ? el('span', {class: 'pill peach', title: d.error ?? '', text: 'téléchargement raté — Claude ouvrira le lien'})
            : el('span', {class: 'pill', text: 'lien'});
      dom.mediaList.append(el('li', {},
        el('div', {class: 'thumb', text: '🔗'}),
        el('div', {}, el('a', {class: 'name', href: l.url, target: '_blank', rel: 'noopener', text: l.url}), el('div', {class: 'sub'}, status, l.note ? `« ${l.note} »` : null)),
        el('div', {class: 'right'}, el('button', {class: 'x', title: 'Retirer', text: '×', onclick: () => api(`/links/${l.id}`, {method: 'DELETE'}).catch((e) => toast(e.message, 'error'))}))
      ));
    }
    if (!S.media.length && !S.links.length) dom.mediaList.append(el('li', {class: 'empty', style: 'display:block;border:0', text: 'Rien pour le moment.'}));
  };

  // ---- La scène : lecteur, repères, composeur ---------------------------------
  const controlsHeight = () => parseFloat(getComputedStyle(dom.player).getPropertyValue('--controls')) || 0;
  const frameHeight = () => dom.overlay.clientHeight + controlsHeight();
  const frameY = (clientY) => clamp01((clientY - dom.overlay.getBoundingClientRect().top) / frameHeight());
  const overlayTop = (y) => `${(y * frameHeight() * 100) / Math.max(1, dom.overlay.clientHeight)}%`;

  const buildStage = () => {
    const section = el('section', {class: 'card', hidden: true});
    dom.which = el('div', {class: 'which'});
    dom.switch = el('div', {class: 'switch'});
    dom.video = el('video', {controls: true, playsinline: true, preload: 'metadata'});
    dom.overlay = el('div', {class: 'overlay', title: 'Cliquez pour mettre en pause et poser un repère'});
    dom.player = el('div', {class: 'player'}, dom.video, dom.overlay);
    dom.stampTime = el('span', {class: 'pill navy mono', text: '⏱ 0:00,0'});
    dom.stampChapter = el('span', {class: 'chapter'});
    dom.stampMarker = el('span', {class: 'pill cream', hidden: true});
    dom.text = el('textarea', {placeholder: "Mettez en pause au bon moment, cliquez sur l'image pour poser un repère, et écrivez ce que vous voyez : « la pilule cache le tableau », « trop rapide ici », « ce n'est pas le bon libellé »…"});
    dom.addComment = el('button', {class: 'btn', type: 'button', text: 'Ajouter le commentaire', onclick: addComment});
    dom.actionsNote = el('span', {class: 'note'});
    dom.process = el('button', {class: 'btn primary big', type: 'button', onclick: processComments});
    dom.final = el('button', {class: 'btn success big', type: 'button', onclick: askFinal});
    dom.finalConfirm = el('button', {class: 'btn success big', type: 'button', hidden: true, text: 'Confirmer : lancer le rendu 4K (plusieurs minutes)', onclick: confirmFinal});
    dom.finalCancel = el('button', {class: 'btn ghost', type: 'button', hidden: true, text: 'Annuler', onclick: () => { ui.confirmFinal = false; paint(); }});
    dom.editBrief = el('button', {class: 'btn ghost', type: 'button', text: 'Modifier le brief', onclick: () => { ui.editBrief = !ui.editBrief; paint(); if (ui.editBrief) dom.brief.scrollIntoView({behavior: 'smooth'}); }});

    section.append(
      el('div', {class: 'stage-head'}, dom.which, dom.switch),
      dom.player,
      el('div', {class: 'composer'},
        el('div', {class: 'stamp'}, dom.stampTime, dom.stampChapter, dom.stampMarker, el('button', {class: 'btn ghost small', type: 'button', text: 'Prendre le temps actuel', onclick: () => { dom.video.pause(); ui.stamp = {t: dom.video.currentTime, x: null, y: null}; paintStamp(); }})),
        dom.text,
        el('div', {class: 'composer-actions'}, dom.addComment, el('span', {class: 'kbd', text: '⌘ ↵ pour envoyer'}))),
      el('div', {class: 'actions'}, dom.process, dom.final, dom.finalConfirm, dom.finalCancel, dom.editBrief, dom.actionsNote)
    );

    dom.video.addEventListener('loadedmetadata', () => {
      if (dom.video.videoWidth && dom.video.videoHeight) dom.player.style.aspectRatio = `${dom.video.videoWidth} / ${dom.video.videoHeight}`;
    });
    const restamp = () => {
      if (dom.text.value.trim()) return; // on écrit : le temps reste celui du commentaire
      ui.stamp = {t: dom.video.currentTime, x: null, y: null};
      paintStamp();
    };
    dom.video.addEventListener('pause', restamp);
    dom.video.addEventListener('seeked', restamp);
    dom.video.addEventListener('timeupdate', paintMarkers);
    dom.overlay.addEventListener('click', (e) => {
      const rect = dom.overlay.getBoundingClientRect();
      dom.video.pause();
      ui.stamp = {t: dom.video.currentTime, x: clamp01((e.clientX - rect.left) / rect.width), y: frameY(e.clientY)};
      paintStamp();
      dom.text.focus();
    });
    dom.stampMarker.addEventListener('click', () => { ui.stamp = {...ui.stamp, x: null, y: null}; paintStamp(); });
    dom.text.addEventListener('keydown', (e) => { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') addComment(); });
    return section;
  };
  const paintStamp = () => {
    const render = selectedRender()?.render;
    dom.stampTime.textContent = `⏱ ${fmtTime(ui.stamp.t)}`;
    const chapter = chapterAt(render, ui.stamp.t);
    dom.stampChapter.textContent = chapter ? `${UNIT} ${chapter.name} · +${fmtSeconds(chapter.local)}` : '';
    const has = ui.stamp.x != null;
    dom.stampMarker.hidden = !has;
    if (has) dom.stampMarker.textContent = `📍 repère ${Math.round(ui.stamp.x * 100)} % / ${Math.round(ui.stamp.y * 100)} % ×`;
    paintMarkers();
  };
  const paintMarkers = () => {
    const selected = selectedRender();
    if (!selected) return;
    const t = dom.video.currentTime;
    dom.overlay.replaceChildren();
    const near = commentsOn(selected.on).filter((c) => c.x != null && Math.abs(c.t - t) < 0.6);
    for (const c of near) {
      const index = S.comments.indexOf(c) + 1;
      dom.overlay.append(el('div', {class: 'marker', style: `left:${c.x * 100}%;top:${overlayTop(c.y)}`, title: c.text, text: String(index)}));
    }
    if (ui.stamp.x != null && Math.abs(ui.stamp.t - t) < 0.6) {
      dom.overlay.append(el('div', {class: 'marker pending', style: `left:${ui.stamp.x * 100}%;top:${overlayTop(ui.stamp.y)}`, text: '+'}));
    }
  };
  const seekTo = (t) => {
    dom.video.pause();
    dom.video.currentTime = t;
    dom.stage.scrollIntoView({behavior: 'smooth', block: 'start'});
  };
  async function addComment() {
    const text = dom.text.value.trim();
    const selected = selectedRender();
    if (!text || !selected) return;
    dom.addComment.disabled = true;
    try {
      await post('/comments', {on: selected.on, t: ui.stamp.t, x: ui.stamp.x, y: ui.stamp.y, text});
      dom.text.value = '';
      ui.stamp = {...ui.stamp, x: null, y: null};
      paintStamp();
      toast('Commentaire ajouté');
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      dom.addComment.disabled = false;
    }
  }
  async function processComments() {
    dom.process.disabled = true;
    try {
      await post('/process');
      toast('Commentaires envoyés à Claude');
      window.scrollTo({top: 0, behavior: 'smooth'});
    } catch (error) { toast(error.message, 'error'); dom.process.disabled = false; }
  }
  function askFinal() { ui.confirmFinal = true; paint(); }
  async function confirmFinal() {
    dom.finalConfirm.disabled = true;
    try {
      await post('/final');
      ui.confirmFinal = false;
      toast('Rendu final demandé');
      window.scrollTo({top: 0, behavior: 'smooth'});
    } catch (error) { toast(error.message, 'error'); dom.finalConfirm.disabled = false; }
  }

  const paintStage = () => {
    const list = renderList();
    dom.stage.hidden = list.length === 0;
    if (dom.stage.hidden) {
      dom.video.pause();
      return;
    }
    if (shownRenders !== list.length) {
      shownRenders = list.length;
      ui.selected = null;
    }
    if (!list.some((r) => r.on === ui.selected)) {
      ui.selected = S.phase === 'done' && S.final ? 'final' : list[list.length - 1].on;
    }
    const selected = selectedRender();
    const r = selected.render;
    const file = selected.on === 'final' ? (r.web ?? r.file) : r.file;
    const src = new URL(fileUrl(file), location.href).href;
    if (dom.video.src !== src) {
      dom.video.src = src;
      ui.stamp = {t: 0, x: null, y: null};
    }
    fill(dom.which, el('b', {text: selected.label}), el('span', {class: 'meta', text: [r.width && r.height ? `${r.width}×${r.height}` : null, r.duration ? fmtTime(r.duration) : null, relTime(r.at)].filter(Boolean).join(' · ')}));
    fill(dom.switch, list.length > 1 ? list.map((item) => el('button', {class: item.on === ui.selected ? 'on' : '', type: 'button', text: item.label, onclick: () => { ui.selected = item.on; paint(); }})) : null);

    const open = openComments().length;
    dom.process.textContent = open ? `Traiter ${open > 1 ? `les ${open} commentaires` : 'le commentaire'}` : 'Traiter les commentaires';
    dom.process.disabled = working() || open === 0;
    dom.process.hidden = S.phase === 'brief';
    dom.final.textContent = 'La vidéo est bonne → rendre la version finale en 4K';
    dom.final.hidden = S.phase === 'done' || ui.confirmFinal;
    dom.final.disabled = working();
    dom.finalConfirm.hidden = !ui.confirmFinal;
    dom.finalConfirm.disabled = false;
    dom.finalCancel.hidden = !ui.confirmFinal;
    dom.editBrief.hidden = working();
    dom.editBrief.textContent = ui.editBrief ? 'Fermer le brief' : 'Modifier le brief';
    dom.actionsNote.textContent = working()
      ? 'Claude travaille — ce que vous ajoutez maintenant partira avec le prochain traitement.'
      : S.phase === 'done' && open
        ? 'Des retouches sur la finale : Claude les traitera puis rendra un nouveau brouillon.'
        : '';
    paintStamp();
  };

  // ---- La musique -----------------------------------------------------------
  // Composée pour la vidéo, sur son montage : on l'écoute ici, et si elle ne va pas, on
  // dit pourquoi — Claude la refait et rend un nouveau brouillon. Les nœuds sont montés
  // une fois pour toutes : un repaint ne doit ni couper la lecture ni effacer la saisie.
  const musicUrl = (name) => `/files/${kind}/${slug}/public/music/${encodeURIComponent(name)}`;
  const musicTracks = () => S.music?.tracks ?? [];
  const buildMusic = () => {
    const section = el('section', {class: 'card music-card', hidden: true});
    dom.musicCount = el('span', {class: 'count'});
    dom.musicPlayer = el('audio', {controls: true, preload: 'metadata'});
    dom.musicList = el('ul', {class: 'music-list'});
    dom.musicText = el('textarea', {rows: 2, placeholder: 'Ce qui ne va pas : « trop rapide au début », « trop présente quand on lit », « plus chaleureux »…'});
    dom.musicAsk = el('button', {class: 'btn', type: 'button', text: 'Demander une autre musique', onclick: askMusic});
    dom.musicNote = el('span', {class: 'note'});
    section.append(
      el('h2', {}, 'La musique', dom.musicCount),
      el('p', {class: 'hint', text: 'Elle est composée pour cette vidéo : elle épouse son rythme et s’éteint avec elle. Une autre musique demande un nouveau brouillon.'}),
      dom.musicPlayer,
      dom.musicList,
      dom.musicText,
      el('div', {class: 'actions'}, dom.musicAsk, dom.musicNote)
    );
    return section;
  };
  async function askMusic() {
    dom.musicAsk.disabled = true;
    try {
      await post('/music', {text: dom.musicText.value.trim()});
      dom.musicText.value = '';
      toast('Nouvelle musique demandée');
      window.scrollTo({top: 0, behavior: 'smooth'});
    } catch (error) {
      toast(error.message, 'error');
      dom.musicAsk.disabled = false;
    }
  }
  const paintMusic = () => {
    const wanted = S.answers ? S.answers.music !== false : true;
    dom.musicCard.hidden = !wanted || S.drafts.length === 0;
    if (dom.musicCard.hidden) return;
    const tracks = musicTracks();
    const current = tracks[tracks.length - 1] ?? null;
    // Une musique vient d'être composée : c'est elle qu'on écoute, pas celle qu'on comparait.
    if (shownTracks !== tracks.length) {
      shownTracks = tracks.length;
      ui.track = null;
    }
    if (ui.track && !tracks.some((t) => t.name === ui.track)) ui.track = null;
    dom.musicCount.textContent = current ? `musique ${current.n}` : 'pas encore composée';
    dom.musicCount.className = `count ${current ? 'ok' : ''}`;
    dom.musicPlayer.hidden = !current;
    if (current) {
      const src = new URL(musicUrl(ui.track ?? current.name), location.href).href;
      if (dom.musicPlayer.src !== src) dom.musicPlayer.src = src;
    }
    // Ce que le rendu qu'on regarde joue vraiment : la dernière composée ne l'est qu'au prochain brouillon.
    const playing = selectedRender()?.render?.music ?? null;
    const role = (t) => (t.name === playing ? `dans ${(selectedRender()?.label ?? '').toLowerCase()}` : t.n === current.n ? 'la dernière composée' : 'précédente');
    fill(dom.musicList, tracks.length > 1
      ? [...tracks].reverse().map((t) => el('li', {},
          el('button', {class: (ui.track ?? current.name) === t.name ? 'on' : '', type: 'button', text: `Musique ${t.n}`, onclick: () => { ui.track = t.name; paintMusic(); dom.musicPlayer.play().catch(() => {}); }}),
          el('small', {text: [role(t), t.note ? `« ${t.note} »` : null, relTime(t.at)].filter(Boolean).join(' · ')})))
      : null);
    dom.musicAsk.disabled = working();
    dom.musicNote.textContent = working()
      ? 'Claude travaille — votre demande partira avec le prochain traitement.'
      : current
        ? ''
        : 'Elle arrivera avec le prochain brouillon ; dites dès maintenant ce que vous voulez entendre.';
  };

  // ---- Les commentaires -----------------------------------------------------
  const typingHere = () => dom.commentsCard.contains(document.activeElement) && document.activeElement.tagName === 'TEXTAREA';
  const paintComments = () => {
    const list = renderList();
    dom.commentsCard.hidden = list.length === 0;
    if (!list.length || (ui.editing && typingHere())) return;
    const open = openComments().length;
    fill(dom.commentsCard, el('h2', {}, 'Commentaires', el('span', {class: `count ${open ? (working() ? '' : 'warn') : S.comments.length ? 'ok' : ''}`, text: open ? (working() ? `${open} en cours de traitement` : `${open} à traiter`) : S.comments.length ? 'tout est traité' : '0'})));
    if (!S.comments.length) {
      dom.commentsCard.append(el('p', {class: 'empty', text: "Aucun commentaire. Mettez la vidéo en pause là où quelque chose vous gêne, et dites-le avec vos mots."}));
      return;
    }
    const ul = el('ul', {class: 'comments'});
    for (const item of [...list].reverse()) {
      const comments = commentsOn(item.on);
      if (!comments.length) continue;
      ul.append(el('li', {class: 'group', text: item.label}));
      for (const c of comments) ul.append(paintComment(c, item));
    }
    dom.commentsCard.append(ul);
  };
  const paintComment = (c, item) => {
    const index = S.comments.indexOf(c) + 1;
    const chapter = chapterAt(item.render, c.t);
    const li = el('li', {class: `comment ${c.status}${item.on === ui.selected ? ' selected' : ''}`});
    li.append(el('div', {class: 'when'},
      el('button', {type: 'button', text: fmtTime(c.t), title: 'Aller à cet instant', onclick: () => { if (ui.selected !== item.on) { ui.selected = item.on; paint(); } seekTo(c.t); }}),
      chapter ? el('small', {text: `${chapter.name} +${fmtSeconds(chapter.local)}`}) : null));
    const body = el('div', {class: 'body'});
    if (ui.editing?.id === c.id) {
      const area = el('textarea', {rows: 3, oninput: (e) => { ui.editing.text = e.target.value; }});
      area.value = ui.editing.text;
      body.append(area, el('div', {class: 'actions', style: 'margin-top:0'},
        el('button', {class: 'btn small primary', type: 'button', text: 'Enregistrer', onclick: async () => {
          const text = ui.editing.text;
          try {
            await api(`/comments/${c.id}`, {method: 'PATCH', headers: {'content-type': 'application/json'}, body: JSON.stringify({text})});
            ui.editing = null;
            paint();
          } catch (e) { toast(e.message, 'error'); }
        }}),
        el('button', {class: 'btn small ghost', type: 'button', text: 'Annuler', onclick: () => { ui.editing = null; paint(); }})));
    } else {
      body.append(el('div', {class: 'text'}, c.x != null ? el('span', {class: 'dot', title: `repère ${Math.round(c.x * 100)} % / ${Math.round(c.y * 100)} %`}) : null, c.x != null ? ' ' : '', `${index}. ${c.text}`));
      if (c.reply) body.append(el('div', {class: 'reply'}, el('b', {text: 'Claude — '}), c.reply));
    }
    li.append(body);
    const tools = el('div', {class: 'tools'});
    if (c.status === 'open' && working()) {
      // Parti chez Claude : on ne le retouche plus.
      tools.append(el('span', {class: 'pill sky', text: 'en cours de traitement'}));
    } else if (c.status === 'open') {
      tools.append(el('span', {class: 'pill peach', text: 'à traiter'}));
      if (ui.editing?.id !== c.id) {
        tools.append(el('button', {type: 'button', text: 'modifier', onclick: () => { ui.editing = {id: c.id, text: c.text}; paint(); }}));
        tools.append(el('button', {type: 'button', text: 'retirer', onclick: () => api(`/comments/${c.id}`, {method: 'DELETE'}).catch((e) => toast(e.message, 'error'))}));
      }
    } else {
      tools.append(el('span', {class: 'pill mint', text: 'traité'}));
    }
    li.append(tools);
    return li;
  };

  // ---- La finale ------------------------------------------------------------
  const paintFinal = () => {
    dom.finalCard.hidden = !S.final;
    if (dom.finalCard.hidden) return;
    const f = S.final;
    const repoPath = `${KINDS[kind].dir}/videos/${slug}/out/${f.web ?? f.file}`;
    const qaOpen = dom.finalCard.querySelector('details')?.open || null;
    fill(dom.finalCard,
      el('h2', {}, 'La vidéo finale', el('span', {class: `count ${f.qa == null ? '' : f.qa.ok ? 'ok' : 'warn'}`, text: f.qa == null ? 'rendue précédemment' : f.qa.ok ? 'contrôle qualité passé' : 'contrôle qualité refusé'})),
      el('p', {class: 'hint', text: [f.width && f.height ? `${f.width}×${f.height}` : null, f.duration ? fmtTime(f.duration) : null, f.scale === 2 ? '4K' : null, `rendue ${relTime(f.at)}`].filter(Boolean).join(' · ')}),
      el('div', {class: 'path', text: repoPath}),
      el('div', {class: 'actions'},
        el('button', {class: 'btn', type: 'button', text: 'Copier le chemin', onclick: () => navigator.clipboard?.writeText(repoPath).then(() => toast('Chemin copié'))}),
        el('a', {class: 'btn', href: fileUrl(f.web ?? f.file), download: `${downloadName()}.mp4`, text: 'Télécharger'}),
        S.phase === 'done' ? el('button', {class: 'btn ghost', type: 'button', text: 'Encore des retouches', onclick: () => post('/reopen').catch((e) => toast(e.message, 'error'))}) : null),
      f.qa?.output ? el('details', {class: 'journal', open: qaOpen}, el('summary', {text: 'Le rapport du contrôle qualité'}), el('div', {class: 'qa', text: f.qa.output})) : null
    );
  };

  // ---- Le loader et le journal ---------------------------------------------
  const paintBanner = () => {
    dom.banner.hidden = !working();
    if (dom.banner.hidden) return;
    const last = S.journal[S.journal.length - 1];
    fill(dom.banner,
      el('div', {class: 'banner-row'}, el('div', {class: 'spinner'}), el('div', {}, el('div', {class: 'status', text: S.status}), el('div', {class: 'since', 'data-since': last?.at ?? S.updatedAt, text: relTime(last?.at ?? S.updatedAt)}))),
      P?.total ? el('div', {class: 'progress'}, el('div', {class: 'bar', style: `width:${Math.min(100, Math.round((P.done / P.total) * 100))}%`})) : null,
      P?.total ? el('div', {class: 'progress-text', text: `${P.stage === 'encode' ? 'Encodage' : 'Rendu'} ${fmtInt(P.done)} / ${fmtInt(P.total)} images${P.remaining ? ` · reste ${P.remaining}` : ''}`}) : null
    );
  };
  const paintJournal = () => {
    dom.journal.hidden = S.journal.length === 0;
    if (!S.journal.length) return;
    const details = el('details', {class: 'journal', open: dom.journal.querySelector('details')?.open || null});
    details.append(el('summary', {text: `Journal — ${plural(S.journal.length, 'étape')}`}));
    details.append(el('ul', {}, [...S.journal].reverse().slice(0, 30).map((j) => el('li', {}, el('time', {text: clock(j.at)}), j.text))));
    fill(dom.journal, details);
  };

  // ---- Le rendu de la page --------------------------------------------------
  const paintSteps = () => {
    const index = PHASES.indexOf(S.phase);
    for (const li of dom.steps.children) {
      const step = li.dataset.step;
      const i = PHASES.indexOf(step);
      const passed = i < index || (step === 'review' && working() && S.drafts.length > 0);
      li.classList.toggle('current', step === S.phase);
      li.classList.toggle('done', passed);
      li.querySelector('.n').textContent = passed ? '✓' : String(i + 1);
    }
  };
  const paint = () => {
    // Le dossier est un identifiant technique : on montre le titre, et à défaut ce qu'on fait.
    const name = S.title || `Nouvelle ${LABEL.toLowerCase()}`;
    dom.title.textContent = name;
    dom.title.title = name;
    document.title = `${name} — ${S.status} · All Manager`;
    paintSteps();
    paintBanner();
    const showBrief = S.phase === 'brief' || ui.editBrief;
    dom.brief.hidden = !showBrief;
    dom.cancelBrief.hidden = S.phase === 'brief';
    dom.submitBrief.textContent = S.answeredAt ? 'Renvoyer le brief à Claude' : 'Envoyer à Claude';
    if (showBrief) syncForm();
    paintStage();
    paintComments();
    paintMusic();
    paintFinal();
    paintMedia();
    if (S.phase === 'brief' && !dom.media.dataset.touched) dom.media.open = true;
    paintJournal();
  };

  const follow = (to) => location.replace(`/${kind}/${to}`);

  const boot = async () => {
    const data = await api('/state');
    if (data.moved) return follow(data.moved);
    S = data.state; P = data.progress; Q = data.questions; HINTS = data.mediaHints; LABEL = data.label; UNIT = data.unit;
    mount();
    dom.media.addEventListener('toggle', () => { dom.media.dataset.touched = '1'; });
    paint();
    const stream = new EventSource(`/api/${kind}/${slug}/stream`);
    stream.addEventListener('state', (e) => { S = JSON.parse(e.data); paint(); });
    stream.addEventListener('progress', (e) => { P = JSON.parse(e.data); paintBanner(); });
    stream.addEventListener('moved', (e) => { stream.close(); follow(JSON.parse(e.data).slug); });
    stream.onopen = () => { dom.conn.hidden = true; };
    stream.onerror = () => { dom.conn.hidden = false; };
    setInterval(() => {
      for (const node of document.querySelectorAll('[data-since]')) node.textContent = relTime(node.dataset.since);
    }, 30_000);
  };
  boot().catch((error) => {
    document.getElementById('app').append(el('main', {class: 'wrap'}, el('section', {class: 'card'}, el('h2', {text: 'Pas de suivi ici'}), el('p', {text: error.message}), el('p', {}, el('a', {href: '/', text: '← toutes les vidéos'})))));
  });
}
