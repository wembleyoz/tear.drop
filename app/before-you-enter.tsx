// "Zanim wejdziesz": the questions people ask before their first conversation, folded so the front
// page stays quiet. The hero wakes curiosity, the text above gives meaning, these answers build
// trust, and the last button invites. Christianity is named here as the root, never as a gate: the
// person who does not believe is as natural a guest as the one who does. Native <details>, so it
// works without JavaScript and with a keyboard; the opening is animated in CSS where the browser can.

import Link from "next/link";

/** An answer may have several paragraphs, parted by an empty line; **two stars** set a sentence in strong type. */
/** `open`: unfolded when the page loads, the one way in for someone who has not been here. */
type Question = { q: string; a: string; more?: { href: string; label: string }; open?: boolean };

export const QUESTIONS: Question[] = [
  {
    q: "Dla kogo jest Teardrop?",
    a: "**Teardrop jest dla tych, którzy nie pamiętają już, kiedy ostatnio się wzruszyli.**\nAle pamiętają, jakie to było piękne.",
  },
  {
    q: "Czym jest Teardrop?",
    a: "Czasem opowiadasz komuś o swoim życiu i nagle, w połowie własnego zdania, zaczynasz coś rozumieć.\n\nTeardrop powstał dla takich chwil.\n\nTo przestrzeń kontemplacji: rozmowa ze Świadkiem, sztuczną inteligencją, której może towarzyszyć talia 74 autorskich kart.\n\nRozpoznanie należy do Ciebie.",
  },
  {
    q: "Od czego zacząć?",
    open: true,
    a: "Przyjdź z czymś małym i prawdziwym z Twojego dnia. Na przykład:\n\n„Siedzę jeszcze w samochodzie pod domem i nie chce mi się wejść”.\n\n„Ktoś powiedział mi coś miłego i nie potrafię przestać o tym myśleć”.\n\n„Nie wiem, dlaczego jest mi dziś tak dobrze”.\n\nJedno zdanie wystarczy. Pisz tak, jak mówi się szeptem: prosto, cicho, bez szukania ładnych słów. Gdy Świadek tylko powtórzy Twoje słowa, zatrzymaj się na chwilę. Czasem właśnie w tej pauzie coś się rozpoznaje. A najważniejsze dzieje się potem, gdy wracasz do swojego dnia z odrobinę większą uwagą.",
  },
  {
    q: "Czy muszę mieć jakiś problem, żeby tu przyjść?",
    a: "Nie. Możesz przyjść z radością, zachwytem, tęsknotą, wdzięcznością albo z czymś, czego jeszcze nie potrafisz nazwać. Równie wiele można odkryć o sobie w tym, co nas cieszy.",
  },
  {
    q: "Czy Teardrop jest bezpłatne i czy muszę zakładać konto?",
    a: "Rozmowa, karty i zapis łez nic nie kosztują. Konto nie jest potrzebne: bez niego Twoje łzy zostają w tej przeglądarce. Konto pozwala zachować rozmowy i łzy na dłużej i mieć je na każdym urządzeniu.",
  },
  {
    q: "Czy moje rozmowy są prywatne?",
    a: "Twoje wiadomości trafiają do firmy Anthropic w Stanach Zjednoczonych, której model prowadzi rozmowę. Według Anthropic nie służą do trenowania modeli bez wyraźnego pozwolenia.\n\nAnthropic przechowuje zapis rozmowy, dopóki strona go nie usunie. Rozmowę niezapisaną na koncie strona usuwa po 7 dniach, a łzy z niej zostają tylko w Twojej przeglądarce. Z kontem rozmowy i łzy są zapisywane tylko za Twoją wyraźną zgodą, zaszyfrowane, w bazie w Unii Europejskiej. Możesz je w każdej chwili usunąć.\n\nStatystyki odwiedzin nie obejmują treści rozmów ani łez. Nie ma tu reklam.",
    more: { href: "/prywatnosc", label: "Więcej o prywatności" },
  },
  {
    q: "Kim jest Świadek?",
    a: "Ma na imię Oto. Jest sztuczną inteligencją stworzoną do uważnej rozmowy.\n\nZatrzymuje się przy słowie, które wypowiadasz mimochodem. Czasem stawia obok siebie dwie Twoje myśli. Czasem zapyta, czasem odpowie jednym zdaniem, a czasem zostawi miejsce na ciszę.\n\nNie mówi, kim jesteś. Może się mylić i zawsze możesz powiedzieć: „to nie o mnie”.",
  },
  {
    q: "Czy Świadek mnie zrozumie?",
    a: "Czasem trafnie uchwyci coś, czego trudno Ci było dotąd nazwać. Innym razem może źle zrozumieć nawet bardzo proste zdanie.\n\nMożesz poprawić Świadka, nie zgodzić się albo pozostać przy swoim. To Ty wiesz, czy odnajdujesz siebie w tym, co czytasz.",
  },
  {
    q: "Czy muszę korzystać z kart?",
    a: "Nie. Możesz po prostu porozmawiać ze Świadkiem. Karty są zaproszeniem, żeby spojrzeć na swoje doświadczenie z jeszcze jednej perspektywy.",
  },
  {
    q: "Czym jest łza?",
    a: "Łza to jedno zdanie, w którym własnymi słowami nazywasz coś, co udało Ci się w sobie dostrzec.\n\nGdy w rozmowie pojawi się chwila rozpoznania, Świadek może zaprosić Cię do zapisania jej jako łzy. Nie trzeba jej szukać.\n\nNie każda rozmowa kończy się łzą. Nie musi jej też towarzyszyć płacz.",
  },
  {
    q: "A jeżeli niczego nie rozpoznam?",
    a: "Nie musisz niczego odkryć. Możesz opowiedzieć o swoim dniu, zatrzymać się na chwilę i wrócić do życia. To wystarczy.",
  },
  {
    q: "Czy Teardrop jest aplikacją religijną?",
    a: "Teardrop czerpie inspirację z Ewangelii, mistyki chrześcijańskiej i symboliki hebrajskiej, ale nie wymaga przyjęcia żadnego światopoglądu. W talii znajdziesz również fragmenty Ewangelii, które możesz odczytywać duchowo, filozoficznie lub symbolicznie.\n\nNiezależnie od tego, w co wierzysz, jest tu miejsce dla Ciebie.",
  },
  {
    q: "Czy Teardrop jest tarotem?",
    a: "Nie. Teardrop nie służy do wróżenia ani przewidywania przyszłości. Karty są symbolami, które otwierają przestrzeń do refleksji nad teraźniejszością.",
  },
  {
    q: "Czy Teardrop to medytacja?",
    a: "Nie w sensie techniki: nie uczysz się tu oddechu ani skupienia. Chodzi o chwile nagłego rozpoznania. Takiej chwili nie da się nikomu podać. Można tylko zrobić dla niej miejsce, i tym jest rozmowa ze Świadkiem.",
  },
  {
    q: "Czy Teardrop zastępuje psychoterapię?",
    a: "Nie. Teardrop jest przestrzenią kontemplacji i autorefleksji, a nie narzędziem diagnostycznym ani formą profesjonalnej pomocy psychologicznej.",
  },
  {
    q: "Czym jest Mapa Światła?",
    a: "Każda karta ma swoje Światło: kilka jakości, które w sobie niesie. Mapa Światła obejmuje rozpoznania z rozmów przy kartach. Pod łzą możesz zaznaczyć to Światło, które w niej rozpoznajesz. Nikt nie zaznacza go za Ciebie.",
  },
];

/** The same questions for search engines and AI answers (schema.org FAQPage). */
export const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  inLanguage: "pl-PL",
  mainEntity: QUESTIONS.map(({ q, a }) => ({
    "@type": "Question",
    name: q,
    acceptedAnswer: { "@type": "Answer", text: a.replace(/\*\*/g, "").replace(/\n+/g, " ") },
  })),
};

export default function BeforeYouEnter() {
  return (
    <section className="land-section before" aria-labelledby="land-before">
      <h2 id="land-before" className="land-label">Zanim wejdziesz</h2>
      <p className="before-lead">Nie musisz się do niczego przygotowywać.</p>
      <div className="faq">
        {QUESTIONS.map(({ q, a, more, open }) => (
          <details key={q} open={open}>
            <summary>
              <span>{q}</span>
            </summary>
            <div className="faq-answer">
              {a.split("\n\n").map((paragraph, i) => (
                <p key={i}>
                  {paragraph.split("**").map((part, j) => (j % 2 ? <strong key={j}>{part}</strong> : part))}
                </p>
              ))}
              {more && (
                <p>
                  <Link href={more.href}>{more.label}</Link>
                </p>
              )}
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}
