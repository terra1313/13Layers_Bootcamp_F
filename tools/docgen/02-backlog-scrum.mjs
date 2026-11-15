import { saveDocument, h1, h2, h3, p, bullet, table, callout, numbered, spacer } from './lib.mjs';

const VERSION = '1.4';
const DATE = '22 octobre 2026';
const AUTHOR = 'Équipe projet AquaFacture';

const body = [
  h1('1. Comment nous travaillons'),
  p(
    "Le projet suit Scrum avec des sprints de deux semaines. Le Product Owner est le propriétaire du " +
      "forage qui a commandé l'outil : c'est lui qui arbitre les priorités, pas l'équipe de " +
      "développement. Les rituels sont volontairement légers, parce que l'équipe est petite : un " +
      "raffinement du backlog en début de sprint, un point quotidien de dix minutes, une revue avec " +
      "démonstration sur données réelles et une rétrospective pour finir.",
  ),
  p(
    "Chaque story est écrite du point de vue de l'utilisateur, avec des critères d'acceptation " +
      "vérifiables. Une story n'est considérée terminée que lorsque ces critères sont démontrés sur " +
      "l'application, avec le jeu de données de démonstration.",
  ),
  h2('1.1. Définition de « terminé » (Definition of Done)'),
  bullet("Le code est relu par un second développeur et fusionné sur la branche principale."),
  bullet("La fonctionnalité est démontrée sur l’application, avec des données réalistes."),
  bullet("Les règles de calcul sont couvertes par un test automatisé (pénalités, totaux, soldes)."),
  bullet("Les libellés existent en français et en anglais."),
  bullet("La documentation utilisateur est mise à jour si l’écran change."),
  bullet("Aucune donnée d’une organisation n’est visible depuis une autre organisation."),
  spacer(),
  h1('2. Le backlog produit'),
  p(
    "Le backlog est organisé en épopées fonctionnelles. Les estimations sont en points de complexité, " +
      "sur la suite de Fibonacci. La colonne « état » reflète l'avancement réel au moment de la " +
      "rédaction de ce document.",
  ),
  h2('Épopée A — Comptes, organisations et sécurité'),
  table(
    ['ID', 'Story', 'Critères d’acceptation', 'Pts', 'Sprint', 'État'],
    [
      [
        'A1',
        'En tant qu’administrateur de plateforme, je crée une organisation pour chaque forage que je gère.',
        'Nom, code unique, coordonnées, devise et langue sont enregistrés. Un code déjà utilisé est refusé avec un message clair.',
        '5',
        'S1',
        'Terminé',
      ],
      [
        'A2',
        'En tant qu’utilisateur, je me connecte avec mon identifiant, mon mot de passe et le code de mon organisation.',
        'Le code d’organisation est vérifié avant la saisie du mot de passe ; un identifiant inconnu ne révèle pas si le compte existe.',
        '5',
        'S1',
        'Terminé',
      ],
      [
        'A3',
        'En tant qu’administrateur, je crée des comptes utilisateurs et j’attribue un rôle.',
        'Rôles : administrateur, comptable, agent, lecteur. Un mot de passe de moins de huit caractères est refusé.',
        '3',
        'S1',
        'Terminé',
      ],
      [
        'A4',
        'En tant qu’utilisateur, je change mon mot de passe et je choisis mon thème, ma couleur et ma langue.',
        'Les préférences sont conservées d’une session à l’autre.',
        '3',
        'S2',
        'Terminé',
      ],
      [
        'A5',
        'En tant que responsable, je veux que les données d’un forage restent invisibles pour les autres.',
        'Toute lecture ou écriture est filtrée par l’organisation du compte connecté.',
        '8',
        'S2',
        'Terminé',
      ],
    ],
    { widths: [6, 30, 40, 6, 8, 10] },
  ),
  spacer(),
  h2('Épopée B — Consommateurs et compteurs'),
  table(
    ['ID', 'Story', 'Critères d’acceptation', 'Pts', 'Sprint', 'État'],
    [
      [
        'B1',
        'En tant qu’agent, j’ajoute un nouvel abonné avec ses coordonnées et son compteur.',
        'Un code abonné est généré automatiquement s’il n’est pas saisi. Le numéro de compteur est unique par organisation.',
        '5',
        'S1',
        'Terminé',
      ],
      [
        'B2',
        'En tant qu’agent, je recherche un abonné par nom, code, téléphone ou quartier.',
        'La recherche est insensible à la casse et se combine avec le filtre de statut.',
        '3',
        'S2',
        'Terminé',
      ],
      [
        'B3',
        'En tant qu’agent, je bloque un abonné en retard de paiement puis je le réactive.',
        'Le blocage est tracé dans le journal d’audit ; un abonné bloqué ne peut plus recevoir de nouvelle facture.',
        '3',
        'S2',
        'Terminé',
      ],
      [
        'B4',
        'En tant qu’administrateur, je supprime un abonné créé par erreur.',
        'La suppression est refusée si des factures existent : le message explique quoi faire.',
        '3',
        'S2',
        'Terminé',
      ],
      [
        'B5',
        'En tant que technicien, je gère le parc de compteurs et j’enregistre les entretiens.',
        'Date d’installation, dernier et prochain entretien, diamètre, statut. Un compteur qui porte des relevés ne peut pas être supprimé.',
        '5',
        'S3',
        'Terminé',
      ],
    ],
    { widths: [6, 30, 40, 6, 8, 10] },
  ),
  spacer(),
  h2('Épopée C — Relevés et consommation'),
  table(
    ['ID', 'Story', 'Critères d’acceptation', 'Pts', 'Sprint', 'État'],
    [
      [
        'C1',
        'En tant qu’agent, je saisis un relevé avec l’index précédent et l’index actuel.',
        'La consommation est calculée automatiquement. Un index actuel inférieur à l’index précédent est refusé.',
        '3',
        'S3',
        'Terminé',
      ],
      [
        'C2',
        'En tant qu’agent, je suis empêché de saisir deux relevés pour le même compteur sur la même période.',
        'Le doublon est détecté avant l’enregistrement, avec un message explicite.',
        '2',
        'S3',
        'Terminé',
      ],
      [
        'C3',
        'En tant qu’agent, je consulte l’historique des relevés d’un compteur ou d’un abonné.',
        'Les relevés sont triés du plus récent au plus ancien et affichent index, consommation et période.',
        '2',
        'S3',
        'Terminé',
      ],
    ],
    { widths: [6, 30, 40, 6, 8, 10] },
  ),
  spacer(),
  h2('Épopée D — Factures et pénalités'),
  table(
    ['ID', 'Story', 'Critères d’acceptation', 'Pts', 'Sprint', 'État'],
    [
      [
        'D1',
        'En tant que comptable, je crée une facture à partir d’un relevé, ou en saisissant la consommation.',
        'Les lignes sont générées automatiquement (consommation, redevance, entretien, remise, taxe). Le total et le solde sont justes au franc près.',
        '8',
        'S4',
        'Terminé',
      ],
      [
        'D2',
        'En tant que comptable, je modifie une facture tant qu’elle est en brouillon.',
        'Toute modification est refusée dès que la facture est mise en paiement, avec un message qui propose l’annulation.',
        '3',
        'S4',
        'Terminé',
      ],
      [
        'D3',
        'En tant que comptable, je passe une facture « à payer » : elle reçoit son numéro définitif.',
        'Numérotation séquentielle par exercice, préfixe paramétrable, sans trou ni doublon, même en cas de double clic.',
        '5',
        'S4',
        'Terminé',
      ],
      [
        'D4',
        'En tant que système, je bascule automatiquement une facture en impayé après la date limite.',
        'L’opération tourne chaque nuit et avant l’affichage du tableau de bord. Le statut reste cohérent.',
        '5',
        'S4',
        'Terminé',
      ],
      [
        'D5',
        'En tant que système, j’ajoute une pénalité tous les dix jours de retard, selon un taux paramétrable.',
        'Le nombre de périodes, la base de calcul et le plafond sont respectés. Le calcul est montré ligne par ligne sur la facture.',
        '8',
        'S4',
        'Terminé',
      ],
      [
        'D6',
        'En tant que comptable, j’imprime une facture présentable, à l’en-tête de mon organisation.',
        'PDF A4 : logo, coordonnées, détail des lignes, pénalités, règlements déjà reçus, solde, mentions et pied de page.',
        '8',
        'S4',
        'Terminé',
      ],
      [
        'D7',
        'En tant que comptable, j’annule une facture émise par erreur.',
        'Le motif est conservé dans les notes ; une facture payée ne peut pas être annulée.',
        '3',
        'S5',
        'Terminé',
      ],
    ],
    { widths: [6, 30, 40, 6, 8, 10] },
  ),
  spacer(),
  h2('Épopée E — Encaissements'),
  table(
    ['ID', 'Story', 'Critères d’acceptation', 'Pts', 'Sprint', 'État'],
    [
      [
        'E1',
        'En tant que caissier, j’enregistre un versement, total ou partiel, sur une facture.',
        'Le montant ne peut pas dépasser le solde. Le statut passe à « payée » dès que le solde est nul.',
        '5',
        'S5',
        'Terminé',
      ],
      [
        'E2',
        'En tant que caissier, je remets un reçu numéroté au client.',
        'Numérotation séquentielle paramétrable, PDF A5 avec le montant en lettres de la devise.',
        '5',
        'S5',
        'Terminé',
      ],
      [
        'E3',
        'En tant que caissier, je corrige un versement saisi par erreur.',
        'La suppression recalcule immédiatement le solde et le statut de la facture.',
        '3',
        'S5',
        'Terminé',
      ],
      [
        'E4',
        'En tant que responsable, je suis la caisse du jour et de la période.',
        'Les encaissements se filtrent par période et se totalisent.',
        '3',
        'S5',
        'Terminé',
      ],
    ],
    { widths: [6, 30, 40, 6, 8, 10] },
  ),
  spacer(),
  h2('Épopée F — Rapports et tableau de bord'),
  table(
    ['ID', 'Story', 'Critères d’acceptation', 'Pts', 'Sprint', 'État'],
    [
      [
        'F1',
        'En tant que responsable, je consulte la consommation mensuelle de tous mes clients.',
        'Tableau trié par consommation décroissante, avec total facturé, total encaissé et solde par client.',
        '5',
        'S6',
        'Terminé',
      ],
      [
        'F2',
        'En tant que responsable, je produis un rapport global par client sur une période libre.',
        'Période par défaut : début de l’année à aujourd’hui. Moyenne mensuelle calculée sur la période.',
        '5',
        'S6',
        'Terminé',
      ],
      [
        'F3',
        'En tant que responsable, j’ouvre un tableau de bord en arrivant dans l’application.',
        'Chiffres clés, évolution sur douze mois, répartition par statut, dix plus gros consommateurs.',
        '8',
        'S6',
        'Terminé',
      ],
    ],
    { widths: [6, 30, 40, 6, 8, 10] },
  ),
  spacer(),
  h2('Épopée G — Paramètres et personnalisation'),
  table(
    ['ID', 'Story', 'Critères d’acceptation', 'Pts', 'Sprint', 'État'],
    [
      [
        'G1',
        'En tant qu’administrateur, je règle les frais : prix du m³, redevance fixe, entretien du compteur, remise, taxe.',
        'Les nouvelles factures reprennent ces valeurs ; les factures déjà émises ne bougent pas.',
        '5',
        'S6',
        'Terminé',
      ],
      [
        'G2',
        'En tant qu’administrateur, je règle les pénalités : taux, périodicité, base, plafond, délai de paiement.',
        'Les contrôles empêchent les valeurs aberrantes (taux négatif, période nulle).',
        '3',
        'S6',
        'Terminé',
      ],
      [
        'G3',
        'En tant qu’administrateur, je personnalise mes documents : logo, couleur, mentions, pied de page, unité.',
        'Le changement est visible sur la facture PDF immédiatement.',
        '5',
        'S7',
        'Terminé',
      ],
      [
        'G4',
        'En tant qu’utilisateur, je passe l’interface en anglais ou en français, et en thème clair ou sombre.',
        'Le choix est immédiat, sans rechargement, et mémorisé sur le profil.',
        '5',
        'S7',
        'En cours',
      ],
    ],
    { widths: [6, 30, 40, 6, 8, 10] },
  ),
  spacer(),
  h1('3. Plan de sprints'),
  table(
    ['Sprint', 'Objectif', 'Points', 'Résultat'],
    [
      ['S1', 'Socle technique : sécurité, organisations, comptes.', '18', 'Atteint'],
      ['S2', 'Consommateurs, recherche, blocage, préférences.', '19', 'Atteint'],
      ['S3', 'Compteurs, relevés et calcul de consommation.', '15', 'Atteint'],
      ['S4', 'Factures, numérotation, pénalités, PDF.', '40', 'Atteint'],
      ['S5', 'Encaissements, reçus, annulation, caisse.', '19', 'Atteint'],
      ['S6', 'Rapports, tableau de bord, paramètres de frais.', '34', 'Atteint'],
      ['S7', 'Personnalisation, anglais, thème sombre, finitions.', '23', 'En cours'],
    ],
    { widths: [10, 55, 10, 25] },
  ),
  p(
    "La vélocité moyenne s'établit autour de 24 points par sprint. Le sprint 4 a été plus lourd " +
      "parce que le calcul des pénalités et la génération PDF ont été traités ensemble : c'était le " +
      "seul moyen de vérifier que les montants affichés sur la facture étaient bien ceux calculés par " +
      "le moteur.",
  ),
  spacer(),
  h1('4. Ce qui a changé en cours de route'),
  p(
    "Un backlog vivant bouge. Les arbitrages suivants ont été pris en sprint review, avec le " +
      "Product Owner, et sont assumés.",
  ),
  table(
    ['Décision', 'Pourquoi', 'Conséquence'],
    [
      [
        'Facturation au relevé d’index plutôt qu’à la consommation saisie librement.',
        'Le propriétaire voulait que le client puisse vérifier son compteur.',
        'Deux champs (index précédent, index actuel) et un calcul automatique.',
      ],
      [
        'Ajout d’un module d’encaissement complet, non prévu initialement.',
        'Sans reçu, le caissier continuait de tenir un cahier en parallèle.',
        'Quatre stories ajoutées au sprint 5.',
      ],
      [
        'Pénalité plafonnée en option.',
        'Sur des impayés très anciens, la pénalité dépassait la facture.',
        'Un paramètre « nombre maximal de périodes » a été ajouté.',
      ],
      [
        'Génération PDF côté serveur plutôt que dans le navigateur.',
        'Rendu identique sur tous les postes, y compris les imprimantes du cybercafé.',
        'Le document est produit par le back-end et téléchargé par le navigateur.',
      ],
      [
        'Base PostgreSQL partagée avec colonne d’organisation.',
        'Plus simple à héberger et à sauvegarder qu’une base par forage.',
        'Chaque requête est filtrée explicitement par organisation.',
      ],
    ],
    { widths: [34, 33, 33] },
  ),
  spacer(),
  h1('5. Risques suivis'),
  table(
    ['Risque', 'Impact', 'Parade retenue'],
    [
      [
        'Coupures d’électricité et connexion instable sur le lieu d’exploitation.',
        'Saisie interrompue, données incertaines.',
        'Application légère, sauvegardes quotidiennes, saisie possible depuis un téléphone.',
      ],
      [
        'Agents peu à l’aise avec l’informatique.',
        'Retour au cahier papier.',
        'Écrans courts, libellés en français simple, guide utilisateur illustré.',
      ],
      [
        'Erreur de saisie d’index.',
        'Facture fausse, contestation du client.',
        'Contrôle de cohérence, correction possible avant mise en paiement, journal d’audit.',
      ],
      [
        'Confusion entre plusieurs forages.',
        'Facturation au mauvais client.',
        'Isolation stricte par organisation et code d’organisation à la connexion.',
      ],
    ],
    { widths: [34, 26, 40] },
  ),
  spacer(),
  h1('6. Rétrospective : ce que nous gardons'),
  h2('6.1. Ce qui a bien fonctionné'),
  bullet("Les démonstrations sur les vraies données du forage, qui ont fait apparaître des besoins concrets."),
  bullet("Le calcul des pénalités isolé dans un seul service, facile à tester et à expliquer."),
  bullet("La génération des documents Word depuis le dépôt : la documentation ne prend jamais le retard du code."),
  h2('6.2. Ce que nous ferons différemment'),
  bullet("Écrire les critères d’acceptation des PDF plus tôt : les allers-retours sur la mise en page ont coûté cher."),
  bullet("Tester plus tôt sur un téléphone : certains tableaux étaient illisibles sur petit écran."),
  bullet("Prévoir dès le départ l’anglais dans les libellés, plutôt que de repasser sur chaque écran."),
  callout(
    'Engagement pour la suite',
    'La prochaine version doit permettre de facturer un quartier entier en une seule action, puis ' +
      'd’envoyer les factures par SMS. C’est la demande la plus fréquente des propriétaires rencontrés.',
  ),
];

const output = await saveDocument('../../docs/02-Backlog-et-suivi-Scrum.docx', {
  title: 'Backlog et suivi Scrum',
  subtitle: 'Découpage du travail, sprints et arbitrages',
  version: VERSION,
  date: DATE,
  author: AUTHOR,
  summary:
    'Le backlog produit, sprint par sprint, avec les critères d’acceptation et les décisions prises ' +
    'en cours de route.',
  body,
});

console.log('Document généré :', output);
