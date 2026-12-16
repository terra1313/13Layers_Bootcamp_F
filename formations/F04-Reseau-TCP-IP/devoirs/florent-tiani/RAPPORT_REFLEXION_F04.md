# F04 — Rapport de réflexion en situation d'entreprise

**Cours :** [Concevez votre réseau TCP/IP](https://openclassrooms.com/fr/courses/6944606-concevez-votre-reseau-tcp-ip)

**Consignes :** répondez aux **10 questions** ci-dessous dans votre `devoirs/prenom-nom/RAPPORT_F04.md`. Réponses courtes et compréhensibles : 4 à 8 lignes par question, un exemple concret si pertinent. Aucun laboratoire supplémentaire n'est obligatoire.

1. **Petite entreprise** : une boutique possède 5 ordinateurs et une imprimante partagée. Quels équipements réseau de base installeriez-vous et pourquoi ?

REPONSE : les équipement de basesque je vais utiliser entre autres un switch car c'est l'équipement reseaux qui connecte directement plusieurs appariel au sien d'un meme reseau en suite je vais utiliser un routeur que je vais relier au switch qui va permettre au équipement de ce reseaux de pourvoir communiquer avec d'autre reseau et aller sur internet


2. **Choix des connexions** : les postes sont proches dans un bureau. Quand privilégieriez-vous un câble Ethernet plutôt que le Wi-Fi ?

REPONSE : je privilegie le cable ethernet dans les situation de travaille qui ne demande pas de mobilité, qui a besoin d'un bon débit ou plus de securite 


3. **Adressage IP** : pourquoi deux ordinateurs d'un même réseau ne doivent-ils pas utiliser la même adresse IP ? Donnez un exemple de réseau privé simple

REPONSE : 02 ordinateurs d'un meme reseau ne peveut pas avoir la meme adresse IP car il y'aura un conflit d'adresse et on sait qu'une adresse permet d'identifier de maniere ubique un ordinateur sur reseau du coup chaque adresse doivent etre diferentes 

.
4. **Diagnostic** : un employé ne parvient plus à joindre l'imprimante réseau. Quelles sont vos trois premières vérifications ?

REPONSE : pour resoudre le probleme jevais fais plusieurs verification jusqu'a trouver ou il ya le probleme 
-redemarer l'imprimante
-je vais vérifier que léimprimente est phyquement bien connecter au reseau en verifiant le cable et les voyant de celle ci 
-une fois la piste des cables et voyant ecarter je verifie dans le switch si l'adresse mac de l'impriment faure partir de la table CAM (pour se rassurer que le switch reconnait l'imprimant)
-en suite jevais verifier si l'adresse ip, le masque et gateway (les parametres de la carte reseau) sont bien correct et definie


5. **Passerelle** : les ordinateurs communiquent entre eux mais aucun ne peut accéder à Internet. Quel rôle joue la passerelle par défaut dans ce diagnostic ?

REPONSE : la parserelle est l'element le plus essenciel dans cediagnostic carsans parserelle le reseau ne pourra jamais acceder a internet par ce que la parserelle est le pont entre le reseau et le routeur qui est l'équipement permettant a acceder a internet ou a comuniquer avec d'autres reseaux 



6. **Routage** : l'entreprise sépare les ordinateurs du personnel et ceux des visiteurs dans deux réseaux. Quel équipement ou fonction assure la communication entre ces deux réseaux, si elle est autorisée ?

REPONSE : l'équipement qui va permettre aux 02 reseaux de communiquer est le routeur (c'est lui qui permet le routage inter Vlan. et parfois aussi on a les switch de niveaux 3 qui peuvent aussi le faire


7. **DHCP** : l'entreprise recrute 10 salariés et veut éviter de saisir les adresses IP à la main. Comment DHCP peut-il aider ?

REPONSE : le DHCP va permettre de configurer tout les paramettre reseaux de aniere automatique a toutes les nouvelles marchines du rseaux 


8. **DNS** : un salarié peut accéder à un serveur avec son adresse IP mais pas avec son nom. Quel service suspectez-vous et pourquoi ?

REPONSE : s'il n'arrive pas a acceder avec le nom sois le service Dns n'est pas configurer sois il y'a un soucis de se service 


9. **Modèles réseau** : lors d'une panne, comment les modèles TCP/IP ou OSI vous aident-ils à classer les causes possibles (physique, réseau, application) ?

REPONSE : le model OSI aide a classer car pour depanner on commence a la couche 1et chaque couche on faire des verification pour trouver le probleme une fois le problem trouver on va classifier le probleme a la couche a laquelle on se trouve 


10. **Proposition au responsable** : vous devez expliquer en quelques phrases les avantages d'un réseau bien conçu à un responsable non technique. Quels trois bénéfices mettriez-vous en avant ?

REPONSE : lorsqu'un un reseau est bien concu elle permet à l'entreprise d'avoir
-- confidentialité : permet a chaque personne de voir uniquement les chose donc il a le droit de voir 
-- la disponibilité : permet a chaque personne d'avoir  toujour l'acces au reseau pour effectuer leurs taches quotidienne 
-- la qualité de service : elle permet d'adapter le flux information aux de resource destinée



## Évaluation pédagogique suggérée
- 3 quiz validés, cours terminé et captures lisibles : 40 points
- 10 réponses de réflexion (5 points chacune) : 50 points
- Branche, dossier, fichiers et PR conformes : 10 points

**Total : 100 points.** La note finale est décidée par le formateur après revue, les défauts mineurs de présentation peuvent être tolérés.
