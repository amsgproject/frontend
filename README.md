# time-tracker-web-app

Application web (ordinateur et téléphone) du **système de gestion des pointages des professeurs** (projet Master 1 GL). Elle consomme l'API GraphQL du dépôt `time-tracker-api`, qui doit être démarrée pour que l'application fonctionne.

## Sommaire

1. Technologies et dépendances
2. Lancer le projet
3. Configuration
4. Utiliser l'application
5. Authentification côté front
6. Rôles et permissions
7. Structure du code
8. Règles à respecter
9. Tests et qualité
10. Déploiement (Docker Hub et Coolify)
11. État d'avancement

## 1. Technologies et dépendances

| Besoin                  | Outil                                                  |
| ----------------------- | ------------------------------------------------------ |
| Framework               | Angular 22, composants autonomes (standalone), signaux |
| Langage                 | TypeScript 6 (strict)                                  |
| Style                   | Tailwind CSS 4                                         |
| Permissions             | CASL (`@casl/ability`)                                 |
| Tests                   | Vitest avec jsdom                                      |
| Qualité                 | ESLint (angular-eslint), Prettier                      |
| Gestionnaire de paquets | npm 11                                                 |

### Dépendances d'exécution

| Paquet                                                                       | Version      | Pourquoi                                      |
| ---------------------------------------------------------------------------- | ------------ | --------------------------------------------- |
| `@angular/common`, `core`, `compiler`, `forms`, `platform-browser`, `router` | ^22.3        | cœur d'Angular, formulaires réactifs, routage |
| `@casl/ability`                                                              | 7.1.4 (figé) | mêmes règles de permissions que l'API         |
| `rxjs`                                                                       | ~7.8         | flux de données (requêtes HTTP)               |
| `qrcode`                                                                     | ^1.5         | dessine le QR tournant de la page `/borne`    |
| `tslib`                                                                      | ^2.3         | requis par TypeScript                         |

### Dépendances de développement

| Paquet                                                                                                | Rôle                        |
| ----------------------------------------------------------------------------------------------------- | --------------------------- |
| `@angular/cli`, `@angular/build`, `@angular/compiler-cli`                                             | commandes `ng`, compilation |
| `typescript` ~6.0                                                                                     | compilateur                 |
| `tailwindcss` ^4.1, `@tailwindcss/postcss`, `postcss`                                                 | style                       |
| `vitest` ^5, `jsdom` ^31                                                                              | tests unitaires             |
| `eslint` ^10, `angular-eslint` 22.8, `typescript-eslint` 8.72, `@eslint/js`, `eslint-config-prettier` | analyse statique            |
| `prettier` ^3.8                                                                                       | formatage                   |

Pas de bibliothèque de composants externe : les composants (modale, icônes, interrupteur, cadre d'authentification) sont dans `src/app/shared`.

### Ajouter une dépendance

- Prévenir l'équipe avant et justifier le besoin.
- Installer en version exacte pour les paquets sensibles : `npm install --save-exact --ignore-scripts <paquet>`.
- Lancer `npm test`, `npm run lint` et `npm run build`.
- Commiter `package.json` et `package-lock.json` ensemble, et mettre à jour les tableaux ci-dessus.

## 2. Lancer le projet

### Prérequis

- Node.js 20 ou plus (testé avec Node 24) et npm
- L'API `time-tracker-api` démarrée (voir son README) avec `ORIGINES_AUTORISEES` contenant `http://localhost:4200`

### Installation et démarrage

```bash
npm install
npm start          # équivalent de ng serve
```

L'application est servie sur `http://localhost:4200` et se recharge à chaque modification. Si le port 4200 est occupé : `npx ng serve --port 4300` (penser alors à ajouter cette origine dans `ORIGINES_AUTORISEES` de l'API).

### Ordre de démarrage complet

