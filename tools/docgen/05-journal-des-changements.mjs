import { saveDocument, h1, h2, h3, p, bullet, table, callout, numbered, spacer, rich } from './lib.mjs';

const VERSION = '1.2';
const DATE = '20 novembre 2026';
const AUTHOR = 'Équipe projet AquaFacture';

const body = [
  h1('1. Pourquoi ce journal'),
  p(
    "Ce document raconte ce qui a été construit, corrigé et appris entre le premier jour du projet et " +
      "la version que vous avez entre les mains. Il ne remplace pas la documentation technique : il " +
      "explique le chemin parcouru, les hésitations, les choix assumés et les vérifications menées.",
  ),
  p(
    "Il est écrit pour trois lecteurs : le commanditaire qui veut savoir où en est le projet, le " +
      "développeur qui reprendra le code, et l'utilisateur curieux de comprendre pourquoi l'application " +
      "se comporte d'une certaine manière.",
  ),
  callout(
    'Ce qui a changé depuis la version 1.1',
    "L'inscription en libre-service crée une organisation et son administrateur depuis la page de " +
      "connexion. Le rapport mensuel est désormais générable en PDF à la demande. L'interface ne " +
      "propose plus que le rôle administrateur, les confirmations passent par des modales intégrées, " +
      "et tous les écrans ont été contrôlés sur petit écran. Le scénario API couvre 26 vérifications.",
  ),
  spacer(),

  h1('2. La chronologie en un coup d’œil'),
  table(
    ['Étape', 'Ce qui a été fait', 'Résultat'],
    [
      [
        'Cadrage',
        'Entretiens, liste des besoins, arbitrage des priorités : back-end d’abord, interface ensuite.',
        'Périmètre clair : clients, compteurs, relevés, factures, encaissements, rapports, paramètres.',
      ],
      [
        'Socle',
        'Installation de Java 17, Node, PostgreSQL 18, Git. Création du dépôt et des deux projets.',
        'Un environnement reproductible, sans dépendance à l’ancien projet VB.NET.',
      ],
      [
        'Sprint 1 — back-end',
        'Domaine, sécurité JWT, services métier, API REST, PDF, migrations, données de démonstration.',
        '76 fichiers source, application démarrée, 26 vérifications API au vert.',
      ],
      [
        'Sprint 2 — interface',
        'Design system, traduction français/anglais, thème clair/sombre, coquille de navigation.',
        'Une base visuelle cohérente, sans framework UI externe.',
      ],
      [
        'Sprint 3 — écrans métier',
        'Dashboard, clients, compteurs, relevés, factures, encaissements, rapports, paramètres, utilisateurs, organisations, profil.',
        'Tous les écrans prévus sont codés et compilent.',
      ],
      [
        'Stabilisation',
        'Corrections de connexion, de numérotation, de suppression, test de pénalité sur facture en retard.',
        'Build de production réussi, proxy de développement opérationnel.',
      ],
      [
        'Version 1.2',
        'Inscription, rapport mensuel PDF, rôle administrateur unique, modales de validation, responsive.',
        'API validée en 26 points, écrans contrôlés de 320 à 1440 px.',
      ],
    ],
    { widths: [14, 50, 36] },
  ),
  spacer(),

  h1('3. Sprint 0 — poser des fondations solides'),
  h2('3.1. Un environnement sans mauvaise surprise'),
  p(
    "La première décision a été de repartir d'un environnement neuf plutôt que de moderniser " +
      "l'application VB.NET existante. Ce choix évite de traîner des dépendances anciennes et permet " +
      "d'utiliser les versions stables actuelles : Java 17, Spring Boot 4, Angular 22 et PostgreSQL 18.",
  ),
  bullet("Java 17.0.11 et Maven 3.10, avec le wrapper fourni dans le dépôt."),
  bullet("Node 24.21 et npm 11.19 pour l'interface."),
  bullet("PostgreSQL 18.6, service Windows démarré automatiquement, base et rôle dédiés."),
  bullet("Git 2.45, dépôt local initialisé, aucun commit automatique."),
  p(
    "L'ancien projet reste intact dans son dossier. Rien n'a été supprimé : la migration se fait " +
      "progressivement, et l'ancien outil peut encore servir de référence.",
  ),

  h2('3.2. Base de données et multi-tenant'),
  p(
    "Un propriétaire de forage peut gérer plusieurs sites, et plusieurs propriétaires peuvent utiliser " +
      "la même application. La base est donc partagée, avec une colonne tenant_id sur chaque table " +
      "métier. Chaque requête est filtrée par le tenant de l'utilisateur connecté, et les services " +
      "vérifient systématiquement cette frontière.",
  ),
  rich([
    { text: "Pourquoi ne pas créer une base par client ? ", bold: true },
    {
      text:
        "Parce que les sauvegardes, les migrations et la supervision deviennent vite ingérables. Le " +
        "modèle partagé reste simple tant que l'isolation est contrôlée à un seul endroit.",
    },
  ]),
  p(
    "Trois migrations Flyway construisent le schéma : les tables de référence et de sécurité, les " +
      "objets métier (clients, compteurs, relevés, factures, paiements), puis les paramètres et index " +
      "de performance. Les données de démonstration sont chargées uniquement avec le profil dev.",
  ),

  h2('3.3. Les choix qui structurent le reste'),
  table(
    ['Décision', 'Raison', 'Conséquence pratique'],
    [
      ['Devise XOF, sans décimales', 'Contexte ouest-africain, montants ronds.', 'Les factures affichent des FCFA entiers.'],
      ['Consommation par relevé d’index', 'Correspond au geste réel sur le terrain.', 'L’agent saisit l’ancien et le nouvel index ; le calcul est automatique.'],
      ['Facture PDF générée côté serveur', 'Rendu identique partout, archivable.', 'Une bibliothèque OpenPDF, pas d’impression navigateur aléatoire.'],
      ['Numéro attribué à la mise en paiement', 'Un brouillon peut encore changer.', 'Aucun trou de numérotation dans les factures émises.'],
      ['Pénalités par paliers de 10 jours', 'Règle simple à expliquer aux abonnés.', 'Paramétrable : taux, périodicité, base, plafond.'],
    ],
    { widths: [26, 32, 42] },
  ),
  spacer(),

  h1('4. Sprint 1 — le moteur métier'),
  h2('4.1. Ce que fait le back-end'),
  p(
    "Le back-end porte toute la logique : il ne fait pas confiance à l'interface pour calculer un " +
      "montant, un solde ou une pénalité. Chaque contrôle important est refait côté serveur.",
  ),
  bullet("Authentification JWT, mots de passe hachés, rôles et permissions par endpoint."),
  bullet("Inscription publique : organisation, paramètres par défaut et compte administrateur créés en une transaction, puis connexion immédiate."),
  bullet("Gestion des clients : création, modification, blocage, réactivation, suppression protégée."),
  bullet("Gestion des compteurs : un seul client par compteur, entretien à six mois, suppression refusée si affecté."),
  bullet("Relevés : index précédent et actuel, consommation calculée, contrôle de cohérence."),
  bullet("Factures : brouillon, mise en paiement, annulation, suppression encadrée, totaux et lignes détaillées."),
  bullet("Encaissements : règlements partiels ou totaux, reçus PDF, passage automatique en payée."),
  bullet("Rapports : consommation mensuelle de tous les clients, bilan global par client sur une période libre, PDF mensuel généré côté serveur."),
  bullet("Tâche planifiée quotidienne : bascule des factures en impayé et recalcul des pénalités."),

  h2('4.2. La règle de pénalité, expliquée simplement'),
  p(
    "À partir de la date limite de paiement, chaque période complète de dix jours déclenche un palier. " +
      "Un palier vaut un pourcentage du montant de la facture ou du solde restant dû, selon le réglage. " +
      "Le nombre de paliers peut être plafonné.",
  ),
  callout(
    'Exemple vérifié sur l’API',
    'Facture de 3 000 FCFA, limite dépassée de 25 jours, taux de 2 % par palier de 10 jours, base « solde ». ' +
      'Deux paliers complets : la pénalité vaut 120 FCFA et le total passe à 3 120 FCFA.',
  ),
  p(
    "Ce calcul a été testé en conditions réelles en créant une facture avec une date limite dans le " +
      "passé, puis en la mettant en paiement. Le résultat correspond au calcul attendu, et la facture " +
      "de test a été annulée puis supprimée pour ne pas polluer les données.",
  ),

  h2('4.3. Sécurité et traçabilité'),
  p(
    "Spring Security protège chaque route. Le jeton JWT contient l'utilisateur, son rôle et son " +
      "organisation ; un filtre le valide à chaque requête. Les opérations sensibles sont journalisées : " +
      "création, modification, suppression, changement de statut.",
  ),
  table(
    ['Rôle proposé dans l’interface', 'Ce qu’il peut faire'],
    [
      ['Administrateur plateforme', 'Gérer les organisations et les comptes de la plateforme.'],
      ['Administrateur d’organisation', 'Gérer les clients, les tarifs, les utilisateurs et les rapports de son organisation.'],
    ],
    { widths: [30, 70] },
  ),
  p(
    "Les autres rôles historiques de l'API ne sont plus proposés à la création d'un compte : " +
      "l'interface crée uniquement des administrateurs rattachés à leur organisation.",
  ),
  spacer(),

  h1('5. Sprint 2 et 3 — l’interface'),
  h2('5.1. Une identité visuelle sobre'),
  p(
    "L'interface a été construite sans framework UI ni bibliothèque de graphiques. Les composants " +
      "sont écrits à la main, les icônes sont des SVG intégrés et les courbes sont dessinées en SVG. " +
      "Le résultat pèse moins lourd, se personnalise facilement et évite les dépendances qui cassent " +
      "au fil des mises à jour.",
  ),
  bullet("Thème clair et sombre, mémorisé par utilisateur."),
  bullet("Six couleurs d'accent au choix, appliquées instantanément."),
  bullet("Traduction français / anglais à l'exécution, sans rechargement."),
  bullet("Densité d'affichage confortable ou compacte."),
  bullet("Mise en page responsive, lisible sur ordinateur, tablette et téléphone dès 320 px."),

  h2('5.2. Les écrans livrés'),
  table(
    ['Écran', 'Contenu principal'],
    [
      ['Connexion', 'Onglets Connexion et Inscription, code d’organisation, identifiant, mot de passe, aide à la saisie.'],
      ['Tableau de bord', 'Cartes de synthèse, courbe sur douze mois, répartition par statut, gros consommateurs, factures en retard.'],
      ['Clients', 'Liste, recherche, filtres, fiche détaillée, formulaire, blocage et réactivation.'],
      ['Compteurs', 'Parc, statut, affectation, entretien, historique.'],
      ['Relevés', 'Saisie par compteur, index précédent pré-rempli, consommation calculée, contrôle d’erreur.'],
      ['Factures', 'Liste filtrable, formulaire avec aperçu des totaux, détail, mise en paiement, annulation, PDF.'],
      ['Encaissements', 'Saisie d’un règlement, reçu PDF, historique par facture.'],
      ['Rapports', 'Onglet mensuel, onglet bilan par client, rapport mensuel PDF, exports CSV, classement par consommation.'],
      ['Paramètres', 'Tarifs, frais, pénalités, numérotation, identité des documents, aperçu immédiat.'],
      ['Utilisateurs', 'Comptes de l’organisation, rôles, réinitialisation de mot de passe.'],
      ['Organisations', 'Réservé à la plateforme : création, activation, statistiques par organisation.'],
      ['Profil', 'Informations personnelles, changement de mot de passe, préférences d’affichage.'],
    ],
    { widths: [22, 78] },
  ),

  h2('5.3. Détails qui changent le quotidien'),
  bullet("Le code d’organisation est vérifié avant la connexion, avec un message clair s’il est inconnu."),
  bullet("La casse du code n’a plus d’importance : SAHEL, sahel et Sahel ouvrent la même porte."),
  bullet("Les montants sont arrondis à l’unité et affichés avec le séparateur local."),
  bullet("Les actions sensibles demandent une confirmation et proposent une explication."),
  bullet("Les confirmations et les saisies courtes passent par une modale intégrée, accessible au clavier."),
  bullet("Sur petit écran, les tableaux deviennent des fiches avec des libellés devant chaque valeur."),
  bullet("Les erreurs du serveur sont traduites en phrases utiles, pas en codes techniques."),
  spacer(),

  h1('6. Corrections et ajustements'),
  p(
    "Un journal honnête doit aussi raconter les erreurs. Voici les principales corrections apportées " +
      "pendant la construction, avec ce qui se passait avant et ce qui se passe maintenant.",
  ),
  table(
    ['Sujet', 'Avant', 'Après'],
    [
      [
        'Connexion de démonstration',
        'Le code d’organisation était obligatoire et la casse bloquait certains comptes.',
        'Le code est optionnel pour la plateforme, la recherche ignore la casse, l’encart d’aide est correct.',
      ],
      [
        'Code client',
        'Le code saisi par l’utilisateur était remplacé par un code automatique.',
        'Le code fourni est conservé ; un code est généré seulement s’il manque.',
      ],
      [
        'Affectation d’un compteur',
        'Un compteur pouvait être rattaché à deux clients.',
        'La seconde affectation est refusée avec un message explicite.',
      ],
      [
        'Suppression d’un compteur',
        'La suppression était possible même avec un client rattaché.',
        'Elle est refusée tant que le compteur est affecté.',
      ],
      [
        'Entretien compteur',
        'La date du prochain entretien restait vide.',
        'Elle est fixée à six mois après l’intervention.',
      ],
      [
        'Numérotation des factures',
        'Un numéro pouvait être consommé par un simple brouillon.',
        'Le numéro n’est attribué qu’à la mise en paiement.',
      ],
      [
        'Suppression de facture',
        'Une facture émise pouvait disparaître, faussant les rapports.',
        'Seuls les brouillons et les factures annulées peuvent être supprimés.',
      ],
      [
        'Dates à l’export',
        'Les dates partaient en format technique dans le JSON.',
        'Le format ISO lisible est conservé, sans réglage superflu.',
      ],
      [
        'Installation de l’interface',
        'Le registre npm renvoyait parfois une erreur passagère sur un paquet.',
        'L’installation a été relancée avec reprise et cache local ; elle aboutit désormais.',
      ],
      [
        'Compilation Angular',
        'Quelques pipes et directives manquaient dans les nouveaux écrans.',
        'Le build de production passe sans erreur, avec seulement des avertissements nettoyés.',
      ],
      [
        'Rôles proposés',
        'Tous les rôles de l’API étaient affichés dans la gestion des utilisateurs.',
        'Seul le rôle administrateur reste proposé ; le rôle est forcé côté serveur et à l’envoi du formulaire.',
      ],
      [
        'Dialogues de validation',
        'Les confirmations et les mots de passe utilisaient window.confirm et window.prompt.',
        'Une modale globale, traduite et utilisable au clavier, remplace les boîtes natives.',
      ],
      [
        'Rapport mensuel',
        'La consommation mensuelle ne pouvait être qu’un tableau ou un export CSV.',
        'Un PDF paginé, à l’en-tête de l’organisation, est généré à la demande par le back-end.',
      ],
      [
        'Petits écrans',
        'Les tableaux débordaient horizontalement sur téléphone.',
        'Les colonnes deviennent des fiches libellées ; aucun débordement mesuré de 320 à 1440 px.',
      ],
    ],
    { widths: [22, 39, 39] },
  ),
  spacer(),

  h1('7. Vérifications menées'),
  h2('7.1. Test de bout en bout de l’API'),
  p(
    "Un scénario complet de 26 vérifications a été exécuté sur l'API réelle, avec un vrai jeton et " +
      "la vraie base. Il couvre le parcours d'un gestionnaire, du paramétrage jusqu'à l'impression.",
  ),
  table(
    ['Vérification', 'Résultat'],
    [
      ['Connexion des trois profils de démonstration', 'OK'],
      ['Inscription d’une organisation et connexion immédiate', 'OK, données de test supprimées'],
      ['Lecture et mise à jour des paramètres', 'OK'],
      ['Création, modification, entretien et suppression d’un compteur', 'OK'],
      ['Refus d’une double affectation de compteur', 'OK'],
      ['Création, modification, blocage, réactivation et recherche d’un client', 'OK'],
      ['Création et modification d’un relevé', 'OK'],
      ['Création, mise en paiement, encaissement et passage en payée', 'OK'],
      ['Génération du PDF de facture et du reçu', 'OK'],
      ['Tableau de bord, rapport mensuel et rapport par client', 'OK'],
      ['PDF mensuel : en-tête, tableau, totaux et pied de page', 'OK, texte et colonnes contrôlés'],
      ['Liste des utilisateurs', 'OK'],
      ['Pénalité après 25 jours de retard', '2 paliers, 120 FCFA, total 3 120 FCFA'],
      ['Nettoyage des données de test', 'OK'],
    ],
    { widths: [66, 34] },
  ),

  h2('7.2. Compilation et démarrage'),
  bullet("Back-end : mvn -o -B -DskipTests package, build réussi, jar exécutable produit."),
  bullet("Application démarrée en profil dev : Tomcat sur le port 8080, contexte /api, migrations appliquées."),
  bullet("Front-end : npm run build, build de production réussi, tous les écrans en chargement différé."),
  bullet("Serveur de développement : proxy /api vers le back-end, connexion réelle vérifiée depuis le port 4200."),
  bullet("Interface : aucun débordement horizontal mesuré à 320, 390, 768 et 1440 px sur les écrans principaux, les détails et les modales."),
  spacer(),

  h1('8. Ce qui reste à faire'),
  p(
    "Le produit est utilisable et cohérent, mais un logiciel de gestion ne s'arrête jamais vraiment. " +
      "Les prochaines étapes sont classées par ordre de priorité.",
  ),
  numbered("Faire relire les écrans par un gestionnaire de forage et ajuster les libellés métier."),
  numbered("Ajouter des tests automatisés sur les règles de facturation et de pénalité, pour sécuriser les évolutions."),
  numbered("Vérifier le rendu des PDF sur une imprimante réelle et ajuster les marges si besoin."),
  numbered("Préparer la sauvegarde automatique de la base et la procédure de restauration."),
  numbered("Documenter la mise en production : variables d’environnement, HTTPS, service Windows."),
  numbered("Ajouter l’envoi de factures par courriel ou messagerie, si le besoin se confirme."),
  callout(
    'Notre recommandation',
    "Avant d’ouvrir l’application à tous les abonnés, organisez une semaine d’essai avec deux ou trois " +
      "clients réels. Les remarques de terrain valent mieux que dix réunions.",
  ),
  spacer(),

  h1('9. Annexes utiles'),
  h2('9.1. Comptes de démonstration'),
  table(
    ['Organisation', 'Code', 'Identifiant', 'Mot de passe'],
    [
      ['Forage Sahel', 'forage-sahel', 'sahel', 'Sahel@123'],
      ['Forage Kara', 'forage-kara', 'kara', 'Kara@123'],
      ['Plateforme', '(vide)', 'admin', 'Admin@123'],
    ],
    { widths: [28, 24, 24, 24] },
  ),
  p(
    "Ces comptes servent uniquement à la démonstration. Ils doivent être désactivés ou modifiés avant " +
      "toute mise en production.",
    { italics: true, color: '5A6B70' },
  ),

  h2('9.2. Commandes courantes'),
  table(
    ['Besoin', 'Commande'],
    [
      ['Compiler le back-end', 'mvn -o -B -DskipTests package'],
      ['Démarrer le back-end', 'java -jar target/backend-0.0.1-SNAPSHOT.jar --spring.profiles.active=dev'],
      ['Installer l’interface', 'npm install'],
      ['Démarrer l’interface', 'npm start'],
      ['Compiler l’interface', 'npm run build'],
      ['Générer les documents Word', 'node build-all.mjs'],
    ],
    { widths: [34, 66] },
  ),

  h2('9.3. Arborescence du dépôt'),
  table(
    ['Dossier', 'Contenu'],
    [
      ['backend/', 'API Spring Boot, migrations, PDF, données de démonstration.'],
      ['frontend/', 'Application Angular, design system, traduction, écrans.'],
      ['docs/', 'Documents Word générés (présentation, backlog, technique, guide, journal).'],
      ['tools/docgen/', 'Générateurs de documents et bibliothèque de mise en forme.'],
      ['scripts/', 'Scripts de démarrage et d’installation.'],
    ],
    { widths: [24, 76] },
  ),
  spacer(),
  p(
    "Ce journal sera mis à jour à chaque étape importante. La version du document suit celle de " +
      "l'application : si le numéro change, c'est qu'il s'est passé quelque chose.",
    { italics: true, color: '5A6B70' },
  ),
];

const output = await saveDocument('../../docs/05-Journal-des-changements.docx', {
  title: 'Journal des changements',
  subtitle: 'Ce qui a été construit, corrigé et appris',
  version: VERSION,
  date: DATE,
  author: AUTHOR,
  summary:
    "Un récit de projet sans langue de bois : les étapes, les décisions, les erreurs corrigées et les " +
    "vérifications menées avant de vous confier cette version.",
  body,
});

console.log('Document généré :', output);
