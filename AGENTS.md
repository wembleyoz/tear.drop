<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Teardrop: zasady dla asystentów AI

To repozytorium jest publiczne, a push na `main` od razu wdraża www.teardrop.in. Jest submodułem prywatnego repozytorium projektu. Jeśli masz do niego dostęp, przeczytaj najpierw `../AGENTS.md` i `../HANDOFF.md`: tam są pełne zasady i stan projektu.

- Push tylko po wyraźnej zgodzie autora; jedna zgoda obejmuje jeden push.
- Nic prywatnego w tym repo: żadnych sekretów, adresów e-mail, identyfikatorów użytkowników ani treści rozmów.
- `.env.local` wskazuje na gałąź `dev` bazy, nie na produkcję (patrz `docs/operations.pl.md`). Lokalna strona rozmawia jednak z prawdziwym agentem Świadka, więc nie wysyłaj lokalnie wiadomości.
- Nowy CSS używa tokenów z `:root` w `app/globals.css`; jest tylko motyw nocny (od 19.12.2026), bez wariantu dla jasnego wyglądu urządzenia.
- Teksty strony po polsku; nazwy w kodzie po angielsku; nigdy długiej pauzy (em dash) w tekstach, komentarzach i commitach.
- Testy przed pushem: `npx tsc --noEmit`, `npm run lint`, `npm test`.
