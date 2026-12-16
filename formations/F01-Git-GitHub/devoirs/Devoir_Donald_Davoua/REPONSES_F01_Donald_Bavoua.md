# 13Layers Academy — Catalogue de questions
## Formation F01 : Fondamentaux Git & GitHub

**Programme :** Roadmap DevOps  
**Module :** F01 — Git & GitHub  
**Organisme :** 13Layers Academy  
**Type d'évaluation :** Questionnaire individuel  
**Objectif :** Vérifier la compréhension des concepts fondamentaux de Git et GitHub avant de passer aux prochaines étapes de la roadmap DevOps.
**Etudiant :** Bavoua Voukeng Donald Junior
**Date Debut :** 2026-12-04
**Date Fin :** 2026-12-14

---
## 1. Informations Générales

- **Nom & Prénom :** BAVOUA VOUKENG DONALD JUNIOR
- **Établissement / Formation :** École Nationale Supérieure Polytechnique de Douala (ENSPD) Genie Reseaux et Telecoms (GRT)
- **Programme :** Roadmap DevOps — 13Layers Academy
- **Dépôt de soumission :** `Devoir_Donald_Bavoua/REPONSES_F01_Donald_Bavoua.md`

---

## 2. Questionnaire

### Question 1 — Qu'est-ce que Git ?

**Définition**
Git encore appéller le gestionnaire de version, est un programme perméttant de garder un historique des modification éffectuer sur leurs projets, ce qui permet de revenir sur des version antérieur d'un projet en cas de problème et de ne pas s'écraser mutuellement les modifications.

**Avantage d'utilisation dans le cadre d'un Projet Informatique**
    1. **Travail Collaboratif :**  possibilite de travailler à plusieur sur projet tout en surveillant l'evolution du projt par chaque personne.
    2. **Les Branches :** permette de développe une fonctionnalité ou de testé une idée sans pour autant modifier la version Stable du projet.

### Question 2 — Qu'est-ce que GitHub ?

**Définition de GitHub**
    GitHub est un service en ligne, une platforme web d'hébergement de dépot Git.

**Différence Fondamental entre Git et GitHub**
    Git : Outil fonctionnant en ligne de commande qui gère les versions d'un code ou d'un projet et agit aussi bien sur un dépôt local que sur un dépôt distant
    GitHub : Outil Web d'hébergement des dépôt Git et permétant de faciliter le travail collaboratif entre les différent acteurs d'un Projet.

### Question 3 — Qu'est-ce qu'un dépôt Git ?

**Définition**
    Un Dépô/Repertory est un dossier qui conserve l'historique des version ou des modification d'un projet ouvant etre local ou distant. 

**Différence enre dépôt local et dépôt distant**
    Dépôt Local : il s'agit d'un entrepot virtuel de notre projet permétant d'y enregistrer les différentes versions
    Dépôt Distant : il s'agit d'une version de notre projet en ligne permétant aussi de gardé une version de notre projet mais de maniere descentralisé

### Question 4 — Les trois commandes fondamentales

Expliquez le rôle des commandes suivantes et donnez un exemple d'utilisation pour chacune :

- **`git add`**
    **Role** cette commande permet d'envoyer un nouveau fichier ou un fichier modifier de la zone de travail *Word Dyrectory* vers la zone dite de transit *Stage Area* qui sera indexé
        **Exemple**
        *git add Nom_du_fichier*

- **`git commit`**
    **Role** cette commande permet d'enregistrer de facons définitives les modifications de tout les fichiers connus de la zone de transit vers l'historique du Dépôt local, avec un identifiant unique, l'auteur du commit et la date d'enregistrement du commit
        **Example**
        *git commit -m "message du commit"*
        
- **`git push`**
    **Role**  cette commande permet d'envoyer et de synchroniser la nouvelle version de notre Dépôt local vers notre Dépôt dsitant
        **Example**
        *git push origin main*

### Question 5 — Les branches Git

**Définition de branch**
    une branche est une ligne de developpement parallèle perméttant d'apporter des modifications à un projet sans modifier la branche pincipale

