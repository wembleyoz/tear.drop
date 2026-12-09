// A fragment of one real conversation with the Witness, chosen by the author (2026-12-09): it shows
// what words alone cannot, that the Witness gives the person's own words back and the recognition
// stays theirs. The person's lines are the author's, verbatim, cut to their heart. Drawn with the
// chat's own look, but still: no buttons, nothing to press.

import Drop from "./drop";

type Line = { who: "person" | "witness"; text: string };

const LINES: Line[] = [
  { who: "person", text: "Od dawna wiem, że nie muszę nikomu udowadniać swojej wartości. Ale zauważam, że nadal to robię." },
  { who: "witness", text: "Kiedy to zauważasz, co dzieje się tuż przed tym, jak zaczynasz coś udowadniać?" },
  { who: "person", text: "Chyba pojawia się we mnie lęk, że jeśli nie zrobię czegoś wyjątkowego, stanę się dla innych niewidzialny." },
  { who: "witness", text: "Niewidzialny." },
  { who: "person", text: "Nie próbuję udowodnić swojej wartości. Próbuję zasłużyć na to, żeby zostać zauważonym." },
  { who: "witness", text: "Próbujesz zasłużyć na to, żeby zostać zauważonym." },
  { who: "person", text: "Tak. I chyba po raz pierwszy naprawdę to rozumiem. Piszę to i mam łzy w oczach." },
  { who: "witness", text: "Łzy są przy tym, co teraz widzisz.\nJeśli chcesz, ujmij to w jednym zdaniu, swoimi słowami.\nMożesz też nic nie dopisywać." },
];

const TEAR = "Moja wartość nie zależy od tego, czy ktoś mnie zauważa.";

export default function ExampleConversation() {
  return (
    <section className="land-section land-example" aria-labelledby="land-example">
      <h2 id="land-example" className="land-label">Fragment rozmowy</h2>
      <div className="land-dialog">
        {LINES.map((line) =>
          line.who === "person" ? (
            <div key={line.text} className="msg person">
              <span><span className="sr-only">Człowiek: </span>{line.text}</span>
            </div>
          ) : (
            <div key={line.text} className="msg witness">
              <span className="sr-only">Świadek: </span>{line.text}
            </div>
          ),
        )}
        <div className="tear">
          <Drop />
          <div className="sentence"><span className="sr-only">Łza: </span>{TEAR}</div>
        </div>
      </div>
    </section>
  );
}
