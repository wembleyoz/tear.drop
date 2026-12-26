// Consent to saving, shared by the server and the browser.

/** Version of the wording on /zgoda. Change it whenever what a person agrees to changes: consent
 *  given to an older wording then stops counting and the screen is shown again. */
export const CONSENT_VERSION = "2026-12-04";

/** Version of the consent to keeping the traces of exercises on the account, asked for on /cwiczenia.
 *  It stands and falls apart from the consent above, in the same table: the prefix tells them apart. */
export const PRACTICE_CONSENT = "trening-";
export const PRACTICE_CONSENT_VERSION = `${PRACTICE_CONSENT}2026-12-26`;

/** Version of the consent to the conversation itself, asked once in a browser before the first
 *  message: what a person writes may reveal faith or health (art. 9 GDPR) and goes to Anthropic.
 *  Change it whenever that wording changes, and the question is asked again. */
export const TERMS_VERSION = "2026-12-04.2";

/** What /api/consent answers. */
export type ConsentStatus = { given: boolean; givenAt: string | null };
