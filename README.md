# HEXAGONE MMA · Social Studio

> Your voice. Your fight. Your content.

Outil interne de production éditoriale pour les Community Managers de HEXAGONE MMA. Il rédige des publications Instagram, Facebook, X et TikTok à partir d'une mémoire éditoriale : les posts réellement publiés par la ligue.

Deux univers séparés : **LIVE SHOW** (pendant un gala, vitesse maximale) et **DAILY & MEDIA** (annonces, billetterie, médias). Chacun a ses catégories, ses références et son profil de style. L'application fonctionne entièrement sans clé API, avec le moteur natif ; Claude ou OpenAI peuvent prendre le relais.

Le cahier des charges est dans [`PROMPT.md`](./PROMPT.md), le journal des phases dans [`PROGRESS.md`](./PROGRESS.md), les règles de travail dans [`CLAUDE.md`](./CLAUDE.md).

## Sommaire

- [Nouveautés V2](#nouveautés-v2)
- [Installation](#installation)
- [Lancement](#lancement)
- [Écrans](#écrans)
- [Interface : thèmes, iPhone, application installable](#interface--thèmes-iphone-application-installable)
- [Atelier Français](#atelier-français)
- [Calendrier éditorial et rappels](#calendrier-éditorial-et-rappels)
- [Plans de campagne](#plans-de-campagne)
- [Idées : suggestions de posts](#idées--suggestions-de-posts)
- [Structure du projet](#structure-du-projet)
- [Base locale : IndexedDB et dossier `data/`](#base-locale--indexeddb-et-dossier-data)
- [Sauvegarde et restauration](#sauvegarde-et-restauration)
- [Importer des wordings](#importer-des-wordings)
- [Moteur natif : fonctionnement et limites](#moteur-natif--fonctionnement-et-limites)
- [Clés API : `.env.local` et clé de session](#clés-api--envlocal-et-clé-de-session)
- [Ajouter un fournisseur IA](#ajouter-un-fournisseur-ia)
- [Ajouter une catégorie ou un modèle natif](#ajouter-une-catégorie-ou-un-modèle-natif)
- [Recherche des références](#recherche-des-références)
- [Évolutions futures : Supabase, pgvector, Web Push, API Meta](#évolutions-futures--supabase-pgvector-web-push-api-meta)
- [Tests](#tests)
- [Raccourcis clavier](#raccourcis-clavier)

## Nouveautés V2

- **Interface façon iPhone** : tab bar, grands titres, listes groupées, feuilles qui montent du bas, actions par glissement, application installable sur l'écran d'accueil (PWA, démarrage hors ligne).
- **Thèmes Jour, Nuit, Automatique**, sans flash au chargement.
- **Atelier Français** : orthographe, grammaire et typographie vérifiées partout où l'on écrit, hors ligne (164 règles par familles), avec LanguageTool et une relecture IA en option.
- **Calendrier éditorial** : quatre vues, glisser-déposer, rappels dans l'application, export `.ics` avec alarmes vers le calendrier du téléphone. L'application ne publie rien.
- **Plans de campagne** : depuis une annonce de combat, un storyline tiré des fiches et un plan daté jusqu'au lendemain du combat, envoyé au calendrier en un geste.
- **Idées** : chaque matin, des publications à faire, justifiées par ce que HEXAGONE MMA a réellement publié et prévu, avec leurs sources.

Tout fonctionne sans clé API. Les données restent dans le navigateur (IndexedDB) et le dossier `data/`.

## Installation

Prérequis : Node.js 22 ou plus récent, npm 10.

**Sous Windows, le plus simple** : téléchargez le projet (bouton **Code**, puis **Download ZIP** sur GitHub), extrayez-le, puis double-cliquez sur **`Lancer Social Studio.bat`** dans le dossier extrait. La première fois, il installe et construit l'application (quelques minutes). Ensuite, il la démarre et ouvre http://localhost:3000. Laissez sa fenêtre ouverte pendant que vous travaillez : la fermer arrête l'application. Pour mettre à jour, téléchargez le nouveau ZIP dans un nouveau dossier, fermez l'ancienne fenêtre, puis lancez le nouveau fichier : les données restent dans le navigateur.

Sinon, en ligne de commande :

```bash
npm install
```

```bash
cp .env.example .env.local
```

Sans clé API, tout fonctionne avec le moteur natif. Les clés éventuelles vont uniquement dans `.env.local`, jamais dans le code (voir [Clés API](#clés-api--envlocal-et-clé-de-session)).

## Lancement

```bash
npm run dev
```

L'application tourne sur http://localhost:3000. Au premier lancement, la base locale reçoit six exemples fictifs (badge « EXEMPLE FICTIF : À REMPLACER PAR UNE PUBLICATION OFFICIELLE »), les règles éditoriales, deux groupes de hashtags, deux signatures et un profil administrateur.

Production :

```bash
npm run build
```

```bash
npm run start
```

**Dépannage** :

- **« Sauvegarde en erreur »** (survol : « Serveur local injoignable ») : la page ne joint plus le serveur. La fenêtre de commande qui exécute `npm run start` doit rester ouverte. Sous Windows, un clic dans cette fenêtre la met en pause (« Sélectionner » dans son titre) : appuyez sur Échap pour la relancer. Si elle a été fermée, relancez `npm run start` dans le dossier du projet, puis rechargez la page.
- **« Fichier de sauvegarde verrouillé »** : un antivirus ou un outil de synchronisation (OneDrive…) tient `data/hexagone-studio.json` ouvert. L'application réessaie pendant 2 secondes ; si le message reste, rechargez la page, ou placez le projet hors d'un dossier synchronisé.

| Script                            | Rôle                                                                         |
| --------------------------------- | ---------------------------------------------------------------------------- |
| `npm run dev`                     | Serveur de développement                                                     |
| `npm run build` / `npm run start` | Build et serveur de production                                               |
| `npm run typecheck`               | Types de routes Next puis `tsc --noEmit`                                     |
| `npm run lint`                    | ESLint sur tout le projet                                                    |
| `npm run format` / `format:check` | Prettier (avec tri des classes Tailwind)                                     |
| `npm run test`                    | Tests unitaires Vitest (`tests/unit`)                                        |
| `npm run test:e2e`                | Tous les tests Playwright (`tests/e2e`)                                      |
| `npm run test:scenarios`          | Les 26 scénarios de recette (`tests/e2e/scenarios`)                          |
| `npm run test:pwa`                | Scénario 26 (PWA) sur un build de production                                 |
| `npm run check:bundle`            | Après un build : aucune clé, aucun SDK ni hôte de fournisseur IA côté client |
| `npm run check:pwa`               | Serveur de production lancé : service worker, installabilité, hors ligne     |
| `npm run screenshots`             | Captures de revue (iPhone et desktop, jour et nuit) dans `tests/screenshots` |

## Écrans

| Écran                             | Rôle                                                                                                                           |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Accueil (`/`)                     | NOUVEAU WORDING, accès LIVE SHOW / DAILY & MEDIA, 3 idées du jour, dernières générations et publications, état de l'outil.     |
| Social Studio (`/studio`)         | Brief, trois variantes éditables avec leurs versions, aperçu Instagram, Facebook, X, TikTok, déclinaison sur les réseaux.      |
| Bibliothèque (`/library`)         | Publications de la ligue : recherche, filtres, liste ou grille, fiche, imports.                                                |
| Combattants, Événements           | Fiches datées (« À vérifier » après 90 jours), palmarès daté, fight card, diffuseurs et horaires confirmés.                    |
| Hashtags & signatures             | Groupes de hashtags, signatures à variables avec aperçu sur un événement.                                                      |
| ADN éditorial (`/editorial`)      | Profil de style mesuré par mode, comparaison, validation par un administrateur, règles éditoriales.                            |
| Campagnes (`/campaigns`)          | Plan de communication daté d'un combat : storyline, étapes, calendrier, exports.                                               |
| Idées (`/ideas`)                  | Publications à faire, justifiées et sourcées : Aujourd'hui, Cette semaine, Plus tard ; Rédiger, Planifier, Plus tard, Ignorer. |
| Calendrier (`/calendar`)          | Jour, Semaine, Mois, Agenda ; glisser-déposer ; fiche du post ; rappels ; export `.ics` et Google Agenda.                      |
| Atelier Français (`/french`)      | Vérifier un texte, points faibles, entraînement, référentiel des règles, dictionnaire maison, réglages du correcteur.          |
| Historique, Publications validées | Toutes les générations et leurs statuts ; versement contrôlé des textes validés dans la bibliothèque.                          |
| Paramètres (`/settings`)          | Intelligence artificielle, Préférences (dont Apparence), Gestion des données, Utilisateurs, Sources d'actualité.               |
| Plus (`/plus`, mobile)            | Tous les écrans hors tab bar, en cellules groupées.                                                                            |

Une **Session Live** (barre sous la barre de navigation, en LIVE SHOW) garde l'événement en cours : ses informations pré-remplissent les briefs du gala.

## Interface : thèmes, iPhone, application installable

Sur téléphone, l'interface reprend les principes d'iOS (sans icônes SF Symbols ni polices SF embarquées) : barre de navigation translucide à grand titre, **tab bar** sous 768 px (Accueil, Studio, Calendrier, Idées, Plus), listes groupées, feuilles qui montent du bas, confirmations de suppression en ActionSheet. Sur ordinateur, c'est un tableau de bord sobre : **barre latérale** repliable en colonne d'icônes, fil d'Ariane, surfaces plates séparées par des bordures de 1 px.

- **Thèmes** : Jour, Nuit ou Automatique (défaut, suit le système). Bouton soleil / lune dans la barre de navigation, ou Paramètres > Préférences > Apparence. Le choix est propre à chaque appareil. L'aperçu des réseaux a son propre interrupteur clair / sombre.
- **Accent** : le rouge LIVE ou l'orange DAILY ne remplit que l'action principale de l'écran (Générer, Nouvel élément…) et les états « en direct ». Les autres boutons, les onglets et les liens restent neutres ; un statut a toujours un libellé.
- **Sobriété** : ni dégradé, ni ombre large, ni flou dans les composants (le flou est réservé aux barres et au fond des feuilles). Ces règles sont vérifiées par `npm run test`.
- **Contraste** : `npm run test` vérifie chaque paire texte / fond des deux thèmes (4,5:1 pour le texte, 3:1 pour les icônes).
- **Accessibilité** : `npm run test:e2e` passe axe-core sur tous les écrans, en Jour et en Nuit, sur téléphone et sur ordinateur, menus et fenêtres ouverts. Aucune violation grave (« serious » ou « critical ») n'est acceptée. Navigation complète au clavier, lien « Aller au contenu », palette `Ctrl+K`.

### Utiliser l'app sur iPhone

- `localhost` sur l'ordinateur n'est pas accessible depuis le téléphone.
- Le service worker, l'installation sur l'écran d'accueil et les notifications exigent **HTTPS** (sauf sur `localhost`).
- Les données IndexedDB sont **propres à chaque appareil et à chaque navigateur**. Sans synchronisation, le téléphone et l'ordinateur n'ont pas les mêmes données ; l'export / import JSON (Gestion des données) permet un transfert manuel.

Par ordre de simplicité :

1. **Tester l'interface** sur iPhone, sur le même réseau Wi-Fi :

   ```bash
   npx next dev --experimental-https -H 0.0.0.0
   ```

   Ouvrir `https://<adresse IP de l'ordinateur>:3000` dans Safari et accepter le certificat. Suffisant pour juger le design, pas pour un usage quotidien.

2. **Usage réel sur téléphone** : déploiement privé (par exemple Vercel) protégé par une authentification, avec la synchronisation Supabase. Hors périmètre de cette version ; l'architecture ne l'empêche pas.

**Installer sur l'écran d'accueil** : dans Safari, Partager, puis « Sur l'écran d'accueil ». L'application s'ouvre alors en plein écran. Le service worker (`public/sw.js`, actif en production seulement) garde l'interface en cache pour un démarrage hors ligne ; les routes `/api/*` ne sont jamais mises en cache.

## Structure du projet

```
app/
  (workspace)/          Écrans : dashboard (/), studio, library, fighters, events, hashtags,
                        editorial, history, validated, settings/[section], plus, french,
                        calendar, campaigns, ideas
  api/                  Routes serveur : generate, refine, decline, ai/test, ai/status,
                        storage/snapshot, storage/restore, french/check, calendar/ics,
                        campaign/plan, suggestions/ai, news/fetch
components/             Un dossier par écran (studio, library, events…), ui/ pour les primitives
hooks/                  Accès aux données (useRepository + useLiveQuery), raccourcis, Studio
stores/                 États d'interface (Zustand) : studio, bibliothèque, shell, notifications
lib/                    Logique métier pure, sans React
  categories/           Registre des 38 catégories et de leurs champs
  database/             Dexie, DataRepository, instantanés, seed, synchro fichier
  editorial/            Règles, linter, extracteur de style, profils
  retrieval/            Index BM25, score, recherche des références
  generation/           Moteur natif (native/), Fact Guard, anti-copie, orchestrateur
  ai/                   Couche IA serveur : adaptateurs, prompts, clés, routes
  import/ library/      Imports, classifieur, doublons, requête de la bibliothèque
  french/               Atelier Français : règles locales, couches distantes, dictionnaire
  calendar/             Fuseau, vues, récurrence, rappels, planificateur, ICS
  campaign/             Faits, angles, gabarits, planificateur de campagne
  suggestions/ news/    Générateurs d'idées, score ; flux RSS et protection SSRF
  engagement/           Statistiques saisies ou importées
  fighters/ events/ hashtags/ history/ data/ …   Logique de chaque écran
types/domain.ts v2.ts   Schémas Zod du domaine et des tables V2 (source de vérité des types)
tests/unit/             Vitest     tests/e2e/   Playwright (scenarios/ : recette, 26 scénarios)
data/                   Sauvegarde locale (ignorée par git)
```

## Base locale : IndexedDB et dossier `data/`

- **IndexedDB** (Dexie, base `hexagone-social-studio`) est la base de travail : bibliothèque, fiches, générations et révisions, sessions, profils de style, réglages. Toute écriture passe par `DataRepository` (`lib/database/repository.ts`) et est validée par les schémas Zod.
- **Fichier `data/hexagone-studio.json`** : après chaque écriture (avec un court délai), l'application envoie un instantané complet à la route locale `/api/storage/snapshot`, qui l'écrit sur le disque. Une copie datée est gardée régulièrement dans `data/backups/`. L'indicateur « Sauvegardé · il y a 3 s » du header suit cet état.
- **Au démarrage**, si IndexedDB est vide (autre navigateur, données effacées) et que le fichier existe, l'application propose de le restaurer. « Ignorer » démarre avec les exemples fictifs et garde une copie du fichier dans `data/backups/`.
- Le brouillon du Studio (brief en cours) est aussi gardé dans le `localStorage` du navigateur.
- Variables : `FILE_SYNC_ENABLED` (désactive la copie fichier), `STORAGE_DIR`, `STORAGE_MAX_BYTES`, `STORAGE_BACKUP_INTERVAL_MS`.
- Aucune clé API n'est jamais écrite dans IndexedDB, le `localStorage`, le fichier ou un export : la route refuse tout instantané qui contient un champ de type clé, jeton ou secret.

## Sauvegarde et restauration

Tout se fait dans **Paramètres > Gestion des données** (`/settings/data`) :

| Action               | Détail                                                                                                   |
| -------------------- | -------------------------------------------------------------------------------------------------------- |
| Export JSON intégral | Toutes les tables et `schemaVersion`, jamais de clé API. Se réimporte tel quel.                          |
| Bibliothèque en CSV  | UTF-8 avec BOM (accents et emojis corrects dans Excel), séparateur `;`, colonnes de l'import CSV.        |
| Excel                | Une feuille par table, plus les réglages.                                                                |
| Import JSON          | Aperçu des volumes. « Fusionner » (défaut, doublons ignorés) ou « Remplacer » (deux confirmations).      |
| Restaurer            | Depuis `data/hexagone-studio.json` ou une sauvegarde de `data/backups/`.                                 |
| Exemples fictifs     | Suppression des six publications de démonstration.                                                       |
| Réinitialiser        | Trois confirmations, export JSON téléchargé automatiquement avant, retour à l'état du premier lancement. |

Avant tout remplacement, l'état courant est copié dans `data/backups/` ; si la copie fichier est désactivée, un export JSON est téléchargé à la place.

## Importer des wordings

La **Bibliothèque** (`/library`) propose trois imports. Tous passent par l'étape **Vérifier** (catégorie et mode proposés, plateforme, doublons, actions groupées, fusion et scission de lignes) puis **Confirmer** (« Importer N publications »).

- **Collage en masse** : les publications à la suite, séparées par une ligne qui ne contient que `===` (règle exacte : `/^\s*={3,}\s*$/m`). Compteur en direct.
- **CSV ou Excel (`.xlsx`)** : colonnes reconnues sans tenir compte de la casse ni des accents : `texte` (requise), `mode`, `categorie`, `combattants` (séparés par `;`), `evenement`, `date`, `reseau`, `lien`, `hashtags`, `cta`, `tags`, `commentaire`, et, en option, les statistiques `likes`, `nb_commentaires`, `partages`, `enregistrements`, `vues`, `portee`, `releve` (date du relevé). Un écran de correspondance s'affiche si un en-tête n'est pas reconnu. Le modèle CSV se télécharge depuis la modale ; l'export CSV de la bibliothèque se réimporte tel quel.
- **Instagram** : légende collée avec son lien (stocké, jamais consulté), ou fichier `posts_1.json` de l'export Meta « Télécharger vos informations » au format JSON. L'encodage cassé des exports Meta est corrigé, les emojis sont restaurés, un aperçu s'affiche avant l'import. Aucun appel n'est fait à Instagram ; la connexion à l'API officielle est décrite dans `lib/import/instagram-api.README.md` (non implémentée).

**Classifieur** (`lib/import/classifier.ts`) : mots-clés et emojis pondérés par catégorie ; à partir de 30 publications réelles catégorisées, les 5 plus proches voisines (BM25) votent aussi. Sous 0,4 de confiance, la ligne est marquée « À catégoriser ». **Doublons** : exact par empreinte du texte normalisé, proche au-delà de 85 % de suites de trois mots communes, dans le lot et contre la bibliothèque. Les doublons sont ignorés par défaut ; « Remplacer » demande une confirmation.

Au-delà de 10 publications importées, le profil de style du mode est recalculé et proposé ; un administrateur le valide dans **ADN éditorial**.

## Moteur natif : fonctionnement et limites

Le moteur natif (`lib/generation/native/`) est un moteur de **composition**, pas une IA.

1. **Contexte** (`context.ts`) : le brief, la Session Live, les fiches combattant et événement deviennent des variables (`{winner}`, `{eventLabel}`, `{dateLabel}`…) et une liste de **faits autorisés**. Une variable n'existe que si sa source est renseignée.
2. **Modèles** (`templates/`) : chaque catégorie fournit des banques de formulations (accroches, corps, contexte, histoire). La fabrique en tire 3 modèles par variante, aux structures différentes : **Signature HEXAGONE** (accroche, corps, information, CTA, signature, hashtags), **Punchy** (court, sans CTA) et **Storytelling** (angle, plusieurs paragraphes).
3. **Composition** (`composer.ts`) : un segment dont une variable manque est supprimé, jamais complété. Les formulations sont choisies par une graine stable : même brief, même résultat ; « Générer » à nouveau change de formulations.
4. **Sélection** (`engine.ts`) : chaque candidat est noté selon la proximité avec les accroches récentes (anti-répétition), les expressions surutilisées du profil, la longueur cible du profil validé et les patrons d'accroche fréquents.
5. **Contrôles** : linter éditorial (« de HEXAGONE MMA », espaces insécables, emojis, règle Samba Sima…), Fact Guard (tout nombre, date, horaire, nom propre ou diffuseur absent des faits est signalé) et anti-copie (une référence n'est jamais recopiée).
6. **Retouches** : raccourcir, plus percutant, plus institutionnel, nouvelle accroche, emojis, reformuler… Chaque retouche ajoute une révision.

**Limites** :

- Il ne rédige qu'avec les formulations de ses modèles : il ne crée pas de phrase nouvelle et ne reformule pas librement.
- La « consigne particulière » d'une retouche exige un fournisseur IA (le bouton est désactivé et expliqué en natif).
- Une information absente du brief ou des fiches n'apparaît jamais : un brief maigre donne un texte court.
- Le style appris (longueurs, emojis, accroches, hashtags) n'est appliqué qu'après validation du profil par un administrateur.

## Atelier Français

Correcteur d'orthographe, de grammaire et de typographie, actif partout où l'on écrit : éditeur de variantes, déclinaisons, fiche wording, écran « Vérifier un texte ». Les fautes sont soulignées (rouge : faute, orange : à corriger ou « À vérifier », bleu pointillé : suggestion). Un clic ouvre la règle, la correction proposée et quatre actions : Corriger, Ignorer ici, Ignorer cette règle, Ajouter au dictionnaire. « Tout corriger » n'applique que les fautes sûres et la typographie. Valider une variante qui contient encore une faute demande confirmation.

Trois couches :

1. **Règles locales**, toujours actives, hors ligne : 164 règles en 12 familles (homophones, accords, participe passé, conjugaison, pluriels, nombres, confusions, majuscules, typographie, pléonasmes, syntaxe, marque), chacune avec son explication et ses exemples MMA. Hashtags, mentions, liens, emojis, citations de combattants et mots du dictionnaire ne sont jamais analysés.
2. **LanguageTool** (facultatif), serveur libre hébergé par vos soins :

```bash
docker run -d -p 8010:8010 erikvl87/languagetool
```

Puis dans `.env.local` :

```bash
LANGUAGETOOL_URL=http://localhost:8010
```

Le bouton **Tester** de **Atelier Français > Réglages** vérifie la connexion. Sans URL, ou si le serveur ne répond pas (délai de 8 s), la couche est ignorée sans bloquer.

3. **Relecture IA** (facultative) : le fournisseur choisi dans Paramètres > Intelligence artificielle, mêmes règles de clés que la génération. Elle corrige sans reformuler : une correction qui change plus de trois mots de suite est rejetée.

Le dictionnaire maison regroupe le lexique MMA livré, les noms tirés des fiches (combattants, événements, salles, villes, diffuseurs, calculés à la volée) et les ajouts du CM (saisie ou import CSV, un mot par ligne). Les sorties des moteurs natif et IA passent par le correcteur avant affichage. Le Référentiel liste toutes les règles ; seul un administrateur les active ou les désactive.

## Calendrier éditorial et rappels

L'application **ne publie rien** sur Instagram, Facebook, X ou TikTok. Elle planifie et rappelle ; vous publiez vous-même, puis vous marquez le post comme publié (heure réelle, lien facultatif) : il entre alors dans la bibliothèque avec le statut « Publié ».

- **Planifier** : bouton « Planifier » sur chaque variante du Studio (date, heure, plateformes, format, rappels, notes). Le texte est copié dans l'élément et la génération y est liée. Depuis le calendrier : bouton « Nouvel élément », le « + » sur iPhone ou un créneau vide, pour un post (idée sans texte, à rédiger ensuite dans le Studio) ou un rappel simple. Récurrence : quotidienne, hebdomadaire, mensuelle ou règle RFC 5545.
- **Vues** : Jour, Semaine (7 h à 24 h par défaut), Mois, Agenda (avec « À planifier » en tête). Déplacer un élément : glisser-déposer à la souris, appui maintenu puis glisser au doigt, ou `Alt` + flèches au clavier. Une bannière permet d'annuler.
- **Fuseau** : dates stockées en UTC, affichées en Europe/Paris (modifiable dans Calendrier > Réglages). Un post à 18 h reste à 18 h au changement d'heure.
- **Posts non publiés** : un post dont l'heure est passée sans déclaration de publication passe « Non publié ». Actions rapides : Publié, Reprogrammer, Annuler.

### Rappels : ce qui marche vraiment

1. **Dans l'application** : vérification toutes les 30 secondes et à chaque retour sur l'onglet. Bannière, pastille sur l'onglet Calendrier, regroupement des rappels échus pendant l'absence (« 3 rappels pendant votre absence »). Rien ne sonne si l'application est fermée.
2. **Notifications du système** : à autoriser dans Calendrier > Réglages (jamais demandé au chargement). Elles fonctionnent tant que l'application est ouverte dans un onglet, ou installée et active. Sur iPhone, elles exigent l'application installée sur l'écran d'accueil et servie en HTTPS.
3. **Export `.ics`, le plus fiable** : « Ajouter à mon calendrier » sur un élément, « Exporter la période » dans la barre du calendrier, ou tout le calendrier dans les réglages. Chaque rappel devient une alarme (`VALARM`) du calendrier du téléphone. L'identifiant (`UID`) est stable : réimporter met l'événement à jour au lieu de le dupliquer. Une série est exportée en heure locale du téléphone. Lien « Google Agenda » en alternative.

**Évolution possible** : des rappels qui sonnent application fermée demandent des notifications push serveur (Web Push, clés VAPID, serveur toujours actif qui envoie les messages à l'heure dite). Hors périmètre de la V2 : l'architecture actuelle est entièrement locale.

## Plans de campagne

À partir d'une annonce de combat, l'application prépare une stratégie de communication datée, cohérente avec le storytelling du combat, que vous ajustez puis envoyez dans le calendrier.

- **Points d'entrée** : « Créer la campagne de ce combat » sous une annonce validée du Studio (annonce de combat, main event), dans le menu d'une annonce de la bibliothèque, sur chaque combat enregistré de la fight card, ou Plus > Campagnes > « Nouvelle campagne ».
- **Storyline** : l'application rassemble les faits des fiches (palmarès daté, série de victoires calculée sur l'historique saisi, club, catégorie, enjeu, précédent affrontement, combat à domicile, écart d'expérience). Elle propose jusqu'à trois angles (défense ou quête du titre, expérience face à la relève, retour après une défaite, ascension, revanche, domicile, styles opposés), chacun avec les faits sur lesquels il repose. Vous choisissez, modifiez la phrase, ajoutez une tagline, des mots-clés, ce qu'il faut éviter et un hashtag de campagne facultatif, puis vous validez.
- **Plan** : gabarit selon la position (main event, co-main, combat classique) et l'intensité (légère, standard, intense). Dates calculées depuis la date d'annonce, la date de l'événement et les jalons **confirmés** de sa fiche (pesée, conférence de presse, journée média). Un jalon non confirmé laisse l'étape « À confirmer », sans date. Un événement sans date donne un plan relatif (J-42, J-7…). Les étapes passées sont « à rattraper » ou retirées. Les jours déjà chargés sont évités. L'heure proposée vient des heures de publication préférées (12 h 30 et 18 h 30 par défaut), jamais d'un horaire d'événement. Ces heures, par plateforme, et le rappel par défaut des étapes se règlent dans Calendrier > Réglages > « Plans de campagne ».
- **Rédiger** : une étape s'ouvre dans le Studio avec son brief. L'angle, la tagline et les mots-clés du storyline validé entrent dans chaque génération (moteur natif et IA), et les accroches déjà produites dans la campagne ne sont pas répétées.
- **Calendrier** : « Tout ajouter au calendrier » envoie le plan en un geste : étapes acceptées et étapes du plan natif encore proposées (idée datée, ou « À confirmer » sans date), avec les rappels par défaut. Les étapes retirées restent dehors, comme les propositions de l'IA tant qu'elles ne sont pas acceptées. « Planifier » sur une étape l'envoie seule. Exports : `.ics` de la campagne, CSV du plan.
- **IA (facultatif)** : « Enrichir avec l'IA » reformule angles et objectifs et propose au plus trois étapes, marquées « Proposé par l'IA ». Toute proposition qui contient une date, un horaire ou un chiffre absent des fiches est écartée.

### Ajouter un gabarit ou une étape

Les étapes sont décrites une fois dans `lib/campaign/steps.ts` : clé, phase, ancrage (`announce` + n jours, `midpoint`, `event` + n jours, ou un jalon de la fiche via `dependsOn`), J-n indicatif pour un plan relatif, titre et objectif (seuls les noms des combattants y entrent), format, mode et catégorie, et les marqueurs `optional` (retirée en intensité légère) ou `intenseOnly`. Les gabarits sont des listes d'étapes dans `lib/campaign/blueprints.ts`, choisies par `blueprintFor(position, intensité)`. Une nouvelle étape s'ajoute à la liste voulue ; le planificateur calcule ses dates, évite les jours chargés et laisse « À confirmer » ce qui dépend d'un jalon absent. Le test de propriété `tests/unit/campaign/property.test.ts` vérifie qu'aucune date ni aucun chiffre hors fiches n'apparaît.

## Idées : suggestions de posts

L'onglet **Idées** propose chaque jour une liste courte de publications à faire. Chaque idée dit **pourquoi** (« Combat dans 12 jours. Aucun post sur Jean Dupont depuis 40 jours. ») et **d'où** (puces cliquables vers la fiche, l'événement, le post, la campagne, le jour du calendrier ou l'article).

- **Ce qui les nourrit** : les publications réellement enregistrées (bibliothèque datée, posts marqués publiés, générations publiées), le calendrier, les campagnes, les fiches combattants et événements, et, en option, les flux d'actualité et les statistiques saisies. Les exemples fictifs n'en produisent aucune. L'application ne lit pas les comptes Instagram, Facebook, X ou TikTok : l'écran affiche la date de la dernière publication enregistrée et un raccourci « Importer mes derniers posts ».
- **Score** : urgence (0-40), manque (0-25), importance (0-20), équilibre (0-10), fraîcheur de la source (0-5), moins une pénalité si une idée proche a été refusée dans les 14 jours. Liste du jour : 8 idées au plus, d'au moins 2 types. Recalcul à l'ouverture de l'onglet et de l'Accueil, et à chaque changement des données (publication marquée, élément planifié, article retenu).
- **Actions** : **Rédiger** ouvre le Studio pré-rempli ; **Planifier** crée une idée datée dans le calendrier (à l'heure préférée de la plateforme) ; **Plus tard** (demain, dans 3 jours, la semaine prochaine) ; **Ignorer**, avec un motif facultatif. Une idée ignorée ne revient pas (« Mauvais moment » : elle peut revenir après 7 jours). Sur iPhone : glisser vers la droite pour planifier, vers la gauche pour ignorer.
- **« Affiner avec l'IA »** (si un moteur IA est choisi) : titre reformulé et angle de storytelling. Une reformulation qui contient une date, un horaire ou un chiffre absent de l'idée est écartée ; les sources restent celles du moteur natif.

### Les générateurs

Un fichier pur par type, dans `lib/suggestions/generators/` ; les seuils sont réunis dans `lib/suggestions/rules.ts`.

| Type                | Déclencheur                                                                                         |
| ------------------- | --------------------------------------------------------------------------------------------------- |
| `upcoming_event`    | Événement dans les 45 jours, dernier post sur lui trop ancien (10, 7, 4 ou 2 jours selon J-n).      |
| `fighter_spotlight` | Combattant de la fight card sans post sur lui depuis 21 jours et sans post prévu.                   |
| `campaign_next`     | Étape de campagne acceptée, due dans les 3 jours, pas encore rédigée.                               |
| `calendar_gap`      | Jour des 7 prochains sous le rythme habituel (médiane du jour de la semaine sur 8 semaines).        |
| `ticketing_push`    | J-21, J-7 ou J-2 sans post billetterie depuis 5 jours.                                              |
| `media_relay`       | Journée média, conférence ou entraînement public confirmés, ou rappel « Passage TV… », sans relais. |
| `anniversary`       | Résultat publié ou victoire de l'historique d'une fiche il y a 1, 2… ans, à 3 jours près.           |
| `result_followup`   | Événement terminé depuis moins de 3 jours, posts LIVE publiés, ni récap ni remerciements.           |
| `unpublished_ready` | Wordings validés depuis plus de 5 jours, ni planifiés ni publiés.                                   |
| `format_balance`    | Type de post habituel (présentation, rétrospective, relais média) absent depuis 30 jours.           |
| `top_performer`     | Catégorie à 1,3 fois la médiane des likes ou plus, avec au moins 8 posts mesurés.                   |
| `news_mention`      | Article d'un flux configuré qui cite un combattant (nom complet ou surnom) ou un événement.         |

**Ajouter un générateur** : un fichier dans `lib/suggestions/generators/` qui reçoit le contexte (`SuggestionContext`) et renvoie des candidats avec au moins une source et un `dedupeKey` stable ; le type dans `SuggestionKindSchema` (`types/v2.ts`), son libellé dans `KIND_LABELS` (`lib/suggestions/labels.ts`), l'entrée dans `GENERATORS` (`generators/index.ts`) et ses tests dans `tests/unit/suggestions/`.

### Flux d'actualité (facultatif)

**Paramètres > Sources d'actualité** : adresse d'un flux RSS ou Atom (média spécialisé, alerte Google en RSS…), activation, bouton « Tester ». Les flux sont lus par la route `/api/news/fetch` à l'ouverture de l'onglet Idées (au plus une fois par heure) et sur « Actualiser ».

- **Sécurité** : adresses `http(s)` publiques seulement. `localhost`, les noms sans domaine, les IP privées, locales ou réservées sont refusés, y compris quand un nom public s'y résout ou qu'une redirection y mène (chaque redirection est revérifiée, 3 au plus). 8 secondes et 2 Mo au plus par flux. Limite connue : entre la vérification DNS et la connexion, un DNS malveillant pourrait changer de réponse.
- **Ce qui est gardé** : titre, lien, source, date et fiches trouvées, pour les seuls articles qui citent un combattant (nom complet ou surnom, sans accents ni casse, jamais le prénom seul) ou un événement (avec son numéro). Aucun contenu d'article n'est stocké, et rien d'un article n'entre dans un brief : le CM vérifie les faits avant de rédiger.

### Statistiques d'engagement (facultatives)

Sur un post publié de la bibliothèque, menu **Statistiques** : J'aime, commentaires, partages, enregistrements, vues, portée et date du relevé. Elles s'importent aussi par CSV (colonnes ci-dessus). Elles ne sont jamais récupérées en ligne. Aucune comparaison sous 8 posts mesurés dans une catégorie, et chaque comparaison affiche le nombre de posts mesurés.

**Évolution possible** : une connexion à l'API officielle Instagram Graph (compte professionnel, jeton délivré par Meta) pourrait importer les derniers posts et leurs statistiques. Elle n'est pas implémentée : voir `lib/import/instagram-api.README.md`.

## Clés API : `.env.local` et clé de session

Le moteur natif fonctionne sans clé. Pour rédiger avec Claude ou OpenAI :

1. **`.env.local` (recommandé)** :

```bash
ANTHROPIC_API_KEY=...
ANTHROPIC_MODEL=claude-sonnet-5-5
```

Pour OpenAI : `OPENAI_API_KEY` et `OPENAI_MODEL` (aucun modèle par défaut). `AI_PROVIDER` fixe le moteur choisi au premier lancement (`native`, `anthropic`, `openai`), `AI_TIMEOUT_MS` le délai maximal d'un appel (30 s par défaut).

2. **Clé de session**, en développement : coller la clé dans **Paramètres > Intelligence artificielle** (`/settings/ai`). Elle reste dans le `sessionStorage` de l'onglet, part vers la route locale dans l'en-tête `x-hex-provider-key` et n'est jamais enregistrée. En production, cette saisie est désactivée, sauf `ALLOW_CLIENT_KEYS=true`.

3. Choisir le moteur dans le même écran, puis **Tester la connexion** : vrai appel au fournisseur, avec la latence et le modèle, ou l'erreur exacte (par exemple « clé refusée par le fournisseur (401) »).

Les appels passent uniquement par les routes serveur. En cas d'échec (clé absente ou refusée, quota, délai, réponse illisible), le moteur natif prend le relais avec le message « Génération IA indisponible (motif). Propositions produites par le moteur natif. ». Les sorties IA passent par le même linter, Fact Guard et anti-copie. Après un build, `npm run check:bundle` vérifie qu'aucune clé, aucun SDK ni hôte de fournisseur n'est dans le code envoyé au navigateur.

## Ajouter un fournisseur IA

1. Écrire un pilote dans `lib/ai/adapters/<nom>.ts` qui implémente `ProviderDriver` (`lib/ai/types.ts`) : `complete()` (sortie structurée validée par les schémas de `lib/ai/schema.ts`) et `ping()` (vrai appel léger pour « Tester la connexion »). Traduire les erreurs avec `lib/ai/errors.ts`.
2. L'ajouter à `DRIVERS` dans `lib/ai/registry.ts`.
3. Ajouter son identifiant à `EngineSchema` (`types/domain.ts`), ses variables d'environnement à `ENV_NAMES` (`lib/ai/keys.ts`) et à `.env.example`, et son libellé à `lib/ai/indicator.ts`.
4. Ajouter son hôte et son SDK à la liste de `scripts/check-bundle.mjs`.
5. Tests : `tests/unit/ai/routes.test.ts` montre comment simuler un fournisseur au niveau HTTP.

Le SDK n'est importé que par le pilote, qui n'est chargé que par les routes serveur.

## Ajouter une catégorie ou un modèle natif

1. **Catégorie** : une entrée dans `lib/categories/live.ts` ou `lib/categories/daily.ts` : identifiant, mode, groupe (DAILY) ou famille (LIVE), libellé, emoji, champs requis et optionnels, préréglages, consigne de ton, signature par défaut, raccourci clavier (LIVE). Un champ nouveau se déclare dans `lib/categories/fields.ts` ; le formulaire du Studio se génère seul.
2. **Modèles natifs** : une entrée `CategoryCopy` dans `lib/generation/native/templates/live.ts`, `daily.ts` ou `media.ts` (banques d'accroches par variante, corps, contexte, histoire). La fabrique produit les 3 modèles par variante. Règles : aucun nombre, nom, date ni diffuseur écrit en dur (tout passe par une variable), pas d'accord de genre.
3. **Classifieur** (facultatif) : des mots-clés et emojis pour la catégorie dans `RULES` (`lib/import/classifier.ts`).
4. Mettre à jour le décompte des catégories dans `tests/unit/categories/registry.test.ts`, puis lancer `npm run test` : le test de propriété du moteur (200 briefs aléatoires, aucune invention) et le catalogue (3 modèles par variante, structures distinctes) doivent rester verts.

## Recherche des références

Avant chaque génération, le Studio choisit dans la bibliothèque 5 à 10 publications réelles qui servent de références de style.

1. **Filtre dur** : même mode que le brief (une référence LIVE ne sert jamais en DAILY, et inversement), publications marquées « référence de style », exemples fictifs exclus sauf option explicite, références écartées par le CM retirées.
2. **Score pondéré** (`lib/retrieval/scorer.ts`), poids modifiables dans les réglages :

   | Composante          | Poids | Valeur                                                                |
   | ------------------- | ----- | --------------------------------------------------------------------- |
   | Même catégorie      | 0,30  | 1, ou 0,5 si catégorie voisine (même groupe DAILY, même famille LIVE) |
   | Combattants         | 0,20  | part des combattants du brief présents (fiche liée ou nom cité)       |
   | Même événement      | 0,10  | fiche liée ou nom de l'événement cité                                 |
   | Similarité du texte | 0,25  | BM25 entre le brief et le post, normalisé sur le meilleur             |
   | Même plateforme     | 0,10  | 1 ou 0                                                                |
   | Fraîcheur           | 0,05  | exp(-âge en jours / 365)                                              |
   | Déjà utilisée       | -0,15 | référence d'une des 5 dernières générations                           |

3. **Diversité** : au plus 3 références de même structure (H-B-C-T...). Au-delà des 5 premières, une référence doit atteindre 40 % du meilleur score.

L'index BM25 (`lib/retrieval/index.ts`) vit en mémoire. Il est construit au chargement, puis mis à jour publication par publication à chaque écriture, y compris depuis un autre onglet (`connectRetriever`, `lib/retrieval/service.ts`).

## Évolutions futures : Supabase, pgvector, Web Push, API Meta

Rien de cela n'est implémenté ; l'architecture le prépare.

**Supabase** : un `SupabaseRepository` implémenterait le même contrat `DataRepository` que `DexieRepository`, pour la synchro entre postes, de vrais comptes et le contrôle des rôles côté serveur (RLS). Le reste de l'application ne change pas. Le détail (correspondance des tables, sécurité, migration depuis le fichier local) est dans [`lib/database/supabase.README.md`](./lib/database/supabase.README.md).

**pgvector** (`PgVectorRetriever`) : le contrat `Retriever` (`lib/retrieval/retriever.ts`) permet d'ajouter un second moteur sans toucher au Studio :

- **Stockage** : colonne `embedding vector(n)` sur la table `wordings` de Supabase (voir `lib/database/supabase.README.md`), index HNSW.
- **Calcul des embeddings** : côté serveur uniquement, dans une route Next.js, avec la clé du fournisseur gardée dans `.env.local` (règle 1.5). Recalcul à chaque modification du texte.
- **Requête** : même filtre dur en SQL (`mode`, `is_reference`, `is_demo`), puis recherche des plus proches voisins sur l'embedding du brief.
- **Score** : la similarité cosinus remplace ou complète la composante « similarité du texte » ; les autres composantes, la diversité et les limites restent identiques.
- **Repli** : si Supabase ou le fournisseur d'embeddings est indisponible, `LocalBm25Retriever` prend le relais.

**Web Push** : des rappels qui sonnent application fermée demandent des notifications push serveur (clés VAPID, abonnement du navigateur, serveur toujours actif qui envoie le message à l'heure dite). Le service worker (`public/sw.js`) gère déjà le clic sur une notification ; il resterait l'abonnement et l'envoi côté serveur, avec la synchronisation Supabase pour connaître les rappels.

**API Meta (Instagram Graph API)** : pour un compte professionnel, avec un jeton délivré par Meta, gardé côté serveur. Elle permettrait d'importer les derniers posts et leurs statistiques au lieu de les saisir ou de les importer par fichier (onglet Idées, statistiques d'engagement). Détail et limites dans [`lib/import/instagram-api.README.md`](./lib/import/instagram-api.README.md). Aucun scraping, aucun contournement des restrictions de Meta.

## Tests

```bash
npm run test
```

```bash
npm run test:e2e
```

```bash
npm run test:scenarios
```

```bash
npm run test:pwa
```

- **Unitaires** (Vitest, `tests/unit`) : contraste des tokens, thème sans flash (script d'en-tête exécuté), migration V1 → V2, règles de l'Atelier Français (fixtures fautives et correctes de chaque règle, corpus de 100 phrases MMA, 200 briefs natifs sans faute), linter, coupures, compteur X, séparateur `===`, classifieur, doublons, extracteur de style, recherche des références, moteur natif (structures distinctes, aucune invention, anti-répétition), Fact Guard, anti-copie, signatures, aller-retour export / import, masquage des clés dans les journaux, récurrences et fuseau horaire, génération ICS, planificateur de rappels, planificateur de campagne (gabarits, jalons, conflits), détection d'angles, générateurs de suggestions, score et dédoublonnage, correspondance RSS, protection SSRF, et la logique de chaque écran.
- **E2E** (Playwright, `tests/e2e`) : le serveur de développement démarre seul sur le port 3100 avec un dossier de sauvegarde dédié (`.e2e-data`). `tests/e2e/scenarios/` contient les 26 scénarios de recette, un fichier par scénario : les 15 de la V1, puis ceux de la V2 (iPhone en thème nuit, thèmes, cinq fautes connues, dictionnaire, calendrier, glisser-déposer, post manqué, campagne, Idées, PWA). `annexe-b-termine.spec.ts` rejoue la définition du « terminé » de la V1.
- **PWA** (`npm run test:pwa`, enchaîné par `test:e2e` et `test:scenarios`) : le scénario 26 tourne sur un build de production servi par `next start` (port 3300, dossier `.e2e-data-pwa`), seul contexte où le service worker est enregistré.
- **Accessibilité** (`tests/e2e/refonte-r8-a11y.spec.ts`, lancé par `test:e2e`) : axe-core sur les 25 écrans de la navigation et sur les menus et fenêtres principaux (Studio, Bibliothèque, Calendrier, campagne, palette, profils, confirmation), sur téléphone et sur ordinateur, en Jour et en Nuit, en LIVE SHOW et en DAILY & MEDIA. Une violation « serious » ou « critical » fait échouer le test, avec l'écran, la règle et les éléments en cause.
- **Captures de revue** : `npm run screenshots` régénère `tests/screenshots/` (iPhone et desktop, thèmes Jour et Nuit).
- Chromium est préinstallé dans l'environnement de développement ; ailleurs : `npx playwright install chromium`.

## Raccourcis clavier

| Raccourci                      | Action                                                  |
| ------------------------------ | ------------------------------------------------------- |
| `Alt+L` / `Alt+D`              | Passer en LIVE SHOW / en DAILY & MEDIA                  |
| `Ctrl+K` (`Cmd+K` sur Mac)     | Palette : actions, wordings, combattants, événements    |
| `1` à `9`, `0`, `-`, `=`       | Catégories LIVE (hors d'un champ)                       |
| `Ctrl+Entrée`                  | Générer, même depuis un champ                           |
| `Ctrl+Maj+C` (ou `Ctrl+Alt+C`) | Copier la variante affichée (réglable dans Préférences) |
| `Alt+1` / `Alt+2` / `Alt+3`    | Afficher la variante 1, 2 ou 3 dans l'aperçu            |
| `?`                            | Tous les raccourcis du Studio                           |
| `Tab` au chargement            | Lien « Aller au contenu »                               |
