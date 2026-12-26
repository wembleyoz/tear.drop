// The rosette: twelve guided exercises in four stages. Only words and shares of time, no logic.
// The texts are the author's, word for word (2026-12-25): do not correct them. They refer to no religion
// or tradition (2026-12-26). The ids are kept in people's browsers and accounts, so they never change.

import type { Path } from "./engine";

export const rosette: Path = {
  id: "rozeta",
  levels: [
    { id: "krotki", minutes: 3 },
    { id: "sredni", minutes: 7 },
    { id: "dlugi", minutes: 12 },
  ],
  stages: [
    { id: "uwaga", name: "Uwaga", lead: "Najpierw jedno miejsce, do którego można wracać." },
    { id: "puszczanie", name: "Puszczanie", lead: "Mniej trzymać, mniej udowadniać." },
    { id: "widzenie", name: "Widzenie", lead: "To samo co zwykle, ale naprawdę zobaczone." },
    { id: "jednosc", name: "Jedność", lead: "Granica między mną a resztą robi się cieńsza." },
  ],
  exercises: [
    {
      id: "jeden-oddech",
      stage: "uwaga",
      name: "Jeden oddech",
      why: "Ćwiczy powrót. Liczy się nie to, jak długo trwa skupienie, ale to, że zauważasz jego koniec.",
      question: "Co najczęściej odciągało uwagę?",
      steps: [
        { share: 0.15, text: "Usiądź stabilnie. Pozwól oddechowi płynąć tak, jak sam chce." },
        { share: 0.4, text: "Licz wydechy od jednego do dziesięciu. Potem znowu od jednego." },
        { share: 0.3, text: "Gdy zgubisz rachubę, wróć do jednego. Bez komentarza." },
        { share: 0.15, text: "Przestań liczyć. Zostań przy samym oddechu." },
      ],
    },
    {
      id: "jedno-slowo",
      stage: "uwaga",
      name: "Jedno słowo",
      why: "Ćwiczy prostotę. Jedno krótkie słowo zastępuje wszystkie myśli o tym, co najważniejsze.",
      question: "Jakie słowo przyszło i dokąd prowadziło?",
      steps: [
        { share: 0.2, text: "Wybierz krótkie słowo, które wskazuje na to, co dla Ciebie najgłębsze." },
        { share: 0.35, text: "Powtarzaj je w myśli, powoli. Nie rozważaj jego znaczenia." },
        { share: 0.3, text: "Gdy przyjdzie myśl, odpowiedz jej tylko tym słowem." },
        { share: 0.15, text: "Pozwól słowu ucichnąć. Zostaw kierunek, w którym prowadziło." },
      ],
    },
    {
      id: "jedna-rzecz",
      stage: "uwaga",
      name: "Jedna rzecz",
      why: "Ćwiczy wzrok, który nie szuka następnej rzeczy.",
      question: "Co stało się widoczne dopiero po chwili?",
      steps: [
        { share: 0.15, text: "Postaw przed sobą zwykły przedmiot. Kubek, kamień, liść." },
        { share: 0.35, text: "Patrz na niego miękko. Mrugaj swobodnie, kiedy oczy tego chcą." },
        { share: 0.3, text: "Gdy pojawia się nazwa albo ocena, wróć do kształtu, światła i cienia." },
        { share: 0.2, text: "Zamknij oczy. Zobacz, co z tej rzeczy zostało." },
      ],
    },
    {
      id: "rachunek-dnia",
      stage: "puszczanie",
      name: "Rachunek dnia",
      why: "Ćwiczy szczerość bez surowości. Dzień zostaje obejrzany, a potem oddany.",
      question: "Jaki mały gest wybierasz?",
      steps: [
        { share: 0.2, text: "Przypomnij sobie jedną rzecz z ostatniej doby, za którą jest wdzięczność." },
        { share: 0.35, text: "Przejdź dobę godzina po godzinie, jak ktoś życzliwy, kto tylko patrzy." },
        { share: 0.25, text: "Zatrzymaj się tam, gdzie coś zabolało albo się zamknęło." },
        { share: 0.2, text: "Odłóż tę dobę. Wybierz jeden mały gest na następną." },
      ],
    },
    {
      id: "nie-to",
      stage: "puszczanie",
      name: "Nie to, nie to",
      why: "Ćwiczy niewiedzę. Każda odpowiedź o tym, kim jesteś, okazuje się za mała.",
      question: "Którą odpowiedź najtrudniej było puścić?",
      steps: [
        { share: 0.2, text: "Zapytaj w myśli: kim jestem? Pozwól przyjść pierwszej odpowiedzi." },
        { share: 0.35, text: "Powiedz jej łagodnie: nie tylko to. Poczekaj na następną." },
        { share: 0.25, text: "Rola, imię, nastrój, myśl. Każdą zobacz i każdą puść." },
        { share: 0.2, text: "Zostań tam, gdzie kończą się odpowiedzi." },
      ],
    },
    {
      id: "otwarte-dlonie",
      stage: "puszczanie",
      name: "Otwarte dłonie",
      why: "Ćwiczy zgodę. Przez chwilę nic nie musi pójść po Twojej myśli.",
      question: "Co chciało zostać w dłoniach?",
      steps: [
        { share: 0.2, text: "Zaciśnij lekko dłonie. Pomyśl o czymś, co próbujesz kontrolować." },
        { share: 0.25, text: "Otwórz je powoli i połóż wnętrzem do góry." },
        { share: 0.35, text: "Z każdym wydechem oddaj trochę tego, co trzymasz. Nie musisz oddać wszystkiego." },
        { share: 0.2, text: "Niczego już nie oddawaj i niczego nie bierz. Bądź." },
      ],
    },
    {
      id: "wolne-czytanie",
      stage: "widzenie",
      name: "Wolne czytanie",
      why: "Ćwiczy słuchanie. Tekst nie jest tu do zrozumienia, tylko do przyjęcia.",
      question: "Które słowo się zatrzymało?",
      steps: [
        { share: 0.25, text: "Przeczytaj tekst powoli, najlepiej szeptem. Potem jeszcze raz." },
        { share: 0.25, text: "Wybierz jedno zdanie albo słowo, które się zatrzymało. Powtarzaj je." },
        { share: 0.25, text: "Odpowiedz mu w myśli, własnymi słowami." },
        { share: 0.25, text: "Odłóż słowa. Posiedź w tym, co po nich zostało." },
      ],
      reading: {
        text: "Woda nie pyta, czy zasługujesz na jej chłód. Światło nie sprawdza, kto otworzył okno. Najwięcej dostajesz wtedy, gdy przestajesz sięgać. To, czego szukasz, siedziało przy stole, zanim nakryto.",
        note: "Tekst napisany dla tej aplikacji.",
      },
    },
    {
      id: "dobre-zyczenie",
      stage: "widzenie",
      name: "Dobre życzenie",
      why: "Ćwiczy serce. Życzliwość okazuje się czynnością, której można się uczyć.",
      question: "Przy kim życzenie stawiało opór?",
      steps: [
        { share: 0.25, text: "Pomyśl o kimś, kogo łatwo lubić. Życz tej osobie spokoju." },
        { share: 0.25, text: "Życz tego samego sobie, tymi samymi słowami." },
        { share: 0.25, text: "Teraz komuś obojętnemu, kogo tylko mijasz." },
        { share: 0.25, text: "Poszerz życzenie na wszystkich, bez wyjątku i bez pośpiechu." },
      ],
    },
    {
      id: "ksiega-swiata",
      stage: "widzenie",
      name: "Księga świata",
      why: "Ćwiczy zachwyt. Każda rzecz wskazuje na więcej niż ona sama.",
      question: "Co okazało się cudem, choć jest zwykłe?",
      steps: [
        { share: 0.2, text: "Znajdź coś żywego albo niebo za oknem. Może być też Twoja dłoń." },
        { share: 0.3, text: "Przyjrzyj się szczegółowi, którego nikt nie zaplanował dla Ciebie." },
        { share: 0.3, text: "Pomyśl, ile musiało się wydarzyć, żeby to teraz tu było." },
        { share: 0.2, text: "Przestań myśleć. Pozwól, żeby samo istnienie tej rzeczy wystarczyło." },
      ],
    },
    {
      id: "kto-slucha",
      stage: "jednosc",
      name: "Kto słucha",
      why: "Ćwiczy odwrócenie uwagi: od tego, co widać, ku temu, co widzi.",
      question: "Co było tam, gdzie miał być słuchający?",
      steps: [
        { share: 0.25, text: "Słuchaj dźwięków wokół. Nie nazywaj ich." },
        { share: 0.25, text: "Zapytaj: kto słucha? Nie szukaj odpowiedzi w słowach." },
        { share: 0.3, text: "Gdy przyjdzie myśl, zapytaj: do kogo przyszła?" },
        { share: 0.2, text: "Puść pytanie. Zostań samym słuchaniem." },
      ],
    },
    {
      id: "wspominanie",
      stage: "jednosc",
      name: "Wspominanie",
      why: "Ćwiczy obecność tego, co najważniejsze, w samym środku ciała.",
      question: "Gdzie w ciele było to słowo?",
      steps: [
        { share: 0.2, text: "Przenieś uwagę do środka klatki piersiowej. Oddychaj zwyczajnie." },
        { share: 0.3, text: "Przywołaj imię albo słowo, które jest dla Ciebie święte lub drogie." },
        { share: 0.3, text: "Niech powraca w rytmie serca, coraz ciszej." },
        { share: 0.2, text: "Pozwól, żeby to ono pamiętało o Tobie." },
      ],
    },
    {
      id: "milczenie",
      stage: "jednosc",
      name: "Milczenie",
      why: "Ćwiczy czekanie bez oczekiwań. Tutaj nie ma już techniki.",
      question: "Czy cisza coś powiedziała?",
      steps: [
        { share: 0.15, text: "Usiądź tak, jakby obok w ciszy siedzieli inni ludzie." },
        { share: 0.35, text: "Nic nie rób. Nie próbuj nawet dobrze milczeć." },
        { share: 0.35, text: "Jeśli coś w Tobie przemówi, wysłuchaj. Jeśli nie, też dobrze." },
        { share: 0.15, text: "Podziękuj ciszy. Zabierz ją ze sobą." },
      ],
    },
  ],
};
