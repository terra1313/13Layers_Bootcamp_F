# F05 — Travail local, branche Git, PDF Canva et Pull Request

**Dépôt officiel :** https://github.com/terra1313/13Layers_Bootcamp_F  
**Module :** `formations/F05-Expose-Comprendre-le-Web-et-Internet/`

## Avant toute modification : travaillez sur votre fork

**Interdiction de pousser directement sur `terra1313/13Layers_Bootcamp_F:main`.** Seul le formateur contrôle les fusions ; l'étudiant prépare son travail dans une branche personnelle de **son fork**.

### Option 1 — Vous n'avez jamais cloné le projet

1. Créez un **fork** de `terra1313/13Layers_Bootcamp_F` sur votre compte GitHub.
2. Sur votre machine, clonez **votre fork** ; remplacez `VOTRE_PSEUDO` et les exemples par vos données.

```bash
git clone https://github.com/VOTRE_PSEUDO/13Layers_Bootcamp_F.git
cd 13Layers_Bootcamp_F
git switch main
git pull --ff-only origin main
cd formations/F05-Expose-Comprendre-le-Web-et-Internet
git switch -c Bootcamp_F05__prenom_nom
mkdir -p devoirs/prenom-nom
```

### Option 2 — Vous avez déjà un clone

1. Placez-vous dans **la racine** de votre dépôt local et vérifiez les modifications non enregistrées. Si `git status` n'est pas propre, terminez vos commits ou mettez-les de côté **avant** la suite.
2. Vérifiez `git remote -v` : `origin` doit être **votre fork**. Si vous avez seulement cloné l'officiel, créez un fork et ajustez `origin` avant tout push.
3. Si `upstream` n'existe pas, ajoutez-le ; ne créez pas deux fois le même remote.

```bash
cd 13Layers_Bootcamp_F
git status
git remote -v
git remote add upstream https://github.com/terra1313/13Layers_Bootcamp_F.git
git fetch upstream
git switch -c Bootcamp_F05__prenom_nom upstream/main
cd formations/F05-Expose-Comprendre-le-Web-et-Internet
mkdir -p devoirs/prenom-nom
```

**Important :** `git remote add upstream` échoue si `upstream` existe déjà : dans ce cas, sautez cette commande et faites `git fetch upstream`. Si la branche F05 existe déjà, ne l'écrasez pas : contrôlez `git branch` et demandez conseil. La branche Git s'applique **au dépôt entier** même si vous la créez depuis F05.

## Préparer puis déposer le PDF

- Visionnez les dix vidéos, révisez F01–F04 et construisez **votre propre présentation dans Canva**.
- Exportez en **PDF** et donnez au fichier ce nom exact : `bootcamp-F05-comprendre-le-web-et-internet.pdf`.
- Déposez-le dans votre fork à :

```text
formations/F05-Expose-Comprendre-le-Web-et-Internet/devoirs/prenom-nom/bootcamp-F05-comprendre-le-web-et-internet.pdf
```

- Vérifiez que le PDF s'ouvre, que toutes les pages sont visibles, que vos **sources sont citées** et que le fichier ne contient aucune donnée confidentielle.

## Enregistrer sur GitHub puis soumettre sa PR

Depuis `formations/F05-Expose-Comprendre-le-Web-et-Internet` :

```bash
git status
git add devoirs/prenom-nom/bootcamp-F05-comprendre-le-web-et-internet.pdf
git commit -m "docs(F05): exposé Web Internet prenom nom"
git push -u origin Bootcamp_F05__prenom_nom
```

Sur GitHub, créez une Pull Request :
- **Source :** `VOTRE_PSEUDO/13Layers_Bootcamp_F:Bootcamp_F05__prenom_nom`
- **Cible :** `terra1313/13Layers_Bootcamp_F:main`
- **Titre :** `[F05] Prénom Nom — Exposé Comprendre le Web et Internet`
- **Description :** prénom/nom, sujet ou angle de l'exposé, lien du PDF et de la PR, date **souhaitée ou confirmée** (9 ou 12 décembre), sources et état de préparation.

**La PR doit être ouverte AVANT votre créneau oral**, suffisamment tôt pour permettre une relecture. Le responsable confirme si le travail est prêt ; **ne fusionnez pas vous-même**. Si des corrections sont demandées, modifiez le PDF Canva, exportez-le à nouveau sous le **même nom**, remplacez le fichier dans votre branche, puis `git add`, `git commit`, `git push` : la PR se mettra à jour automatiquement.

## Annoncer sa date au groupe WhatsApp

Choisissez **mercredi 9 décembre 2026 au soir** ou **samedi 12 décembre 2026 au soir**. Ces dates sont les soirées proposées ; les créneaux, horaires et nombre d'exposants devront être **confirmés** par les organisateurs.

**Exemple de message :**

> F05 — Je suis Prénom Nom (@pseudo GitHub). Je souhaite présenter le **mercredi 9 décembre** / **samedi 12 décembre** en soirée. Ma PR : [lien]. Mon sujet / angle : [une phrase]. Merci de me confirmer un créneau et l'heure.

Dès confirmation, communiquez l'horaire et le lien de réunion aux autres participants selon les modalités fixées par l'équipe. Restez disponibles pour les questions.

## Pendant les présentations des autres

- Écoutez sans interrompre, prenez des notes et respectez les horaires.
- Notez **au moins un point appris, une question et un conseil utile** pour chaque exposé suivi.
- Utilisez le [modèle de notes du panel](templates/NOTES_PANEL_F05.md) pour vous organiser. Ces notes sont destinées à l'apprentissage ; ne publiez pas des informations privées sur les autres.
- Les formateurs évaluent la qualité du contenu **et** la présentation orale. La PR seule n'accorde pas automatiquement F05.

## Checklist
- [ ] J'ai revu F01, F02, F03, F04.
- [ ] J'ai regardé les **10 vidéos**.
- [ ] J'ai construit ma présentation personnelle sur Canva.
- [ ] Mes notions sont correctes et mes sources sont citées.
- [ ] Mon PDF s'appelle exactement `bootcamp-F05-comprendre-le-web-et-internet.pdf`.
- [ ] Mon PDF est dans `formations/F05-Expose-Comprendre-le-Web-et-Internet/devoirs/prenom-nom/` dans mon fork.
- [ ] J'ai créé `Bootcamp_F05__prenom_nom` **avant les modifications**.
- [ ] Ma PR est ouverte avant mon passage oral ; je n'ai ni poussé ni fusionné sur `main`.
- [ ] J'ai demandé un créneau pour le 9 ou le 12 décembre et obtenu confirmation.
- [ ] Je suis prêt à répondre aux questions et à prendre des notes pendant les autres exposés.