1. Base de données : `docker compose up -d` dans `time-tracker-api`.
2. API : `npm run start:dev` dans `time-tracker-api`, avec `ADMIN_EMAIL` renseigné dans son `.env` (le mot de passe temporaire est envoyé par courriel ou écrit dans les logs de l'API).
3. Front : `npm start` dans ce dépôt, puis ouvrir `http://localhost:4200` et se connecter.

## 3. Configuration

L'adresse de l'API se lit dans `public/config.js` (`window.__CONFIG__.apiUrl`), par défaut `http://localhost:3000/graphql`. Pour une autre API en local, modifier ce fichier. En production, le conteneur le réécrit à partir de la variable `API_URL` (section 10) : jamais d'adresse écrite dans le code.

Le fuseau horaire de l'école est dans `src/app/core/config/ecole.ts`.

Le front et l'API doivent être servis depuis le même site (même domaine enregistrable) : le cookie de session est `SameSite=Strict`.

## 4. Utiliser l'application

| Page                                                                       | Adresse                       | Accès                                                                |
| -------------------------------------------------------------------------- | ----------------------------- | -------------------------------------------------------------------- |
| Connexion                                                                  | `/connexion`                  | visiteur                                                             |
| Mot de passe oublié                                                        | `/mot-de-passe-oublie`        | visiteur                                                             |
| Nouveau mot de passe (lien reçu par courriel)                              | `/reinitialiser-mot-de-passe` | visiteur                                                             |
| Profil (informations, mot de passe)                                        | `/mon-profil`                 | connecté                                                             |
| Changement obligatoire du mot de passe                                     | `/changer-mot-de-passe`       | connecté, premier accès                                              |
| Tableau de bord                                                            | `/dashboard`                  | connecté                                                             |
| Professeurs (liste, fiche, création, modification)                         | `/professeurs`                | admin ; gestionnaire (crée et modifie, sans supprimer ni désactiver) |
| Gestionnaires (liste et fiche)                                             | `/gestionnaires`              | admin                                                                |
| Bornes (administration)                                                    | `/bornes`                     | admin                                                                |
| Paramétrage (QR des bornes, déconnexion des bornes, plage de pointage)     | `/parametrage`                | admin                                                                |
| Espace professeur : scan du QR d'une borne                                 | `/prof/scanner`               | professeur ; admin (pour essayer)                                    |
| Espace professeur : profil                                                 | `/prof/profil`                | professeur ; admin                                                   |
| Page de l'appareil de pointage (code d'appairage, puis QR tournant)        | `/borne`                      | publique : la borne s'identifie par son propre cookie                |
| Cours, classes, affectations, séances, pointages, facturation, paramétrage | `/cours`, `/classes`, ...     | selon les droits ; pages en préparation                              |

Première connexion d'un compte créé par un administrateur : le mot de passe reçu est temporaire, l'application impose d'en choisir un nouveau (12 caractères minimum, sans le nom ni l'e-mail). L'ancien mot de passe n'est pas redemandé à ce moment-là.

### L'espace professeur (application mobile installable)

Un professeur qui se connecte arrive sur `/prof/scanner` au lieu du tableau de bord (fonction `homeRoute`, utilisée par la connexion, le changement de mot de passe et les gardes). L'espace est pensé pour le téléphone : en-tête avec déconnexion, barre d'onglets en bas (Scanner, Profil), marges de sécurité des écrans à encoche.

- **Scan** : la caméra ne s'allume qu'au toucher du bouton « Scanner ». Elle lit alors le QR de la borne (bibliothèque `jsqr`, tout se passe sur l'appareil). Seul un contenu qui commence par `TT1.` est envoyé à l'API (`checkTerminalQr`) : le serveur vérifie la signature et la validité, le téléphone ne décide de rien. Pour l'instant le scan reconnaît la borne et affiche son nom et son emplacement, **sans enregistrer de pointage** (le pointage n'existe pas encore).
- **Caméra refusée ou absente** : message explicite, nouvelle tentative, ou envoi d'une photo du QR code.
- **Installation** : manifeste (`public/manifest.webmanifest`, icônes dans `public/icons/`) et service worker Angular (`ngsw-config.json`, actif en production seulement). Le service worker met en cache uniquement les fichiers de l'application : jamais les appels GraphQL ni `config.js`.
- **HTTPS obligatoire** : le navigateur n'autorise la caméra et l'installation qu'en HTTPS (ou sur `localhost`). Nginx autorise la caméra de la page (`Permissions-Policy: camera=(self)`) et sert `ngsw-worker.js`, `ngsw.json` et le manifeste sans cache.