**pourquoi est-il recommandwer de travailler sur une branche dedier plus tot que de modiier la branche principal ('main')**
    *travail en parallele :* chaque developpeur peut avance sur ses fonctionnalités sans gené les autres
    *Isoler les changements :* si une idee ne marche pas, on peut supprimé la branche concerné sans conséquence
    *Protection de la version stable :* cela evite de modifier la version stable *main* du projet

### Question 6 — Les commits

**Définition**
    un commit est enregistrement instantane des fichiés modifier de nore projet identifiable par, un identiiant unique, une date et l'auteur du commit

**exemple de méssage de commit Professionnel**
    git commit -m " Fichier Acceuil.html
                   ligne 33 - ajout d'une barre de recherche
                   ligne 56 (style) - modificaton de la couleur du texte pricipal : text-primary -> text-xarning 
                    ligne 223 (style) - modiicaion de la couleur du bouton de connexion : bnt-red -> btn-success "
                
**pourquoi un bon message est important**
    un bon message est important car, il permet aux autres acteurs du projet de ne pas se perdre dans notre version du code en précisant le ou les fichiers modifiés et ou la modificaton à été faite:


### Question 7 — Récupérer les modifications

Expliquez la différence entre les commandes suivantes :

- **`git pull`**
   cette commande permet de télécharger les nouveatés d'un Dépôt distant et le fusionné sur notre branche actuelle.
- **`git fetch`**
    cette commande permet de télécharger les nouveautés du Dépôt distant sans toucher  à notre code

**Dans quelle situation utiliseriez-vous chacune d'elles ?**
    *git pull* est utiliser lorsque l'on veut faire une mise à jour rapide de notre travail en local
    *git fetch* est utiiser plus tot lorsque l'on veut faire des vérifications des modifications avant de les integrés

### Question 8 — Les Pull Requests

Qu'est-ce qu'une Pull Request (PR) sur GitHub ? Expliquez son utilité dans un projet collaboratif et décrivez les grandes étapes de sa création.
**Définitin**
    il s'agit d'une fonctionnalité de GitHub qui consiste à demander aux propiétaie d'un repositoy l'autorisation de fusionner nos modification a la branche principale 

**utilité dans un projet collaboratif**
    son utilité dans un projet collaboaif est qu'il permet à l'ensemble des acteur du projet de controller, commenter et de tester les modifications avant validation et fusion à la branche principale.

**les étapes de réalisation d'un Pull Request**
 1. créer une nouvlle branche pour les modification avec *git branch NomDeLaBranche*
 2. apres les avir indexer, ls commiter avec *git commit -m "test du commit"*
 3. pousser la branche vers le depot distant avec *git push origin main*
 4. Accéder au dépôt distant du projet depuit GitHub.
 5. Cliquer sur le bouton *pull request*  puis sur *new pull request*.
 6. choisir la brance *main* et la branche contenant les modifications
 7. Rédiger un titre explicatif et une description précise des modificaions effectué .
 8. Assigner des relecteur *reviewers*, ajouter des étiquettes et soumettre la Pull Request.

### Question 9 — Résolution des conflits

Qu'est-ce qu'un conflit Git ? Présentez une situation dans laquelle un conflit peut apparaître et expliquez les étapes permettant de le résoudre.

**Définiion**
un conflit Git est ue situation dans la quelle Git le parvient pas à fusionner automatiquement deux versions car les memes ligne d'un fichier on été modifier diférament sur deux branches.

**situation dans la qulle il peut y avoir conflit**
cela se produit generalement lorsqe dux developpeurs modifie les memes lignes, d'un meme fichier sur deu branches diffréntes 
par exemple:
            <<<<<<<<<< HEAD
            const titre = "je suis un administrateurs Reseau";
            ===========
            const tite = "je suis un administrateur Systeme";
            >>>>>>>>>>

**Etapes de résolution d'un conflit**

1. reperer les fichiers en conflit avec *git status*
2. ouvrir chaque fichier et decider de garder l'une des deux versuis ou combiner les deux
3. supprimer les marqueurs : <<<<<< ===== >>>>>>
4. indexer le fichier repaer avec *git add*
5. terminer la reparation du conflit avec un commi en utilisant : *git commit -m "resoluion du conflit dans le fichier Cagnote.py "* 



### Question 10 — Mise en pratique

