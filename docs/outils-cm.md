# Outils open source utiles au métier de community manager

Relevé du 9 décembre 2026. Licences lues dans le fichier `LICENSE` de chaque dépôt (branche par défaut), fonctions vérifiées dans les README officiels. Les étoiles et l'activité récente n'ont pas pu être relevées (API GitHub bloquée depuis l'environnement) : à regarder avant d'adopter un outil.

Deux usages à distinguer :

- **À côté de l'application** : le CM installe l'outil sur son poste ou un serveur. Aucun lien avec le code.
- **Dans l'application** : une bibliothèque qu'on pourrait intégrer. Toute intégration respecte `CLAUDE.md` (aucune publication, aucun scraping, aucune statistique inventée, clés côté serveur).

## Planifier et publier (à côté de l'application)

L'application ne publie rien, et c'est une règle. Ces outils publient : ils restent séparés. Les brancher sur l'application demanderait d'amender la règle.

| Dépôt                                                           | Licence            | Ce que ça fait                                                                             | Remarque                                                                                                                                                                                                            |
| --------------------------------------------------------------- | ------------------ | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [gitroomhq/postiz-app](https://github.com/gitroomhq/postiz-app) | AGPL-3.0           | Planification multi-réseaux (Instagram, TikTok, Facebook, X, YouTube…), calendrier, équipe | Passe par les API officielles (OAuth), pas de scraping. En auto-hébergement, il faut créer ses propres applications développeur chez Meta et TikTok et passer leur validation (plusieurs semaines selon le README). |
| [inovector/mixpost](https://github.com/inovector/mixpost)       | MIT (édition Lite) | Planification auto-hébergée (Laravel)                                                      | Les fonctions avancées sont dans l'édition Pro, payante. Instagram serait réservé à Pro d'après un comparatif tiers : à confirmer sur docs.mixpost.app/lite.                                                        |

## Répondre aux messages et aux commentaires

| Dépôt                                                     | Licence                          | Ce que ça fait                                                                    | Remarque                                                                                                                                      |
| --------------------------------------------------------- | -------------------------------- | --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| [chatwoot/chatwoot](https://github.com/chatwoot/chatwoot) | MIT (hors dossier `enterprise/`) | Boîte de réception partagée : Facebook, Instagram, WhatsApp, e-mail, chat du site | Utile les semaines d'événement, quand les questions sur la billetterie arrivent en masse. Réponses types partagées entre membres de l'équipe. |

## Veille

L'application lit déjà des flux RSS (Paramètres > Sources d'actualité). Ces outils couvrent ce que le RSS ne voit pas.

| Dépôt                                                                         | Licence    | Ce que ça fait                                                                      | Usage MMA                                                                                             |
| ----------------------------------------------------------------------------- | ---------- | ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| [dgtlmoon/changedetection.io](https://github.com/dgtlmoon/changedetection.io) | Apache-2.0 | Surveille une page web et alerte au changement (Discord, e-mail, Telegram, webhook) | Pages de fight cards d'autres organisations, billetteries, classements fédéraux, pages de diffuseurs. |
| [miniflux/v2](https://github.com/miniflux/v2)                                 | Apache-2.0 | Lecteur RSS minimaliste auto-hébergé                                                | Lecture quotidienne de la presse MMA.                                                                 |
| [FreshRSS/FreshRSS](https://github.com/FreshRSS/FreshRSS)                     | AGPL-3.0   | Lecteur RSS plus complet, extraction de pages sans flux                             | Alternative à Miniflux.                                                                               |
| [huginn/huginn](https://github.com/huginn/huginn)                             | MIT        | Agents de veille programmables (surveiller, filtrer, alerter)                       | Pour un besoin précis, sinon changedetection.io suffit.                                               |

## Liens et billetterie

Seul moyen honnête de savoir quel post fait vendre : des liens courts propres à chaque publication, avec le compte des clics. Ces chiffres sont réels et pourraient s'importer dans l'application comme les relevés d'engagement.

| Dépôt                                                               | Licence                         | Ce que ça fait                                                     |
| ------------------------------------------------------------------- | ------------------------------- | ------------------------------------------------------------------ |
| [shlinkio/shlink](https://github.com/shlinkio/shlink)               | MIT                             | Raccourcisseur de liens auto-hébergé, statistiques de clics, API   |
| [dubinc/dub](https://github.com/dubinc/dub)                         | AGPL-3.0 (hors dossiers `(ee)`) | Gestion de liens avec UTM et statistiques, plus complet que Shlink |
| [LinkStackOrg/LinkStack](https://github.com/LinkStackOrg/LinkStack) | AGPL-3.0                        | Page « lien en bio » auto-hébergée                                 |

## Visuels

| Dépôt                                                                       | Licence    | Ce que ça fait                                       | Usage                                                                                                                                    |
| --------------------------------------------------------------------------- | ---------- | ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| [vercel/satori](https://github.com/vercel/satori)                           | MPL-2.0    | Transforme du HTML/CSS en image                      | Déjà inclus dans Next (`ImageResponse` de `next/og`) : visuels d'annonce de combat générés depuis les fiches, sans dépendance à ajouter. |
| [fabricjs/fabric.js](https://github.com/fabricjs/fabric.js)                 | MIT        | Éditeur graphique sur canvas                         | Retouche de visuel dans l'application (texte, calques).                                                                                  |
| [konvajs/konva](https://github.com/konvajs/konva)                           | MIT        | Canvas 2D, avec liaison React                        | Alternative à Fabric.                                                                                                                    |
| [penpot/penpot](https://github.com/penpot/penpot)                           | MPL-2.0    | Outil de design collaboratif auto-hébergeable        | Gabarits de visuels partagés avec un graphiste.                                                                                          |
| [danielgatis/rembg](https://github.com/danielgatis/rembg)                   | MIT        | Détourage automatique                                | Combattants détourés pour les affiches. Les modèles ont leur propre licence.                                                             |
| [upscayl/upscayl](https://github.com/upscayl/upscayl)                       | AGPL-3.0   | Agrandissement d'image par IA, application de bureau | Photos de presse trop petites.                                                                                                           |
| [kozakdenys/qr-code-styling](https://github.com/kozakdenys/qr-code-styling) | MIT        | QR codes personnalisés                               | Affiches et écrans de salle vers la billetterie.                                                                                         |
| [GoogleChromeLabs/squoosh](https://github.com/GoogleChromeLabs/squoosh)     | Apache-2.0 | Compression d'images                                 | Alléger les visuels avant envoi.                                                                                                         |
| [excalidraw/excalidraw](https://github.com/excalidraw/excalidraw)           | MIT        | Tableau blanc                                        | Storyboards de vidéos, plans de campagne.                                                                                                |

## Vidéo

| Dépôt                                                                         | Licence                    | Ce que ça fait                                           | Usage                                                                                                                                            |
| ----------------------------------------------------------------------------- | -------------------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| [mifi/lossless-cut](https://github.com/mifi/lossless-cut)                     | GPL-2.0                    | Découpe de vidéo sans réencodage (Windows, macOS, Linux) | Extraire un KO ou une soumission d'une captation longue en quelques secondes.                                                                    |
| [WyattBlue/auto-editor](https://github.com/WyattBlue/auto-editor)             | Domaine public (Unlicense) | Coupe automatiquement les silences                       | Conférences de presse, interviews.                                                                                                               |
| [ffmpegwasm/ffmpeg.wasm](https://github.com/ffmpegwasm/ffmpeg.wasm)           | MIT                        | FFmpeg dans le navigateur                                | Recadrage 16:9 → 9:16 dans l'application, sans serveur.                                                                                          |
| [motion-canvas/motion-canvas](https://github.com/motion-canvas/motion-canvas) | MIT                        | Animations vidéo écrites en code                         | Habillages récurrents (annonce de combat, résultats).                                                                                            |
| [remotion-dev/remotion](https://github.com/remotion-dev/remotion)             | Licence Remotion           | Vidéos en React                                          | Gratuit pour un particulier ou une entreprise de 3 salariés au plus, licence entreprise au-delà. Vérifier la taille de la structure avant usage. |

## Transcription et sous-titres

Intérêt direct pour la règle « aucune citation inventée » : une transcription de conférence de presse donne des citations réelles, avec leur source (fichier et minutage).

| Dépôt                                                                         | Licence      | Ce que ça fait                                                                                |
| ----------------------------------------------------------------------------- | ------------ | --------------------------------------------------------------------------------------------- |
| [ggml-org/whisper.cpp](https://github.com/ggml-org/whisper.cpp)               | MIT          | Whisper en local, rapide sur un PC ordinaire                                                  |
| [SYSTRAN/faster-whisper](https://github.com/SYSTRAN/faster-whisper)           | MIT          | Whisper en Python, plus rapide que l'original                                                 |
| [m-bain/whisperX](https://github.com/m-bain/whisperX)                         | BSD-2-Clause | Minutage au mot, utile pour des sous-titres précis                                            |
| [huggingface/transformers.js](https://github.com/huggingface/transformers.js) | Apache-2.0   | Modèles dans le navigateur, dont la reconnaissance vocale : transcription sans serveur ni clé |
| [SubtitleEdit/subtitleedit](https://github.com/SubtitleEdit/subtitleedit)     | MIT          | Éditeur de sous-titres pour Windows, avec Whisper intégré                                     |

## Langue

| Dépôt                                                                             | Licence       | Remarque                                                                                                             |
| --------------------------------------------------------------------------------- | ------------- | -------------------------------------------------------------------------------------------------------------------- |
| [languagetool-org/languagetool](https://github.com/languagetool-org/languagetool) | LGPL-2.1      | Déjà utilisé par l'Atelier Français (couche distante). Peut s'auto-héberger pour ne plus dépendre du service public. |
| [wooorm/nspell](https://github.com/wooorm/nspell) + `dictionary-fr`               | MIT + MPL-2.0 | Correcteur orthographique hors ligne. Mesures et conditions dans `docs/refonte/PLAN.md`.                             |

## Automatisation

| Dépôt                                                                     | Licence                  | Remarque                                                                                           |
| ------------------------------------------------------------------------- | ------------------------ | -------------------------------------------------------------------------------------------------- |
| [activepieces/activepieces](https://github.com/activepieces/activepieces) | MIT (hors dossiers `ee`) | Enchaînements automatiques entre outils (formulaire → tableur → alerte).                           |
| [n8n-io/n8n](https://github.com/n8n-io/n8n)                               | Sustainable Use License  | Même usage, plus riche. Licence non libre au sens OSI : usage interne autorisé, revente interdite. |

## Données officielles d'Instagram et Facebook

| Dépôt                                                                                             | Licence                                  | Remarque                                                                                                                                                                                                                                                              |
| ------------------------------------------------------------------------------------------------- | ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [facebook/facebook-nodejs-business-sdk](https://github.com/facebook/facebook-nodejs-business-sdk) | Licence Meta (usage lié à la plateforme) | SDK officiel des API Graph. Permettrait d'importer les statistiques réelles d'un compte Instagram professionnel au lieu du CSV : vraies données, pas de scraping. Demande une application Meta validée et un jeton gardé côté serveur (mêmes règles que les clés IA). |

## Écarté

- **Tout outil qui aspire Instagram** (Instaloader, instagrapi, routes Instagram de RSSHub, extensions de « growth ») : interdit par les règles du projet et par les conditions de Meta.
- **Bots de likes, d'abonnements ou de commentaires automatiques** : risque de blocage du compte, et contraire à l'esprit du métier.
- **Téléchargeurs de vidéos de tiers** : droits d'auteur. Les captations appartiennent au diffuseur ou à l'organisation.

## Pistes d'intégration, par ordre d'intérêt

1. **Visuels d'annonce générés depuis les fiches** (`next/og`). Noms, date et lieu viennent de la fiche événement, rien d'inventé. Aucune dépendance.
2. **Transcription locale** (transformers.js ou whisper.cpp). Une conférence de presse devient une liste de citations datées et sourcées, que le CM valide avant usage.
3. **Liens courts traqués** (Shlink). Clics réels par publication, importés comme les relevés d'engagement.
4. **Import officiel des statistiques Instagram** (API Graph). Remplace la saisie manuelle et nourrit les Idées. Le plus lourd : validation Meta.
5. **Recadrage vidéo 9:16** (ffmpeg.wasm), dans l'aperçu.