### La page `/borne`

Ouverte sur l'appareil de pointage, elle n'a ni menu ni compte utilisateur :

1. Sans session, elle demande le code d'appairage (8 caractères, sensible à la casse) donné par l'administrateur dans la page Bornes.
2. L'API répond en posant un cookie HttpOnly : le code JavaScript ne voit jamais le jeton de la borne.
3. La page affiche ensuite uniquement le QR, avec le nom et l'emplacement de la borne. Elle le redemande à l'API à chaque rotation, d'après le temps restant calculé par le serveur (l'horloge de l'appareil ne compte pas).
4. Si l'API répond `TERMINAL_SESSION_INVALID` (borne déconnectée ou révoquée depuis la page Bornes, code régénéré, ou plus aucune activité pendant 7 jours), la page revient à la saisie du code avec un message. Une coupure réseau brève garde le QR affiché jusqu'à son expiration, puis le masque et réessaie toutes les 5 secondes.

Les durées (rotation, session, inactivité) se règlent dans l'API, jamais ici.

## 5. Authentification côté front

- Le jeton d'accès (JWT, 15 minutes) est gardé **en mémoire** dans `TokenStorage` : jamais en `localStorage` ni `sessionStorage`.
- La session survit au rechargement de la page grâce au cookie `HttpOnly` posé par l'API. Au démarrage, `ServiceAuthentification.restaurer()` demande un nouveau jeton avant le premier affichage.
- `ClientGraphql` ajoute `Authorization: Bearer` et `withCredentials: true` à chaque appel. Sur une erreur `NOT_AUTHENTICATED`, il renouvelle la session une seule fois (même si plusieurs appels échouent ensemble) puis rejoue la requête.
- Si le renouvellement échoue ou si l'utilisateur se déconnecte, la coque de l'application renvoie vers `/connexion`.
- `connexion` accepte `?retour=/page` pour revenir où l'on était ; seules les adresses internes sont acceptées.
- Le jeton de réinitialisation est lu dans le fragment de l'URL (`#jeton=...`) puis retiré de la barre d'adresse.
- Le front n'est jamais l'autorité : masquer un bouton est un confort, l'API refuse de toute façon une action interdite.

## 6. Rôles et permissions

L'API envoie les règles CASL de l'utilisateur dans `moi.permissions`. `ServicePermissions` les charge et répond à `peut('read', 'Professeur')`.

| Où           | Comment                                                                           |
| ------------ | --------------------------------------------------------------------------------- |
| Routes       | `canActivate: [gardePermission('read', 'Professeur')]`                            |
| Menu latéral | chaque entrée porte un `droit` ; les entrées interdites disparaissent             |
| Modèles HTML | `*appPeut="['create', 'Utilisateur']"` n'affiche l'élément que si le droit existe |

Gardes disponibles (`src/app/core/auth/gardes.ts`) : `authenticatedGuard` (connecté et mot de passe définitif), `loggedInGuard` (connecté, même avec mot de passe temporaire), `guestGuard` (réservé aux visiteurs), `permissionGuard`.

Les rôles sont `ADMIN`, `MANAGER` et `TEACHER`. La matrice complète est décrite dans le README de l'API.

## 7. Structure du code

