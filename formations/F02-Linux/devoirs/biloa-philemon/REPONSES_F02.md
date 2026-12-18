# F02 — Réponses au questionnaire Linux

**Étudiant :** BILOA PHILEMON ARMAND  
**Livrable :** `devoirs/biloa-philemon-armand/F02/REPONSES_F02.md`  
**Branche :** `Bootcamp_F02__biloa_philemon_armand`

---

## Question 1 — Linux

**Qu'est-ce que Linux ? Quelle est la différence entre un noyau Linux, une distribution (ex. Ubuntu) et un terminal ?**

- **Linux :** désigne couramment un système d'exploitation libre et open source basé sur le noyau créé par Linus Torvalds en 1991.
- **Le noyau Linux (kernel) :** est le cœur du système. Il fait le lien entre le matériel (processeur, mémoire RAM, disque, réseau) et les programmes. Il gère notamment les processus, la mémoire, les pilotes et les accès aux ressources.
- **Une distribution :** comme Ubuntu, Debian ou Fedora, est un système complet qui assemble le noyau Linux avec un gestionnaire de paquets, des bibliothèques, des utilitaires système et, souvent, un environnement de bureau.
- **Un terminal :** est une interface logicielle qui permet d'ouvrir un interpréteur de commandes (shell), comme Bash, et de saisir des commandes textuelles pour interagir avec le système.

---

## Question 2 — Système de fichiers

**Expliquez les rôles de `/`, `/home`, `/etc`, `/var/log` et `/tmp`.**

- **`/` (racine) :** est le point de départ de toute l'arborescence Linux. Tous les autres dossiers et systèmes de fichiers montés s'y rattachent.
- **`/home` :** contient les dossiers personnels des utilisateurs standards (par exemple `/home/armand`). Chaque utilisateur peut y stocker ses fichiers, ses configurations personnelles et ses projets.
- **`/etc` :** regroupe les fichiers de configuration du système et des services installés (réseau, utilisateurs, serveurs, etc.).
- **`/var/log` :** contient les fichiers journaux (logs) du système, du noyau et des applications. Ils sont utiles pour diagnostiquer les erreurs et surveiller le fonctionnement du système.
- **`/tmp` :** est un espace de stockage temporaire utilisé par les programmes et les utilisateurs. Son contenu peut être supprimé régulièrement ou au redémarrage.

---

## Question 3 — Navigation

**Décrivez les commandes `pwd`, `ls -la`, `cd ..` et `cd ~`. Donnez un exemple.**

- **`pwd` :** affiche le chemin absolu du répertoire courant.
- **`ls -la` :** affiche le contenu d'un répertoire sous forme détaillée. L'option `-l` affiche les permissions, le propriétaire, la taille et la date de modification, tandis que `-a` inclut les fichiers cachés.
- **`cd ..` :** permet de remonter d'un niveau dans l'arborescence vers le répertoire parent.
- **`cd ~` :** permet de revenir directement dans le dossier personnel de l'utilisateur courant.

**Exemple :**

```bash
cd ~
pwd
cd 13layers-f02/projets
ls -la
cd ..
pwd
```

---

## Question 4 — Manipulation de fichiers

**Expliquez le rôle des commandes `touch`, `mkdir -p`, `cp`, `mv` et `rm`.**

- **`touch` :** permet de créer un fichier vide s'il n'existe pas. Si le fichier existe déjà, cette commande actualise ses dates d'accès et de modification.
- **`mkdir -p` :** permet de créer un répertoire ainsi que ses répertoires parents s'ils n'existent pas.
- **`cp` :** permet de copier un fichier ou un répertoire.
- **`mv` :** permet de déplacer ou de renommer un fichier ou un répertoire.
- **`rm` :** permet de supprimer un fichier ou un répertoire.

**Exemple :**

```bash
touch fichier.txt
mkdir -p projets/linux
cp fichier.txt copie.txt
mv copie.txt projets/linux/
rm fichier.txt
```

**Attention :** la commande `rm` supprime directement les fichiers sans les placer dans la corbeille. Il faut donc vérifier les éléments avant de l'utiliser.

---

## Question 5 — Lecture de fichiers

**Comparez les commandes `cat`, `less`, `head` et `tail`.**

- **`cat` :** permet d'afficher le contenu complet d'un fichier. Elle est particulièrement adaptée aux petits fichiers.
- **`less` :** permet de consulter un fichier page par page. Elle est pratique pour lire les fichiers volumineux.
- **`head` :** affiche les 10 premières lignes d'un fichier par défaut. Elle permet de consulter rapidement le début d'un fichier.
- **`tail -n 10` :** affiche les 10 dernières lignes d'un fichier. Elle permet de consulter rapidement sa fin.

