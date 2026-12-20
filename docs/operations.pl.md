# Teardrop: strona Świadka (Next.js)

Rozmowa z agentem „Teardrop Witness” (Claude Managed Agents) oraz tekstowe strony, dzięki którym inni asystenci AI, np. Grok, mogą sami poprowadzić rozmowę Teardrop.

## Lokalnie

```bash
npm install
npm run dev        # http://localhost:3000
```

Ustawienia są w `.env.local` (nie trafia do gita). Zmienne opisuje tabela niżej.

`npm run dev` i `npm run build` najpierw uruchamiają `scripts/sync-deck.mjs`, który kopiuje talię z `../data`, `../MANIFEST.md` i `../app/prompts/llms.txt` do `lib/generated/`. Na Vercelu katalogu `../data` nie ma, więc używana jest skopiowana wersja. **Po zmianie kart uruchom `npm run sync-deck` przed wdrożeniem.**

## Zmienne środowiskowe

| Zmienna | Domyślnie | Co robi |
|---|---|---|
| `ANTHROPIC_API_KEY` | wymagana | klucz API; zostaje na serwerze |
| `TEARDROP_AGENT_ID` | wymagana | agent Świadka |
| `TEARDROP_ENVIRONMENT_ID` | wymagana | środowisko, w którym działają sesje |
| `TEARDROP_SESSION_SECRET` | wymagana | sekret do podpisywania tokenów rozmów (`openssl rand -base64 32`) |
| `TEARDROP_DAILY_SEED` | wymagana | ustala kolejność kart dnia (`openssl rand -base64 32`); zmiana przetasowuje wszystkie dni, także minione, więc ustaw ją raz i nie zmieniaj |
| `TEARDROP_CHAT_ENABLED` | `1` | `0` od razu wyłącza rozmowę; strony dla asystentów AI działają dalej |
| `TEARDROP_SESSION_BUDGET_CENTS` | `20` | twardy limit kosztu jednej rozmowy w centach USD, pilnowany przez platformę |
| `TEARDROP_SESSIONS_PER_HOUR` | `20` | nowe rozmowy w ostatniej godzinie (wszyscy odwiedzający razem) |
| `TEARDROP_SESSIONS_PER_DAY` | `100` | nowe rozmowy w ostatnich 24 godzinach |
| `TEARDROP_SESSIONS_PER_VISITOR_HOUR` | `5` | nowe rozmowy z jednego adresu IP w ostatniej godzinie |
| `TEARDROP_SESSIONS_PER_VISITOR_DAY` | `12` | nowe rozmowy z jednego adresu IP w ostatnich 24 godzinach |
| `TEARDROP_MAX_TURNS` | `40` | wiadomości w jednej rozmowie |
| `TEARDROP_MAX_MESSAGE_CHARS` | `4000` | najdłuższa wiadomość |
| `DATABASE_URL` | wymagana dla kont | Postgres na Neon przez pooler (host z `-pooler`); tego połączenia używa aplikacja |
| `DATABASE_URL_UNPOOLED` | wymagana dla migracji | bezpośrednie połączenie z tą samą gałęzią; używa go tylko `drizzle-kit` |
| `NEON_AUTH_BASE_URL` | wymagana dla kont | adres Neon Auth tej samej gałęzi (każda gałąź ma własny) |
| `NEON_AUTH_COOKIE_SECRET` | wymagana dla kont | sekret podpisujący ciasteczko sesji, co najmniej 32 znaki (`openssl rand -base64 32`) |
| `TEARDROP_DATA_KEY` | wymagana dla zapisu | klucz szyfrujący prywatną treść w bazie, 32 bajty w base64 (`openssl rand -base64 32`); jego utrata oznacza utratę zapisanej treści |

Najgorszy przypadek przy domyślnych ustawieniach to 100 nowych rozmów po 0,20 USD, czyli około **20 USD na dobę**. Do tego wznowione rozmowy z wcześniejszych dni mogą wydać to, co zostało z ich budżetu. Żadna rozmowa nie przekroczy łącznie swoich 0,20 USD. Liczniki rozmów pyta bezpośrednio API sesji, więc działają na wszystkich instancjach Vercela bez bazy danych. Rozmowy usunięte później (patrz „Usuwanie danych”) znikają z listy API, więc ich daty strona trzyma w bazie przez około dobę i dolicza do limitów. Gdy baza nie odpowiada, liczone są tylko rozmowy z listy API.

