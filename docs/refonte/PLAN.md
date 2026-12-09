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

| Classe shadcn                                                                                     | Sens chez shadcn              | Valeur actuelle chez nous                         | Décision                                                                                                                                              |
| ------------------------------------------------------------------------------------------------- | ----------------------------- | ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bg-accent`, `text-accent-foreground`                                                             | Fond neutre de survol         | Remplissage rouge ou orange du mode, texte blanc  | Dans chaque composant importé, remplacer par `bg-fill` / `text-label`. Ne pas toucher à notre `bg-accent` (utilisé partout). 14 composants concernés. |
| `bg-primary`                                                                                      | Bouton principal              | Remplissage du mode                               | Garder. C'est la variante réservée à l'action principale de l'écran.                                                                                  |
| `bg-destructive` + `text-white`                                                                   | Bouton de suppression         | `--danger-text` (illisible sous du blanc en Nuit) | Pointer la variante sur `bg-danger-fill`. Ajouter la paire à `contrastPairs()`.                                                                       |
| `bg-muted`, `text-muted-foreground`, `bg-secondary`, `border`, `input`, `ring`, `card`, `popover` | Neutres                       | Déjà alias de nos tokens                          | Rien à faire.                                                                                                                                         |
| `sidebar-*`, `chart-1..5`, `destructive-foreground`                                               | Sidebar, séries de graphiques | Absents                                           | Ajouter dans `@theme inline`, en alias de nos tokens (`--sidebar` → `--surface`, etc.).                                                               |
| `dark:`                                                                                           | Classe `.dark`                | `@custom-variant dark` sur `data-theme="dark"`    | Rien à faire, déjà compatible.                                                                                                                        |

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

Chaque lot se termine par `npm run typecheck`, `npm run lint`, `npm run test` et `npm run test:scenarios` au vert, puis un commit `refonte-RN: <résumé>`.

| Lot | Contenu                                                                                                            | Critère de fin                                                    |
| --- | ------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------- |
| R0  | Tokens manquants (`sidebar-*`, `chart-*`), variante destructive, paires de contraste, `sonner` et `cmdk` installés | Aucun changement visible ; test de contraste au vert              |
| R1  | Primitives (tableau de la section 5), une par commit si besoin                                                     | API inchangée, 26 scénarios verts                                 |
| R2  | Shell : sidebar, sélecteur de mode, pastille Session Live, palette `command`                                       | Navigation clavier et palette testées en e2e                      |
| R3  | Accueil                                                                                                            | Aucun chiffre non issu de la base ; graphique absent sans relevés |
| R4  | Studio : panneaux, menu d'actions, hiérarchie des boutons                                                          | Scénarios V1 (01 à 15) verts                                      |
| R5  | Bibliothèque et Historique en table                                                                                | Tri, sélection, actions groupées couverts en e2e                  |
| R6  | Calendrier, champs de date, Idées, fiches                                                                          | Scénarios V2 (16 à 26) verts                                      |
| R7  | Paramètres et écrans restants                                                                                      | Plus aucun ancien composant importé                               |
| R8  | Accessibilité (`@axe-core/playwright`), captures `npm run screenshots` régénérées, README                          | Zéro violation axe « serious » ou « critical »                    |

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

## 10. Décisions à prendre avec le CM avant R0

- **Direction visuelle.** Garder l'esprit iOS actuel (listes groupées, grands titres) habillé par shadcn, ou passer à une interface de type tableau de bord (shadcn-admin, Midday) sur desktop en gardant l'iOS sur mobile. La seconde option demande d'amender la section « Interface iOS » des règles V2.
- **Couleur d'accent.** Réduire le rouge à l'action principale et aux états LIVE, ou garder l'accent actuel.
- **Correcteur hors ligne.** Ajouter `nspell` maintenant ou plus tard.
- **Installation Windows.** Rester sur le `.bat` ou passer à une application installable (Electron ou Tauri).
