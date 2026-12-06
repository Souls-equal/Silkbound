# Hollowreach — dernières versions des fichiers importants

> **Mise à jour — choix de l'owner :** ce document est historique. Les versions ultérieures, dont la 51, ne fonctionnaient pas selon l'owner. La base à poursuivre est le [build 27](../world-code/HOLLOWREACH_CAMPAIGN_27_WORLD_CODE.js), identique au fichier fourni par l'utilisateur. Les recommandations ci-dessous de privilégier le build 51 sont donc périmées.

> **Owner update:** This is a historical document. According to the owner, later builds including 51 did not work; continue from [build 27](../world-code/HOLLOWREACH_CAMPAIGN_27_WORLD_CODE.js), which is identical to the supplied file. The recommendations below to use build 51 are obsolete.

Extrait de `workspace-01a1dead….zip` (2 861 fichiers, 65 Mo) → ce dossier (≈ 390 fichiers, ≈ 7 Mo).
Règle : pour chaque « famille » de fichiers numérotés (builds de campagne, UI V1…V22, Steward / Guide / Hall, Forge…), on ne garde que la plus récente. Les doublons exacts (même contenu) ont été retirés.

## Ce qui est la « dernière version » (et pourquoi)

| Famille | Gardé | Écarté |
|---|---|---|
| Jeu (campagne) | `HOLLOWREACH_CAMPAIGN_51_WORLD_CODE.js` (à coller dans le World Code) | `…51_LEAN_SHIP.js` et `bundle/…51_SHIP.js` : même build, mais avec les anciens noms d'icônes invalides (arrow-down, map, wand…). Le `WORLD_CODE` a les 16 noms corrigés (angle-down, layer-group, sparkle…). |
| Source lisible du build 51 | `HOLLOWREACH_CAMPAIGN_51_PICKS.js` (16 992 lignes commentées) | — |
| Jeu complet (3 chapitres) | `reference_jeu_complet/…CAMPAIGN_27_WORLD_CODE.js` : seul fichier qui contient encore les chapitres II et III | `FULL_GAME_V2_*`, `MOONWEAVER_*_ONLY_*`, `TUTORIAL_NATIVE_RUNTIME_FIX` (plus anciens que 27) |
| UI / CSS | `UI_V22_EMBER` (la plus récente, minimale) **et** `UI_V17_EMBER/ICE/VIOLET` + `PLATES` + `RAILONLY` (dernier pack complet, celui livré avec le build 51) | V1 → V16, V18 → V21, previews, mocks |
| Lobby | `STEWARD` (build `ac`), `GUIDE` (build `b`), `HALL` (build `n`) — à coller dans cet ordre | anciennes versions `a…ab`, `…-a…-m` |
| Caisses | `CRATES_V1_WORLD_CODE.js` + config + pool | `CRATE_ROLLER_DRAFT.js` (brouillon remplacé par v1) |
| Forge | `FORGE_FORCED_PACK_WORLD_CODE.js` (lab 02) + `FORGE_MENU_CODE.js` | `FORGE_BLOXD_LAB` (lab 01), `FORGE_TEST_WORLD_CODE` |
| Pack de textures | dossier `Hollowreach/` (css + 15 textures) + `Hollowreach_artpack/` | `Hollowreach*.zip` (copies de test : SLIM, NOHUDCSS, NOSHOPCSS, CLICKTEST…) |
| Documents | `HOLLOWREACH_FORWARD.md` (le document de référence), spec 3 chapitres, économie, lore 25, règles de capacités, caisses/forge | anciens plans 4/5 chapitres, audits 27/35/42, notes UI V1-V3 |

## À savoir (choix de jugement, à confirmer)

- Les dates des fichiers sont toutes effacées (1980) : l'ordre « plus récent » vient des numéros de build, des tampons (`steward-2026-11-09-ac`…) et de l'historique `WHAT_CHANGED.md`.
- `meshforge/` : des paires comme `PILGRIM` / `NPC_PILGRIM` coexistent (la seconde est plus détaillée). Rien ne prouve laquelle remplace l'autre, donc toutes sont gardées.
- Les copies `npc_designs/*/HUB_*.meshforge.json` étaient identiques à `meshforge/HUB_*.json` : conservées une seule fois dans `meshforge/`.
- Exclus volontairement : `research/` (1 987 fichiers de blocs de code de donjons Bloxd), captures (`shots/`, `crops/`, `uploads/image-*.png`, `image-search/`), profil Chrome, gros dumps du client Bloxd (`BLOXD_NPC_CLIENT_ALL.js`, `module-*.js`), scripts de captures et de patchs d'anciens builds.
- Rien n'a été testé dans un vrai monde Bloxd : seules la syntaxe JS (`node --check`) et l'ouverture du zip ont été vérifiées.