Bez zmiennych kont rozmowa działa, nie działa tylko logowanie.

## Baza i logowanie

Projekt Neon `teardrop` (`steep-poetry-90864965`), region `aws-eu-central-1` (Frankfurt). Lokalnie pracuje się na gałęzi `dev`, produkcja będzie używać `main`.

- Logowanie: Neon Auth, jednorazowy kod z e-maila. Pierwsze logowanie zakłada konto. Strona `/logowanie`, konto na dole menu po lewej.
- `/api/auth/*` przepuszcza tylko to, czego używa aplikacja: wysłanie kodu, logowanie kodem, odczyt sesji i wylogowanie.
- Nie ma globalnego `proxy.ts`. Rozmowa i strony tekstowe są publiczne.
- Schemat bazy: `lib/db/schema.ts`. Po zmianie: `npm run db:generate`, przejrzenie SQL w `drizzle/`, potem `npm run db:migrate` (gałąź z `.env.local`).

Ustawienie `.env.local` na gałąź `dev` (zapisuje `DATABASE_URL`, `DATABASE_URL_UNPOOLED` i `NEON_AUTH_BASE_URL`, resztę pliku zostawia):

```bash
neon env pull --project-id steep-poetry-90864965 --branch dev --file .env.local -e DATABASE_URL -e DATABASE_URL_UNPOOLED -e NEON_AUTH_BASE_URL
```

W obu adresach bazy warto zmienić `sslmode=require` na `sslmode=verify-full` (to samo zachowanie, bez ostrzeżenia `pg`).

### Zgoda i zapisane dane

Łzy i rozmowy to dane szczególnej kategorii (RODO art. 9), więc przed pierwszym zapisem potrzebna jest wyraźna zgoda.

- Ekran zgody: `/zgoda`, pokazywany po zalogowaniu, jeśli zgody brak. Pole wyboru jest domyślnie puste.
- Wycofanie: `/ustawienia`. Usuwa z bazy zapisane rozmowy i łzy tego konta i zleca usunięcie tych rozmów u Anthropic; zostaje ślad, kiedy zgoda była.
- Treść zgody ma wersję (`CONSENT_VERSION` w `lib/consent.ts`). Po zmianie tego, na co ktoś się godzi, trzeba ją podnieść: stara zgoda przestaje wtedy działać.
- `/api/consent`: `GET`, `POST`, `DELETE`, zawsze dla użytkownika z sesji po stronie serwera.
- Zdania łez, treść i tytuły rozmów są w bazie zaszyfrowane (AES-256-GCM, `lib/crypto.ts`, klucz `TEARDROP_DATA_KEY`).
- Polityka prywatności `/prywatnosc` to **szkic do sprawdzenia przez prawnika**. Przed publikacją trzeba uzupełnić miejsca w nawiasach kwadratowych.

### Zapis rozmów i łez

- Zapisywana jest rozmowa, którą zaczyna zalogowana osoba z ważną zgodą: `/api/session` zakłada wtedy wiersz w `conversations`. Rozmowa zaczęta bez konta albo przed zgodą nie trafia do bazy.
- `/api/turn` zapisuje po stronie serwera, w kolejności: wiadomość osoby, końcowe wiadomości Świadka, karty i łzy (`lib/record.ts`). Odpowiada nagłówkiem `X-Teardrop-Saved`. Błąd zapisu nie przerywa rozmowy: reszta tej tury nie jest zapisywana, a niezapisana łza zostaje w przeglądarce.
- Po odświeżeniu zapisana rozmowa wraca z bazy (`/api/conversation`), a pozostałe z `sessionStorage`. Bieżąca rozmowa należy do jednej karty przeglądarki. Rozmowa z konta znika z ekranu po wylogowaniu.
- Łzy z `localStorage` trafiają na konto tylko na prośbę (`/api/tears/import`). Przeglądarka podaje zdanie, datę i kartę. Fragment Ewangelii i afirmację serwer bierze z talii.
- „Nowa rozmowa” (w menu, a na wąskim ekranie także pod rozmową) czyści bieżącą rozmowę. Zapisana rozmowa zostaje na koncie.

