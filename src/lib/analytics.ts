import { SPIN_VERSION, type SpinVersion } from "./spin-version";

export type AnalyticsEvent = {
  name: "spin_started";
  params: { spin_version: SpinVersion };
};

/** Payload for the spin. The animation has not run yet; it does not pick the places. */
export function spinStartedEvent(
  version: SpinVersion = SPIN_VERSION,
): AnalyticsEvent {
  return { name: "spin_started", params: { spin_version: version } };
}

type Gtag = (
  command: "event",
  name: string,
  params?: Record<string, string>,
) => void;

export function trackEvent(event: AnalyticsEvent, gtag?: Gtag): void {
  const send = gtag ?? readGtag();
  send?.("event", event.name, event.params);
}

export function trackSpinStarted(version: SpinVersion = SPIN_VERSION): void {
  trackEvent(spinStartedEvent(version));
}

function readGtag(): Gtag | undefined {
  if (typeof window === "undefined") return undefined;
  const w = window as Window & { gtag?: Gtag; dataLayer?: unknown[] };
  if (typeof w.gtag === "function") return w.gtag;
  w.dataLayer = w.dataLayer || [];
  const dataLayer = w.dataLayer;
  const shim: Gtag = (command, name, params) => {
    dataLayer.push({ command, name, ...(params ?? {}) });
  };
  w.gtag = shim;
  return shim;
}
