# Refonte de l'interface : plan de travail

Préparé le 9 décembre 2026. Rien n'est encore branché dans l'application : ce dossier sert de mémoire pour la mise en œuvre. Il réunit les sources récupérées, le diagnostic de l'interface actuelle, les choix techniques et un découpage en lots.

Les règles de `CLAUDE.md` restent prioritaires sur tout ce qui suit. La refonte change l'apparence et l'ergonomie, pas les règles métier.

## 1. Ce qui est dans ce dossier

| Chemin                                                     | Contenu                                                                            | Licence |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------------- | ------- |
| `sources/shadcn-ui/ui/`                                    | 61 composants shadcn/ui v4, style new-york (accordion → tooltip)                   | MIT     |
| `sources/shadcn-ui/globals.css`                            | Thème v4 complet (OKLCH, sidebar, charts)                                          | MIT     |
| `sources/shadcn-ui/_registry.ui.ts`, `_registry.blocks.ts` | Manifestes du registre : dépendances de chaque composant et bloc                   | MIT     |
| `sources/shadcn-ui/blocks/dashboard-01/`                   | Tableau de bord complet : sidebar, cartes de chiffres, graphique, table            | MIT     |
| `sources/shadcn-ui/blocks/sidebar-07/`                     | Sidebar repliable en icônes, sélecteur d'équipe en tête                            | MIT     |
| `sources/shadcn-ui/blocks/sidebar-08/`                     | Sidebar « inset » (contenu dans une carte)                                         | MIT     |
| `sources/shadcn-ui/blocks/sidebar-16/`                     | Sidebar sous une barre d'en-tête fixe                                              | MIT     |
| `sources/shadcn-ui/hooks/use-mobile.ts`, `lib/utils.ts`    | Utilitaires appelés par les composants                                             | MIT     |
| `references/shadcn-admin/`                                 | README, licence et capture du template d'administration                            | MIT     |
| `references/big-calendar/`                                 | README, licence et 5 captures d'un calendrier (mois, semaine, jour, année, agenda) | MIT     |

Ces fichiers sont ignorés par `tsc`, ESLint et Prettier (`tsconfig.json`, `eslint.config.mjs`, `.prettierignore`). Ils ne compilent pas en l'état : ils importent `cn` depuis `"cn"` et leurs voisins depuis `@/registry/new-york-v4/...`. On ne les importe jamais directement : on copie un fichier dans `components/ui/`, on l'adapte, on le teste.

Le code de big-calendar et de shadcn-admin n'a pas été récupéré (codeload.github.com bloqué depuis l'environnement). Les README décrivent leur structure ; les captures suffisent pour la direction visuelle.

## 2. Diagnostic de l'interface actuelle

Tiré des captures `tests/screenshots/` (desktop et iPhone, Jour et Nuit).

