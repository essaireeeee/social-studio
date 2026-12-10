# CLAUDE.md : HEXAGONE MMA SOCIAL STUDIO

À relire au début de chaque phase. Cahiers des charges : `PROMPT.md` (V1, terminée) et `PROMPT_V2.md` (V2, en cours). L'avancement est dans `PROGRESS.md` (section « V2 » pour la V2).

## Méthode

- Les phases s'exécutent dans l'ordre. On ne passe pas à la suivante tant qu'un critère de validation échoue.
- Fin de phase : `npm run typecheck`, `npm run lint`, `npm run test` sans erreur, mise à jour de `PROGRESS.md` (fichiers créés, décisions, écarts justifiés), commit `phase-N: <résumé>` (V1) ou `v2-phase-N: <résumé>` (V2).
- V2 : les 26 scénarios de recette (`npm run test:scenarios` : les 15 de la V1, puis 16 à 26) restent verts. Aucune régression V1 n'est acceptée.
- Instruction impossible ou ambiguë : option la plus simple qui fonctionne réellement, documentée dans `PROGRESS.md`.
- Aucun bouton, écran ou fonction décoratif. Une fonctionnalité non implémentée n'apparaît pas, ou apparaît désactivée avec la mention « Bientôt disponible ».

## Règles non négociables

### Vérité des données

- Aucun moteur (natif ou IA) n'invente un résultat, un palmarès, une statistique, une date, un horaire, un diffuseur, un prix, une citation ou une information biographique.
- Une information absente du brief, de la session live ou des fiches combattant/événement n'apparaît pas dans le texte. Le segment qui en dépend est supprimé, pas complété.
- Toute fiche combattant ou événement affiche sa date de dernière mise à jour. Au-delà de 90 jours : badge « À vérifier ».

### Honnêteté du produit

- Le moteur natif est un moteur de composition à partir de modèles et de références. Il n'est jamais présenté comme une IA.
- L'aperçu réseaux sociaux affiche en permanence : « Simulation éditoriale : le rendu réel varie selon l'appareil et l'application ».
- Les six exemples de démonstration portent le badge « EXEMPLE FICTIF : À REMPLACER PAR UNE PUBLICATION OFFICIELLE » et sont exclus par défaut des statistiques, de l'ADN éditorial et de la recherche de références.
- Aucune connexion API simulée. Le test de connexion fait un vrai appel.
- Aucun scraping Instagram. Aucun contournement des restrictions de Meta.

### Séparation des univers

- LIVE SHOW et DAILY & MEDIA ont chacun leurs catégories, modèles, références et profil de style.
- Les références d'un mode ne servent jamais à générer dans l'autre.
- Changer de mode conserve les champs communs (combattants, événement), jamais les références.

### Statuts des contenus

Quatre états distincts, jamais confondus dans l'interface ni dans les données :

- `generated` : sortie brute d'un moteur.
- `edited` : texte modifié par le CM.
- `validated` : texte validé par le CM.
- `published` : texte que le CM déclare publié (action manuelle explicite).

Une génération ne devient une référence de style qu'après validation par le CM. Modifier l'ADN éditorial ou les règles exige le rôle administrateur.

### Sécurité des clés API

- Aucune clé en dur, ni dans le bundle client, ni dans IndexedDB, localStorage, le fichier de sauvegarde JSON ou les logs.
- Les appels aux modèles passent exclusivement par les routes serveur Next.js.
- Priorité 1 : `.env.local` côté serveur. Priorité 2 : clé saisie dans l'interface, gardée uniquement dans `sessionStorage`, transmise à la route locale par l'en-tête `x-hex-provider-key`, jamais persistée côté serveur.
- Saisie de clé dans l'interface désactivée si `NODE_ENV=production`, sauf `ALLOW_CLIENT_KEYS=true`.
- Le moteur natif reste disponible si le fournisseur IA échoue (bascule automatique, message clair).

### Règles éditoriales HEXAGONE MMA

