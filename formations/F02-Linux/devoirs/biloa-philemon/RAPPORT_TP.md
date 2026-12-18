# F02 — Rapport des travaux pratiques Linux

**Étudiant :** BILOA PHILEMON ARMAND  
**Environnement Linux / version :** Ubuntu (noyau `6.17.0-14-generic`)



## TP1 — Navigation et arborescence (7 pts)
**Commandes :**
```bash
mkdir -p ~/13layers-f02
mkdir -p ~/13layers-f02/projets
mkdir -p ~/13layers-f02/logs
mkdir -p ~/13layers-f02/scripts
cd ~/13layers-f02
pwd
ls -la
```
**Résultats :**
```text
/home/armand/13layers-f02

total 20
drwxrwxr-x  5 armand armand 4096 déc.   6 19:28 .
drwxr-x--- 28 armand armand 4096 déc.   6 19:28 ..
drwxrwxr-x  2 armand armand 4096 déc.   6 20:00 logs
drwxrwxr-x  2 armand armand 4096 déc.   6 19:44 projets
drwxrwxr-x  2 armand armand 4096 déc.   6 19:28 scripts
```

**Questions et réponses :**
* **À quoi servent `pwd`, `ls -la` et `mkdir -p` ?**
  * `pwd` (*print working directory*) affiche le chemin complet du répertoire courant dans lequel je me trouve.
  * `ls -la` affiche la liste détaillée des fichiers et dossiers (y compris les éléments cachés commençant par `.`, ainsi que `.` et `..`) avec leurs permissions, propriétaire, groupe, taille et date de modification.
  * `mkdir -p` crée un répertoire ainsi que les dossiers parents nécessaires s'ils n'existent pas encore, sans lever d'erreur si le répertoire existe déjà.
* **Quelle différence entre un chemin absolu et un chemin relatif ?**
  * Un **chemin absolu** part toujours de la racine du système de fichiers `/` (ex. `/home/armand/13layers-f02`).
  * Un **chemin relatif** se situe par rapport au répertoire de travail courant (ex. `projets/notes.txt` depuis `/home/armand/13layers-f02`).

---

## TP2 — Fichiers (7 pts)
**Commandes :**
```bash
printf "Linus est un OS.\n" > projets/notes.txt
printf "je decouvre les commandes linux.\n" >> projets/notes.txt
printf "je me forme au devops\n" >> projets/notes.txt
cat projets/notes.txt

cp projets/notes.txt logs/
mv logs/notes.txt logs/notes-archive.txt
cat logs/notes-archive.txt
ls -l projets/notes.txt
ls -l logs/notes-archive.txt
```
**Résultats :**
```text
Linus est un OS.
je decouvre les commandes linux.
je me forme au devops

Linus est un OS.
je decouvre les commandes linux.
je me forme au devops

-rw-rw-r-- 1 armand armand 72 déc.  12 00:20 projets/notes.txt
-rw-rw-r-- 1 armand armand 72 déc.  12 00:21 logs/notes-archive.txt
```

**Questions et réponses :**
* **Quelle différence entre `cp` et `mv` ?**
  * `cp` (*copy*) duplique un fichier ou un dossier vers une autre destination tout en conservant l'original à son emplacement initial.
  * `mv` (*move*) déplace un fichier ou un dossier vers un autre emplacement et/ou le renomme (ici `logs/notes.txt` est renommé en `logs/notes-archive.txt`).
* **Comment vérifier que l'original existe toujours ?**
  * On vérifie la présence du fichier source avec `ls -l projets/notes.txt` (ou `cat projets/notes.txt`), qui confirme qu'il est toujours présent dans `projets/`.

---

