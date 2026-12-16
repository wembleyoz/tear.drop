"use client";

// The front page's two counts, each once a tab: the page opened, and the questions under
// "Zanim wejdziesz" reached on the screen. Only daily numbers, under the campaign source if any.

import { useEffect } from "react";
import { reportOnce } from "@/lib/steps";

export default function LandingSteps() {
  useEffect(() => {
    reportOnce("landing-shown");
    // Its heading, so a long list on a phone still counts once the section begins on the screen.
    const faq = document.getElementById("land-before");
    if (!faq) return;
    const seen = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        reportOnce("faq-reached");
        seen.disconnect();
      },
      { threshold: 1 },
    );
    seen.observe(faq);
    return () => seen.disconnect();
  }, []);
  return null;
}