- « de HEXAGONE MMA », jamais « d'HEXAGONE MMA ».
- Exceptions : « la ceinture d'HEXAGONE MMA », « le titre d'HEXAGONE MMA ».
- **Samba Sima**, en contexte positif (victoire, présentation, annonce, champion) : présenté comme un crack, un jeune phénomène exceptionnel. Jamais en contexte de défaite.
- Pas d'accroches répétitives, pas de hashtags systématiques, pas de surcharge d'emojis, pas de ton publicitaire sur chaque post, pas de formules typiques d'IA.
- Les références ne sont jamais recopiées textuellement.

### Règles ajoutées en V2 (section 1 de `PROMPT_V2.md`)

Toutes les règles ci-dessus restent en vigueur.

**Projet Voltaire**

- Le Projet Voltaire est un service propriétaire de la société Woonoz, sans API publique connue. Aucun appel, aucun scraping, aucune reproduction de ses exercices, de ses contenus pédagogiques, de son logo ou de son interface.
- Le module s'appelle **« Atelier Français »**. Seule mention autorisée, en texte simple dans l'écran « À propos du correcteur » : « Règles organisées par grandes familles, sur le modèle des référentiels d'orthographe professionnelle (type Projet Voltaire). Aucun lien ni partenariat avec le Projet Voltaire. »
- Explications de règles et exemples rédigés pour l'application, avec des phrases du monde du MMA. Exercices jamais repris d'une source externe.

**Interface** (règle amendée le 09/12/2026 par décision du CM, voir `docs/refonte/PLAN.md`, section 10)