**Exemples :**

```bash
cat fichier.txt
less fichier.txt
head fichier.txt
tail -n 10 fichier.txt
```

---

## Question 6 — Recherche et redirections

**Expliquez les commandes `grep`, le pipe `|` et les redirections `>` et `>>`.**

- **`grep` :** permet de rechercher un mot ou une expression dans un fichier et d'afficher les lignes correspondantes.
- **Le pipe `|` :** permet de transmettre le résultat d'une commande à une autre commande.
- **La redirection `>` :** permet d'envoyer le résultat d'une commande dans un fichier en remplaçant son contenu existant.
- **La redirection `>>` :** permet d'ajouter le résultat d'une commande à la fin d'un fichier sans supprimer son ancien contenu.

**Exemple de recherche :**

```bash
grep ERROR logs/app.log
```

**Commande permettant de compter les lignes contenant le mot `ERROR` :**

```bash
grep ERROR logs/app.log | wc -l
```

---

## Question 7 — Permissions

**Expliquez les permissions `r`, `w`, `x`, le propriétaire, le groupe et la commande `chmod u+x script.sh`.**

- **`r` (Read) :** représente le droit de lecture d'un fichier.
- **`w` (Write) :** représente le droit de modification ou d'écriture d'un fichier.
- **`x` (Execute) :** représente le droit d'exécution d'un fichier.
- **Le propriétaire :** est l'utilisateur auquel appartient le fichier.
- **Le groupe :** représente l'ensemble des utilisateurs associés au fichier et auxquels des permissions spécifiques peuvent être accordées.

**Explication de la commande :**

```bash
chmod u+x script.sh
```

Cette commande ajoute le droit d'exécution (`x`) au propriétaire (`u`) du fichier `script.sh`.

**Pourquoi éviter `chmod 777` ?**

Il faut éviter cette commande, car elle accorde tous les droits (lecture, écriture et exécution) au propriétaire, au groupe et aux autres utilisateurs. Cela peut créer des risques de sécurité.

---

## Question 8 — Utilisateurs

**Quelle est la différence entre un utilisateur normal, root et sudo ?**

- **Un utilisateur normal :** possède un compte avec des permissions limitées. Il peut effectuer les tâches autorisées sans disposer de tous les privilèges administrateur.
- **Root :** est le compte administrateur principal de Linux. Il dispose de privilèges élevés lui permettant de modifier pratiquement tous les éléments du système.
- **Sudo :** est une commande qui permet à un utilisateur autorisé d'exécuter une commande avec des privilèges élevés, généralement ceux de l'administrateur.

**Pourquoi faut-il appliquer le principe du moindre privilège ?**

Il faut appliquer ce principe pour limiter les risques de mauvaise manipulation, protéger les fichiers et les ressources du système et éviter qu'un utilisateur dispose de permissions dont il n'a pas besoin.

---

## Question 9 — Surveillance système

**Expliquez le rôle des commandes `ps aux`, `top`, `df -h`, `free -h` et `uname -r`.**

- **`ps aux` :** permet de lister les processus actuellement en cours d'exécution sur le système.
- **`top` :** affiche les processus et surveille en temps réel leur consommation de ressources, notamment le processeur et la mémoire.
- **`df -h` :** affiche l'espace disque total, utilisé et disponible sur les différents systèmes de fichiers, avec des unités lisibles.
- **`free -h` :** affiche les informations relatives à la mémoire RAM et à la mémoire Swap.
- **`uname -r` :** affiche la version du noyau Linux actuellement utilisée.

---

## Question 10 — Bash et DevOps

**Qu'est-ce qu'un script Bash ? À quoi sert `#!/usr/bin/env bash` ? Donnez deux exemples de tâches DevOps automatisables.**

Un **script Bash** est un fichier contenant une suite de commandes destinées à être exécutées automatiquement par l'interpréteur Bash. Il permet d'automatiser certaines tâches et d'éviter de saisir plusieurs commandes manuellement.

La ligne suivante :

```bash
#!/usr/bin/env bash
```

est appelée *shebang*. Elle indique au système qu'il doit utiliser l'interpréteur Bash pour exécuter le script.

**Deux exemples de tâches DevOps automatisables :**

1. **Le déploiement d'applications :** automatiser la compilation, les tests et la mise en production d'une application.
2. **La surveillance du réseau :** automatiser la collecte des informations sur les équipements réseau afin de surveiller leur disponibilité et leur fonctionnement.

---