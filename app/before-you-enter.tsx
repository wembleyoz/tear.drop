// "Zanim wejdziesz": the questions people ask before their first conversation, folded so the front
// page stays quiet. The hero wakes curiosity, the text above gives meaning, these answers build
// trust, and the last button invites. Christianity is named here as the root, never as a gate: the
// person who does not believe is as natural a guest as the one who does. Native <details>, so it
// works without JavaScript and with a keyboard; the opening is animated in CSS where the browser can.

import Link from "next/link";

/** An answer may have several paragraphs, parted by an empty line. */
/** `open`: unfolded when the page loads, the one way in for someone who has not been here. */
type Question = { q: string; a: string; more?: { href: string; label: string }; open?: boolean };

export const QUESTIONS: Question[] = [
  {
    q: "Czym jest Teardrop?",
    a: "Teardrop to sztuka poznawania siebie poprzez zrozumienie własnych doświadczeń.\n\nTo doświadczenie kontemplacji: rozmowa ze Świadkiem, sztuczną inteligencją, która pomaga spojrzeć na siebie i rzeczywistość z innej perspektywy, a towarzyszy jej talia 74 kart.\n\nRozpoznanie należy do Ciebie.\n\nTeardrop nie daje Ci gotowych prawd. Pomaga dostrzec te, które możesz rozpoznać samodzielnie.",
  },
  {
    q: "Jak korzystać z Teardrop?",
    open: true,
    a: "Przyjdź z czymś małym i prawdziwym z dzisiejszego dnia. Jedno zdanie wystarczy. Pisz krócej, niż myślisz, bo Świadek idzie za szczegółem. Gdy tylko powtarza Twoje słowa, zatrzymaj się na chwilę: to pauza, nie błąd. Przy karcie nie pytaj, co znaczy, tylko zauważ, co w Tobie poruszyła. Łzy nie trzeba szukać, przychodzi sama, gdy coś rozpoznasz. Lepiej pięć minut wieczorem niż godzina raz w miesiącu. A najważniejsze dzieje się potem, gdy wracasz do swojego dnia z odrobinę większą uwagą.",
  },
  {
    q: "W jaki sposób Teardrop pomaga zrozumieć siebie?",
    a: "Piszesz, z czym przychodzisz: sytuację, myśl albo uczucie. Świadek nie ocenia i nie doradza. Zadaje pytania, które pomagają Ci zobaczyć, co w tym jest naprawdę Twoje. Jeśli chcesz, karta podsuwa obraz, od którego można zacząć.\n\nGdy coś dostrzeżesz, Świadek może zaprosić Cię, żeby nazwać to jednym zdaniem. To zdanie zostaje jako łza i możesz do niego wrócić.",
  },
  {
    q: "Czy Teardrop jest tarotem?",
    a: "Nie. Teardrop nie służy do wróżenia ani przewidywania przyszłości. Karty są symbolami, które otwierają przestrzeń do refleksji nad teraźniejszością.",
  },
  {
    q: "Kim jest Świadek i dlaczego jest sztuczną inteligencją?",
    a: "Świadek jest technologicznym żyroskopem do interpretowania rzeczywistości. Nie wskazuje Ci kierunku, lecz daje dodatkowy punkt odniesienia, dzięki któremu możesz spojrzeć na własne doświadczenia z innej perspektywy.\n\nNie mówi, kim jesteś. Nie rozstrzyga, co jest prawdą. Może się mylić.\n\nPomaga Ci dostrzec siebie. Rozpoznanie należy do Ciebie.",
  },
  {
    q: "Czy Teardrop jest aplikacją religijną?",
    a: "Teardrop czerpie inspirację z Ewangelii, mistyki chrześcijańskiej i symboliki hebrajskiej, ale nie wymaga przyjęcia żadnego światopoglądu. W talii znajdziesz również fragmenty Ewangelii, które możesz odczytywać duchowo, filozoficznie lub symbolicznie.\n\nNiezależnie od tego, w co wierzysz, jest tu miejsce dla Ciebie.",
  },
  {
    q: "Czy Teardrop to medytacja?",
    a: "Nie w sensie techniki: nie uczysz się tu oddechu ani skupienia. Teardrop jest bliższy temu, co różne tradycje kontemplacyjne znają jako nagłe rozpoznanie: w mistyce chrześcijańskiej, ale też na przykład w zenie, który nazywa je satori. Takiej chwili nie da się nikomu podać. Można tylko zrobić dla niej miejsce, i tym jest rozmowa ze Świadkiem.",
  },
  {
    q: "Dlaczego nie wybieram karty samodzielnie?",
    a: "Kartę losuje aplikacja. Jej symbol staje się punktem wyjścia do rozmowy, a nie odpowiedzią na Twoje pytania. To Ty odkrywasz, jakie znaczenie ma dla Ciebie.",
  },
  {
    q: "Czym jest łza?",
    a: "Łza to jedno zdanie, w którym własnymi słowami nazywasz to, co udało Ci się dostrzec. Nie musi towarzyszyć jej płacz. Jej istotą jest rozpoznanie.",
  },
  {
    q: "Czym jest Światło i Mapa Światła?",
    a: "Każda karta ma swoje Światło: kilka jakości, które w sobie niesie. Gdy łza powstaje w rozmowie przy karcie, w „Twoich łzach” możesz zaznaczyć pod nią to Światło, które w niej rozpoznajesz. Nikt nie zaznacza go za Ciebie.\n\nNa Mapie Światła zapalają się karty, przy których powstały Twoje łzy, a te, w których rozpoznajesz Światło, świecą jaśniej. Z czasem układają się w konstelacje.\n\nŁza z rozmowy bez karty nie ma Światła. Zostaje tym, czym jest: jednym zdaniem rozpoznania.",
  },
  {
    q: "Czy Teardrop zastępuje psychoterapię?",
    a: "Nie. Teardrop jest przestrzenią kontemplacji i autorefleksji, a nie narzędziem diagnostycznym ani formą profesjonalnej pomocy psychologicznej.",
  },
  {
    q: "Czy Teardrop jest bezpłatne i czy muszę zakładać konto?",
    a: "Rozmowa, karty i zapis łez nic nie kosztują. Konto nie jest potrzebne: bez niego Twoje łzy zostają w tej przeglądarce. Konto pozwala zachować rozmowy i łzy na dłużej i mieć je na każdym urządzeniu.",
  },
  {
    q: "Czy moje rozmowy są prywatne?",
    a: "Twoje wiadomości trafiają do Anthropic. Według Anthropic nie służą do trenowania modeli bez wyraźnego pozwolenia.\n\nBez konta strona usuwa rozmowę po 7 dniach, a łzy zostają tylko w Twojej przeglądarce. Z kontem rozmowy i łzy są zapisywane tylko za Twoją wyraźną zgodą, zaszyfrowane, w bazie w Unii Europejskiej. Możesz je w każdej chwili usunąć.\n\nStatystyki odwiedzin nie obejmują treści rozmów ani łez. Nie ma tu reklam.",
    more: { href: "/prywatnosc", label: "Więcej o prywatności" },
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
    acceptedAnswer: { "@type": "Answer", text: a.replace(/\n\n/g, " ") },
  })),
};

export default function BeforeYouEnter() {
  return (
    <section className="land-section before" aria-labelledby="land-before">
      <h2 id="land-before" className="land-label">Zanim wejdziesz</h2>
      <p className="before-lead">Najczęściej zadawane pytania.</p>
      <div className="faq">
        {QUESTIONS.map(({ q, a, more, open }) => (
          <details key={q} open={open}>
            <summary>
              <span>{q}</span>
            </summary>
            <div className="faq-answer">
              {a.split("\n\n").map((paragraph, i) => (
                <p key={i}>{paragraph}</p>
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