- Sur téléphone : principes d'interface d'Apple (tab bar, listes groupées, sheets). Sur ordinateur : interface sobre de type tableau de bord (barre latérale repliable en icônes, fil d'Ariane, contenu), en place depuis le lot R2 de la refonte.
- Jamais d'icône SF Symbols ni de police SF embarquée. Icônes : `lucide-react`. Police : pile système.
- Matériau translucide flouté autorisé **uniquement** sur la barre de navigation, la tab bar et le fond des sheets. Nulle part ailleurs.
- Sobriété : aucun dégradé, aucune ombre large, aucun halo, aucun flou dans les composants, ni `squircle`, ni case à cocher à la couleur du mode (`accent-[var(--label)]`) (`lib/design/sobriety.ts`, vérifié par `tests/unit/design/sobriety.test.ts`). Surfaces plates séparées par des bordures de 1 px, hiérarchie portée par la typographie, libellés courts, pas d'emoji ni d'icône décorative dans l'interface.
- Accent : sur tout écran repris par la refonte, le rouge LIVE ou l'orange DAILY ne remplit que l'action principale de l'écran et les états « en direct ». Boutons secondaires, puces actives, onglets et liens restent neutres. Un statut (succès, alerte, erreur) est toujours accompagné d'un libellé.

**Calendrier et rappels**

- L'application ne publie rien sur Instagram, Facebook, X ou TikTok. Elle planifie et rappelle ; le CM publie lui-même puis marque le post comme publié.
- Les rappels du navigateur ne fonctionnent que si l'application est ouverte, et l'interface le dit. Le moyen fiable sur téléphone est l'export `.ics` avec alarmes (`VALARM`).
- Dates stockées en ISO 8601 UTC, affichées en Europe/Paris (fuseau configurable).

**Suggestions et campagnes**

- Une suggestion dit toujours pourquoi elle est proposée et d'où vient l'information (lien vers le post, l'événement, la fiche ou l'article source). Le schéma impose au moins une source.
- Une suggestion issue d'un flux d'actualité ne reprend que le titre et le lien. Le CM confirme les faits ; aucun fait d'un article n'entre dans un texte sans validation.
- Un plan de campagne ne crée aucune date, pesée, conférence de presse, face-à-face ou horaire absent de la fiche événement. Une étape qui dépend d'une info manquante est « À confirmer », sans date (le schéma `CalendarItem` refuse une date sur un élément `to_confirm`).
- Aucune statistique de performance inventée : elles n'existent que si le CM les saisit ou les importe.

**Sécurité des nouvelles routes**

- `/api/news/fetch` : URL `http(s)` publiques uniquement ; refuse `localhost`, les IP privées et les redirections vers elles (SSRF). Timeout 8 s, 2 Mo max par flux.
- Les routes IA V2 (`/api/french/check`, `/api/campaign/plan`, `/api/suggestions/ai`) réutilisent les adaptateurs, le prompt système de base, le post-traitement et la bascule native de la V1. Mêmes règles de clés.

## Conventions de code

- TypeScript `strict: true`, aucun `any` non justifié.
- Logique métier dans `/lib`, pure et testable, sans import React.
- Un composant par fichier, 250 lignes maximum, sinon découper.
- Types de domaine dérivés des schémas Zod (`z.infer`).
- Toute chaîne d'interface est en français.
- Aucun `console.log` de payload contenant un en-tête ou un corps de requête IA.

## Repères techniques

- Next.js 16 (App Router, Turbopack, `cacheComponents` actif). Cette version diffère de ce que tu connais : lire le guide concerné dans `node_modules/next/dist/docs/` avant d'écrire du code Next (voir `AGENTS.md`).
- Tailwind CSS v4 : les tokens sont définis dans `app/globals.css` (`:root[data-theme="light|dark"]` + `@theme inline`). Pas de `tailwind.config`.
- Design system V2 (section 5 de `PROMPT_V2.md`) : thèmes Jour / Nuit posés par `data-theme` (script d'en-tête + `next-themes`, clé `hex-theme`), indépendants de `data-mode`. Couleurs : `bg-bg`, `bg-surface`, `bg-surface-2`, `text-label`, `text-label-2`, `bg-fill`, `border-separator` (les noms V1 `bg-card`, `text-muted-foreground`… pointent sur ces tokens). **Texte d'accent : `text-accent-text`, `text-live-text`, `text-daily-text`** ; `bg-accent` est un remplissage de bouton (libellé blanc) ; `text-success|warning|danger` sont les variantes lisibles, `bg-*-fill` les aplats. Toute nouvelle paire texte / fond s'ajoute à `contrastPairs()` (`lib/design/contrast.ts`) : le test échoue sous 4,5:1. Typographie : `text-large-title` … `text-caption` (mobile, puis desktop dès 1 024 px), `text-field` pour les champs. Matériau translucide (`bar-material`) : barre de navigation, tab bar, fond des sheets, rien d'autre. Graphiques : séries `chart-1` (LIVE) et `chart-2` (DAILY), même valeur en Jour et en Nuit, contraste ≥ 3:1 testé ; toute nouvelle série passe d'abord le validateur de palette.
- Composants iOS (`components/ui/`) : `Dialog` (sheet vaul sur mobile, dialogue de 560 px ailleurs), `Sheet` (deux crans), `ActionSheet` (toute confirmation de suppression, via `ConfirmDialog`), `Segmented` (= SegmentedControl), `Switch`, `Stepper`, `Picker` / `TimeField`, `SearchField`, `Chip`, `Skeleton`, `EmptyState`, `Fab`, `GroupedSection` / `Cell`, `FormGroup` / `SwitchRow`, `SwipeActions` (glissement + menu contextuel équivalent), `ContextMenu`, bannières (`toast`, rendues par `sonner`). `Fab` seulement là où l'écran n'a pas d'autre action principale visible sur téléphone (Bibliothèque, Calendrier, Campagnes). `components/ui/chart.tsx` (`ChartContainer`, `ChartTooltipFrame`, `SeriesKey`) habille `recharts`, toujours importé par `next/dynamic` (`ssr: false`) pour rester hors du bundle initial. Depuis la refonte R1, ces composants gardent leur comportement iOS sur téléphone et prennent un aspect sobre sur ordinateur (bordure de 1 px, accent neutre). Menus d'actions : `components/ui/dropdown-menu.tsx` (R4, `DropdownMenuCheckboxItem` en R5) ; panneaux redimensionnables : `components/ui/resizable.tsx` (`react-resizable-panels`). Tables triables à sélection (R5) : `components/ui/table.tsx` et `components/data-table/` (`DataTable`, `selectionColumn`, `BulkBar`, `dataTableFeatures`) sur `@tanstack/react-table` v9 (`useTable` avec `features`, colonnes et `getRowId` définis hors du composant pour rester stables, tri `french` pour du texte, `isRowRangeSelectionEvent: isShiftClick` pour Maj+clic) ; une cellule qui déclenche une action lit son gestionnaire dans un contexte React, pas dans la définition des colonnes. Champ de date (R6) : `DateField` (`components/ui/date-field.tsx`) garde le `<input type="date">` natif comme source de la valeur (`AAAA-MM-JJ`, `onChange` inchangé) et ajoute sur ordinateur le bouton « Ouvrir le calendrier » (`components/ui/calendar.tsx`, `react-day-picker` 10, français, semaine du lundi, chargé par `next/dynamic`) ; `TypedInput` pour un formulaire générique. Jamais de `<Input type="date">` ; ne pas envelopper un `DateField` dans son `<label>` (libellé à côté avec `htmlFor`), sinon le nom du bouton entre dans celui du champ. Ne pas recréer une modale, un menu ou une table à la main : `radix-ui`, `vaul`, `cmdk` et `sonner` ne s'importent que dans `components/ui/` (et l'enveloppe `toast`), test à l'appui. Une section des Paramètres rend `SettingsScreen` (grand titre, description, filet ; cartes `settingsCard`, listes `settingsList`) ; la navigation entre sections est celle de la barre latérale.
- Shell (`components/layout/`, refait en R2) : `NavigationBar` (titre depuis `screenTitle`, retour depuis `parentOf` ; fil d'Ariane sur ordinateur, retour « ‹ » sur téléphone), `TabBar` (`TAB_ITEMS`), `Sidebar` (modèle `sidebar-07` : 260 px, repliable en colonne d'icônes de 48 px avec infobulles, état dans `data-sidebar` ; variante Tailwind `lg:sidebar-collapsed:` pour le mode icônes, `useIconSidebar()` côté React), `ModeSwitcher` (`placement` `sidebar` ou `screen`), `LiveSessionPill` (Session Live dans la barre de navigation, détail en `Popover` sur ordinateur, en feuille sur téléphone), écran Plus (`MORE_ITEMS`). Palette : `CommandSearch` sur `components/ui/command.tsx` (cmdk, `shouldFilter` désactivé : le filtre reste `filterActions` / `paletteEntries`). Le titre d'une page est un `LargeTitle` (ou `ScreenTitle`) : la barre affiche le petit titre quand il a défilé. Un nouvel écran s'ajoute dans `NAV_SECTIONS`, `MORE_ITEMS` ou `TAB_ITEMS`, avec `available: true` à sa livraison. Une valeur lue dans le navigateur (thème, préférences locales) passe par `useMounted` ou `useSyncExternalStore`, jamais par un `setState` dans un effet.
- PWA : `app/manifest.ts`, icônes `public/icons/`, service worker `public/sw.js` (production seulement, jamais de cache sur `/api/*`). Après un build : `npm run check:pwa`. Captures de revue : `npm run screenshots`.
- Composants de `components/ui` écrits à la main (le registre ui.shadcn.com n'est pas joignable depuis l'environnement de développement). Survol et fonds de contrôle : `bg-fill` (l'ancien `subtle` n'existe plus).
- Refonte de l'interface en cours (R0 : tokens shadcn, `sonner` et `cmdk` installés, règles de sobriété testées ; R1 : primitives de `components/ui/` restylées, même API ; R2 : shell ; R3 : Accueil ; R4 : Studio ; R5 : Bibliothèque et Historique ; R6 : Calendrier, champs de date, Idées, fiches ; R7 : Paramètres et écrans restants ; suite (accessibilité, correcteur hors ligne, application Windows) dans `PLAN.md`, section 7) : lire `docs/refonte/PLAN.md` avant d'y toucher (diagnostic, choix techniques, correspondance des composants, lots R0 à R10). Décisions du CM (section 10) : interface plus sobre, de type tableau de bord sur ordinateur, sans effets « IA » ; accent réservé à l'action principale et aux états en direct ; correcteur hors ligne (R9) ; application Windows installable avec Electron (R10). Les sources shadcn/ui v4 (MIT) sont dans `docs/refonte/sources/shadcn-ui/` : on copie un fichier dans `components/ui/` et on l'adapte (import `cn` depuis `@/lib/utils`, `bg-accent` de survol remplacé par `bg-fill`, icônes `lucide-react`), jamais d'import direct depuis `docs/`. Ce dossier est exclu de `tsc`, ESLint et Prettier. Un bouton plein destructif utilise `bg-danger-fill` (`destructive` est une couleur de texte) ; une ombre de shadcn plus forte que `shadow-md` devient une bordure ou `shadow-float`.
- Outils open source utiles au CM (veille, photos, visuels, vidéo courte, son, transcription, traduction, IA locale, liens, statistiques officielles), licences vérifiées et pistes d'intégration classées : `docs/outils-cm.md`.
- Tests unitaires : `tests/unit/**/*.test.ts(x)` (Vitest, environnement `node` par défaut, `// @vitest-environment jsdom` pour les composants). E2E : `tests/e2e/*.spec.ts` (Playwright, `@playwright/test` épinglé sur la version du Chromium préinstallé).
- Recette : `tests/e2e/scenarios/` (un fichier par scénario : 01 à 15 pour la section 17.2 de la V1, étapes communes dans `steps.ts` ; 16 à 26 pour la section 10.2 de la V2, étapes dans `steps-v2.ts`) et `tests/e2e/annexe-b-termine.spec.ts`. Le scénario 26 (PWA) tourne sur un build de production : `playwright.pwa.config.ts`, `npm run test:pwa` (ignoré par la configuration de développement, enchaîné par `test:e2e` et `test:scenarios`). Toute évolution qui touche un parcours du CM doit garder ces scénarios verts (`npm run test:scenarios`). Contrastes : texte ≥ 4,5:1 (le rouge `--danger` ou `--live` ne sert pas de fond à du texte blanc ni de texte sur son propre fond teinté).

- Persistance : toute écriture passe par `DataRepository` (`lib/database/repository.ts`). Pas d'index IndexedDB sur un booléen (non indexable) : filtrer avec `list({ filter })`. Ne jamais importer `*.server.ts` depuis du code client.
- Toute sortie texte (moteur natif, IA, édition CM) passe par `lintText` (`lib/editorial/linter.ts`) avec les règles en base (`loadRules`). Les catégories et leurs champs viennent uniquement de `lib/categories/registry.ts`.
- Style : les moteurs lisent `styleParameters(activeProfile(...), mode)` (`lib/editorial/profile-service.ts`), jamais un profil seulement proposé. Les démos n'entrent dans aucune statistique sauf option explicite.
- Références de style : toujours via `findReferences` / `Retriever` (`lib/retrieval/`), jamais en filtrant la bibliothèque à la main. Le filtre dur (même mode, références réelles) y est garanti.
- Génération depuis l'interface : passer par `generateForBrief` et `refineVariant` (`lib/generation/orchestrator.ts`), qui choisissent le moteur des réglages et basculent sur le natif avec message. Natif seul : `generateNativeForBrief` (`lib/generation/service.ts`). Le contexte (faits, références, CTA, signature) vient toujours de `loadGenerationContext`. Toute nouvelle formulation de modèle respecte les règles de `templates/live.ts` (aucun nombre, nom, date ni diffuseur en dur, pas d'accord de genre) ; le test de propriété de `native-engine.test.ts` doit rester vert.
- Couche IA (`lib/ai/`) : code serveur. Le client n'importe que des types de `lib/ai/*` et passe par `lib/generation/ai-client.ts` (routes locales, clé de session). Journaliser uniquement via `safeLog()` (`lib/ai/keys.ts`), jamais d'en-tête ni de corps. Une sortie IA passe par `processAiText` avant de quitter la route. Après un build : `npm run check:bundle`.
- Retouches : chaque action ajoute une `Revision`, jamais d'écrasement. Une retouche native sans effet lève `RefineUnavailableError` (message affichable) au lieu de créer une révision identique.
- `twitter-text` : import par défaut uniquement (`twitterText.parseTweet`), l'import nommé casse dans les routes Next (ESM).
- Shell (`components/layout/`, `lib/shell/`) : une nouvelle page de l'espace de travail va dans `app/(workspace)/` et rend un `<div>` (le `<main>` est fourni par l'AppShell), avec un `LargeTitle`. Pour l'activer dans la navigation : `available: true` dans `lib/shell/navigation.ts`. Le mode se change via `useMode().setMode` (jamais en écrivant `data-mode` directement). Une action de palette n'est ajoutée que si elle fonctionne (`lib/shell/commands.ts`).
- Studio (`components/studio/`, `lib/studio/`) : le brief en cours est le brouillon du mode (`useStudioStore`, `drafts[mode]`) ; il ne devient un `Brief` que par `toBrief` (champs de la catégorie seulement). Toute action sur une génération passe par `lib/studio/actions.ts` (transitions pures de `revisions.ts`) : jamais de `generations.put` à la main depuis un composant. Les quatre statuts s'affichent via `contentStatus`. Sur ordinateur, `StudioPanels` (trois panneaux dès 1 280 px, deux et un aperçu flottant en dessous, brief repliable) ; sur téléphone, `StudioTabs`. Une variante montre Copier et Valider, le reste va dans `VariantMenu` (« Plus d'actions ») ; Planifier passe par `usePlanAction` (bouton, élément de menu et bannière partagent la même action). Générer est le seul bouton plein du Studio (testé dans `refonte-r4-studio.spec.ts`).
- Aperçu : la coupure des légendes vient de `lib/platforms/truncation.ts` (graphèmes), le bandeau « Simulation éditoriale » est permanent (`SIMULATION_NOTICE`).
- Bibliothèque (`components/library/`, `lib/library/`) : la liste passe par `queryLibrary` (index BM25 construit une fois par liste avec `createLibraryIndex`), jamais par un filtre écrit dans un composant. Écritures : `saveWording`, `toggleReference`, `deleteWording` (`lib/library/actions.ts`) ; doublon contrôlé avec `checkDuplicate` avant tout enregistrement. Les listes longues sont virtualisées (`useWindowVirtual`, lignes de hauteur fixe). Dès 1 280 px, la vue Liste est une table (`LibraryTable`, `library-columns.tsx`) : les résultats de `queryLibrary` en entrée, tri par colonne par-dessus « Trier par », actions groupées dans `LibraryBulkBar` (logique dans `lib/library/selection.ts`, écritures `setReferences` / `deleteWordings`). Un exemple fictif ne devient jamais une référence et n'est jamais exporté.
- Imports (`lib/import/`) : toute source (collage, CSV, Excel, export Instagram) produit des `ImportRecord`, puis passe par `ImportReviewFlow` (étapes Vérifier et Confirmer) et `commitImport`. `summarize` et `willImport` décrivent exactement ce que `commitImport` écrira. Aucun appel réseau vers Instagram.
- Fiches (`lib/fighters/`, `lib/events/`, `lib/hashtags/`, écrans `components/{fighters,events,hashtags}/`) : formulaires en valeurs texte (`fighterForm`, `eventForm`, `groupForm`, `signatureForm`), validés par `*FormErrors`, convertis par `*FromForm` (schéma Zod, `updatedAt` mis à jour) et écrits par `lib/*/actions.ts`. Le palmarès est toujours daté (`asOf`). La fight card s'édite avec les fonctions pures de `lib/events/fight-card.ts` (un combattant dans un seul combat). Le rendu des signatures reste `renderSignature` / `signatureValues` (`lib/generation/signature.ts`). Une date « mise à jour » s'affiche avec `UpdatedNote` (badge « À vérifier » au-delà de 90 jours).
- Brief du Studio : un champ marqué `fromEvent` est rempli depuis la fiche de l'événement choisi (`setEventField`, `eventPrefill` dans `lib/studio/draft.ts`), sans jamais écraser une saisie du CM. Le palmarès n'entre dans les faits que si `useRecord` est coché, avec une formulation datée.
- Données (`lib/data/`, `components/settings/data/`) : exports via `snapshotJson`, `libraryCsv` (BOM UTF-8, colonnes de l'import) et `snapshotWorkbook` ; un import JSON passe par `readSnapshotText` (champs interdits refusés, migration) puis `importAll`. Tout remplacement fournit `backupBeforeReplace` (copie dans `data/backups/`, sinon téléchargement). Réinitialisation : `resetApplication`, jamais un vidage de tables à la main.
- Accueil (`components/dashboard/`, `lib/dashboard/`) : chaque chiffre est un compte de la base (`dashboardStats`, `pendingValidation`, `campaignCounts`, `agendaOf` dans `overview.ts`). Le graphique d'engagement lit `chartMetrics` / `engagementSeries` et n'existe qu'à partir de `MIN_MEASURED_POSTS` publications mesurées sur une métrique ; jamais de valeur estimée ni de bloc vide à sa place. `useSuggestions` s'appelle une fois par page.
- Historique (`lib/history/`) : les quatre statuts s'affichent avec `GenerationStatusBadge` (libellés `GENERATION_STATUS_LABELS`), le texte final avec `finalTextOf`. Rien n'entre dans le corpus de style sans action du CM (`pendingReferences`, « Ajouter comme référence » à l'unité dans Publications validées ou groupé dans `HistoryTable`, toujours filtré par `canAddAsReference` et écrit avec `referenceEntryOf`).
- Notifications : `toast(message, tone, action?)` (`stores/toast.store.ts`, enveloppe de `sonner` affichée par `Toaster`) ; une erreur réessayable passe `{ label: "Réessayer", onClick }`. Ne jamais appeler `sonner` directement.
- Jamais `new Date()` ni `Date.now()` pendant le rendu d'un composant client (Cache Components) : `useNow()` ou un gestionnaire d'événement.
- Composants client qui lisent la base : `useRepository()` (null tant que les données ne sont pas prêtes) + `useLiveQuery`.
- Schéma de base v2 (`lib/database/db.ts`, `DEXIE_SCHEMA_V2`) : les tables V1 sont reprises à l'identique, dix tables s'ajoutent (types dans `types/v2.ts`). Toute nouvelle table : schéma Zod dans `types/v2.ts`, index dans `db.ts` (nouvelle `db.version(N)` si les index changent), entrée dans `TABLE_NAMES` et `SnapshotTablesSchema`, store dans `DexieRepository`, libellés dans `SHEET_NAMES` et `TABLE_LABELS`, entité dans `sampleEntities`. Un changement de format d'instantané incrémente `CURRENT_SCHEMA_VERSION` et ajoute `MIGRATIONS[n]`. `tests/fixtures/snapshot-v1.json` est un vrai export V1 : ne pas le régénérer.
- Atelier Français (`lib/french/`, `components/french/`, `/french`) : règles locales pures dans `lib/french/rules/*.ts` (une règle = id, famille, niveau, sévérité, confiance, explication en deux phrases, au moins deux exemples MMA, `detect` sur des regex à bornes Unicode `B` / `E` de `text.ts`). Toute nouvelle règle : fixtures fautives et correctes dans `tests/unit/french/rules.test.ts`, corpus (`tests/fixtures/french-corpus.ts`) sans faux positif et test de propriété du moteur natif au vert. Vérification : `checkLocal` (hors ligne, zones protégées et dictionnaire) puis `checkRemote` (LanguageTool et IA via `/api/french/check`, jamais bloquant). Contexte : `useFrenchContext` / `buildCheckContext` (réglages `settings.french`, dictionnaire, état `frenchRules`). Un champ de saisie de texte publié utilise `FrenchTextField` ou `FrenchAwareTextarea` ; chaque geste sur une alerte passe par `useIssueActions` et est journalisé (`logIssues`, auteur `cm`, `native` ou `ai` : seules les alertes `cm` alimentent les statistiques). Copier un texte : `copyText(text, socialCompat)` (`forCopy`). Sortie IA : `correctFrench` dans `postProcess`. Activer ou désactiver une règle dans le Référentiel exige le rôle administrateur.
- Calendrier (`lib/calendar/`, `components/calendar/`, `/calendar`) : un jour est une clé `AAAA-MM-JJ` du fuseau d'affichage (`settings.calendar.timeZone`) ; toute conversion passe par `lib/calendar/time.ts` (`toUtcIso`, `zonedParts`, `shiftWallClock`), jamais par un ajout de 24 h ni par le fuseau du navigateur. Récurrence en heure murale (`occurrences`, format `rrule` + ligne `EXDATE;VALUE=DATE`). Toute modification passe par `editItem` / `removeItem` (`edit.ts`, portée « Cette occurrence / Toutes les suivantes ») puis `applyEdit` (`actions.ts`), qui renvoie l'instantané pour « Annuler » (`restoreSnapshot`) ; un élément et ses rappels s'enregistrent avec `saveItem`, « Publié » avec `markItemPublished` (bibliothèque, doublon contrôlé). Les vues lisent `entriesBetween`. Les événements des fiches sont des éléments virtuels en lecture seule (`eventItems`), jamais stockés. Le planificateur (`scheduler.ts`, monté par `CalendarRuntime` dans l'AppShell) est le seul à marquer un rappel affiché ou un post « Non publié ». Export : route `/api/calendar/ics` (`downloadIcs`). Une écriture directe dans IndexedDB (tests e2e) n'est vue qu'après rechargement : le cache de Dexie ne la voit pas.
- Campagnes (`lib/campaign/`, `components/campaign/`, `/campaigns`) : faits uniquement depuis les fiches (`collectFacts`, chaque fait avec son `sourceRef`), angles par `proposeAngles` (table 8.3, règle Samba Sima), plan par `planSteps` sur les gabarits de `blueprints.ts` / `steps.ts`. Les titres et objectifs d'étape ne contiennent que les noms des combattants. Le jour d'une étape se calcule toujours avec `stepDay` (date de l'événement + `relativeDay`, ou date d'un jalon **confirmé**), jamais stocké : un jalon non confirmé ou un événement sans date donnent `undefined`. Le test de propriété `tests/unit/campaign/property.test.ts` doit rester vert. Une génération issue d'une étape porte `brief.campaign` (`CampaignRef`) : `loadGenerationContext` y ajoute le storyline validé (`campaignContext`), le moteur natif ses segments `{campaignAngle}` / `{campaignTagline}`, l'IA le bloc `<campagne>`. Écran d'une campagne : route statique `/campaigns/view?id=` (un segment dynamique inconnu au build casse le shell avec `cacheComponents`). Une étape montre Accepter, Rédiger et Planifier ; Modifier… et Retirer du plan sont dans `StepMenu` (R7). « Tout ajouter au calendrier », seul bouton plein de l'écran, appelle `addAcceptedToCalendar` avec `includeProposed` : étapes acceptées et plan natif encore proposé (`isAddable`), jamais une étape retirée ni une proposition de l'IA non acceptée.
- Idées (`lib/suggestions/`, `components/ideas/`, `/ideas`) : un générateur pur par type dans `lib/suggestions/generators/` (seuils dans `rules.ts`), qui lit le `SuggestionContext` de `buildContext` : publications **réelles** seulement (`publicationsOf` : wordings datés hors démos, générations publiées absentes de la bibliothèque), éléments planifiés, fiches. Chaque candidat a au moins une source (`lib/suggestions/sources.ts`, lien par `sourceHref`) et un `dedupeKey` stable. Score, fusion et liste du jour : `engine.ts` (`scoreOf`, `mergeSuggestions`, `pickDaily`, `segmentLists`) ; une idée ignorée ou acceptée bloque son `dedupeKey`. Recalcul et écriture : `refreshSuggestions` (appelé par `useSuggestions`), jamais de `suggestions.put` depuis un composant hors `lib/suggestions/actions.ts`. Aucune statistique de performance sans relevé du CM (`lib/engagement/`, 8 posts mesurés au moins par catégorie). Une carte d'idée n'affiche qu'une action, « Rédiger » (contour neutre) ; Planifier, Plus tard… et Ignorer… sont dans `SuggestionMenu` (R6).
- Actualité (`lib/news/`, `/api/news/fetch`, Paramètres > Sources d'actualité) : toute URL passe par `assertPublicUrl` (`ssrf.server.ts`), à chaque redirection ; `fetchFeed` borne à 8 s et 2 Mo. Correspondance `matchNews` (nom complet ou surnom, jamais le prénom seul). Seuls titre, lien, date et fiches trouvées sont stockés (`refreshNews`) ; rien d'un article n'entre dans un brief.
- Brief partiel (calendrier, campagnes, suggestions) : `BriefDraftSchema`, sans valeurs par défaut. Il ne devient un `Brief` qu'en passant par le Studio.
- Les outils d'écriture de fichiers transforment les séquences `\u…` en caractères bruts. Pour un caractère invisible dans le code : `new RegExp("\\u…")` ou `String.fromCodePoint(…)`.

@AGENTS.md