### Strony i usuwanie danych

- `/lzy`: łzy z konta, od najnowszej, i osobno te, które są tylko w przeglądarce. Bez logowania tylko z przeglądarki.
- `/rozmowy` i `/rozmowy/:id`: lista zapisanych rozmów i podgląd z przyciskiem powrotu i usunięcia. Wymagają konta. Tytuł rozmowy nadaje Claude (Haiku, `lib/title.ts`) z pierwszej wiadomości, która mówi, o czym jest rozmowa; bez tytułu rozmowa nosi nazwę karty.
- `/ustawienia`: pobranie wszystkich danych konta jako JSON (`/api/account/export`), wycofanie zgody, usunięcie konta.
- API: `GET /api/tears`, `DELETE /api/tears/:id`, `GET /api/conversations`, `GET` i `DELETE /api/conversations/:id`, `DELETE /api/account`. Zawsze dla użytkownika z sesji; cudzy identyfikator daje 404.

### Wracanie do rozmowy

`POST /api/conversations/:id/resume` wydaje nowy token do tej samej sesji u Anthropic. Nie zakłada nowej sesji i niczego nie wysyła do agenta. Działa tylko dla własnej rozmowy (cudza daje 404) i przy ważnej zgodzie na zapis (bez niej 409). Rozmowa, której nie da się już kontynuować, daje 410 i zostaje do czytania: wyczerpany budżet, limit wiadomości, przerwana tura, zakończona albo nieistniejąca sesja (`lib/session-state.ts`).

Na ekranie wznowiona rozmowa zastępuje bieżącą. Strona pyta o to tylko wtedy, gdy bieżąca nie jest zapisana na koncie i nie skończyła się łzą.

Każde usunięcie kasuje wiersze z bazy. Co dzieje się z zapisem rozmowy u Anthropic:

| Co usuwasz | W bazie | U Anthropic |
|---|---|---|
| jedną łzę | łza i jej miejsce w zapisanej rozmowie | nic (zdanie zostaje w zapisie rozmowy) |
| jedną rozmowę | rozmowa i jej wpisy; łzy zostają bez powiązania | sesja usuwana |
| zgodę (wycofanie) | wszystkie rozmowy i łzy konta | te sesje usuwane |
| konto | wszystko, razem ze śladem zgód i kontem w `neon_auth` | te sesje usuwane |

Usunięcie sesji u Anthropic jest trwałe. Idzie przez kolejkę `session_removals`: wpis powstaje w tej samej transakcji co usunięcie z bazy, a sesja jest kasowana po wysłaniu odpowiedzi (trwającą najpierw się przerywa). Jeśli się nie uda, strona próbuje ponownie przy kolejnych rozmowach i usunięciach; sama z siebie, bez ruchu, nie próbuje. Po udanym usunięciu zostają tylko daty, do limitów.

Rozmów, które nie były zapisane na koncie (bez logowania, bez zgody), nic nie wiąże z osobą, więc te działania ich nie obejmują.

Konto jest usuwane bezpośrednio w tabelach `neon_auth` (`lib/db/accounts.ts`), w jednej transakcji z danymi. Ten schemat należy do Neona: po większych zmianach w Neon Auth warto sprawdzić usuwanie konta na gałęzi `dev`.

Testy bez bazy i bez agenta:

```bash
npm test
```

### Licznik rozmów (kampanie)

Ochrona limitów przed botami: `/api/session` przyjmuje tylko przeglądarkę potwierdzoną przez Vercel BotID (`instrumentation-client.ts`, `checkBotId()`; lokalnie zawsze przepuszcza). Każda trasa sprawdzana przez `checkBotId()` musi być na liście `protect`, inaczej każde żądanie wygląda na bota. Do tego limit na adres IP: tabela `session_starts` (migracja `0005`) trzyma tylko HMAC adresu z `TEARDROP_SESSION_SECRET` i czas, wpisy starsze niż doba są kasowane. Gdy baza nie odpowiada, limit na adres nie blokuje rozmowy (wspólne limity dalej działają).

