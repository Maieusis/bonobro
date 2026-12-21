/* Les phrases du singe. C'est ici que se mettent les blagues et les anecdotes.
   Chaque liste peut contenir autant de phrases qu'on veut, l'appli en choisit une.
   Garde les guillemets autour de chaque phrase et la virgule à la fin. */
const TEXTES = {
  // Bulle du singe sur l'accueil, quand rien n'est commencé
  accueil: [
    "Alors, on soulève quoi aujourd'hui ?",
    "J'ai mis les bananes au frais.",
    "Moi je m'échauffe sur la branche du haut.",
    "Même les grands singes commencent par un petit poids.",
  ],
  // Quand une séance est prévue aujourd'hui
  prevue: [
    "Tout est prêt, tu n'as plus qu'à cocher.",
    "Ta séance t'attend, moi aussi.",
  ],
  // Quand une séance est en cours
  enCours: [
    "Je compte les séries, tu comptes les bananes.",
    "Respire. Et repose bien les poids.",
  ],
  // Quand la séance du jour est validée
  faite: [
    "Bien joué. Maintenant, sieste sur la branche.",
    "Le régime est livré. De bananes, je précise.",
  ],
  // Grand écran de fin de séance
  finDeSeance: [
    "Ça, c'est fait !",
    "Belle séance !",
    "La jungle est fière !",
  ],
  // Quand un record est battu
  record: [
    "Jamais aussi lourd !",
    "Nouveau sommet de l'arbre !",
  ],
};
