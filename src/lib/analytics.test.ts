import { describe, expect, it } from "vitest";
import { spinStartedEvent, trackEvent } from "./analytics";

describe("spin analytics", () => {
  it("sends the pool size with the spin", () => {
    expect(spinStartedEvent(6)).toEqual({
      name: "spin_started",
      params: { pool_size: "6" },
    });
  });

  it("forwards the event to gtag", () => {
    const calls: unknown[][] = [];
    trackEvent(spinStartedEvent(3), (...args) => {
      calls.push(args);
    });
    expect(calls).toEqual([["event", "spin_started", { pool_size: "3" }]]);
  });
});
