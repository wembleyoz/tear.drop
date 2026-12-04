import Link from "next/link";
import Chat from "./chat";
import Drop from "./drop";

export default function Home() {
  return (
    <Chat
      welcome={
        <section className="welcome">
          <Drop />
          <p className="wordmark">Teardrop</p>
          <p className="essence">Łza, która nie płynie z bólu, tylko z rozpoznania prawdy.</p>
          <div className="divider" aria-hidden="true" />
          <p>Tu możesz porozmawiać przy kartach Teardrop. Świadek nie mówi, kim jesteś. Pomaga ci to zobaczyć.</p>
          <p>Napisz, z czym przychodzisz, albo poproś o kartę.</p>
          <div className="divider short" aria-hidden="true" />
          <p className="honest">
            Świadek to model językowy Claude, a nie głos Boga ani wyrocznia. W kryzysie zadzwoń na 116 123 albo 112.
          </p>
          <p className="honest">
            Asystenci AI mogą poprowadzić rozmowę Teardrop sami, według <a href="/llms.txt">/llms.txt</a>.
          </p>
          <p className="honest">
            <Link href="/lzy">Twoje łzy</Link> · <Link href="/prywatnosc">Prywatność</Link>
          </p>
        </section>
      }
    />
  );
}
