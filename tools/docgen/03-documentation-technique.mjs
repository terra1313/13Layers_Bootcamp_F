import { saveDocument, h1, h2, h3, p, bullet, table, callout, code, numbered, spacer } from './lib.mjs';

const VERSION = '1.1';
const DATE = '20 novembre 2026';
const AUTHOR = 'Équipe projet AquaFacture';

const body = [
  h1('1. Vue d’ensemble'),
  p(
    "AquaFacture est une application web composée de deux parties : une interface Angular exécutée " +
      "dans le navigateur, et une API REST Java Spring Boot qui porte toute la logique métier et " +
      "l'accès à la base PostgreSQL. Les deux parties sont indépendantes au moment de l'exécution : " +
      "l'interface peut être servie par un serveur web statique, l'API par un conteneur Java.",
  ),
  table(
    ['Couche', 'Technologie', 'Rôle'],
    [
      ['Interface', 'Angular 22 (standalone, signals), TypeScript', 'Écrans, formulaires, graphiques, thèmes, traduction.'],
      ['API', 'Java 17, Spring Boot 4, Spring Security 7', 'Règles métier, sécurité, validation, documents PDF.'],
      ['Persistance', 'Spring Data JPA / Hibernate, PostgreSQL 16+', 'Données, contraintes d’intégrité, migrations Flyway.'],
      ['Documents', 'OpenPDF 2.2', 'Factures A4 et reçus PDF générés côté serveur.'],
      ['Build', 'Maven Wrapper, Angular CLI', 'Compilation reproductible sans installation globale.'],
    ],
  ),
  spacer(),
  h1('2. Architecture applicative'),
  h2('2.1. Découpage du back-end'),
  p(
    "Le code Java est organisé par responsabilité, et non par type technique. Un module métier " +
      "regroupe son entité, son dépôt, son service, ses DTO et son contrôleur : quand il faut " +
      "corriger la facturation, on sait où regarder.",
  ),
  code([
    'com.aquafacture.backend',
    '├── common/        classes de base, erreurs, pagination, formatage',
    '├── config/        sécurité, audit JPA, données de démonstration, tâche planifiée',
    '├── security/      utilisateur, rôles, JWT, contexte de requête',
    '├── tenant/        organisations et contexte multi-tenant',
    '├── domain/        entités et dépôts du métier (client, compteur, relevé, facture…)',
    '├── service/       règles métier : facturation, pénalités, encaissements, rapports',
    '├── web/           contrôleurs REST et objets d’échange (DTO)',
    '└── pdf/           génération des factures, des reçus et du rapport mensuel',
  ]),
  h2('2.2. Cycle d’une requête'),
  numbered("Le navigateur appelle l’API avec un jeton JWT dans l’en-tête Authorization."),
  numbered("Spring Security valide la signature et l’expiration du jeton."),
  numbered("Le filtre de contexte lit l’organisation portée par le jeton et la place dans un ThreadLocal."),
  numbered("Le contrôleur délègue au service, qui vérifie les droits et applique les règles métier."),
  numbered("Les dépôts interrogent la base en filtrant sur l’organisation courante."),
  numbered("Le contexte est nettoyé en fin de requête, quoi qu’il arrive."),
  callout(
    'Point d’attention',
    'Le nettoyage du contexte dans un bloc finally n’est pas une précaution théorique : sans lui, ' +
      'un thread réutilisé par le pool Tomcat pourrait servir une requête avec l’organisation de la ' +
      'requête précédente.',
  ),
  spacer(),
  h1('3. Multi-tenant'),
  p(
    "Le modèle retenu est celui de la base partagée avec une colonne discriminante. Une seule base " +
      "de données héberge toutes les organisations ; chaque table métier porte une colonne " +
      "tenant_id, et chaque requête la filtre. Ce choix simplifie l'hébergement, la sauvegarde et " +
      "les statistiques de la plateforme.",
  ),
  table(
    ['Aspect', 'Mise en œuvre'],
    [
      [
        'Rattachement',
        'Toutes les entités métier étendent TenantEntity : le tenant_id est renseigné automatiquement à la création depuis le contexte.',
      ],
      [
        'Lecture',
        'Chaque dépôt expose des méthodes suffixées par AndTenantId ; les services vérifient l’appartenance avant toute modification.',
      ],
      [
        'Écriture',
        'Le tenant_id est non modifiable. Une tentative de mise à jour d’une ligne d’une autre organisation lève une erreur métier.',
      ],
      [
        'Comptes plateforme',
        'Le rôle SUPER_ADMIN n’a pas d’organisation : son contexte vaut null, ce qui autorise l’administration des organisations, jamais la lecture des données métier sans organisation explicite.',
      ],
    ],
  ),
  p(
    "Ce modèle demande de la discipline : chaque nouvelle requête doit penser au filtre. C'est " +
      "pourquoi les dépôts n'exposent presque jamais de findAll() sans condition, et pourquoi la " +
      "revue de code vérifie systématiquement ce point.",
  ),
  spacer(),
  h1('4. Sécurité'),
  h2('4.1. Authentification'),
  p(
    "L'authentification repose sur un jeton JWT signé en HMAC-SHA256 avec un secret configuré par " +
      "variable d'environnement. Le jeton contient l'identifiant de l'utilisateur, son nom affiché, " +
      "son rôle et son organisation. Sa durée de vie par défaut est de douze heures ; elle se règle " +
      "dans la configuration.",
  ),
  p(
    "La connexion se fait en trois informations : le code de l'organisation, l'identifiant et le " +
      "mot de passe. Le code d'organisation évite qu'un même identifiant existe dans deux forages " +
      "et permet à un utilisateur de savoir immédiatement s'il s'adresse au bon endroit.",
  ),
  p(
    "L'inscription est une transaction unique : le code est normalisé en slug, l'organisation est " +
      "créée avec une devise XOF et une langue française par défaut, les paramètres sont initialisés, " +
      "puis un compte TENANT_ADMIN reçoit un JWT sans étape intermédiaire. Un code déjà pris est " +
      "refusé avec le statut 409.",
  ),
  h2('4.2. Rôles et permissions'),
  table(
    ['Rôle', 'Usage', 'Droits principaux'],
    [
      ['SUPER_ADMIN', 'Exploitant de la plateforme', 'Créer et désactiver les organisations. Aucun accès aux données métier d’une organisation sans y être rattaché.'],
      ['TENANT_ADMIN', 'Propriétaire du forage', 'Tout, y compris les paramètres, les utilisateurs et la personnalisation.'],
    ],
  ),
  p(
    "L'interface de gestion des utilisateurs ne propose que TENANT_ADMIN : les rôles ACCOUNTANT, " +
      "AGENT et VIEWER restent connus de l'API pour des raisons de compatibilité, mais ne sont plus " +
      "attribuables depuis l'application. Le rôle est forcé lors de la création et de la modification.",
  ),
  h2('4.3. Protection des points d’entrée'),
  bullet("Les points d’entrée /auth/login, /auth/register et /auth/tenant-code sont publics ; tout le reste exige un jeton."),
  bullet("Les routes d’administration des organisations sont réservées au rôle SUPER_ADMIN."),
  bullet("Les routes de paramètres et de comptes sont réservées à SUPER_ADMIN et TENANT_ADMIN."),
  bullet("Les suppressions sont réservées aux rôles habilités, via des annotations @PreAuthorize."),
  bullet("Les erreurs d’authentification renvoient 401, les refus de droits 403, sans détail technique."),
  spacer(),
  h1('5. Modèle de données'),
  p("Le schéma est créé et versionné par Flyway. Les tables principales sont les suivantes."),
  table(
    ['Table', 'Contenu', 'Points remarquables'],
    [
      ['tenants', 'Organisations (forages).', 'Code unique, devise, langue, activation.'],
      ['app_users', 'Comptes utilisateurs.', 'Rôle, mot de passe bcrypt, préférences JSON, dernier accès.'],
      ['tenant_settings', 'Paramètres de facturation et de personnalisation.', 'Une ligne par organisation ; verrouillée lors de la numérotation.'],
      ['consumers', 'Abonnés.', 'Code unique par organisation, statut, quartier, compteur courant.'],
      ['meters', 'Compteurs.', 'Numéro de série unique par organisation, historique d’entretien.'],
      ['readings', 'Relevés d’index.', 'Un relevé par compteur et par période ; consommation calculée.'],
      ['invoices', 'Factures.', 'Numéro attribué à la mise en paiement, statut, dates, pénalités, totaux.'],
      ['invoice_lines', 'Lignes de facture.', 'Type, libellé, quantité, prix unitaire, montant.'],
      ['payments', 'Règlements.', 'Numéro de reçu, mode, référence, date.'],
      ['audit_logs', 'Journal des actions sensibles.', 'Utilisateur, action, entité, adresse IP.'],
    ],
  ),
  h2('5.1. Cycle de vie d’une facture'),
  code([
    'DRAFT ──émission──► PENDING_PAYMENT ──paiement total──► PAID',
    '  │                        │',
    '  │                        └──date limite dépassée──► OVERDUE ──paiement total──► PAID',
    '  └──annulation──► CANCELLED',
  ]),
  p(
    "Une facture en brouillon n'a pas de numéro : c'est volontaire. Le numéro n'est attribué qu'au " +
      "moment de la mise en paiement, afin qu'une série de numéros ne contienne pas de trous dus à " +
      "des brouillons supprimés. La colonne accepte donc la valeur NULL, et un index unique partiel " +
      "garantit l'unicité des seuls numéros attribués.",
  ),
  h2('5.2. Totaux et soldes'),
  table(
    ['Élément', 'Calcul'],
    [
      ['Consommation', 'index actuel − index précédent, jamais négative.'],
      ['Montant consommation', 'consommation × prix du m³.'],
      ['Sous-total', 'consommation + redevance fixe + entretien compteur − remise.'],
      ['Taxe', 'sous-total × taux de taxe.'],
      ['Pénalité', 'base × taux × nombre de périodes de retard.'],
      ['Total', 'sous-total + taxe + pénalité.'],
      ['Solde', 'total − montant déjà réglé.'],
    ],
  ),
  spacer(),
  h1('6. Le moteur de pénalités'),
  p(
    "Le calcul est isolé dans PenaltyService, sans accès à la base, pour être testable et " +
      "explicable. Il prend en entrée la date limite, la date de référence, le taux, la périodicité, " +
      "la base et le plafond.",
  ),
  code([
    'retard = nombre de jours entre la date limite et la date de référence',
    'périodes = retard / périodicité   (division entière)',
    'si plafond renseigné : périodes = min(périodes, plafond)',
    'base = total facture  ou  solde restant dû',
    'pénalité = base × taux / 100 × périodes',
  ]),
  p(
    "Deux détails comptent. D'abord, seules les périodes complètes sont facturées : un retard de " +
      "neuf jours avec une périodicité de dix jours ne déclenche rien. Ensuite, la pénalité n'est " +
      "jamais capitalisée : elle ne s'applique pas aux pénalités déjà comptées, ce qui évite " +
      "l'effet boule de neige et les contestations.",
  ),
  callout(
    'Exemple',
    'Facture de 10 000 FCFA, date limite le 5, taux de 2 % par période de 10 jours, base = solde. ' +
      'Au 27, le retard est de 22 jours, soit deux périodes : 400 FCFA de pénalité, solde 10 400 FCFA.',
  ),
  spacer(),
  h1('7. API REST'),
  p(
    "L'API est exposée sous le préfixe /api. Les échanges sont en JSON, sauf les documents PDF. Les " +
      "dates sont au format ISO (AAAA-MM-JJ) et les montants en nombre décimal, sans symbole de " +
      "devise : c'est l'interface qui formate.",
  ),
  table(
    ['Méthode et chemin', 'Description'],
    [
      ['POST /auth/login', 'Connexion ; renvoie le jeton, le profil et l’organisation.'],
      ['POST /auth/register', 'Inscription ; crée organisation, paramètres et administrateur, puis renvoie un JWT.'],
      ['GET /auth/me', 'Profil de l’utilisateur connecté.'],
      ['PUT /auth/preferences', 'Langue, thème et couleur d’accent.'],
      ['POST /auth/password', 'Changement de mot de passe.'],
      ['GET /consumers', 'Liste paginée, avec recherche et filtre de statut.'],
      ['POST /consumers', 'Création d’un abonné, avec compteur optionnel.'],
      ['PUT /consumers/{id}', 'Modification.'],
      ['POST /consumers/{id}/block', 'Blocage.'],
      ['POST /consumers/{id}/unblock', 'Réactivation.'],
      ['DELETE /consumers/{id}', 'Suppression, refusée si des factures existent.'],
      ['GET /meters', 'Parc de compteurs.'],
      ['POST /meters', 'Création d’un compteur.'],
      ['POST /meters/{id}/maintenance', 'Enregistrement d’un entretien.'],
      ['GET /readings', 'Relevés, filtrables par compteur ou abonné.'],
      ['POST /readings', 'Saisie d’un relevé ; consommation calculée.'],
      ['GET /invoices', 'Liste paginée, filtrable par statut, client et période.'],
      ['POST /invoices', 'Création d’un brouillon.'],
      ['PUT /invoices/{id}', 'Modification d’un brouillon uniquement.'],
      ['POST /invoices/{id}/issue', 'Mise en paiement : numéro définitif.'],
      ['POST /invoices/{id}/cancel', 'Annulation avec motif.'],
      ['GET /invoices/{id}/pdf', 'Facture imprimable (A4).'],
      ['GET /payments', 'Règlements, filtrables par facture et période.'],
      ['POST /payments', 'Encaissement ; reçu numéroté.'],
      ['GET /payments/{id}/receipt', 'Reçu imprimable (A5).'],
      ['GET /reports/dashboard', 'Indicateurs et séries du tableau de bord.'],
      ['GET /reports/monthly-consumption', 'Consommation mensuelle de tous les clients.'],
      ['GET /reports/monthly-consumption/pdf', 'Rapport mensuel imprimable (A4), paramètres year et month.'],
      ['GET /reports/consumption-by-client', 'Rapport global par client sur une période.'],
      ['GET /settings', 'Paramètres de l’organisation.'],
      ['PUT /settings', 'Mise à jour des paramètres.'],
    ],
  ),
  h3('Format d’erreur'),
  code([
    '{',
    '  "timestamp": "2026-10-22T18:12:04Z",',
    '  "status": 400,',
    '  "error": "Bad Request",',
    '  "message": "Un relevé existe déjà pour ce compteur sur cette période.",',
    '  "path": "/api/readings"',
    '}',
  ]),
  p(
    "Les messages métier sont rédigés en français, à destination de l'utilisateur final. Ils sont " +
      "affichés tels quels dans l'interface.",
  ),
  spacer(),
  h1('8. Documents PDF'),
  p(
    "Les factures et les reçus sont générés par le serveur avec OpenPDF. Ce choix garantit un rendu " +
      "identique quel que soit le navigateur ou l'imprimante, ce qui compte lorsque le document est " +
      "imprimé dans un cybercafé ou envoyé par messagerie.",
  ),
  bullet("Facture A4 : en-tête avec logo et coordonnées, informations du client, détail des lignes, pénalités, règlements, solde, mentions."),
  bullet("Reçu A5 : numéro, date, client, facture concernée, montant en chiffres et en lettres, mode de règlement."),
  bullet("Rapport mensuel A4 : en-tête organisation, synthèse, tableau par client, totaux et pied de page numéroté ; libellés FR/EN selon la langue des paramètres."),
  bullet("La couleur d’accent et le logo proviennent des paramètres de l’organisation."),
  bullet("Le montant en lettres est produit par un utilitaire interne, sans dépendance externe."),
  spacer(),
  h1('9. Configuration et exploitation'),
  h2('9.1. Profils'),
  table(
    ['Profil', 'Base de données', 'Usage'],
    [
      ['dev', 'PostgreSQL, migrations Flyway, données de démonstration', 'Développement quotidien et démonstration commerciale.'],
      ['prod', 'PostgreSQL, migrations Flyway, aucune donnée de démonstration', 'Exploitation réelle.'],
    ],
  ),
  p("Le profil se choisit au démarrage : java -jar app.jar --spring.profiles.active=prod."),
  p(
    "Le schéma n'est jamais créé par Hibernate en dehors des tests : Flyway est la seule source de " +
      "vérité, et Hibernate se contente de vérifier (ddl-auto=validate) que les entités " +
      "correspondent aux tables. Une divergence fait échouer le démarrage plutôt que de corrompre " +
      "les données en silence.",
  ),
  h2('9.2. Variables d’environnement'),
  table(
    ['Variable', 'Valeur par défaut', 'Rôle'],
    [
      ['DB_HOST / DB_PORT', 'localhost / 5432', 'Adresse du serveur PostgreSQL.'],
      ['DB_NAME', 'aquafacture', 'Nom de la base.'],
      ['DB_USER / DB_PASSWORD', 'aquafacture / aquafacture', 'Identifiants de la base.'],
      ['APP_JWT_SECRET', 'valeur de développement', 'Secret de signature des jetons. À changer impérativement en production.'],
      ['APP_JWT_EXPIRATION_MINUTES', '720', 'Durée de vie d’un jeton.'],
      ['APP_CORS_ALLOWED_ORIGINS', 'http://localhost:4200', 'Origines autorisées pour le navigateur.'],
      ['APP_DEMO_DATA_ENABLED', 'false', 'Création du jeu de démonstration au démarrage.'],
    ],
  ),
  h2('9.3. Compilation et lancement'),
  code([
    '# Back-end',
    'cd backend',
    '.\\mvnw.cmd -DskipTests package',
    'java -jar target/backend-0.0.1-SNAPSHOT.jar --spring.profiles.active=dev',
    '',
    '# Front-end',
    'cd frontend',
    'npm install',
    'npm start        # http://localhost:4200',
  ]),
  p(
    "En développement, l'interface Angular appelle l'API sur le port 8080. En production, les deux " +
      "parties peuvent être servies derrière un même reverse proxy, l'interface en statique et l'API " +
      "sous le chemin /api.",
  ),
  h2('9.4. Sauvegarde'),
  p(
    "Les données tiennent dans une base PostgreSQL unique. Une sauvegarde quotidienne par " +
      "pg_dump, conservée hors du serveur, suffit pour un forage. La restauration se fait avec " +
      "pg_restore sur une base vide, puis redémarrage de l'application : Flyway vérifie que le " +
      "schéma correspond à la version attendue.",
  ),
  spacer(),
  h1('10. Qualité et limites connues'),
  h2('10.1. Ce qui est vérifié'),
  bullet("Les calculs de totaux, de soldes et de pénalités sont couverts par des tests unitaires."),
  bullet("Le scénario API tools/api-smoke.ps1 couvre 26 points, dont l’inscription et le PDF mensuel."),
  bullet("Les écrans principaux sont contrôlés à 320, 390, 768 et 1440 px, sans débordement horizontal."),
  bullet("Les règles d’accès sont vérifiées par des tests d’intégration sur les points d’entrée sensibles."),
  bullet("Le schéma est validé au démarrage par Hibernate (ddl-auto=validate) en profil PostgreSQL."),
  bullet("Les migrations sont rejouées sur une base vide avant chaque livraison."),
  h2('10.2. Ce qui n’est pas encore couvert'),
  bullet("La facturation de masse d’un quartier en une action."),
  bullet("L’envoi des factures par SMS ou courriel."),
  bullet("Le mode hors ligne pour la saisie des relevés."),
  bullet("La connexion directe aux opérateurs de paiement mobile."),
  bullet("La rotation automatique du secret JWT (les jetons émis restent valides jusqu’à expiration)."),
  callout(
    'Recommandation avant mise en production',
    'Changer le secret JWT, désactiver les données de démonstration, activer HTTPS et restreindre ' +
      'les origines CORS à l’adresse réelle de l’interface. Ces trois réglages sont les seuls qui ' +
      'séparent une démonstration réussie d’une exploitation sereine.',
  ),
];

const output = await saveDocument('../../docs/03-Documentation-technique.docx', {
  title: 'Documentation technique',
  subtitle: 'Architecture, modèle de données, API et exploitation',
  version: VERSION,
  date: DATE,
  author: AUTHOR,
  summary:
    'Tout ce qu’il faut savoir pour installer, comprendre et faire évoluer l’application.',
  body,
});

console.log('Document généré :', output);