Tabela `conversation_days` (migracja `0004`) liczy rozpoczęte rozmowy: dzień (czas polski), `utm_source`, `utm_campaign` i liczba. Rozmowa powstaje dopiero przy pierwszej wiadomości, więc to liczba osób, które naprawdę napisały do Świadka. Nic tu nie wskazuje na osobę ani rozmowę, a liczby zostają także po usunięciu rozmów (niezapisane znikają u Anthropic po 7 dniach).

Oznaczenie kampanii pochodzi z adresu, którym ktoś wszedł (`?utm_source=facebook&utm_campaign=grudzien`). Karta przeglądarki trzyma je w sessionStorage do pierwszej rozmowy i dłużej, do zamknięcia karty. Liczy się tylko krótki, prosty tag (litery, cyfry, `.`, `-`, `_`, do 60 znaków). Gdy tabeli jeszcze nie ma, rozmowa działa, a w logach pojawia się „conversation count failed”.

Odczyt w Neon SQL Editor, na gałęzi `main`:

```sql
select day, source, campaign, count
from conversation_days
where day >= date '2026-12-01'
order by day desc, count desc;
```

Suma dzienna, bez podziału na kampanie:

```sql
select day, sum(count) as rozmowy from conversation_days group by day order by day desc;
```

Tabela `chat_steps` (migracja `0006`) liczy dziennie kroki w drodze do rozmowy, też bez niczego, co wskazuje na osobę. Przeglądarka zgłasza przez `/api/step`: `chat-opened` (pusta rozmowa otwarta), `invite-shown` (pytanie ze strony głównej powitało osobę), `typing-started` (osoba sama zaczęła pisać; te trzy najwyżej raz na kartę), `starter-picked` (wybrana podpowiedź), `consent-shown`, `consent-later`, `consent-given` (pytanie o zgodę pokazane, odłożone, przyjęte), `first-message` (pierwsza wiadomość nowej rozmowy), `first-reply` (przyszła pierwsza odpowiedź Świadka) i `chat-error` (błąd w rozmowie). Serwer dopisuje `refused-bot` i `refused-cap`, gdy odmówi startu. Krok z przeglądarki osoby, która przyszła z kampanii, ma dopisane źródło po dwukropku (`consent-shown:facebook`); żeby zsumować krok bez względu na źródło, grupuj po `split_part(step, ':', 1)`. Nowy krok trzeba dopisać w `lib/db/chat-steps.ts`, a strona prywatności musi go wymieniać.

```sql
select day, step, count from chat_steps order by day desc, step;

-- ten sam lejek bez podziału na źródło
select day, split_part(step, ':', 1) as step, sum(count) from chat_steps group by 1, 2 order by 1 desc, 2;
```

### Trusted domains

Neon Auth przyjmuje logowanie tylko z dozwolonych adresów. Localhost jest dozwolony na gałęzi `dev`. Każdy adres podglądu na Vercelu trzeba dodać osobno, dokładnie, na gałęzi, której używa ten podgląd:

```bash
neon neon-auth domain add https://ADRES-PODGLADU.vercel.app --project-id steep-poetry-90864965 --branch dev
```

Nie dodawaj `https://*.vercel.app`: to zaufanie do każdej strony na Vercelu.

### Gałąź produkcyjna (przed pierwszym wdrożeniem z kontami)

Neon Auth na `main` jest włączony. Lokalny `.env.local` zostaje na gałęzi `dev`, a adres Neon Auth gałęzi `main` trafia tylko do zmiennych produkcyjnych na Vercelu. Ustawione są też: weryfikacja e-maila kodem, domeny produkcyjne (www.teardrop.in, teardrop.in i dwa adresy na Vercelu) i wyłączony localhost. Polecenia, które to ustawiają:

```bash
neon neon-auth config email-password update --project-id steep-poetry-90864965 --branch main --require-email-verification --email-verification-method otp
```

