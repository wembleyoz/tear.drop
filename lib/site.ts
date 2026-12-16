// Teardrop: public identity.
// One drop. Many layers. One stream.

export const SITE_URL = "https://www.teardrop.in";

/** The immutable essence of Teardrop. */
export const ESSENCE =
  "Łza, która nie płynie z bólu, a z rozpoznania.";

/** The purpose of Teardrop, beyond its mechanics. */
export const ABOUT =
  "Sztuka poznawania siebie poprzez zrozumienie.";

/** Search results and social link previews.
 *  Universal invitation, independent of worldview.
 */
export const DESCRIPTION =
  "Doświadczenie kontemplacji, przestrzeń rozmowy, która pomaga głębiej zrozumieć siebie. " +
  "Pomaga zobaczyć to, co już jest.";

/** The landing page's title in search results and the browser tab: what Teardrop is, the conversation before the card. */
export const TITLE = "Teardrop · Rozmowa kontemplacyjna przy karcie";

/** The bold line under a shared link's picture. The picture already says "Teardrop, sztuka
 *  wejrzenia", so the line carries the essence, without its full stop. */
export const PREVIEW_TITLE = ESSENCE.replace(/\.$/, "");

/** The picture a shared link shows: public/og.jpg, a lighter 1200 x 630 copy of public/og.png, cut
 *  to the Open Graph shape. The version in the address makes Facebook fetch a new picture instead of
 *  its cached one; raise it when og.jpg changes. */
export const PREVIEW_IMAGE = {
  url: "/og.jpg?v=4",
  width: 1200,
  height: 630,
  alt: "Teardrop: kropla deszczu na szybie tramwaju, w której o świcie odbija się miasto",
};

/** The link preview every page shares; the front page adds its own address to it. */
export const OPEN_GRAPH: {
  type: "website";
  locale: string;
  siteName: string;
  title: string;
  description: string;
  images: (typeof PREVIEW_IMAGE)[];
} = {
  type: "website",
  locale: "pl_PL",
  siteName: "Teardrop",
  title: PREVIEW_TITLE,
  description: DESCRIPTION,
  images: [PREVIEW_IMAGE],
};

/** The public-facing expression of the project. */
export const SIGNATURE =
  "Jedna kropla. Wiele warstw. Jeden strumień.";
