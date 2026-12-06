# Hollowreach / Silkbound

Français | [English](README.en.md)

Jeu Bloxd.io : ce dépôt conserve les World Codes, sources lisibles, blocs, ressources et documents de conception existants. Il ne s'agit pas d'une application Node à lancer : les scripts de jeu sont destinés à être collés dans un monde Bloxd.

## Où trouver quoi ?

| Dossier | Contenu |
| --- | --- |
| [`world-code/`](world-code/) | Scripts destinés au World Code et prototypes séparés. |
| [`src/`](src/) | Sources annotées et bibliothèque expérimentale de salles. |
| [`code-blocks/`](code-blocks/) | Blocs de salles du chapitre I et blocs de test de la forge. |
| [`data/`](data/) | Configuration et tables de récompenses des caisses v1. |
| [`assets/`](assets/) | Modèles MeshForge, pack de textures et archives d'origine. |
| [`previews/`](previews/) | Maquettes HTML, CSS, images et données utilisées pour les aperçus. |
| [`docs/`](docs/) | Conception, audits et notes historiques. |
| [`tools/`](tools/) | Outils historiques ; leur état est précisé ci-dessous. |
| [`tests/`](tests/) | Vérifications locales de l'organisation et de la syntaxe. |

## Points de départ et précautions

- **Base de travail confirmée par l'owner :** [`HOLLOWREACH_CAMPAIGN_27_WORLD_CODE.js`](world-code/HOLLOWREACH_CAMPAIGN_27_WORLD_CODE.js). Il est identique octet pour octet au code fourni par l'utilisateur. Selon l'owner, les versions ultérieures, dont le build 51, ne fonctionnaient pas : elles sont conservées uniquement à titre historique et ne doivent pas remplacer la base 27. Les causes exactes ne sont pas établies ici ; cette sélection ne constitue pas un test en jeu.
- Les scripts de lobby, forge et caisses sont des fichiers distincts, souvent des essais autonomes. **Ne pas les coller les uns après les autres en supposant qu'ils se combinent** : leurs callbacks et états peuvent se remplacer. Vérifier l'intégration et faire les essais dans un monde jetable.
- [`assets/texture-pack/HOLLOWREACH_FINAL_TEXTURE_PACK/`](assets/texture-pack/HOLLOWREACH_FINAL_TEXTURE_PACK/) conserve la structure interne du pack. Les archives sont conservées pour référence ; elles ne sont pas nécessaires aux contrôles locaux.
- Les documents préexistants sont historiques : leurs chemins, commandes, noms de builds et résultats de tests peuvent désigner des fichiers absents ou antérieurs au rangement. En particulier, `docs/BUILD.md` décrit des outils et suites **non présents dans ce dépôt** ; il ne permet pas actuellement de reconstruire ou de certifier les builds. `tools/patch_campaign35.py` requiert également un build 28 absent. Ne pas considérer ces anciennes commandes comme validées.
- Les dossiers `src/rooms/` et `code-blocks/chapter-1/` décrivent une architecture expérimentale, pas une intégration prouvée dans la campagne 27. Les fichiers `modules` et `launchers` ont des rôles différents.

## Vérifications locales

Avec Python 3 et Node.js installés :

```sh
python3 tests/check_repo.py
```

Ce contrôle vérifie les chemins du manifeste de salles, la syntaxe des scripts JS autonomes et les JSON du dépôt. Il ne teste ni le gameplay, ni les interactions réseau, ni les API dans Bloxd. Le template `world-code/world_code.template.js` contient des marqueurs de génération et n'est volontairement pas du JavaScript autonome. Les outils de génération historiques et leurs dépendances ne constituent pas actuellement une chaîne de build reproductible.

## Suite proposée

Le document [Propositions pour l'owner](docs/PROPOSITIONS_OWNER.md) expose les sept points à valider avant toute implémentation. Les règles de pull request sont dans [ARENARULES.md](ARENARULES.md). Documentation officielle : [Bloxd.io](https://bloxd.io/docs).