```bash
neon neon-auth domain add https://www.teardrop.in --project-id steep-poetry-90864965 --branch main
```

```bash
neon neon-auth domain add https://teardrop.in --project-id steep-poetry-90864965 --branch main
```

```bash
neon neon-auth domain add https://teardrop-liart.vercel.app --project-id steep-poetry-90864965 --branch main
```

```bash
neon neon-auth domain add https://teardrop-wembleyozs-projects.vercel.app --project-id steep-poetry-90864965 --branch main
```

```bash
neon neon-auth domain allow-localhost disable --project-id steep-poetry-90864965 --branch main
```

Migracje na `main` (dopiero tuż przed wdrożeniem, świadomie; zmienna z polecenia ma pierwszeństwo przed `.env.local`):

```bash
DATABASE_URL_UNPOOLED="$(neon connection-string main --project-id steep-poetry-90864965)" npm run db:migrate
```

Kody logowania na `main` wysyła od 8.12.2026 własny serwer SMTP: `smtpout.secureserver.net`, port 465, konto `hello@teardrop.in` (GoDaddy), nadawca „Teardrop”. Domena ma SPF, DKIM i DMARC. Hasło wpisuje się tylko w ukrytym polu, nigdy w poleceniu ani w repozytorium. Sprawdzenie i wiadomość próbna:

```bash
neon neon-auth config email-provider get --project-id steep-poetry-90864965 --branch main
```

```bash
neon neon-auth config email-provider test --project-id steep-poetry-90864965 --branch main --recipient-email hello@teardrop.in
```

Gdy kody przestaną dochodzić, to polecenie przywraca wspólnego nadawcę Neon (`auth@mail.myneon.app`, niskie limity, dobry do prób):

```bash
neon neon-auth config email-provider update --project-id steep-poetry-90864965 --branch main --type shared
```

Zmienne dla Vercela (produkcja: gałąź `main`) dodaje się przez `vercel env add`.

## Wygląd

- Ciemne tło o barwie zmierzchu, złoto, dużo powietrza i szklane powierzchnie (`backdrop-filter`) rozdzielane cienkimi liniami z rombem (`.divider`). Style są w `app/globals.css`.
- Fonty (`next/font`): Ysabeau do tekstu, Marcellus do nagłówków i nazw kart, Frank Ruhl Libre do liter hebrajskich. Daty w nagłówkach zostają w Ysabeau, bo zero w Marcellusie wygląda jak litera O.
- Menu po lewej: „Nowa rozmowa”, historia zapisanych rozmów pogrupowana po dniach, strony i konto. Poniżej 60rem wysuwa się z boku; zamyka je Escape, tło, przycisk i wybranie odnośnika.
- Wpis w historii otwiera podgląd. „Wróć do tej rozmowy” pozwala ją kontynuować (patrz „Wracanie do rozmowy”).
- Przy ograniczonej przezroczystości i bez `backdrop-filter` powierzchnie są nieprzezroczyste, a przy ograniczonym ruchu animacje są wyłączone.

## Zabezpieczenia

- Klucz API nigdy nie trafia do przeglądarki.
- Przeglądarka dostaje token rozmowy podpisany HMAC, a nie samo id sesji. Nie da się pisać do cudzej rozmowy.
- `/api/*` przyjmuje tylko żądania ze strony tej samej domeny (nagłówek `Origin`).
- Każda sesja ma budżet ustawiony w API (`budget.max_list_cost`). Po jego wyczerpaniu rozmowa się kończy.
- Wiadomości osób nie są logowane. Łzy, których nie ma na koncie, zostają w `localStorage` przeglądarki. Błędy zapisu i logowania trafiają do logu bez treści (`lib/log.ts`).
- Zapis, odczyt i usuwanie dotyczą zawsze użytkownika z sesji po stronie serwera. Bez sesji jest 401, a cudza rozmowa albo łza daje 404.
- Kody logowania wysyła Neon Auth. Dla `/api/auth/email-otp/send-verification-otp` warto też ustawić limit w Vercel Firewall.
- Limit na adres IP najlepiej ustawić w Vercel Firewall (Rate Limiting) dla `/api/session`, np. 5 rozmów na godzinę z jednego IP.

