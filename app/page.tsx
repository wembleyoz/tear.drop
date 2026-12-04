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
          <p>Każda karta jest lustrem. Każde słowo — spotkaniem.</p>
          <p>Z czym przychodzisz?</p>
          <div className="divider short" aria-hidden="true" />
          <p className="honest">
            <Link href="/lzy">Twoje łzy</Link> · <Link href="/prywatnosc">Prywatność</Link>
          </p>
        </section>
      }
    />
  );
}
