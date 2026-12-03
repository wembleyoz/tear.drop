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
| `TEARDROP_CHAT_ENABLED` | `1` | `0` od razu wyłącza rozmowę; strony dla asystentów AI działają dalej |
| `TEARDROP_SESSION_BUDGET_CENTS` | `20` | twardy limit kosztu jednej rozmowy w centach USD, pilnowany przez platformę |
| `TEARDROP_SESSIONS_PER_HOUR` | `20` | nowe rozmowy w ostatniej godzinie (wszyscy odwiedzający razem) |
| `TEARDROP_SESSIONS_PER_DAY` | `100` | nowe rozmowy w ostatnich 24 godzinach |
| `TEARDROP_MAX_TURNS` | `40` | wiadomości w jednej rozmowie |
| `TEARDROP_MAX_MESSAGE_CHARS` | `2000` | najdłuższa wiadomość |

Najgorszy przypadek przy domyślnych ustawieniach to 100 rozmów po 0,20 USD, czyli około **20 USD na dobę**. Liczniki rozmów pyta bezpośrednio API sesji, więc działają na wszystkich instancjach Vercela bez bazy danych.

## Zabezpieczenia

- Klucz API nigdy nie trafia do przeglądarki.
- Przeglądarka dostaje token rozmowy podpisany HMAC, a nie samo id sesji. Nie da się pisać do cudzej rozmowy.
- `/api/*` przyjmuje tylko żądania ze strony tej samej domeny (nagłówek `Origin`).
- Każda sesja ma budżet ustawiony w API (`budget.max_list_cost`). Po jego wyczerpaniu rozmowa się kończy.
- Wiadomości osób nie są logowane. Zapisane łzy zostają w `localStorage` przeglądarki.
- Limit na adres IP najlepiej ustawić w Vercel Firewall (Rate Limiting) dla `/api/session`, np. 5 rozmów na godzinę z jednego IP.

## Wdrożenie na Vercel

```bash
vercel link                       # wybierz albo utwórz projekt; Root Directory: web
vercel env add ANTHROPIC_API_KEY production
vercel env add TEARDROP_AGENT_ID production
vercel env add TEARDROP_ENVIRONMENT_ID production
vercel env add TEARDROP_SESSION_SECRET production
vercel --prod
```

`/api/turn` ma `maxDuration = 60` sekund. Zwykła tura trwa 5 do 20 sekund.

## Dla asystentów AI (Grok i inni)

Zwykłe adresy GET zwracają tekst i nie wywołują agenta, więc nic nie kosztują:

- `/llms.txt`: metoda Świadka i adresy talii (z adresem strony wstawionym automatycznie)
- `/card/draw?n=LOSOWA`: losowanie karty (losuje serwer)
- `/card/ID`, `/cards`, `/search?q=...`, `/manifest.txt`

Asystent, któremu użytkownik poda adres strony, czyta `/llms.txt` i prowadzi rozmowę sam.

## Pliki

- `app/page.tsx`, `app/chat.tsx`: interfejs rozmowy
- `app/api/session`, `app/api/turn`: API rozmowy z limitami
- `app/llms.txt`, `app/card`, `app/cards`, `app/search`, `app/manifest.txt`: strony tekstowe
- `lib/deck.ts`: talia, losowanie, wyszukiwanie BM25; tekst kart identyczny z `losuj.py` skilla
- `lib/witness.ts`: sesje, przekazywanie tur, narzędzia agenta
- `lib/token.ts`, `lib/guard.ts`, `lib/config.ts`: tokeny, sprawdzanie źródła, ustawienia

Definicję agenta (prompt, narzędzia) trzyma `../app/`: zmiany wysyła `../app/agent.py --apply`.
