/* Le stockage. Tout est gardé dans IndexedDB, sur le téléphone, et relu en mémoire au démarrage.
   Ne jamais renommer la base : les données seraient perdues de vue.
   Si la structure change, augmenter VERSION_DONNEES et ajouter une étape dans migrer(). */
const NOM_BASE = "carnet-entrainement";
const VERSION_DONNEES = 1;
const TABLES = ["exercices", "seances", "types", "reglages"];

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

function remplir({ exercices, seances, types, reglages }) {
  D.exos = new Map(BIBLIOTHEQUE.map((e) => [e.id, { ...e, fourni: true }]));
  for (const e of exercices) D.exos.set(e.id, { ...D.exos.get(e.id), ...e, garde: true });
  D.seances = new Map(seances.map((s) => [s.id, s]));
  D.types = new Map(types.map((t) => [t.id, t]));
  D.reglages = new Map(reglages.map((r) => [r.id, r]));
}

/* ops : [table, "put", objet] ou [table, "delete", id] */
function ecrire(ops) {
  for (const [t, quoi, x] of ops) {
    const m = D[MEMOIRES[t]];
    if (quoi === "put" && t === "exercices") x.garde = true; // garde : modifié ou créé par lui, donc à sauvegarder
    if (quoi === "put") m.set(x.id, x); else m.delete(x);
  }
  return enregistrer(ops, true);
}

async function enregistrer(ops, reessayer) {
  if (D.exemple) return true; // la démo ne laisse aucune trace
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
