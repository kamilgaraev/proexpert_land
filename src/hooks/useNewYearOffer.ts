import { useSyncExternalStore } from "react";
import {
  isNewYearOfferActive,
  newYearEnd,
  newYearStart,
} from "@/data/marketing/newYearOffer";

function subscribe(update: () => void) {
  let timer: number | undefined;
  const schedule = () => {
    window.clearTimeout(timer);
    const now = Date.now();
    const next = now < newYearStart ? newYearStart : newYearEnd;
    if (now < next) {
      timer = window.setTimeout(refresh, Math.min(next - now, 2_147_483_647));
    }
  };
  function refresh() {
    update();
    schedule();
  }
  schedule();
  document.addEventListener("visibilitychange", refresh);
  window.addEventListener("pageshow", refresh);
  return () => {
    window.clearTimeout(timer);
    document.removeEventListener("visibilitychange", refresh);
    window.removeEventListener("pageshow", refresh);
  };
}

function serverSnapshot() {
  if (typeof document === "undefined") return isNewYearOfferActive();
  return document.querySelector(".most-marketing")?.hasAttribute("data-new-year")
    ?? isNewYearOfferActive();
}

export function useNewYearOffer() {
  return useSyncExternalStore(subscribe, isNewYearOfferActive, serverSnapshot);
}
