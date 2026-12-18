# Réservation de créneaux — salon de coiffure

Un client consulte l'agenda du salon et réserve un créneau. Le dépôt contient
l'API et deux interfaces qui la consomment.

| Dossier   | Rôle                                      | Pile                                      |
| --------- | ----------------------------------------- | ----------------------------------------- |
| `api/`    | API REST et base de données               | NestJS 12, Prisma 7, PostgreSQL 17        |
| `web/`    | Interface navigateur, installable en PWA  | React 19, Vite 8, vite-plugin-pwa         |
| `mobile/` | Application mobile                        | Expo 58, React Native 0.88                |

Les trois projets suivent le même découpage en architecture hexagonale, avec un
modèle de domaine explicite.

## Démo en ligne

L'application est déployée et testable sans rien installer :

- **Interface web** : https://commande-agency.sacof.tech
- **API** : https://api.commande-agency.sacof.tech (par exemple [`GET /slots`](https://api.commande-agency.sacof.tech/slots) ou [`GET /health`](https://api.commande-agency.sacof.tech/health))

L'API et l'interface web tournent dans deux conteneurs séparés, derrière un
reverse proxy qui gère le HTTPS. Chaque commit poussé sur `main` est
redéployé automatiquement.

## Prise en main

Deux commandes. La première monte la pile complète, la seconde vérifie tout le
dépôt sans rien exiger d'autre que Node.

```bash
make up        # base de données, API et interface web
make verify    # analyse statique, types, 226 tests, compilation
```