## Wdrożenie na Vercel

```bash
vercel link                       # wybierz albo utwórz projekt; Root Directory: web
vercel env add ANTHROPIC_API_KEY production
vercel env add TEARDROP_AGENT_ID production
vercel env add TEARDROP_ENVIRONMENT_ID production
vercel env add TEARDROP_SESSION_SECRET production
vercel env add TEARDROP_DAILY_SEED production
vercel --prod
```

Funkcje serwera działają we Frankfurcie (`regions` w `vercel.json`), w tym samym regionie co baza. Polityka prywatności mówi to samo, więc zmianę regionu trzeba wpisać w obu miejscach.

`/api/turn` ma `maxDuration = 60` sekund. Zwykła tura trwa 5 do 20 sekund.

## Dla asystentów AI (Grok i inni)

Zwykłe adresy GET zwracają tekst i nie wywołują agenta, więc nic nie kosztują:

- `/llms.txt`: metoda Świadka i adresy talii (z adresem strony wstawionym automatycznie)
- `/card/draw?n=LOSOWA`: losowanie karty (losuje serwer)
- `/card/today`: karta dnia, ta sama dla wszystkich do północy czasu polskiego (`lib/daily.ts`)
- `/card/ID`, `/cards`, `/search?q=...`, `/manifest.txt`

Asystent, któremu użytkownik poda adres strony, czyta `/llms.txt` i prowadzi rozmowę sam.

## Pliki

- `app/page.tsx`, `app/chat.tsx`, `app/use-conversation.ts`, `app/chat-storage.ts`, `app/tears-offer.tsx`: interfejs rozmowy
- `app/layout.tsx`, `app/shell.tsx`, `app/history.tsx`, `app/drop.tsx`, `app/globals.css`: układ, menu z historią i wygląd
- `app/api/session`, `app/api/turn`: API rozmowy z limitami
- `app/llms.txt`, `app/card`, `app/cards`, `app/search`, `app/manifest.txt`: strony tekstowe
- `lib/deck.ts`: talia, losowanie, wyszukiwanie BM25; tekst kart identyczny z `losuj.py` skilla
- `lib/witness.ts`: sesje, przekazywanie tur, narzędzia agenta
- `lib/token.ts`, `lib/guard.ts`, `lib/config.ts`: tokeny, sprawdzanie źródła, ustawienia
- `lib/auth`, `app/api/auth`, `app/logowanie`: konto i logowanie
- `lib/db`, `drizzle`, `drizzle.config.ts`: baza (Drizzle) i migracje
- `lib/consent.ts`, `app/api/consent`, `app/zgoda`, `app/ustawienia`, `app/use-consent.ts`: zgoda na zapis
- `lib/record.ts`, `lib/saving.ts`, `lib/db/conversations.ts`, `lib/db/tears.ts`, `lib/chat-items.ts`: zapis i odczyt rozmów i łez
- `app/api/conversation`, `app/api/tears/import`, `lib/tear-import.ts`, `lib/tear-limits.ts`: bieżąca rozmowa i przeniesienie łez
- `app/lzy`, `app/rozmowy`, `app/api/tears`, `app/api/conversations`, `app/chat-parts.tsx`, `app/confirm-delete.tsx`, `app/use-account-record.ts`, `app/dates.ts`, `lib/records.ts`: strony zapisanych łez i rozmów
- `app/api/conversations/[id]/resume`, `app/rozmowy/[id]/continue.tsx`, `lib/session-state.ts`: wracanie do rozmowy
- `app/api/account`, `lib/db/account-data.ts`, `lib/db/accounts.ts`: pobranie danych i usunięcie konta
- `lib/session-removal.ts`, `lib/removals.ts`, `lib/db/session-removals.ts`: usuwanie sesji u Anthropic
- `lib/crypto.ts`, `lib/log.ts`, `tests`: szyfrowanie, logi bez treści, testy
- `app/prywatnosc`: szkic polityki prywatności
- `vercel.json`: region funkcji serwera

Definicję agenta (prompt, narzędzia) trzyma `../app/`: zmiany wysyła `../app/agent.py --apply`.