```
src/app/
  app.ts, app.config.ts, app.routes.ts    racine, configuration, routes
  core/                                   services transverses
    api/                                  ClientGraphql, codes d'erreur, messages d'erreur
    auth/                                 session, jeton, permissions, gardes, directive
    config/                               fuseau de l'école
    models/                               modèles partagés (menu)
  layout/
    coque/                                cadre de l'application connectée
    sidebar/                              menu latéral (utilisateur, déconnexion, droits)
    espace-prof/                          coque mobile du professeur (onglets en bas)
  shared/components/                      composants réutilisables (modale, icônes...)
  features/                               une fonctionnalité par dossier
    auth/                                 connexion, mot de passe oublié, réinitialisation, changement
    utilisateurs/                         professeurs et gestionnaires
    bornes/                               administration des bornes
    parametrage/                          page Paramétrage : valeurs choisies par l'admin, valeur par défaut
    borne/                                page publique `/borne` de l'appareil (appairage et QR)
    prof/                                 espace professeur : scan du QR de la borne, caméra, écrans à venir
    dashboard/                            tableau de bord
```

Chaque fonctionnalité contient sa page, son service d'accès à l'API, son modèle et ses tests.

## 8. Règles à respecter

Ces règles s'appliquent à tout le monde. Une Pull Request qui les enfreint est refusée en relecture.

### Règles métier côté front

- **Le front n'est jamais l'autorité** : il ne calcule ni la fenêtre de pointage, ni un montant, ni un droit. Il affiche ce que l'API décide. La fenêtre de pointage est un paramètre de l'école, jamais écrite dans le code du front.
- **Soft delete** : une « suppression » appelle une mutation de l'API qui marque l'élément comme supprimé ; l'interface ne suppose jamais qu'une donnée disparaît physiquement.
- **Aucune clé de paramètre en dur** : l'écran de paramétrage est construit à partir de ce que l'API fournit.
- **Les montants** sont des chaînes décimales affichées telles quelles, jamais manipulées en nombres à virgule flottante.

### Listes et données

- **Toute liste affichée est paginée** : le front demande `page` et `pageSize` à l'API et affiche « Précédent », « Suivant » et « Page X sur Y » (voir `utilisateurs-page` et `bornes-page`). Ne jamais charger « tout » en une fois.
- Chaque écran gère quatre états : **chargement, vide, erreur, données**.
- Les appels GraphQL passent toujours par `ClientGraphql`, jamais par un `HttpClient` direct.
- Une erreur de l'API porte un `code` stable : afficher `messageErreur(erreur)`, jamais un message technique brut.
- Types GraphQL écrits à la main pour l'instant dans les fichiers `*.model.ts` ; la génération automatique (graphql-codegen) est prévue.
- Les dates s'affichent dans le fuseau de l'école, pas celui du navigateur.

### Sécurité

- Le jeton d'accès reste en mémoire : jamais dans `localStorage`, `sessionStorage` ni dans l'URL.
- Aucun secret ni donnée sensible dans le code.
- Masquer un bouton est un confort : utiliser `*appPeut` ou `ServicePermissions`, jamais un test de rôle écrit en dur. L'API refuse de toute façon une action interdite.
- Les redirections après connexion n'acceptent que des adresses internes.

### Architecture et code

- Composants autonomes (`standalone`), `ChangeDetectionStrategy.OnPush`, signaux, nouvelle syntaxe de contrôle (`@if`, `@for`), `inject()`.
- Pas de `any`. TypeScript strict.
- Une fonctionnalité par dossier dans `features/`, chargée à la demande (`loadComponent`). **Pas d'import d'une fonctionnalité depuis une autre** : ce qui est partagé va dans `core/` ou `shared/`.
- Textes de l'interface en français. Noms du code (classes, méthodes, variables, requêtes GraphQL) en anglais, comme dans l'API ; les adresses des pages (`/connexion`, `/professeurs`) restent en français.
- Fichiers en `kebab-case`, une page par fichier `xxx-page.ts`, un service d'API par fonctionnalité, un `.spec.ts` voisin pour chaque page et chaque service.
- Écrans utilisables sur ordinateur et sur téléphone.
- Charte : thème orange du menu (`from-[#FF7838] to-[#F2551C]`) et classes communes (`bouton-principal`, `bouton-secondaire`, `champ`) de `src/styles.css`.
- Accessibilité : un `label` lié à chaque champ, un `aria-label` sur les boutons-icônes, `role="alert"` pour les erreurs, `role="tablist"` pour les onglets.
- La borne de pointage n'exige aucune connexion humaine (appairage une fois, puis jeton d'appareil) : l'écran `/borne` reste à construire.
- Pas de cache des requêtes GraphQL dans un service worker.
- Ne pas lancer `prettier --write` sur tout `src` : il reformate les fichiers des autres. Le lancer sur les fichiers modifiés.