Vous rejoignez une équipe DevOps. Vous devez ajouter un fichier `presentation.md` contenant une courte présentation de vous-même.

Décrivez, dans le bon ordre, les principales étapes et commandes pour :

1. **Récupérer le projet.**
    recuperer le projet avec a commande *git clone URL_du_projet*
    une fois le projet telecharger, y acceder avecla commande *cd* 

2. **Créer une branche personnelle.**
    cree la branche avec la commande *git branch PresentationPersonnelle*
    se placer sur cette branche avec la commande *git checkout PresentationPresonnelle*

3. **Créer et modifier le fichier.**
    créer le fichier avec la commande *touch presentation.md*
    ouvrir le fichier avec um éditeur de code (ex VsCode) et entrer la présentation
    : Bonjour le m'appelle Bavoua Donald je suis Etidiant Polytechnique de Douala et je suis la formation 13Layers.

4. **Préparer et enregistrer les modifications.**
    envoyer le fichier presentation.md de la zone de travail vers la zone de transit avec la commande *git add presentation.md*
    sauvegardé et envoyer le fichier modifier vers vers l'historique du projet avec la commande *git commit -m "ajout de mon fichier de Presentation Personnelle"* 

5. **Envoyer la branche sur GitHub.**
    toujour sur la branche PesentationPersonnelle, envoyer les modifications vers le dépot disatant avec la commande *git push -u origin PesentaionPersonnelle *

6. **Créer une Pull Request.**
    a- ouvrir GitHub et aller dans le dépot du projet
    b- cliquer sur *compare & pull request* si l'option est proposer. sinon sur *pull request*
    c- ensuite choisir :
        pour Base : main (la branche principal)
        pour compare : PresentationPersonnelle (notre branche de travail)
    d- ajouter un Tire : ajout de mon fichier de Presentation
    e- ajouter une description du travail realiser
    f- ajouter les verficateurs (*reviews*)
    g- cliquer sur *new pluss request*
    h- attendre que les modiications soient modifier et fusionner à la branche principal *main*
Indiquez les commandes Git nécessaires et expliquez brièvement leur rôle.

---

## 3. Questions de réflexion personnelle

Répondez également aux questions suivantes à la fin de votre document :

**A.** Quel concept Git ou GitHub vous a semblé le plus difficile à comprendre ? Pourquoi ?

    les concepts Git/Github qui ont été difficile sont
    - la notion de clé SSH, les commandes git reset et git reset  car; je n'ai pas compris les explications.

**B.** Quelle compétence souhaitez-vous améliorer après cette formation ?
    je voudrais apres cette fomation developpé et ameliorer mes competences en cloud computing, programaton (Python) et NetDevOps (Network DevOps)

**C.** Comment avez-vous trouvé cette formation ? Qu'avez-vous particulièrement apprécié et que faudrait-il améliorer ?
    j'ai trouver la ormation tres enrichissant car j'ai appris enormement de Notios que j'ignorais avant et aui m'ont oermit d'onbtenir de nouvelles competances
    

---

## 4. Critères d'évaluation

| Critère | Points |
|---|---:|
| Compréhension de Git et GitHub | 20 |
| Maîtrise des commandes fondamentales | 20 |
| Compréhension des branches et commits | 20 |
| Pull Requests et collaboration | 20 |
| Mise en pratique et qualité des réponses | 20 |
| **Total** | **100** |

Les questions de réflexion personnelle servent à recueillir vos retours et ne sont pas notées.

---

## 5. Livrable attendu

Enregistrez vos réponses dans un fichier nommé :

`REPONSES_F01_Prenom_Nom.md`

Placez-le dans votre dossier personnel, selon l'arborescence demandée par le formateur.

Exemple :

`devoirs/prenom-nom/REPONSES_F01_Prenom_Nom.md`

Remplacez `Prenom_Nom` par vos informations réelles, en respectant les conventions de nommage du dépôt.

**Avant de soumettre votre Pull Request :**

- Vérifiez que les 10 questions ont reçu une réponse.
- Relisez votre document.
- Vérifiez que vos modifications sont bien présentes sur GitHub.
- Ajoutez la preuve de réalisation de la formation complémentaire.

**13Layers Academy — Learn, Build, Collaborate.**