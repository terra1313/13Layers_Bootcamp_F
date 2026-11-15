import { saveDocument, h1, h2, p, bullet, table, callout, rich, numbered, spacer } from './lib.mjs';

const VERSION = '1.0';
const DATE = '22 octobre 2026';
const AUTHOR = 'Équipe projet AquaFacture';

const body = [
  h1('1. Le contexte'),
  p(
    "Dans beaucoup de quartiers d'Afrique de l'Ouest, l'eau du robinet ne coule pas tous les jours. " +
      "Des particuliers et de petites associations creusent un forage, installent un château d'eau, " +
      "tirent des conduites et revendent l'eau aux voisins. L'activité rend service, mais elle reste " +
      "souvent gérée à la main : un cahier pour les abonnés, un carnet pour les index relevés, des " +
      "factures recopiées à la calculatrice, et beaucoup de discussions au moment du paiement.",
  ),
  p(
    "AquaFacture est né de ce constat. L'objectif n'est pas de construire un logiciel de plus, mais de " +
      "donner au propriétaire du forage un outil simple qui remplace le cahier : on sait à tout moment " +
      "qui est abonné, combien il a consommé, ce qu'il doit, et combien d'argent est réellement rentré " +
      "dans la caisse.",
  ),
  h2('1.1. À qui s’adresse l’application'),
  table(
    ['Acteur', 'Ce qu’il vient chercher'],
    [
      [
        'Propriétaire du forage',
        'Voir en un coup d’œil son chiffre d’affaires, ses impayés et l’état de son parc de compteurs.',
      ],
      [
        'Agent de terrain',
        'Saisir rapidement les relevés d’index, client par client, sans risque d’erreur de calcul.',
      ],
      [
        'Caissier / comptable',
        'Encaisser un règlement, imprimer un reçu et retrouver l’historique des versements.',
      ],
      [
        'Administrateur de plateforme',
        'Créer et suivre plusieurs organisations (plusieurs forages) depuis un seul compte.',
      ],
    ],
  ),
  spacer(),
  h1('2. Ce que fait l’application'),
  p(
    "L'application couvre le cycle complet, du premier contact avec un nouvel abonné jusqu'au rapport " +
      "mensuel que l'on présente à ses associés.",
  ),
  table(
    ['Module', 'Fonctions principales'],
    [
      [
        'Consommateurs',
        'Créer, modifier, bloquer, réactiver et supprimer un abonné. Chaque fiche porte son code, son ' +
          'quartier, son téléphone, son compteur et son historique.',
      ],
      [
        'Compteurs',
        'Gérer le parc : numéro de série, diamètre, date d’installation, entretien. Un compteur ne se ' +
          'supprime pas s’il porte déjà des relevés.',
      ],
      [
        'Relevés',
        'Saisir l’index précédent et l’index actuel : la consommation est calculée automatiquement. ' +
          'Un seul relevé par compteur et par période.',
      ],
      [
        'Factures',
        'Créer un brouillon, le modifier librement, puis le mettre « à payer » : la facture reçoit ' +
          'alors son numéro définitif et n’est plus modifiable. Impression PDF à l’en-tête de ' +
          'l’organisation.',
      ],
      [
        'Pénalités',
        'Passé la date limite, la facture devient impayée. Tous les 10 jours (paramétrable), une ' +
          'pénalité s’ajoute au solde, avec un plafond optionnel.',
      ],
      [
        'Encaissements',
        'Enregistrer un règlement partiel ou total, générer un reçu, recalculer le solde et le statut ' +
          'de la facture automatiquement.',
      ],
      [
        'Rapports',
        'Consommation mensuelle de tous les clients, rapport global par client sur une période, ' +
          'export des chiffres clés.',
      ],
      [
        'Tableau de bord',
        'Chiffres clés, courbe des douze derniers mois, répartition par statut et classement des ' +
          'plus gros consommateurs.',
      ],
      [
        'Paramètres',
        'Prix du m³, redevance fixe, frais d’entretien, taxe, pénalités, préfixes de numérotation, ' +
          'logo, couleur, mentions et pied de facture.',
      ],
    ],
    { widths: [22, 78] },
  ),
  spacer(),
  h1('3. Les choix structurants'),
  h2('3.1. Une facturation au relevé, pas au forfait'),
  p(
    "Le mode de calcul retenu est celui que comprennent tous les abonnés : on relève le compteur, on " +
      "soustrait l'index précédent, on multiplie par le prix du m³, puis on ajoute les frais fixes et " +
      "la taxe éventuelle. La consommation minimum facturable permet de ne pas facturer une " +
      "consommation dérisoire quand le compteur n'a pas bougé.",
  ),
  h2('3.2. Une pénalité lisible'),
  p(
    "La règle est volontairement simple : à partir de la date limite de paiement, chaque période " +
      "complète de dix jours déclenche un palier de pénalité. Le taux et la base (montant total ou " +
      "solde restant dû) se règlent dans les paramètres. Un plafond peut être fixé pour éviter les " +
      "dérives sur les très vieux impayés.",
  ),
  callout(
    'Exemple concret',
    'Une facture de 10 000 FCFA, à payer avant le 5 du mois, avec une pénalité de 2 % par période de ' +
      '10 jours. Le 26 du même mois, le retard atteint 21 jours, soit deux périodes complètes : ' +
      '200 FCFA de pénalité, et un solde de 10 200 FCFA.',
  ),
  h2('3.3. Plusieurs forages, une seule application'),
  p(
    "Un propriétaire qui exploite deux forages, ou un prestataire qui gère les forages de plusieurs " +
      "clients, doit pouvoir travailler sans mélanger les données. L'application est donc " +
      "multi-organisation : chaque compte est rattaché à une organisation, et toutes les données " +
      "portent cette marque. Un utilisateur ne voit jamais les abonnés d'une autre organisation.",
  ),
  h2('3.4. Une devise sans centimes'),
  p(
    "Les montants sont libellés en franc CFA (XOF). La devise ne comporte pas de subdivision : les " +
      "factures sont arrondies à l'unité, ce qui évite les montants du type « 12 345,67 FCFA » " +
      "impossibles à encaisser. L'application reste paramétrable pour une autre devise de la zone.",
  ),
  h2('3.5. Des documents à l’image de l’organisation'),
  p(
    "Le logo, la couleur d'accent, les mentions légales, la note de bas de facture et le libellé de " +
      "l'unité (m³) se règlent une fois pour toutes. Les factures et les reçus imprimés reprennent " +
      "automatiquement cette identité.",
  ),
  spacer(),
  h1('4. Bénéfices attendus'),
  table(
    ['Avant', 'Avec AquaFacture'],
    [
      ['Le carnet d’abonnés se perd ou s’abîme.', 'Les fiches sont enregistrées et consultables à tout moment.'],
      ['Les consommations sont recalculées à la main.', 'Le calcul est automatique et vérifiable.'],
      [
        'Les impayés ne sont suivis que de mémoire.',
        'Chaque facture porte son statut, son retard et sa pénalité.',
      ],
      [
        'Le caissier note les versements sur un cahier.',
        'Chaque règlement produit un reçu numéroté et met la facture à jour.',
      ],
      ['Le bilan mensuel se fait en fin de mois, difficilement.', 'Le tableau de bord est à jour en permanence.'],
    ],
    { widths: [45, 55] },
  ),
  spacer(),
  h1('5. Périmètre de la première version'),
  p("La version 1.0 livrée ici couvre l'ensemble du cycle de facturation et d'encaissement. Sont volontairement laissés pour la suite :"),
  bullet("la facturation automatique de masse en une seule action (aujourd’hui, facture par facture) ;"),
  bullet("l’envoi de la facture par SMS ou courriel depuis l’application ;"),
  bullet("la synchronisation hors ligne pour la saisie des relevés sur le terrain ;"),
  bullet("le paiement mobile intégré (l’application enregistre le mode et la référence, sans se connecter à l’opérateur)."),
  spacer(),
  h1('6. Comment lire les documents qui suivent'),
  p("Ce dossier est complété par quatre documents :"),
  numbered("le backlog et le suivi Scrum, qui décrivent le découpage du travail et son avancement ;"),
  numbered("la documentation technique, destinée à l’équipe qui installe et fait évoluer l’application ;"),
  numbered("le guide utilisateur, écrit pour être lu sans connaissances informatiques ;"),
  numbered("le journal des changements, tenu au fil des versions."),
  p(
    "Tous ces documents sont générés à partir du dépôt de code : ils peuvent être régénérés à tout " +
      "moment pour rester fidèles à ce qui est réellement livré.",
    { italics: true, color: '5A6B70', size: 20 },
  ),
];

const output = await saveDocument('../../docs/01-Dossier-de-presentation.docx', {
  title: 'Dossier de présentation',
  subtitle: 'Gestion des factures d’eau pour les propriétaires de forages',
  version: VERSION,
  date: DATE,
  author: AUTHOR,
  summary:
    "Pourquoi l’application existe, ce qu’elle permet de faire au quotidien et les choix qui ont " +
    "guidé sa conception.",
  body,
});

console.log('Document généré :', output);
