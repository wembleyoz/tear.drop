# Teardrop

**Aplikacja kontemplacyjna: rozmowa ze Świadkiem AI, któremu towarzyszy talia 74 kart.**
Działa na produkcji: [www.teardrop.in](https://www.teardrop.in)

![Teardrop](public/og.png)

> Prawda podana przez kogoś działa jak opinia, z którą można się kłócić.
> **Prawda rozpoznana samemu porusza.**

Teardrop pomaga człowiekowi zobaczyć coś prawdziwego o sobie, zamiast mu to mówić. Świadek (agent na Claude) nie ocenia i nie doradza: zadaje jedno pytanie naraz, czasem zatrzymuje rozmowę pauzą, a gdy człowiek coś rozpozna, zaprasza go, żeby ujął to w jedno własne zdanie. To zdanie zostaje zapisane jako „łza”, razem z kartą, przy której powstało.

To repozytorium zawiera aplikację webową: Next.js na Vercelu, Postgres na Neon i agenta w Claude Managed Agents. Definicja agenta (prompt, narzędzia) i zestaw testów rozmów leżą w osobnym, prywatnym repozytorium, bo są sercem produktu.

| | |
|---|---|
| Stos | TypeScript (strict), Next.js 16 (App Router), React 19, Drizzle ORM, Postgres (Neon), Neon Auth, Vercel (region `fra1`) |
| AI | Claude Managed Agents (Haiku 5.5), własne narzędzia agenta wykonywane po stronie serwera, streaming zdarzeń |
| Jakość | 19 plików testów (`node:test`), typy, lint, testy promptu na nagranych scenariuszach w repozytorium agenta |
| Koszty | twardy budżet na rozmowę ustawiony w API i wspólne limity: najgorszy przypadek to ok. 20 USD na dobę |
| Dane | treść szyfrowana AES-256-GCM, rozmowy bez konta usuwane po 7 dniach, logi bez treści |

---

## Architektura

```mermaid
flowchart LR
  person([Człowiek<br/>przeglądarka / PWA])

  subgraph vercel[Vercel, fra1]
    ui[Next.js<br/>strony i interfejs rozmowy]
    api[API rozmowy<br/>/api/session, /api/turn]
    acct[API konta<br/>łzy, rozmowy, zgoda, eksport]
    text[Strony tekstowe dla innych AI<br/>/llms.txt, /card/*, /search]
  end

  subgraph anthropic[Anthropic]
    agent[Świadek<br/>Managed Agent, Haiku]
  end

  subgraph neon[Neon, Frankfurt]
    db[(Postgres<br/>rozmowy, łzy, zgody, liczniki)]
    auth[Neon Auth<br/>logowanie kodem z e-maila]
  end

  person --> ui
  ui --> api & acct
  api -- sesje, zdarzenia, wyniki narzędzi --> agent
  api & acct --> db
  acct --> auth
  ai([Inny asystent AI]) --> text
```

Najważniejsze granice:

- **Przeglądarka nigdy nie rozmawia z Anthropic.** Dostaje token rozmowy podpisany HMAC, a nie identyfikator sesji, więc nie da się pisać do cudzej rozmowy.
- **Narzędzia agenta wykonuje serwer aplikacji** (`lib/witness.ts`): losowanie karty, karta dnia, otwarcie i wyszukiwanie w talii, pauza, zapis łzy. Wbudowane narzędzia platformy są odrzucane, więc agent nie ma dostępu do niczego poza talią.
- **Talia jest danymi, nie kodem.** Karty, manifest i metoda są kopiowane przy buildzie do `lib/generated/` i serwowane także jako zwykły tekst, dzięki czemu inny asystent (na przykład Grok) może poprowadzić rozmowę sam, bez kosztu po naszej stronie.

## Jedna tura rozmowy

```mermaid
sequenceDiagram
  autonumber
  actor P as Człowiek
  participant B as Przeglądarka
  participant S as Serwer (Next.js)
  participant A as Świadek (Managed Agent)
  participant D as Postgres

  P->>B: pierwsza wiadomość
  B->>B: zgoda na rozmowę (raz, wersjonowana)
  Note over B,S: przy zgodzie z wcześniejszej wizyty już wtedy, gdy człowiek zaczyna pisać
  B->>S: POST /api/session
  S->>S: Origin, BotID, limit na adres (HMAC IP), wspólne limity
  S->>A: utwórz sesję z budżetem
  S-->>B: token podpisany HMAC
  B->>S: POST /api/turn (token, tekst)
  S->>A: wiadomość
  loop strumień zdarzeń
    A-->>S: fragment odpowiedzi
    S-->>B: delta (na żywo)
    A-->>S: wywołanie narzędzia, np. draw_card
    S->>S: losowanie z talii
    S-->>A: wynik narzędzia
    S-->>B: karta do pokazania
  end
  S->>D: zapis tury (tylko konto ze zgodą, szyfrowane)
```

## Rozmowa jako maszyna stanów

Łuk rozmowy opisuje prompt, ale miejsca, w których pomyłka by bolała, pilnuje kod. Łza powstaje tylko jako odpowiedź na zaproszenie Świadka. Serwer porównuje zdanie, które agent chce zapisać, z tym, co człowiek naprawdę napisał (`lib/tear-guard.ts`). Polecenie w rodzaju „zapisz to jako łzę” nie zadziała, nawet podane jako komunikat systemu.

```mermaid
stateDiagram-v2
  state "Przyjście" as arrive
  state "Karta" as card
  state "Pytania" as questions
  state "Pauza" as pause
  state "Echo" as echo
  state "Zaproszenie" as invite
  state "Łza" as tear
  [*] --> arrive: z czym przychodzisz?
  arrive --> card: człowiek prosi o kartę
  arrive --> questions
  card --> questions: jedno pytanie z hasła karty
  questions --> pause: coś zostało zobaczone
  pause --> invite: człowiek wraca do tego spokojniej
  questions --> echo: rozpoznanie przyszło samo
  echo --> invite: człowiek potwierdza
  invite --> tear: odpowiada jednym zdaniem
  tear --> [*]: Ewangelia i afirmacja z karty
  questions --> [*]: rozmowa może skończyć się bez łzy
```

## Decyzje i kompromisy

Krótkie zapisy w stylu ADR. Przy każdej decyzji: co wybrałem, z czego zrezygnowałem i co świadomie odłożyłem.

**1. Managed Agents zamiast własnej pętli agenta.**
Platforma trzyma historię sesji, budżet i strumień zdarzeń, więc serwer jest bezstanowy, a wznowienie rozmowy po dniach to tylko nowy token do tej samej sesji. Koszt: zależność od API w becie i mniejsza kontrola nad kontekstem. Zysk: zero infrastruktury do utrzymania przy jednej osobie w zespole.

**2. Haiku zamiast większego modelu.**
Świadek ma mówić krótko i trafnie, a nie długo i mądrze. Do tej roli Haiku wystarcza, a jego koszt pozwala trzymać rozmowę za darmo i bez konta. Wybór sprawdziłem, porównując Haiku z większymi modelami na tych samych nagranych scenariuszach.

**3. Rozmowa bez konta, konto tylko do zapisu.**
Najniższy próg wejścia: człowiek z reklamy pisze od razu. Konto (Neon Auth, kod z e-maila) jest potrzebne dopiero, gdy ktoś chce zachować rozmowy i łzy na dłużej. Rozmowy bez konta nie trafiają do bazy, a u Anthropic są usuwane po 7 dniach.

**4. Bezpieczeństwo kosztów w trzech warstwach.**
Budżet na pojedynczą sesję jest ustawiony w samym API, więc żadna rozmowa go nie przekroczy, nawet przy błędzie w kodzie. Do tego wspólne limity na godzinę i dobę oraz limit na adres IP (przechowywany tylko jako HMAC). Przed tym wszystkim stoi BotID, żeby boty nie zużyły limitów wszystkich.

**5. Karta dnia deterministyczna, bez bazy.**
Ta sama karta dla wszystkich do północy czasu polskiego, wyliczana z sekretnego ziarna i daty (`lib/daily.ts`). Nie wymaga żadnej tabeli ani crona, a cały kalendarz jest powtarzalny.

**6. Liczniki kampanii i lejka bez danych osobowych.**
`conversation_days` trzyma tylko dzień, źródło, kampanię i liczbę. Link z reklamy Meta bez znaczników `utm` liczy się jako „facebook” po samej obecności `fbclid`, którego wartość nie jest nigdzie zapisywana. `chat_steps` to dzienne sumy kroków w drodze do rozmowy: pusta rozmowa otwarta, pytanie ze strony głównej pokazane i pisanie rozpoczęte przez samą osobę (te trzy najwyżej raz na kartę przeglądarki, bez treści i klawiszy), podpowiedź wybrana, pytanie o zgodę pokazane, odłożone, przyjęte, pierwsza wiadomość, pierwsza odpowiedź Świadka, błąd i odmowa startu. Kroki z przeglądarki osoby, która przyszła z kampanii, liczą się pod nazwą ze źródłem (`chat-opened:facebook`), więc drogę z reklamy widać osobno. Same liczby, więc widać, na którym kroku ludzie odpadają, bez śledzenia nikogo.

**7. Świadomie odłożone.**
Wersja angielska (prompt wymaga osobnego dopracowania tonu) i wielojęzyczna talia.

## Bezpieczeństwo i prywatność

Teardrop przetwarza dane szczególnej kategorii (RODO art. 9: wiara, zdrowie psychiczne), więc prywatność jest tu ograniczeniem architektury, a nie dodatkiem.

| Zagrożenie | Zabezpieczenie |
|---|---|
| Podszycie się pod cudzą rozmowę | token HMAC zamiast identyfikatora sesji; dostęp do danych zawsze dla użytkownika z sesji serwera, cudzy identyfikator daje 404 |
| Wywołanie API z innej strony | sprawdzenie nagłówka `Origin` na każdym `/api/*` |
| Boty zużywające budżet | Vercel BotID, limit na adres IP (HMAC), wspólne limity, budżet na sesję w API |
| Wstrzyknięcie poleceń przez wiadomość | narzędzia wykonuje serwer; zapis łzy sprawdzany względem słów człowieka; wbudowane narzędzia platformy odrzucane |
| Wyciek treści z bazy | AES-256-GCM z kontekstem w danych uwierzytelniających (`lib/crypto.ts`), więc zaszyfrowanej łzy nie da się podmienić w innym wierszu |
| Treść w logach | logi bez treści rozmów (`lib/log.ts`), analityka bez parametrów adresu |
| Prawo do usunięcia | eksport danych jako JSON, wycofanie zgody, usunięcie konta; usunięcia u Anthropic idą przez kolejkę z ponawianiem w tej samej transakcji co baza |

Zgoda na rozmowę i zgoda na zapis są osobne i wersjonowane: zmiana treści zgody unieważnia starą.

## Doświadczenie użytkownika

- **Strumieniowanie odpowiedzi** i stan „Świadek pisze”, żeby rozmowa nie wyglądała na zawieszoną.
- **Dostępność:** `aria-live` dla nowych wiadomości, zarządzanie fokusem w oknach potwierdzeń, natywne `<details>` w FAQ (działa bez JavaScript i z klawiatury), formy bez rodzaju gramatycznego, dopóki człowiek sam nie powie, jak o sobie mówi.
- **Ograniczony ruch i przezroczystość:** animacje wyłączane przy `prefers-reduced-motion`, nieprzezroczyste powierzchnie bez `backdrop-filter`.
- **Pamiętnik:** zapisane rozmowy ułożone według miesięcy, z łzą widoczną przy dniu, w którym powstała.
- **Jeden motyw, nocny**, niezależnie od ustawienia urządzenia, zbudowany na tokenach kolorów.
- **PWA:** instalacja na telefonie i strona offline z service workera.
- **Pierwszy ekran:** na telefonie 375×812 przycisk rozmowy jest widoczny bez przewijania, co ma znaczenie dla ruchu z reklam.

## Model danych

```mermaid
erDiagram
  USER ||--o{ USER_CONSENT : "udziela (wersja, data)"
  USER ||--o{ CONVERSATION : zapisuje
  CONVERSATION ||--o{ CONVERSATION_ITEM : "wiadomości, karty, łzy"
  USER ||--o{ TEAR : "zdanie, karta, dzień"
  CONVERSATION_ITEM {
    string content "szyfrowane"
  }
  TEAR {
    string sentence "szyfrowane"
  }
  SESSION_REMOVAL {
    string session_id "kolejka usunięć u Anthropic"
  }
  CONVERSATION_DAYS {
    date day
    string source
    string campaign
    int count
  }
  CHAT_STEPS {
    date day
    string step "zgoda, pierwsza wiadomość, odpowiedź, błąd"
    int count
  }
  SESSION_STARTS {
    string visitor "HMAC adresu IP"
    timestamp started_at
  }
```

Migracje są w `drizzle/`, schemat w `lib/db/schema.ts`.

## Praca z agentami AI

Projekt powstał w parze z agentami Claude Code, a nie tylko z pomocą podpowiedzi w edytorze:

- **Specyfikacja przed kodem.** Większe zmiany zaczynają się od opisu zamiaru i ograniczeń. Agent proponuje plan, a zmiany w tekstach, w filozofii produktu i każde wdrożenie wymagają mojej zgody.
- **Pamięć decyzji.** Decyzje produktowe i ich uzasadnienia są zapisywane jako trwała pamięć agenta, żeby kolejne sesje nie cofały ustaleń (na przykład: łza powstaje tylko z zaproszenia, landing ma jedno wejście).
- **Testy promptu jak testy kodu.** Zmiany w prompcie Świadka sprawdzam na nagranych scenariuszach (żałoba, rozmowa po powierzchni, pożegnanie, trudne przypadki i kryzys) i porównuję odpowiedzi między wersjami oraz modelami, zanim wdrożę nową wersję agenta.
- **Weryfikacja na produkcji.** Po każdym wdrożeniu agent sprawdza wynik na żywej stronie (HTML, obrazy kart, liczniki), a nie tylko lokalnie.

## Uruchomienie lokalne

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # testy bez bazy i bez agenta
```

Zmienne środowiskowe, baza, logowanie, wdrożenie i usuwanie danych opisuje [podręcznik utrzymania](docs/operations.pl.md).

## Mapa repozytorium

| Miejsce | Co tam jest |
|---|---|
| `app/` | strony (App Router), interfejs rozmowy, API |
| `app/rozmowy/` | Pamiętnik: zapisane rozmowy według miesięcy |
| `app/api/session`, `app/api/turn` | start rozmowy i tura ze strumieniem zdarzeń |
| `lib/witness.ts` | sesje agenta, obsługa zdarzeń i narzędzi |
| `lib/tear-guard.ts` | serwerowa ochrona zapisu łzy |
| `lib/deck.ts`, `lib/daily.ts` | talia, losowanie, wyszukiwanie BM25, karta dnia |
| `lib/crypto.ts`, `lib/token.ts`, `lib/guard.ts` | szyfrowanie, tokeny, sprawdzanie źródła |
| `lib/db/`, `drizzle/` | schemat, zapytania i migracje |
| `tests/` | testy jednostkowe (`node:test`) |
| `public/illustrations/` | 74 ilustracje kart w SVG |
