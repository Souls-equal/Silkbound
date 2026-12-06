# Hollowreach — propositions à valider par l'owner

Français | [English](PROPOSALS_OWNER_EN.md)

**Statut : propositions, pas un cahier des charges approuvé ni des fonctionnalités livrées.** Le rangement du dépôt ne modifie pas les mécaniques du jeu. Les anciennes notes rapportent parfois des essais ou décisions contradictoires ; leur ancienneté et leur applicabilité au build actuel restent à confirmer. Les tests mentionnés dans ces notes ne sont pas tous présents dans ce dépôt. Aucun test en monde Bloxd n'a été effectué lors de ce travail.

## Base commune proposée

- **Base de développement confirmée par l'owner : le [build 27](../world-code/HOLLOWREACH_CAMPAIGN_27_WORLD_CODE.js)**, identique au fichier transmis. Les versions ultérieures, dont le build 51, ne fonctionnaient pas selon l'owner : ne les utiliser qu'à titre de référence historique, sans réintroduire leurs modifications automatiquement. Inventorier d'abord les sauvegardes, hooks, coordonnées et différences de gameplay ; ne pas remplacer le code du monde de production avant validation.
- Construire une seule couche World Code qui possède les callbacks (`tick`, entrée/sortie, interactions, achats), puis délègue aux systèmes. Les blocs déclenchent des actions ; ils ne doivent pas écraser les callbacks ou partager une progression globale entre joueurs. La [documentation Bloxd](https://bloxd.io/docs/getting-started) distingue bien blocs au clic et World Code permanent.
- Première livraison en monde de test : un chapitre jouable de bout en bout, avec les systèmes minimums, tests automatisés reproductibles et vérification PC/mobile en jeu. Conserver une version de retour arrière et sauvegarder le monde avant migration.

## 1. Animations, cinématiques et animation de départ

**Constat.** Le build 27 contient une scène d'ouverture ; [README historique](README.txt) et [notes caméra](MOONWEAVER_GAMECAMERA_NOTES.md) décrivent des pistes, mais pas une preuve actuelle que toutes les scènes fonctionnent. L'API documente [`animateEntity`](https://bloxd.io/docs/api-reference#animateEntity) et l'option [`gameCamera`](https://bloxd.io/docs/client-options#gameCamera). Leur rendu et leurs limites doivent être testés dans le monde cible.

**Proposition.** Une ouverture unique au premier lancement de la campagne, courte et skippable, puis des cinématiques brèves aux moments clés. Un contrôleur par joueur gère préparation, lecture, skip, fin et nettoyage ; il restaure caméra, HUD et contrôles même en cas de mort, déconnexion ou erreur. Prévoir une option pour revoir l'ouverture, sans la répéter à chaque entrée dans une salle. Réutiliser les scènes et animations existantes après diagnostic plutôt que tout réécrire.

**Validation owner :** garder l'ouverture actuelle ou créer un nouveau storyboard ? Durée cible, possibilité de skip/relecture, fréquence des scènes de boss ?

**Acceptation :** départ, skip, fin, mort et reconnexion rendent toujours le contrôle ; pas de scène double ni d'interférence entre deux joueurs. Vérifier caméra, chargement et animations dans Bloxd.

## 2. Chapitres jouables, difficultés et blocs de lancement

**Constat.** La [spec trois chapitres](HOLLOWREACH_3_CHAPTER_SPEC.md) définit une intention narrative ; le build 51 vise le chapitre I et le build 27 conserve plus de contenu. Le noyau et les blocs de `src/rooms/` et `code-blocks/chapter-1/` sont expérimentaux, non intégrés de façon démontrée au 27 ; le 51 ne doit pas être pris comme base.

**Proposition.** Un sélecteur au hub : chapitre débloqué → difficulté → confirmation → instance/lane et état propres au joueur ou groupe. Le bloc de lancement transmet une demande validée au World Code ; il ne contient ni la logique ni la progression à lui seul. Séparer les données de salles, limites, ennemis et récompenses des règles communes. Commencer avec Normal et Difficile ; modificateurs de santé/dégâts et récompenses configurables, sans chiffres définitifs avant équilibrage. Garder les déblocages et meilleures réussites persistants ; nettoyer les entités et libérer la lane au départ.

**Validation owner :** solo ou groupe, nombre de joueurs simultanés, déblocage linéaire ou libre, nombre de difficultés, règles de mort/reprise et récompenses par difficulté ? Confirmer le découpage narratif des chapitres II/III et le rôle de Veyra.

**Acceptation :** lancer/rejouer chaque chapitre disponible depuis son bloc ; progression et difficulté ne fuient pas entre joueurs ; déconnexion et serveur plein ne bloquent pas une lane ; sauvegardes antérieures migrées ou conservées après test. La faisabilité des lanes et le budget de chargement restent à mesurer dans Bloxd.

## 3. Forge

**Constat.** [`HOLLOWREACH_FORGE_MENU_CODE.js`](../world-code/HOLLOWREACH_FORGE_MENU_CODE.js), ses blocs `HRF` et le prototype forcé existent ; [notes forge](HOLLOWREACH_FORGE_BLOXD_PATH.md) distinguent maquette, menu natif et mécanique réelle. Ils ne prouvent pas une intégration complète à la campagne.

**Proposition.** Interface fondée sur les menus natifs Bloxd et le style du pack ; sélectionner équipement, recette et matériaux, puis afficher coût et résultat avant confirmation. World Code vérifie objet, solde, matériaux et règles, applique l'opération une seule fois, puis actualise l'affichage. Conserver les règles First Stitch / Last Stitch et plafonds de qualité de la [mise à jour caisse/forge](HOLLOWREACH_CRATE_FORGE_UPDATE.md) comme base **à reconfirmer** ; aucune recette ou prix inventé.

**Validation owner :** liste des recettes, coûts et probabilités éventuelles, limites FS/LS, sources des ressources et comportement en cas d'échec ? Accepte-t-on l'interface native plutôt que la maquette HTML exacte ?

**Acceptation :** succès et refus ne créent ni ne détruisent indûment des objets ; double clic, inventaire modifié, déconnexion et sauvegarde sont couverts par tests, puis par essai en monde jetable. Définir une stratégie de récupération avant toute écriture réelle.

## 4. Caisses, caisse spéciale et mesh en rotation

**Constat.** [`HOLLOWREACH_CRATES_V1_WORLD_CODE.js`](../world-code/HOLLOWREACH_CRATES_V1_WORLD_CODE.js) contient quatre blocs autonomes et une livraison par coffre physique ; [rapport v1](CRATES_V1_TEST_REPORT.md) indique des tests hors ligne historiques et une validation live partielle. Ses outils de test ne sont plus présents. La [mise à jour économique](HOLLOWREACH_CRATE_FORGE_UPDATE.md) parle de 10 unités, 36 tirages et quatre qualités ; les probabilités de butin restent provisoires. Des documents plus anciens divergent sur les prix et l'acquisition.

**Proposition.** Repartir de ce contrat après validation : contrôle des unités, coffre physique isolé, tirage pondéré auditable, gestion explicite d'un coffre non vide, capacité insuffisante, interruption et accès concurrents. Ajouter une **caisse spéciale distincte**, avec table et conditions propres, sans décider ses récompenses à la place de l'owner. Un mesh décoratif tourne au-dessus de chaque caisse ; animation à cadence limitée, création/suppression liée à la caisse, et repli statique si la rotation ou le budget ne tient pas dans Bloxd. Le décor ne doit jamais être la source de vérité du butin.

**Validation owner :** achat ou découverte des caisses, coûts/odds définitifs, contenu et obtention de la spéciale, comportement des coffres partagés et contenu non récupéré ? Apparence du mesh ?

**Acceptation :** aucune ouverture gratuite ou double ; pas de perte silencieuse si le coffre est trop petit/non vide ; tables et probabilités vérifiées statistiquement ; rotation visible sans fuite d'entités et testée à plusieurs joueurs. La récupération après panne doit être explicitement conçue et testée avant production.

## 5. CSS et identité visuelle

**Constat.** Les variantes V17 et V22 et le pack existant sont conservés dans `previews/` et `assets/texture-pack/`. Les [notes forge](HOLLOWREACH_FORGE_BLOXD_PATH.md) signalent que la maquette HTML n'est pas une interface arbitraire disponible en World Code.

**Proposition.** Choisir un seul thème de référence, par exemple Ember, et améliorer progressivement contraste, hiérarchie, lisibilité des cartes et états actif/désactivé en utilisant uniquement les composants/classes réellement pris en charge par le pack Bloxd. Garder une feuille source lisible et un résultat déployable vérifié ; éviter de promettre de nouveaux éléments ou comportements via CSS. Comparer des captures PC et mobile, avec et sans pack.

**Validation owner :** palette Ember/Ice/Violet ou autre, références visuelles, priorités HUD/boutique/forge, compatibilité mobile et accessibilité ?

**Acceptation :** texte lisible, boutons identifiables, aucun menu inutilisable aux tailles testées ; pack réellement chargé en jeu et déclarations reconnues par son parseur. Reconstruire d'abord une chaîne CSS fiable : l'ancienne n'est pas dans le dépôt.

## 6. NPC et meshes

**Constat.** Le dépôt contient cinq modèles de hub `HUB_*` et des notes de placement, d'autres modèles NPC ainsi que des prototypes d'interaction. Leurs correspondances et leur rendu en jeu ne sont pas tous établis par le rangement.

**Proposition.** Un registre unique des NPC : identifiant stable, rôle, position, orientation, apparence et interaction ; relier Guide, Warden, Smith, Steward et Herald aux systèmes concernés. Utiliser un NPC natif ou un porteur/mesh selon les capacités réellement confirmées ; séparer cible d'interaction et décor, limiter les entités, recréer proprement après redémarrage et empêcher les doublons. Prévoir texte de proximité et alternative accessible sur mobile.

**Validation owner :** quels cinq modèles/skins et dialogues, placements exacts, interactions au clic ou proximité, animation souhaitée ?

**Acceptation :** chaque NPC s'affiche une seule fois, ouvre le bon service à portée raisonnable et survit au redémarrage sans duplication ; coût et comportement multijoueur mesurés en jeu.

## 7. Tutoriel et flèches

**Constat.** La campagne contient déjà des éléments de tutoriel ; [HOLLOWREACH_FORWARD](HOLLOWREACH_FORWARD.md) mentionne `setDirectionArrow` et sa suppression. La logique exacte du build 27 et les API utilisées sont à confirmer pendant l'audit.

**Proposition.** Tutoriel court, contextuel et optionnel : déplacement/interactions → combat → première salle → retour au hub → forge/caisse quand disponibles. Une étape par joueur avec objectif et flèche vers une cible connue ; retirer ou mettre à jour l'indicateur à la validation, au skip, à la mort et au départ. Permettre de le relancer depuis le Guide ; ne pas bloquer indéfiniment si la cible n'est pas chargée.

**Validation owner :** tutoriel obligatoire ou passable, liste exacte des gestes et récompense éventuelle, fréquence des rappels, flèche permanente ou seulement sur demande ?

**Acceptation :** un nouveau joueur comprend le prochain geste sans assistance ; skip/reprise/reconnexion ne bloquent pas la progression ; chaque joueur ne voit que ses propres indications, y compris sur mobile.

## Ordre conseillé et décisions transversales

1. Confirmer la version source et les sauvegardes, puis reproduire les bugs d'animation ; établir tests et budget Bloxd.
2. Valider le découpage et livrer le lancement du chapitre I avec une difficulté, puis le tutoriel et l'ouverture ; seulement ensuite intégrer II/III et les autres difficultés.
3. Stabiliser NPC et UI natives ; intégrer forge puis caisses et décor après validation de l'économie et des scénarios de récupération.
4. Tests multijoueur, mobile, interruption, performance et migration dans un monde jetable avant production.

**Questions communes à trancher :** monde et build de référence ? Quelles décisions historiques sont toujours valides ? Solo ou groupe ? Priorités et échéance ? Qui fournit les captures/accès à un monde de test ? Cette liste ne suppose aucune validation préalable de l'owner.

Références officielles : [démarrage et blocs](https://bloxd.io/docs/getting-started), [callbacks](https://bloxd.io/docs/callbacks), [API](https://bloxd.io/docs/api-reference), [options client](https://bloxd.io/docs/client-options).
