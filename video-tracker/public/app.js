/* La page de suivi d'une vidéo — vanilla, sans build.
   `/`                : la liste des vidéos suivies
   `/<kind>/<slug>`   : le brief → le loader → la relecture (brouillons, commentaires) → la finale
   L'état vient du serveur (SSE) : la page ne garde rien d'autre que ce qui est en cours de saisie. */
import {
  CHANNELS,
  IMAGE_FORMATS,
  KINDS,
  KIND_KEYS,
  PHASES,
  PHASE_LABEL,
  channelsOf,
  chapterAt,
  fmtSeconds,
  fmtTime,
  hasMusic,
  hasVoice,
  imageFormatsOf,
  isBlankAnswer,
  itemsOf,
  plural,
  publicationCountOf,
  slugify,
} from '/shared.mjs';

/**
 * Les sections de la page, dans l'ordre du sommaire — la musique ou la voix off selon le
 * genre de la vidéo. Chacune tient dans une colonne
 * de droite ; le sommaire dit son état sans qu'on ait à l'ouvrir, et la section courante
 * reste dans l'adresse (`#images`) pour survivre à un rechargement.
 */
const SECTIONS = [
  {key: 'video', label: 'La vidéo'},
  {key: 'musique', label: 'La musique'},
  {key: 'voix', label: 'La voix off'},
  {key: 'images', label: 'Les images'},
  {key: 'publications', label: 'Les publications'},
  {key: 'brief', label: 'Le brief'},
  {key: 'journal', label: 'Le journal'},
];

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
  {kind: 'formation', href: '/formation', label: 'Vidéos de formation'},
];

