export type AnalyticsEvent = {
  name: "spin_started";
  params: { pool_size: string };
};

/** Payload for the spin. The winner is already chosen; the wheel only reveals it. */
export function spinStartedEvent(poolSize: number): AnalyticsEvent {
  return { name: "spin_started", params: { pool_size: String(poolSize) } };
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

export function trackSpinStarted(poolSize: number): void {
  trackEvent(spinStartedEvent(poolSize));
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
