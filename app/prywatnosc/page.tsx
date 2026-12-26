// Privacy policy: a DRAFT for a lawyer to check. Keep it true to what the code does. Places marked
// "do uzupełnienia" or "do sprawdzenia" are decisions that are still open.

import type { Metadata } from "next";
import Link from "next/link";
import TermsChoice from "./terms-choice";

export const metadata: Metadata = {
  title: "Prywatność",
  robots: { index: false },
};

export default function PrivacyPage() {
  return (
    <main className="page">
      <h1>Prywatność</h1>
      <div className="divider short" aria-hidden="true" />
      <div className="prose">
        <h3>Kto odpowiada za dane</h3>
        <p>
          Za dane odpowiada twórca Teardrop. Kontakt w sprawach danych:{" "}
          <a href="mailto:tsadespeaks@duck.com">tsadespeaks@duck.com</a>.
        </p>

        <h3 id="rozmowa">Rozmowa, także bez konta</h3>
        <p>
          Wiadomości z rozmowy trafiają do firmy Anthropic, której model Claude prowadzi rozmowę. Anthropic przechowuje
          zapis każdej rozmowy do czasu jego usunięcia przez stronę. Rozmowę, która nie jest zapisana na koncie, strona
          usuwa po 7 dniach od jej rozpoczęcia. Zapisaną rozmowę usuwa, gdy ją usuwasz, wycofujesz zgodę na zapis albo
          usuwasz konto. Według dokumentacji Anthropic dane te nie służą do trenowania modeli bez wyraźnego pozwolenia,
          a rozmowy oznaczone przez systemy bezpieczeństwa mogą być przechowywane do 2 lat.
        </p>
        <p>
          Rozmowa może ujawniać rzeczy dotyczące wiary albo zdrowia psychicznego, czyli dane szczególnej kategorii
          (art. 9 RODO). Dlatego przed pierwszą wiadomością strona prosi o wyraźną zgodę na rozmowę (art. 6 ust. 1
          lit. a i art. 9 ust. 2 lit. a RODO). Bez niej rozmowa się nie zaczyna. Zgodę można wycofać w każdej chwili,
          tutaj, bez wpływu na to, co działo się wcześniej. Rozmowy sprzed wycofania strona usuwa jak zwykle, a na
          prośbę wysłaną na adres kontaktowy także wcześniej.
        </p>
        <TermsChoice />

        <h3>Konto</h3>
        <p>
          Do logowania potrzebny jest adres e-mail, na który przychodzi kod. Konto i sesje logowania obsługuje Neon
          Auth. Dane konta leżą w bazie w Unii Europejskiej (Frankfurt). Podstawa: wykonanie usługi, o którą prosisz
          (art. 6 ust. 1 lit. b RODO).
        </p>

        <h3>Zapis rozmów i łez</h3>
        <p>
          Tylko po zalogowaniu i wyraźnej zgodzie (art. 6 ust. 1 lit. a i art. 9 ust. 2 lit. a RODO). Zapisywane są
          wiadomości, odpowiedzi Świadka, karty i łzy, Światło, które zaznaczasz przy łzach, oraz krótki tytuł
          rozmowy, który model Claude nadaje jej na podstawie Twojej pierwszej wiadomości, w bazie Neon w Unii
          Europejskiej (Frankfurt). Treść i tytuły rozmów, zdania łez i zaznaczone Światło są szyfrowane przez stronę
          przed zapisem (AES-256-GCM). Nie są szyfrowane dane porządkowe:
          identyfikatory, daty, rodzaj wpisu i to, z której karty jest łza. Prowadzący stronę ma bazę i klucz, więc
          technicznie może odczytać treść.
        </p>
        <p>
          Zapisujemy też, kiedy i na którą wersję zgody padło „tak” oraz kiedy zgoda została wycofana. Ten ślad zostaje
          po wycofaniu, żeby można było to wykazać. Usunięcie konta usuwa także ten ślad. [Do sprawdzenia: czy po
          usunięciu konta ślad zgody należy jeszcze przez jakiś czas zachować.]
        </p>

        <h3>Ślady treningu na koncie</h3>
        <p>
          Ślady treningu trafiają na konto tylko za osobną, wyraźną zgodą (art. 6 ust. 1 lit. a i art. 9 ust. 2 lit. a
          RODO), niezależną od zgody na zapis rozmów i łez. Zapisywane są: ćwiczenie, jego długość, odpowiedź o uwadze,
          notatka i czas zakończenia. Ślady, które są już w przeglądarce, strona przenosi na konto tylko na Twoje
          polecenie. Nie trafiają do Świadka ani do Anthropic.
        </p>
        <p>
          Strona szyfruje ślady przed zapisem w bazie Neon w Unii Europejskiej (Frankfurt). Bez szyfrowania zostają
          numer śladu, czas zakończenia i to, do którego konta należy. Osoba prowadząca stronę ma i bazę, i klucz, więc
          technicznie może je odczytać. Zostają na koncie, dopóki ich nie usuniesz, nie wycofasz tej zgody w{" "}
          <Link href="/ustawienia">ustawieniach</Link> albo nie usuniesz konta. Usunięte mogą pozostać jeszcze przez
          około 6 godzin w kopii bazy na wypadek awarii. Data udzielenia i wycofania tej zgody zostaje do usunięcia konta.
        </p>

        <h3>Co zostaje w Twojej przeglądarce</h3>
        <ul>
          <li>
            Klucz bieżącej rozmowy, a gdy nie jest zapisywana na koncie, także jej treść, do zamknięcia karty
            przeglądarki (sessionStorage).
          </li>
          <li>
            Oznaczenie kampanii, z której przychodzisz, na przykład z reklamy (utm_source i utm_campaign z adresu, a przy
            linku z reklamy Meta bez nich samo „facebook”), do zamknięcia karty przeglądarki (sessionStorage).
          </li>
          <li>Twoja zgoda na rozmowę: jej wersja i chwila udzielenia (localStorage).</li>
          <li>
            Łzy, które nie są na koncie, i zaznaczone przy nich Światło, dopóki ich nie usuniesz albo nie przeniesiesz
            na konto, oraz to, że zostają tu na Twoje życzenie (localStorage).
          </li>
          <li>Czy dolna część menu jest rozwinięta (localStorage).</li>
          <li>Po zalogowaniu: pliki cookie niezbędne do utrzymania logowania.</li>
        </ul>
        <p>
          Trening: ślady, których nie ma na koncie (ćwiczenie, długość, odpowiedź o uwadze, notatka i czas)
          oraz niedokończona sesja ze szkicem notatki. Wylogowanie i usunięcie konta ich nie usuwa. Może je zobaczyć każdy, kto korzysta z tej samej przeglądarki. Ślady usuniesz pojedynczo na stronie{" "}
          <Link href="/cwiczenia">Trening</Link>, a wszystko naraz, czyszcząc dane przeglądarki.
        </p>
        <p>Nie ma tu reklam.</p>

        <h3 id="odwiedziny">Liczenie odwiedzin</h3>
        <p>
          Strona liczy odwiedziny w Vercel Web Analytics, bez plików cookie. Przy każdym otwarciu strony trafiają tam:
          jej adres bez parametrów i bez identyfikatora rozmowy, strona, z której przychodzisz, przybliżona lokalizacja
          (kraj, region, miasto), system, przeglądarka i rodzaj urządzenia. Odwiedzającego rozpoznaje skrót wyliczony z
          zapytania, który według Vercel znika po 24 godzinach. Strona nie przekazuje tam treści rozmów ani łez.
        </p>
        <p>
          Strona liczy też, ile rozmów zaczyna się każdego dnia i z której kampanii, jeśli adres ją oznaczał. Osobno
          dla każdego źródła kampanii liczy, ile razy ktoś otworzył stronę główną i doszedł na niej do pytań w części
          „Zanim wejdziesz”, ile razy strona otworzyła pustą rozmowę, ile razy ktoś przyszedł do niej z przycisku
          „Szepnij słowo”, wybrał podpowiedź albo sam zaczął coś pisać (bez treści i bez naciśnięć klawiszy), ile razy
          pokazała pytanie o zgodę na rozmowę, ile razy ktoś je odłożył albo się zgodził, ile razy padła pierwsza
          wiadomość nowej rozmowy, przyszła na nią pierwsza odpowiedź Świadka i pojawiła się w niej pierwsza łza (bez
          jej treści), ile razy w rozmowie pojawił się błąd.
          Liczy też, ile razy rozmowy nie udało się zacząć. Zapisuje tylko te liczby, bez niczego, co wskazuje na osobę albo
          rozmowę.
        </p>
        <p>
          Podstawa: prawnie uzasadniony interes, czyli wiedza, czy i jak strona jest używana (art. 6 ust. 1 lit. f
          RODO). [Do sprawdzenia: jak długo Vercel przechowuje te dane, przy czym raporty na obecnym planie obejmują
          miesiąc, i czy to liczenie nie wymaga zgody.]
        </p>

        <p id="statystyki">
          Strona nie korzysta z Google Analytics ani innych statystyk Google. Jeśli ta przeglądarka miała kiedyś na nie
          zgodę, przy najbliższej wizycie strona usuwa ich pliki cookie i zapisaną decyzję.
        </p>

        <h3>Komu dane są powierzane</h3>
        <ul>
          <li>Anthropic (Stany Zjednoczone): prowadzenie rozmowy.</li>
          <li>Neon (Databricks): baza danych i logowanie, region Unii Europejskiej.</li>
          <li>
            Vercel (firma ze Stanów Zjednoczonych): działanie strony i liczenie odwiedzin. Serwer strony działa we
            Frankfurcie, w Unii Europejskiej. Gotowe strony i pliki mogą być podawane z serwerów w innych krajach.
          </li>
          <li>Neon: wysyłanie kodów logowania na Twój adres e-mail, w ramach Neon Auth.</li>
        </ul>
        <p>
          Przekazywanie danych poza Europejski Obszar Gospodarczy: [do sprawdzenia: umowy powierzenia i podstawa
          przekazania dla każdego dostawcy, na przykład standardowe klauzule umowne].
        </p>
        <p>
          Dostawcy prowadzą też techniczne dzienniki, między innymi z adresem IP, potrzebne do działania i ochrony
          usługi (art. 6 ust. 1 lit. f RODO). Strona nie zapisuje w nich treści rozmów ani łez.
        </p>

        <h3>Jak długo</h3>
        <p>
          Rozmowy niezapisane na koncie: 7 dni od rozpoczęcia. Zapisane rozmowy i łzy: dopóki ich nie usuniesz, nie
          wycofasz zgody albo nie usuniesz konta. Konto: do jego usunięcia. Usunięte dane znikają z bazy od razu. W historii bazy u Neon, służącej do jej odtwarzania, mogą
          pozostać jeszcze przez około 6 godzin. [Do uzupełnienia: okres dla dzienników i śladu zgód.]
        </p>
        <p>
          Usunięcie rozmowy nie usuwa jej łez, a usunięcie łzy nie zmienia zapisu rozmowy po stronie Anthropic. Zapis
          u Anthropic jest usuwany zaraz po usunięciu danych u nas. Jeśli to się od razu nie uda, strona próbuje
          ponownie przy kolejnych rozmowach i usunięciach, a do tego czasu trzyma identyfikator tej rozmowy. Potem
          zostaje sama data jej rozpoczęcia, przez około dobę, do limitu liczby nowych rozmów.
        </p>

        <h3>Twoje prawa</h3>
        <p>
          Możesz żądać dostępu do danych, ich sprostowania, usunięcia, ograniczenia przetwarzania i przeniesienia, a
          zgodę wycofać w każdej chwili, bez wpływu na to, co działo się wcześniej. Pobranie danych konta, wycofanie
          zgody i usunięcie konta są w <Link href="/ustawienia">ustawieniach</Link>. W sprawie rozmów, których nie było
          na koncie, napisz na adres kontaktowy podany wyżej. Możesz też złożyć skargę do Prezesa Urzędu Ochrony Danych
          Osobowych.
        </p>

        <h3>Wiek</h3>
        <p>
          Ze strony mogą korzystać osoby, które mają co najmniej 16 lat. Zgadzając się na rozmowę, potwierdzasz, że
          masz co najmniej 16 lat. Jeśli dowiemy się, że z rozmowy albo konta korzysta osoba młodsza, usuniemy jej dane.
        </p>

        <h3>W kryzysie</h3>
        <p>Świadek to model językowy, nie pomoc kryzysowa. W kryzysie zadzwoń na 116 123 albo 112.</p>

        <p>
          <Link href="/rozmowa">Wróć do rozmowy</Link>
        </p>

        <p className="draft">
          To jest szkic do sprawdzenia przez prawnika. Nie jest jeszcze obowiązującą polityką prywatności.
        </p>
      </div>
    </main>
  );
}
