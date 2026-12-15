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

## Démarrage avec Docker

C'est le chemin le plus court : base de données, API et interface web en une
commande.

```bash
docker compose up --build
```

- API : <http://localhost:3000> (sonde de vie sur `/health`)
- Interface web : <http://localhost:5173>

Au premier démarrage, le conteneur applique les migrations puis remplit l'agenda
sur deux semaines (`SEED_ON_START` dans `docker-compose.yml`). Le script est
rejouable : relancer la pile ne crée pas de doublons.

Pour tout arrêter et repartir d'une base vierge :

```bash
docker compose down -v
```

## Démarrage sans Docker

Node 20 ou plus et un PostgreSQL accessible sont nécessaires.

### API

```bash
cd api
cp .env.example .env          # ajustez DATABASE_URL si besoin
npm install                   # génère le client Prisma au passage
npm run db:migrate            # crée le schéma
npm run db:seed               # remplit l'agenda sur deux semaines
npm run start:dev
```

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

Expo 58 réclame Node 22.13 ou plus. Le projet se compile et se teste sous Node
20, mais la CLI affiche un avertissement à chaque commande ; Node 22 LTS est
recommandé pour la démonstration.

## L'API

| Méthode | Route                       | Réponse                                                   |
| ------- | --------------------------- | --------------------------------------------------------- |
| `GET`   | `/slots`                    | Créneaux à venir, avec leur disponibilité                  |
| `POST`  | `/bookings`                 | `201` et la réservation créée                              |
| `GET`   | `/bookings?email=…`         | Réservations d'un client, triées par heure de créneau      |
| `GET`   | `/health`                   | Sonde de vie                                               |

`GET /slots` accepte `from` et `to` (dates ISO 8601) ainsi que
`onlyAvailable=true`. Sans `from`, seuls les créneaux à venir sont renvoyés :
proposer un créneau passé n'a pas de sens.

```bash
curl http://localhost:3000/slots

curl -X POST http://localhost:3000/bookings \
  -H 'Content-Type: application/json' \
  -d '{"slotId":"<uuid>","customerName":"Awa Diallo","customerEmail":"awa@example.com"}'

curl 'http://localhost:3000/bookings?email=awa@example.com'
```

Toutes les erreurs ont la même forme, avec un code stable destiné aux clients et
un message rédigé pour l'utilisateur final :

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
| `SLOT_NO_LONGER_BOOKABLE`| 422    | Le créneau a déjà commencé                     |
| `INVALID_EMAIL`          | 422    | Adresse e-mail rejetée par le domaine          |
| `INVALID_CUSTOMER_NAME`  | 422    | Nom trop court ou trop long                    |
| `TOO_MANY_REQUESTS`      | 429    | Quota de requêtes dépassé                      |

## Architecture

Chaque projet est découpé en quatre couches, les dépendances ne pointant que
vers l'intérieur :

```
presentation  ->  application  ->  domain  <-  infrastructure
```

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

## Sécurité

- En-têtes durcis par `helmet` côté API, et par nginx côté web (CSP,
  `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`).
- CORS en liste blanche : sans `CORS_ORIGINS`, aucune origine n'est autorisée.
  Ouvrir l'API à tous (`*`) demande un geste explicite.
- Quotas de requêtes par IP (`@nestjs/throttler`) : 120 requêtes par minute au
  global, 10 pour la création d'une réservation, 20 pour la consultation par
  e-mail.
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
- `npm audit`, CodeQL et Dependabot tournent en intégration continue.

**Limite connue et assumée** : `GET /bookings?email=…` renvoie les réservations
de n'importe quelle adresse connue. C'est ce que demande l'énoncé, et le quota
rend l'énumération coûteuse, mais ce n'est pas une protection. Voir les pistes
d'amélioration plus bas.

## Tests

```bash
cd api    && npm test && npm run test:e2e   # 53 + 10
cd web    && npm test                       # 43
cd mobile && npm test                       # 45
```

Les tests de l'API tournent sans base de données : les cas d'usage dépendent de
ports, et les scénarios HTTP de bout en bout injectent des adaptateurs en
mémoire. C'est le bénéfice direct du découpage en couches, et cela garde la
suite sous la seconde.

L'horloge est injectée partout où le temps intervient, ce qui rend les
scénarios reproductibles.

## Intégration continue

`.github/workflows/ci.yml` vérifie, à chaque poussée et sur chaque pull request :
lint, typage, tests unitaires, tests de bout en bout, compilation des trois
projets, construction des images Docker et audit des dépendances.
`.github/workflows/codeql.yml` ajoute une analyse statique orientée sécurité.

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

**Pas de bibliothèque d'état côté client.** Deux écrans et trois appels réseau
ne justifient pas une dépendance supplémentaire ; un hook de chargement
asynchrone suffit.

**PWA.** L'interface web est installable et sa coquille fonctionne hors ligne.
Les appels à `/slots` et `/bookings` restent en réseau uniquement : afficher un
agenda périmé induirait l'utilisateur en erreur.

## Ce que j'améliorerais avec plus de temps

1. **Authentifier la consultation des réservations.** Un lien à usage unique
   envoyé par e-mail, ou un jeton court remis à la réservation, remplacerait
   l'accès par simple adresse connue.
2. **Annuler et déplacer une réservation.** Le domaine s'y prête déjà ; il
   manque le cas d'usage, la route et l'écran.
3. **Paginer `GET /slots`.** L'agenda tient sur deux semaines aujourd'hui ;
   au-delà, une pagination par curseur s'impose.
4. **Tests d'intégration sur une vraie base.** Les tests actuels couvrent le
   métier mais pas les requêtes Prisma. Un conteneur PostgreSQL éphémère
   permettrait de vérifier le mappage et la contrainte d'unicité en conditions
   réelles.
5. **Modéliser les prestations.** Un créneau est aujourd'hui une durée fixe de
   45 minutes. Une coupe, une couleur et un brushing n'occupent pas le même
   temps, et un coiffeur donné n'assure pas toutes les prestations.
6. **Journalisation structurée et traçabilité.** Un identifiant de corrélation
   par requête, en JSON, pour exploiter les journaux en production.
7. **Tester le mode hors ligne automatiquement.** Le contenu du service worker
   n'est aujourd'hui vérifié qu'à la lecture. Un test de bout en bout qui coupe
   le réseau et recharge la page garantirait que le manifeste de precache reste
   complet, y compris après une montée de version des dépendances de
   compilation.
