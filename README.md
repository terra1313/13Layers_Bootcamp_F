# AquaFacture

Gestion des factures d'eau pour les propriétaires de forages : clients, compteurs, relevés,
factures, encaissements, rapports et tableau de bord.

Application multi-tenant : plusieurs organisations (forages) partagent la même plateforme,
avec une isolation stricte des données par organisation.

## Sommaire

- [Fonctionnalités](#fonctionnalités)
- [Architecture](#architecture)
- [Prérequis](#prérequis)
- [Installation](#installation)
- [Lancement](#lancement)
- [Comptes de démonstration](#comptes-de-démonstration)
- [Structure du dépôt](#structure-du-dépôt)
- [Documentation](#documentation)
- [Tests et vérifications](#tests-et-vérifications)

## Fonctionnalités

**Clients** — créer, modifier, bloquer, réactiver, supprimer, rechercher. Fiche détaillée avec
compteur, relevés, factures et solde.

**Compteurs** — parc, affectation à un seul client, statut, entretien (prochaine date à six mois),
suppression protégée.

**Relevés** — saisie de l'index précédent et de l'index actuel, consommation calculée, contrôle de
cohérence, période de relevé.

**Factures** — brouillon, mise en paiement, numérotation automatique, lignes détaillées (consommation,
redevance, entretien, remise, taxe, pénalité), impression PDF, annulation, suppression encadrée.

**Pénalités de retard** — chaque période complète de 10 jours après la date limite ajoute un palier
paramétrable (taux, base : solde ou total, plafond). Bascule automatique en impayé.

**Encaissements** — règlements partiels ou totaux, reçu PDF, passage automatique en payée.

**Rapports** — consommation mensuelle de tous les clients, bilan global par client sur une période
libre, rapport mensuel PDF généré à la demande, exports CSV.

**Tableau de bord** — chiffres clés, courbe sur douze mois, répartition par statut, plus gros
consommateurs, factures en retard.

**Personnalisation** — thème clair/sombre, six couleurs d'accent, densité d'affichage, français et
anglais, logo et identité des documents.

**Administration** — comptes administrateurs par organisation, gestion des organisations pour la
plateforme, changement de mot de passe. Seul le rôle administrateur est proposé dans l'interface.

**Inscription** — depuis la page de connexion, création de son organisation et de son compte
administrateur en quelques champs, avec connexion immédiate.

**Ergonomie** — interfaces responsives jusqu'au téléphone, tableaux lisibles en fiches sur petit
écran, confirmations et saisies courtes dans des modales au lieu des boîtes natives du navigateur.

## Architecture

| Couche | Technologie |
| --- | --- |
| Interface | Angular 22 (standalone, signals, zoneless), SCSS, SVG maison |
| API | Java 17, Spring Boot 4, Spring Security (JWT HS256) |
| Base | PostgreSQL 18, Flyway |
| PDF | OpenPDF |

Le back-end expose une API REST sous `/api`. L'interface est servie par le serveur de développement
Angular, qui redirige `/api` vers `http://localhost:8080` via `proxy.conf.json`.

Le multi-tenant repose sur une base partagée et une colonne `tenant_id` sur chaque table métier.
Chaque service filtre explicitement par l'organisation de l'utilisateur connecté.

## Prérequis

- Java 17 ou supérieur
- Node.js 20 ou supérieur et npm
- PostgreSQL 16 ou supérieur
- Git (facultatif)

Le wrapper Maven est fourni : inutile d'installer Maven séparément.

## Installation

### 1. Base de données

Créez le rôle et la base (adaptez le mot de passe si nécessaire) :

```sql
CREATE ROLE aquafacture WITH LOGIN PASSWORD 'aquafacture';
CREATE DATABASE aquafacture OWNER aquafacture;
```

Sous PowerShell :

```powershell
$env:PGPASSWORD = "postgres"
& "C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -c "CREATE ROLE aquafacture WITH LOGIN PASSWORD 'aquafacture';"
& "C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -c "CREATE DATABASE aquafacture OWNER aquafacture;"
```

Les tables sont créées automatiquement par Flyway au premier démarrage. Le profil `dev` charge
également des données de démonstration.

### 2. Back-end

```powershell
cd backend
.\mvnw.cmd -o -B -DskipTests package
```

### 3. Interface

```powershell
cd frontend
npm install
```

## Lancement

Le plus simple, sous Windows :

```powershell
.\scripts\start-all.ps1
```

Ou séparément :

```powershell
.\scripts\start-backend.ps1
.\scripts\start-frontend.ps1
```

Adresses :

- Interface : <http://localhost:4200>
- API : <http://localhost:8080/api>

Pour arrêter le back-end :

```powershell
Get-NetTCPConnection -LocalPort 8080 -State Listen | Stop-Process
```

## Comptes de démonstration

| Organisation | Code | Identifiant | Mot de passe |
| --- | --- | --- | --- |
| Forage Sahel | `forage-sahel` | `sahel` | `Sahel@123` |
| Forage Kara | `forage-kara` | `kara` | `Kara@123` |
| Plateforme | _(vide)_ | `admin` | `Admin@123` |

Le code d'organisation est insensible à la casse. L'onglet « S'inscrire » permet aussi de créer une
nouvelle organisation : le code est proposé automatiquement à partir du nom, puis reste modifiable.
Ces comptes sont réservés à la démonstration : désactivez-les ou changez leurs mots de passe avant
toute mise en production.

## Structure du dépôt

```
aquafacture/
├── backend/            API Spring Boot, migrations, PDF, données de démonstration
├── frontend/           Application Angular, design system, traduction, écrans
├── docs/               Documents Word générés
├── scripts/            Scripts de démarrage Windows
└── tools/docgen/       Générateurs de documents (Node + docx)
```

## Documentation

Les documents Word sont dans `docs/` :

1. `01-Dossier-de-presentation.docx` — pourquoi l'application existe et ce qu'elle permet.
2. `02-Backlog-et-suivi-Scrum.docx` — besoins, user stories, suivi des sprints.
3. `03-Documentation-technique.docx` — architecture, modèle de données, API, sécurité.
4. `04-Guide-utilisateur.docx` — prise en main écran par écran.
5. `05-Journal-des-changements.docx` — étapes, décisions, corrections et vérifications.

Pour les régénérer :

```powershell
cd tools/docgen
npm install
node build-all.mjs
```

## Tests et vérifications

- Compilation back-end : `.\mvnw.cmd -o -B -DskipTests package`
- Compilation interface : `npm run build`
- Test API de bout en bout : `.\tools\api-smoke.ps1` (scénario de 26 vérifications, back-end démarré)
- Inscription : organisation de test créée puis entièrement supprimée après vérification du JWT.
- Rapport mensuel PDF : génération pour une période donnée, contrôle du contenu par extraction de
  texte et ajustement des largeurs de colonnes.
- Interface : contrôle automatisé du navigateur à 320, 390, 768 et 1440 px sur les principaux
  écrans, sans débordement horizontal ; modales et formulaire d'inscription vérifiés.
- Test de pénalité : facture avec date limite passée de 25 jours, taux 2 %, périodicité 10 jours
  → 2 paliers, pénalité de 2 × 2 % du solde.

## Choix assumés

- Montants en XOF, arrondis à l'unité, sans décimales.
- Numéro de facture attribué uniquement à la mise en paiement (pas de trou de numérotation).
- Facture PDF générée côté serveur pour un rendu identique partout.
- Aucun framework UI ni bibliothèque de graphiques : composants et SVG faits maison.
- Suppression d'une facture limitée aux brouillons et aux factures annulées.
- Un compteur ne peut être affecté qu'à un seul client à la fois.
