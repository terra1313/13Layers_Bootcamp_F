import { saveDocument, h1, h2, h3, p, bullet, table, callout, numbered, spacer } from './lib.mjs';

const VERSION = '1.1';
const DATE = '20 novembre 2026';
const AUTHOR = 'Équipe projet AquaFacture';

const body = [
  h1('1. Avant de commencer'),
  p(
    "AquaFacture s'utilise dans un navigateur, sans rien installer sur l'ordinateur. Vous avez " +
      "besoin de trois informations remises par l'administrateur : le code de votre organisation " +
      "(par exemple SAHEL), votre identifiant et votre mot de passe.",
  ),
  callout(
    'À faire dès la première connexion',
    'Changez votre mot de passe depuis votre profil, puis vérifiez que le prix du m³ et les frais ' +
      'sont corrects dans les paramètres. Une facture émise ne peut plus être modifiée : autant ' +
      'partir des bons montants.',
  ),
  h2('1.1. Se connecter'),
  numbered("Ouvrez l’adresse de l’application dans votre navigateur."),
  numbered("Saisissez le code de l’organisation. L’application vérifie qu’il existe avant d’aller plus loin."),
  numbered("Saisissez votre identifiant et votre mot de passe, puis validez."),
  numbered("Vous arrivez sur le tableau de bord."),
  p(
    "Si le message indique que le code d'organisation est inconnu, vérifiez l'orthographe avant " +
      "d'appeler l'administrateur : c'est la cause la plus fréquente.",
  ),
  h2('1.2. Créer son organisation'),
  numbered("Sur l'écran de connexion, choisissez l'onglet « S'inscrire »."),
  numbered("Saisissez le nom de votre forage. Le code d'organisation est proposé automatiquement ; vous pouvez le remplacer."),
  numbered("Renseignez votre nom, votre identifiant, un mot de passe d'au moins huit caractères et sa confirmation."),
  numbered("Validez : l'organisation, ses paramètres et votre compte administrateur sont créés, et vous arrivez directement sur le tableau de bord."),
  p(
    "Le code doit contenir au moins trois caractères, en minuscules, avec des tirets entre les mots. " +
      "Il servira ensuite à vous connecter et à vos collaborateurs. Choisissez-le donc court et facile à dicter.",
  ),
  spacer(),
  h1('2. Se repérer dans l’application'),
  p("Le menu de gauche donne accès aux six espaces de travail, dans l'ordre du quotidien :"),
  table(
    ['Menu', 'À quoi ça sert', 'Quand y aller'],
    [
      ['Tableau de bord', 'Vue d’ensemble : chiffres clés, évolution, impayés.', 'Le matin, pour savoir où l’on en est.'],
      ['Clients', 'Fiches des abonnés, blocage, réactivation.', 'À l’arrivée d’un nouvel abonné, ou pour rechercher un client.'],
      ['Compteurs', 'Parc de compteurs et entretiens.', 'À l’installation ou lors d’une intervention.'],
      ['Relevés', 'Saisie des index et calcul de la consommation.', 'À chaque tournée de relevé.'],
      ['Factures', 'Création, mise en paiement, impression, annulation.', 'Après les relevés.'],
      ['Encaissements', 'Règlements et reçus.', 'À chaque versement d’un client.'],
      ['Rapports', 'Consommation mensuelle, bilan par client et PDF mensuel.', 'En fin de mois, ou pour préparer une réunion.'],
      ['Paramètres', 'Frais, pénalités, numérotation, logo, couleur.', 'Au démarrage, puis quand les tarifs changent.'],
      ['Utilisateurs', 'Comptes administrateurs de l’organisation.', 'Quand une personne rejoint la gestion du forage.'],
      ['Profil', 'Mot de passe et préférences d’affichage.', 'À la prise en main, puis quand besoin.'],
    ],
  ),
  p(
    "En haut à droite, vous trouvez le sélecteur de langue (français / anglais), le bouton de thème " +
      "(clair / sombre) et votre profil. Vos choix sont mémorisés : vous les retrouverez à la " +
      "prochaine connexion.",
  ),
  spacer(),
  h1('3. Le tableau de bord'),
  p(
    "Le tableau de bord répond à trois questions : combien ai-je facturé, combien ai-je encaissé, et " +
      "combien me doit-on ?",
  ),
  bullet("Les cartes du haut affichent le nombre de clients, le montant facturé, le montant encaissé, le solde impayé et les pénalités cumulées."),
  bullet("La courbe présente les douze derniers mois : consommation et montant facturé."),
  bullet("Le camembert répartit les factures par statut : brouillon, à payer, impayée, payée, annulée."),
  bullet("La liste de droite classe les dix plus gros consommateurs du mois."),
  bullet("La liste des factures en retard montre les clients à relancer en priorité."),
  p(
    "Un clic sur un chiffre ouvre la liste correspondante : le tableau de bord n'est pas une " +
      "impasse, il sert de point de départ.",
  ),
  spacer(),
  h1('4. Les clients'),
  h2('4.1. Ajouter un abonné'),
  numbered("Menu Clients, puis bouton « Nouveau client »."),
  numbered("Renseignez le nom, le prénom, le téléphone et le quartier. Le code client est proposé automatiquement, mais vous pouvez le modifier."),
  numbered("Indiquez la date de raccordement."),
  numbered("Si un compteur est déjà posé, saisissez son numéro de série et sa date d’installation."),
  numbered("Enregistrez : la fiche s’ouvre avec l’historique vide."),
  p(
    "Deux clients ne peuvent pas avoir le même code ni le même numéro de compteur. Si " +
      "l'application refuse, c'est qu'un autre abonné utilise déjà cette valeur : cherchez-le dans " +
      "la liste avant de forcer.",
  ),
  h2('4.2. Rechercher un client'),
  p(
    "La barre de recherche du menu Clients accepte le nom, le prénom, le code, le téléphone ou le " +
      "quartier. La recherche ignore les majuscules et les accents. Vous pouvez la combiner avec le " +
      "filtre de statut pour retrouver, par exemple, tous les clients bloqués d'un quartier.",
  ),
  h2('4.3. Bloquer et réactiver'),
  p(
    "Le blocage sert à suspendre un abonné en retard de paiement sans supprimer son historique. Un " +
      "client bloqué reste visible et ses factures existantes restent dues ; il ne peut simplement " +
      "plus recevoir de nouvelle facture. Le bouton bascule entre « Bloquer » et « Réactiver », et " +
      "l'opération est tracée dans le journal.",
  ),
  callout(
    'Attention',
    'Un client qui a déjà des factures ne peut pas être supprimé. C’est une protection : effacer la ' +
      'fiche effacerait l’historique des sommes dues. Utilisez le blocage.',
  ),
  spacer(),
  h1('5. Les compteurs'),
  p(
    "Chaque compteur possède un numéro de série, un type, un diamètre, une date d'installation et " +
      "un statut. La fiche indique le dernier index connu et la date du prochain entretien.",
  ),
  numbered("Menu Compteurs, puis « Nouveau compteur »."),
  numbered("Saisissez le numéro de série, le diamètre et la date d’installation, et rattachez le compteur à un client."),
  numbered("Enregistrez. Le compteur apparaît dans la fiche du client."),
  p(
    "Pour enregistrer un entretien, ouvrez la fiche du compteur et utilisez « Entretien ». La date " +
      "du dernier entretien est mise à jour et la prochaine échéance est calculée automatiquement. " +
      "Un compteur qui porte déjà des relevés ne peut pas être supprimé, mais il peut être passé " +
      "« hors service ».",
  ),
  spacer(),
  h1('6. Les relevés'),
  p(
    "Le relevé est le cœur de la facturation. Vous saisissez deux chiffres, l'application fait le " +
      "reste.",
  ),
  numbered("Menu Relevés, puis « Nouveau relevé »."),
  numbered("Choisissez le compteur : le client et le dernier index connu s’affichent."),
  numbered("Saisissez l’index actuel, et vérifiez l’index précédent proposé."),
  numbered("Indiquez la période (début et fin) et la date du relevé."),
  numbered("Enregistrez : la consommation est calculée et affichée."),
  table(
    ['Situation', 'Ce que fait l’application'],
    [
      ['Index actuel inférieur à l’index précédent', 'Refus, avec un message : le compteur a peut-être été changé ou l’index mal recopié.'],
      ['Deuxième relevé sur la même période', 'Refus, pour éviter de facturer deux fois la même consommation.'],
      ['Période qui chevauche un relevé existant', 'Avertissement puis refus.'],
      ['Consommation nulle', 'Accepté : le client n’a pas consommé, la redevance fixe reste due.'],
    ],
  ),
  p(
    "Un relevé déjà facturé ne peut plus être supprimé : il faut d'abord annuler la facture " +
      "concernée. Cette règle évite qu'une facture perde sa justification.",
  ),
  spacer(),
  h1('7. Les factures'),
  h2('7.1. Créer une facture'),
  numbered("Menu Factures, puis « Nouvelle facture »."),
  numbered("Choisissez le client, puis éventuellement le relevé à facturer. Les index, la période et la consommation se remplissent seuls."),
  numbered("Vérifiez le prix du m³, la redevance fixe, les frais d’entretien et la remise. Ils viennent des paramètres, mais restent modifiables pour cette facture."),
  numbered("Fixez la date d’émission et la date limite de paiement. Par défaut, la date limite est calculée à partir du délai paramétré."),
  numbered("Enregistrez : la facture est en brouillon."),
  p(
    "Le brouillon est un vrai document de travail : vous pouvez le modifier autant que nécessaire. " +
      "Il n'a pas encore de numéro et n'apparaît pas dans la comptabilité.",
  ),
  h2('7.2. Mettre en paiement'),
  p(
    "Le bouton « Mettre à payer » attribue un numéro définitif à la facture et la rend non " +
      "modifiable. C'est le moment où le document devient une créance pour le client. Vérifiez les " +
      "montants avant de cliquer : après, seule une annulation permet de revenir en arrière.",
  ),
  table(
    ['Statut', 'Signification', 'Ce que vous pouvez faire'],
    [
      ['Brouillon', 'Facture en préparation, sans numéro.', 'Modifier, supprimer.'],
      ['À payer', 'Facture émise, dans le délai de paiement.', 'Encaisser, imprimer.'],
      ['Impayée', 'Date limite dépassée ; pénalités recalculées.', 'Encaisser, imprimer, relancer.'],
      ['Payée', 'Solde à zéro.', 'Imprimer, consulter le reçu.'],
      ['Annulée', 'Facture émise par erreur.', 'Consulter (elle n’est plus due).'],
    ],
  ),
  h2('7.3. Imprimer une facture'),
  p(
    "Le bouton « Imprimer » de la fiche génère un PDF A4 prêt à imprimer ou à envoyer. Le document " +
      "reprend le logo, les coordonnées et la couleur de votre organisation, le détail des lignes, " +
      "les pénalités calculées, les règlements déjà reçus et le solde restant. Il porte un numéro et " +
      "une date : c'est ce document que le client peut conserver.",
  ),
  h2('7.4. Annuler une facture'),
  p(
    "Une facture émise par erreur peut être annulée, à condition qu'elle n'ait pas été payée. " +
      "Indiquez le motif : il reste dans la fiche et dans le journal. Une facture payée ne peut pas " +
      "être annulée ; il faut d'abord supprimer le règlement, puis annuler la facture, puis " +
      "encaisser à nouveau si le client a effectivement payé.",
  ),
  spacer(),
  h1('8. Les encaissements'),
  numbered("Ouvrez la facture concernée ou le menu Encaissements."),
  numbered("Saisissez le montant reçu. Il ne peut pas dépasser le solde restant dû."),
  numbered("Choisissez le mode (espèces, mobile money, virement, chèque) et, si besoin, la référence de l’opération."),
  numbered("Validez : un reçu numéroté est généré et le solde de la facture diminue."),
  p(
    "Un versement partiel est accepté : la facture reste « à payer » ou « impayée » jusqu'au " +
      "paiement du solde. Dès que le solde atteint zéro, le statut passe automatiquement à " +
      "« payée » et vous pouvez imprimer le reçu.",
  ),
  callout(
    'Erreur de saisie',
    'Un règlement saisi sur la mauvaise facture se supprime depuis la fiche de la facture. Le solde ' +
      'et le statut sont recalculés immédiatement. Si la facture était passée à « payée », elle ' +
      'redevient « impayée » ou « à payer » selon la date.',
  ),
  spacer(),
  h1('9. Les rapports'),
  h2('9.1. Consommation mensuelle de tous les clients'),
  p(
    "Ce rapport présente, pour un mois donné, chaque client avec sa consommation, le montant " +
      "facturé, le montant encaissé et son solde. Le tri par consommation décroissante fait " +
      "ressortir les gros consommateurs ; le total en bas de tableau donne la consommation du " +
      "réseau sur le mois.",
  ),
  h2('9.2. Rapport global par client'),
  p(
    "Choisissez un client et une période : l'application affiche son nombre de factures, sa " +
      "consommation totale, sa moyenne mensuelle, le montant facturé, encaissé et son solde. C'est " +
      "le document à sortir lorsqu'un client conteste sa situation.",
  ),
  h2('9.3. Générer le rapport mensuel en PDF'),
  numbered("Dans l'onglet du rapport mensuel, choisissez l'année et le mois souhaités."),
  numbered("Cliquez sur « Générer le rapport PDF »."),
  numbered("Le fichier est téléchargé par votre navigateur ; vous pouvez l'imprimer ou le transmettre à vos associés."),
  p(
    "Le PDF reprend le nom de votre organisation, la période, une synthèse, le détail par client, " +
      "les totaux et un pied de page numéroté. Les libellés suivent la langue choisie dans les paramètres.",
  ),
  spacer(),
  h1('10. Les paramètres'),
  p(
    "Les paramètres se règlent une fois, puis servent à toutes les factures suivantes. Ils ne " +
      "modifient jamais les factures déjà émises : c'est ce qui garantit qu'un changement de tarif " +
      "ne réécrit pas le passé.",
  ),
  table(
    ['Paramètre', 'Effet'],
    [
      ['Prix du m³', 'Montant appliqué à chaque mètre cube consommé.'],
      ['Redevance fixe', 'Montant dû chaque mois, même sans consommation.'],
      ['Entretien compteur', 'Frais ajoutés à chaque facture.'],
      ['Consommation minimum facturable', 'Plancher appliqué si le compteur n’a pas bougé.'],
      ['Remise', 'Montant déduit du sous-total.'],
      ['Taxe', 'Taux et libellé appliqués au sous-total.'],
      ['Pénalité', 'Taux, périodicité (10 jours par défaut), base de calcul, plafond.'],
      ['Délai de paiement', 'Nombre de jours entre l’émission et la date limite.'],
      ['Préfixes', 'Préfixes des numéros de facture et de reçu.'],
      ['Identité', 'Logo, couleur d’accent, mentions légales, pied de page, unité affichée.'],
    ],
  ),
  h2('10.1. Changer de thème et de langue'),
  p(
    "Le bouton de thème bascule entre clair et sombre ; le sélecteur de langue passe du français à " +
      "l'anglais. Les deux choix s'appliquent immédiatement et sont conservés sur votre profil. Le " +
      "thème sombre est pensé pour les relevés du soir, moins fatigant pour les yeux.",
  ),
  spacer(),
  h1('11. Questions fréquentes'),
  h3('J’ai émis une facture avec un mauvais montant, que faire ?'),
  p("Si elle n’est pas payée, annulez-la avec un motif, puis créez-en une nouvelle. Si elle est payée, supprimez d’abord le règlement."),
  h3('Le client conteste sa consommation.'),
  p("Ouvrez son relevé : l’index précédent, l’index actuel et la période sont affichés. Si l’index a été mal recopié, corrigez le relevé avant la facturation. Si la facture est déjà émise, annulez-la et refacturez."),
  h3('Je ne vois pas un client dans la liste.'),
  p("Vérifiez le filtre de statut et la recherche : un client bloqué ou inactif n’apparaît pas si le filtre est sur « Actifs »."),
  h3('Le tableau de bord affiche des montants différents de mes calculs.'),
  p("Le tableau de bord inclut les pénalités et exclut les factures annulées. Un écart de quelques centaines de francs vient souvent d’une facture impayée dont la pénalité a été recalculée cette nuit."),
  h3('Puis-je travailler sans connexion Internet ?'),
  p("Pas encore. L’application a besoin du serveur pour enregistrer les données. Une saisie hors ligne est prévue pour une version ultérieure."),
  spacer(),
  h1('12. En cas de problème'),
  p("Notez trois éléments avant d’appeler l’administrateur :"),
  numbered("l’écran où le problème est apparu ;"),
  numbered("le message affiché, mot pour mot ;"),
  numbered("l’action que vous veniez de faire (par exemple : « mise en paiement de la facture du client KOFFI »)."),
  p(
    "Ces trois informations permettent de retrouver l'opération dans le journal et de corriger sans " +
      "perdre de données.",
    { italics: true, color: '5A6B70' },
  ),
];

const output = await saveDocument('../../docs/04-Guide-utilisateur.docx', {
  title: 'Guide utilisateur',
  subtitle: 'Prendre en main AquaFacture, écran par écran',
  version: VERSION,
  date: DATE,
  author: AUTHOR,
  summary:
    'Un mode d’emploi écrit pour le terrain : gestes du quotidien, cas fréquents et réponses aux questions courantes.',
  body,
});

console.log('Document généré :', output);
