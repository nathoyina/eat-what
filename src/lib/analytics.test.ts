import { describe, expect, it } from "vitest";
import { spinStartedEvent, trackEvent } from "./analytics";
import { SPIN_VERSION, SPIN_VERSIONS } from "./spin-version";

describe("spin_started", () => {
  it("sends wheel_v1 or cards_v2 with the event", () => {
    expect(SPIN_VERSIONS).toContain(SPIN_VERSION);
    expect(spinStartedEvent("wheel_v1")).toEqual({
      name: "spin_started",
      params: { spin_version: "wheel_v1" },
    });
    expect(spinStartedEvent("cards_v2")).toEqual({
      name: "spin_started",
      params: { spin_version: "cards_v2" },
    });
  });

  it("forwards the event to the analytics sink", () => {
    const calls: unknown[][] = [];
    trackEvent(spinStartedEvent("cards_v2"), ((...args: unknown[]) => {
      calls.push(args);
    }) as never);
    expect(calls).toEqual([
      ["event", "spin_started", { spin_version: "cards_v2" }],
    ]);
  });
});