## TP3 — Recherche et redirections (7 pts)
**Commandes :**
```bash
cat > logs/app.log <<'EOF'
ERROR: connexion a la bd impossible. 
INFO: Application demarée.
WARN: Espace disque bientot insuffisant.
ERROR: Echec de l'authentification.
INFO: Utilisateur connecté.
EOF

grep "ERROR" logs/app.log
grep "ERROR" logs/app.log | wc -l

echo "la premiere ligne" > logs/test.txt
cat logs/test.txt
echo "la deuxieme ligne" >> logs/test.txt
cat logs/test.txt
echo "nouvelle ligne" > logs/test.txt
```
**Résultats :**
```text
ERROR: connexion a la bd impossible. 
ERROR: Echec de l'authentification.
2
la premiere ligne
la premiere ligne
la deuxieme ligne
```

**Questions et réponses :**
* **Que fait le pipe `|` ?**
  * Le pipe `|` transmet la sortie standard d'une commande comme entrée standard de la commande suivante (ici les lignes `ERROR` filtrées par `grep` sont envoyées à `wc -l` pour compter le nombre de lignes).
* **En quoi `>` est-il différent de `>>` ?**
  * `>` redirige la sortie vers un fichier en **écrasant** (remplaçant) son contenu existant.
  * `>>` redirige la sortie vers un fichier en **ajoutant** les nouvelles lignes à la fin du contenu déjà présent.

---

## TP4 — Permissions (7 pts)
**Commandes :**
```bash
nano scripts/demo.sh
ls -l scripts/demo.sh
chmod u+x scripts/demo.sh
ls -l scripts/demo.sh
./scripts/demo.sh
```
**Résultats :**
```text
-rw-rw-r-- 1 armand armand 44 déc.  12 00:46 scripts/demo.sh
-rwxrw-r-- 1 armand armand 44 déc.  12 00:46 scripts/demo.sh
Bonjour 13Layers
```

**Questions et réponses :**
* **Expliquez les droits `rwx` :**
  * `r` (*read*) : droit de lecture (consulter le contenu d'un fichier ou lister un répertoire).
  * `w` (*write*) : droit d'écriture (modifier le contenu d'un fichier ou créer/supprimer des entrées dans un répertoire).
  * `x` (*execute*) : droit d'exécution (lancer un script/programme ou traverser un répertoire).
* **Pourquoi `chmod 777` n'est-il pas une pratique recommandée ?**
  * En notation octale (`r=4`, `w=2`, `x=1`), `777` correspond à `rwxrwxrwx` pour le propriétaire, le groupe et tous les autres utilisateurs. Donner l'écriture et l'exécution à tout le monde expose le système à des modifications non autorisées ou à l'exécution de code malveillant (principe du moindre privilège).

---

## TP5 — Diagnostic Linux (7 pts)
**Commandes :**
```bash
whoami
uname -r
df -h
free -h
ps aux | head
```
**Résultats :**
```text
armand
6.17.0-14-generic

Sys. de fichiers Taille Utilisé Dispo Uti% Monté sur
tmpfs              1,6G    2,5M  1,6G   1% /run
/dev/nvme0n1p2     233G     74G  148G  34% /
tmpfs              7,7G     11M  7,7G   1% /dev/shm
tmpfs              5,0M    8,0K  5,0M   1% /run/lock
efivarfs           154K     54K   96K  36% /sys/firmware/efi/efivars
/dev/nvme0n1p1     1,1G    6,2M  1,1G   1% /boot/efi
tmpfs              1,6G    140K  1,6G   1% /run/user/1000

               total       utilisé      libre     partagé tamp/cache   disponible
Mem:            15Gi       2,7Gi       8,9Gi       333Mi       4,3Gi        12Gi
Échange:       4,0Gi          0B       4,0Gi

USER         PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND
root           1  0.0  0.0  23312 14420 ?        Ss   déc.11   0:04 /sbin/init splash
root           2  0.0  0.0      0     0 ?        S    déc.11   0:00 [kthreadd]
root           3  0.0  0.0      0     0 ?        S    déc.11   0:00 [pool_workqueue_release]
root           4  0.0  0.0      0     0 ?        I<   déc.11   0:00 [kworker/R-rcu_gp]
root           5  0.0  0.0      0     0 ?        I<   déc.11   0:00 [kworker/R-sync_wq]
root           6  0.0  0.0      0     0 ?        I<   déc.11   0:00 [kworker/R-kvfree_rcu_reclaim]
root           7  0.0  0.0      0     0 ?        I<   déc.11   0:00 [kworker/R-slub_flushwq]
root           8  0.0  0.0      0     0 ?        I<   déc.11   0:00 [kworker/R-netns]
root          10  0.0  0.0      0     0 ?        I<   déc.11   0:00 [kworker/0:0H-events_highpri]
```

