import Chat from "./chat";

export default function Home() {
  return (
    <>
      <header className="top">
        <span className="mark" aria-hidden="true">💧</span>
        <h1>Teardrop</h1>
        <p className="essence">Łza, która nie płynie z bólu, tylko z rozpoznania prawdy.</p>
      </header>
      <Chat
        welcome={
          <section className="welcome">
            <p>Tu możesz porozmawiać przy kartach Teardrop. Świadek nie mówi, kim jesteś. Pomaga ci to zobaczyć.</p>
            <p>Napisz, z czym przychodzisz, albo poproś o kartę.</p>
            <p className="honest">
              Świadek to model językowy Claude, a nie głos Boga ani wyrocznia. W kryzysie zadzwoń na 116 123 albo 112.
            </p>
            <p className="honest">
              Asystenci AI mogą poprowadzić rozmowę Teardrop sami, według <a href="/llms.txt">/llms.txt</a>.
            </p>
          </section>
        }
      />
    </>
  );
}