const home = async (only) => {
  const app = document.getElementById('app');
  const list = el('ul', {class: 'home-list'});
  const heading = TABS.find((t) => t.kind === only) ?? TABS[0];
  app.append(
    el('header', {class: 'top'}, el('div', {class: 'top-inner'},
      el('a', {class: 'brand', href: '/'}, el('img', {src: '/brand/logo-horizontal.png', alt: 'All Manager'})),
      el('div', {class: 'title'}, el('div', {class: 'kicker', text: 'Suivi des vidéos'}), el('h1', {text: heading.kind ? heading.label : 'Démos, vidéos marketing et formations'})),
      el('nav', {class: 'switch tabs'}, TABS.map((t) => el('a', {class: t.kind === only ? 'on' : '', href: t.href, text: t.label}))))),
    el('main', {class: 'wrap'},
      el('section', {class: 'card'}, el('h2', {text: 'Sur quelle vidéo voulez-vous travailler ?'}), list),
      el('div', {class: 'how'}, 'Pour lancer une nouvelle vidéo, demandez-la à Claude Code : ', el('code', {text: '/video-marketing'}), ' pour une vidéo promotionnelle, ', el('code', {text: '/video-formation'}), ' pour une vidéo de formation, ', el('code', {text: '/video-demo'}), ' pour une démo produit. Il vous renvoie le lien de sa page.'))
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

const KIND_PATTERN = KIND_KEYS.join('|');
const route = new RegExp(`^/(${KIND_PATTERN})/([a-z0-9-]+)/?$`).exec(location.pathname);
if (!route) {
  const onlyKind = new RegExp(`^/(${KIND_PATTERN})/?$`).exec(location.pathname)?.[1] ?? null;
  home(onlyKind).catch((error) => toast(error.message, 'error'));
} else {
  video(route[1], route[2]);
}

// ---- Le suivi d'une vidéo ----------------------------------------------
function video(kind, slug) {
  const api = (p, options) => request(`/api/${kind}/${slug}${p}`, options);
  const post = (p, body) => api(p, {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify(body ?? {})});
  const fileUrl = (name) => `/files/${kind}/${slug}/out/${encodeURIComponent(name)}`;
  const socialUrl = (name) => `/files/${kind}/${slug}/public/social/${encodeURIComponent(name)}`;
  /** Ce que ce genre de vidéo porte : ses formats d'images, ses réseaux, et la musique ou la voix. */
  const FORMATS = imageFormatsOf(kind);
  const CHANS = channelsOf(kind);
  const RAIL = SECTIONS.filter((s) => (s.key !== 'musique' || hasMusic(kind)) && (s.key !== 'voix' || hasVoice(kind)));
  const RAIL_KEYS = RAIL.map((s) => s.key);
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
  const ui = {
    section: null,
    editBrief: false,
    selected: null,
    stamp: {t: 0, x: null, y: null},
    confirmFinal: false,
    editing: null,
    track: null,
    imageFormat: FORMATS[0],
    imageSet: null,
    channel: CHANS[0],
  };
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
    dom.answers = el('div', {class: 'answers'});
    dom.editAnswers = el('button', {class: 'btn', type: 'button', text: 'Modifier les réponses', onclick: () => { ui.editBrief = true; paint(); }});
    dom.answersNote = el('span', {class: 'note'});
    dom.answered = el('div', {hidden: true}, dom.answers, el('div', {class: 'actions'}, dom.editAnswers, dom.answersNote));
    dom.briefHint = el('p', {class: 'hint', text: 'Répondez avec vos mots ; Claude fera le reste. Les médias et les liens se déposent dans la carte juste en dessous.'});
    dom.brief.append(el('h2', {text: 'Le brief'}), dom.briefHint, dom.form, dom.answered);

    dom.stage = buildStage();
    dom.commentsCard = el('section', {class: 'card', hidden: true});
    dom.musicCard = buildMusic();
    dom.voiceCard = buildVoice();
    dom.imagesCard = buildImages();
    dom.publicationsCard = buildPublications();
    dom.finalCard = el('section', {class: 'card final-card', hidden: true});
    dom.media = buildMedia();
    dom.journal = el('section', {class: 'card', hidden: true});

    dom.rail = el('nav', {class: 'rail'});
    dom.sections = el('div', {class: 'sections'},
      dom.stage, dom.commentsCard, dom.finalCard, dom.musicCard, dom.voiceCard, dom.imagesCard, dom.publicationsCard, dom.brief, dom.media, dom.journal);
    app.append(el('main', {class: 'wrap'}, dom.banner, el('div', {class: 'two'}, dom.rail, dom.sections)));
  };

  // ---- Le sommaire ----------------------------------------------------------
  /** Ce que chaque section porte, dit en toutes lettres : on ne l'ouvre que si on veut. */
  const sectionState = (key) => {
    switch (key) {
      case 'video': {
        if (S.final) return {sub: `Finale ${S.final.scale === 2 ? '4K' : 'rendue'}${S.final.qa?.ok ? ' · contrôle passé' : ''}`};
        const draft = S.drafts[S.drafts.length - 1];
        if (!draft) return {sub: 'pas encore de brouillon', off: true};
        const open = openComments().length;
        return {sub: `Brouillon ${draft.n}${open ? ` · ${plural(open, 'commentaire')}` : ''}`};
      }
      case 'musique': {
        if (!hasMusic(kind) || (S.answers && S.answers.music === false)) return {sub: "le brief n'en veut pas", off: true};
        const track = musicTracks()[musicTracks().length - 1];
        return track ? {sub: `Musique ${track.n}`} : {sub: 'pas encore composée', off: true};
      }
      case 'voix': {
        const voice = S.voice;
        if (!voice) return {sub: 'pas encore générée', off: true};
        return {sub: voice.estimated ? `${voice.name} · ${plural(voice.estimated, 'phrase')} à générer` : `${voice.name} · ${plural(voice.segments, 'phrase')}`};
      }
      case 'images': {
        const set = latestImages();
        if (!set) return {sub: 'avec le premier brouillon', off: true};
        return {sub: `${plural(set.items.length, 'proposition')} · ${plural(set.items.length * FORMATS.length, 'fichier')}`};
      }
      case 'publications': {
        const set = latestPublications();
        if (!set) return {sub: 'à la finale', off: true};
        return {sub: CHANS.map((c) => `${(set[c] ?? []).length} ${CHANNELS[c].label}`).join(' · ')};
      }
      case 'brief': {
        if (!S.answers) return {sub: 'à remplir'};
        const media = S.media.length + S.links.length;
        return {sub: `${plural(Q.filter((q) => !isBlankAnswer(q, S.answers[q.key])).length, 'réponse')}${media ? ` · ${plural(media, 'média')}` : ''}`};
      }
      default:
        return {sub: plural(S.journal.length, 'étape'), off: true};
    }
  };

  /** La section ouverte : celle qu'on a choisie, sinon le brief tant qu'il n'est pas envoyé. */
  const currentSection = () => {
    if (ui.section && RAIL_KEYS.includes(ui.section)) return ui.section;
    return S.phase === 'brief' ? 'brief' : 'video';
  };

  const goTo = (key) => {
    ui.section = key;
    history.replaceState(null, '', `#${key}`);
    paint();
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const paintRail = () => {
    const current = currentSection();
    fill(dom.rail, RAIL.map(({key, label}) => {
      const {sub, off} = sectionState(key);
      return el('button', {
        class: `item${key === current ? ' on' : off ? ' off' : ''}`,
        type: 'button',
        'aria-current': key === current ? 'true' : null,
        onclick: () => goTo(key),
      }, el('b', {text: label}), el('small', {text: sub}));
    }));
  };

  /**
   * Une section = les cartes qu'elle porte ; les autres restent montées, mais cachées.
   * Les médias sont dans deux sections : avec le brief, parce qu'ils en font partie, et
   * avec la vidéo, parce que c'est en la regardant qu'on se rappelle en avoir oublié un.
   */
  const SECTION_CARDS = () => ({
    video: [dom.stage, dom.commentsCard, dom.finalCard, dom.media],
    musique: [dom.musicCard],
    voix: [dom.voiceCard],
    images: [dom.imagesCard],
    publications: [dom.publicationsCard],
    brief: [dom.brief, dom.media],
    journal: [dom.journal],
  });

  const paintSections = () => {
    const cards = SECTION_CARDS();
    const here = new Set(cards[currentSection()]);
    for (const card of new Set(Object.values(cards).flat())) card.classList.toggle('away', !here.has(card));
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
      } else if (q.type === 'items') {
        const rows = el('ol', {class: 'items', 'data-items': q.key});
        const add = el('button', {type: 'button', class: 'btn ghost', text: `+ ${q.item?.add ?? 'Ajouter une ligne'}`, onclick: () => { rows.append(itemRow(q)); checkForm(); rows.lastChild.querySelector('input').focus(); }});
        field.append(rows, add);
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
  /** Une ligne d'une liste : un nom, une description, et de quoi la retirer. */
  const itemRow = (q, value = {}) => {
    const row = el('li', {class: 'item-row'});
    const name = el('input', {type: 'text', 'data-part': 'name', 'aria-label': q.item?.name, placeholder: q.item?.namePlaceholder ?? q.item?.name});
    const description = el('textarea', {'data-part': 'description', rows: 2, 'aria-label': q.item?.description, placeholder: q.item?.descriptionPlaceholder ?? q.item?.description});
    name.value = value.name ?? '';
    description.value = value.description ?? '';
    const drop = el('button', {type: 'button', class: 'x', title: 'Retirer cette ligne', text: '×', onclick: () => {
      const list = row.parentNode;
      row.remove();
      if (!list.children.length) list.append(itemRow(q));
      saveLocalBrief();
      checkForm();
    }});
    row.append(el('div', {class: 'item-line'}, el('div', {class: 'item-fields'}, name, description), drop));
    return row;
  };
  const itemsList = (key) => dom.form.querySelector(`[data-items="${CSS.escape(key)}"]`);
  const itemValues = (key) => [...(itemsList(key)?.children ?? [])].map((row) => ({
    name: row.querySelector('[data-part="name"]').value,
    description: row.querySelector('[data-part="description"]').value,
  }));
  const field = (key) => dom.form.querySelector(`[name="${CSS.escape(key)}"]`);
  const formValues = () => {
    const values = {};
    for (const q of Q) {
      if (q.type === 'radio') values[q.key] = dom.form.querySelector(`input[name="${CSS.escape(q.key)}"]:checked`)?.value ?? '';
      else if (q.type === 'checkbox') values[q.key] = Boolean(field(q.key)?.checked);
      else if (q.type === 'items') values[q.key] = itemValues(q.key);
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
      } else if (q.type === 'items') {
        // Toujours une ligne vide au bout : on voit où écrire la suivante.
        const rows = Array.isArray(value) && value.length ? value : [{}];
        fill(itemsList(q.key), rows.map((row) => itemRow(q, row)));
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
    dom.submitBrief.disabled = Q.some((q) => q.required && isBlankAnswer(q, values[q.key]));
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
      // Le brief parti, la page repart sur sa section par défaut : la vidéo qui se fabrique.
      ui.section = null;
      history.replaceState(null, '', location.pathname);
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
    dom.mediaLate = el('p', {class: 'hint', hidden: true});
    body.append(el('p', {class: 'hint', text: HINTS.intro ?? ''}), dom.mediaLate);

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
    // Un oubli se rattrape : déposé après le premier brouillon, il part quand même à Claude.
    dom.mediaLate.hidden = S.phase === 'brief';
    dom.mediaLate.textContent =
      "Vous pouvez encore en déposer : Claude est prévenu tout de suite, et le prendra au prochain brouillon. Dites dans un commentaire ce qu'il doit en faire.";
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
    dom.finalConfirm = el('button', {class: 'btn success big', type: 'button', hidden: true, text: 'Confirmer : le rendu 4K et les publications (plusieurs minutes)', onclick: confirmFinal});
    dom.finalCancel = el('button', {class: 'btn ghost', type: 'button', hidden: true, text: 'Annuler', onclick: () => { ui.confirmFinal = false; paint(); }});

    section.append(
      el('div', {class: 'stage-head'}, dom.which, dom.switch),
      dom.player,
      el('div', {class: 'composer'},
        el('div', {class: 'stamp'}, dom.stampTime, dom.stampChapter, dom.stampMarker, el('button', {class: 'btn ghost small', type: 'button', text: 'Prendre le temps actuel', onclick: () => { dom.video.pause(); ui.stamp = {t: dom.video.currentTime, x: null, y: null}; paintStamp(); }})),
        dom.text,
        el('div', {class: 'composer-actions'}, dom.addComment, el('span', {class: 'kbd', text: '⌘ ↵ pour envoyer'}))),
      el('div', {class: 'actions'}, dom.process, dom.final, dom.finalConfirm, dom.finalCancel, dom.actionsNote)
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
  /** Une réponse telle qu'elle se lit : le libellé de l'option, pas sa valeur. */
  const answerLabel = (q, value) => {
    if (value == null || isBlankAnswer(q, value)) return '';
    if (q.type === 'items') return itemsOf(value).map((item, i) => `${i + 1}. ${item.name}${item.description ? ` — ${item.description}` : ''}`).join('\n');
    if (q.type === 'radio') return q.options.find((o) => o.value === value)?.label ?? String(value);
    if (q.type === 'checkbox') return value === false ? 'non' : (q.box ?? 'oui');
    return String(value).trim();
  };

  const paintBrief = () => {
    dom.brief.hidden = false;
    // Sans réponses — un brief jamais envoyé, une vidéo reprise depuis son dossier — la
    // section montre le formulaire : il n'y a rien d'autre à y lire.
    const editing = !S.answers || S.phase === 'brief' || ui.editBrief;
    dom.form.hidden = !editing;
    dom.briefHint.hidden = !editing;
    dom.answered.hidden = editing;
    dom.cancelBrief.hidden = !S.answers;
    dom.submitBrief.textContent = S.answeredAt ? 'Renvoyer le brief à Claude' : 'Envoyer à Claude';
    if (editing) syncForm();
    if (!S.answers) return;
    fill(dom.answers, Q.map((q) => {
      const label = answerLabel(q, S.answers[q.key]);
      return label ? el('div', {class: 'answer'}, el('div', {class: 'label', text: q.label}), el('div', {class: 'value', text: label})) : null;
    }));
    dom.editAnswers.disabled = working();
    dom.answersNote.textContent = working()
      ? 'Claude travaille — attendez le brouillon pour le modifier.'
      : S.answeredAt
        ? `Envoyé ${relTime(S.answeredAt)}. Le modifier relance une fabrication.`
        : '';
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
    dom.actionsNote.textContent = working()
      ? 'Claude travaille — ce que vous ajoutez maintenant partira avec le prochain traitement.'
      : ui.confirmFinal
        ? `Claude rend la vidéo en 4K, la contrôle, puis écrit ${CHANS.map((c) => `${plural(publicationCountOf(kind), CHANNELS[c].unit)} ${CHANNELS[c].label}`).join(' et ')}. Les images, elles, sont déjà faites.`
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
    const wanted = hasMusic(kind) && (S.answers ? S.answers.music !== false : true);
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

  // ---- La voix off -----------------------------------------------------------
  // Le texte que la voix dit, phrase par phrase, avec de quoi l'écouter. Il n'y a rien à
  // saisir ici : une phrase à changer se dit en commentaire sur la vidéo, à l'endroit où
  // on l'entend — Claude ne régénère que celle-là.
  const voiceUrl = (name) => `/files/${kind}/${slug}/public/voice/${encodeURIComponent(name)}`;
  const buildVoice = () => {
    const section = el('section', {class: 'card voice-card', hidden: true});
    dom.voiceCount = el('span', {class: 'count'});
    dom.voiceEmpty = el('p', {class: 'empty'});
    dom.voiceList = el('ol', {class: 'voice-list'});
    section.append(
      el('h2', {}, 'La voix off', dom.voiceCount),
      el('p', {class: 'hint', text: 'Ce que dit la voix, phrase par phrase. Les sous-titres en sont tirés. Pour changer une phrase, mettez la vidéo en pause là où vous l’entendez et écrivez ce qu’il faut dire à la place.'}),
      dom.voiceEmpty,
      dom.voiceList
    );
    return section;
  };
  let shownVoice = '';
  const paintVoice = () => {
    dom.voiceCard.hidden = !hasVoice(kind);
    if (dom.voiceCard.hidden) return;
    const voice = S.voice;
    dom.voiceEmpty.hidden = Boolean(voice);
    dom.voiceList.hidden = !voice;
    dom.voiceEmpty.textContent = 'Pas encore de voix : Claude écrit le texte d’après votre brief, puis la génère.';
    dom.voiceCount.textContent = voice ? (voice.estimated ? `${voice.name} · ${plural(voice.estimated, 'phrase')} à générer` : `${voice.name} · ${fmtSeconds(voice.seconds)} de parole`) : 'pas encore';
    dom.voiceCount.className = `count${voice && !voice.estimated ? ' ok' : ''}`;
    if (!voice) return;
    // Un repaint ne doit pas couper une phrase en cours d'écoute : on ne remonte la liste que si elle a changé.
    const stamp = JSON.stringify(voice.lines);
    if (stamp === shownVoice) return;
    shownVoice = stamp;
    fill(dom.voiceList, (voice.lines ?? []).map((line) => el('li', {},
      el('p', {text: line.text}),
      line.file
        ? el('audio', {controls: true, preload: 'none', src: voiceUrl(line.file)})
        : el('small', {text: `pas encore générée — environ ${fmtSeconds(line.duration)}`}))));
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

  // ---- Les images de contexte -------------------------------------------------
  // Trois propositions, trois formats : neuf fichiers rendus par Remotion sur le même
  // montage que la vidéo. La bascule ne change que l'aperçu — ils existent tous. On les
  // juge comme la musique : on dit ce qui ne va pas, Claude les refait.
  const latestImages = () => S.images.sets[S.images.sets.length - 1] ?? null;
  /** Une série qui arrive passe devant : on ne reste pas sur l'ancienne sans le vouloir. */
  let shownImageSets = -1;
  const shownImages = () => {
    if (shownImageSets !== S.images.sets.length) {
      shownImageSets = S.images.sets.length;
      ui.imageSet = null;
    }
    return S.images.sets.find((set) => set.n === ui.imageSet) ?? latestImages();
  };

  const buildImages = () => {
    const section = el('section', {class: 'card', hidden: true});
    dom.imagesCount = el('span', {class: 'count'});
    dom.imagesFormats = el('div', {class: 'switch'});
    dom.imagesSets = el('div', {class: 'switch sets'});
    dom.imagesTools = el('div', {class: 'formats'}, el('span', {class: 'inline-label', text: 'Format'}), dom.imagesFormats, dom.imagesSets);
    dom.imagesList = el('div', {class: 'props'});
    dom.imagesPath = el('div', {class: 'path'});
    dom.imagesEmpty = el('p', {class: 'empty'});
    dom.imagesText = el('textarea', {rows: 2, placeholder: "Ce qui ne va pas : « le titre de la A est trop long », « on ne voit pas le logo sur la C », « une avec le planning en portrait »…"});
    dom.imagesAsk = el('button', {class: 'btn', type: 'button', text: "Demander d'autres images", onclick: askImages});
    dom.imagesCopy = el('button', {class: 'btn ghost', type: 'button', text: 'Copier le chemin du dossier', onclick: () => navigator.clipboard?.writeText(dom.imagesPath.textContent).then(() => toast('Chemin copié'))});
    dom.imagesNote = el('span', {class: 'note'});
    dom.imagesActions = el('div', {class: 'actions'}, dom.imagesAsk, dom.imagesCopy, dom.imagesNote);
    dom.imagesFoot = el('div', {class: 'ask'}, dom.imagesPath, dom.imagesText, dom.imagesActions);
    section.append(
      el('h2', {}, 'Les images', dom.imagesCount),
      el('p', {class: 'hint', text: "Composées sur le montage, dans la charte du site. Chaque format est recomposé, jamais recadré : une miniature YouTube est lue à 210 px de large dans un fil."}),
      dom.imagesEmpty,
      dom.imagesTools,
      dom.imagesList,
      dom.imagesFoot
    );
    return section;
  };

  async function askImages() {
    dom.imagesAsk.disabled = true;
    try {
      await post('/images', {text: dom.imagesText.value.trim()});
      dom.imagesText.value = '';
      toast("D'autres images demandées");
      window.scrollTo({top: 0, behavior: 'smooth'});
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      dom.imagesAsk.disabled = false;
    }
  }

  const paintImages = () => {
    const set = shownImages();
    const has = Boolean(set);
    dom.imagesCard.hidden = false;
    dom.imagesEmpty.hidden = has;
    dom.imagesEmpty.textContent = "Pas encore d'images : Claude les compose avec le premier brouillon, sur le même montage.";
    for (const node of [dom.imagesTools, dom.imagesList, dom.imagesFoot]) node.hidden = !has;
    dom.imagesCount.textContent = has
      ? `${plural(set.items.length, 'proposition')} × ${plural(FORMATS.length, 'format')}`
      : 'pas encore';
    dom.imagesCount.className = `count${has ? ' ok' : ''}`;
    if (!has) return;

    if (!FORMATS.includes(ui.imageFormat)) ui.imageFormat = FORMATS[0];
    const format = ui.imageFormat;
    const {width, height} = IMAGE_FORMATS[format];
    fill(dom.imagesFormats, FORMATS.map((key) =>
      el('button', {
        class: key === format ? 'on' : '',
        type: 'button',
        text: `${IMAGE_FORMATS[key].label} · ${IMAGE_FORMATS[key].width} × ${IMAGE_FORMATS[key].height}`,
        onclick: () => { ui.imageFormat = key; paintImages(); },
      })
    ));
    fill(dom.imagesSets, S.images.sets.length > 1
      ? S.images.sets.map((item) => el('button', {
          class: item.n === set.n ? 'on' : '',
          type: 'button',
          text: `Série ${item.n}`,
          onclick: () => { ui.imageSet = item.n; paintImages(); },
        }))
      : null);

    fill(dom.imagesList, set.items.map((item) => {
      const file = item.files[format];
      const url = file ? socialUrl(file) : null;
      return el('div', {class: 'prop'},
        url
          ? el('a', {class: 'shot', href: url, target: '_blank', rel: 'noopener', title: 'Voir en grand', style: `aspect-ratio:${width} / ${height}`},
              el('img', {src: url, alt: item.title, loading: 'lazy'}))
          : el('div', {class: 'shot missing', style: `aspect-ratio:${width} / ${height}`, text: 'manquante'}),
        el('div', {class: 'who'}, el('b', {text: `${item.key.toUpperCase()} · ${item.title}`})),
        el('div', {class: 'why', text: item.note}),
        url
          ? el('div', {class: 'files'},
              el('a', {href: url, target: '_blank', rel: 'noopener', text: 'Voir en grand'}),
              el('a', {href: url, download: `${downloadName()}-${item.key}-${format}.png`, text: 'Télécharger'}),
              el('span', {class: 'hint', text: `${width} × ${height}`}))
          : null
      );
    }));

    dom.imagesPath.textContent = `${KINDS[kind].dir}/public/${slug}/social/`;
    dom.imagesAsk.disabled = working();
    dom.imagesNote.textContent = working()
      ? 'Claude travaille — votre demande partira avec le prochain traitement.'
      : 'Claude les refait sur le même montage et les remet ici.';
  };

  // ---- Les publications ---------------------------------------------------------
  // Écrites à la finale, au même clic que le rendu 4K : cinq posts LinkedIn et cinq
  // contenus YouTube, à partir du brief, du montage et des images. Elles se réécrivent
  // sans toucher ni à la vidéo ni aux images.
  const latestPublications = () => S.publications.sets[S.publications.sets.length - 1] ?? null;

  const buildPublications = () => {
    const section = el('section', {class: 'card', hidden: true});
    dom.pubCount = el('span', {class: 'count'});
    dom.pubTabs = el('div', {class: 'tabs2'});
    dom.pubList = el('div', {class: 'posts'});
    dom.pubEmpty = el('p', {class: 'empty'});
    dom.pubText = el('textarea', {rows: 2, placeholder: "Ce qui ne va pas : « trop long », « on ne dit jamais ERP », « garde le 3 mais enlève les hashtags », « un post qui parle du prix »…"});
    dom.pubAsk = el('button', {class: 'btn', type: 'button', text: "Demander d'autres publications", onclick: askPublications});
    dom.pubNote = el('span', {class: 'note'});
    dom.pubActions = el('div', {class: 'actions'}, dom.pubAsk, dom.pubNote);
    dom.pubFoot = el('div', {class: 'ask'}, dom.pubText, dom.pubActions);
    section.append(
      el('h2', {}, 'Les publications', dom.pubCount),
      el('p', {class: 'hint', text: 'Écrites à partir du brief, du montage et des images — chacune dit quel média elle emporte. À copier telles quelles, ou à faire réécrire.'}),
      dom.pubEmpty,
      dom.pubTabs,
      dom.pubList,
      dom.pubFoot
    );
    return section;
  };

  async function askPublications() {
    dom.pubAsk.disabled = true;
    try {
      await post('/publications', {text: dom.pubText.value.trim()});
      dom.pubText.value = '';
      toast("D'autres publications demandées");
      window.scrollTo({top: 0, behavior: 'smooth'});
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      dom.pubAsk.disabled = false;
    }
  }

  /** La hauteur maximale d'une vignette de publication. */
  const THUMB_MAX = 200;

  const copy = (text, said) => navigator.clipboard?.writeText(text).then(() => toast(said)).catch(() => toast('copie refusée par le navigateur', 'error'));

  /** Le média qu'un post emporte : la vidéo finale, une des images, ou rien. */
  const mediaOf = (media) => {
    if (!media) return {node: el('div', {class: 'shot none', text: 'sans média'}), label: 'Pas de média'};
    if (media.kind === 'video') {
      const seconds = S.final?.duration ?? S.drafts[S.drafts.length - 1]?.duration;
      return {
        node: el('div', {class: 'shot video'}, el('span', {class: 'play'}), seconds ? el('span', {class: 'pill navy mono', text: fmtTime(seconds)}) : null),
        label: `La vidéo${S.final?.width ? ` · ${S.final.width} × ${S.final.height}` : ''}`,
      };
    }
    const {width, height} = IMAGE_FORMATS[media.format] ?? {width: 1200, height: 630};
    const url = socialUrl(media.file);
    // Une vignette verticale ferait trois fois la hauteur d'une horizontale : on la borne.
    const shown = height > width ? `width:${Math.round((THUMB_MAX * width) / height)}px;` : '';
    return {
      node: el('a', {class: 'shot', href: url, target: '_blank', rel: 'noopener', style: `${shown}aspect-ratio:${width} / ${height}`}, el('img', {src: url, alt: media.title ?? '', loading: 'lazy'})),
      label: `Image ${String(media.key).toUpperCase()} · ${width} × ${height}`,
    };
  };

  const paintPublications = () => {
    const set = latestPublications();
    const has = Boolean(set);
    dom.publicationsCard.hidden = false;
    dom.pubEmpty.hidden = has;
    dom.pubEmpty.textContent = 'Pas encore de publications : Claude les écrit au moment du rendu final, avec la vidéo et les images sous les yeux.';
    for (const node of [dom.pubTabs, dom.pubList, dom.pubFoot]) node.hidden = !has;
    const total = has ? CHANS.reduce((n, c) => n + (set[c] ?? []).length, 0) : 0;
    dom.pubCount.textContent = has ? plural(total, 'proposition') : 'à la finale';
    dom.pubCount.className = `count${has ? ' ok' : ''}`;
    if (!has) return;

    if (!CHANS.includes(ui.channel)) ui.channel = CHANS[0];
    const channel = ui.channel;
    fill(dom.pubTabs, CHANS.map((key) =>
      el('button', {
        class: key === channel ? 'on' : '',
        type: 'button',
        text: `${CHANNELS[key].label} · ${(set[key] ?? []).length}`,
        onclick: () => { ui.channel = key; paintPublications(); },
      })
    ));

    fill(dom.pubList, (set[channel] ?? []).map((item, index) => {
      const media = mediaOf(item.media);
      const full = [item.title, item.body].filter(Boolean).join('\n\n');
      const tags = item.tags.map((tag) => (channel === 'linkedin' ? `#${tag.replace(/^#/, '')}` : tag));
      return el('article', {class: 'post'},
        el('div', {class: 'side'}, media.node, el('div', {class: 'cap', text: media.label})),
        el('div', {},
          el('div', {class: 'head'}, el('span', {class: 'pill navy', text: `${index + 1} · ${item.angle}`})),
          item.title ? el('div', {class: 'post-title', text: item.title}) : null,
          item.body ? el('div', {class: 'post-body', text: item.body}) : null,
          tags.length
            ? channel === 'linkedin'
              ? el('div', {class: 'tags', text: tags.join(' ')})
              : el('div', {class: 'chips'}, tags.map((tag) => el('span', {class: 'chip', text: tag})))
            : null,
          el('div', {class: 'foot'},
            channel === 'youtube' && item.title
              ? el('button', {class: 'btn small', type: 'button', text: 'Copier le titre', onclick: () => copy(item.title, 'Titre copié')})
              : null,
            item.body
              ? el('button', {class: 'btn small', type: 'button', text: channel === 'youtube' ? 'Copier la description' : 'Copier le texte', onclick: () => copy(channel === 'youtube' ? item.body : full, 'Texte copié')})
              : null,
            tags.length ? el('button', {class: 'btn ghost small', type: 'button', text: 'Copier les mots-clés', onclick: () => copy(tags.join(channel === 'linkedin' ? ' ' : ', '), 'Mots-clés copiés')}) : null,
            el('span', {class: 'note', text: [full ? `${full.length} signes` : null, item.note].filter(Boolean).join(' · ')})))
      );
    }));

    dom.pubAsk.disabled = working();
    dom.pubNote.textContent = working()
      ? 'Claude travaille — votre demande partira avec le prochain traitement.'
      : 'Claude les réécrit sans toucher à la vidéo ni aux images.';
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
    paintRail();
    paintSections();
    paintBrief();
    paintStage();
    paintComments();
    paintMusic();
    paintVoice();
    paintImages();
    paintPublications();
    paintFinal();
    paintMedia();
    if (S.phase === 'brief' && !dom.media.dataset.touched) dom.media.open = true;
    paintJournal();
  };

  /**
   * L'état tel que la page le lit. Le serveur le normalise déjà, mais il peut tourner
   * depuis avant une mise à jour du studio : un sac qui manque ne doit pas casser la page.
   */
  const adopt = (state) => ({
    ...state,
    music: state.music ?? {tracks: [], request: null},
    images: state.images ?? {sets: [], request: null},
    publications: state.publications ?? {sets: [], request: null},
  });

  const follow = (to) => location.replace(`/${kind}/${to}`);

  const boot = async () => {
    const data = await api('/state');
    if (data.moved) return follow(data.moved);
    S = adopt(data.state); P = data.progress; Q = data.questions; HINTS = data.mediaHints; LABEL = data.label; UNIT = data.unit;
    mount();
    const wanted = location.hash.slice(1);
    if (RAIL_KEYS.includes(wanted)) ui.section = wanted;
    dom.media.addEventListener('toggle', () => { dom.media.dataset.touched = '1'; });
    paint();
    window.addEventListener('hashchange', () => {
      const to = location.hash.slice(1);
      if (RAIL_KEYS.includes(to) && to !== ui.section) {
        ui.section = to;
        paint();
      }
    });
    const stream = new EventSource(`/api/${kind}/${slug}/stream`);
    stream.addEventListener('state', (e) => { S = adopt(JSON.parse(e.data)); paint(); });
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