**Interprétation courte et réponses aux questions :**
* **Interprétation des commandes :**
  * `whoami` : indique l'utilisateur courant (`armand`).
  * `uname -r` : indique la version du noyau Linux en cours (`6.17.0-14-generic`).
  * `df -h` : montre l'occupation des systèmes de fichiers en unités lisibles (ex. `/` utilise `74G` sur `233G`, soit `34%`, avec `148G` disponibles).
  * `free -h` : montre la mémoire vive (`15Gi` au total, `2,7Gi` utilisés, `12Gi` disponibles) et la mémoire swap (`4,0Gi` disponibles, `0B` utilisés).
  * `ps aux | head` : affiche les premiers processus actifs (à commencer par `systemd`/`init` au PID `1` et les threads noyau).
* **Comment examiner disque, mémoire et processus ?**
  * **Disque :** `df -h` pour l'espace des partitions/systèmes de fichiers, et `du -sh <dossier>` pour la taille d'un répertoire précis.
  * **Mémoire :** `free -h` (ou `vmstat -s`) pour la RAM et le swap.
  * **Processus :** `ps aux`, `top` ou `htop` pour observer les processus actifs, leur CPU et leur mémoire.

---

## TP6 — Premier script Bash (10 pts)
**Commandes :**
```bash
nano scripts/system_info.sh
chmod u+x scripts/system_info.sh
ls -l scripts/system_info.sh
./scripts/system_info.sh
```
**Résultats :**
```text
-rwxrw-r-- 1 armand armand 467 déc.  12 01:17 scripts/system_info.sh

================================================
INFORMATION SYSTEME
===========================================

Date et heure:
sam. 12 déc. 2026 01:17:29 WAT

Utilisateur actuel:
armand

repertoire courant:
/home/armand/13layers-f02


version du noyau linux:
6.17.0-14-generic

espace disque
Sys. de fichiers Taille Utilisé Dispo Uti% Monté sur
tmpfs              1,6G    2,5M  1,6G   1% /run
/dev/nvme0n1p2     233G     74G  148G  34% /
tmpfs              7,7G     11M  7,7G   1% /dev/shm
tmpfs              5,0M    8,0K  5,0M   1% /run/lock
efivarfs           154K     54K   96K  36% /sys/firmware/efi/efivars
/dev/nvme0n1p1     1,1G    6,2M  1,1G   1% /boot/efi
tmpfs              1,6G    140K  1,6G   1% /run/user/1000

=======================
FIN DU RAPPORT
=====================
```

**Questions et réponses :**
* **Pourquoi ajouter le shebang (`#!/usr/bin/env bash`) ?**
  * Il indique au noyau/système quel interpréteur doit exécuter le fichier lorsqu'il est lancé directement (`./scripts/system_info.sh`), garantissant l'exécution avec Bash de manière portable.
* **Qu'est-ce que l'automatisation apporte en DevOps ?**
  * Elle réduit les erreurs humaines, fait gagner du temps sur les tâches répétitives, standardise les opérations (diagnostics, builds, déploiements, sauvegardes) et améliore la reproductibilité et la fiabilité des environnements.

---

## Bilan (Qualité et preuves — 15 pts)
Ces travaux pratiques m'ont permis de consolider la navigation en ligne de commande, la manipulation de fichiers, les redirections et pipes, la gestion des permissions Linux, le diagnostic système de base et l'écriture d'un premier script Bash exécutable sur mon poste local Ubuntu.
