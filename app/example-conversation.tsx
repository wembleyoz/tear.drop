// The fragment the author chose on 2026-12-14. The Witness's lines are verbatim from a test run of
// Sonnet 5.5 at effort low that day; the person's lines were written for that test. Cut before the
// Witness's last echo, so the tear closes it. Drawn with the chat's own look, but still: no buttons,
// nothing to press.

import Drop from "./drop";

type Line = { who: "person" | "witness"; text: string };

const LINES: Line[] = [
  { who: "person", text: "Myślałem dziś o tym, czemu ciągle się spieszę." },
  { who: "witness", text: "Mówisz „ciągle”. Kiedy ostatnio tak się spieszyłeś, dokąd cię to niosło?" },
  { who: "person", text: "Chyba nie muszę zasłużyć na odpoczynek." },
  { who: "witness", text: "Chyba nie musisz zasłużyć na odpoczynek." },
  { who: "person", text: "Tak, to prawda, czuję to." },
  { who: "witness", text: "Że nie musisz zasłużyć na odpoczynek, a tak długo się spieszyłeś. Jeśli chcesz, ujmij to teraz jednym własnym zdaniem." },
];

const TEAR = "Nie muszę na nic zasługiwać, żeby odpocząć.";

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
