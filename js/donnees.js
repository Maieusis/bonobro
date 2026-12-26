/* Le stockage. Tout est gardé dans IndexedDB, sur le téléphone, et relu en mémoire au démarrage.
   Ne jamais renommer la base : les données seraient perdues de vue.
   Si la structure change, augmenter VERSION_DONNEES et ajouter une étape dans migrer(). */
const NOM_BASE = "carnet-entrainement";
const VERSION_DONNEES = 1;
const TABLES = ["exercices", "seances", "types", "reglages"];

/* Le mode « données d'exemple » : pendant qu'il est actif, D contient des séances inventées et les vraies attendent dans vraies.
   Rien n'est alors écrit sur le téléphone. S'il ferme l'appli, le mode s'arrête et tout ce qui est enregistré est encore là. */
let vraies = null;
const inventes = new Set(); // ce qui a été créé pendant l'exemple ne doit jamais finir dans ses vraies données
const D = { exos: new Map(), seances: new Map(), types: new Map(), reglages: new Map(), durable: true };
const MEMOIRES = { exercices: "exos", seances: "seances", types: "types", reglages: "reglages" };
let base = null;
const canal = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel(NOM_BASE) : null;

function migrer(db, ancienne) {
  if (ancienne < 1) for (const t of TABLES) db.createObjectStore(t, { keyPath: "id" });
  // if (ancienne < 2) { ... } : chaque future étape s'ajoute ici, sans toucher aux précédentes
}

function ouvrirBase() {
  return new Promise((ok, non) => {
    const r = indexedDB.open(NOM_BASE, VERSION_DONNEES);
    r.onupgradeneeded = (e) => migrer(r.result, e.oldVersion);
    r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); base = null; }; ok(r.result); };
    r.onerror = () => non(r.error);
    r.onblocked = () => non(new Error("base bloquée"));
  });
}

async function charger() {
  try {
    if (!base) base = await ouvrirBase();
    const tx = base.transaction(TABLES);
    const lire = (t) => new Promise((ok, non) => { const r = tx.objectStore(t).getAll(); r.onsuccess = () => ok(r.result); r.onerror = () => non(r.error); });
    const [exercices, seances, types, reglages] = await Promise.all(TABLES.map(lire));
    remplir({ exercices, seances, types, reglages });
  } catch (e) {
    console.error(e);
    D.durable = false;
    if (!D.exos.size) remplir({ exercices: [], seances: [], types: [], reglages: [] });
  }
}

const parId = (l) => new Map(l.map((x) => [x.id, x]));
function remplir({ exercices, seances, types, reglages }) {
  const ici = vraies || D;
  ici.exos = parId(BIBLIOTHEQUE.map((e) => ({ ...e, fourni: true })));
  for (const e of exercices) ici.exos.set(e.id, { ...ici.exos.get(e.id), ...e, garde: true });
  Object.assign(ici, { seances: parId(seances), types: parId(types), reglages: parId(reglages) });
}
function passerEnExemple({ exercices = [], seances, types, reglages }) {
  if (vraies) return;
  const exos = parId(BIBLIOTHEQUE.map((e) => ({ ...e, fourni: true })));
  for (const e of exercices) exos.set(e.id, { ...exos.get(e.id), ...e });
  for (const x of [...seances, ...types]) inventes.add(x.id);
  vraies = { exos: D.exos, seances: D.seances, types: D.types, reglages: D.reglages };
  Object.assign(D, { exos, seances: parId(seances), types: parId(types), reglages: parId(reglages) });
}
function revenirAuxVraies() { if (vraies) { Object.assign(D, vraies); vraies = null; } }

/* ops : [table, "put", objet] ou [table, "delete", id] */
function ecrire(ops) {
  const exemple = vraies || D.exemple;
  if (exemple) { for (const [t, quoi, x] of ops) if (quoi === "put" && t !== "reglages" && !BIBLIOTHEQUE.some((e) => e.id === x.id)) inventes.add(x.id); }
  else ops = ops.filter(([, , x]) => !inventes.has(x?.id ?? x));
  for (const [t, quoi, x] of ops) {
    const m = D[MEMOIRES[t]];
    if (quoi === "put" && t === "exercices") x.garde = true; // garde : modifié ou créé par lui, donc à sauvegarder
    if (quoi === "put") m.set(x.id, x); else m.delete(x);
  }
  return exemple ? Promise.resolve(true) : enregistrer(ops, true);
}

async function enregistrer(ops, reessayer) {
  try {
    if (!base) base = await ouvrirBase();
    await new Promise((ok, non) => {
      const tx = base.transaction(TABLES, "readwrite", { durability: "strict" });
      for (const [t, quoi, x] of ops) tx.objectStore(t)[quoi](x);
      tx.oncomplete = ok;
      tx.onerror = tx.onabort = () => non(tx.error);
    });
    canal?.postMessage("maj");
    return true;
  } catch (e) {
    base = null; // Android peut couper la base quand l'appli dort : on la rouvre une fois
    if (reessayer) return enregistrer(ops, false);
    console.error(e);
    D.durable = false;
    dispatchEvent(new Event("ecriture-ratee"));
    return false;
  }
}
const garder = (table, objet) => ecrire([[table, "put", objet]]);
const effacer = (table, id) => ecrire([[table, "delete", id]]);

const nouvelId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
/* Un brouillon est une séance pour plus tard qu'il n'a pas encore confirmée : elle ne compte nulle part */
const toutesSeances = () => [...D.seances.values()].filter((s) => !s.brouillon);

/* Réglages : de petites valeurs rangées par nom */
const reglage = (id, defaut) => D.reglages.get(id)?.valeur ?? defaut;
const regler1 = (id, valeur) => garder("reglages", { id, valeur });