### Tests

- Les tests d'une page vérifient les états, les actions et les messages affichés.
- Rien n'est terminé tant que `npm test`, `npm run lint` et `npm run build` ne passent pas.

### Dépendances

- Prévenir l'équipe avant d'en ajouter une et justifier le besoin.
- Pour une dépendance sensible : `npm install --save-exact --ignore-scripts <paquet>`.
- Commiter `package.json` et `package-lock.json` ensemble, et mettre à jour les tableaux de la section 1.

### Liste de contrôle avant une Pull Request

1. Chaque liste affichée est paginée.
2. Les quatre états sont gérés.
3. Aucune règle métier ni valeur de paramètre en dur.
4. Actions masquées selon les droits (`*appPeut`), l'API reste l'autorité.
5. Textes en français, écran utilisable sur téléphone.
6. Tests, lint et build passent. Le README est à jour si le comportement change.

### Git

- Branches `feature/...` créées depuis `develop`, fusionnées par Pull Request relue par un autre membre.
- Commits en français au format Conventional Commits (`feat:`, `fix:`, `chore:`, `test:`).
- Les notes personnelles sont rangées dans `docs-perso/`, ignoré par Git.

## 9. Tests et qualité

```bash
npm test                    # Vitest en mode interactif
npx ng test --watch=false   # une seule exécution (CI)
npm run lint                # ESLint
npm run format:check        # vérification Prettier
```

- Chaque page et chaque service ont un fichier `.spec.ts` voisin.
- Les tests d'une page vérifient les états (chargement, vide, erreur), les actions et les messages affichés.
- Une fonctionnalité n'est terminée que si `npm test`, `npm run lint` et `npm run build` passent.

## 10. Déploiement (Docker Hub et Coolify)

### Variable d'environnement

Le front n'a qu'**une variable**, `API_URL` (exemple dans `.env.example`) : l'adresse de l'API GraphQL, par exemple `https://api.exemple.com/graphql`. Elle est lue au démarrage du conteneur. Dans Coolify, il faut l'ajouter à la main dans Environment Variables de l'application. Le guide complet de déploiement de l'API et du front se trouve dans le dépôt du backend, fichier `docs/DEPLOIEMENT-COOLIFY.md`.

### Vue d'ensemble

Le front est servi par nginx dans une image Docker. Le pipeline `.github/workflows/ci-cd.yml` ne s'exécute que sur le dépôt `amsgproject/frontend` (condition sur chaque job). Pour le déplacer, changer cette condition. Chaque push sur `develop` le déclenche :

1. **quality** : lint, tests, build, audit des dépendances de production (échec si une faille critique).
2. **image** : construction de l'image, publication sur Docker Hub (`<utilisateur>/time-tracker-web-app`, étiquettes `latest` et `sha-<commit>`).
3. **deploy** : appel de l'API de Coolify, attente de la fin du déploiement, puis vérification de l'adresse publique si la variable `URL_SANTE` est définie.

Sur une Pull Request, seules les étapes 1 et 2 tournent et l'image n'est pas publiée. Si une étape échoue, rien n'est déployé.

### Adresse de l'API sans reconstruire

L'adresse de l'API n'est pas écrite dans le code compilé. Le fichier `public/config.js` définit `window.__CONFIG__.apiUrl` et `lireUrlApi()` (`src/app/core/config/config-execution.ts`) le lit. Au démarrage du conteneur, `docker/40-config.sh` réécrit ce fichier à partir de la variable d'environnement `API_URL` (refusée si elle ne commence pas par `http://` ou `https://`, ou si elle contient un guillemet ou un chevron). Une même image sert donc tous les environnements. `config.js` et `index.html` ne sont jamais mis en cache ; les fichiers à empreinte le sont un an.

