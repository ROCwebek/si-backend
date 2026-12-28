# SeenIt – Backend

SeenIt er en filmapp, hvor du kan finde film, gemme dem på din watchlist og dele anmeldelser med andre. I loglisten kan du se og redigere dine egne anmeldelser.

| Projekt | Formål | Teknologi |
| --- | --- | --- |
| [Mobilapp](https://github.com/ROCwebek/si-mobile#get-started) | Find film, gem dem og skriv anmeldelser | React Native og Expo |
| [Webadministration](https://github.com/ROCwebek/si-web#lokal-opsætning) | Administrer film, brugere og anmeldelser | Next.js |
| **Backend (dette repository)** | Fælles REST API og database | NestJS, TypeORM og PostgreSQL |

[Prøv SeenIt](#prøv-seenit) · [Lokal installation](#lokal-installation) · [Systemarkitektur](#systemarkitektur) · [API-endpoints](#api-endpoints) · [AI og test](#ai-og-test)

## Projektgruppe

| Navn | GitHub |
| --- | --- |
| Oscar Lund Albertsen | [oscarlund121](https://github.com/oscarlund121) |
| Rasmus Rohde Meinche | [RasmusMeinche](https://github.com/RasmusMeinche) |
| Cecilie Jadach Petersen | [Cecilie-Jadach](https://github.com/Cecilie-Jadach) |

## Prøv SeenIt

Du kan [søge efter film](https://api.2-29-189-168.sslip.io/api/movies?search=dar) uden at logge ind. Browseren viser resultatet som JSON.

Du skal være administrator for at logge ind på [websiden](https://2-29-189-168.sslip.io/).

## Lokal installation

Du skal bruge Git og Docker med Docker Compose. Start Docker, åbn en terminal, og kør disse kommandoer.

```bash
git clone https://github.com/ROCwebek/si-backend.git
cd si-backend
docker compose up --build
```

Docker starter databasen, opdaterer tabellerne og tilføjer [testdata](src/database/seeds/data/). Derefter starter API'et. Du behøver ikke en `.env`-fil.

Åbn [den lokale filmliste](http://localhost:3000/api/movies). Hvis du ser en liste med film, er backenden klar.

Du finder vejledningerne til web og mobil i tabellen øverst. Hvis du vil køre web og backend på samme computer, skal de bruge hver sin port.

1. Skriv `API_URL=http://localhost:3000` i webprojektets `.env.local`.
2. Kør `npm run dev -- --port 3001` i webprojektet.
3. Åbn [websiden på port 3001](http://localhost:3001).

### Brugere og roller

Gæster kan søge efter film og læse anmeldelser. Brug disse testkonti til at afprøve resten **lokalt**.

| Rolle | E-mail | Adgangskode | Rettigheder |
| --- | --- | --- | --- |
| Bruger | `anna@example.com` | `password` | Administrere egen profil, watchlist og anmeldelser |
| Administrator | `admin@example.com` | `password` | Alt det samme som en bruger. Du kan også oprette, rette og slette film samt slette brugere og anmeldelser. |

Hvis du opretter en ny konto, skal du bekræfte din e-mail, før du kan logge ind. Hvis du ikke har sat en mailserver op, kan du finde linket med `docker compose logs backend`. Kør kommandoen i en anden terminal i backendmappen.

## Systemarkitektur

Mobilappen og websiden bruger det samme API. Vi har bygget API'et med NestJS og bruger TypeORM til at læse og gemme data i PostgreSQL.

Når du gemmer en film på din watchlist, sker det i fire trin.

1. Appen sender filmens ID og dit loginbevis (et JWT) til API'et.
2. En guard tjekker, om dit login stadig er gyldigt.
3. [Controlleren](src/watchlist/watchlist.controller.ts) finder dit bruger-ID i dit JWT og sender det videre sammen med filmens ID.
4. [Servicen](src/watchlist/watchlist.service.ts) gemmer filmen på din liste. Databasen sørger for, at filmen kun står på listen én gang.

### Mappestruktur og navngivning

| Placering i `src/` | Ansvar |
| --- | --- |
| `main.ts`, `app.module.ts` | Opstart, validering og registrering af moduler |
| `auth/`, `users/`, `email/` | Login, roller, konti og e-mails |
| `movies/`, `genres/` | Filmkatalog og søgning |
| `reviews/`, `watchlist/` | Anmeldelser, logliste og gemte film |
| [database/](src/database/) | Databaseforbindelse, migrationer og testdata |

| Navne | Regel | Eksempel |
| --- | --- | --- |
| Filer og ruter | Små bogstaver og bindestreg mellem ord | `password-reset.service.ts`, `/api/users/my-profile` |
| Klasser | Hvert ord starter med stort | `MoviesService` |
| Metoder og variable | Første ord starter med småt, resten med stort | `getAllMovies`, `movieId` |
| Kolonner i databasen | Små bogstaver og understregning mellem ord | `release_year` |
| Nøgler i databasen | Primærnøgler ender på `_pk`, fremmednøgler på `_fk` | `movie_pk`, `movie_fk` |
| Tests | Filnavnet slutter på `.spec.ts` | `movies.service.spec.ts` |

## API-endpoints

Kolonnen **Adgang** viser, hvem der kan bruge en rute.

- **Åben** – alle kan bruge ruten uden login.
- **Login** – du skal være logget ind.
- **Admin** – du skal være logget ind som administrator.

Sæt det rigtige ID ind i stedet for `:id`, `:movieId` eller `:userId`. Brug for eksempel filmens ID i stedet for `:movieId`.

### Login og e-mail

For at logge ind lokalt skal du sende et `POST`-kald til `http://localhost:3000/api/auth/login`. Vælg `Content-Type: application/json`, og send disse oplysninger.

```json
{ "email": "anna@example.com", "password": "password" }
```

Kopiér værdien af `access_token` fra svaret. Det er dit loginbevis. Det gælder i 15 minutter. Når en rute kræver login, skal du sætte værdien ind i HTTP-headeren `Authorization: Bearer <access_token>`.

Hvis du glemmer din adgangskode, kan du som almindelig bruger få en kode på seks cifre. Du har fem forsøg, og koden gælder i 15 minutter. Administratorer kan ikke bruge denne mulighed.

| Metode | Rute | Adgang | Formål |
| --- | --- | --- | --- |
| POST | `/api/auth/login` | Åben | Log ind med e-mail og adgangskode |
| GET | `/api/auth/verify-email?token=…` | Åben | Bekræft e-mail med linkets token |
| POST | `/api/auth/resend-verification` | Åben | Send nyt bekræftelseslink |
| POST | `/api/auth/forgot-password` | Åben | Anmod om nulstillingskode |
| POST | `/api/auth/reset-password` | Åben | Skift adgangskode med koden |

### Film og genrer

| Metode | Rute | Adgang | Formål |
| --- | --- | --- | --- |
| GET | `/api/movies` | Åben | Hent film eller søg med `?search=dar` |
| GET | `/api/movies/:id` | Åben | Hent én film |
| POST | `/api/movies` | Admin | Opret film |
| PATCH | `/api/movies/:id` | Admin | Rediger film |
| DELETE | `/api/movies/:id` | Admin | Slet film |
| GET | `/api/genres` | Åben | Hent genrer |
| GET | `/api/genres/:id` | Åben | Hent én genre |

### Brugere

| Metode | Rute | Adgang | Formål |
| --- | --- | --- | --- |
| POST | `/api/users` | Åben | Opret konto |
| GET | `/api/users/my-profile` | Login | Hent egen profil |
| PATCH | `/api/users/my-profile` | Login | Rediger egen profil |
| DELETE | `/api/users/my-profile` | Login | Slet egen konto med adgangskode |
| GET | `/api/users` | Admin | Hent brugerliste |
| DELETE | `/api/users/:id` | Admin | Slet bruger |

### Anmeldelser og personlige lister

| Metode | Rute | Adgang | Formål |
| --- | --- | --- | --- |
| GET | `/api/movies/:movieId/reviews` | Åben | Hent filmens anmeldelser |
| POST | `/api/movies/:movieId/reviews` | Login | Opret anmeldelse |
| PATCH | `/api/movies/:movieId/reviews/my-review` | Login | Rediger egen anmeldelse |
| DELETE | `/api/movies/:movieId/reviews/my-review` | Login | Slet egen anmeldelse |
| DELETE | `/api/movies/:movieId/reviews/:userId` | Admin | Slet en brugers anmeldelse |
| GET | `/api/loglist` | Login | Hent egne anmeldelser |
| GET | `/api/watchlist` | Login | Hent gemte film |
| POST | `/api/watchlist` | Login | Gem film med feltet `movie_id` |
| DELETE | `/api/watchlist/:movieId` | Login | Fjern film fra listen |

## AI og test

1. Opret en ny Git-gren, og åbn `si-backend` i Codex.
2. Bed Codex læse [AGENTS.md](AGENTS.md) og de filer, du vil ændre.
3. Beskriv, hvad du vil ændre, og hvordan det skal virke. Bed Codex forklare ændringen og skrive en test.
4. Brug `git diff` til at se, hvad Codex har ændret.

Kør derefter de samme tjek som [GitHub Actions](.github/workflows/ci.yml). Du skal bruge Node.js 22 og npm.

```bash
npm ci
npm run lint
npm exec -- tsc --noEmit
npm test
npm run build
```

Prøv ændringen på din egen computer. Tjek for eksempel, at du kun kan hente din watchlist, når du er logget ind. Til login og e-mail kan du bruge [Postman-samlingen](postman/seenit-account-email.postman_collection.json).
