# PROGRESS : HEXAGONE MMA SOCIAL STUDIO

Journal d'avancement. Chaque phase liste ce qui a été livré, les décisions prises et les écarts par rapport au cahier des charges : `PROMPT_V2.md` pour la V2 (en haut), `PROMPT.md` pour la V1 (plus bas).

# Après la V2

## Correctifs Windows (02/12/2026)

- Sauvegarde fichier robuste sous Windows : `renameWithRetry` réessaie le renommage atomique quand un autre programme tient le fichier (EPERM, EACCES, EBUSY), message « Fichier de sauvegarde verrouillé » (503 `locked`) au lieu d'une erreur générique.
- Racine du projet fixée dans `next.config.ts` (`outputFileTracingRoot`, `turbopack.root`) : un `package-lock.json` égaré dans un dossier parent faisait partir Next du mauvais dossier.
- Lanceur `Lancer Social Studio.bat` (fins de ligne CRLF imposées par `.gitattributes`), installation et dépannage décrits dans le README.

## Préparation de la refonte de l'interface (09/12/2026)

Rien n'est branché dans l'application. Le dossier `docs/` sert de mémoire pour la suite.

- `docs/refonte/PLAN.md` : diagnostic de l'interface actuelle (captures), base shadcn/ui v4, paquets à ajouter (versions, licences, installation à blanc sans conflit avec React 19.3), adaptation des tokens, correspondance composant par composant, direction écran par écran, lots R0 à R8 avec critères de fin, risques, décisions à prendre avec le CM.
- `docs/refonte/sources/shadcn-ui/` : 61 composants, thème v4, manifestes du registre, blocs `dashboard-01`, `sidebar-07`, `sidebar-08`, `sidebar-16` (MIT, récupérés depuis raw.githubusercontent.com).
- `docs/refonte/references/` : README, licences et captures de shadcn-admin et big-calendar (MIT). Code non récupéré (codeload.github.com bloqué).
- `docs/outils-cm.md` : outils open source utiles au métier de CM, licences lues dans chaque dépôt, outils écartés (scraping Instagram, bots) et pistes d'intégration classées.
- `tsconfig.json`, `eslint.config.mjs`, `.prettierignore` : `docs/refonte` exclu (les sources importent `@/registry/...` et ne compilent pas en l'état).

### Décisions du CM et second passage (09/12/2026)

- Décisions consignées dans la section 10 de `docs/refonte/PLAN.md` : interface plus propre et moins « IA » (tableau de bord sur ordinateur), accent réservé à l'action principale, correcteur hors ligne (lot R9), application Windows installable avec Electron et serveur Next autonome (lot R10).
- `docs/outils-cm.md` complété : photos d'événement (Immich), vidéo courte automatique (OpenClipper, ClipsAI…), son (DeepFilterNet, Demucs, Kokoro), traduction locale (Argos Translate), IA locale (Ollama), modération (Detoxify), bilans PDF, sondages. Neuf pistes d'intégration classées, dont deux fonctions natives sans équivalent libre : tirage au sort vérifiable et meilleurs créneaux de publication.

### Constats utiles pour la suite

- Le sens de `bg-accent` diffère : surface de survol chez shadcn, remplissage du mode ici. 14 composants shadcn l'utilisent : à remplacer par `bg-fill` en les copiant.
- `nspell` + `dictionary-fr` testés : 1,4 Mo, 4 s de chargement, corrections justes, « TKO » signalé à tort. À faire tourner dans un Web Worker avec un lexique MMA.
- `react-day-picker` 10 est sorti alors que le `calendar.tsx` du registre vise `@latest` : à tester, sinon épingler `^9`.

## Refonte R8 : accessibilité (11/12/2026)

axe-core tourne maintenant sur tous les écrans, en Jour et en Nuit, sur téléphone et sur ordinateur. Le premier passage a relevé six violations graves, toutes corrigées. Le test reste dans la suite e2e : une régression d'accessibilité fait échouer `npm run test:e2e`.

### Livré

Validation : typecheck, lint, format, tests unitaires (1 897), suite e2e complète (dont les 26 scénarios de recette, l'annexe B et le nouveau test d'accessibilité) au vert, captures `npm run screenshots` régénérées. Un échec isolé de `v2-phase5-ideas.spec.ts` (écran « restore-prompt » : une sauvegarde du test précédent arrive après la remise à zéro) ne s'est pas reproduit sur 15 exécutions ; il ne touche pas au code de R8.

- **`@axe-core/playwright` 4.14.1** (MPL-2.0, dépendance de développement, version du plan).
- **Test `tests/e2e/refonte-r8-a11y.spec.ts`** : quatre passes (téléphone 390 px et ordinateur 1 440 px, Jour et Nuit). Chacune ouvre les 25 écrans de la navigation, puis les états qui comptent : Studio avec trois variantes et son menu « Plus d'actions », Historique et Publications validées remplis, Studio et Accueil en DAILY & MEDIA, Bibliothèque avec les exemples et son menu Importer, les quatre vues du Calendrier et la fenêtre « Nouvel élément », création et frise d'une campagne, palette, fenêtre « Nouveau profil », confirmation de réinitialisation, menu « ⋯ » du téléphone. Jeu de règles par défaut d'axe-core (WCAG 2.0 à 2.2, niveaux A et AA, et bonnes pratiques) ; le test échoue sur toute violation « serious » ou « critical » et liste l'écran, la règle et les éléments en cause.
- **Corrections** (violations relevées au premier passage) :
  - _Contraste des étapes retirées d'une campagne_ (2,3:1 à 3,8:1) : l'étape était posée à 60 % d'opacité. Elle garde ses couleurs de texte ; le retrait se lit au titre barré et grisé, au rail en pointillé et au badge « Retirée ».
  - _Raccourci « Ctrl ↵ » du bouton Générer_ (4,0:1) : le fond blanc translucide de la touche éclaircissait le rouge. La touche n'a plus qu'un contour ; le texte blanc est posé sur l'aplat du bouton, déjà testé à 4,5:1 dans `contrastPairs()`.
  - _Mention « requis » des champs du brief_ : un `span` vide portait `aria-label="requis"`, attribut interdit sur un élément sans rôle. Il prend `role="img"`, où l'attribut est permis : le mot reste dessiné en CSS, le texte du libellé reste « Média » et le nom accessible « Média requis ». Passer le mot en vrai texte aurait changé le texte du libellé (« Média requis ») et cassé les `getByLabel(…, { exact: true })` des tests.
  - _Boutons de version « v1 », « v2 »_ : leur nom (« Version 1 : … ») ne contenait pas le texte affiché, ce qui gêne la commande vocale. Le nom commence par « v1 » : « v1, Version 1 : Natif · …, affichée ».
  - _Éléments du calendrier_ : même règle. Le nom suit le texte visible dans son ordre (« Journée, HEXAGONE MMA 14, … » dans l'agenda, « 18 h, titre, … » dans les vues Jour et Semaine) ; un espace réel sépare l'heure du titre dans la liste.
  - _Menus déroulants et menu contextuel ouverts_ : en mode modal, Radix pose `aria-hidden` sur toute la page alors que ses liens restent focalisables. `DropdownMenu` (`components/ui/dropdown-menu.tsx`) et `ContextMenu` sont non modaux par défaut. Le menu se ferme toujours avec Échap, Tab ou un clic à l'extérieur.
- **Violations modérées corrigées en passant** : le sélecteur de mode du téléphone est dans `main` (tout le contenu est dans un repère) ; le titre d'une carte d'Idées est un `h2` sous le grand titre, plus un `h3` sans niveau intermédiaire.
- **README** : section « Interface » mise à jour (tableau de bord sur ordinateur, sobriété, accent, accessibilité testée) et test d'accessibilité décrit dans « Tests ».

### Libellés et tests e2e modifiés

- Bouton de version : nom « v1, Version 1 : … » au lieu de « Version 1 : … ». Les tests qui le cherchent par `/Version 1 :/` (`phase8-studio`, `scenarios/09-revisions-retour`) passent sans changement.
- Élément du calendrier : l'heure affichée vient avant le titre dans le nom accessible des vues Agenda, Jour et Semaine. Aucun test ne s'appuyait sur ce nom.
- Champs obligatoires du brief : texte du libellé (« Événement ») et nom accessible (« Événement requis ») inchangés.
- Nouveau test `tests/e2e/refonte-r8-a11y.spec.ts` (décrit plus haut).

### Décisions et écarts

1. **Seuil : « serious » et « critical » seulement**, comme le critère du plan. Les violations « moderate » relevées sur les pages (repère, ordre des titres) sont corrigées. Il en reste quand un menu ou une fenêtre est ouvert (« region » : Radix rend le contenu flottant hors de `main`) ; c'est le fonctionnement normal d'un portail.
2. **Menus non modaux plutôt qu'une règle désactivée.** Exclure `aria-hidden-focus` du test aurait masqué un vrai défaut : sous un menu modal, un lecteur d'écran ne voit plus rien de la page alors que Tab peut y aller. Les fenêtres (`Dialog`, `ActionSheet`) restent modales : elles piègent le focus, axe n'y relève rien.
3. **Indicateur du serveur de développement exclu** (`nextjs-portal`) : il n'existe pas en production.
4. **Jeu de règles par défaut d'axe-core**, sans filtre par étiquette WCAG : les bonnes pratiques graves (noms de boutons, rôles ARIA) comptent aussi.

## Refonte R7 : Paramètres et écrans restants (10/12/2026)

Les cinq sections des Paramètres prennent le même en-tête et des cartes bordées. L'ADN éditorial, les Campagnes et l'Atelier Français perdent leurs derniers aplats et liens à la couleur du mode. Le menu « ⋯ » du téléphone et les fenêtres du correcteur passent sur les composants communs. Deux nouvelles règles de sobriété et un test d'imports rendent le critère du lot vérifiable.

### Livré

Validation : typecheck, lint, format, tests unitaires, suite e2e complète (dont les 26 scénarios de recette et l'annexe B) au vert, captures `npm run screenshots` régénérées.

- **Paramètres**, sur le modèle des pages de réglages de shadcn-admin : `components/settings/SettingsScreen.tsx` donne à Intelligence artificielle, Préférences, Gestion des données, Utilisateurs et Sources d'actualité le même en-tête (grand titre, description, filet, élément à droite : badge du moteur, « Nouveau profil »). Fournisseurs, blocs de données, formulaire d'ajout de source et réglages avancés en cartes bordées ; profils et sources en liste bordée à filets. Le moteur choisi est marqué en gris avec une coche, plus en couleur du mode. « Profil actif » est un badge neutre. Les icônes de la marche à suivre iPhone sont grises.
- **Gestion des données** : « Remplacer les données… », « Restaurer… » et « Réinitialiser l'application… » ouvrent une confirmation ; à l'écran, ce sont des boutons à contour au texte rouge. Le rouge plein reste dans la confirmation, au moment où l'action part.
- **ADN éditorial** : panneau du profil, blocs d'indicateurs, tableau de comparaison et règles en cartes bordées. « Analyser la bibliothèque » (ou « Recalculer ») reste le seul bouton plein de l'onglet ; « Enregistrer » d'une règle passe en contour. Cases à cocher neutres. Les barres d'indicateurs utilisent les séries `chart-1` (LIVE) et `chart-2` (DAILY) sur fond gris.
- **Campagnes** : une étape montre trois actions au plus (Accepter, Rédiger, Planifier ou « Au calendrier »), toutes en contour ; Modifier… et Retirer du plan passent dans « Plus d'actions » (`components/campaign/StepMenu.tsx`). Rail de la frise gris. « Tout ajouter au calendrier » reste la seule action pleine de l'écran ; « Valider le storyline » (édition sur place) et « Nouvelle campagne » de la liste vide passent en contour. Angles proposés en cartes neutres, choix marqué en gris avec une coche. Frise et storyline : liste groupée sur téléphone, bordure de 1 px sur ordinateur. Liens « Ouvrir la fiche » et « Toutes les campagnes » neutres.
- **Atelier Français** : barre des points faibles grise, lexique et liste en surfaces bordées sur ordinateur, liens neutres. `FrenchBadge` et `FrenchAwareTextarea` utilisent `ui/popover` (nouvel export `PopoverAnchor`) au lieu de Radix en direct.
- **Menu « ⋯ » du téléphone** (`MoreMenu`) sur `ui/dropdown-menu`. Le bouton garde la teinte des boutons de barre voisins (retour, thème), convention iOS du shell sur téléphone. « Sauvegarde » reste un état affiché, à pleine opacité.
- **Règles vérifiées** : `coins-continus` (plus de `squircle`, utilitaire retiré de `globals.css`) et `case-coloree` (plus de case à cocher en `accent-[var(--accent)]`, ni à la couleur LIVE ou DAILY) dans `lib/design/sobriety.ts`. Nouveau test dans `tests/unit/design/sobriety.test.ts` : `radix-ui`, `vaul`, `cmdk` et `sonner` ne sont importés que par `components/ui/` et l'enveloppe `toast`.

### Libellés et tests e2e modifiés

- Les noms utilisés par les tests restent : « Nouveau profil », « Ajouter », « Tester », « Activer … », « Supprimer … », « Réinitialiser l'application… », « Enregistrer les préférences », « Tout ajouter au calendrier (N) », « Rédiger », « Planifier », « Plus d'actions » du menu du téléphone, rôle `dialog` des fenêtres du correcteur.
- Dans une étape de campagne, « Modifier » et « Retirer » (nom accessible « Retirer l'étape … ») deviennent les éléments de menu « Modifier… » et « Retirer du plan », derrière « Plus d'actions : <titre de l'étape> ». Aucun test existant ne les utilisait.
- Nouveau test `tests/e2e/refonte-r7.spec.ts` : chaque section des Paramètres a son grand titre, sa section marquée dans la barre latérale et au plus un bouton plein ; moteur choisi sans couleur du mode ; « Réinitialiser » en contour rouge ; profils en liste bordée ; ADN éditorial à un seul bouton plein, cases à cocher en couleur de texte, règle modifiée sans second bouton plein ; campagne créée puis frise (un seul bouton plein, trois actions et le menu par étape, Retirer puis Rétablir, Modifier… ouvre la feuille) ; menu « ⋯ » du téléphone (éléments, Sauvegarde désactivée, Rechercher ouvre la palette).

### Décisions et écarts

1. **Pas de seconde colonne de navigation dans les Paramètres.** Le modèle shadcn-admin place une liste verticale des sections à gauche du formulaire. Ici, la barre latérale contient déjà le groupe Paramètres avec ses cinq sections et marque celle qui est ouverte ; une deuxième liste identique à côté aurait doublé chaque lien (et rendu ambigus les noms utilisés par les tests). La navigation verticale est donc celle de la barre latérale sur ordinateur, le retour « Paramètres » sur téléphone. L'index `/settings` garde sa liste groupée.
2. **« Ancien composant » interprété concrètement** : aucun fichier n'était orphelin. Le critère porte sur les motifs visuels d'avant la refonte (`squircle`, cases à la couleur du mode) et sur les primitives écrites à côté de `components/ui/`. Les deux sont maintenant refusés par les tests unitaires.
3. **Icônes colorées des cellules gardées sur téléphone.** Le plan demande de garder l'aspect « liste groupée » sur mobile ; les carrés colorés des Réglages iOS en font partie. Sur ordinateur, les icônes restent dans un carré gris depuis R1.
4. **Boutons de barre teintés sur téléphone** (retour, thème, « ⋯ », onglet courant de la tab bar) : convention iOS gardée en R2 pour le shell. Le menu « ⋯ » change de composant, pas de teinte.
5. **Actions destructrices en contour rouge à l'écran, rouge plein dans la confirmation.** Le rouge plein marque le geste qui efface vraiment ; l'entrée qui ouvre la confirmation n'a pas à peser autant sur la page.

## Refonte R6 : Calendrier, champs de date, Idées, fiches (10/12/2026)

Le Calendrier prend un en-tête sur une ligne. Les champs de date gagnent un calendrier en français sur ordinateur. Les cartes d'Idées n'ont plus qu'une action visible. Les fiches perdent leurs sélections rouges.

### Livré

Validation : typecheck, lint, format, tests unitaires, suite e2e complète (dont les 26 scénarios de recette et l'annexe B) au vert, captures `npm run screenshots` régénérées.

- **Champ de date** : `components/ui/calendar.tsx` (le `calendar` de shadcn/ui sur `react-day-picker` 10.0.2, MIT ; français avec les libellés traduits de `react-day-picker/locale`, semaine du lundi, jour choisi plein en couleur de texte, aujourd'hui grisé et en gras) et `components/ui/date-field.tsx`. `DateField` garde le champ natif `AAAA-MM-JJ` comme source de la valeur et ajoute, sur ordinateur, un bouton « Ouvrir le calendrier » qui remplace l'icône du navigateur. Sur écran tactile, le sélecteur du système reste. Le calendrier est chargé par `next/dynamic` à la première ouverture. `TypedInput` choisit `DateField` quand `type="date"`, pour les formulaires génériques. Conversion pure dans `lib/date-input.ts` (`dateOfInput`, `inputOfDate`, midi local), testée.
- **Quatorze champs de date** passent sur `DateField` : publication (Studio, bibliothèque, import Instagram), relevé d'engagement, filtres Du / Au, élément de calendrier, planification, publication réelle, date d'événement, « Exact au » et dates des combats d'une fiche, Session Live, champ « date » du brief.
- **En-tête du calendrier**, sur le modèle de big-calendar : sur ordinateur, une ligne (Aujourd'hui, Période précédente / suivante, période, vues, filtres, export, réglages) ; sur téléphone, vues en haut, période, puis navigation et outils. Les filtres actifs affichent leur nombre dans le bouton, sur fond gris.
- **Vues** : bordure de 1 px à la place des `squircle` ; « aujourd'hui » en pastille pleine noire (blanche en Nuit) dans les vues Mois, Semaine et Jour, jour choisi sur fond gris ; « Ajouter un élément ce jour-là » et les liens de la fiche d'un élément en texte neutre ; cible de dépôt grisée au survol ; « Ajouter un élément » de l'agenda vide en bouton secondaire.
- **Rappels et posts non publiés** : « Vu » et « Publié » en boutons secondaires, icône de rappel grise, encadrés bordés. Le titre « posts prévus n'ont pas été marqués comme publiés » garde sa couleur d'alerte et son libellé.
- **Filtres** : « Terminé » en bouton secondaire, « Tout effacer » discret. Les filtres s'appliquent dès qu'on les touche.
- **Idées** : une action visible par carte, « Rédiger » (ouvre le Studio pré-rempli), en contour neutre. Planifier, Plus tard… et Ignorer… passent dans « Plus d'actions » (`SuggestionMenu`, `ui/dropdown-menu`). Le glissement de carte reste. Sources toujours visibles, en liens neutres bordés ; badge « Nouveau » neutre ; carte bordée.
- **Fiches** : sélection de la liste des combattants et des événements sur fond gris (bordure de 1 px), fiche de droite bordée, zones de dépôt de la fight card grisées au survol. La date de mise à jour s'affiche maintenant sur chaque ligne de la liste, avec « À vérifier » en dessous au-delà de 90 jours (`UpdatedNote compact`) ; elle n'apparaissait que dans la fiche. « Exact au » prend deux colonnes du palmarès pour que la date tienne à côté du bouton du calendrier. Cases à cocher neutres (événements, hashtags, signatures). Cartes de groupes et de signatures bordées.

### Libellés et tests e2e modifiés

- « Planifier » et « Ignorer » d'une idée sont des éléments du menu « Plus d'actions » (« Ignorer… » à l'écran). Tests mis à jour : `scenarios/25-idees` et `v2-phase5-ideas` (ouverture du menu, puis `menuitem`). `v2-phase5-ideas` vérifie aussi qu'une carte n'a que deux boutons, « Rédiger » et « Plus d'actions », et le contenu du menu.
- Les noms utilisés par les tests du calendrier ne changent pas : groupe radio « Vue du calendrier » (Jour, Semaine, Mois, Agenda), « Aujourd'hui », « Période suivante », `calendar-period`, « Filtres » / « Filtres (N actifs) », « Exporter la période (.ics) », « Réglages du calendrier ». Le bouton des filtres actifs affiche désormais le nombre ; son nom accessible reste « Filtres (N actifs) ».
- Les champs de date gardent leur libellé et leur valeur `AAAA-MM-JJ` : `fill` et `toHaveValue` passent sans changement. Six champs étaient enveloppés dans leur `<label>` : le libellé passe à côté (`htmlFor`), sinon le nom du bouton du calendrier entrait dans celui du champ.
- Nouveau test `tests/e2e/refonte-r6.spec.ts` : calendrier d'un champ de date (mois affiché, semaine du lundi, choix à la souris, flèche puis Entrée au clavier, Échap, valeur enregistrée après rechargement) ; en-tête du calendrier sur une ligne, dans l'ordre ; seul « Nouvel élément » plein, aussi avec un filtre actif ; pastille du jour en couleur de texte ; sélection grise et fiche bordée à droite dans Combattants.

### Décisions et écarts

1. **Le champ natif reste.** Un champ entièrement remplacé par un bouton et un calendrier aurait cassé la saisie au clavier, le `fill` des tests et le sélecteur du téléphone. Le calendrier écrit dans le champ comme une saisie (événement `input`), donc tous les `onChange` existants fonctionnent sans changement.
2. **Bouton du calendrier masqué sur écran tactile** (`pointer-coarse:hidden`) : le sélecteur d'iOS et d'Android est meilleur qu'un calendrier dans une fenêtre flottante.
3. **« Ouvrir le calendrier » sans le mot « date »** : `getByLabel("Date")` cherche aussi dans les `aria-label` ; un bouton nommé « Choisir une date » aurait rendu ce sélecteur ambigu.
4. **`react-day-picker` 10.0.2 gardé.** L'API utilisée par la source shadcn (`getDefaultClassNames`, `DayButton`, `rootRef`, `data-today`) est la même qu'en v9 ; pas besoin d'épingler `^9`.
5. **Couleurs des types d'éléments gardées** (`calendar/tones.ts`) : ce sont les couleurs d'identité LIVE et DAILY, pas des actions. Elles s'accompagnent toujours du titre de l'élément.
6. **Hashtags & signatures gardent liste et fenêtre d'édition.** Un groupe ou une signature tient en quelques lignes : un panneau de détail à droite resterait presque vide. Les fiches Combattants et Événements avaient déjà la liste à gauche et la fiche à droite ; la date de mise à jour et le badge « À vérifier » y restent visibles dans la liste et dans la fiche.
7. **« Rédiger » garde son libellé.** Le plan parlait d'« Ouvrir dans le Studio » ; « Rédiger » dit la même chose en un mot et reste le nom utilisé par les tests.

## Refonte R5 : Bibliothèque et Historique (10/12/2026)

La Bibliothèque et l'Historique passent en tables sur ordinateur : tri par colonne, cases à cocher, actions groupées. Sur téléphone, les listes restent.

### Livré

Validation : typecheck, lint, format, tests unitaires, suite e2e complète (dont les 26 scénarios de recette et l'annexe B) au vert, captures `npm run screenshots` régénérées.

- **Primitives** : `components/ui/table.tsx` (table de shadcn adaptée : bordures de 1 px, survol `bg-fill`) et `components/data-table/` (le `data-table.tsx` de dashboard-01, 816 lignes, découpé) : `DataTable` (en-têtes triables avec `aria-sort`, `aria-rowcount` / `aria-rowindex`, lignes d'espacement pour la virtualisation), `selectionColumn` (« Tout sélectionner », « Sélectionner : … »), `SelectCheckbox` (case native neutre, état intermédiaire), `BulkBar` (barre « Actions sur la sélection » collée au bas de l'écran), `features.ts` (tri et sélection de `@tanstack/react-table` 9.3.1, MIT ; tri `french` par `localeCompare`).
- **Bibliothèque en table** dès 1 280 px, en vue Liste (`LibraryTable`, colonnes dans `library-columns.tsx`) : Publication, Catégorie, Date, Statut, Référence, menu d'actions. Virtualisée comme la liste (lignes de 48 px). Sans tri de colonne, l'ordre reste celui de « Trier par » ; un troisième clic sur l'en-tête y revient. Maj+clic coche une plage. La sélection se vide quand la recherche ou les filtres changent.
- **Actions groupées de la Bibliothèque** (`LibraryBulkBar`) : « Ajouter aux références », « Retirer des références », « Exporter en CSV » (colonnes de l'import, exemples fictifs exclus), « Supprimer… » avec confirmation. Logique pure dans `lib/library/selection.ts` (`planReferences`, `referenceMessage`, `exportable`) ; écritures par `setReferences` et `deleteWordings` (`lib/library/actions.ts`). Un exemple fictif ne devient jamais une référence.
- **Historique en table** (`HistoryTable`, `history-columns.tsx`) : tri sur Date (la plus récente d'abord par défaut), Mode, Catégorie, Plateforme, Moteur et Statut (dans l'ordre du cycle de vie : brouillon, en cours, validé, publié). Sélection sur toutes les pages. Action groupée « Ajouter comme référence » (`HistoryBulkBar`) : seules les générations validées ou publiées absentes de la bibliothèque sont versées, les autres sont comptées dans la bannière (`canAddAsReference`, `referenceEntryOf`, `bulkReferenceMessage`). `HistoryPage` découpé (`HistoryList` pour le téléphone).
- **Restylage** : cartes et listes bordées, sans `squircle` ni emoji de catégorie ; filtres de la bibliothèque dans un panneau bordé ; cases à cocher neutres (filtres, import) ; étape d'import en cours en noir (blanc en Nuit) ; « Planifié le … » en gris ; « Ajouter comme référence » de Publications validées en bouton secondaire. `WordingMenu` et `LibraryToolbar` passent sur `ui/dropdown-menu` (nouvel élément `DropdownMenuCheckboxItem`).

### Libellés et tests e2e modifiés

- Sur ordinateur, « Publications de la bibliothèque » est une table et non plus une liste. Tests mis à jour : `phase9-library` (lignes `row` et `aria-rowindex` au lieu de `listitem` et `aria-posinset` pour les 5 000 publications, bouton de consultation trouvé par son texte), `scenarios/07-recherche-similaire` et `scenarios/10-copie-bibliotheque` (`getByRole("table", …)`).
- La table de l'Historique garde son nom (« Historique des générations », désormais en `aria-label`) et un seul bouton par ligne : `phase11-data` et `v2-phase3-calendar` passent sans changement.
- Nouveau test `tests/e2e/refonte-r5-tables.spec.ts` : tri par colonne (`aria-sort`, ordre des lignes, retour à « Trier par »), sélection simple, Maj+clic, « Tout sélectionner », références, export CSV (fichier lu), suppression confirmée, sélection vidée par la recherche ; dans l'Historique, tri par statut, « Ajouter comme référence » groupé avec génération ignorée, puis vérification dans Publications validées et la Bibliothèque.

### Décisions et écarts

1. **Table à partir de 1 280 px seulement.** Entre 1 024 et 1 279 px, barre latérale ouverte, sept colonnes tiennent mal : la liste reste. La vue Grille reste disponible partout.
2. **« Trier par » gardé à côté du tri par colonne.** Il porte la pertinence de la recherche, qu'aucune colonne ne représente. Le tri par colonne s'y superpose et s'efface quand « Trier par » change.
3. **Barre d'actions sous la table, collée au bas de l'écran** (`sticky`) plutôt qu'au-dessus : cocher une ligne ne décale pas la table sous le pointeur. Centrée sur la fenêtre (`fixed`), elle couvrait le pied de la barre latérale.
4. **Suppression groupée confirmée** par `ActionSheet`, comme la suppression simple. Pas d'« Annuler » : la suppression simple n'en a pas non plus.
5. **Pas d'action groupée de suppression dans l'Historique.** Elle n'existe pas à l'unité ; l'ajouter sortirait du lot.
6. **Le tri ne change pas la pagination de l'Historique** : 50 lignes par page, triées sur l'ensemble des générations filtrées.
7. `tests/unit/french/native-property.test.ts` (200 briefs, graine fixe) a dépassé une fois la limite de 5 s de Vitest, lancé pendant la suite e2e. Même cas que le test des retouches en R4 : limite portée à 20 s pour ce test, rien d'autre ne change.

## Refonte R4 : Studio (10/12/2026)

Le Studio passe en trois panneaux sur ordinateur. Chaque variante n'affiche plus que deux actions, le reste est dans un menu. Générer devient le seul bouton plein de l'écran.

### Livré

Validation : typecheck, lint, format, tests unitaires, suite e2e complète (dont les 26 scénarios de recette et l'annexe B) au vert, captures `npm run screenshots` régénérées.

- **Trois panneaux redimensionnables** dès 1 280 px (`StudioPanels`, `react-resizable-panels` 4.27.2, MIT) : Brief, Wording Studio, Aperçu, chacun avec son en-tête et son défilement. Poignées « Largeur du brief » et « Largeur de l'aperçu », utilisables au clavier. Entre 1 024 et 1 279 px : deux panneaux, l'aperçu s'ouvre par-dessus (« Aperçu » / « Fermer l'aperçu »), comme avant.
- **Brief repliable** : « Replier le brief » dans son en-tête, « Déplier le brief » dans celui du Wording Studio. La largeur des panneaux et le repli sont mémorisés après un geste du CM (`localStorage`, clés `hex-studio-panels-2` et `hex-studio-panels-3`, données d'affichage seulement).
- **Actions d'une variante** : « Copier » et « Valider » visibles, en boutons secondaires. Le reste passe dans « Plus d'actions » (`VariantMenu`, `components/ui/dropdown-menu.tsx`) : Planifier, Garder l'accroche, Enregistrer dans la bibliothèque, Créer la campagne de ce combat, Marquer comme publié…, Retirer la validation. Une fois la variante validée, le statut « Validée » s'affiche en vert avec son libellé, et « Planifier » (ou « Enregistrer dans l'élément » depuis le calendrier) remonte en bouton visible.
- **Brief** : titres de sections en casse normale, mention « requis » en gris à la place du point rouge, catégories sans emojis, sélection neutre (noir en Jour, blanc en Nuit), cases à cocher neutres.
- **Wording Studio** : cartes à bordure de 1 px, variante choisie marquée par une bordure plus foncée, « Recommandée » en badge neutre, retouches sans emojis, version courante en noir, panneaux Références et Déclinaisons à bordure. Aperçu : curseur de coupure et cases à cocher neutres.
- **Correcteur** : « Corriger » en bouton secondaire, « Comprendre la règle » en lien discret, fenêtres du badge et du champ bordées.
- **Bannières** de campagne et de calendrier dans le Studio : fond gris clair, bordure de 1 px, icône grise.
- Sur téléphone, les onglets « 1. Saisie / 2. Résultats / 3. Aperçu » restent. Le point de l'onglet Résultats passe en neutre.

### Libellés et tests e2e modifiés

- « Enregistrer dans la bibliothèque » et « Créer la campagne de ce combat » sont désormais des éléments du menu « Plus d'actions ». Tests mis à jour : `scenarios/10-copie-bibliotheque`, `phase9-library`, `scenarios/23-campagne-main-event`, `v2-phase4-campaign` (ouverture du menu, puis `menuitem`).
- Sur ordinateur, les panneaux sont des régions nommées (Brief, Wording Studio, Aperçu) et non plus des panneaux d'onglets. `phase8-studio` (test à 1 440 px) passe de `tabpanel` à `region`. Le test sur téléphone garde les `tabpanel`.
- « Autres actions » devient « Plus d'actions » : aucun test ne l'utilisait.
- En-têtes BRIEF, WORDING STUDIO, LIVE PREVIEW : casse normale (« Brief », « Wording Studio », « Aperçu »). Les tests qui cherchent le titre « WORDING STUDIO » le trouvent toujours (recherche insensible à la casse).
- Nouveau test `tests/e2e/refonte-r4-studio.spec.ts` : poignées présentes, un seul bouton rempli de l'accent (Générer), brief replié puis déplié, contenu du menu avant et après validation.

### Décisions et écarts

1. **Valider n'est plus plein.** Il apparaît sur chaque variante : plein, il donnait trois boutons rouges par écran. Générer reste la seule action principale.
2. **Planifier dans le menu tant que la variante n'est pas validée**, en bouton visible ensuite. Le scénario 20 et le test du calendrier cliquent « Planifier » après validation : ils passent sans changement.
3. **« requis » affiché en CSS** (`after:content`), avec `aria-label="requis"` sur le repère, exactement comme le point qu'il remplace : le texte du libellé reste le nom du champ (`getByLabel("Événement", { exact: true })`) et le nom accessible garde « requis » (« Média requis » du scénario 05). Écrire le mot en texte cassait ces deux sélecteurs.
4. **Aperçu flottant gardé entre 1 024 et 1 279 px.** Barre latérale ouverte, il reste moins de 1 000 px pour les trois colonnes : le texte des variantes deviendrait trop étroit.
5. **Panneaux en régions, onglets sur téléphone.** Sur ordinateur, les trois zones sont visibles en même temps : des panneaux d'onglets sans onglets seraient faux pour un lecteur d'écran.
6. `PlanButton` remplacé par le hook `usePlanAction` (libellé, icône, action, feuille) : la même action sert au bouton visible, à l'élément du menu et à la bannière « Validée ».
7. `WordingMenu`, `LibraryToolbar` et le menu « ⋯ » du shell utilisent encore radix directement. Ils passeront sur `ui/dropdown-menu` avec leurs écrans (R5 et R7). Les cases à cocher colorées hors du Studio (hashtags, ADN éditorial, filtres de la bibliothèque) sont listées dans `PLAN.md`, section 7.
8. `tests/unit/generation/refine.test.ts` : le test de propriété des retouches (100 briefs, graine fixe) prend environ 4 s seul. Il a dépassé une fois la limite de 5 s de Vitest sous la charge de la suite complète. Limite portée à 20 s pour ce test ; rien d'autre ne change.

## Refonte R3 : Accueil (09/12/2026)

L'Accueil passe sur le modèle `dashboard-01` : une rangée de chiffres, l'agenda et les idées, puis le graphique d'engagement quand les relevés le permettent. Chaque chiffre vient de la base.

### Livré

Validation : typecheck, lint, format, 1 888 tests unitaires, suite e2e complète (dont les 26 scénarios de recette et l'annexe B) au vert, captures `npm run screenshots` régénérées.

- **Chiffres du jour** (`DashboardFigures`, `StatCard`) : « À valider » (brouillons et textes modifiés), « Prévu aujourd'hui » (avec les rappels en attente et les posts en retard), « Idées du jour », « Campagnes en cours » (avec les brouillons). Chaque carte mène à l'écran concerné. Calculs purs dans `lib/dashboard/overview.ts` (`pendingValidation`, `campaignCounts`, `agendaOf`), testés dans `tests/unit/dashboard/overview.test.ts`.
- **Agenda et idées** sur une même rangée : « Aujourd'hui », « Cette semaine », « 3 idées pour aujourd'hui ». Le bloc d'idées n'apparaît toujours qu'avec des publications réelles.
- **Graphique d'engagement** (`EngagementBlock`, `EngagementChart`) : une barre par publication mesurée (24 au plus, de la plus ancienne à la plus récente), couleur du mode, légende, infobulle (valeur, mode, catégorie, date, extrait) et tableau « Données du graphique ». Il n'existe pas tant qu'une métrique ne compte pas 8 publications mesurées (`MIN_MEASURED_POSTS`, le seuil des idées). Les J'aime par défaut, sinon la première métrique qui atteint le seuil.
- **Tokens `chart-1` (LIVE, `#e11d48`) et `chart-2` (DAILY, `#d97706`)**, identiques en Jour et en Nuit. Palette passée au validateur de la compétence dataviz : écart pour les daltoniens ΔE 9,4, en vision normale 16,6, contraste au moins 3:1 sur les deux surfaces. Le contraste est aussi testé dans `tests/unit/design/contrast.test.ts`.
- `components/ui/chart.tsx` : version allégée du `chart` de shadcn (conteneur, cadre d'infobulle, repère de série). `recharts` 3.10.1 (MIT, avec `react-is`) est chargé à la demande : rien n'est téléchargé tant que le graphique ne s'affiche pas.
- **Références de style** : une barre segmentée fine LIVE / DAILY remplace les deux compteurs. Les autres blocs (« Dernières générations », « Derniers wordings enregistrés », « État », règle du jour) passent en cartes à bordure de 1 px, titres en casse normale, sans `squircle`.
- **En-tête** : raccourcis LIVE SHOW et DAILY & MEDIA en boutons neutres, « Nouveau wording » seul bouton plein. Sur téléphone, il passe en pleine largeur sous les raccourcis.

### Libellés et tests e2e modifiés

- « NOUVEAU WORDING » devient « Nouveau wording ». `phase11-data` le trouve toujours (recherche insensible à la casse) : test inchangé.
- Titres de blocs : la majuscule venait de la classe `uppercase`, retirée. Texte et noms accessibles inchangés.
- Nouveau test `tests/e2e/refonte-r3-accueil.spec.ts` : chiffres à zéro et aucun graphique sur une base vide ; « À valider » à 2 après trois générations ; graphique absent avec 7 relevés, présent au 8e (barres, légende, tableau) ; sur iPhone, raccourcis et « Nouveau wording » visibles sans défilement.

### Décisions et écarts

1. **Les séries prennent les couleurs des modes.** Le graphique compare LIVE et DAILY : reprendre leurs couleurs évite une seconde légende à apprendre. C'est une donnée, pas un accent d'interface ; les tokens `chart-*` sont séparés pour pouvoir diverger plus tard.
2. **Une seule métrique, sans sélecteur dans la carte.** Un filtre logé dans un graphique est un anti-modèle de la compétence dataviz. Le sous-titre nomme la métrique affichée.
3. **Seuil de 8 publications mesurées**, le même que pour les idées. En dessous, le bloc n'existe pas, pas même vide : aucune courbe tirée de deux ou trois relevés.
4. **Raccourcis LIVE SHOW / DAILY & MEDIA conservés** : exigés par la section 16.2 de la V1 et utilisés par le scénario 16.
5. **`Fab` retiré de l'Accueil seulement.** L'Accueil a déjà « Nouveau wording » en haut de l'écran. Bibliothèque, Calendrier et Campagnes le gardent : sur téléphone, c'est leur seule action principale visible.
6. **`useSuggestions` appelé une seule fois** par la page, puis la liste est passée aux blocs. Le hook recalcule les idées dans un effet : deux appels doublaient ce calcul.
7. Icône d'ampoule retirée du bloc d'idées (décorative).
8. `npm audit` : 7 alertes (5 modérées, 2 élevées), toutes dans la chaîne d'`exceljs` (`archiver`, `unzipper`, `glob`). Aucune ne vient de `recharts`. La correction proposée (`--force`) change de version majeure : à traiter à part, avec un test de l'import et de l'export Excel.

## Refonte R2 : shell (09/12/2026)

Le cadre de l'application change sur ordinateur : barre latérale, barre de navigation, Session Live et palette. Les écrans eux-mêmes ne bougent pas.

### Livré

Validation : typecheck, lint, format, 1 878 tests unitaires, suite e2e complète (dont les 26 scénarios de recette et l'annexe B) au vert, captures `npm run screenshots` régénérées.

- **Barre latérale** (`Sidebar`, `SidebarNav`, modèle `sidebar-07`) : 260 px, repliable en colonne d'icônes de 48 px. Chaque icône garde son libellé dans le nom accessible et l'affiche en infobulle. L'état est mémorisé et posé avant le premier rendu (`data-sidebar`, sans saut de mise en page). Variante Tailwind `lg:sidebar-collapsed:` pour le mode icônes, `useIconSidebar()` côté React. Élément actif sur fond neutre, icônes grises, compteur de rappels neutre (un point en mode icônes).
- **Sélecteur de mode** en tête de la barre latérale : contrôle segmenté LIVE SHOW / DAILY & MEDIA, un point de couleur par mode, empilé en mode icônes. Flèches du clavier conservées. La mention « ON AIR » disparaît.
- **Barre de navigation** : bouton de repli, fil d'Ariane (écran parent, puis titre), recherche avec le raccourci Ctrl K, thème. Boutons neutres sur ordinateur ; le téléphone garde le retour « ‹ » et les teintes iOS.
- **Session Live en pastille** (`LiveSessionPill`) dans la barre de navigation, en mode LIVE. Sans session : bouton « Session Live ». Avec session : point rouge, événement et ville ; le détail (« Modifier », « Terminer ») s'ouvre dans une fenêtre ancrée sur ordinateur, dans une feuille sur téléphone. L'ancienne barre sous l'en-tête disparaît, et la hauteur qu'elle réservait avec elle.
- **Palette sur `cmdk`** (`CommandSearch`, `components/ui/command.tsx`) : groupes Actions, Wordings, Combattants, Événements, flèches en boucle, première option active d'office, Entrée pour lancer. Le filtre reste le nôtre (`filterActions`, `paletteEntries`).
- `components/ui/popover.tsx` et `components/ui/command.tsx` ajoutés. Menu « ⋯ » et lien d'évitement passés en neutre.

### Libellés et tests e2e modifiés

- « Masquer / Afficher la barre latérale » devient « Replier / Déplier la barre latérale » sur ordinateur : la barre se replie en icônes au lieu de disparaître. « Afficher la barre latérale » reste sur tablette, où elle s'ouvre par-dessus le contenu.
- Session Live : la région « Session Live » est désormais dans la barre de navigation. Le bouton de la pastille s'appelle « Session Live en cours : … » ; « Modifier » et « Terminer » sont dans la fenêtre « Session Live ». « ÉVÉNEMENT ACTIF » n'apparaît plus que dans ce détail.
- `tests/e2e/phase7-shell.spec.ts` (ordre de tabulation, barre en icônes, pastille, palette au clavier) et `tests/e2e/scenarios/steps.ts` (`startSession`) mis à jour dans le même commit.
- `tests/e2e/annexe-b-termine.spec.ts` : le test attend la fermeture de la fenêtre d'import avant de quitter la bibliothèque. Sans cela, il pouvait couper le recalcul du profil DAILY, lancé après celui du profil LIVE. Course préexistante, sans lien avec le shell, apparue une fois sur la suite complète.

### Décisions et écarts

1. **Pas de « combat en cours » dans la pastille.** Le modèle de la Session Live (`lib/shell/live-session.ts`) ne le connaît pas. Le plan l'évoquait ; l'ajouter demanderait un champ et une saisie, hors du périmètre du shell.
2. **Feuille de la session sans crans.** Avec deux crans, la feuille vaul s'ouvrait à 60 % de la hauteur et poussait un contenu court hors de l'écran.
3. **`Fab` conservé** pour l'instant : sur téléphone, il porte l'action principale de plusieurs écrans. Son sort se règle écran par écran à partir de R3 (`PLAN.md`, section 7).
4. **Palette : `shouldFilter` désactivé.** `cmdk` sait filtrer, mais notre filtre gère déjà les accents, la recherche dans la base et les actions disponibles. Le libellé accessible passe par la propriété `label` de `cmdk`, qui écrase un `aria-label` posé sur le champ.
5. Variable `--session-bar` supprimée (`StudioLayout` n'a plus de hauteur à retrancher). `LiveSessionBar` et `CommandList` supprimés.

## Refonte R1 : primitives (09/12/2026)

Aucun écran n'a été modifié : ils changent d'aspect parce que leurs composants de base ont changé. API et noms accessibles inchangés.

### Livré

Validation : typecheck, lint, format, 1 878 tests unitaires, 26 scénarios de recette au vert, captures `npm run screenshots` régénérées.

- **Formes** (`app/globals.css`) : rayons resserrés, 8 px pour les champs et les boutons, 10 px pour les cellules, 12 px pour les cartes et les fenêtres, 16 px pour les feuilles mobiles. `--shadow-float` plus courte ; en Nuit, un liseré clair remplace l'ombre portée.
- **Boutons** : `secondary` devient un bouton à bordure neutre. Il colorait 97 libellés en rouge ou en orange, c'était la première source de couleur à l'écran. `tinted`, `ghost` et `plain` passent en neutre. `default` reste l'aplat de la couleur du mode, réservé à l'action principale. `destructive` passe sur `bg-danger-fill`. Anneau de focus gris.
- **Badges** plats : rayon 6 px, sans bordure, teinte à 10 %. **Puces**, pastilles de catégorie, choix rapides et CTA : l'état choisi passe en noir sur blanc (blanc sur noir en Nuit), plus dans la couleur du mode.
- **`Segmented`, `Tabs`** : pastille active blanche à ombre courte, sans gras.
- **Champs** (`Input`, `Textarea`, `Picker`, `TimeField`, `SearchField`) : bordure plus foncée et halo gris au focus.
- **Fenêtres** (`Dialog` sur ordinateur, `AlertDialog`, `ActionSheet`, `ContextMenu`) : bordure de 1 px, rayon 12 px (10 px pour le menu), bouton de fermeture carré sur ordinateur. La feuille mobile garde sa poignée et son matériau translucide. Les actions non destructives de l'`ActionSheet` passent en neutre.
- **Listes groupées et `FormGroup`** : bordure de 1 px à partir de la tablette. Les icônes de cellule restent dans un carré coloré sur téléphone (réglages iOS) et passent dans un carré neutre sur ordinateur.
- **`Switch`** : iOS vert sur téléphone ; 36 × 20 px et gris foncé sur ordinateur.
- **`EmptyState`** sur le modèle `empty` de shadcn : petite icône dans un carré neutre, titre en Headline.
- **`Tooltip`** : bulle sombre compacte. **`Skeleton`** : rayon 8 px.
- **Bannières** : `sonner` remplace l'ancien `Toaster` animé avec `motion`. `toast(message, tone, action?)` ne change pas : mêmes durées (3 s, 8 s avec une action), trois bannières au plus. En haut sur téléphone, en bas à droite sur ordinateur. Le store zustand `useToastStore` disparaît ; `stores/toast.store.ts` n'est plus qu'une enveloppe.
- `squircle` retiré de toutes les primitives.

### Décisions et écarts

1. **Un seul commit pour le lot.** Les primitives partagent rayons, anneau de focus et couleurs de sélection : les séparer aurait produit des états intermédiaires incohérents.
2. **Primitives restylées en place, pas recopiées depuis shadcn/ui.** Même API, mêmes rôles et libellés : aucun écran ni aucun test à reprendre. Les composants shadcn sans équivalent (sidebar, dropdown-menu, command, table, calendar) arrivent avec les lots qui s'en servent.
3. **Ce qui reste dans les écrans** : boutons pleins répétés à chaque ligne, sélections de listes en couleur du mode, repère « aujourd'hui » du calendrier, frises d'étapes, bannières de campagne, `squircle` sur les cartes. La liste, fichier par fichier et lot par lot, est dans `docs/refonte/PLAN.md` (section 7).
4. **Sur téléphone, les repères iOS restent** : feuille avec poignée, interrupteur vert, icônes colorées des réglages, bannière en haut. Le changement porte surtout sur l'ordinateur, conformément à la décision du CM.
5. Test des rayons (`tests/unit/setup-phase0.test.ts`) mis à jour pour la nouvelle échelle. La paire « fond sur `--label` », déjà testée pour le jour choisi du calendrier, couvre aussi la puce choisie (`contrastPairs()`).

## Refonte R0 : fondations (09/12/2026)

Aucun changement visible : ce lot prépare le portage des composants.

### Livré

Validation : typecheck, lint, format, 1 878 tests unitaires, 26 scénarios de recette au vert.

- `app/globals.css` : tokens `sidebar-*` lus par la sidebar shadcn, adossés aux nôtres (survol neutre `--fill`, jamais la couleur du mode).
- `lib/design/sobriety.ts` et `tests/unit/design/sobriety.test.ts` : règles de sobriété (dégradé, ombre large ou halo, flou, bouton plein `bg-destructive`) appliquées à tous les `.tsx` de `components/` et `app/`, et contrôle des noms de couleurs lus par shadcn/ui v4.
- `sonner` 2.0.8 et `cmdk` 1.1.1 installés (bannières et palette, branchés en R1 et R2).
- `CLAUDE.md` : règle « Interface » amendée (décision du CM) : tableau de bord sobre sur ordinateur, principes iOS sur téléphone, sobriété, accent réservé à l'action principale.

### Décisions et écarts

1. **`destructive` reste une couleur de texte** (`--danger-text`). Les composants v4 l'utilisent surtout pour du texte, des bordures et des teintes légères. Un bouton plein passe par `bg-danger-fill` : blanc sur `--danger-text` tombe sous 4,5:1 en Nuit. `destructive-foreground` n'est lu par aucun composant v4 : pas ajouté.
2. **Tokens `chart-*` reportés en R3.** Aucun graphique n'existe encore ; les couleurs se choisiront avec le premier.
3. **Exemption des aperçus** pour la règle des ombres : `components/preview/` imite le texte blanc ombré des réseaux posé sur une image.
4. Le code actuel ne contenait déjà aucun dégradé, aucune grande ombre ni aucun flou hors `bar-material` : le garde-fou protège les lots suivants, notamment les composants shadcn copiés (leurs dialogues utilisent `shadow-lg`).
5. **Scénario 26 (PWA) rendu rejouable.** Il échouait au second passage : son dossier de données (`.e2e-data-pwa`) gardait la sauvegarde du passage précédent, et l'application proposait la restauration au lieu de démarrer. Le scénario vide maintenant ce dossier avant d'ouvrir l'application, comme `resetStorage()` le fait en développement. Sans lien avec les tokens de R0.

# V2

| Phase | Intitulé                            | Statut   |
| ----- | ----------------------------------- | -------- |
| V2-0  | Audit, migration, socle             | Terminée |
| V2-1  | Design system iOS, mode jour / nuit | Terminée |
| V2-2  | Atelier Français                    | Terminée |
| V2-3  | Calendrier éditorial et rappels     | Terminée |
| V2-4  | Plans de campagne                   | Terminée |
| V2-5  | Suggestions de posts (« Idées »)    | Terminée |
| V2-6  | Tests, QA, documentation            | Terminée |

## Phase V2-6 : Tests, QA, documentation (terminée le 01/12/2026)

### Livré

- **Tests unitaires de la section 10.1**, audités famille par famille. Deux manquaient et ont été ajoutés : le thème sans flash (le script d'en-tête est exécuté dans jsdom : choix Jour, Nuit, Automatique, stockage inaccessible) et le dédoublonnage des candidats d'idées.

  | Famille (10.1)                      | Fichier                                                       |
  | ----------------------------------- | ------------------------------------------------------------- |
  | Contraste des tokens                | `tests/unit/design/contrast.test.ts`                          |
  | Thème sans flash                    | `tests/unit/design/theme-prepaint.test.ts` (nouveau)          |
  | Migration v1 → v2                   | `tests/unit/database/migration-v2.test.ts`                    |
  | Règles de l'Atelier (fixtures)      | `tests/unit/french/rules.test.ts`                             |
  | Faux positifs sur corpus correct    | `tests/unit/french/engine.test.ts`, `native-property.test.ts` |
  | Fusion des couches                  | `tests/unit/french/engine.test.ts`, `remote.test.ts`          |
  | Récurrences et fuseau horaire       | `tests/unit/calendar/recurrence.test.ts`, `time.test.ts`      |
  | Génération ICS                      | `tests/unit/calendar/ics.test.ts`, `route.test.ts`            |
  | Planificateur de rappels            | `tests/unit/calendar/reminders.test.ts`, `actions.test.ts`    |
  | Planificateur de campagne           | `tests/unit/campaign/planner.test.ts`, `property.test.ts`     |
  | Détection d'angles                  | `tests/unit/campaign/angles.test.ts`                          |
  | Générateurs de suggestions          | `tests/unit/suggestions/generators.test.ts`                   |
  | Score et dédoublonnage              | `tests/unit/suggestions/engine.test.ts`, `refresh.test.ts`    |
  | Correspondance RSS, protection SSRF | `tests/unit/news/news.test.ts`                                |

- **Scénarios e2e 16 à 26** (section 10.2), un fichier par scénario dans `tests/e2e/scenarios/`, étapes communes dans `steps-v2.ts` :
  16 iPhone 390 × 844 en thème nuit, de l'Accueil à la copie d'un post de KO, chronométré sous 30 s ; 17 Jour / Nuit / Automatique et persistance ; 18 les cinq fautes imposées (quatre sûres corrigées, « la ceinture qu'il a obtenu » laissée « À vérifier ») ; 19 « Karim Mardi » ajouté au dictionnaire n'est plus signalé, un vrai « Mardi » en majuscule l'est toujours ; 20 variante validée planifiée avec rappel, retrouvée dans les quatre vues, `.ics` avec alarme ; 21 glisser-déposer puis Annuler (jour et heure d'origine en base) ; 22 post passé : statut `missed`, bannière, puis « Publié » ; 23 campagne depuis une annonce de main event validée dans le Studio, storyline validé, plan envoyé au calendrier en un geste ; 24 deux étapes rédigées : angle et tagline présents, accroches différentes ; 25 Idées avec fixtures, Planifier puis Ignorer, rien ne revient au rechargement ; 26 PWA sur un build de production : manifeste, icônes, service worker actif, aucune erreur d'installabilité, Accueil rechargé hors ligne.
- **Scénario 26 en production** : `playwright.pwa.config.ts` construit l'application et la sert avec `next start` (port 3300, données dans `.e2e-data-pwa`) ; `npm run test:pwa`, enchaîné par `npm run test:e2e` et `npm run test:scenarios`.
- **Captures de revue** régénérées (`npm run screenshots`), avec quatre nouveaux écrans : Atelier Français, Idées, Campagne, Calendrier (iPhone et desktop, Jour et Nuit).
- **README** : Nouveautés V2, structure du projet à jour, « Ajouter un gabarit ou une étape », « Évolutions futures : Supabase, pgvector, Web Push, API Meta », Tests (26 scénarios, PWA, captures). Les autres sections de la 10.4 existaient déjà (thèmes, iPhone et limites, installation, Atelier et ses trois couches, LanguageTool en Docker, calendrier et limites des notifications, campagnes, Idées et générateurs, flux RSS, statistiques).
- **Deux corrections** relevées par l'audit :
  - « Tout ajouter au calendrier » envoie le plan **en un geste** (section 12), et non plus seulement les étapes acceptées une à une : étapes acceptées et plan natif encore proposé. Les étapes retirées restent dehors, comme les propositions de l'IA non acceptées (`isAddable`, option `includeProposed`). « Planifier » sur une étape l'envoie seule.
  - Vue Agenda : la mention « À confirmer » ne se coupe plus sur deux lignes.

### Validation

- `npm run typecheck`, `npm run lint`, `npm run format:check` : sans erreur. `npm run build` : réussi, aucun avertissement (47 pages). `npm run check:bundle` : conforme, aucune clé, aucun SDK ni hôte de fournisseur IA.
- `npm run test` : 1 841 tests au vert (68 fichiers).
- `npm run test:e2e` : 92 tests au vert en développement (dont les 26 scénarios hors PWA, les 15 de la V1 inchangés), puis le scénario 26 au vert sur le build de production. `npm run screenshots` : 12 jeux de captures régénérés.
- Aucune clé dans le bundle (`check:bundle`) ni dans l'export JSON, IndexedDB ou `localStorage` (scénario 15).

### Définition du « terminé » V2 (section 12), sans clé API

| Critère                                                                                       | Vérifié par                                              |
| --------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| L'app sur iPhone, en thème jour ou nuit, comme une app native                                 | Scénarios 12, 16, 17 ; captures iPhone ; scénario 26     |
| Un post de KO en moins de 30 secondes, sans faute                                             | Scénario 16 (chronométré, badge « Français : 0 faute »)  |
| N'importe quel texte corrigé dans l'Atelier, avec l'explication de chaque correction          | Scénarios 18 et 19                                       |
| Une annonce de main event donne une campagne complète jusqu'au lendemain, envoyée en un geste | Scénario 23                                              |
| Rappels dans l'app et dans le calendrier du téléphone via l'export                            | Scénario 20 (`.ics` avec `VALARM`), `v2-phase3-calendar` |
| Des idées justifiées par ce qui a été publié et prévu                                         | Scénario 25, `v2-phase5-ideas`                           |

### Audit : boutons et éléments désactivés

Un script a recherché les boutons sans action (ni `onClick`, ni lien, ni envoi de formulaire, ni rôle de déclencheur) : aucun. Plus aucune entrée « Bientôt disponible » dans la navigation ; le mécanisme reste pour un futur écran. Les désactivations restantes dépendent toutes du contexte :

- **Saisie vide ou invalide** : Ajouter (dictionnaire, listes d'options, valeurs de l'ADN), Copier le texte corrigé et Effacer (Atelier), retouche libre sans consigne, Continuer (correspondance CSV sans colonne Texte), Importer (aucune ligne à importer, collage sans publication, lien Instagram invalide), Enregistrer une publication en doublon exact.
- **Rien à faire** : Tout ajouter au calendrier (tout est planifié ou retiré), Ajouter à mon calendrier (élément « À confirmer » sans date), Copier sur la fiche d'un élément sans texte, Exporter tout le calendrier (calendrier vide), actions groupées de l'import sans sélection, Supprimer les exemples (aucun exemple), filtre Tags ou Campagne (aucun tag, aucune campagne), aperçu de signature (aucun événement), Comparer les versions (aucune version), Scinder une ligne (pas de paragraphe), Tester une source d'actualité désactivée ou un fournisseur IA non configuré, Démarrer une Session Live depuis un événement (une session est déjà en cours), Activer le profil déjà actif, « Voir plus » d'un aperçu Instagram dont le texte tient déjà.
- **Droits** : modifier les règles éditoriales, valider l'ADN éditorial, activer une règle du Référentiel : administrateur seulement (raison affichée). Référence de style impossible pour un exemple fictif.
- **Autorisation du navigateur** : test des notifications système tant qu'elles ne sont pas autorisées.
- **Bornes** : monter ou descendre en bout de liste, pages de l'historique et de l'import, minimum et maximum des compteurs.
- **Action en cours ou verrou** : retouches d'une variante validée ou publiée, boutons pendant un enregistrement, réponses d'un exercice déjà corrigé, confirmation de remise à zéro tant que le mot demandé n'est pas saisi.

### Décisions et écarts

1. **Scénario 26 sur un build de production** : en développement, le service worker n'est volontairement pas enregistré. Une configuration Playwright à part construit et sert l'application ; la configuration de développement ignore ce scénario.
2. **« Tout ajouter au calendrier »** : la section 8.6 parle des « étapes acceptées », la section 12 d'un envoi « en un geste ». Le bouton envoie donc le plan natif encore proposé avec les étapes acceptées. Le CM écarte ce qu'il ne veut pas avec « Retirer », et les propositions de l'IA attendent toujours son accord. Le test V2-4 correspondant a été adapté.
3. **Scénario 19** : la couche locale ne vérifie pas l'orthographe d'un mot inconnu (c'est le rôle de LanguageTool). Le scénario prend donc un nom qui déclenche une règle locale (« Karim Mardi », jour de la semaine en majuscule) et vérifie que le dictionnaire neutralise le nom complet, mais pas un vrai « Mardi ».
4. **Captures V2** : les quatre nouveaux écrans sont capturés en mode LIVE SHOW seulement (le mode ne change que la couleur d'accent, déjà couverte par les autres captures).
5. **Chronomètre du scénario 16** : il mesure le parcours automatisé (Accueil → Studio → KO → Générer → Copier), pas une saisie humaine. Il garantit que l'application ne ralentit pas ce geste.

### Fichiers créés ou modifiés

- Créés : `tests/e2e/scenarios/16-iphone-nuit.spec.ts` à `26-pwa.spec.ts`, `tests/e2e/scenarios/steps-v2.ts`, `playwright.pwa.config.ts`, `tests/unit/design/theme-prepaint.test.ts`, captures `tests/screenshots/{atelier,idees,campagne,calendrier}-*.png`.
- Modifiés : `lib/campaign/actions.ts` (`isAddable`, `includeProposed`), `components/campaign/{CampaignPage,useCampaignActions}.tsx`, `components/calendar/AgendaView.tsx`, `tests/screenshots/capture.spec.ts` (et captures régénérées), `tests/unit/{campaign/actions,suggestions/engine}.test.ts`, `tests/e2e/v2-phase4-campaign.spec.ts`, `playwright.config.ts`, `package.json` (`test:pwa`), `.gitignore`, `README.md`, `CLAUDE.md`.

## Phase V2-5 : Suggestions de posts, « Idées » (terminée le 01/12/2026)

### Livré

- **Douze générateurs purs** (`lib/suggestions/generators/`, seuils dans `rules.ts`) : `upcoming_event`, `fighter_spotlight`, `campaign_next`, `calendar_gap`, `ticketing_push`, `media_relay`, `anniversary`, `result_followup`, `unpublished_ready`, `format_balance`, `top_performer`, `news_mention`. Ils lisent un contexte commun (`buildContext`) : publications **réelles** seulement (wordings datés hors exemples fictifs, générations publiées absentes de la bibliothèque, combattants reconnus par lien ou par nom complet dans le texte), éléments planifiés, campagnes, fiches. Chaque idée a un « Pourquoi » chiffré et au moins une source cliquable (fiche, événement, post, campagne, jour du calendrier, article).
- **Score et sélection** (`engine.ts`, section 9.5) : urgence, manque, importance, équilibre, fraîcheur, moins une pénalité (motif du refus : pas pertinent 20, déjà fait 10, mauvais moment 5, sans motif 10) pour une idée proche refusée dans les 14 jours. Liste du jour : 8 au plus, au moins 2 types. Dédoublonnage par `dedupeKey`. Recalcul à l'ouverture de l'onglet Idées et de l'Accueil, et à chaque changement des données lues (publication marquée, élément planifié, article retenu).
- **Onglet Idées** (`/ideas`, tab bar et barre latérale) : grand titre, « Mis à jour à 15:12 · 10 suggestions », dernière publication enregistrée et « Importer mes derniers posts » ; contrôle segmenté Aujourd'hui · Cette semaine · Plus tard ; cartes avec pastille de priorité, type, mode, catégorie, date, badge « Nouveau » ; **Rédiger** (Studio pré-rempli, idée acceptée), **Planifier** (élément « idée » du calendrier), **Plus tard** (demain, dans 3 jours, la semaine prochaine), **Ignorer** (motif facultatif), avec « Annuler » ; glisser à droite = Planifier, à gauche = Ignorer. Écran vide explicatif sans donnée réelle. **Accueil** : bloc « 3 idées pour aujourd'hui ».
- **« Affiner avec l'IA »** (`/api/suggestions/ai`) : titre reformulé et angle de storytelling ; reformulation écartée si elle contient une date, un horaire ou un nombre absent de l'idée. Sources inchangées.
- **Flux d'actualité** : Paramètres > Sources d'actualité (ajout, activation, « Tester », suppression confirmée) ; route `/api/news/fetch` avec protection SSRF (`ssrf.server.ts` : `localhost`, noms sans domaine, IP privées, locales ou réservées en IPv4 et IPv6, IPv4 mappées, résolution DNS et chaque redirection revérifiées), 8 s et 2 Mo par flux, analyse `rss-parser` ; correspondance `matchNews` (nom complet ou surnom, sans accents ni casse, jamais le prénom seul ; événement avec son numéro). Lecture à l'ouverture de l'onglet Idées (une fois par heure et par flux) et sur « Actualiser ».
- **Statistiques d'engagement** : menu **Statistiques** d'un post publié de la bibliothèque (relevés datés, suppression avec « Annuler »), colonnes CSV facultatives `likes`, `nb_commentaires`, `partages`, `enregistrements`, `vues`, `portee`, `releve` (import et modèle). Aucune comparaison sous 8 posts mesurés par catégorie.
- Liens entrants des sources : `/library?id=` (fiche du post), `/library?import=instagram`, `/history?id=`, `/calendar?day=`.

### Validation

- `npm run typecheck`, `npm run lint`, `npm run format:check` : sans erreur. `npm run build` : réussi (`/ideas` statique, `/api/news/fetch` et `/api/suggestions/ai` dynamiques). `npm run check:bundle` : conforme, aucune clé, aucun SDK ni hôte de fournisseur IA (`rss-parser` reste côté serveur).
- `npm run test` : 1 835 tests au vert (67 fichiers), dont 88 nouveaux : générateurs, score et fusion, recalcul en base, IA, actualité (SSRF, flux, correspondance), statistiques.
- **Critères de la section 9.6** :
  - événement dans 12 jours, combattant de la fight card sans post depuis 40 jours : `fighter_spotlight` avec la fiche et l'événement en sources (unitaire, recalcul en base, e2e) ;
  - seulement les exemples fictifs : écran vide explicatif, aucune suggestion, pas de bloc sur l'Accueil (unitaire et e2e) ;
  - `top_performer` absent à 7 posts mesurés, présent au 8e, saisi depuis la bibliothèque (unitaire et e2e) ;
  - article citant le nom complet : `news_mention` avec le lien ; prénom seul : rien (unitaire et e2e, flux servi par interception de la route) ;
  - suggestion ignorée absente le lendemain (unitaire, recalcul en base, e2e avec l'horloge avancée d'un jour).
- `npm run test:e2e` : 82 tests au vert, dont les 15 scénarios V1 et 5 nouveaux tests (`v2-phase5-ideas.spec.ts`). Captures desktop et iPhone de l'onglet Idées, du bloc de l'Accueil, des Sources d'actualité et des Statistiques : sans débordement.

### Décisions et écarts

1. **Publication réelle** : un wording de la bibliothèque **daté** et non fictif, ou une génération déclarée publiée qui n'est pas déjà dans la bibliothèque. Un wording importé sans date ne compte pas dans les rythmes (sa date d'import n'est pas une date de publication). Un combattant est associé à un post par lien ou par son nom complet dans le texte.
2. **Seuils** non chiffrés par la spec, réunis dans `lib/suggestions/rules.ts` : rythme d'un événement (dernier post il y a plus de 10, 7, 4 ou 2 jours selon qu'il reste plus de 30, 14, 7 jours ou moins), combattant sans post depuis 21 jours, billetterie à deux jours près de J-21, J-7, J-2 et aucun post billetterie depuis 5 jours, 3 trous de calendrier au plus, 3 anniversaires au plus, équilibre jugé sur au moins 5 publications en 30 jours, `top_performer` à 1,3 fois la médiane ou plus.
3. **Médiane du rythme** arrondie à l'entier inférieur : un jour publié une semaine sur deux ne crée pas de « trou ».
4. **`format_balance`** porte sur des catégories, pas sur des formats (reel, carrousel) : la bibliothèque ne stocke pas le format. Types suivis : présentation de combattant, rétrospective, relais média ; seulement s'ils ont déjà été publiés (un manque, pas une mode).
5. **`media_relay`** : présences tirées des jalons confirmés de la fiche événement (journée média, conférence de presse, entraînement public) et des **rappels** du calendrier dont le titre annonce un passage média (« Passage TV de X ») : le formulaire du calendrier n'a pas de catégorie.
6. **`anniversary`** : résultats publiés (KO, soumission, décision, titre) et victoires de l'historique d'une fiche, avec méthode (KO, TKO, soumission) ou liées à un événement de la base.
7. **Une idée ignorée ne revient pas** (même `dedupeKey`), sauf « Mauvais moment » après 7 jours. Les clés suivent la situation : pour un événement, la tranche de temps restant (J-45, J-30, J-14, J-7) ; pour un trou, le jour ; pour l'équilibre et `top_performer`, le mois. Idées refusées ou acceptées oubliées après 90 jours.
8. **« Nouveau »** : une idée affichée dans l'onglet passe « vue » en quittant l'écran.
9. **« Cette semaine »** et **« Plus tard »** ne sont pas limitées à 8 ; « Plus tard » regroupe les idées à plus de 7 jours et les idées reportées (avec leur date de retour).
10. **Planifier** crée un élément « idée » sans rappel, à la date suggérée (aujourd'hui si elle est passée) et à la dernière heure préférée de la plateforme (18 h 30 par défaut).
11. **Flux d'actualité** : seuls les articles qui citent la base sont stockés (titre, lien, date, fiches trouvées). Le court extrait renvoyé par la route sert à la correspondance et n'est jamais enregistré. Le titre de l'article n'entre pas dans le brief d'un relais presse (personne, média et lien seulement). Articles oubliés après 30 jours. Limite connue : DNS rebinding entre la vérification et la connexion (documentée dans le README).
12. **Tirer pour rafraîchir** n'est pas implémenté : le bouton « Actualiser » est visible sur toutes les tailles d'écran.
13. **Export CSV de la bibliothèque** inchangé (12 colonnes de la V1) : les statistiques voyagent dans la sauvegarde JSON ; l'import et le modèle CSV gagnent 7 colonnes facultatives.
14. **Tests V1 adaptés** (les 15 scénarios n'ont pas changé) : `phase7-shell` (plus aucune entrée désactivée, Idées atteint au clavier), `v2-phase1-shell` (aucun onglet désactivé), `shell.test` et `shell-v2.test` (Idées et Sources d'actualité dans la navigation et la palette).

### Fichiers créés ou modifiés

- Créés : `lib/suggestions/*` (types, context, sources, rules, engine, refresh, actions, labels, ai, ai.server, ai-client, `generators/*`), `lib/news/*` (feed, ssrf.server, fetch.server, match, actions), `lib/engagement/*` (stats, actions), `app/api/news/fetch/route.ts`, `app/api/suggestions/ai/route.ts`, `app/(workspace)/ideas/page.tsx`, `components/ideas/*`, `components/settings/news/*`, `components/library/EngagementSheet.tsx`, `hooks/useSuggestions.ts`, `tests/unit/suggestions/*`, `tests/unit/news/news.test.ts`, `tests/unit/engagement/engagement.test.ts`, `tests/e2e/v2-phase5-ideas.spec.ts`.
- Modifiés : `types/v2.ts` (`dismissedAt`, `refined`), `lib/import/{table,commit}.ts`, `lib/shell/navigation.ts`, `components/layout/NavIcon.tsx`, `components/settings/SettingsIndex.tsx`, `app/(workspace)/settings/[section]/page.tsx`, `components/library/{LibraryPage,WordingMenu}.tsx`, `components/library/import/ColumnMappingStep.tsx`, `hooks/useLibraryData.ts`, `components/dashboard/DashboardPage.tsx`, `components/calendar/CalendarPage.tsx`, `components/history/HistoryPage.tsx`, `app/(workspace)/{library,calendar,history}/page.tsx`, `README.md`, `CLAUDE.md`, tests listés au point 14.

## Phase V2-4 : Plans de campagne (terminée le 01/12/2026)

### Livré

- **Faits et angles** (`lib/campaign/facts.ts`, `angles.ts`) : faits tirés des seules fiches, chacun avec sa source cliquable (palmarès daté, série calculée sur l'historique saisi, dernière défaite, club, nationalité, catégorie, champion ou prospect d'après la fiche, style, combat à domicile, écart d'expérience, précédent affrontement, enjeu, position, événement). Jusqu'à trois angles selon la table 8.3, avec les faits sur lesquels ils reposent ; angle libre sans signal ; règle Samba Sima (« le crack Samba Sima », jamais en contexte de défaite).
- **Plan daté** (`blueprints.ts`, `steps.ts`, `planner.ts`) : gabarits main event (15 étapes en standard, 7 en léger, 21 en intense), co-main allégé (11), combat classique ou préliminaire réduit (5). Dates depuis l'annonce (J0 = date de la source), le milieu de campagne, la date de l'événement et les jalons confirmés ; jalon non confirmé ou événement sans date : pas de date ; étapes passées « à rattraper » ou retirées ; jours chargés évités (posts du calendrier et autres campagnes du même événement) ; heures préférées par plateforme. Brief de chaque étape pré-rempli (combattants, événement, catégorie, lien vers la campagne).
- **Cohérence du storytelling** : `brief.campaign` relie une génération à son étape. Le storyline validé entre dans chaque génération : segments `{campaignAngle}` et `{campaignTagline}` du moteur natif, mots-clés favorisés, accroches de toute la campagne pénalisées ; bloc `<campagne>` du prompt IA (angle, tagline, mots-clés, à éviter, objectif et angle de l'étape, textes déjà validés). Faits autorisés étendus à l'angle, à la tagline et aux mots-clés validés.
- **Écrans** : liste (`/campaigns`, progression « 4 / 14 étapes publiées »), création (`/campaigns/new`, storyline puis plan), fiche (`/campaigns/view?id=`) avec en-tête, intensité recalculée après confirmation, bannière d'événement sans date, carte Storyline modifiable (nouvelle validation), frise par phase (date ou J-n, format, plateformes, statut, note du planificateur), actions Accepter, Modifier, Retirer / Rétablir, Rédiger (Studio avec le brief et le contexte), Planifier, « Tout ajouter au calendrier », exports `.ics` et CSV, « Enrichir avec l'IA ».
- **Points d'entrée** : Studio (sous une annonce validée), Bibliothèque (menu d'une annonce de combat), fight card (combat enregistré), Plus > Campagnes. Bandeau « Campagne : … » dans le Studio. Fiches combattants et événements ouvrables par `?id=` (liens des faits).
- **IA (facultatif)** : route `/api/campaign/plan`, sortie validée par Zod ; reformulations et au plus trois ajouts « Proposé par l'IA », écartés s'ils contiennent une date, un horaire ou un chiffre absent des fiches.
- **Hashtag de campagne** facultatif : groupe de type `campaign`, proposé sur chaque étape.
- Réglages du calendrier : heures de publication préférées par plateforme et rappel par défaut des étapes de campagne.

### Validation

- `npm run typecheck`, `npm run lint`, `npm run format:check` : sans erreur. `npm run build` : réussi (`/campaigns`, `/campaigns/new`, `/campaigns/view` statiques, `/api/campaign/plan` dynamique). `npm run check:bundle` : conforme, aucune clé, aucun SDK ni hôte de fournisseur IA.
- `npm run test` : 1 747 tests au vert (61 fichiers), dont 25 pour les campagnes.
- **Main event daté, pesée confirmée** : 15 étapes en standard, pesée à la date du jalon, aucune étape avant aujourd'hui (`planner.test.ts`, et e2e).
- **Sans pesée confirmée** : étape pesée sans date, ajoutée au calendrier en « À confirmer » (unitaire et e2e).
- **Événement sans date** : plan relatif (J-42, J-40…), aucune date absolue, bannière (unitaire et e2e).
- **Trois générations successives** : accroches différentes, angle et tagline présents dans chaque texte (`storyline.test.ts` sur le moteur natif, et e2e depuis « Rédiger »). Une même étape régénérée trois fois donne trois accroches différentes.
- **Test de propriété** (`property.test.ts`, 300 combats aléatoires) : aucune date hors fiches (événement, jalons confirmés, annonce), aucune date avant aujourd'hui, aucun horaire d'événement, aucun nombre ni aucune date dans les textes des étapes qui ne vienne d'un fait.
- `npm run test:e2e` : 76 tests au vert sur la suite complète, dont les 15 scénarios V1. Ajouté ensuite et passé avec sa spec : un sixième test de campagne (heure préférée et rappel par défaut repris par l'étape planifiée). Après le correctif de la barre de navigation, les specs du shell (`phase7-shell`, `v2-phase1-shell`, `v2-phase1-theme`) ont été relancées : 13 tests au vert. Total : 77 tests, dont 6 dans `v2-phase4-campaign.spec.ts`.

### Décisions et écarts

1. **Création en page** (`/campaigns/new?source=…`) plutôt qu'en feuille : le storyline est long et on y arrive depuis quatre écrans. La validation du storyline crée la campagne ; le plan (étape 2) s'affiche sur sa fiche.
2. **Fiche de campagne en route statique** `/campaigns/view?id=` : avec `cacheComponents`, un segment dynamique inconnu au build fait échouer le shell (qui lit le chemin hors `Suspense`).
3. **Variables `{campaignAngle}` et `{campaignTagline}`** au lieu de `{angle}` et `{tagline}` : la catégorie « Présentation combattant » a déjà un champ `angle`.
4. **Champion, prospect, style** : la fiche n'a pas de champ dédié. Ils sont lus dans les notes et la bio (« champion », sauf « ancien champion » ; « prospect » ; frappeur ou lutteur et leurs variantes), et affichés comme « d'après sa fiche ».
5. **Relais média** : rien ne recense les présences médias. L'étape dépend du jalon « journée média » de la fiche événement ; sans lui, elle reste « À confirmer ».
6. **Résultat préparé** : deux étapes (victoire A, victoire B) plutôt qu'une étape à deux brouillons. Le gabarit standard compte 15 étapes, l'intense 21 (la spec dit « environ 18 ») : compte à rebours J-30, J-10, J-3, focus parcours en deux parties, story de questions.
7. **Dans le brief d'une étape, l'événement est donné par son libellé** (« HEXAGONE MMA 14 »), comme le CM le saisit : le Studio le relie à la fiche.
8. **Étapes passées** : celles qui se placent par rapport à l'annonce sont ramenées à aujourd'hui (« À rattraper : prévu le … ») ; celles fixées par l'événement ou un jalon sont retirées (« Date passée »). Une étape d'annonce qui tomberait le jour de l'événement ou après est retirée.
9. **Conflits** : une étape flexible est décalée d'un à trois jours si le jour est chargé ; une étape fixe garde sa date et le conflit est signalé.
10. **Recalcul** (changement d'intensité) : les étapes déjà au calendrier sont gardées ; J0 devient la date de création de la campagne (la date de la source n'est pas conservée).
11. **Statut** : la campagne passe « Active » quand ses premières étapes entrent au calendrier.
12. **Storyline modifié** : il n'est enregistré qu'à sa nouvelle validation. Un storyline non validé n'est jamais injecté dans une génération.
13. **Ajouts IA** : placés juste après une étape existante, à la même date. L'IA ne crée ni date ni jalon.
14. **Typographie** : les phrases d'angle proposées portent l'espace insécable avant « : », car elles entrent dans les textes publiés.
15. **Barre de navigation sur iPhone** (correctif V2-1) : le petit titre centré recouvrait un libellé de retour long (« ‹ Calendrier » sous « Réglages du calendrier »). Quand le petit titre est visible, le libellé de retour s'arrête avant lui et se tronque, comme sur iOS.
16. **Tests V1 adaptés** (les 15 scénarios n'ont pas changé) : `phase7-shell` compte 1 entrée désactivée au lieu de 2 ; `shell.test` et `shell-v2.test` incluent les Campagnes.

### Fichiers créés ou modifiés

- Créés : `lib/campaign/*` (facts, angles, blueprint-types, steps, blueprints, planner, step-brief, campaign, context, storyline, labels, actions, ai, ai.server, ai-client), `app/api/campaign/plan/route.ts`, `app/(workspace)/campaigns/{page,new/page,view/page}.tsx`, `components/campaign/*`, `components/calendar/CampaignPrefsGroup.tsx`, `hooks/useCampaignData.ts`, `tests/unit/campaign/*`, `tests/e2e/v2-phase4-campaign.spec.ts`.
- Modifiés : `types/domain.ts` (`CampaignRef` dans le brief, réglages de campagne), `types/v2.ts` (note, justification, hashtag de campagne), `lib/generation/{context-loader,orchestrator}.ts`, `lib/generation/native/{engine,composer,types}.ts`, `lib/ai/{schema,prompts}.ts`, `lib/studio/draft.ts`, `lib/calendar/studio-link.ts`, `lib/shell/navigation.ts`, `components/editor/VariantActions.tsx`, `components/library/WordingMenu.tsx`, `components/events/{EventForm,FightCardBuilder,FightSlotRow,EventsPage}.tsx`, `components/fighters/FightersPage.tsx`, `components/studio/BriefColumn.tsx`, `components/calendar/CalendarSettingsPage.tsx`, `app/(workspace)/{fighters,events}/page.tsx`, `README.md`, `CLAUDE.md`, `components/layout/NavigationBar.tsx`, tests listés au point 16.

## Phase V2-3 : Calendrier éditorial et rappels (terminée le 01/12/2026)

### Livré

- **Modèle et logique** (`lib/calendar/`) : dates en UTC, affichées dans le fuseau des réglages (Europe/Paris par défaut) ; calculs de jours sur des clés `AAAA-MM-JJ` et en heure murale (`time.ts`), libellés français (« Aujourd'hui », « Samedi 12 décembre », « jeudi 18 h »). Récurrence RFC 5545 développée en heure murale avec exceptions (`recurrence.ts`), modification « Cette occurrence / Toutes les suivantes » (`edit.ts`), rappels (préréglages, veille 18 h, rappels de série, report, « Vu »), posts manqués, surcharge, filtres, événements des fiches en lecture seule, export `.ics` et lien Google Agenda.
- **Écran Calendrier** (`/calendar`, onglet de la tab bar et sidebar) : contrôle segmenté Jour · Semaine · Mois · Agenda (mémorisé), flèches, « Aujourd'hui », balayage horizontal sur mobile. Mois : grille du lundi au dimanche, pastilles rouge LIVE, or DAILY, gris rappel, cercle pour un événement ; sur iPhone, grille compacte et liste du jour choisi. Semaine et Jour : plage 7 h à 24 h (réglable), blocs positionnés, ligne rouge de l'heure actuelle ; sur iPhone, un jour par écran, ouverture sur aujourd'hui. Agenda : groupé par jour, « À planifier » en tête. Filtres : plateforme, mode, statut, campagne, événement. Badge de surcharge au-delà de 3 posts par jour et par plateforme (réglable).
- **Glisser-déposer** (@dnd-kit) à la souris, au doigt (appui maintenu) et au clavier (`Alt` + flèches), bannière « Déplacé au jeudi 18 h. Annuler ». Une occurrence de série demande « Cette occurrence / Toutes les suivantes ».
- **Créer et programmer** : « Nouvel élément » (Post ou Rappel simple, créneau vide, FAB « + »), date, heure ou journée entière, plateformes, format, mode, rappels (À l'heure, 15 min, 1 h, La veille 18 h, Personnalisé), récurrence (Quotidien, Hebdomadaire avec jours cochés, Mensuel, Personnalisé), notes. « À confirmer » sans date ni récurrence. Une idée sans texte propose « Rédiger dans le Studio ».
- **Fiche d'un élément** : statut à étapes Idée → Brouillon → Prêt → Publié, date, répétition, rappels, aperçu Instagram en miniature avec la mention de simulation, badge de l'Atelier Français ; Ouvrir dans le Studio, Copier le texte, Marquer comme publié (heure réelle et lien, publication ajoutée à la bibliothèque), Modifier, Ajouter à mon calendrier (`.ics`), Google Agenda, Dupliquer, Supprimer (ActionSheet, annulable).
- **Rappels honnêtes** : planificateur toutes les 30 s et au retour au premier plan, bannières, pastille de l'onglet Calendrier, regroupement « N rappels pendant votre absence », notifications du système sur autorisation explicite (Calendrier > Réglages) avec le texte imposé et la contrainte iPhone. Posts passés sans publication : « Non publié » au chargement, bannière et actions Publié / Reprogrammer / Annuler.
- **Export** : route `/api/calendar/ics` (un `VALARM` par rappel, texte du post en description, statut, `UID` stable, séquence croissante), par élément, par période ou pour tout le calendrier.
- **Intégrations** : bouton « Planifier » sur chaque variante du Studio et dans la bannière « Variante validée » ; Studio ouvert depuis un élément : bandeau « Pour : Présentation de X, jeudi 18 h » et « Enregistrer dans l'élément » ; Accueil : blocs « Aujourd'hui » (posts, rappels, retards) et « Cette semaine » ; Historique : « Planifié le jeudi 3 décembre, 18 h ».
- README : section « Calendrier éditorial et rappels » (ce qui marche vraiment, export `.ics`, évolution Web Push).

### Validation

- `npm run typecheck`, `npm run lint`, `npm run format:check` : sans erreur. `npm run build` : sans erreur. `npm run check:bundle` : conforme (aucune clé, aucun SDK ni hôte de fournisseur IA).
- `npm run test` : 1 722 tests au vert, dont 46 pour le calendrier.
- **Changement d'heure de fin octobre** : un post à 18 h Paris reste à 18 h Paris après déplacement d'un jour ou d'une semaine, et chaque occurrence d'une série hebdomadaire aussi (`time.test.ts`, `recurrence.test.ts`) ; même vérification au changement de printemps.
- **`.ics`** : relu sans erreur par `ical.js` (lecteur ICS de Mozilla, dépendance de test) ; `UID`, description, statut, `VALARM` (−1 h, −15 min), séries avec `RRULE` et `EXDATE`, journée entière (`ics.test.ts`, `route.test.ts`, et le fichier téléchargé dans l'e2e).
- `npm run test:e2e` : 71 tests au vert, dont les 15 scénarios V1 et 5 nouveaux tests (`v2-phase3-calendar.spec.ts`) : planifier depuis le Studio demain 18 h avec rappel 1 h avant puis recharger (présent dans les quatre vues, rappel à 17 h, export `.ics` avec alarme, date dans l'Historique) ; rappel échu onglet en arrière-plan, affiché au retour avec pastille ; glisser-déposer à la souris avec annulation et au clavier (le focus suit l'élément) ; au doigt sur iPhone ; post non publié, « Publié » vers la bibliothèque, lien avec le Studio.

### Décisions et écarts

1. **Vue par défaut : Agenda**, la plus lisible sur iPhone. La vue choisie est mémorisée sur l'appareil, comme le thème.
2. **Clavier** : `Alt` + flèches gérés par l'application plutôt que par le capteur clavier de @dnd-kit, qui prend Espace et Entrée (Entrée ouvre la fiche). Gauche / droite : un jour ; haut / bas : une heure en Semaine et Jour, une semaine en Mois, un jour en Agenda. Instructions annoncées aux lecteurs d'écran.
3. **Au doigt** : appui maintenu de 250 ms avant de déplacer, pour laisser défiler la page.
4. **Détection de la cible** : sous le pointeur ou le doigt (`pointerWithin`), puis la case la plus recouverte. L'intersection des rectangles seule ne trouvait pas la case visée dans la grille du mois.
5. **Durée d'un post** : 30 minutes à l'affichage et à l'export, le modèle n'ayant pas de durée.
6. **Export des séries en heure locale** (« flottante ») : le téléphone garde 18 h toute l'année. Les éléments simples sont exportés en UTC, exacts quel que soit le fuseau du téléphone.
7. **Séries** : jamais « Non publiées » ; une occurrence publiée sort de la série. Un rappel de série « Vu » s'arme pour l'occurrence suivante. Un rappel déjà passé au moment de sa création n'est pas créé.
8. **Événements des fiches** : éléments virtuels recalculés à chaque lecture, jamais stockés (une fiche modifiée ne laisse pas d'élément périmé). Journée entière, lecture seule.
9. **Réglages du calendrier** (`/calendar/settings`, accessibles depuis la barre du calendrier) : fuseau, plage horaire, maximum de posts, notifications, export complet. Ils sont dans `settings.calendar`, donc dans les sauvegardes.
10. **Statut d'un élément créé à la main** : « Idée » ; planifié depuis le Studio : « Prêt » si la variante est validée, sinon « Brouillon ».
11. **« Publié »** : la génération liée passe « Publiée », une fiche `published` (source Studio) entre dans la bibliothèque, avec le lien Instagram s'il en est un. Si le texte y est déjà, aucun doublon n'est créé ; sans texte ou sans catégorie, rien n'est ajouté et le message le dit.
12. **Filtre Campagne** : présent, désactivé tant qu'aucune campagne n'existe (V2-4).
13. **Agenda** : quatre semaines à partir du jour choisi ; les flèches avancent de quatre semaines.
14. **Route `.ics`** : le navigateur envoie la sélection (les données vivent dans IndexedDB). Rien n'est stocké côté serveur.
15. **Formulaires en feuille** : sur iPhone, les boutons restent collés en bas de la feuille (`SheetActions`), à portée de pouce même quand le formulaire défile. Le FAB accepte désormais une action en plus d'un lien.
16. **Tests V1 adaptés** (les 15 scénarios n'ont pas changé) : `phase7-shell` compte 2 entrées désactivées au lieu de 3 ; `v2-phase1-shell` 1 onglet désactivé au lieu de 2 ; `shell.test` et `shell-v2.test` (navigation, palette, onglets) incluent le Calendrier.

### Fichiers créés ou modifiés

- Créés : `lib/calendar/*` (time, labels, recurrence, reminders, items, views, period, edit, form, actions, scheduler, ics, export, studio-link), `app/api/calendar/ics/route.ts`, `app/(workspace)/calendar/{page,settings/page}.tsx`, `components/calendar/*`, `components/ui/sheet-actions.tsx`, `hooks/{useCalendarData,useCalendarView,usePlannedDates}.ts`, `tests/unit/calendar/*`, `tests/e2e/v2-phase3-calendar.spec.ts`.
- Modifiés : `types/domain.ts` (`settings.calendar`), `stores/studio.store.ts` (élément lié par mode), `lib/shell/navigation.ts`, `lib/design/contrast.ts`, `components/layout/{AppShell,TabBar,SidebarNav}.tsx`, `components/editor/VariantActions.tsx`, `components/studio/BriefColumn.tsx`, `components/dashboard/DashboardPage.tsx`, `components/history/{HistoryPage,HistoryDetail,GenerationStatusBadge}.tsx`, `components/ui/fab.tsx`, `package.json` (`ical.js` en dépendance de test), `README.md`, `CLAUDE.md`, tests listés au point 16.

## Phase V2-2 : Atelier Français (terminée le 27/11/2026)

### Livré

- **Moteur local** (`lib/french/`) : 164 règles en 12 familles (homophones 35, accords 16, participe passé 8, conjugaison 16, pluriels 6, nombres 11, confusions 21, majuscules 11, marque 3, typographie 15, pléonasmes 14, syntaxe 8). Chaque règle a un niveau, une sévérité, une confiance (`medium` = « À vérifier »), une explication en deux phrases et des exemples MMA rédigés pour l'application. Zones protégées : liens, hashtags, mentions, emojis, citations d'une réaction de combattant, noms des fiches et mots du dictionnaire. Un post est analysé en moins de 30 ms, hors ligne.
- **Couches 2 et 3** : route `/api/french/check` (GET : état et test LanguageTool ; POST : vérification). LanguageTool auto-hébergé (`LANGUAGETOOL_URL`, délai de 8 s) ; relecture IA par les adaptateurs V1 (mêmes règles de clés), corrections rejetées au-delà de trois mots consécutifs changés. Une couche absente ou en panne est signalée dans le badge, jamais bloquante.
- **Intégration** : `FrenchAwareTextarea` (calque synchronisé, soulignés rouge / orange / bleu pointillé, popover sur desktop, feuille sur mobile) dans l'éditeur de variantes, les déclinaisons et la fiche wording. Actions Corriger, Ignorer ici, Ignorer cette règle, Ajouter au dictionnaire, « Comprendre la règle ». Badge « Français : 0 faute » / « N points à vérifier » / « N faute(s) » avec « Tout corriger ». Valider avec une faute restante ouvre l'ActionSheet « N faute(s) non corrigée(s) : Corriger / Valider quand même ». Sorties IA corrigées par `correctFrench` dans le post-traitement. Copie : espace fine remplacée par une insécable si « Compatibilité réseaux sociaux » est actif.
- **Écran Atelier Français** (`/french`, onglet Plus et sidebar) : Vérifier un texte (copie du texte corrigé), Mes points faibles (barres horizontales, tendance sur 30 jours, rien sous 10 alertes), Entraînement (séries de 10, phrase à trou ou choix entre deux formes, correction immédiate, progression par famille), Référentiel (recherche, filtres famille et niveau, interrupteur réservé à l'administrateur, fiche détaillée), Dictionnaire (ajout, import CSV, suppression, mots tirés des fiches et lexique MMA en lecture seule), Réglages (couches, état et test de LanguageTool, état de la relecture IA, règles maison), À propos du correcteur (seule mention autorisée du Projet Voltaire, en texte simple).
- **Règle du jour** sur l'Accueil : tirée des règles où le CM se trompe le plus, sinon au hasard, stable sur la journée. Masquable depuis la carte, réactivable dans les Réglages de l'Atelier.
- **Journal** `frenchIssues` : chaque geste (corrigé, ignoré, règle coupée, ajout au dictionnaire, validé quand même) est consigné avec son auteur (`cm`, `native`, `ai`). Progression de l'entraînement dans la méta `frenchProgress`, incluse dans les sauvegardes.
- README : section « Atelier Français » (installation de LanguageTool via Docker) ; `.env.example` : `LANGUAGETOOL_URL`.

### Validation

- `npm run typecheck`, `npm run lint`, `npm run format:check` : sans erreur. `npm run build` : sans erreur ; `npm run check:bundle` : conforme (aucune clé, aucun SDK ni hôte de fournisseur IA).
- `npm run test` : 1 674 tests au vert, dont 1 079 pour l'Atelier.
- **Au moins 120 règles** : 164, dans les 12 familles ; chacune a au moins deux phrases fautives détectées et deux phrases correctes non signalées (`rules.test.ts`).
- **Corpus de 100 phrases MMA correctes** : 0 faux positif de sévérité `error` (seuil : moins de 3).
- **Moteur natif** : 200 briefs aléatoires (graine fixe), zéro `error` de confiance `high`.
- **Hors ligne, sans LanguageTool ni IA** : couche locale seule, aucune erreur bloquante ; le bouton Tester répond « LANGUAGETOOL_URL n'est pas défini dans .env.local. » (`v2-phase2-french.spec.ts`).
- **Hashtags, mentions, URL, emojis, noms de combattants** jamais signalés (tests unitaires et e2e).
- `npm run test:e2e` : 66 tests au vert, dont les 15 scénarios V1 et 6 nouveaux tests V2-2 (éditeur, Vérifier un texte, Référentiel, Dictionnaire, Réglages et À propos, Entraînement).

### Décisions et écarts

1. **Mots tirés des fiches calculés à la volée**, pas copiés dans `frenchDictionary` : un combattant renommé ou supprimé ne laisse aucun mot périmé. La table ne contient que les ajouts du CM.
2. **Accords limités à un lexique** (noms masculins, féminins, adjectifs courants du MMA) : sans analyse morphologique complète, une règle d'accord ne se prononce que sur des mots qu'elle connaît. Moins de détections, pas de faux positifs.
3. **LanguageTool et relecture IA toujours « À vérifier »** : leurs alertes ne sont jamais appliquées par « Tout corriger ».
4. **Correction automatique des sorties IA seulement.** Le moteur natif est vérifié en amont par le test de propriété : une faute native est un bug à corriger dans le modèle, pas à masquer.
5. **« Ignorer cette règle » ouvert à tous** depuis l'éditeur (geste du quotidien), journalisé ; seul l'administrateur réactive ou coupe une règle dans le Référentiel.
6. **Règles maison modifiables par tous** : ce sont des préférences d'écriture (heures, apostrophe, nombres), pas des règles éditoriales.
7. **Apostrophe droite par défaut**, comme le permet la spec pour Instagram ; l'apostrophe typographique est un réglage.
8. **Tirets cadratins et tirets de dialogue** remplacés par une virgule ou deux-points selon le contexte (charte maison), le tiret de dialogue en début de ligne est supprimé.
9. **Typographie en sévérité `warning`**, corrigée automatiquement par « Tout corriger » : une espace fine manquante ne bloque pas une validation.
10. **« R1 » toléré en LIVE**, refusé en DAILY au profit de « 1er round ». Nombres en lettres : option (`Nombres : Lettres`), chiffres par défaut.
11. **Badge placé en tête de l'éditeur** de chaque variante, juste au-dessus du texte, plutôt que dans l'en-tête de la carte : il suit le texte qu'il évalue, y compris dans les déclinaisons.
12. **Consigne de campagne** : l'écran arrive en V2-4, il utilisera `FrenchTextField`.
13. **Entraînement** : exercices construits à partir des exemples des règles et des erreurs passées du CM (extrait fautif et correction du journal). Aucun exercice externe.
14. **Tendance des points faibles** : 30 derniers jours contre les 30 précédents.
15. **Règle du jour** : la typographie en est exclue (peu parlante en carte) ; la graine est la date UTC.
16. **Correctif V1** : un clic sur « Valider » juste après la frappe validait l'ancienne révision (le texte en cours était vidé au `blur`, avant la fin de l'enregistrement). Le texte en cours reste désormais la référence jusqu'à la fin de l'enregistrement.
17. **Correctif V2-1** : `Button` en `asChild` passait deux enfants au `Slot` Radix (indicateur de chargement nul + lien) et cassait le rendu.
18. **Tests V1 adaptés** (les 15 scénarios n'ont pas changé) : `ai/routes` accepte l'espace fine ou l'insécable avant « ! » ; `phase7-shell` compte 3 entrées désactivées au lieu de 4 ; `shell.test` (navigation et palette) inclut l'Atelier Français.

### Fichiers créés ou modifiés

- Créés : `lib/french/*` (moteur, règles, contexte, dictionnaire, journal, statistiques, entraînement, couches distantes), `app/api/french/check/route.ts`, `app/(workspace)/french/{page,[section]/page}.tsx`, `components/french/*` (champ, alertes, badge, fiche de règle, écrans, dictionnaire, réglages, règle du jour), `hooks/{useFrenchCheck,useFrenchContext,useFrenchEditor,useIssueActions}.ts`, `tests/unit/french/*`, `tests/fixtures/french-corpus.ts`, `tests/e2e/v2-phase2-french.spec.ts`.
- Modifiés : `types/domain.ts` (`settings.french`), `lib/database/{repository,snapshot,dexie-repository}.ts` (méta `frenchProgress`), `lib/ai/post-process.ts`, `lib/generation/ai-client.ts`, `lib/shell/navigation.ts`, `components/editor/{VariantEditor,VariantCard,VariantActions,DeclinePanel}.tsx`, `components/library/WordingForm.tsx`, `components/dashboard/DashboardPage.tsx`, `components/ui/button.tsx`, `app/globals.css`, `playwright.config.ts`, `.env.example`, `README.md`, `CLAUDE.md`, tests listés au point 18.

## Phase V2-1 : Design system iOS et mode jour / nuit (terminée le 26/11/2026)

### Livré

- **Thèmes** Jour, Nuit, Automatique (défaut) : `data-theme` posé avant l'affichage par le script d'en-tête, tenu à jour par `next-themes` ; `theme-color` et `color-scheme` suivent. Bouton soleil / lune dans la barre de navigation, contrôle segmenté dans Paramètres > Préférences > Apparence. L'aperçu des réseaux a son propre interrupteur clair / sombre.
- **Tokens** (`app/globals.css`) : tableau 5.2 pour les deux thèmes, accent par mode (`--accent`, `--accent-text`, `--accent-fill`). Les noms V1 (`bg-card`, `text-muted-foreground`…) pointent sur les tokens V2 : tous les écrans V1 ont basculé d'un coup. Échelle typographique iOS (`text-large-title` à `text-caption`), rayons 10 / 12 / 16 / 20, coins `squircle` en amélioration progressive, séparateurs de 0,5 px, ombre réservée aux éléments flottants.
- **Police** : pile système, Inter servie depuis le projet (`app/fonts`, licence OFL) ; Geist retirée.
- **Composants** (`components/ui/`) : bouton iOS (plein, gris, teinté, simple, destructif ; 44 px au doigt), champs 17 px sur mobile, `Dialog` en feuille vaul sur mobile et dialogue de 560 px ailleurs, `Sheet` à deux crans, `ActionSheet`, alerte, `ContextMenu` (clic droit, appui long de 500 ms), `SwipeActions`, `Segmented` (segment qui glisse), `Switch` 51 × 31, `Stepper`, `Picker`, `TimeField`, `SearchField`, `Chip`, `Skeleton`, `EmptyState`, `Fab`, `GroupedSection` / `Cell`, `FormGroup` / `SwitchRow`, bannières en haut (remplacent les toasts).
- **Shell** : barre de navigation translucide (petit titre centré quand le grand titre a défilé, retour « ‹ Parent », deux actions au plus, menu « ⋯ » sur mobile), tab bar sous 768 px (Accueil, Studio, Calendrier, Idées, Plus ; masquée pendant la saisie ; l'onglet actif remonte en haut), sidebar iPadOS dès 1 024 px (sections repliables, masquable, état mémorisé ; en surimpression entre 768 et 1 023 px). Écrans Plus et Paramètres en listes groupées. Transitions de page à ressort, fondu de 100 ms si le mouvement est réduit, retour par glissement depuis le bord gauche dans l'application installée.
- **Écrans V1** : grands titres sur toutes les pages ; Accueil (cartes de mode, FAB) ; Studio en contrôle segmenté sur mobile, bouton Générer de 52 px collé au-dessus de la tab bar, trois colonnes en surfaces arrondies sur fond groupé ; Bibliothèque (glissement : Dupliquer, Supprimer ; FAB) ; Historique en cellules sur mobile (glissement : Rouvrir) ; Préférences en groupes (Apparence, Installer sur l'écran d'accueil, Utiliser l'app sur iPhone) ; toutes les suppressions en ActionSheet ; pilules de catégorie de 44 px.
- **PWA** : `app/manifest.ts`, icônes 192, 512, masquable et `apple-touch-icon` 180 (`public/icons`), `viewport-fit=cover`, zones sûres sur barre, tab bar, feuilles et FAB, service worker écrit à la main (`public/sw.js`, production seulement : interface en cache, jamais `/api/*`, clic sur notification).
- Scripts `npm run screenshots` (captures de revue) et `npm run check:pwa` (installabilité et démarrage hors ligne sur un build de production). Section « Interface : thèmes, iPhone, application installable » dans le README (contraintes réelles de la section 3.4).

### Validation

- `npm run typecheck`, `npm run lint`, `npm run format:check` : sans erreur. `npm run check:bundle` : conforme.
- `npm run test` : 595 tests au vert, dont le test de contraste (paires texte / fond des deux thèmes, carrés d'icône).
- `npm run test:e2e` : 60 tests au vert, dont les 15 scénarios V1, inchangés dans cette phase.
- **Captures** : `tests/screenshots/` (32 fichiers) : Accueil, Studio, Bibliothèque, Paramètres, en 390 × 844 (densité 2) et 1 440 × 900, thèmes Jour et Nuit, modes LIVE et DAILY.
- **Contraste** : test automatisé au vert (4,5:1 pour le texte, 3:1 pour les icônes).
- **Aucun flash** : `v2-phase1-theme.spec.ts` relève `data-theme` au moment où `<body>` est inséré, avant tout affichage, sur trois écrans.
- **LIVE KO sur mobile** : 5 interactions en 390 × 844 (toucher la catégorie, saisir, flèche « suivant » du clavier, saisir, toucher Générer ; `v2-phase1-shell.spec.ts`).
- **Lighthouse 12** (build de production) : accessibilité 100 sur Accueil, Studio, Bibliothèque, Paramètres, Préférences, Plus, Historique et ADN éditorial, en mobile et en desktop. Installabilité : aucune erreur selon Chromium, service worker actif, démarrage hors ligne vérifié (`npm run check:pwa`).

### Décisions et écarts

1. **Contraste avant tableau 5.2.** Le cahier des charges impose un test AA que plusieurs de ses propres valeurs ne passent pas. Ajustés : `--label-2` jour à 0,78 d'opacité (0,60 donne 3,4:1 sur blanc) ; textes d'état jour plus sombres (`--success-text` #1C6F30, `--warning-text` #B83000, `--danger-text` #C70014, `--daily-text` #A84D07) pour tenir aussi sur les bandeaux teintés ; `--danger-text` nuit #FF6961. Les valeurs du tableau restent pour les aplats et les icônes.
2. **Libellé blanc sur l'accent.** Blanc sur #D97706 (3,2:1), #F59E0B (2,2:1) et #F43F5E (3,7:1) échoue l'AA. Les boutons pleins utilisent `--accent-fill` : #E11D48 en LIVE et #B45309 en DAILY, dans les deux thèmes, toujours avec un libellé blanc. Même logique pour les boutons destructifs (#D70015).
3. **Points de rupture.** Tab bar sous 768 px, sidebar dès 1 024 px, comme demandé. Entre les deux (iPad en portrait), rien n'était prévu : la sidebar s'ouvre par-dessus le contenu depuis la barre de navigation. Les tailles « desktop » de la typographie s'appliquent dès 1 024 px.
4. **Écrans pas encore livrés.** Calendrier et Idées (tab bar, sidebar), Atelier Français et Campagnes (Plus, sidebar) sont visibles, désactivés, annoncés « Bientôt disponible », hors tabulation. Les captures du Calendrier viendront avec la phase V2-3.
5. **Échelle V1 conservée** (`text-13`, `text-xs`…) dans le corps des écrans existants, pour ne pas casser les hauteurs fixes des listes virtualisées. Titres, cellules, formulaires et nouveaux composants passent à l'échelle iOS. Garde-fou global : 16 px minimum dans les champs sur écran tactile ou étroit.
6. **Thème mémorisé par appareil** (localStorage), hors réglages et sauvegardes, comme le réglage d'apparence d'iOS. L'interrupteur de l'aperçu suit la même règle.
7. **Sélecteur de mode** : fondu de couleur de 200 ms (section 5.6) plutôt qu'un segment qui glisse. Le fond coloré reste sur le bouton actif : le contraste du libellé est mesurable à tout instant. Les autres contrôles segmentés glissent.
8. **Retour par glissement** depuis le bord gauche : seulement dans l'application installée. Dans Safari, le navigateur fournit déjà ce geste ; le doubler ferait reculer de deux écrans.
9. **Bouton Générer collé en bas** sur mobile dans les deux modes (la spec le demande en LIVE) : un seul comportement, plus prévisible.
10. **Feuilles** : deux crans (moyen, grand) pour les fiches de consultation, un seul cran (grand) pour les formulaires, qui ont besoin de la hauteur.
11. **Historique sur mobile** : cellules avec glissement « Rouvrir ». Les générations n'ont pas de suppression en V1 : pas d'action destructive à révéler. Le tableau reste au-delà de 768 px.
12. **Icônes de l'application** : hexagone de la marque, générées en PNG et versionnées. Le logo chargé dans Préférences vit dans IndexedDB et ne peut pas servir d'icône d'installation.
13. **Service worker en production seulement** : en développement, un cache de l'interface masquerait les modifications. Navigation : réseau d'abord, cache ensuite, puis `/` (l'interface lit ses données dans IndexedDB).
14. **Lighthouse 12 n'a plus de catégorie PWA.** L'installabilité est vérifiée par Chromium lui-même (`Page.getInstallabilityErrors`) dans `npm run check:pwa`.
15. **Captures** : densité 2 pour l'iPhone (rendu réel du téléphone), 1 pour le desktop (poids des fichiers). Script séparé de la suite e2e pour ne pas réécrire les images à chaque lancement.
16. **Accueil** : grand titre « Accueil », la phrase de bienvenue devient le sous-titre ; l'entrée « Dashboard » de la sidebar devient « Accueil ». Le bouton NOUVEAU WORDING laisse la place au FAB sur mobile.
17. **Couleurs de l'aperçu** : variables par thème simulé (`[data-preview-theme]`), approchées des applications et ajustées pour rester lisibles.
18. **Correctif** : le focus vers le premier champ après le choix d'une catégorie passait par `requestAnimationFrame` ; une frappe immédiate pouvait perdre ses premiers caractères (visible dans un scénario e2e). Le rendu est désormais synchrone (`flushSync`).
19. **Tests V1 adaptés au nouveau design** (les 15 scénarios n'ont pas changé) : `phase0-theme` remplacé par `v2-phase1-theme` (le thème OCTOGON DARK est supprimé par la spec) ; `phase7-shell` réécrit pour la sidebar iPadOS (ordre de tabulation, barre masquable) ; deux assertions de `phase11-data` (titre « Accueil », profil actif dans la sidebar) ; libellés de navigation et tokens dans les tests unitaires.

### Fichiers créés ou modifiés

- Créés : `components/ui/{action-sheet,chip,context-menu,empty-state,fab,form-group,grouped-list,picker,search-field,skeleton,stepper,swipe-actions,switch}.tsx`, `components/layout/{NavigationBar,TabBar,MoreMenu,StatusFooter,ScreenTitle,ThemeToggle,PageTransition}.tsx`, `components/theme/{ThemeProvider,ServiceWorker}.tsx`, `components/more/MorePage.tsx`, `components/settings/{SettingsIndex,preferences/AppearanceGroup,preferences/IphoneGroup}.tsx`, `components/preview/usePreviewTheme.ts`, `hooks/{useMedia,useMounted,useShellGestures}.ts`, `lib/design/{theme,contrast,icon-colors}.ts`, `app/manifest.ts`, `app/(workspace)/{plus,settings}/page.tsx`, `app/fonts/*`, `public/sw.js`, `public/icons/*`, `scripts/check-pwa.mjs`, `playwright.screenshots.config.ts`, `tests/screenshots/*`, `tests/unit/design/*`, `tests/e2e/v2-phase1-{theme,shell}.spec.ts`.
- Supprimés : `components/layout/{Header,MobileNav}.tsx`, `tests/e2e/phase0-theme.spec.ts`.
- Modifiés : `app/{globals.css,layout.tsx}`, `next.config.ts`, `components/ui/*` (bouton, champs, dialogue, feuille, alerte, contrôle segmenté, onglets, bannières), shell, Studio, aperçu, Accueil, Bibliothèque, Historique, Préférences, en-têtes de toutes les pages, `lib/shell/{navigation,shortcuts}.ts`, `lib/utils.ts`, `stores/ui.store.ts`, `README.md`, `CLAUDE.md`, tests listés au point 19.

## Phase V2-0 : Audit, migration, socle (terminée le 26/11/2026)

### Audit de la V1

**État de départ.** Suite V1 complète lancée avant toute modification : typecheck et lint propres, 437 tests unitaires et 51 tests e2e au vert (dont les 15 scénarios de recette et l'annexe B). Aucun test rouge à corriger.

**Écarts entre `PROMPT.md` et le code réel.** Tous sont justifiés dans les sections « Décisions et écarts » de chaque phase V1. Ceux qui comptent pour la V2 :

| Domaine   | Écart V1                                                                                                                                                    | Phase   | Effet sur la V2                                                                         |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- | --------------------------------------------------------------------------------------- |
| Base      | Aucun index IndexedDB sur un booléen (`isDemo`, `isReference`, `active`) : filtre en mémoire                                                                | 1       | Même règle pour `enabled` (`frenchRules`, `newsSources`)                                |
| Base      | Méta exportées en objet, jamais de champ `key` ; champs interdits refusés (422), pas filtrés                                                                | 1       | Aucun champ V2 ne s'appelle `key`, `token` ou `secret`                                  |
| Base      | Images en base64 dans `blobs` ; sauvegarde horodatée au plus toutes les 5 min                                                                               | 1       | Inchangé                                                                                |
| Base      | Ajouts aux schémas : `Signature.requiresConfirmedSchedule`, `EditorialRule.description/flags/values`, `family` des catégories LIVE, `ctas.top[].categoryId` | 1, 3, 4 | Inchangé                                                                                |
| Base      | Brouillon du Studio dans localStorage (store Zustand persistant)                                                                                            | 8       | Le Studio pré-rempli par le calendrier passera par ce brouillon                         |
| Interface | shadcn/ui copié à la main ; `accent` = couleur du mode, survol `--subtle`                                                                                   | 0       | Refonte complète des tokens en V2-1                                                     |
| Interface | Polices Geist embarquées (paquet `geist`)                                                                                                                   | 0       | Remplacées par la pile système en V2-1 (règle 1.2)                                      |
| Interface | Sélecteur de mode écrit à la main (motif ARIA radio) ; indicateur de dev Next désactivé                                                                     | 7, 8    | Inchangé                                                                                |
| Interface | Dashboard servi sur `/` ; section de Paramètres inconnue = 404                                                                                              | 6, 11   | Inchangé                                                                                |
| Interface | Glisser-déposer natif HTML pour la fight card ; listes virtualisées à la main                                                                               | 9, 10   | `@dnd-kit/core` réservé au calendrier ; la fight card reste telle quelle                |
| Moteurs   | Espace insécable U+00A0 (et non U+202F) avant `! ? ; :` dans le linter                                                                                      | 2       | L'Atelier Français (V2-2) gère U+202F avec le réglage « Compatibilité réseaux sociaux » |
| Moteurs   | Ordre du post-traitement : adaptation plateforme avant le Fact Guard                                                                                        | 5       | L'Atelier Français s'insère avant l'affichage, après ce post-traitement                 |
| Moteurs   | Formulations sans accord de genre ; liste de formules d'IA complétée                                                                                        | 2, 5    | Liste mutualisée avec l'Atelier Français (V2-2)                                         |
| IA        | Effort `medium` (génération) et `low` (retouches) ; pas de modèle OpenAI par défaut ; refus du modèle = bascule native                                      | 6       | Mêmes réglages pour les routes IA V2                                                    |
| IA        | Test de connexion par lecture de la fiche du modèle ; libellé d'erreur « clé refusée par le fournisseur (401) »                                             | 6, 12   | Inchangé                                                                                |
| Données   | CSV sans exemples fictifs ; Excel sans images ; réinitialisation suivie d'un rechargement                                                                   | 11      | Feuilles Excel ajoutées pour les tables V2                                              |
| Profils   | Contrôle de rôle local (tout profil peut activer un autre profil)                                                                                           | 11      | Interrupteurs admin de l'Atelier Français soumis à la même règle                        |

**Fonctions désactivées.** Aucune entrée « Bientôt disponible » ne reste : tous les écrans de la navigation sont `available: true`. Le mécanisme (`COMING_SOON`, `lib/shell/navigation.ts`) est conservé pour les écrans V2 non livrés. Les désactivations conditionnelles (19 cas, toujours pour une raison affichée) sont listées dans l'audit des boutons de la Phase 12, plus bas. Non implémenté par choix du cahier des charges V1 : la synchro Supabase (documentée dans `lib/database/supabase.README.md`), toute publication sur les réseaux, toute lecture de compte Instagram.

### Livré

- **Dépendances de la section 3.1** : `next-themes`, `vaul`, `motion`, `date-fns`, `date-fns-tz`, `rrule`, `ics`, `@dnd-kit/core`, `rss-parser`.
- **Schémas Zod V2** (`types/v2.ts`) : `CalendarItem`, `Reminder` (7.1), `Campaign`, `Storyline`, `CampaignStep` (8.1), `Suggestion` et ses 12 types (9.1, 9.2), `FrenchRuleState`, `FrenchDictionaryEntry`, `FrenchIssueRecord` (6.2, 6.3), `NewsSource`, `NewsItem` (9.4), `Engagement` (9.3), `BriefDraft`.
- **Jalons d'événement** (`types/domain.ts`) : `HexEvent.milestones` (`weigh_in`, `press_conference`, `open_workout`, `media_day`, date facultative, `confirmed`), vide par défaut.
- **Base Dexie v2** (`lib/database/db.ts`) : `DEXIE_SCHEMA_V2` reprend les tables V1 à l'identique et ajoute dix tables. L'`upgrade` ajoute `milestones: []` aux événements et passe `schemaVersion` à 2 dans `meta`. Aucune autre donnée V1 n'est touchée.
- **Instantanés v2** : `TABLE_NAMES` et `SnapshotTablesSchema` couvrent les 21 tables ; `CURRENT_SCHEMA_VERSION = 2` ; `MIGRATIONS[1]` convertit un export v1 (tables V2 vides, jalons vides).
- **`DataRepository`** : un store validé par Zod pour chaque nouvelle table, avec sa recherche texte. Export, import (fusion et remplacement), sauvegarde avant remplacement et synchro fichier couvrent les nouvelles tables sans code dédié : ils itèrent sur `TABLE_NAMES`. La route de restauration migre un fichier local écrit par la V1.
- **Export Excel et aperçus d'import** : une feuille et un libellé par nouvelle table. Dans l'aperçu d'un import ou d'une restauration, les tables V2 vides sont masquées.
- **`CLAUDE.md`** : règles de la section 1 (Projet Voltaire, interface iOS, calendrier, suggestions et campagnes), sécurité des nouvelles routes, repères pour ajouter une table.

### Validation

- `npm run typecheck`, `npm run lint`, `npm run format:check` : sans erreur.
- `npm run test` : 460 tests au vert (23 de plus qu'en V1).
- `npm run test:e2e` : 53 tests au vert, dont les 15 scénarios V1 et les 2 nouveaux tests de migration.
- **Une base V1 remplie migre en v2 sans perte** : `tests/unit/database/migration-v2.test.ts` crée une base Dexie version 1 avec les données d'un vrai export V1, la rouvre avec le code V2 et compare chaque table, ligne par ligne. Même contrôle dans Chromium (`tests/e2e/v2-phase0-migration.spec.ts`) : base V1 écrite avec Dexie dans le navigateur, puis ouverture de l'application et export.
- **Export v2 puis import v2 identiques** : toutes les tables remplies (une entité par table V2), export, JSON, import par remplacement, nouvel export : égalité stricte.
- **Import d'un export v1 réussi** : en remplacement et en fusion (tests unitaires), depuis l'écran Gestion des données (e2e), et depuis le fichier local (route de restauration).

### Décisions et écarts

1. **Vrai export V1 comme fixture.** `tests/fixtures/snapshot-v1.json` a été produit par le code du commit `phase-12` (seed complet, une entité par table, réglages modifiés). Il est figé et exclu de Prettier : le régénérer avec le code V2 ferait perdre la garantie.
2. **Index de `calendarItems`** : `*platforms` (index multi-valeurs) au lieu de `platform`, puisque le champ est une liste (`platforms: Platform[]` en 7.1).
3. **Pas d'index sur `enabled`** (`frenchRules`, `newsSources`) : IndexedDB n'indexe pas les booléens (même règle qu'en V1, Phase 1). Filtrage en mémoire.
4. **`frenchRules` ne stocke que l'état** (id, famille, niveau, activation, date). La détection, l'explication et les exemples vivent dans le code (`lib/french/rules`, V2-2) : une fonction ne se sérialise pas dans IndexedDB ni dans un export.
5. **Journal `frenchIssues`** : `FrenchIssueRecord` (règle, couche, sévérité, confiance, auteur du texte, extrait, correction, suite donnée). `author` permet d'exclure les sorties des moteurs des statistiques « Mes points faibles » (6.5). Le type `FrenchIssue` à positions, renvoyé par le correcteur, sera défini en V2-2.
6. **Consigne « sections 7.1, 8.1, 9.1, 10.1, 11.1 »** : 10.1 et 11.1 ne définissent pas de types. Interprétation retenue : tous les types des tables de la section 3.2, y compris l'Atelier Français (6.2, 6.3), l'engagement (9.3) et l'actualité (9.4).
7. **Champs ajoutés aux modèles** : `CampaignStep.proposedBy` (`native` ou `ai`, pour distinguer l'enrichissement de 8.7), `Suggestion.dismissReason` (motif de rejet), `SuggestionSource.url` (lien externe, règle 1.4), `NewsItem.matchedEventIds` (correspondance sur le nom d'un événement, 9.4), `NewsSource.lastFetchedAt/lastError` (état affiché dans les réglages), `Engagement.origin` (`manual` ou `csv`).
8. **Règles imposées par le schéma** : un `CalendarItem` « À confirmer » refuse une date (règle 1.4) ; une `Suggestion` exige au moins une source ; `suggestedTime` n'accepte que `HH:mm`.
9. **`BriefDraft` sans valeurs par défaut** : `BriefSchema.partial()` aurait réintroduit `fields: {}` et `hashtagIds: []` (Zod 4 applique les défauts sous `optional`). Un brouillon garde ainsi exactement ce qui a été rempli.
10. **Scénario V1 n° 11 ajusté** : il vérifiait `schemaVersion === 1` en dur. La valeur attendue est désormais 2 ; le parcours testé ne change pas. Les fiches événement injectées par les e2e portent `milestones: []`.
11. **Version de schéma et onglets ouverts** : un onglet resté sur la V1 qui envoie un instantané v1 à la route de synchro reçoit un 409 (« Rechargez la page »), comme une page plus récente. Comportement V1 conservé, désormais testé dans les deux sens.

### Fichiers créés ou modifiés

- Créés : `PROMPT_V2.md`, `types/v2.ts`, `tests/fixtures/snapshot-v1.json`, `tests/unit/database/migration-v2.test.ts`, `tests/e2e/v2-phase0-migration.spec.ts`.
- Modifiés : `types/domain.ts`, `lib/database/{db,snapshot,migrations,repository,dexie-repository}.ts`, `lib/data/{excel-export,import-json,maintenance}.ts`, `components/settings/data/CountsTable.tsx`, `package.json`, `package-lock.json`, `.prettierignore`, `CLAUDE.md`, tests existants (fixtures, base, données, événements).

---

# V1

| Phase | Intitulé                                        | Statut   |
| ----- | ----------------------------------------------- | -------- |
| 0     | Setup du projet                                 | Terminée |
| 1     | Schéma de données, persistance, exemples        | Terminée |
| 2     | Catégories, règles éditoriales, linter          | Terminée |
| 3     | Intelligence éditoriale (Brand Voice Extractor) | Terminée |
| 4     | Recherche des références                        | Terminée |
| 5     | Moteur natif                                    | Terminée |
| 6     | Moteur IA (Anthropic / OpenAI)                  | Terminée |
| 7     | Shell de l'application                          | Terminée |
| 8     | Social Studio                                   | Terminée |
| 9     | Bibliothèque                                    | Terminée |
| 10    | Combattants, événements, hashtags, signatures   | Terminée |
| 11    | Historique, dashboard, paramètres, données      | Terminée |
| 12    | Tests, QA, README                               | Terminée |

**Toutes les phases sont terminées.** Définition du « terminé » (annexe B) vérifiée par `tests/e2e/annexe-b-termine.spec.ts`.

---

## Phase 12 : Tests, QA et README (terminée le 24/11/2026)

### Livré

- **Tests unitaires obligatoires (17.1)**, tous présents :

  | Exigence                                | Fichier                                                   |
  | --------------------------------------- | --------------------------------------------------------- |
  | Linter éditorial                        | `tests/unit/editorial/linter.test.ts`                     |
  | Troncature Instagram                    | `tests/unit/platforms/truncation.test.ts`                 |
  | Compteur X                              | `tests/unit/platforms/counters.test.ts`                   |
  | Séparateur `===`, classifieur, doublons | `tests/unit/import/import.test.ts`                        |
  | Extracteur de style                     | `tests/unit/editorial/style-extractor.test.ts`            |
  | Recherche des références                | `tests/unit/retrieval/{retriever,service}.test.ts`        |
  | Moteur natif : structures, invention    | `tests/unit/generation/native-engine.test.ts`             |
  | Moteur natif : anti-répétition          | `tests/unit/generation/anti-repetition.test.ts` (nouveau) |
  | Fact Guard, anti-copie, signatures      | `tests/unit/generation/fact-guard.test.ts`                |
  | Aller-retour export / import            | `tests/unit/database/snapshot.test.ts`                    |
  | Masquage des clés dans les journaux     | `tests/unit/ai/keys-prompts.test.ts`                      |

- **15 scénarios de recette (17.2)**, un fichier par scénario dans `tests/e2e/scenarios/` (`npm run test:scenarios`) : KO avec Session Live (5 interactions, moins de 30 s), décision partagée, nouveau champion (« la ceinture d'HEXAGONE MMA »), annonce de combat depuis une fiche événement, passage TV, import de 20 posts avec 2 doublons, recherche d'un ancien wording, références utilisées (même mode, ni démo ni publication écartée), révisions et retour arrière, copie et bibliothèque, export puis réimport JSON, parcours mobile par onglets, persistance (brief, génération, Session Live, fichier local), contraintes éditoriales (« de HEXAGONE MMA » corrigé, Samba Sima, aucune date inventée), sécurité (bundle, export, repli natif sans clé). Étapes partagées dans `steps.ts`.
- **Annexe B** (`tests/e2e/annexe-b-termine.spec.ts`) : 50 anciens posts collés, analysés séparément (25 LIVE, 25 DAILY), profils validés, KO généré à partir des références LIVE sans recopier une seule ligne, puis travail entier retrouvé dans un nouveau navigateur depuis `data/hexagone-studio.json`.
- **Accessibilité** : Lighthouse sur le build de production, catégorie accessibilité. Studio 100, Bibliothèque 100 ; Dashboard, Historique, Combattants, Événements, Hashtags, ADN éditorial, Publications validées et les quatre pages de Paramètres : 100. Corrections faites pour y arriver : titre de colonne gardé pour les lecteurs d'écran sur mobile (ordre des titres), profil du header annoncé par un texte masqué au lieu d'un `aria-label` sur un `span`, contraste du bouton destructif (rouge plus sombre), du badge LIVE et des titres LIVE / DAILY du dashboard.
- **README** réécrit selon 17.4 : installation, lancement, écrans, structure, base locale, sauvegarde et restauration, imports, moteur natif et ses limites, clés API, ajout d'un fournisseur IA, ajout d'une catégorie ou d'un modèle, recherche des références, Supabase et pgvector, tests, raccourcis.
- Nettoyage : dossier vide `lib/export/` retiré (les exports vivent dans `lib/data/`), commentaires d'index mis à jour, script `test:scenarios`.

### Validation

- `typecheck`, `lint`, `format:check`, `check:bundle` : OK. `npm run build` : aucun avertissement.
- `npm run test` : 437 tests (38 fichiers).
- `npm run test:e2e` : 51 scénarios OK (35 par phase, 15 de recette, 1 pour l'annexe B). Les 15 scénarios de recette passent deux fois de suite.

### Audit des boutons (17.3)

Aucun bouton décoratif, aucune mention « Bientôt disponible » restante. Les éléments ci-dessous peuvent être désactivés, toujours pour une raison fonctionnelle, affichée ou évidente :

| Élément                                                     | Désactivé quand                                                   |
| ----------------------------------------------------------- | ----------------------------------------------------------------- |
| Studio : GÉNÉRER LES WORDINGS                               | aucune catégorie choisie, ou données pas encore prêtes            |
| Studio : édition et retouches d'une variante                | génération validée ou publiée (« Retirer la validation » rouvre)  |
| Studio : consigne particulière                              | moteur natif (message : il faut un fournisseur IA)                |
| Studio : retouches, déclinaison                             | une action est déjà en cours sur la variante                      |
| Studio : version affichée dans la frise des versions        | c'est la version courante                                         |
| Aperçu Instagram : « … plus »                               | option « partie visible avant PLUS » active                       |
| ADN éditorial : modifier les règles, valider un profil      | profil actif non administrateur, ou profil calculé avec les démos |
| IA : Tester la connexion                                    | aucune clé (ni `.env.local` ni clé de session)                    |
| Événements : Démarrer la Session Live                       | une Session Live est déjà en cours                                |
| Bibliothèque : Enregistrer la fiche                         | doublon exact d'une publication existante                         |
| Bibliothèque : Référence de style                           | exemple fictif (jamais référence)                                 |
| Import : Vérifier, Continuer, Importer N publications       | rien à importer, ou colonne texte non choisie                     |
| Import : case « Importer », Scinder, Fusionner              | doublon exact dans le lot, texte sans ligne vide, dernière ligne  |
| Import : actions groupées                                   | aucune ligne cochée                                               |
| Données : Supprimer les exemples fictifs                    | aucun exemple fictif                                              |
| Données : dernière confirmation de la réinitialisation      | « RÉINITIALISER » pas encore recopié                              |
| Utilisateurs : Supprimer                                    | profil actif                                                      |
| Listes ordonnées : Monter, Descendre ; pagination           | premier ou dernier élément, première ou dernière page             |
| Ajouter (options, valeurs), filtre Tag, aperçu de signature | champ vide, aucun tag, aucun événement                            |

### Décisions et écarts

1. **Scénarios de recette en plus des tests par phase** : les tests de chaque phase restent (ils couvrent des critères plus fins) ; les 15 scénarios demandés ont chacun leur fichier.
2. **Lighthouse** n'est pas une dépendance du projet : il a été lancé ponctuellement sur `npm run build` + `npm run start`, Chromium préinstallé, sauvegarde fichier coupée (sinon un nouveau profil de navigateur reçoit la proposition de restauration).
3. **Messages d'erreur IA** : le libellé réel est « clé refusée par le fournisseur (401) », dans le message de bascule ou le test de connexion, plutôt que la formulation d'exemple du cahier des charges.

### Fichiers créés ou modifiés

`tests/e2e/scenarios/{steps.ts,01…15-*.spec.ts}`, `tests/e2e/annexe-b-termine.spec.ts`, `tests/unit/generation/anti-repetition.test.ts`, `components/studio/StudioLayout.tsx`, `components/layout/UserBadge.tsx`, `components/ui/{button,badge}.tsx`, `components/dashboard/DashboardPage.tsx`, index de `components/{preview,studio,forms}` et `stores`, `lib/export/` (supprimé), `package.json` (`test:scenarios`), `README.md`, `CLAUDE.md`.

---

## Phase 11 : Historique, dashboard, paramètres, données (terminée le 24/11/2026)

### Livré

- **Dashboard** (`/`, `components/dashboard/`, `lib/dashboard/stats.ts`) : « Bienvenue dans votre Social Studio. », bouton **NOUVEAU WORDING** (Studio dans le dernier mode), raccourcis LIVE SHOW (rouge) et DAILY & MEDIA (or), cinq dernières générations avec leur statut, cinq derniers wordings, références réelles et fictives, répartition LIVE / DAILY sur une seule barre, Session Live, état du moteur IA et de la sauvegarde. Aucun graphique décoratif.
- **Historique** (`/history`, `components/history/`, `lib/history/history.ts`) : tableau date, mode, catégorie, plateforme, moteur, statut, extrait du texte final ; filtres par statut et mode ; 50 lignes par page. Détail : brief initial, trois variantes avec toutes leurs révisions et leur origine (moteur ou CM), différence entre texte initial et final, références utilisées. Actions : rouvrir dans le Studio, enregistrer dans la bibliothèque (fiche complète), valider, retirer la validation, marquer comme publié.
- **Quatre statuts distincts** (`GenerationStatusBadge`) : Brouillon (pointillés), En cours de modification (orange), Validé (vert), Publié (vert plein), chacun avec son icône.
- **Publications validées** (`/validated`) : générations validées ou publiées pas encore versées dans la bibliothèque, bouton « Ajouter comme référence ». Rien n'entre automatiquement dans le corpus de style.
- **Préférences** (`/settings/preferences`) : logo (512 Ko au plus, stocké en base, affiché dans le header et l'aperçu), nom de compte, coupures Instagram et Facebook, options rapides (rounds, méthodes, diffuseurs) éditables et réordonnables, ordre des variantes, raccourci de copie, espaces insécables, poids de la recherche (section avancée, avec retour aux valeurs par défaut).
- **Gestion des données** (`/settings/data`, `lib/data/`) : export JSON intégral, CSV de la bibliothèque (BOM UTF-8, réimportable), Excel (une feuille par table) ; import JSON avec aperçu des volumes, « Fusionner » par défaut ou « Remplacer » (double confirmation, sauvegarde automatique) ; restauration depuis le fichier local ou `data/backups/` ; suppression des exemples fictifs ; réinitialisation (triple confirmation dont la saisie de « RÉINITIALISER », export téléchargé automatiquement avant).
- **Utilisateurs** (`/settings/users`, `lib/users/users.ts`) : profils locaux (nom, rôle CM ou administrateur), profil actif, mention « Contrôle de rôle local, sans authentification. » Il reste toujours au moins un administrateur ; le profil actif ne peut pas être supprimé.
- **Micro-interactions** : notifications avec action « Réessayer » (génération, retouche, déclinaison, export, import) ; squelettes de chargement sur les nouvelles listes. Transition de couleur de 150 ms et respect de `prefers-reduced-motion` déjà en place depuis la Phase 0.
- **Navigation complète** : toutes les entrées sont actives, plus aucune mention « Bientôt disponible ».

### Validation

- `typecheck`, `lint`, `format:check`, `build`, `check:bundle` : OK.
- `npm run test` : 434 tests (37 fichiers), dont 9 nouveaux : statuts, texte initial et final, filtres, publications en attente ; statistiques du dashboard ; CSV (BOM, accents, emojis, réimport sans correspondance, démos exclues) ; JSON (relecture, champ interdit refusé, fichier étranger refusé) ; Excel (une feuille par table, images non recopiées) ; suppression des démos ; réinitialisation (sauvegarde d'abord, état initial ensuite) ; préférences ; profils.
- `npm run test:e2e` : 35 scénarios OK, dont 4 nouveaux :
  - **export JSON → réinitialisation → import JSON : données identiques** (tables triées et réglages comparés entre les deux exports) ;
  - **export CSV : BOM UTF-8 (EF BB BF), accents et emojis corrects**, exemples fictifs exclus ; Excel valide ; suppression des exemples fictifs ;
  - historique : brouillon, détail, validation, « Ajouter comme référence », dashboard à jour ;
  - profils : création, profil actif dans le header, refus de supprimer le dernier administrateur.
- Revue visuelle à 1 440 et 390 px (débordement du dashboard sur mobile corrigé).

### Décisions et écarts

1. **Sauvegarde avant remplacement** : copie dans `data/backups/` par la synchro fichier ; si elle est désactivée, un export JSON est téléchargé à la place. La réinitialisation télécharge toujours un export en plus.
2. **Réinitialisation** : retour à l'état du premier lancement (exemples fictifs, règles, profil par défaut, réglages par défaut), puis rechargement complet de la page pour repartir d'états en mémoire vides.
3. **CSV de la bibliothèque** : exemples fictifs exclus (ils ne sont pas des publications officielles), colonnes identiques à l'import pour pouvoir le réimporter tel quel.
4. **Excel** : les images ne sont pas recopiées (une cellule est limitée à 32 767 caractères) ; leur taille est indiquée.
5. **Restauration depuis le fichier local** : le fichier principal suit la base en continu, il sert surtout après un changement de navigateur. Les sauvegardes de `data/backups/` couvrent le retour en arrière.
6. **Changer le statut** depuis l'historique : les transitions du Studio (valider, retirer la validation, publier) ; un texte publié ne revient pas en arrière.
7. **Profils** : comme annoncé, le contrôle de rôle est local ; tout profil peut activer un autre profil.
8. **Dashboard** : l'entrée « Dashboard » pointe vers `/` (accueil), plutôt que vers une adresse séparée.

### Fichiers créés ou modifiés

`app/(workspace)/{page,history/page,validated/page}.tsx`, `app/(workspace)/settings/[section]/page.tsx`, `components/dashboard/{DashboardPage,DashboardBlock}.tsx`, `components/history/{HistoryPage,HistoryDetail,GenerationStatusBadge,RevisionHistory,BriefSummary}.tsx`, `components/validated/ValidatedPage.tsx`, `components/settings/preferences/{PreferencesPage,PreferencesForm,OptionListEditor,OrderList,LogoField}.tsx`, `components/settings/data/{DataPage,DataBlock,ExportPanel,ImportJsonPanel,RestorePanel,DemoPanel,ResetPanel,StepConfirm,CountsTable,download}`, `components/settings/users/{UsersPage,UserDialog}.tsx`, `components/editor/DiffDialog.tsx`, `components/layout/SyncIndicator.tsx`, `components/ui/toaster.tsx`, `lib/data/{export,excel-export,import-json,maintenance}.ts`, `lib/history/history.ts`, `lib/dashboard/stats.ts`, `lib/settings/preferences.ts`, `lib/users/users.ts`, `lib/shell/{navigation,sync-label}.ts`, `hooks/{useHistoryData,useReopenInStudio,useStudioActions}.ts`, `stores/toast.store.ts`, `tests/unit/phase11/data.test.ts`, `tests/unit/shell/shell.test.ts`, `tests/e2e/{phase11-data,phase7-shell}.spec.ts`, `README.md`, `CLAUDE.md`.

---

## Phase 10 : Combattants, événements, hashtags, signatures (terminée le 24/11/2026)

### Livré

- **Combattants** (`/fighters`, `components/fighters/`, `lib/fighters/`) : liste filtrable par nom (surnom et club compris), catégorie de poids et club ; fiche avec tous les champs du type `Fighter` ; palmarès toujours daté (« Exact au » obligatoire dès qu'un chiffre est saisi) ; historique de combats éditable en tableau (date, adversaire, résultat, méthode, événement) ; onglets « Publications associées » et « Événements » ; date de mise à jour et badge « À vérifier » au-delà de 90 jours ; création et suppression confirmée.
- **Événements** (`/events`, `components/events/`, `lib/events/`) : liste « À venir » (sans date à la fin) puis « Passés » ; fiche avec tous les champs du type `HexEvent` ; diffuseurs avec chaîne, horaire et partie diffusée ; case « Horaires confirmés » et avertissement si elle est cochée sans horaire ; liens ; fight card construite par glisser-déposer depuis la liste des combattants (vers un coin ou vers « Nouveau combat »), réordonnable par glisser-déposer ou boutons, entièrement utilisable au clavier (listes déroulantes) ; « Démarrer la Session Live pour cet événement » (passe en LIVE SHOW, modale pré-remplie).
- **Hashtags & signatures** (`/hashtags`, `components/hashtags/`, `lib/hashtags/`) : groupes créés, renommés, réordonnés, avec type, modes et état par défaut (basculable dans la liste) ; normalisation à la saisie (`#` ajouté, espaces retirés) avec aperçu « Sera enregistré : … ». Signatures : éditeur avec insertion des variables au curseur, champs requis, « uniquement si les horaires sont confirmés », modes, activation, aperçu rendu avec l'événement de la Session Live ou le prochain (modifiable). Variable inconnue refusée.
- **Studio** : choisir un événement de la base dans le brief remplit la date, la salle, la ville et le lien billetterie prévus par la catégorie (`fromEvent`, `setEventField`, `eventPrefill`), y compris si la catégorie est choisie après l'événement. Changer d'événement remplace les valeurs automatiques, jamais une saisie du CM.
- **Palmarès** : case « Utiliser le palmarès » dans « Présentation combattant ». Cochée, le chiffre entre dans le texte et le fait autorisé est formulé avec sa date (« Palmarès de Karim Fictif au 01/11/2026 : 10-2-0 »).
- Navigation : Combattants, Événements, Hashtags & signatures actifs (barre latérale et palette).
- Briques partagées : `components/ui/form-field.tsx`, `components/directory/{UpdatedNote,ConfirmDialog}.tsx`, `hooks/useDirectoryData.ts`.

### Validation

- `typecheck`, `lint`, `format:check`, `build`, `check:bundle` : OK.
- `npm run test` : 425 tests (36 fichiers), dont 15 nouveaux : fiche combattant (palmarès daté, historique, conversion), filtres et liens, fight card (un combattant dans un seul combat, ordre, combats incomplets), fiche événement (contrôles, avertissement), chronologie, normalisation des hashtags, réordonnancement, signatures (variables, ligne vide supprimée, horaires seulement si confirmés), pré-remplissage du brief, palmarès daté, suppressions, écriture différée du brouillon.
- `npm run test:e2e` : 31 scénarios OK, dont 4 nouveaux :
  - **événement choisi dans le brief : date, salle et ville pré-remplies ; signature rendue (« 🗓️ Samedi 14 décembre - Micropolis, Besançon ») ; aucune ligne horaire sans horaires confirmés**, « Diffusion détaillée » refusée ; une fois les horaires confirmés dans la fiche, la ligne « à partir de 19h00 … 21h00 » apparaît ;
  - combattant : palmarès refusé sans date, historique, filtre par club, fiche relue après actualisation ;
  - événement : fight card par glisser-déposer, liste à venir / passés, fiche relue après actualisation, Session Live pré-remplie ;
  - hashtags et signatures : normalisation, ordre, variable inconnue, insertion de variable, aperçu.
- Revue visuelle à 1 440 et 390 px (un débordement de la fight card sur mobile corrigé).

### Décisions et écarts

1. **Événement du brief** : seule une fiche de la base pré-remplit les champs. Un nom libre reste un nom libre : rien n'est déduit.
2. **« Utiliser le palmarès »** : ajouté à la seule catégorie dont les modèles utilisent le palmarès (« Présentation combattant »). Ailleurs, la case n'aurait aucun effet avec le moteur natif.
3. **Suppressions** : un combattant présent sur une fight card ne peut pas être supprimé (le retirer d'abord). Supprimer une fiche retire le lien des publications et des historiques, jamais leur texte. Une Session Live déjà démarrée garde ses informations.
4. **Glisser-déposer** en HTML natif, sans dépendance. Chaque coin est aussi une liste déroulante, et l'ordre des combats se change aussi par boutons : tout se fait au clavier.
5. **Aperçu des signatures** : rendu brut du modèle. Dans le Studio, les corrections éditoriales s'appliquent en plus (majuscule en début de ligne, par exemple).
6. **Correctif du Studio (phase 8)** : le brouillon, écrit avec 300 ms de délai, pouvait se perdre si le CM changeait de page dans ce délai. L'écriture en attente part désormais quand la page est quittée ou masquée.
7. **Correctif du Studio (phase 8)** : `/studio?mode=daily` ouvert par un chargement complet pouvait revenir en LIVE SHOW (le mode mémorisé reprenait la main). Le mode demandé est appliqué une fois la base prête.

### Fichiers créés ou modifiés

`app/(workspace)/{fighters,events,hashtags}/page.tsx`, `components/fighters/{FightersPage,FighterList,FighterDetail,FighterForm,FighterFields,FightHistoryTable,FighterWordings,FighterEvents}.tsx`, `components/events/{EventsPage,EventList,EventDetail,EventForm,EventInfoFields,BroadcastersEditor,LinksEditor,FightCardBuilder,FightSlotRow,FighterDropSlot}.tsx`, `components/hashtags/{HashtagsPage,GroupList,GroupDialog,SignatureList,SignatureDialog,SignaturePreview,ModeChecks,OrderButtons}.tsx`, `components/directory/{UpdatedNote,ConfirmDialog}.tsx`, `components/ui/form-field.tsx`, `components/library/{WordingForm,WordingFormFields}.tsx`, `components/studio/{BriefColumn,StudioPage,choose-category}`, `lib/fighters/{form,query,actions}.ts`, `lib/events/{form,fight-card,query,actions}.ts`, `lib/hashtags/{groups,signatures,actions}.ts`, `lib/studio/draft.ts`, `lib/categories/{fields,daily}.ts`, `lib/generation/native/context.ts`, `lib/shell/navigation.ts`, `hooks/useDirectoryData.ts`, `stores/studio.store.ts`, `tests/unit/directory/directory.test.ts`, `tests/unit/studio/draft-storage.test.ts`, `tests/unit/shell/shell.test.ts`, `tests/e2e/{phase10-directory,phase7-shell}.spec.ts`, `README.md`, `CLAUDE.md`.

---

## Phase 9 : Bibliothèque « BASE WORDINGS & ADN » (terminée le 23/11/2026)

### Livré

- **Page `/library`**, active dans la navigation, dans la palette et via l'icône du header.
- **Liste et grille** (`WordingResults`, `WordingRow`, `WordingCard`) : une ligne dense par publication, ou des cartes de trois lignes. Choix de vue et de tri mémorisés (`stores/library.store.ts`). Rendu virtuel (`useWindowVirtual`, `lib/library/virtual.ts`) : seules les lignes visibles et une marge sont montées, la page défile normalement.
- **Recherche et filtres** (`lib/library/query.ts`) : mots-clés classés par BM25, expression exacte entre guillemets droits ou français ; mode, catégorie, combattant, événement, plage de dates, plateforme, tag, statut, source, « Inclure les exemples fictifs » (décoché par défaut). Tri par date de publication, pertinence ou dernière modification. Compteur « 18 publications sur 24 · 6 exemples fictifs masqués ».
- **Actions par publication** (menu « … ») : consulter (fiche détaillée : statut, source, référence, hashtags, CTA, tags, lien, commentaires, date de mise à jour), modifier, dupliquer, copier, basculer « Référence de style », supprimer avec confirmation. Badges `EXEMPLE FICTIF`, `Publié` / `Validé`, `Hors références`.
- **Fiche publication** (`WordingForm`, `lib/library/form.ts`, `lib/library/actions.ts`) : texte intégral, mode, catégorie proposée par le classifieur avec sa confiance, combattants (recherche floue, création de fiche), événement, date, plateforme, statut, lien Instagram, hashtags extraits du texte, CTA détecté, tags, commentaires internes. Contrôle des doublons avant enregistrement : doublon exact bloqué, publication très proche enregistrée seulement après « Enregistrer quand même ».
- **Studio** : « Enregistrer dans la bibliothèque » ouvre maintenant cette fiche complète, pré-remplie depuis le brief (catégorie, plateforme, combattants ayant une fiche, événement, statut `validated`, source `studio`). Clôt l'écart 4 de la Phase 8.
- **Import en masse** (`BulkImportModal`) : Coller (compteur en direct « 20 publications détectées »), Vérifier, Confirmer.
- **Étape Vérifier commune** (`ImportReviewFlow`, `ImportReviewTable`, `ImportBulkBar`) : extrait, mode, catégorie (« À catégoriser » mis en évidence), plateforme, statut `Nouveau` / `Doublon exact` / `Très proche de « … »`, case « Importer ». Actions groupées (mode, catégorie, plateforme), tout cocher, fusion avec la ligne suivante, scission à la première ligne vide. 50 lignes par page.
- **Étape Confirmer** (`ImportConfirm`) : « N nouvelles publications », « M doublons ignorés », lignes cochées sans catégorie signalées, bouton unique « Importer N publications ». « Remplacer… » ouvre une confirmation explicite.
- **Import CSV et Excel** (`TableImportModal`, `ColumnMappingStep`) : `.csv` (séparateur et BOM détectés) ou `.xlsx` (première feuille), écran de correspondance si un en-tête n'est pas reconnu, avec un exemple de valeur par colonne. Modèle CSV téléchargeable.
- **Import Instagram** (`InstagramImportModal`) : légende collée avec lien et date facultatifs, ou fichier d'export JSON avec aperçu des légendes avant import et message clair si aucune n'est trouvée. `lib/import/instagram-api.README.md` décrit une connexion future à l'API officielle (rien d'implémenté).
- **Logique d'import** (`lib/import/`) : découpage `===`, classifieur, doublons, lecture CSV et Excel, export Meta avec correction de l'encodage, lignes de vérification (`updateRow`, `applyToSelected`, `mergeRows`, `splitRow`, `withReplace`, `summarize`), enregistrement (`commitImport`) avec recalcul du profil de style proposé au-delà de 10 publications.

### Validation

- `typecheck`, `lint`, `format:check`, `build`, `check:bundle` : OK.
- `npm run test` : 410 tests (34 fichiers), dont 32 nouveaux : découpage, classifieur (règles, seuil 0,4, vote BM25 à partir de 30 publications), doublons exacts et proches (lot et bibliothèque), CSV accentué, Excel, export Instagram avec mojibake, lignes de vérification, enregistrement et remplacement, requête de la bibliothèque, fiche, écritures, fenêtre virtuelle, pré-remplissage depuis le Studio.
- `npm run test:e2e` : 27 scénarios OK, dont 7 nouveaux :
  - **20 publications collées : 20 détectées, catégories proposées, 2 doublons volontaires détectés** (ligne 19 identique à la ligne 3, ligne 20 très proche de la ligne 8), décochés, 18 importées ; recollage : doublons de la bibliothèque, « Remplacer » confirmé ;
  - **CSV de fixtures : correspondance correcte, accents préservés** (« Besançon », « Ça restera gravé ») ;
  - en-têtes inconnus : écran de correspondance ;
  - **export Instagram avec mojibake : emojis restaurés** (💥, 🔥, 🎟️, 🎙️) dans l'aperçu puis dans la bibliothèque ; fichier sans légende : message clair ;
  - ajout manuel, catégorie proposée, doublon exact bloqué, référence de style, suppression confirmée ;
  - **5 000 publications : moins de 60 lignes montées**, dernière publication atteinte au défilement, recherche exacte en moins de 2 s, vue grille conservée après actualisation ;
  - Studio : fiche complète pré-remplie, enregistrée avec la source `studio`.
- Revue visuelle à 1 440 et 390 px : liste, grille, filtres, fiche, import en trois étapes.

### Décisions et écarts

1. **Classifieur** : règles pondérées (mots-clés sur le texte normalisé, emojis sur le texte brut) et léger bonus aux catégories LIVE quand le texte évoque la soirée en cours. À partir de 30 publications réelles catégorisées, les 5 plus proches voisines BM25 votent pour leur catégorie, plutôt que la seule meilleure : un vote résiste mieux à une publication mal rangée. Confiance = meilleur score / (meilleur + second + 2), sous 0,4 : « À catégoriser ».
2. **Catégorie obligatoire** : le modèle de données l'exige (profil de style, références). Le texte reste le seul champ à saisir : la catégorie est proposée ; si le classifieur ne peut pas trancher, la fiche demande de la choisir.
3. **Statut dans la fiche** : ajouté (Publié par défaut, Validé), pour que le filtre par statut ait un sens. Les imports créent des publications `published`, le Studio des `validated`.
4. **Dupliquer** ouvre une nouvelle fiche pré-remplie : l'enregistrement reste bloqué tant que le texte est identique (doublon exact).
5. **Doublons à l'import** : un doublon exact interne au lot n'est jamais importable (case désactivée). Un doublon exact de la bibliothèque n'est écrit qu'après « Remplacer » confirmé (même identifiant, version importée). Une publication très proche peut être cochée à la main.
6. **Exemples fictifs** : badge court `EXEMPLE FICTIF` dans la liste et la grille (texte complet en infobulle et dans la fiche). Ils ne peuvent pas devenir référence de style (option désactivée).
7. **Combattants de la fiche** : chaque nom doit correspondre à une fiche ; sinon, message « Fiche introuvable » et création possible depuis les suggestions. Au pré-remplissage depuis le Studio, seuls les combattants ayant une fiche sont repris, comme avant.
8. **Source des imports** : légende Instagram collée = `manual`, fichier d'export = `instagram_export`, CSV = `csv`, Excel = `excel`, collage = `bulk`.
9. **Rendu virtuel écrit à la main** (aucune dépendance ajoutée), lignes de hauteur fixe (56 px en liste, 188 px en grille). Le tableau de vérification n'est pas virtualisé : 50 lignes par page.
10. **Lien Instagram** : stocké tel quel et affiché en texte, jamais ouvert ni appelé par l'application.

### Fichiers créés ou modifiés

`app/(workspace)/library/page.tsx`, `components/library/{LibraryPage,LibraryToolbar,LibraryFilters,WordingResults,WordingRow,WordingCard,WordingBadges,WordingMenu,WordingForm,WordingFormFields,DeleteWordingDialog}.tsx`, `components/library/import/{ImportDialog,ImportStepper,ImportReviewFlow,ImportReviewTable,ImportBulkBar,ImportConfirm,BulkImportModal,TableImportModal,ColumnMappingStep,InstagramImportModal}.tsx`, `components/editor/LibraryDialog.tsx`, `components/layout/{Header,RecordSheet}.tsx`, `lib/import/{splitter,classifier,dedupe,table,csv,excel,instagram-export,rows,commit,index}.ts`, `lib/import/instagram-api.README.md`, `lib/library/{query,form,actions,labels,virtual}.ts`, `lib/studio/actions.ts`, `lib/shell/navigation.ts`, `hooks/{useLibraryData,useWindowVirtual}.ts`, `stores/library.store.ts`, `tests/fixtures/import/{paste-20.txt,wordings.csv,instagram-posts.json}`, `tests/unit/import/import.test.ts`, `tests/unit/library/{query,library}.test.ts`, `tests/unit/shell/shell.test.ts`, `tests/e2e/phase9-library.spec.ts`, `README.md`, `CLAUDE.md`.

---

## Phase 8 : Le Social Studio (terminée le 23/11/2026)

### Livré

- **Page `/studio`** (`?mode=live|daily` ouvre le Studio dans ce mode), entrées Social Studio, LIVE SHOW et DAILY & MEDIA actives dans la navigation.
- **Mise en page** (`StudioLayout`) : à partir de 1 280 px, trois colonnes 32 / 40 / 28 dont chacune défile seule, en-têtes collants, hauteur ajustée au header et à la barre Session Live (`--session-bar`). De 1 024 à 1 279 px, l'aperçu devient un panneau escamotable à droite. Sous 1 024 px, trois onglets « 1. Saisie · 2. Résultats · 3. Aperçu », pastille sur Résultats, bascule automatique après Générer, bouton Générer collant de 52 px.
- **Colonne Brief** (`BriefColumn`, `components/forms/`) : plateforme principale mémorisée par mode ; catégories LIVE en grille avec raccourcis `1` à `=`, DAILY en quatre groupes repliables avec filtre ; formulaire généré depuis le registre (combattant avec recherche floue, fight card de l'événement en premier, « Utiliser “Xxx” » ou « Créer la fiche » ; puces rapides ; temps `m:ss` ; bascule du vainqueur ; liste, date, lien, événement, case à cocher) ; champs requis marqués d'un point ; hashtags avec aperçu de ce qui sera ajouté ; signature avec « Signature incomplète : … manquantes » ; CTA du profil et saisie libre ; consigne particulière en DAILY ; Générer (`Ctrl/Cmd+Entrée`, aussi depuis un champ) ; Réinitialiser (la Session Live reste).
- **Brouillon automatique** (`stores/studio.store.ts`, `lib/studio/draft.ts`) : un brief par mode, mémorisé localement (écriture différée de 300 ms) ; les champs communs passent d'un mode à l'autre, la catégorie de chaque mode est retrouvée ; préréglages et contexte de la Session Live appliqués au choix de la catégorie.
- **Colonne Wording Studio** (`WordingColumn`, `components/editor/`) : état vide avec le parcours et les raccourcis, trois squelettes pendant la génération, bandeau de bascule si l'IA échoue. Chaque carte : type et badge « Recommandée », moteur, statut (Générée, Modifiée, Validée, Publiée), compteur de la plateforme principale (anneau X orange à 260, rouge au-delà de 280), choix de la variante de l'aperçu ; éditeur auto-dimensionné ; passages à vérifier cliquables ; avertissements éditoriaux ; corrections appliquées (repliées) ; sept retouches avec chargement propre à la carte ; consigne particulière (désactivée et expliquée en natif) ; versions v1, v2… avec retour à une version et différences mot à mot ; Copier, Garder l'accroche, Enregistrer dans la bibliothèque, Valider, et dans « … » : Marquer comme publié (date, lien), Retirer la validation.
- **Déclinaison** : « DÉCLINER SUR LES AUTRES RÉSEAUX » produit une version par plateforme non principale (IA via `/api/decline`, sinon `lib/generation/native/decline.ts`), affichée en onglets, éditable, copiable, enregistrée avec la génération. Panneau « RÉFÉRENCES UTILISÉES » sous les cartes, avec exclusion et régénération.
- **Colonne Aperçu** (`components/preview/`) : choix de la plateforme indépendant, bandeau permanent « Simulation éditoriale : le rendu réel varie selon l'appareil et l'application. », cadre téléphone de 375 px mis à l'échelle. Instagram : média 4:5 (image déposée ou choisie, stockée en base), option Reel, actions sans chiffre, légende avec hashtags et mentions en couleur, coupure « … plus » / « moins » (`lib/platforms/truncation.ts`), « Accroche visible : 98 / 125 caractères », alerte si l'accroche est coupée, réglage du seuil de 60 à 300, « Afficher uniquement la partie visible avant PLUS ». Facebook (« Voir plus » au seuil des réglages, média 1:1 ou 16:9), X (compteur pondéré, partie au-delà de 280 en rouge), TikTok (9:16, légende sur deux lignes avec « plus »). « Retour à la modification » remet le focus dans l'éditeur.
- **Raccourcis** (`useStudioShortcuts`, aide « ? ») : `Ctrl/Cmd+Entrée`, `Ctrl/Cmd+Maj+C` (ou `Ctrl/Cmd+Alt+C` selon le réglage), `Alt+1/2/3`, `1…=` hors des champs, plus ceux du shell.
- **Persistance des générations** (`lib/studio/revisions.ts`, `lib/studio/actions.ts`) : chaque Générer crée une génération `draft` ; la première édition la passe à `editing` ; toutes les versions sont gardées ; la génération affichée et son brief sont rouverts après actualisation. `Generation` reçoit `publishedAt` et `publishedUrl` (facultatifs).
- Primitives `components/ui/{segmented,textarea,toaster}.tsx`, notifications (`stores/toast.store.ts`).

### Validation

- `typecheck`, `lint`, `format:check`, `build`, `check:bundle` : OK.
- `npm run test` : 378 tests (31 fichiers), dont la coupure Instagram, Facebook, TikTok et la zone X, le brouillon (préréglages, champs communs, hashtags par défaut, signature par défaut, brief envoyé), la recherche de combattants, les révisions et les quatre statuts, la déclinaison native, et les actions branchées sur la base.
- `npm run test:e2e` : 20 scénarios OK, dont 6 nouveaux, stables sur deux passages :
  - **parcours LIVE KO en 5 interactions** (touche `2`, vainqueur, Tab, perdant, `Ctrl+Entrée`), génération native affichée en moins de 1 s (environ 200 ms) ;
  - **trois colonnes qui défilent indépendamment à 1 440 px** ;
  - **390 × 844 : onglets à la place des colonnes**, bascule sur Résultats ;
  - **l'aperçu suit l'édition à chaque frappe, la coupure respecte le seuil réglé** (60) ;
  - versions, restauration, validation, brouillon et génération conservés après actualisation ;
  - brief incomplet : message sous le champ, focus dessus, aucune génération.
- Revue visuelle à 1 440, 1 180 et 390 px.

### Décisions et écarts

1. **Brouillon dans localStorage** : le « store persistant » de la section 13.3 est un store Zustand persisté localement (aucune donnée sensible). Les générations, elles, sont dans IndexedDB et dans les sauvegardes.
2. **Éditions du CM** : le Fact Guard contrôle les sorties des moteurs ; une révision `cm_edit` n'a pas de passages surlignés (le CM écrit ce qu'il sait). Les avertissements éditoriaux s'affichent en direct ; les corrections du linter (« de HEXAGONE MMA », espaces insécables…) s'appliquent quand le CM quitte le champ, pour ne pas déplacer le curseur pendant la frappe.
3. **Corrections appliquées et références** : gardées pour la session en cours. Après actualisation, la génération et ses versions reviennent ; la ligne des corrections et le panneau des références réapparaissent à la génération suivante.
4. **Enregistrer dans la bibliothèque** : fiche courte pré-remplie (texte, date, lien), statut `validated`, source `studio`, combattants reliés. La fiche complète arrive avec la Bibliothèque (Phase 9).
5. **Créer la fiche** (combattant inconnu) : fiche minimale (prénom, nom, date de mise à jour), à compléter dans Combattants (Phase 10).
6. **Coupure Instagram** : une ligne vide compte comme une ligne, comme dans l'application. TikTok : environ deux lignes (80 caractères). Le seuil Facebook se règlera dans Préférences (Phase 11) ; le seuil Instagram se règle dans la colonne, comme demandé.
7. **Image de l'aperçu** : une seule image courante (5 Mo au plus), stockée en base et donc incluse dans les sauvegardes.
8. **Aperçu et déclinaisons** : si une version déclinée existe pour la plateforme affichée, l'aperçu la montre, avec la mention « Version déclinée ».
9. **Régénérer le même brief** : chaque clic sur Générer avec un brief identique change la graine, donc les formulations.
10. **Ajouts** : « Retirer la validation » (menu « … ») pour revenir en édition ; les CTA de billetterie ne sont pas proposés sur une défaite ou une réaction ; l'indicateur IA du header suit le résultat réel des générations.
11. **Mémoire du mode** : le brouillon par mode remplace la mémoire de la Phase 7 (`lib/shell/mode.ts` simplifié, mêmes règles).
12. **Indicateur de développement Next désactivé** (`devIndicators: false`) : il recouvrait des contrôles du Studio. Les erreurs restent affichées. Remplace l'écart 8 de la Phase 7.
13. **Parcours LIVE** : 5 interactions mesurées pour un KO, sous la limite de 6.

### Fichiers créés ou modifiés

`app/(workspace)/studio/page.tsx`, `components/studio/{StudioPage,StudioLayout,StudioContext,BriefColumn,WordingColumn,ShortcutsDialog,choose-category}`, `components/forms/{CategoryPills,DynamicForm,FieldControl,HashtagPicker,SignaturePicker,CtaPicker}.tsx`, `components/forms/fields/{FighterCombobox,MultiFighterField,QuickChips,WinnerToggle}.tsx`, `components/editor/{VariantCard,VariantEditor,CharCounter,RefineBar,RevisionTimeline,DiffDialog,VariantActions,LibraryDialog,PublishDialog,DeclinePanel}.tsx`, `components/preview/{PreviewColumn,PhoneFrame,PreviewMedia,PreviewAvatar,CaptionText,InstagramPreview,FacebookPreview,XPreview,TikTokPreview}.tsx`, `components/ui/{segmented,textarea,toaster}.tsx`, `components/layout/{AppShell,LiveSessionBar,SidebarNav}.tsx`, `lib/studio/{draft,fighter-search,revisions,actions}.ts`, `lib/platforms/{truncation,counters}.ts`, `lib/generation/native/{decline,engine}.ts`, `lib/generation/{orchestrator,context-loader}.ts`, `lib/shell/{navigation,commands,mode}.ts`, `hooks/{useStudioActions,useStudioData,useStudioShortcuts}.ts`, `stores/{studio,studio-session,toast}.store.ts`, `types/domain.ts` (`publishedAt`, `publishedUrl`), `next.config.ts`, `tests/unit/platforms/truncation.test.ts`, `tests/unit/studio/{studio-logic,actions}.test.ts`, `tests/unit/shell/shell.test.ts`, `tests/e2e/{phase7-shell,phase8-studio}.spec.ts`.

---

## Phase 7 : Shell de l'application (terminée le 23/11/2026)

### Livré

- **AppShell** (`components/layout/AppShell.tsx`, `app/(workspace)/layout.tsx`) : toutes les pages de l'espace de travail partagent le header, la barre latérale, la barre Session Live et la palette. Lien d'évitement « Aller au contenu », `main#contenu`.
- **Barre latérale** (`Sidebar`, `SidebarNav`, `lib/shell/navigation.ts`) : les quatre sections de la section 12.1, 232 px ou 56 px repliée (icônes et infobulles), état mémorisé dans localStorage. Seuls les écrans livrés sont des liens (ADN éditorial, Intelligence artificielle) ; les autres restent visibles, désactivés, avec « Bientôt » et l'infobulle « Bientôt disponible ». Sur petit écran, la même navigation s'ouvre dans un panneau depuis le header (`MobileNav`).
- **Header** de 52 px fixe : logo (image `logo` en base, sinon un hexagone sobre) et « SOCIAL STUDIO », sélecteur de mode au centre, puis recherche (`Ctrl/Cmd+K`), bibliothèque (désactivée, « Bientôt disponible »), indicateur moteur IA, indicateur de sauvegarde (« Sauvegardé · il y a 3 s »), paramètres et profil actif (nom et rôle).
- **Sélecteur de mode** (`ModeSwitcher`) : groupe radio LIVE SHOW (rouge, pastille ON AIR à pulsation lente, coupée si `prefers-reduced-motion`) / DAILY & MEDIA (or). `Alt+L` / `Alt+D` partout. Le mode met à jour `data-mode`, est enregistré dans les réglages (`lastMode`) et recopié dans localStorage.
- **Mémoire du Studio** (`lib/shell/mode.ts`, `stores/studio.store.ts`) : champs communs conservés d'un mode à l'autre (tous les champs combattant et l'événement), dernière catégorie de chaque mode retrouvée. Le Studio (Phase 8) s'y branche.
- **Session Live** (`lib/shell/live-session.ts`, `LiveSessionBar`, `LiveSessionDialog`, `LiveSessionForm`, `EndSessionDialog`) : barre sous le header en LIVE SHOW uniquement. Sans session : « Démarrer une Session Live », modale avec choix d'un événement de la base (pré-remplit tout) ou saisie rapide ; seul le nom est obligatoire. Avec session : `● ÉVÉNEMENT ACTIF · HEXAGONE MMA 12 · Paris · Diffusion : RMC SPORT`, « Modifier », « Terminer » avec confirmation (archivage par `endedAt`). Une seule session active ; elle survit à l'actualisation.
- **Palette de commandes** (`CommandSearch`, `CommandList`, `lib/shell/commands.ts`) : actions réellement disponibles (changer de mode, démarrer, modifier ou terminer la session, ouvrir un écran livré, replier la barre), puis recherche dans les wordings, combattants et événements. Un résultat ouvre une fiche en lecture seule (`RecordSheet`) : texte et badge « EXEMPLE FICTIF » pour un wording, date de mise à jour et badge « À vérifier » au-delà de 90 jours pour une fiche, et pour un événement « Démarrer une Session Live avec cet événement ».
- **Script avant affichage** (`PREPAINT_SCRIPT`) : rétablit le mode et l'état de la barre avant le premier affichage, sans flash de couleur ni saut de mise en page.
- Primitives `components/ui/{dialog,tooltip,kbd}.tsx`, utilitaires `formatRelative` et `isStale` (`lib/format.ts`), hooks `useMode`, `useSidebar`, `useShortcuts`, `useLiveSession`, `useNow`, `useAiOverview`.

### Validation

- `typecheck`, `lint`, `format:check`, `build`, `check:bundle` : OK.
- `npm run test` : 353 tests (28 fichiers), dont navigation, raccourcis, mémoire du mode, palette, formats, et la Session Live branchée sur la base (une seule active, archivage, modification, validation des champs, pré-remplissage depuis une fiche).
- `npm run test:e2e` : 14 scénarios OK, dont 5 nouveaux, stables sur trois passages :
  - **navigation complète au clavier** : lien d'évitement, ordre de tabulation du header, de la barre latérale (écrans livrés seulement) et de la Session Live, flèches dans le sélecteur de mode, lien activé à l'Entrée avec `aria-current` ;
  - **barre latérale repliable** : 232 px puis 56 px, état conservé après actualisation, infobulles une fois repliée ;
  - **mode persistant après actualisation** : `Alt+D`, actualisation, DAILY & MEDIA toujours actif avec l'accent or ;
  - Session Live : nom obligatoire, démarrage, survie à l'actualisation, modification, fin confirmée ;
  - palette `Ctrl+K` : action au clavier, recherche d'un wording, fiche avec badge d'exemple fictif, message « Aucun résultat ».
- Revue visuelle en 1 280 px et 390 px : LIVE, DAILY, barre repliée, palette, modale de session, menu mobile.

### Décisions et écarts

1. **Écrans à venir dans la navigation** : visibles, désactivés, non focalisables, annoncés « bientôt disponible » aux lecteurs d'écran. Passer `available` à `true` dans `lib/shell/navigation.ts` quand une phase livre l'écran. LIVE SHOW et DAILY & MEDIA de la barre latérale ouvriront le Studio (Phase 8) ; d'ici là, le sélecteur de mode change de mode.
2. **Sélecteur de mode écrit à la main** : le `ToggleGroup` de Radix déplace le focus aux flèches sans changer la sélection, ce qui ne respecte pas le motif ARIA d'un groupe radio. Le composant suit ce motif : un seul arrêt de tabulation, les flèches changent le mode.
3. **Mode enregistré à deux endroits** : les réglages font foi (sauvegardes, restauration) ; la copie dans localStorage sert uniquement au script avant affichage.
4. **Palette** : les résultats ouvrent une fiche en lecture seule, faute d'écrans Bibliothèque, Combattants et Événements (Phases 9 et 10) ; ces fiches ne permettent aucune modification. Recherche à partir de 2 caractères, 5 résultats par groupe.
5. **Accueil** (`/`) : déplacé dans l'espace de travail pour afficher le shell. Il n'affiche que des accès aux écrans livrés ; le Dashboard arrive en Phase 11.
6. **Indicateur moteur** : désormais dans le header, comme prévu en Phase 6. L'état du serveur (`/api/ai/status`) n'est lu qu'une fois par chargement et partagé avec l'écran IA (`useAiOverview`).
7. **Heure courante** : jamais lue pendant le pré-rendu (Next 16 avec Cache Components l'interdit) ; `useNow` renvoie `null` au premier rendu.
8. **Indicateur de développement Next** déplacé en bas à droite (`devIndicators`) : en bas à gauche, il recouvrait le bouton de repli de la barre latérale. Sans effet en production. (Désactivé en Phase 8.)
9. **Profil actif** : affiché (nom, rôle) ; le changement de profil arrive avec Paramètres > Utilisateurs (Phase 11).

### Fichiers créés ou modifiés

`app/layout.tsx` (script avant affichage), `app/(workspace)/{layout,page}.tsx` (`app/page.tsx` supprimé), `app/globals.css` (variante `sidebar-collapsed`), `next.config.ts`, `components/layout/{AppShell,Sidebar,SidebarNav,MobileNav,NavIcon,Header,Logo,ModeSwitcher,EngineIndicator,SyncIndicator,UserBadge,LiveSessionBar,LiveSessionDialog,LiveSessionForm,EndSessionDialog,CommandSearch,CommandList,RecordSheet}.tsx`, `components/ui/{dialog,tooltip,kbd}.tsx`, `components/settings/AiSettingsPage.tsx`, `components/editorial/EditorialPage.tsx`, `lib/shell/{navigation,shortcuts,mode,live-session,commands}.ts`, `lib/format.ts`, `hooks/{useMode,useSidebar,useShortcuts,useLiveSession,useNow,useAiOverview,useAiSettings}.ts`, `stores/{studio,ui}.store.ts`, `tests/unit/shell/{shell,live-session}.test.ts`, `tests/e2e/phase7-shell.spec.ts`.

---

## Phase 6 : Moteur IA avancé, Anthropic et OpenAI (terminée le 23/11/2026)

### Livré

- **Interface d'adaptateur** (`lib/ai/types.ts`) : `AIProviderAdapter` de la section 11.1 (`isConfigured`, `generate`, `refine`, `decline`, `test`). Chaque fournisseur est un pilote court (`adapters/anthropic.ts`, `adapters/openai.ts`) qui sait envoyer une requête et vérifier la connexion ; `createAdapter` (`adapter.ts`) en tire l'adaptateur complet. Le registre (`registry.ts`) les branche : ajouter un fournisseur = un fichier, une ligne, et son identifiant dans `EngineSchema`.
- **Sortie structurée native** chez les deux fournisseurs : `output_config.format` (Anthropic, SDK 1.11) et `text.format` de l'API Responses (OpenAI 7.62, avec `store: false`). Validation Zod après coup (`schema.ts`) : exactement trois variantes, une par type. JSON illisible ou incomplet : une nouvelle tentative, puis bascule.
- **Prompts** (`prompts.ts`) : prompt système et message utilisateur de la section 11.3, construits depuis le registre des catégories, les règles actives (une règle désactivée n'est plus transmise), le profil validé et les contraintes de plateforme. Balises `<faits>`, `<brief>`, `<references>` datées, `<hashtags_autorises>`, `<signature>`. Un contenu ne peut pas refermer une balise.
- **Routes serveur** : `POST /api/generate`, `/api/refine`, `/api/decline`, `/api/ai/test`, et `GET /api/ai/status` (état des fournisseurs sans aucune clé). Logique dans `lib/ai/service.ts`, testable sans serveur. Délai `AI_TIMEOUT_MS` sur tout l'appel, annulation si le CM quitte la page. Toute erreur donne `{ fallback: true, reason }` avec un motif précis (« clé refusée par le fournisseur (401) », « limite de requêtes atteinte (429) », « délai dépassé (30 s) »...).
- **Clés** (`keys.ts`) : `.env.local` d'abord, puis l'en-tête `x-hex-provider-key` si `NODE_ENV !== "production"` ou `ALLOW_CLIENT_KEYS=true`. Même règle pour le modèle (`x-hex-provider-model`) : celui du .env s'impose. `safeLog()` masque tout champ `key`, `token`, `authorization`, `secret`, `password` et toute chaîne en forme de clé ; c'est la seule voie de journalisation de la couche IA, et elle n'écrit que des métadonnées. Les journaux internes des SDK sont coupés (`logLevel: "off"`).
- **Post-traitement des sorties IA** (`lib/ai/post-process.ts`) : celui du natif (nettoyage, linter, adaptation plateforme, Fact Guard, anti-copie), précédé du retrait des hashtags non cochés. Pour l'IA, Fact Guard et anti-copie signalent sans réécrire.
- **Retouches natives** (`lib/generation/native/refine.ts`, `text-refine.ts`) : les huit actions de la section 11.4 ont une implémentation locale réelle, `custom` excepté (« Consigne libre disponible avec un moteur IA connecté »). Une retouche qui ne changerait rien est refusée avec un message, au lieu de créer une révision identique.
- **Orchestrateur client** (`lib/generation/orchestrator.ts`, `ai-client.ts`) : choisit le moteur selon les réglages, appelle la route, bascule sur le natif avec le message « Génération IA indisponible ({reason}). Propositions produites par le moteur natif. » ; chaque retouche ajoute une `Revision` (origine, action, consigne), rien n'est écrasé.
- **Contexte commun** (`lib/generation/context-loader.ts`) : natif, IA et retouches partent exactement des mêmes faits, références, CTA, signature et hashtags. `generateNativeForBrief` est réécrit dessus, sans changement de comportement.
- **Écran Paramètres > Intelligence artificielle** (`/settings/ai`, `components/settings/`) : choix Natif / Claude / OpenAI, statut par fournisseur (« Configuré via .env », « Clé de session », « Non configuré »), clé en champ masqué avec la mention « Conservée uniquement pour cette session de navigateur. Jamais enregistrée. », modèle lu depuis le serveur (non modifiable s'il est défini en .env), « Tester la connexion » par un vrai appel (latence et modèle, ou l'erreur exacte, clé masquée). Indicateur « Natif », « Claude · connecté », « OpenAI · erreur ».
- **`AI_PROVIDER`** : lu par `/api/ai/status` et appliqué comme moteur initial au premier lancement (base neuve). Une restauration garde le choix sauvegardé.
- **`npm run check:bundle`** (`scripts/check-bundle.mjs`) : contrôle du bundle client après build (voir écart 1).

### Validation

- `typecheck`, `lint`, `format:check`, `build` : OK.
- `npm run test` : 334 tests (26 fichiers). Critères de la phase :
  - `/api/generate` sans clé renvoie `fallback: true` (« aucune clé Claude (Anthropic) configurée »), sans aucun appel réseau ;
  - aucun log ne contient la clé passée en en-tête : espions sur `console.log/info/warn/error/debug`, erreur 401 dont le corps répète la clé, sur les quatre routes ; ni les journaux ni les réponses ne la contiennent ;
  - une sortie IA contenant « samedi », absent des faits, produit un `FactWarning` de type `date`, positionné sur le mot exact.
- Les SDK sont réellement exécutés dans les tests : seul `fetch` est remplacé. Couverts aussi : en-tête d'autorisation transmis, priorité de la clé .env, clé d'en-tête refusée en production, JSON invalide puis nouvelle tentative, deux variantes au lieu de trois, erreurs 401/404/429/529, délai dépassé, `new_hook` qui touche au corps (refusé), consigne « Ne modifie que ce qui est demandé » transmise, OpenAI sans modèle (« Non configuré ») puis avec modèle (API Responses, `store: false`).
- Retouches natives : propriété sur 100 briefs aléatoires × 3 variantes × 7 actions, zéro fait inventé.
- Vérification manuelle sur le serveur de dev avec une fausse clé : vrai appel au fournisseur, 401 renvoyé, bascule propre, clé absente des journaux.
- `npm run test:e2e` : 9 scénarios OK, dont 2 nouveaux (choix du moteur ; clé de session présente dans `sessionStorage` et absente de `localStorage`, d'IndexedDB, de la sauvegarde fichier et d'un autre contexte de navigateur ; section inconnue en 404).
- `grep -r "sk-" .next/static` : voir écart 1. `npm run check:bundle` : conforme.

### Décisions et écarts

1. **Critère `grep -r "sk-" .next/static`.** Le grep littéral remonte 121 lignes, toutes des noms de classes CSS `mask-` (mask-image, mask-size...) de `tailwind-merge`, utilisé par tous les composants. Aucune chaîne ne commence par `sk-` hors d'un mot, aucun SDK ni hôte de fournisseur n'est dans le bundle client. Retirer `tailwind-merge` casserait la fusion des classes des composants : `npm run check:bundle` fait le contrôle sans ces faux positifs, et échoue si une clé apparaît (vérifié en plantant une fausse clé dans le bundle).
2. **Clé Anthropic dans `Authorization`.** Le SDK 1.11 envoie la clé en `Authorization: Bearer`, plus en `x-api-key`. Rien à faire côté application ; les tests vérifient l'en-tête réel.
3. **Modèle par défaut.** Anthropic : `claude-sonnet-5-5` si `ANTHROPIC_MODEL` est vide (valeur de `.env.example`). OpenAI : aucun défaut, le nom des modèles change trop souvent ; sans `OPENAI_MODEL` ni modèle saisi, OpenAI reste « Non configuré ». Quand le .env ne fixe pas le modèle, l'écran permet d'en saisir un, gardé en `sessionStorage` avec la clé (section 11.5 : « non modifiable dans l'UI si défini en .env »).
4. **Pas de bascule côté fournisseur.** Un refus du modèle (`stop_reason: refusal`) déclenche la bascule vers le moteur natif, qui est le repli prévu par la spec. Pas de repli serveur vers un autre modèle Claude : le modèle est choisi par l'administrateur dans le .env.
5. **Effort de réflexion** : `medium` pour la génération, `low` pour retouches et déclinaisons, pour tenir dans `AI_TIMEOUT_MS` (30 s). Un modèle ancien qui n'accepte pas ce paramètre renverra une erreur 400, affichée telle quelle par le test de connexion.
6. **Test de connexion** : lecture de la fiche du modèle (`models.retrieve`) chez les deux fournisseurs. C'est un vrai appel qui vérifie la clé et l'existence du modèle, sans générer de texte ni consommer de jetons.
7. **Post-traitement côté serveur.** La route renvoie des variantes déjà passées au linter, au Fact Guard et à l'anti-copie : un client ne peut pas recevoir une sortie IA brute. Le corps de `/api/generate` reprend les champs de la section 11.2 et ajoute ce dont le post-traitement a besoin (`hashtags`, `broadcasters`, `lint`, `signature`, `provider`).
8. **Fact Guard sur une sortie IA** : un mot écrit en minuscules dans la sortie ou dans les références n'est pas un nom propre, même en capitales ailleurs (« QUELLE VICTOIRE »). Les noms inventés restent signalés.
9. **Retouches natives sur texte modifié.** `shorten`, `punchier`, `institutional`, `new_hook` et `toggle_emojis` partent du texte affiché, donc des modifications du CM. `rephrase` retire le même modèle avec de nouvelles formulations (le modèle d'origine est désormais gardé dans la révision, champ optionnel `templateId`) ; pour un texte IA, il cherche un modèle de même structure, sinon propose « Régénérer ». `institutional` : il n'existe pas de modèles « ton institutionnel » ; la retouche limite les emojis à un, remplace les exclamations et ramène les capitales à la casse normale (les noms retrouvent la casse du brief).
10. **Déclinaison** : la route et l'adaptateur sont livrés. Le bouton « Décliner sur les autres réseaux » et sa version native (section 13) arrivent avec le Social Studio (Phase 8).
11. **Indicateur du header** : calculé (`lib/ai/indicator.ts`, `stores/ai.store.ts`) et affiché en haut de l'écran IA ; repris dans le header en Phase 7.
12. **`/settings/[section]`** : seule `ai` existe. Les autres sections (Phase 11) renvoient un 404 plutôt qu'un écran vide. `export const instant = false` : navigation bloquante assumée pour garantir le vrai 404 (Next 16.4 l'aurait sinon signalé).
13. **Correctif `twitter-text`** : sa version ESM n'a qu'un export par défaut. L'import nommé passait en test (CommonJS) mais cassait dès qu'une route serveur chargeait le linter.

### Fichiers créés ou modifiés

`lib/ai/{types,schema,prompts,keys,errors,adapter,registry,post-process,service,http,indicator,index}.ts`, `lib/ai/adapters/{anthropic,openai}.ts`, `app/api/{generate,refine,decline}/route.ts`, `app/api/ai/{test,status}/route.ts`, `app/(workspace)/settings/[section]/page.tsx`, `components/settings/{AiSettingsPage,EngineChoice,ProviderPanel}.tsx`, `hooks/useAiSettings.ts`, `stores/ai.store.ts`, `lib/generation/{context-loader,orchestrator,ai-client,service,variants}.ts`, `lib/generation/native/{engine,refine,text-refine}.ts`, `lib/database/bootstrap.ts`, `lib/platforms/counters.ts`, `types/domain.ts` (`Revision.templateId`), `scripts/check-bundle.mjs`, `package.json`, `playwright.config.ts`, `tests/fixtures/ai.ts`, `tests/unit/ai/{routes,keys-prompts}.test.ts`, `tests/unit/generation/{refine,orchestrator}.test.ts`, `tests/unit/components/provider-panel.test.tsx`, `tests/unit/database/bootstrap.test.ts`, `tests/e2e/{helpers,phase6-ai-settings.spec}.ts`.

---

## Phase 5 : Moteur natif, sans clé API (terminée le 23/11/2026)

### Livré

- **DSL des modèles** (`lib/generation/native/types.ts`) : `Template` et `Segment` de la section 10.2, avec `{var}`, `{var|upper}`, `{var|lower}`, `{var|cap}`, `{VAR_UPPER}`, emplacement d'emoji `{E}` et `{?var}` (variable exigée mais non affichée). Option écartée si une variable manque, segment supprimé s'il ne reste aucune option, modèle inéligible sans accroche.
- **Context builder** (`context.ts`) : variables dérivées du brief, de la Session Live, de l'événement et des fiches liées (`roundLabel` « 1er round », `methodPhrase`, `decisionLabel` « décision unanime », `eventLabel` « HEXAGONE MMA 12 », `dateLabel` « samedi 14 mars », `daysLeftLabel` « J-3 », `cardPositionPhrase`, `titlePhrase`, liste de la fight card, palmarès seulement si « Utiliser le palmarès » est coché...) et liste des faits autorisés.
- **342 modèles** (`templates/`) : 3 par variante pour chacune des 38 catégories, produits par une fabrique à partir des formulations de chaque catégorie. Structures nominales : punchy `H-B(-T)`, signature `H-B-I-C-S-T` (ordre ajustable selon l'empreinte du profil), storytelling `H-B-B(-Q)(-C)(-S)(-T)`.
- **Composeur** (`composer.ts`) : tirage pondéré des formulations, emojis, hashtags (en fin de post ou dans le texte selon le profil), paragraphes, empreinte de structure.
- **Moteur** (`engine.ts`) : graine = hash du brief + compteur de régénération (déterministe) ; score de la section 10.6 ; combinaison des trois variantes avec accroches mutuelles sous 0,5 de Jaccard et structures différentes, jusqu'à 5 re-tirages ; anti-copie (une variante qui recopie une référence est écartée) ; post-traitement commun.
- **Fact Guard** (`fact-guard.ts`), **anti-copie** (`anti-copy.ts`), **post-traitement** (`post-process.ts`), **rendu des signatures** (`signature.ts`) : utilisables aussi par le moteur IA (Phase 6) et l'édition CM.
- **Banque d'accroches** (`hooks.ts`) : « Garder cette accroche » généralise l'accroche en patron (`{WINNER_UPPER} frappe fort face à {loser}`), stocké dans `meta.hookBank` et inclus dans les sauvegardes ; les patrons enrichissent les options d'accroche de la catégorie.
- **Service** (`service.ts`) : rassemble le contexte stocké (réglages, règles, profil validé, références, session active, événement, signature, hashtags cochés, accroches validées récentes et gardées), lance le moteur et enregistre la génération en brouillon (`variants.ts`, section 13.7).
- Table des emojis par catégorie (`lib/editorial/emoji.ts`).

### Validation

- `typecheck`, `lint`, `format:check`, `build` : OK, sans avertissement.
- `npm run test` : 268 tests (21 fichiers), dont :
  - propriété sur 200 briefs aléatoires couvrant les 38 catégories : aucun nombre, horaire, date, diffuseur ou nom propre absent du brief, contrôle doublé d'une vérification indépendante des nombres ;
  - trois structures différentes et des accroches non similaires sur ces 200 briefs ;
  - génération native (recherche des références incluse) en moins de 50 ms pour un corpus de 2 000 wordings (médiane de 5 mesures après préchauffage ; 5 à 15 ms en pratique) ;
  - déterminisme, régénération, ordre des variantes, emojis, hashtags, règle Samba Sima, question finale, anti-copie, banque d'accroches, élision, service branché sur la base.
- Tests de charge hors suite : 1 520 briefs aléatoires (4 graines) donnent 0 fait inventé et 0 accroche trop proche ; 912 briefs réduits aux seuls champs requis (38 catégories, avec et sans session, avec et sans hashtags, 6 régénérations) donnent 0 fait inventé et 0 collision de structure.
- `npm run test:e2e` : 7 scénarios OK (inchangés).

### Décisions et écarts

1. **Modèles produits par une fabrique.** Chaque catégorie fournit ses formulations (accroches par variante, corps, détail, contexte, récit, clôture, question). La fabrique en tire 3 squelettes par variante. Aucun modèle n'est partagé entre catégories (0 %, sous le plafond de 30 %).
2. **Structures toujours distinctes.** Si deux variantes tombent sur la même empreinte (brief très court), le moteur ajoute un paragraphe de clôture neutre (« La soirée continue. », « Bonne lecture. »). Un seul cas résiduel relevé sur 1 520 briefs : sur X, avec des saisies très longues, le raccourcissement à 280 caractères retire des paragraphes et deux structures peuvent alors coïncider.
3. **Ajouts au score de la section 10.6** : −0,5 par fait essentiel absent du texte (le vainqueur d'un KO, les deux combattants d'une annonce...), +0,1 en signature pour une accroche proche d'un patron fréquent du profil (« patron d'accroche fréquent du profil » sans recopie), départage déterministe de ±0,06 pour qu'une régénération explore aussi les autres modèles.
4. **Qualité du français** : jamais deux fois la même ligne ; une suite de 3 mots déjà écrite est évitée quand une autre formulation existe ; élision automatique (« en faveur d'Ali ») sauf devant HEXAGONE (règle de la ligue) ; majuscule en début de ligne, sauf dans une citation et après un chiffre.
5. **Neutralité de genre** : les fiches combattants n'ont pas de genre. Les formulations évitent tout accord (« s'empare de la ceinture » plutôt que « nouveau champion », « au micro de » plutôt que « l'invité de »).
6. **Règle Samba Sima appliquée par le moteur** : en contexte positif, et si Samba Sima n'est ni perdant, ni challenger, ni adversaire, une ligne le présente comme un crack ou un jeune phénomène. Rien en défaite.
7. **Emojis** : emplacements `{E}` remplis avec les emojis du profil pertinents pour la catégorie, puis la table par défaut ; budget 1 à 2 en punchy, médiane du profil sinon ; 0 pour un communiqué, 1 au plus pour une défaite. Les icônes des lignes d'information (📍 🗓️ 📺) sont fixes.
8. **Question finale** : seulement en storytelling, pour les catégories DAILY qui en déclarent une, et une génération sur trois au plus (graine).
9. **CTA** : celui du brief, sinon le CTA le plus fréquent du profil pour la catégorie à condition qu'il passe le Fact Guard (« Rendez-vous samedi prochain. » apporterait une date non fournie), sinon aucun. Jamais de CTA billetterie sur une défaite ou une réaction. Punchy n'a ni CTA ni signature (structure `H-B(-T)`).
10. **Signature** : rendue seulement si ses champs requis sont présents (sinon le service renvoie la liste des champs manquants pour l'affichage « Signature incomplète ») ; les lignes d'information sont alors retirées pour ne pas répéter date et lieu.
11. **Fact Guard** : les mots du texte fixe des modèles ne sont jamais des faits (vocabulaire exempté pour les mots en capitales) ; un mot collé à un chiffre (« 2E ») fait partie du nombre. Trois faux positifs trouvés en test de charge, corrigés et couverts par des tests.
12. **Ordre du post-traitement** : nettoyage, linter, adaptation plateforme, Fact Guard, anti-copie. L'adaptation passe avant le Fact Guard pour que les passages surlignés correspondent au texte final (la section 10.7 la place en dernier).
13. **Adaptation plateforme** : retrait de paragraphes entiers par la fin, jamais l'accroche, jamais une phrase coupée.
14. **Retouches natives (section 11.4)** : livrées en Phase 6, comme le prompt les y range.

### Fichiers créés ou modifiés

`lib/generation/{fact-guard,anti-copy,post-process,signature,random,variants,service,index}.ts`, `lib/generation/native/{types,context,composer,engine,hooks}.ts`, `lib/generation/native/templates/{factory,live,daily,media,index}.ts`, `lib/editorial/emoji.ts`, `lib/format.ts`, `types/domain.ts` (`SavedHook`), `lib/database/{repository,dexie-repository,snapshot}.ts` (méta `hookBank`), `tests/fixtures/random-briefs.ts`, `tests/unit/generation/{fact-guard,native-engine,service}.test.ts`.

---

## Phase 4 : Moteur de recherche des références (terminée le 20/11/2026)

### Livré

- **Index BM25 en mémoire** (`lib/retrieval/index.ts`) : ajout, mise à jour et suppression document par document, index inversé, IDF de Robertson-Spärck Jones (k1 = 1,2, b = 0,75). Un index par mode. Tokenizer dédié (`tokenizer.ts`) : mots normalisés sans mots vides.
- **Score pondéré** (`lib/retrieval/scorer.ts`) : les 7 composantes de la section 9.1, poids lus dans `Settings.retrievalWeights`, raison principale (« Même catégorie », « Catégorie voisine », « Même combattant », « Mêmes combattants », « Même événement », « Contenu proche », « Même plateforme », « Publication récente ») et détail des contributions.
- **Retriever** (`lib/retrieval/retriever.ts`) : interface `Retriever` et `LocalBm25Retriever` (filtre dur, score, sélection de 5 à 10 références, au plus 3 par empreinte de structure). `buildRetrievalQuery` construit la requête depuis le brief : combattants reliés à leur fiche ou gardés en nom libre, événement du brief ou de la Session Live, références des 5 dernières générations, exclusions du CM.
- **Raccordement à la base** (`lib/retrieval/service.ts`) : `connectRetriever` construit l'index au chargement puis le met à jour à chaque écriture, y compris depuis un autre onglet (observation Dexie, réindexation des seuls posts modifiés). `findReferences` assemble le contexte stocké (fiches, événements, session active, générations récentes, poids).
- **Panneau « RÉFÉRENCES UTILISÉES »** (`components/editor/ReferencesPanel.tsx`, `ReferenceSheet.tsx`) : repliable, extrait sur 2 lignes, catégorie, date, score, raison ; clic pour ouvrir le post complet dans un panneau latéral avec le détail du score ; « Exclure de cette génération » puis « Régénérer ». Composant `components/ui/sheet.tsx`.
- README : fonctionnement de la recherche et évolution `PgVectorRetriever` (section 9.2).

### Validation

- `typecheck`, `lint`, `format:check`, `build` : OK, sans avertissement.
- `npm run test` : 232 tests (18 fichiers). Critères de la section 9 : un brief `live_ko` avec le combattant X classe en premier le post `live_ko` qui mentionne X ; aucun post DAILY n'est jamais retourné pour un brief LIVE (60 briefs testés sur les 12 catégories), et inversement. Aussi : démos et non-références exclues, pénalité « déjà utilisée », poids des réglages, fraîcheur, diversité, mise à jour incrémentale identique à une reconstruction, index tenu à jour depuis la base, classement de 2 000 publications en moins de 50 ms, test du panneau (ouverture, panneau latéral, exclusion, Échap, Régénérer).
- `npm run test:e2e` : 7 scénarios OK (inchangés).

### Décisions et écarts

1. **Familles de catégories LIVE.** Les catégories LIVE n'ont pas de groupe ; la note 0,5 « même groupe » restait donc inaccessible en LIVE. Champ `family` ajouté : fin de combat (résultat, KO, soumission, décision), titre (champion, défense), présence (entrée, face-off), ambiance (public, moment fort). Défaite et réaction restent seules.
2. **Combattant présent** : fiche liée au post, ou nom (complet, nom de famille, surnom) cité dans le texte, délimité comme un mot. Une publication importée sans fiche liée reste donc trouvable.
3. **Nombre de références** : jusqu'à 10 ; au-delà des 5 premières, une référence doit atteindre 40 % du meilleur score, pour ne pas compléter avec des posts sans rapport. Un score nul ou négatif n'est jamais retenu. Moins de 5 si le corpus est petit.
4. **Diversité stricte** : une 4e référence de même structure est écartée, même s'il faut alors en rendre moins de 5.
5. **BM25 normalisé** sur le meilleur score de la requête (le premier vaut 1), calculé uniquement sur les candidats qui passent le filtre dur.
6. **Panneau sans écran hôte pour l'instant** : il sera monté dans la colonne Wording Studio en Phase 8. Il n'apparaît nulle part d'ici là ; il est couvert par un test de composant.
7. **Nettoyage des tests de composants** : `tests/setup.ts` démonte les rendus entre deux tests en environnement jsdom.

### Fichiers créés ou modifiés

`lib/retrieval/{index,tokenizer,scorer,retriever,service}.ts`, `lib/categories/{types,live,registry}.ts`, `lib/format.ts`, `components/ui/sheet.tsx`, `components/editor/{ReferencesPanel,ReferenceSheet,index}.tsx`, `tests/setup.ts`, `tests/fixtures/retrieval-corpus.ts`, `tests/unit/retrieval/{retriever,service}.test.ts`, `tests/unit/components/references-panel.test.tsx`, `README.md`.

---

## Phase 3 : Intelligence éditoriale, Brand Voice Extractor (terminée le 20/11/2026)

### Livré

- **Pré-traitement** (`lib/editorial/text-utils.ts`, `stopwords-fr.ts`, `stats.ts`) : graphèmes (`Intl.Segmenter`), lignes, paragraphes, phrases, mentions, mots normalisés ; 254 mots vides français ; médiane, percentile, moyenne.
- **Extracteur** (`lib/editorial/style-extractor.ts`) : `buildStyleProfile` calcule tous les indicateurs de la section 8.3, par mode, sur les publications réelles (`isReference` et non démo ; démos seulement sur demande). Briques dédiées :
  - `cta.ts` : CTA sur les deux dernières lignes hors hashtags, par lexique éditable ou impératif en tête de ligne ;
  - `structure.ts` : empreinte H / B / I / Q / C / T / S (signatures reconnues depuis leurs gabarits en base) ;
  - `hook-pattern.ts` : patrons d'accroche, noms connus remplacés par {NOM} / {EVENT}, nombres {N}, emojis {E}, jusqu'au 3e mot. L'exemple de la section 8.4 donne exactement `{E} ko de {NOM} au {N}`.
- **Service des profils** (`lib/editorial/profile-service.ts`) : calcul enregistré comme « proposé », profil actif = dernier validé, profil en attente, validation réservée à l'administrateur, comparaison indicateur par indicateur, recalcul automatique après un import de plus de 10 publications (prêt pour la Phase 9), `styleParameters` pour les moteurs (mesures du profil validé, sinon valeurs par défaut de `rules.ts`).
- **Écran `/editorial`** : onglets LIVE SHOW, DAILY & MEDIA et Comparer ; bouton Analyser / Recalculer avec option « Inclure les exemples fictifs » et bandeau d'avertissement ; message « Corpus insuffisant pour tirer des conclusions (N publications analysées) » sous 5 posts, avec les valeurs par défaut utilisées ; blocs Longueur, Emojis, Hashtags, Accroches, Expressions récurrentes, À varier, Structures, CTA et ponctuation, chacun avec le nombre de posts analysés et la date ; tableau de comparaison et validation ; section Règles éditoriales (activation par case, listes éditables, motifs) réservée à l'administrateur.
- Composants `components/ui/{tabs,badge,input}.tsx`, hooks `useRepository` et `useActiveUser`.
- **Seed v3** : ajout de la règle « Lexique des appels à l'action » (éditable comme les autres listes).

### Validation

- `typecheck`, `lint`, `format:check`, `build` : OK, sans avertissement.
- `npm run test` : 203 tests (15 fichiers). Corpus de 20 publications fixtures : emojis (💥 12, 60 % des posts), hashtags, CTA, n-grammes, patrons d'accroche, structures, médianes et p90 vérifiés ; démos, non-références et DAILY exclus ; niveau de confiance selon la taille. Un corpus de 3 publications donne `insufficient` et aucune expression « À varier ».
- `npm run test:e2e` : 7 scénarios, dont 3 nouveaux sur l'écran ADN (corpus insuffisant, profil mesuré puis validé, règles modifiées et conservées après actualisation).
- Captures vérifiées à 1440 px et 390 px.

### Décisions et écarts

1. **Phrases répétées signalées entières.** Une phrase de 4 mots ou plus présente dans plus de 25 % des posts apparaît dans « À varier » d'un seul bloc, au lieu de 3 ou 4 n-grammes qui se chevauchent. Les n-grammes, eux, restent calculés et stockés comme le prévoit la section 8.3.
2. **N-grammes utiles.** Une expression ne commence ni ne finit par un mot vide (« ko de », « a la fin » sont écartés). Les noms connus, la marque, les nombres, les emojis, les liens et la ponctuation coupent les expressions : un nom de combattant n'est jamais signalé comme expression à varier.
3. **Noms connus** : nom complet, nom de famille et surnom des fiches combattants ; nom des événements, avec et sans numéro. « HEXAGONE MMA » suivi d'un numéro devient toujours {EVENT}. Les prénoms seuls ne sont pas remplacés (trop ambigus).
4. **Profil avec démos non validable.** Il reste consultable, avec un bandeau, mais ne peut pas alimenter les moteurs (règle 1.2).
5. **Onglet « Comparer »** : nouveau profil proposé face au profil actif du mode choisi, puis validation (section 8.8). Sans profil actif, rien n'est marqué « modifié ».
6. **Historique des profils** : tous les profils validés sont gardés ; seules les 5 dernières propositions par mode sont conservées.
7. **Valeurs par défaut** (`DEFAULT_STYLE_BY_MODE` dans `rules.ts`) : estimations de départ (LIVE : 160 caractères, 4 lignes, 2 emojis ; DAILY : 380 caractères, 7 lignes, 3 emojis), utilisées tant qu'aucun profil suffisant n'est validé.
8. **Lexique CTA** stocké comme règle éditoriale (type « consigne »), pour être modifiable au même endroit que les autres listes. « En direct » en fait partie (section 8.7) : en fin de post, une ligne de diffusion compte donc comme un CTA.
9. **Mots en capitales** : les mots de 3 lettres ou moins (KO, TKO, MMA) et la marque ne comptent pas, pour mesurer le ton « crié » et non les sigles.
10. **Schéma** : `ctas.top` accepte un `categoryId` (CTA le plus fréquent par catégorie, utile au moteur natif en section 10.5), comme `structures`.
11. **Écran sans navigation pour l'instant** : `/editorial` s'ouvre par son adresse. La barre latérale et le header arrivent en Phase 7.

### Fichiers créés ou modifiés

`lib/editorial/{stopwords-fr,stats,cta,structure,hook-pattern,style-extractor,profile-service,text-utils,rules}.ts`, `lib/platforms/counters.ts`, `lib/database/seed.ts`, `types/domain.ts`, `app/(workspace)/editorial/page.tsx`, `components/editorial/{EditorialPage,ProfilePanel,StyleProfileView,StatBlock,StatBar,CompareView,RulesSection,RuleEditor,ValuesEditor,index}.tsx`, `components/ui/{tabs,badge,input}.tsx`, `hooks/{useRepository,index}.ts`, `tests/fixtures/style-corpus.ts`, `tests/unit/editorial/{style-extractor,profile-service}.test.ts`, `tests/e2e/{helpers,phase3-editorial.spec}.ts`.

---

## Phase 2 : Catégories, règles éditoriales et linter (terminée le 20/11/2026)

### Livré

- **Registre des catégories** (`lib/categories/`) : 58 champs définis une seule fois (`fields.ts`), 12 catégories LIVE SHOW (`live.ts`) et 26 DAILY & MEDIA (`daily.ts`) conformes aux tableaux 7.2 et 7.3, avec libellé, emoji, raccourci (LIVE), champs requis et optionnels, présélections, consigne de ton et signature par défaut. Fonctions du registre (`registry.ts`) : disposition du formulaire (requis / affichés d'emblée / « Plus de détails »), visibilité conditionnelle (`showIf`), bascule du vainqueur entre les deux combattants, options lues dans les réglages ou la fight card, présélections, validation du brief avec message précis par champ, masque de temps m:ss (« 312 » → « 3:12 »).
- **Règles éditoriales** (`lib/editorial/rules.ts`) : 13 règles intégrées (section 1.6), identifiants stables, ordre d'application, valeurs par défaut du style (seuil d'emojis 6, similarité d'accroche 0,7, fenêtre de 20 accroches).
- **Service des règles** (`lib/editorial/rule-service.ts`) : lecture triée, validation (motif, options, champs obligatoires selon le type), activation et modification réservées au rôle administrateur (`RulePermissionError`).
- **Linter** (`lib/editorial/linter.ts`), renvoie `{ text, fixes, warnings }` :
  - corrections : casse de la marque, « de HEXAGONE MMA », exception « ceinture / titre d'HEXAGONE MMA », règles de remplacement personnalisées, hashtags en double, espace insécable avant ! ? : ; et espaces doubles ;
  - avertissements (positionnés pour le surlignage) : surcharge d'emojis, accroche répétée, formules d'IA, « véritable » en ouverture, question finale sur catégorie factuelle, Samba Sima (suggestion), règles interdites ou exigées personnalisées, dépassement de limite plateforme et de nombre de hashtags ;
  - `formatFixSummary` : « 1 correction éditoriale appliquée ».
- **Plateformes** (`lib/platforms/`) : limites par réseau, compteur en graphèmes (`Intl.Segmenter`), comptage pondéré officiel de X (`twitter-text`).
- **Seed v2** : les règles intégrées sont réécrites dans les bases existantes, l'activation choisie par l'administrateur est conservée. Les étapes de seed manquantes s'appliquent à chaque démarrage, y compris après une restauration.
- `text-utils` complété : accroche, ensemble de mots, Jaccard, motif insensible aux accents et aux apostrophes.

### Validation

- `typecheck`, `lint`, `format:check`, `build` (sans avertissement) : OK.
- `npm run test` : 174 tests (13 fichiers). Les trois cas imposés passent : « la victoire d'HEXAGONE MMA » → « la victoire de HEXAGONE MMA » ; « la ceinture de HEXAGONE MMA » → « la ceinture d'HEXAGONE MMA » ; « le titre d'HEXAGONE MMA » inchangé. Chaque règle a ses tests, le linter est idempotent. Le registre expose 12 catégories LIVE et 26 DAILY, chacune avec au moins un champ requis.
- `npm run test:e2e` : 4 scénarios OK (inchangés).

### Décisions et écarts

1. **Règles de remplacement entièrement décrites par leur motif.** La fenêtre de 3 mots de l'exception « ceinture / titre » est exprimée par un lookbehind de longueur variable. Le linter applique donc les règles telles qu'elles sont stockées : un administrateur peut les modifier sans toucher au code. Champ `order` ajouté à `EditorialRule`.
2. **Ordre d'application** : casse de la marque d'abord (« d'Hexagone MMA » devient « d'HEXAGONE MMA »), puis « de HEXAGONE MMA », puis l'exception ceinture / titre, puis les doublons de hashtags, enfin les espaces. La section 7.4 numérote les règles sans imposer d'ordre.
3. **Majuscule conservée** : « D'HEXAGONE MMA » en début de phrase devient « De HEXAGONE MMA ». Le pluriel est couvert (« les ceintures d'HEXAGONE MMA »).
4. **Espace insécable** : U+00A0 avant ! ? ; et avant : suivi d'une espace. Les heures (20:30), le temps de combat (3:12) et les liens ne sont jamais modifiés. U+00A0 plutôt que l'espace fine U+202F, mieux rendue partout.
5. **Renommages de champs** : le titre d'article de `media_press` devient `articleTitle`, car `title` désigne déjà la bascule « combat pour le titre » de `daily_main_event` (un champ = une définition). Le champ `cta` de `daily_ticketing` n'est pas dupliqué : le CTA passe par le bloc CTA du brief (section 13.3, point 6).
6. **Extensions de `FieldDef`** : `helpText`, `multiple`, `allowCustom` (« Autre » en soumission), `pickFrom` (bascule du vainqueur), `timeFormat` (durée m:ss ou heure 20h30, les deux de type `time`), `inputMode`, `maxLength`, source d'options `event.fightCard`. `promote` est posé sur méthode, round, type de décision, type de soumission et position sur la carte : le parcours KO (vainqueur, perdant, round) tient sans ouvrir « Plus de détails ».
7. **Extensions de `CategoryDef`** : `fieldOptions` (KO / TKO seulement en `live_ko`, Main / Co-main en `daily_main_event`), `context` (positif, neutre, négatif), `disabledRules` (Samba Sima en `live_defeat`), `ticketingCta: false` (défaite, réaction). Présélections cachées transmises aux moteurs : méthode Soumission ou Décision pour `live_sub` et `live_decision`, type de média pour les 8 catégories médias.
8. **Contexte de la règle Samba Sima** : catégorie de contexte positif, Samba Sima absent des rôles perdants (perdant, challenger en défense de titre, combattant non vainqueur en résultat), aucun mot de défaite dans le texte. Catégories neutres exclues (ambiance, réaction, partenaire, communiqué, remerciements, annonce institutionnelle, programme).
9. **Formules d'IA** : la liste de la section 7.4 (« etc. ») est complétée de cinq formules courantes, modifiable par l'administrateur.
10. **Limites plateformes** : Instagram 2 200 caractères et 30 hashtags, Facebook 63 206, X 280 en comptage pondéré, TikTok 4 000. Valeurs publiques au moment de l'écriture, regroupées dans `lib/platforms/rules.ts` pour être revérifiées facilement.
11. **Écran des règles** : la section 7.4 renvoie à `/editorial`, détaillé en section 8.9 (Phase 3). La Phase 2 livre le stockage, la validation et le contrôle admin. L'écran arrive en Phase 3.

### Fichiers créés ou modifiés

`lib/categories/{types,fields,live,daily,registry,index}.ts`, `lib/editorial/{rules,rule-service,linter,text-utils}.ts`, `lib/platforms/{rules,counters}.ts`, `lib/database/{seed,bootstrap}.ts`, `types/domain.ts` (`EditorialRule.order`), `tests/unit/categories/registry.test.ts`, `tests/unit/editorial/{linter,rule-service}.test.ts`, `tests/unit/platforms/counters.test.ts`, `tests/unit/text-utils.test.ts`, `tests/unit/database/{seed,bootstrap}.test.ts`, `tests/fixtures/entities.ts`.

---

## Phase 1 : Schéma de données, persistance et exemples (terminée le 20/11/2026)

### Livré

- **Types de domaine** (`types/domain.ts`) : un schéma Zod par entité de la section 6.1 (Wording, Fighter, HexEvent, LiveSession, Brief, Variant, Revision, Generation, HashtagGroup, Signature, EditorialRule, StyleProfile complet selon 8.3, UserProfile, Settings), types dérivés par `z.infer`. `SettingsSchema.parse({})` donne une configuration complète (options rapides, seuils de coupure, poids de recherche...).
- **Utilitaires texte** (`lib/editorial/text-utils.ts`) : normalisation (minuscules, sans accents, sans emojis, apostrophes unifiées, espaces compactés), extraction des hashtags et des emojis (séquences ZWJ, drapeaux, touches et teintes comptés comme un seul emoji). La Phase 3 complètera ce module.
- **Fabrique de wordings** (`wording-factory.ts`) : calcule `textNormalized`, `contentHash` (SHA-256 via Web Crypto), emojis et hashtags.
- **Base Dexie** (`db.ts`) : les 12 tables de la section 6.2.
- **Repository** : interface `DataRepository` (`repository.ts`) et `DexieRepository`. Par entité : `list` (index, tri, pagination, filtre), `get`, `put` et `bulkPut` validés par Zod, `delete`, `search` (chaque mot doit être présent, sans accents ni casse), `count`. Plus : méta et réglages, `isEmpty`, `transaction`, `exportAll`, `importAll(snapshot, "merge" | "replace")`, notifications de changement.
- **Instantanés et migrations** (`snapshot.ts`, `migrations.ts`) : format JSON versionné (`schemaVersion`), migration pas à pas puis validation, messages d'erreur lisibles. v1 sans migration.
- **Données initiales** (`seed.ts`) : 6 wordings fictifs (KO court, nouveau champion, réaction ; annonce de combat, relais presse, billetterie), groupes de hashtags (seul `#HexagoneMMA` actif par défaut), les deux signatures, 13 règles éditoriales, fiche Samba Sima (nom et règle uniquement), utilisateur « Community Manager » admin, réglages par défaut. Exécution unique, sûre si deux onglets démarrent en même temps.
- **Synchro fichier** : `FileSyncService` (debounce 2 s, une écriture à la fois, désactivation propre), stockage serveur `file-store.server.ts` (écriture atomique, fiche résumé, rotation des 10 dernières sauvegardes), routes `POST /api/storage/snapshot` et `GET /api/storage/restore` (résumé, instantané complet, liste et lecture des sauvegardes).
- **Démarrage côté navigateur** (`components/data/DataBootstrap.tsx`, `lib/database/bootstrap.ts`) : base non vide → prête ; base vide et fichier trouvé → modale « Une sauvegarde locale du JJ/MM/AAAA HH:MM a été trouvée (N wordings). Restaurer ? » ; sinon seed. Bandeau d'erreur si IndexedDB est indisponible.
- Composants `components/ui/button.tsx` et `components/ui/alert-dialog.tsx` (shadcn adapté), store Zustand `stores/data.store.ts` (phase de démarrage, état de la synchro pour le futur header).
- `lib/database/supabase.README.md` : mapping des tables pour un futur `SupabaseRepository`.

### Validation

- `typecheck`, `lint`, `format:check` : OK. `build` : OK, sans avertissement.
- `npm run test` : 104 tests. Couvrent notamment `put/get/delete` sur chacune des 11 entités, le round-trip export → JSON → import → export identique, la fusion sans doublon, le remplacement avec sauvegarde obligatoire, la migration v1 d'un instantané vide, le seed, la route snapshot (fichier principal + sauvegarde créés, aucun champ `apiKey`, `key` ou `token`), la route restore, la synchro et le démarrage.
- `npm run test:e2e` : 4 scénarios. Persistance après actualisation (y compris une publication ajoutée hors de l'application), fichier local à jour, modale de restauration (Échap ne la ferme pas), « Restaurer » et « Ignorer ».

### Décisions et écarts

1. **Pas d'index IndexedDB sur les booléens.** IndexedDB n'accepte pas `true`/`false` comme clé : un index sur `isDemo`, `isReference` ou `active` resterait vide et `where("isDemo")` ne renverrait rien, sans erreur. Ces trois champs sont retirés des index (`DEXIE_SCHEMA_V1`) et filtrés en mémoire via `list({ filter })`. Le reste du schéma 6.2 est conforme.
2. **Méta exportées sous forme d'objet.** La table `meta` de Dexie a pour clé `key`. Dans les instantanés, les méta deviennent un objet `{ seedVersion, lastBackupAt, settings }` : aucun fichier ne contient de champ nommé `key`, conformément au critère de validation.
3. **Champs interdits refusés, pas filtrés.** La route snapshot rejette (422) tout instantané contenant un champ `apiKey`, `key`, `token`, `secret`, `password` ou `authorization`, à toute profondeur. Les schémas Zod retirent en plus tout champ inconnu à l'enregistrement.
4. **Sauvegardes horodatées espacées.** Avec un envoi toutes les 2 s, garder une sauvegarde par écriture ne couvrirait que les 20 dernières secondes. Une sauvegarde automatique est créée au plus toutes les 5 minutes (`STORAGE_BACKUP_INTERVAL_MS`), et systématiquement pour une raison explicite (`manual`, `pre-replace`). Les 10 plus récentes sont gardées.
5. **Protection contre l'écrasement.** Si un nouvel instantané contient moins de wordings que le fichier en place, l'ancien fichier est copié dans `backups/` avant d'être remplacé. « Ignorer » dans la modale renvoie aussi le fichier existant au serveur avec la raison `manual` : la copie est garantie avant le seed.
6. **Erreurs réseau tolérées.** Toute réponse d'erreur de la route désactive la synchro (section 3.2). Une coupure réseau (serveur de dev qui redémarre) passe en état « erreur » et ne désactive qu'après 3 échecs consécutifs.
7. **Images en base64.** La table `blobs` stocke les images (logo, visuel d'aperçu) en base64 et non en objet `Blob`, pour que les sauvegardes JSON restent complètes et relisibles.
8. **Ajouts aux schémas** : `Signature.requiresConfirmedSchedule` (signature « Diffusion détaillée »), `EditorialRule.description / flags / values` (listes éditables : formules d'IA, qualificatifs Samba Sima, catégories sans question finale), `order` sur les groupes de hashtags et les signatures (réordonnables, section 15.3), `StyleProfile.includesDemo`, action de révision `restore` (retour à une révision antérieure), valeur de brief en liste (sélections multiples). Les identifiants ne sont pas contraints au format UUID : les données initiales ont des identifiants fixes, ce qui rend le seed idempotent.
9. **Démos sans combattant lié.** Les noms fictifs (Yanis Fictif, Hugo Démo, Nina Exemple...) n'apparaissent que dans les textes. Aucune fiche combattant fictive n'est créée, pour ne pas polluer la base réelle.
10. **Variables d'environnement optionnelles** ajoutées à `.env.example` (commentées) : `STORAGE_DIR`, `STORAGE_MAX_BYTES`, `STORAGE_BACKUP_INTERVAL_MS`. Les tests e2e écrivent dans `.e2e-data/` (ignoré par git), jamais dans `data/`.
11. **Playwright en série** (`workers: 1`) : les scénarios partagent le dossier de sauvegarde du serveur.
12. **Avertissement Turbopack corrigé** : le chemin du dossier `data` est calculé à l'exécution, annoté `turbopackIgnore` pour éviter le traçage de tout le projet au build.
13. **Écriture des échappements Unicode.** L'outil d'écriture de fichiers convertit les séquences `\u…` en caractères bruts. Les expressions concernées passent par `new RegExp("...\\u…")` et les tests par `String.fromCodePoint`, pour garder un code source lisible.

### Fichiers créés ou modifiés

`types/domain.ts`, `types/index.ts`, `lib/editorial/text-utils.ts`, `lib/format.ts`, `lib/database/{db,repository,dexie-repository,snapshot,migrations,seed,hash,wording-factory,file-sync,file-store.server,client,bootstrap}.ts`, `lib/database/supabase.README.md`, `app/api/storage/snapshot/route.ts`, `app/api/storage/restore/route.ts`, `app/layout.tsx`, `components/data/{DataBootstrap,RestoreBackupDialog}.tsx`, `components/ui/{button,alert-dialog}.tsx`, `stores/data.store.ts`, `tests/setup.ts`, `tests/fixtures/entities.ts`, `tests/unit/text-utils.test.ts`, `tests/unit/database/*.test.ts` (7 fichiers), `tests/e2e/phase1-persistence.spec.ts`, `playwright.config.ts`, `.env.example`, `.gitignore`.

---

## Phase 0 : Setup du projet (terminée le 20/11/2026)

### Livré

- Projet Next.js 16.4 (App Router, TypeScript strict, ESLint, Tailwind CSS 4, pas de `src/`, alias `@/*`).
- Dépendances de la section 3.1 installées : zustand, dexie, dexie-react-hooks, zod, papaparse, exceljs, twitter-text, @anthropic-ai/sdk, openai, diff, lucide-react, radix-ui, class-variance-authority, clsx, tailwind-merge, geist. Dev : vitest, @vitejs/plugin-react, jsdom, Testing Library, fake-indexeddb (tests Dexie en Phase 1), @playwright/test, prettier + plugin Tailwind.
- Design system OCTOGON DARK dans `app/globals.css` : tokens bruts sur `:root`, bascule de `--accent` par `html[data-mode]`, exposition à Tailwind via `@theme inline`, rayons, échelle typographique 12/13/14/16/20/24, animation `on-air` (2 s, 60 à 100 %), utilitaire `accent-transition` (150 ms), anneau de focus `--accent`, respect de `prefers-reduced-motion`.
- shadcn/ui configuré : `components.json`, `lib/utils.ts` (`cn`).
- Arborescence de la section 3.3 : dossiers `components/*`, `lib/*`, `types`, `hooks`, `stores`, `tests/{unit,e2e,fixtures}`, chacun avec un `index.ts` qui documente son rôle et sa phase.
- Scripts : `dev`, `build`, `start`, `typecheck`, `lint`, `format` (+ `format:check`), `test` (+ `test:watch`), `test:e2e`.
- `.env.example` conforme à la section 5.6.
- `.gitignore` : variantes `.env*` (dont `.env*.local`) sauf `.env.example`, `/data`, `/playwright-report`, `/test-results`.
- `CLAUDE.md` (règles section 1, conventions 3.4, repères techniques) et ce fichier.
- Page d'accueil vide aux couleurs du thème, `lang="fr"`, `data-mode="live"`, icône hexagonale sobre (`app/icon.svg`).

### Fichiers créés ou modifiés

`PROMPT.md`, `CLAUDE.md`, `PROGRESS.md`, `README.md`, `.env.example`, `.gitignore`, `.prettierrc.json`, `.prettierignore`, `components.json`, `eslint.config.mjs`, `package.json`, `tsconfig.json`, `vitest.config.mts`, `playwright.config.ts`, `app/globals.css`, `app/layout.tsx`, `app/page.tsx`, `app/icon.svg`, `lib/utils.ts`, `tests/setup.ts`, `tests/unit/setup-phase0.test.ts`, `tests/e2e/phase0-theme.spec.ts`, les `index.ts` de l'arborescence.

### Validation

- `npm run typecheck` : OK.
- `npm run lint` : OK, 0 avertissement.
- `npm run test` : 17 tests OK (fusion de classes, valeur exacte des 14 tokens de la section 4.1, bascule de l'accent par mode).
- `npm run build` : OK.
- `npm run test:e2e` : OK. Le test lance `npm run dev` et vérifie dans Chromium le fond `rgb(10, 11, 14)`, le texte `rgb(243, 244, 246)`, l'accent `#E11D48` en LIVE puis `#D97706` en DAILY, et le chargement de Geist. Aucune erreur console.

### Décisions et écarts

1. **shadcn/ui initialisé à la main.** `npx shadcn init` appelle `ui.shadcn.com`, bloqué par le proxy réseau de l'environnement de développement (HTTP 403). `components.json` et `cn()` ont été écrits à la main, les dépendances Radix installées via le paquet unifié `radix-ui`. Les composants seront copiés dans `components/ui` au fil des phases, adaptés aux tokens. Le champ `style` de `components.json` est indicatif tant que le registre n'est pas joignable.
2. **Sens de `accent` dans les composants shadcn.** Chez shadcn, `accent` désigne une surface de survol. Ici, `accent` et `primary` désignent la couleur du mode actif (section 4.1). Les survols neutres utilisent le token ajouté `--subtle` (`#1A1E26`).
3. **Tokens ajoutés hors liste 4.1** : `--subtle` (survol) et `--accent-fg` (texte posé sur l'accent). Blanc sur `#D97706` donne un contraste de 3,2:1, sous le seuil AA : en DAILY, le texte sur l'accent est `#0A0B0E`. En LIVE, blanc sur `#E11D48` passe l'AA.
4. **Polices.** Geist Sans et Geist Mono via le paquet `geist`, qui s'appuie sur `next/font/local`. Pas de requête à Google Fonts au build ni à l'exécution, ce qui convient à un outil interne utilisable hors ligne. Inter est déclarée en police de secours dans la pile CSS, sans être téléchargée.
5. **`tailwind-merge` étendu** pour reconnaître `text-13` comme une taille. Sans cela, `cn("text-13", "text-muted-foreground")` supprimait la taille (vérifié, couvert par un test).
6. **Pages de routes non créées.** Les dossiers `app/(workspace)/*` et `app/api/*` seront créés dans leur phase respective. Les créer vides maintenant reviendrait à livrer des écrans décoratifs.
7. **`.gitignore` plus large que demandé** : tous les fichiers `.env*` sont ignorés (y compris `.env` qui pourrait contenir une clé), seul `.env.example` est versionné.
8. **Versions.** `@types/node` aligné sur Node 22 (exigé par Vitest 5). ESLint reste en v9, version supportée par `eslint-config-next` 16. `@playwright/test` épinglé en 1.63.0 pour utiliser le Chromium préinstallé de l'environnement. `uuid` forcé en `^11.1.1` via `overrides` pour corriger une vulnérabilité modérée remontée par `exceljs` ; lecture et écriture xlsx vérifiées après le changement. `npm audit` : 0 vulnérabilité.
9. **Next.js 16** : `cacheComponents` et `partialPrefetching` activés par le gabarit officiel, conservés. Le script `typecheck` lance `next typegen` avant `tsc` pour que les types globaux (`LayoutProps`) existent sur un clone neuf. `AGENTS.md` (généré par Next) est versionné et importé depuis `CLAUDE.md`.
10. **Cible TypeScript `ES2022`** (au lieu de ES2017) pour les expressions régulières Unicode (`\p{Extended_Pictographic}`, drapeau `u`) des phases 2 et 3.
11. **Config Vitest en `.mts`** pour éviter l'avertissement de chargement CommonJS de Vite 8.

### Points d'attention pour la suite

- Dépôt distant : https://github.com/essaireeeee/social-studio (branche `main`). Chaque commit de fin de phase y est poussé : le conteneur cloud de développement est éphémère.
- Le dossier local s'appelle `hexagone-social-studio`, le dépôt GitHub `social-studio`. Les deux désignent le même projet.