| Adresse                                                      | Contenu                            |
| ------------------------------------------------------------ | ---------------------------------- |
| [localhost:5173](http://localhost:5173)                       | Interface web                      |
| [localhost:3000](http://localhost:3000)                       | API                                |
| [localhost:3000/docs](http://localhost:3000/docs)             | Documentation OpenAPI, interrogeable depuis le navigateur |

`make verify` installe au besoin ce qui manque : sur un dépôt fraîchement
cloné, il n'y a rien à préparer. `make` seul liste toutes les cibles. Le détail
des démarrages, avec et sans Docker, est plus bas.

## Ce que demande l'énoncé, et où le vérifier

Chaque exigence est reliée au code qui la traite et au test qui la retient.

| Exigence                                           | Route                        | Code                                                                                                      | Vérifié par                                                                                                                                                                              |
| -------------------------------------------------- | ---------------------------- | --------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Liste des créneaux, disponibles ou non             | `GET /slots`                 | [`slots.controller.ts:14`](api/src/scheduling/presentation/http/slots.controller.ts#L14)                    | [`booking.e2e-spec.ts:60`](api/test/booking.e2e-spec.ts#L60)                                                                                                                               |
| Réserver un créneau (nom, e-mail, identifiant)     | `POST /bookings`             | [`bookings.controller.ts:52`](api/src/scheduling/presentation/http/bookings.controller.ts#L52)              | [`booking.e2e-spec.ts:129`](api/test/booking.e2e-spec.ts#L129)                                                                                                                             |
| Refuser un créneau déjà pris, avec un message clair | `409 SLOT_ALREADY_BOOKED`    | [`prisma-slot.repository.ts:99`](api/src/scheduling/infrastructure/persistence/prisma/prisma-slot.repository.ts#L99) | [`booking.e2e-spec.ts:148`](api/test/booking.e2e-spec.ts#L148), [`…integration-spec.ts:107`](api/test/prisma-slot.repository.integration-spec.ts#L107), et `make race` |
| Lister les réservations d'un client                | `GET /bookings?email=…`      | [`bookings.controller.ts:91`](api/src/scheduling/presentation/http/bookings.controller.ts#L91)              | [`booking.e2e-spec.ts:210`](api/test/booking.e2e-spec.ts#L210)                                                                                                                             |
| Limiter un client à deux rendez-vous à venir        | `409 BOOKING_QUOTA_REACHED`  | [`booking-quota.ts:8`](api/src/scheduling/domain/services/booking-quota.ts#L8), [`prisma-slot.repository.ts:62`](api/src/scheduling/infrastructure/persistence/prisma/prisma-slot.repository.ts#L62) | [`booking-quota.e2e-spec.ts:75`](api/test/booking-quota.e2e-spec.ts#L75), [`booking-quota.integration-spec.ts:58`](api/test/booking-quota.integration-spec.ts#L58) |
| Données stockées en base                           | —                            | [`schema.prisma`](api/prisma/schema.prisma)                                                                 | 25 tests d'intégration, `make integration`                                                                                                                                                 |

Et les travaux facultatifs demandés en bonus :

| Bonus                   | Où                                                      | Vérifié par                              |
| ----------------------- | ------------------------------------------------------- | ---------------------------------------- |
| Tests automatisés       | 251 tests sur les trois projets                          | `make verify`, `make integration`        |
| Docker                  | [`docker-compose.yml`](docker-compose.yml)               | `make up`                                |
| La seconde interface    | [`mobile/`](mobile/) — React Native                      | 64 tests                                 |
| PWA                     | [`web/vite.config.ts`](web/vite.config.ts)               | precache contrôlé à chaque compilation   |
| Contrat d'API           | [`api/openapi.json`](api/openapi.json)                   | [`openapi.e2e-spec.ts`](api/test/openapi.e2e-spec.ts) |

## Sommaire

- [Démarrage](#démarrage-avec-docker) — avec et sans Docker
- [L'API](#lapi) — routes, erreurs, contrat OpenAPI
- [Architecture](#architecture) — découpage en couches, agrégat, concurrence
- [Sécurité](#sécurité) — ce qui est durci, et la limite assumée
- [Tests](#tests) — unitaires, bout en bout, intégration
- [Intégration continue](#intégration-continue)
- [Distribution de l'application mobile](#distribution-de-lapplication-mobile) — APK et installation web
- [Choix techniques](#choix-techniques) — et leurs raisons
- [Ce que j'améliorerais](#ce-que-jaméliorerais-avec-plus-de-temps)

## Démarrage avec Docker

C'est le chemin le plus court : base de données, API et interface web en une
commande.

```bash
make up                  # ou, sans make : docker compose up --build
```

- Interface web : <http://localhost:5173>
- API : <http://localhost:3000> (sonde de vie sur `/health`)
- Documentation de l'API : <http://localhost:3000/docs>

À chaque démarrage, le conteneur applique les migrations puis complète l'agenda
sur les deux semaines à venir (`SEED_ON_START` dans `docker-compose.yml`). Le
remplissage compare les heures de début déjà présentes : il est donc rejouable
sans créer de doublons, et l'agenda repart toujours de la date du jour.

Pour tout arrêter et repartir d'une base vierge :

```bash
docker compose down -v
```

## Démarrage sans Docker

La version de Node attendue est celle du fichier `.nvmrc` à la racine, que
`nvm use` sélectionne et que la CI lit directement. Un PostgreSQL accessible
est également nécessaire.

### Base de données

Le plus simple est de ne lancer que le conteneur PostgreSQL et de garder le
reste en local :

```bash
docker compose up db
```

Sur un PostgreSQL déjà installé, créez le rôle et la base attendus par
`api/.env.example` :

```bash
createuser salon --pwprompt      # mot de passe : salon
createdb -O salon salon
```

### API

```bash
cd api
cp .env.example .env          # ajustez DATABASE_URL si besoin
npm install                   # génère le client Prisma au passage
npm run db:deploy             # applique les migrations existantes
npm run db:seed               # complète l'agenda sur deux semaines
npm run start:dev
```

`db:deploy` applique les migrations telles quelles. `db:migrate`
(`prisma migrate dev`) est réservé au développement du schéma : il peut proposer
de réinitialiser la base en cas de dérive.

### Interface web

```bash
cd web
cp .env.example .env          # VITE_API_URL pointe sur l'API
npm install
npm run dev                   # http://localhost:5173
```

### Application mobile

```bash
cd mobile
cp .env.example .env          # EXPO_PUBLIC_API_URL pointe sur l'API
npm install
npm start
```

Sur un appareil physique, `localhost` désigne le téléphone : remplacez-le par
l'adresse IP de votre machine sur le réseau local.

Expo 58 réclame Node 22.13 ou plus, ce que la version du `.nvmrc` satisfait.
Sous une version antérieure, la CLI affiche un avertissement à chaque commande.

## L'API

| Méthode | Route                       | Réponse                                                   |
| ------- | --------------------------- | --------------------------------------------------------- |
| `GET`   | `/slots`                    | Créneaux à venir, avec leur disponibilité                  |
| `POST`  | `/bookings`                 | `201` et la réservation créée                              |
| `GET`   | `/bookings?email=…`         | Réservations d'un client, triées par heure de créneau      |
| `GET`   | `/bookings/policy`          | Limite de rendez-vous à venir, pour que les interfaces avertissent |
| `GET`   | `/health`                   | Sonde de vie                                               |

`GET /slots` accepte `from` et `to` (dates ISO 8601) ainsi que
`onlyAvailable=true`. Sans `from`, seuls les créneaux à venir sont renvoyés :
proposer un créneau passé n'a pas de sens.

Un créneau est renvoyé sous forme d'instants ISO 8601 en UTC (`startsAt`,
`endsAt`) plutôt que d'une paire date / heure : le fuseau reste une affaire
d'affichage, et les deux interfaces le restituent en heure locale.

```bash
curl http://localhost:3000/slots

curl -X POST http://localhost:3000/bookings \
  -H 'Content-Type: application/json' \
  -d '{"slotId":"<uuid>","customerName":"Awa Diallo","customerEmail":"awa@example.com"}'

curl 'http://localhost:3000/bookings?email=awa@example.com'

curl http://localhost:3000/bookings/policy
```

### Contrat OpenAPI

L'API se décrit elle-même. Une fois la pile démarrée, l'interface est sur
[`/docs`](http://localhost:3000/docs) et le contrat brut sur `/docs-json` ; la
même description est versionnée dans [`api/openapi.json`](api/openapi.json),
pour qu'un changement de route apparaisse en revue comme n'importe quel autre
changement de code.

```bash
make openapi     # régénère le contrat à partir du code, sans base de données
```

Un test de bout en bout relie chaque exigence de l'énoncé à une opération du
contrat, puis compare le document généré au fichier versionné : oublier de
régénérer fait échouer la suite.

### Erreurs

Les erreurs portent toutes un code stable destiné aux clients et un message
destiné à l'utilisateur final :

```json
{
  "statusCode": 409,
  "code": "SLOT_ALREADY_BOOKED",
  "message": "Ce créneau vient d'être réservé. Merci d'en choisir un autre."
}
```

| Code                     | Statut | Situation                                      |
| ------------------------ | ------ | ---------------------------------------------- |
| `VALIDATION_FAILED`      | 400    | Corps ou paramètres mal formés                 |
| `SLOT_NOT_FOUND`         | 404    | Le créneau n'existe pas                        |
| `SLOT_ALREADY_BOOKED`    | 409    | Le créneau est déjà pris                       |
| `BOOKING_QUOTA_REACHED`  | 409    | Le client a déjà deux rendez-vous à venir      |
| `SLOT_NO_LONGER_BOOKABLE`| 422    | Le créneau a déjà commencé                     |
| `INVALID_EMAIL`          | 422    | Adresse e-mail rejetée par le domaine          |
| `INVALID_CUSTOMER_NAME`  | 422    | Nom trop court ou trop long                    |
| `INVALID_IDENTIFIER`     | 422    | Identifiant de créneau qui n'est pas un UUID   |
| `TOO_MANY_REQUESTS`      | 429    | Quota de requêtes dépassé                      |
| `INTERNAL_ERROR`         | 500    | Erreur inattendue, détaillée côté serveur seul |

Une exception : les erreurs de forme (`400`) renvoient dans `message` la liste
des champs fautifs produite par `class-validator`, et non une phrase unique. Le
cas se rencontre surtout en interrogeant l'API à la main : les deux interfaces
valident la saisie avant tout appel réseau et affichent, elles, un message
rédigé en français.

## Architecture

Chaque projet est découpé en quatre couches, les dépendances ne pointant que
vers l'intérieur :

```mermaid
flowchart LR
  subgraph clients [Interfaces]
    W["web/<br/>React · PWA"]
    M["mobile/<br/>React Native"]
  end

  subgraph serveur ["api/"]
    direction TB
    P["presentation<br/>contrôleurs HTTP"]
    A["application<br/>cas d'usage"]
    D["domain<br/>entités · règles · ports"]
    I["infrastructure<br/>Prisma · horloge"]
  end

  BD[("PostgreSQL 17")]

  W -- "HTTP / JSON" --> P
  M -- "HTTP / JSON" --> P
  P --> A
  A --> D
  I -. "implémente les ports" .-> D
  I --> BD
```

Les flèches pleines sont des dépendances de compilation, et elles ne pointent
que vers l'intérieur. La flèche pointillée est l'inversion : l'infrastructure
dépend du domaine, jamais l'inverse.

- **domain** : entités, objets-valeurs, règles et ports. Aucune dépendance
  externe, pas même au framework.
- **application** : cas d'usage, un par intention métier. Ils orchestrent le
  domaine et ne connaissent que des interfaces.
- **infrastructure** : les adaptateurs concrets (Prisma, `fetch`, horloge).
- **presentation** : contrôleurs HTTP côté API, écrans côté clients.

Côté API, `domain/` et `application/` n'importent rien de NestJS. Les cas
d'usage sont instanciés à la main dans `scheduling.module.ts`, ce qui garde le
framework cantonné aux bords de l'application.

### Le créneau comme racine d'agrégat

`Slot` porte sa disponibilité et contient sa réservation. Deux conséquences :

- l'invariant « un créneau, une réservation au plus » est vérifié par
  `Slot.book()`, au même endroit que la règle métier ;
- un seul agrégat est écrit par réservation, donc pas de transaction à cheval
  sur deux racines ni d'état dupliqué à synchroniser.

Lister les réservations d'un client traverse deux tables sans rien modifier :
c'est une lecture pure, servie par un port dédié (`BookingQueries`) plutôt que
par l'agrégat.

### Concurrence

Deux clients peuvent cliquer sur le même créneau à la même seconde. La
vérification en mémoire ne suffit pas : c'est l'index unique sur
`bookings.slot_id` qui tranche. Le dépôt Prisma traduit la violation de
contrainte en `SlotAlreadyBookedError`, et le client reçoit un `409` avec un
message clair plutôt qu'une erreur de base de données.

Cette traduction est verrouillée par un test d'intégration qui lance deux
sauvegardes concurrentes sur le même créneau et exige une réussite, un rejet
métier, et une seule ligne en base. Elle ne l'était pas jusqu'ici, et le défaut
qui s'y cachait est décrit plus bas.

Le comportement se constate directement, sur la pile démarrée :

```console
$ make race
Course à la réservation
  api      http://localhost:3000
  créneau  4192468d-c5b9-4087-bc60-619d80c7fe9c (2026-12-15T16:15:00.000Z)
  clients  6 requêtes simultanées

   1 ×  201
   5 ×  409 SLOT_ALREADY_BOOKED

  réservations réellement enregistrées : 1

✓ Une seule réservation retenue. Les 5 autres ont reçu 409 SLOT_ALREADY_BOOKED.
```

Le script sort en erreur si le compte ne tombe pas juste : il sert aussi de
test de non-régression sur une pile réelle.

### Quota par client

Un même client ne peut pas monopoliser l'agenda : **deux rendez-vous à venir
au maximum**, le troisième est refusé. Les rendez-vous passés ne comptent pas,
sans quoi un client fidèle finirait par ne plus pouvoir réserver du tout.

La règle est vérifiée trois fois, et aucune de ces trois n'est de trop :

- dans l'interface, pour avertir avant l'envoi plutôt qu'après le refus ;
- dans le cas d'usage de l'API, pour que la réponse porte un message explicite
  dans le cas courant ;
- dans la transaction d'écriture, parce que compter puis insérer n'est sûr que
  si personne n'insère entre les deux. Deux demandes simultanées liraient le
  même compte, encore sous la limite, et le dépasseraient ensemble.

PostgreSQL arbitre cette course par un verrou consultatif posé sur l'adresse du
client (`pg_advisory_xact_lock`), relâché avec la transaction. Il sérialise les
réservations d'un même client et ne gêne aucun autre.

Le test d'intégration lance quatre réservations simultanées pour une même
adresse et exige deux réussites, deux refus et deux lignes en base. Vérifié en
retirant le verrou : les quatre passent, et le quota ne vaut plus rien.

Les deux interfaces, elles, ne connaissent pas le chiffre : elles le lisent sur
`GET /bookings/policy`. Une règle métier recopiée dans trois dépôts finit
toujours par diverger dans deux d'entre eux ; celle-ci n'a qu'un domicile, le
domaine de l'API. Le contrôle côté client est un confort, et rien de plus : il
épargne un aller-retour inutile et explique la situation au bon moment, mais
deux onglets ouverts le contournent en une seconde. C'est la transaction qui
garantit, l'interface qui renseigne.

**Limite assumée, la même qu'ailleurs** : l'adresse e-mail n'est pas vérifiée.
Un visiteur décidé repart avec une autre adresse. C'est un garde-fou contre
l'étourderie, pas contre l'abus — une vraie limite suppose une identité
vérifiée, ce qui est la première des pistes ci-dessous.

## Sécurité

- En-têtes durcis par `helmet` côté API, et par nginx côté web (CSP,
  `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`).
- CORS en liste blanche : sans `CORS_ORIGINS`, aucune origine n'est autorisée.
  Ouvrir l'API à tous (`*`) demande un geste explicite.
- Quotas de requêtes par client (`@nestjs/throttler`) : 120 requêtes par minute
  au global, 10 pour la création d'une réservation, 20 pour la consultation par
  e-mail. Le client est identifié par son adresse IP, ce qui suppose de déclarer
  combien de reverse proxys sont traversés : `TRUSTED_PROXY_HOPS` vaut 0 par
  défaut, c'est-à-dire aucune confiance accordée à l'en-tête `X-Forwarded-For`.
  Mal réglé, le quota se compte sur la passerelle et devient global ; trop
  permissif, le client choisit l'adresse qui lui est imputée.
- Validation en deux temps : la couche HTTP vérifie la forme de la requête
  (`400`), le domaine vérifie les règles métier (`422`). Les champs inattendus
  sont rejetés, le corps est plafonné à 16 ko.
- Aucune requête SQL construite par concaténation : tout passe par Prisma.
- Les variables d'environnement sont validées au démarrage ; l'API refuse de
  démarrer plutôt que de répondre en erreur à chaque requête.
- Les erreurs inattendues sont journalisées côté serveur et renvoyées sans
  détail d'implémentation.
- Images Docker sans dépendances de développement, exécutées en utilisateur non
  privilégié, avec `no-new-privileges`. Le port PostgreSQL n'est exposé qu'à la
  machine hôte.
- Aucune donnée personnelle mise en cache : les deux clients HTTP posent
  `cache: 'no-store'` et `redirect: 'error'`, et ne transmettent aucun cookie.
- `npm audit`, CodeQL et Dependabot tournent en intégration continue. L'API et
  le web ne remontent aucune vulnérabilité. Le mobile en conserve 22, toutes
  modérées et toutes dans l'outillage de test (`jest`, `jest-expo`) : elles ne
  partent pas dans le bundle. Je n'ai volontairement pas forcé de version :
  le projet embarque trois versions de `glob` aux API incompatibles, et un
  `overrides` global y casserait silencieusement le filtrage de fichiers — un
  défaut de ce type a déjà coûté le precache du service worker sur le web, et
  il ne se voyait qu'à la construction à froid.

**Limite connue et assumée** : `GET /bookings?email=…` renvoie les réservations
de n'importe quelle adresse connue. C'est ce que demande l'énoncé, et le quota
rend l'énumération coûteuse, mais ce n'est pas une protection. Voir les pistes
d'amélioration plus bas.

## Tests

```bash
make test        # les 203 tests unitaires des trois projets
make e2e         # les 23 tests de bout en bout de l'API
make verify      # tout ce qui précède, plus les types et la compilation
```

Soit, projet par projet :

| Projet    | Unitaires | Bout en bout | Intégration |
| --------- | --------- | ------------ | ----------- |
| `api/`    | 67        | 22           | 25          |
| `web/`    | 62        | —            | —           |
| `mobile/` | 55        | —            | —           |

Les tests ci-dessus tournent sans base de données : les cas d'usage dépendent de
ports, et les scénarios HTTP de bout en bout injectent des adaptateurs en
mémoire. C'est le bénéfice direct du découpage en couches, et cela garde la
suite sous la seconde.

### Tests d'intégration

Ce qu'une suite en mémoire ne peut pas voir — le mappage Prisma, la conversion
des horodatages, la contrainte d'unicité sous concurrence — est couvert par une
suite séparée, qui exige un vrai PostgreSQL :

```bash
make integration
```

La cible monte un PostgreSQL jetable, applique les migrations, lance les 22
tests, puis détruit le conteneur — y compris si la suite échoue.

Ces tests tronquent les tables entre chaque cas. Un garde-fou refuse de démarrer
sur une base dont le nom ne se termine pas par `_test`, pour qu'une `DATABASE_URL`
mal copiée ne vide pas une base de travail. Ils ne tournent pas dans `npm test`,
afin que la CI reste verte sans base.

Ces tests ont d'ailleurs payé immédiatement : ils ont révélé que la traduction
de la violation de contrainte unique ne fonctionnait pas. Avec l'adaptateur
`@prisma/adapter-pg`, Prisma 7 ne renseigne pas `meta.target` mais place le nom
de l'index au fond de l'erreur du pilote. Une vraie course entre deux clients
renvoyait donc un `500` au lieu du `409` annoncé, sans qu'aucun test existant
puisse s'en apercevoir.

L'horloge est injectée partout où le temps intervient, ce qui rend les
scénarios reproductibles.

## Intégration continue

`.github/workflows/ci.yml` vérifie, à chaque poussée et sur chaque pull request :
lint, typage et tests pour les trois projets, compilation pour l'API et le web.
S'y ajoutent la construction des images Docker et un audit des dépendances. `.github/workflows/codeql.yml` complète par une analyse statique
orientée sécurité.

La suite de bout en bout compare le contrat OpenAPI publié au code : une route
modifiée sans régénération de `openapi.json` fait échouer la CI.

Un même contrôle vise la version de Node. Les images Docker la figent dans leur
`FROM`, la CI et les postes de travail la lisent dans `.nvmrc` : deux
déclarations qu'une montée de version automatique suffit à désaccorder, et l'on
se met alors à tester le code sur une version que l'on ne livre pas.
`scripts/verifie-version-de-node.sh` les confronte, dans la CI comme dans
`make verify`, et refuse l'écart.

Les tests d'intégration en sont volontairement absents : ils demandent une base
de données, et leur place est dans une étape dédiée plutôt que dans la boucle de
retour rapide. `make integration` la fournit, conteneur compris.

## Distribution de l'application mobile

L'interface web propose au visiteur d'emporter le salon sur son téléphone, par
la page `/application`.

### Une seule version d'APK suffit

La question qui se pose d'ordinaire — « quel fichier pour quel appareil ? » —
n'a pas lieu d'être ici, et il vaut la peine de dire pourquoi plutôt que de
multiplier les fichiers par précaution.

Deux axes de compatibilité existent côté Android, et un seul est une matrice :

- **Le processeur.** Un APK peut être découpé par architecture, pour gagner en
  poids. Le gabarit Android d'Expo ne le fait pas : `reactNativeArchitectures`
  déclare `armeabi-v7a,arm64-v8a,x86,x86_64`, et aucun bloc `splits` ne figure
  dans `app/build.gradle`. La compilation produit donc **un APK universel**, qui
  embarque les quatre. Un seul fichier couvre tous les téléphones.
- **La version du système.** Ce n'est pas une matrice mais un plancher. React
  Native 0.88 déclare `minSdkVersion 24` et le greffon Gradle d'Expo retient la
  même valeur : **Android 7.0**, sorti en 2016. Au-dessus, tout appareil
  convient ; en dessous, aucune compilation de ce dépôt n'aboutirait.

Un fichier, un minimum annoncé : il n'y a rien à faire choisir à l'utilisateur.

### Ce que la page propose, selon l'appareil

| Appareil     | Mise en avant                     | Également proposé                 |
| ------------ | --------------------------------- | --------------------------------- |
| Android      | L'APK                             | L'installation de la version web  |
| iPhone, iPad | L'installation depuis Safari      | — l'APK y est inutilisable        |
| Ordinateur   | L'installation de la version web  | L'APK, pour transfert             |

La reconnaissance de l'appareil ne sert qu'à **ordonner** les options : toutes
restent affichées et cliquables. Une erreur de détection coûte alors un
défilement, jamais l'accès.

Sur iPhone, Safari n'émet pas l'événement `beforeinstallprompt` : la page y
décrit le menu de partage au lieu d'afficher un bouton qui ne ferait rien.

La version d'Android lue dans l'en-tête `User-Agent` n'est pas fiable — depuis
la réduction de cet en-tête, Chrome annonce « Android 10 » sur toutes les
versions récentes. Elle ne sert donc qu'à écarter les appareils franchement
anciens, dont les navigateurs, antérieurs à cette réduction, annoncent encore
leur vraie version. Au-dessus du plancher, la page n'affirme rien de plus que ce
qu'elle sait.

### Produire et publier l'APK

```bash
cd mobile
npx eas build --platform android --profile apk
```

Le profil `apk` de [`mobile/eas.json`](mobile/eas.json) produit l'APK universel
décrit plus haut. Renseignez-y `EXPO_PUBLIC_API_URL` avec l'adresse de l'API
déployée : sans cela, l'application compilée interrogerait `localhost`,
c'est-à-dire le téléphone lui-même.

Le fichier se publie en pièce jointe d'une *release* GitHub, et non dans le
dépôt : une centaine de mégaoctets dans l'historique Git y resteraient pour
toujours. L'adresse `…/releases/latest/download/salon-eclat.apk` suit
automatiquement la dernière version publiée ; elle se renseigne dans
`VITE_APK_URL` à la compilation du web. Laissée vide, la page se limite
proprement à l'installation de la version web.

## Choix techniques

**NestJS plutôt qu'Express nu.** L'injection de dépendances est ce qui permet de
brancher un adaptateur Prisma en production et un adaptateur en mémoire dans les
tests sans toucher au métier.

**Prisma plutôt qu'un ORM à décorateurs.** Le schéma reste déclaratif et les
entités du domaine restent libres de toute annotation de persistance ; la
traduction se fait dans un mappeur explicite.

**Horodatages en UTC.** Les colonnes utilisent le type `timestamp` par défaut de
Prisma, qui garantit une sémantique UTC de bout en bout. Le fuseau du salon
(`TZ` dans `docker-compose.yml`) ne sert qu'à générer l'agenda et à l'afficher.

**Domaine dupliqué dans les trois projets, volontairement.** `EmailAddress`,
`CustomerName`, `TimeRange`, `Slot` et `Booking` existent en version proche dans
`api/`, `web/` et `mobile/`. C'est assumé : trois déployables indépendants, pas
de build partagé à outiller, et une validation côté client qui évite un
aller-retour réseau pour une adresse mal saisie. Le coût d'un espace de travail
npm et d'un paquet commun dépasserait, pour trois objets-valeurs, le bénéfice.
Si le domaine grossissait — prestations, coiffeurs, règles de fermeture — je
sortirais un paquet `@salon/domain` et je versionnerais ses règles.

**Pas de bibliothèque d'état côté client.** Deux écrans et trois appels réseau
ne justifient pas une dépendance supplémentaire ; un hook de chargement
asynchrone suffit.

**PWA.** L'interface web est installable et sa coquille fonctionne hors ligne.
Les appels à `/slots` et `/bookings` restent en réseau uniquement : afficher un
agenda périmé induirait l'utilisateur en erreur.

**Agenda filtré par défaut.** Deux semaines d'ouverture représentent plus d'une
centaine de créneaux. Les deux interfaces s'ouvrent donc sur sept jours, avec un
filtre « libres uniquement » et un élargissement à quatorze jours : le filtrage
est fait par l'API (`from`, `to`, `onlyAvailable`), pas en mémoire côté client.

**Contrat OpenAPI engendré depuis le code, pas écrit à côté.** Les décorateurs
portent les exemples et les codes de retour ; `openapi.json` en découle. Une
description tenue à la main dérive du jour au lendemain, et une description qui
dérive est pire que pas de description.

**Un Makefile à la racine.** Trois projets, trois jeux de scripts npm : sans
point d'entrée commun, vérifier le dépôt demande de connaître les trois. `make
verify` exécute exactement ce que la CI exécute, ce qui supprime la classe de
pannes où le local est vert et la CI rouge.

**Une seule identité visuelle.** Le web et le mobile partagent la même palette,
la même typographie de titrage et la même grammaire de composants. Les jetons
sont déclarés une fois par projet (`web/src/styles.css`,
`mobile/src/presentation/theme.ts`) et jamais écrits en dur dans un composant.

## Ce que j'améliorerais avec plus de temps

1. **Authentifier la consultation des réservations.** Un lien à usage unique
   envoyé par e-mail, ou un jeton court remis à la réservation, remplacerait
   l'accès par simple adresse connue.
2. **Annuler et déplacer une réservation.** Le domaine s'y prête déjà ; il
   manque le cas d'usage, la route et l'écran.
3. **Paginer `GET /slots`.** L'agenda tient sur deux semaines aujourd'hui ;
   au-delà, une pagination par curseur s'impose.
4. **Modéliser les prestations.** Un créneau est aujourd'hui une durée fixe de
   45 minutes. Une coupe, une couleur et un brushing n'occupent pas le même
   temps, et un coiffeur donné n'assure pas toutes les prestations.
5. **Gérer les fêtes mobiles et les congés.** Les fermetures exceptionnelles se
   déclarent au format « MM-JJ », donc reconduites chaque année : Pâques et
   l'Ascension passent au travers, et une fermeture ponctuelle demande un
   déploiement. Une table de fermetures, administrable, serait la suite.
6. **Journalisation structurée et traçabilité.** Un identifiant de corrélation
   par requête, en JSON, pour exploiter les journaux en production.
7. **Tester le mode hors ligne automatiquement.** Le contenu du service worker
   n'est aujourd'hui vérifié qu'à la lecture. Un test de bout en bout qui coupe
   le réseau et recharge la page garantirait que le manifeste de precache reste
   complet, y compris après une montée de version des dépendances de
   compilation.
