// Consent to saving, shared by the server and the browser.

/** Version of the wording on /zgoda. Change it whenever what a person agrees to changes: consent
 *  given to an older wording then stops counting and the screen is shown again. */
export const CONSENT_VERSION = "2026-12-04";

/** What /api/consent answers. */
export type ConsentStatus = { given: boolean; givenAt: string | null };