- **Barre Session Live.** Affichée en permanence en mode LIVE, sur tous les écrans. Sur iPhone, elle s'empile sous le grand titre et le sélecteur de mode : le contenu commence au tiers de l'écran.
- **Rouge partout.** L'accent du mode sert à la fois aux boutons principaux, aux puces actives, aux liens et aux badges. Plus rien ne ressort.
- **Studio trop dense.** Trois colonnes sans hiérarchie, beaucoup de puces, plus de neuf boutons d'action par variante.
- **Accueil mobile peu informatif.** Les cartes LIVE / DAILY occupent l'écran, l'information utile (à valider, planifié aujourd'hui, idées) arrive tard. Le bouton flottant recouvre du contenu.
- **Cartes Idées.** Quatre boutons par carte, qui passent à la ligne.
- **Listes.** Bibliothèque, Historique et fiches n'ont ni tri par colonne ni sélection multiple : tout passe par des filtres et des boutons.

## 3. Choix techniques

### Base : shadcn/ui v4 (new-york)

Le choix le plus simple, parce que l'application utilise déjà la même pile : `radix-ui` 1.8 (paquet unique), Tailwind v4, `class-variance-authority`, `tailwind-merge`, `lucide-react`, `vaul`, `next-themes`, `tw-animate-css`. Les composants v4 posent des attributs `data-slot` et s'importent depuis `radix-ui`, comme les nôtres. Aucune dépendance lourde à ajouter pour les primitives.

### Paquets à ajouter

Vérifiés le 9 décembre 2026 (`npm view`, installation à blanc sans conflit de dépendances pairs avec React 19.3).

| Paquet                   | Version | Licence | Usage                                      | Lot |
| ------------------------ | ------- | ------- | ------------------------------------------ | --- |
| `sonner`                 | 2.0.8   | MIT     | Bannières (remplace `toaster`)             | R1  |
| `cmdk`                   | 1.1.1   | MIT     | Palette Ctrl+K, combobox combattants       | R1  |
| `react-day-picker`       | 10.0.2  | MIT     | Sélecteur de date                          | R6  |
| `react-resizable-panels` | 4.27.2  | MIT     | Colonnes redimensionnables du Studio       | R4  |
| `@tanstack/react-table`  | 9.3.1   | MIT     | Tables triables (Bibliothèque, Historique) | R5  |
| `recharts`               | 3.x     | MIT     | Graphiques d'engagement (si données)       | R3  |
| `@axe-core/playwright`   | 4.14.1  | MPL-2.0 | Audit d'accessibilité en e2e (dev)         | R8  |

Points à vérifier au moment de l'installation :

- `calendar.tsx` est écrit pour `react-day-picker@latest`. La v10 est sortie ; si le composant casse, épingler `^9`.
- `chart.tsx` vise `recharts@3.8.0` d'après le registre ; la dernière version est 3.11.3. Tester le composant avant de monter de version. `react-is` doit être présent.
- Les blocs (`dashboard-01`) utilisent `@tabler/icons-react` : remplacer par `lucide-react` (règle V2). Ils utilisent aussi `@dnd-kit/sortable`, `@dnd-kit/modifiers` et `@dnd-kit/utilities`, absents du projet (seul `@dnd-kit/core` 6.3.1 est installé). Installation à blanc de ces trois paquets et de `@tanstack/react-table` : sans conflit.

### Options, hors du périmètre de base

- **Éditeur riche** : `@tiptap/react` 3.x (MIT). Seulement si le CM en a besoin ; aujourd'hui un `textarea` suffit et les zones protégées de l'Atelier Français dépendent du texte brut.
- **Correcteur orthographique hors ligne** : `nspell` 2.1.5 (MIT) + `dictionary-fr` 3.0.0 (MPL-2.0, dictionnaire chargé comme donnée, non modifié). Mesuré : 1,4 Mo, 4 s de chargement, 18 mots vérifiés en 1 s (les suggestions coûtent le plus cher). Corrections justes (« cienture » → « ceinture », « soumision » → « soumission »). « TKO » est signalé à tort : ajouter un lexique MMA par `add()`. Conclusion : Web Worker, chargement différé, suggestions à la demande seulement. S'intègre comme couche de `checkLocal`, après les zones protégées.
- **Installation et mobile, plus tard** : Electron ou Tauri pour remplacer le `.bat` Windows ; Capacitor pour de vraies notifications sur téléphone ; `@serwist/next` 9.6.0 (MIT) pour remplacer `public/sw.js` écrit à la main ; Dexie Cloud pour une synchronisation entre appareils (service payant, à arbitrer).

### Références visuelles

- **shadcn-admin** (MIT) : organisation sidebar + en-tête, pages de réglages, tables. Modèle principal pour le desktop.
- **big-calendar** (MIT) : en-tête de calendrier, vues mois / semaine / jour / année / agenda, glisser-déposer. Modèle pour l'écran Calendrier. Stack Next 14 et Tailwind v3 : on reprend l'idée, pas le code.
- **Midday** et **Postiz** (AGPL-3.0) : inspiration visuelle seulement (tableau de bord sobre pour Midday, calendrier de publication pour Postiz). Aucune ligne de code copiée.

## 4. Adapter les tokens sans casser l'existant

Les composants shadcn lisent des noms de couleurs que l'application définit déjà dans `app/globals.css`, mais pas toujours avec le même sens. C'est le piège principal.

| Classe shadcn                                                                                     | Sens chez shadcn              | Valeur actuelle chez nous                         | Décision                                                                                                                                                                                                                                 |
| ------------------------------------------------------------------------------------------------- | ----------------------------- | ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bg-accent`, `text-accent-foreground`                                                             | Fond neutre de survol         | Remplissage rouge ou orange du mode, texte blanc  | Dans chaque composant importé, remplacer par `bg-fill` / `text-label`. Ne pas toucher à notre `bg-accent` (utilisé partout). 14 composants concernés.                                                                                    |
| `bg-primary`                                                                                      | Bouton principal              | Remplissage du mode                               | Garder. C'est la variante réservée à l'action principale de l'écran.                                                                                                                                                                     |
| `bg-destructive` + `text-white`                                                                   | Bouton de suppression         | `--danger-text` (illisible sous du blanc en Nuit) | Fait en R0 : `destructive` reste une couleur de texte ; un bouton plein utilise `bg-danger-fill` (paire `on-fill` / `danger-fill` déjà testée). La règle `bouton-destructif` de `lib/design/sobriety.ts` refuse `bg-destructive` opaque. |
| `bg-muted`, `text-muted-foreground`, `bg-secondary`, `border`, `input`, `ring`, `card`, `popover` | Neutres                       | Déjà alias de nos tokens                          | Rien à faire.                                                                                                                                                                                                                            |
| `sidebar-*`, `chart-1..5`                                                                         | Sidebar, séries de graphiques | Absents                                           | `sidebar-*` ajoutés en R0, en alias de nos tokens (survol `--fill`). `chart-1` et `chart-2` ajoutés en R3 (couleurs des modes, palette validée). `destructive-foreground` n'est lu par aucun composant v4 : pas ajouté.                  |
| `dark:`                                                                                           | Classe `.dark`                | `@custom-variant dark` sur `data-theme="dark"`    | Rien à faire, déjà compatible.                                                                                                                                                                                                           |

On ne reprend pas les imports de tête du `globals.css` de shadcn (`shadcn/tailwind.css`, `legacy-themes.css`) ni ses polices : la pile système reste la règle. On ne reprend que les variables de rayon si on change les arrondis.

Règle du matériau translucide inchangée : `bar-material` sur la barre de navigation, la tab bar et le fond des sheets, nulle part ailleurs. La sidebar shadcn est opaque.

## 5. Correspondance des composants

Principe : on garde l'API publique de chaque composant de `components/ui/` (noms exportés, props) et on remplace l'intérieur. Les appelants ne bougent pas, les noms accessibles non plus, les e2e restent verts.

| Actuel (`components/ui/`)                                                                                    | Remplacement                                | Remarque                                                                                                                      |
| ------------------------------------------------------------------------------------------------------------ | ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `button`                                                                                                     | `button`                                    | Ajouter les tailles `icon-sm` / `icon-lg` de v4.                                                                              |
| `badge`, `kbd`, `skeleton`, `tooltip`, `switch`, `textarea`, `input`, `tabs`, `context-menu`, `alert-dialog` | Homonymes shadcn                            | Remplacement direct.                                                                                                          |
| `dialog`, `sheet`                                                                                            | `dialog`, `drawer`, `sheet`                 | Garder le comportement actuel : sheet vaul sur mobile, dialogue 560 px ailleurs. `drawer` shadcn est déjà construit sur vaul. |
| `action-sheet`                                                                                               | `alert-dialog` (desktop), `drawer` (mobile) | `ConfirmDialog` reste le point d'entrée unique pour les suppressions.                                                         |
| `segmented`                                                                                                  | `toggle-group` (choix exclusif) ou `tabs`   | Choisir selon l'usage : filtre → toggle-group, changement de vue → tabs.                                                      |
| `picker`                                                                                                     | `select` ou `native-select`                 | `native-select` sur mobile pour la roue système.                                                                              |
| `search-field`                                                                                               | `input-group`                               | Icône et bouton d'effacement dans le groupe.                                                                                  |
| `form-field`, `form-group`                                                                                   | `field`                                     | Libellé, description, erreur.                                                                                                 |
| `grouped-list` (`GroupedSection` / `Cell`)                                                                   | `item` + `card`                             | Garder l'aspect « liste groupée » sur mobile.                                                                                 |
| `empty-state`                                                                                                | `empty`                                     |                                                                                                                               |
| `toaster`                                                                                                    | `sonner`                                    | Garder la signature `toast(message, tone, action?)` en enveloppe.                                                             |
| `chip`                                                                                                       | `badge` cliquable ou `toggle`               |                                                                                                                               |
| `stepper`                                                                                                    | `button-group`                              |                                                                                                                               |
| `swipe-actions`, `fab`                                                                                       | Gardés                                      | Pas d'équivalent shadcn. Réduire l'usage du FAB (voir lot R3).                                                                |
| Palette (`components/layout/CommandSearch`)                                                                  | `command` (cmdk)                            | La logique reste dans `lib/shell/commands.ts`.                                                                                |
| —                                                                                                            | `dropdown-menu`                             | Nouveau : menu « Plus d'actions » des variantes et des cartes.                                                                |
| —                                                                                                            | `sidebar`                                   | Nouveau : remplace `Sidebar` iPadOS sur desktop.                                                                              |
| —                                                                                                            | `resizable`                                 | Nouveau : colonnes du Studio.                                                                                                 |
| —                                                                                                            | `calendar`, `popover`                       | Nouveau : champs de date.                                                                                                     |
| —                                                                                                            | `table` + `@tanstack/react-table`           | Nouveau : listes triables.                                                                                                    |

## 6. Direction écran par écran

**Shell.** Sur desktop, sidebar shadcn repliable en icônes (modèle `sidebar-07`). En tête de sidebar, le sélecteur LIVE SHOW / DAILY & MEDIA prend la place du sélecteur d'équipe. Sur mobile, la tab bar actuelle reste. La barre Session Live devient une pastille dans la barre de navigation (événement + combat en cours) qui ouvre une sheet ; elle ne prend plus de hauteur.

**Accueil.** Modèle `dashboard-01` : une rangée de cartes de chiffres en tête (à valider, planifié aujourd'hui, idées du jour, campagnes en cours), puis l'agenda du jour, puis les idées. Ces chiffres sont des comptes de la base, pas des statistiques de performance. Le graphique d'engagement n'apparaît que si le CM a saisi ou importé au moins 8 posts mesurés ; sinon, pas de graphique.

**Studio.** Trois panneaux redimensionnables sur desktop (brief, textes, aperçu), brief repliable. Par variante, deux boutons visibles (Copier, Valider) et le reste dans un menu « Plus d'actions ». Un seul bouton rouge par écran : Générer. Sur mobile, les onglets actuels restent.

**Calendrier.** En-tête à la big-calendar : navigation, titre de période, sélecteur de vue. Les vues existantes gardent leur logique (`lib/calendar/`). Champs de date avec `calendar` + `popover`.

**Bibliothèque, Historique.** Table triable avec sélection multiple et actions groupées sur desktop. Les listes virtualisées restent sur mobile. La recherche passe toujours par `queryLibrary`.

**Idées.** Une action principale par carte (Ouvrir dans le Studio), le reste dans un menu. La source reste visible sur la carte.

**Combattants, Événements, Hashtags.** Liste à gauche, fiche à droite sur desktop. Date de mise à jour et badge « À vérifier » toujours visibles.

**Paramètres.** Modèle shadcn-admin : navigation verticale des sections, formulaires en `field`.

## 7. Découpage en lots

R10 ne dépend d'aucun autre lot : il peut passer avant si l'installation actuelle gêne au quotidien. Chaque lot se termine par `npm run typecheck`, `npm run lint`, `npm run test` et `npm run test:scenarios` au vert, puis un commit `refonte-RN: <résumé>`.

| Lot | Contenu                                                                                                                                                                                                                                                                                                                                                            | Critère de fin                                                                                       |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| R0  | Fait le 09/12/2026 : tokens `sidebar-*`, décision sur `destructive`, règles de sobriété testées, `sonner` et `cmdk` installés, règle « Interface » de `CLAUDE.md` amendée                                                                                                                                                                                          | Aucun changement visible ; tests au vert                                                             |
| R1  | Fait le 09/12/2026 : primitives restylées en place (rayons, bordures, accent neutre, focus gris), bannières sur `sonner`. Reste par écran : liste ci-dessous                                                                                                                                                                                                       | API inchangée, 26 scénarios verts                                                                    |
| R2  | Fait le 09/12/2026 : barre latérale repliable en icônes, sélecteur de mode en tête, pastille Session Live, palette sur `cmdk`, fil d'Ariane sur ordinateur                                                                                                                                                                                                         | Navigation clavier et palette testées en e2e                                                         |
| R3  | Fait le 09/12/2026 : chiffres du jour, agenda et idées, graphique d'engagement (`recharts`, seuil de 8 publications mesurées), tokens `chart-1` / `chart-2`, `Fab` retiré de l'Accueil                                                                                                                                                                             | Aucun chiffre non issu de la base ; graphique absent sans relevés                                    |
| R4  | Fait le 10/12/2026 : trois panneaux redimensionnables (`react-resizable-panels`), brief repliable, Copier et Valider visibles par variante, le reste dans « Plus d'actions », Générer seul bouton plein                                                                                                                                                            | Scénarios V1 (01 à 15) verts                                                                         |
| R5  | Fait le 10/12/2026 : Bibliothèque en table dès 1 280 px (tri par colonne, cases à cocher, Maj+clic, actions groupées), Historique en table triable avec « Ajouter comme référence » groupé (`@tanstack/react-table`)                                                                                                                                               | Tri, sélection, actions groupées couverts en e2e                                                     |
| R6  | Fait le 10/12/2026 : en-tête du calendrier sur une ligne, « aujourd'hui » neutre, `DateField` (champ natif + calendrier `react-day-picker` 10), une action visible par idée, sélections des fiches en gris                                                                                                                                                         | Scénarios V2 (16 à 26) verts                                                                         |
| R7  | Fait le 10/12/2026 : en-tête commun aux sections des Paramètres (`SettingsScreen`), cartes et listes bordées, plus aucun `squircle` (règle `coins-continus`) ni case à cocher colorée (règle `case-coloree`), étapes de campagne à trois actions et un menu, menu « ⋯ » et popovers de l'Atelier sur `components/ui/`                                              | Plus aucun ancien composant importé                                                                  |
| R8  | Fait le 11/12/2026 : `@axe-core/playwright` sur les 25 écrans, menus et fenêtres (téléphone et ordinateur, Jour et Nuit, LIVE et DAILY) dans `refonte-r8-a11y.spec.ts` ; six violations graves corrigées (contraste des étapes retirées, touche du bouton Générer, « requis », noms des versions et du calendrier, menus non modaux) ; captures régénérées, README | Zéro violation axe « serious » ou « critical »                                                       |
| R9  | Correcteur orthographique hors ligne (section 10)                                                                                                                                                                                                                                                                                                                  | Aucun mot correct du corpus MMA signalé à tort ; saisie fluide pendant le chargement du dictionnaire |
| R10 | Application Windows installable (section 10)                                                                                                                                                                                                                                                                                                                       | Installeur testé sur un PC Windows : données, sauvegarde fichier, IA et flux RSS fonctionnent        |

### Reste à reprendre dans les écrans après R1

R1 a changé les primitives ; ces écrans posent encore la couleur du mode ou `squircle` eux-mêmes. Chaque lot les reprend.

| Lot | Fichiers (`components/`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R2  | Fait (lien d'évitement, sélecteur de mode, menu « ⋯ »).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| R3  | Fait (Accueil sans `squircle`, `Fab` gardé sur Bibliothèque, Calendrier et Campagnes, seule action principale de ces écrans sur téléphone).                                                                                                                                                                                                                                                                                                                                                                                                                                |
| R4  | Fait (mention « requis » en gris, catégories et retouches sans emojis, sélection neutre, « Valider » et « Corriger » en boutons secondaires, fenêtres du correcteur bordées ; `calendar/CalendarLinkBanner` repris avec la bannière de campagne).                                                                                                                                                                                                                                                                                                                          |
| R5  | Fait (étapes d'import et cases à cocher neutres, cartes bordées sans `squircle` ni emoji, « Ajouter comme référence » en bouton secondaire, `WordingMenu` et `LibraryToolbar` sur `ui/dropdown-menu`).                                                                                                                                                                                                                                                                                                                                                                     |
| R6  | Fait (repère « aujourd'hui » neutre dans les vues Mois, Semaine et Jour, « Vu » et « Publié » en boutons secondaires, filtres sans bouton plein, cibles de dépôt grises, « Rédiger » en contour avec le reste dans « Plus d'actions », sélections et zones de dépôt des fiches en gris ; cases à cocher des événements, hashtags et signatures neutres, avancé de R7).                                                                                                                                                                                                     |
| R7  | Fait (cartes de `settings/` et `editorial/` bordées, cases à cocher neutres, angles du storyline et moteur choisi en gris, « Accepter » et « Valider le storyline » en boutons secondaires, Modifier et Retirer d'une étape dans « Plus d'actions », barre des points faibles grise, liens neutres, `MoreMenu`, `FrenchBadge` et `FrenchAwareTextarea` sur `ui/dropdown-menu` et `ui/popover`). Plus aucun import direct de `radix-ui`, `vaul`, `cmdk` ou `sonner` hors de `components/ui/` (et de l'enveloppe `toast`), vérifié par `tests/unit/design/sobriety.test.ts`. |

## 8. Ce qui ne bouge pas

- Les noms accessibles (rôles, libellés de boutons, titres) utilisés par les e2e. Si un libellé doit changer, mettre à jour le test dans le même commit et le noter dans `PROGRESS.md`.
- 250 lignes maximum par composant. `data-table.tsx` de dashboard-01 en fait 816 : le découper.
- Icônes `lucide-react`, pile de polices système, pas de SF Symbols.
- Aucun bouton décoratif : une action non branchée n'apparaît pas ou porte « Bientôt disponible ».
- Bandeau « Simulation éditoriale » permanent sur l'aperçu, badge des exemples fictifs, quatre statuts distincts.

## 9. Risques

- `vaul` (1.1.2) et `@dnd-kit/core` (6.3.1) n'ont pas eu de version depuis décembre 2024. Ils marchent avec React 19.3 ; surveiller à chaque montée de React.
- `react-day-picker` 10 est récent : le `calendar.tsx` du registre peut ne pas suivre.
- Le sens de `bg-accent` diffère entre shadcn et l'application (section 4). Un composant copié sans adaptation rendra ses survols en rouge.
- La refonte touche tous les écrans : faire tourner `test:scenarios` à chaque lot, pas seulement à la fin.

## 10. Décisions du CM (9 décembre 2026)

### Direction visuelle : « plus propre et moins IA »

Interface de type tableau de bord sur ordinateur (sidebar + contenu, modèle shadcn-admin), listes et tab bar conservées sur mobile. Ce qui donne l'air « fait par une IA », et qu'on retire :

- dégradés, halos, lueurs, ombres larges ;
- coins très arrondis partout, cartes dans des cartes ;
- badges, pastilles et puces en surnombre ;
- icônes décoratives, emojis dans l'interface ;
- couleurs vives multiples sur un même écran ;
- textes d'interface bavards (« Découvrez… », « Boostez… »).

Ce qu'on vise :

- fonds neutres, surfaces plates séparées par des bordures de 1 px ;
- une seule couleur d'accent par mode ;
- hiérarchie portée par la typographie (taille, graisse, gris) plutôt que par la couleur ;
- espacements sur une grille de 4 px, rayons de 6 à 8 px ;
- icônes seulement quand elles portent un sens, libellés courts.

Références : shadcn-admin, Midday (inspiration seulement), Linear.

Conséquence : amender la section « Interface iOS » de `CLAUDE.md` en R0. Ce qui reste : `lucide-react`, pile de polices système, translucidité limitée aux barres et au fond des sheets. Ce qui change : la sidebar iPadOS cède la place à la sidebar shadcn sur ordinateur.

### Couleur d'accent

Le CM laisse le choix, à condition que l'ensemble soit harmonieux. Décision :

- le rouge (LIVE) ou l'orange (DAILY) ne sert qu'à l'action principale de l'écran et aux états « en direct » ;
- tout le reste est en neutres : boutons secondaires, puces actives, liens, onglets ;
- statuts (succès, alerte, erreur) en teintes désaturées, toujours accompagnés d'un libellé.

### Correcteur hors ligne : oui, lot R9

`nspell` + `dictionary-fr` dans un Web Worker, chargé à la première saisie. Lexique MMA ajouté par `add()` (TKO, ground and pound, noms des combattants des fiches…). S'intègre à `checkLocal` après les zones protégées, avec la même présentation que les autres alertes. Suggestions calculées à la demande seulement (le coût est là). Fixtures : corpus MMA sans faux positif, quelques fautes réelles détectées.

### Installation Windows : vraie application, lot R10

Choix : **Electron + serveur Next autonome**. Tauri demanderait d'embarquer Node à côté pour les routes serveur (sauvegarde fichier, IA, flux RSS) : plus de pièces pour le même résultat.

- `output: "standalone"` dans `next.config.ts`. Le processus principal d'Electron lance `server.js` avec le Node d'Electron (`utilityProcess.fork`), puis ouvre la fenêtre sur `http://127.0.0.1:<port>`.
- **Port fixe.** IndexedDB est rattaché à l'origine : si le port change, les données semblent disparaître. Si le port est pris, message clair, pas de port au hasard.
- **Données** : `STORAGE_DIR` (déjà lu par `file-store.server.ts`) pointé sur le dossier de l'application (`app.getPath("userData")`).
- **Reprise des données actuelles** : copier l'ancien dossier `data/` dans ce dossier ; la modale de restauration existante propose alors de tout reprendre. Sinon, export JSON puis import depuis Paramètres > Données.
- **Clés API** : la règle tient. Soit un fichier d'environnement dans le dossier de l'application, lu au démarrage (équivalent de `.env.local`), soit `ALLOW_CLIENT_KEYS=true` avec la clé de session. Aucune clé saisie dans l'interface n'est écrite sur le disque. À trancher en R10.
- **Fabrication de l'installeur** : `electron-builder` (MIT), cible NSIS. Il faut Windows (ou Wine, absent de l'environnement de développement). Deux voies : un workflow GitHub Actions sur `windows-latest` qui produit l'installeur, ou `npm run dist:win` lancé sur le PC du CM. Pousser un workflow peut exiger un jeton GitHub avec le droit `workflow`.
- **Installeur non signé** : Windows affichera « Windows a protégé votre ordinateur ». Il faut cliquer sur « Informations complémentaires », puis « Exécuter quand même ». Un certificat de signature est payant : à voir plus tard.
- **Plus tard** : mises à jour automatiques (`electron-updater` sur les Releases GitHub), fournisseur IA local Ollama (voir `docs/outils-cm.md`).
- Le `.bat` reste en secours jusqu'à ce que l'installeur ait tourné sur le PC du CM.
