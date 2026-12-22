"use client";

// The front page's counts, each once a tab: the page opened, the questions under "Zanim wejdziesz"
// reached on the screen, and each of the three buttons into the conversation clicked. Only daily
// numbers, under the campaign source if any.

import { useEffect } from "react";
import { reportOnce } from "@/lib/steps";

const BUTTON_STEPS = ["whisper-clicked", "talk-clicked-mid", "talk-clicked-end"] as const;

export default function LandingSteps() {
  useEffect(() => {
    reportOnce("landing-shown");

    // The three buttons, told apart by their data-step. The report is fire-and-forget with
    // keepalive, so it still goes out when the click leaves the page.
    const clicked = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest("a[data-step]") : null;
      const step = BUTTON_STEPS.find((name) => name === link?.getAttribute("data-step"));
      if (step) reportOnce(step);
    };
    document.addEventListener("click", clicked);

    // The questions' heading, so a long list on a phone still counts once the section begins on the screen.
    const faq = document.getElementById("land-before");
    const seen = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        reportOnce("faq-reached");
        seen.disconnect();
      },
      { threshold: 1 },
    );
    if (faq) seen.observe(faq);

    return () => {
      document.removeEventListener("click", clicked);
      seen.disconnect();
    };
  }, []);
  return null;
}