### Préparer le déploiement

1. **Docker Hub** : créer un dépôt `time-tracker-web-app` et un jeton d'accès avec les droits **Read & Write**.
2. **GitHub** (Settings, Secrets and variables, Actions) : secrets `DOCKERHUB_USERNAME` (nom d'utilisateur, sans e-mail), `DOCKERHUB_TOKEN`, `COOLIFY_WEBHOOK`, `COOLIFY_TOKEN` ; environnement `production`. Facultatif : variable `URL_SANTE` (par exemple `https://app.<votre-domaine>/health`).
3. **Coolify** : New resource, **Docker Image**, image `<utilisateur-dockerhub>/time-tracker-web-app`, étiquette `latest`.
   - Ports Exposes : `8080` (nginx sans droits administrateur).
   - Domaine : `https://app.<votre-domaine>`.
   - Healthcheck : GET, chemin `/health`, port `8080`.
   - Variable d'environnement : `API_URL=https://api.<votre-domaine>/graphql`.
   - Webhooks : copier l'URL « Deploy Webhook » dans le secret `COOLIFY_WEBHOOK`, créer un jeton API avec le droit `deploy` pour `COOLIFY_TOKEN`.
4. **API** : mettre `APP_URL` et `ORIGINES_AUTORISEES` sur l'adresse du front, sinon l'API refuse les requêtes du navigateur.

Le front et l'API doivent être deux sous-domaines du même domaine (`app.` et `api.`), en HTTPS : le cookie de session est en `SameSite=Strict`.

### Tester l'image en local

```bash
docker build -t time-tracker-web-app .
docker run --rm -p 8080:8080 -e API_URL=http://localhost:3000/graphql time-tracker-web-app
```

Puis ouvrir `http://localhost:8080`.

### Revenir en arrière

Dans Coolify, changer l'étiquette de l'application pour `sha-<commit précédent>` et redéployer.

### En cas de problème

| Symptôme                                | Cause probable                                                                              |
| --------------------------------------- | ------------------------------------------------------------------------------------------- |
| Page blanche ou « bad gateway »         | Ports Exposes à `80` au lieu de `8080` dans Coolify                                         |
| La connexion échoue, erreur réseau      | `API_URL` absente ou fausse (ouvrir `/config.js` pour la voir), ou API injoignable          |
| Erreur CORS dans la console             | `ORIGINES_AUTORISEES` de l'API ne contient pas l'adresse exacte du front                    |
| Connexion réussie mais la session saute | front et API sur des sites différents, ou HTTPS absent                                      |
| Le job `image` échoue à la connexion    | secrets `DOCKERHUB_USERNAME` ou `DOCKERHUB_TOKEN` faux (jeton d'accès, pas le mot de passe) |
| Coolify : `pull access denied`          | nom d'image faux dans Coolify, ou dépôt Docker Hub privé sans identifiants sur le serveur   |

## 11. État d'avancement

| Fonctionnalité                                                                          | État      |
| --------------------------------------------------------------------------------------- | --------- |
| Connexion, session, mot de passe oublié, changement de mot de passe                     | faite     |
| Menu et routes selon les rôles                                                          | fait      |
| Professeurs et gestionnaires (liste, fiche, création, modification)                     | fait      |
| Mon profil                                                                              | fait      |
| Bornes (liste paginée, création, code d'appairage consultable, déconnexion, révocation) | fait      |
| Page `/borne` (saisie du code, QR tournant, retour à la saisie)                         | fait      |
| Tableau de bord                                                                         | page vide |
| Cours, classes, affectations, séances                                                   | à faire   |
| Pointage                                                                                | à faire   |
| Facturation mensuelle                                                                   | à faire   |
| Paramétrage                                                                             | fait      |
| Espace professeur mobile (installable), scan et vérification du QR d'une borne          | fait      |
