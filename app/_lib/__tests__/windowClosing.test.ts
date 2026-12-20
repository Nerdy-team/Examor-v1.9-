import { describe, expect, it, vi } from "vitest";
import { mayClose, registerCloseGuard, within } from "../windowClosing";

describe("window closing", () => {
  it("closes when no part of the page has a guard", async () => {
    expect(await mayClose()).toBe(true);
  });

  it("stays open when a guard keeps it, closes once that guard is gone", async () => {
    const keep = registerCloseGuard(async () => false);
    const pass = vi.fn(async () => true);
    const stop = registerCloseGuard(pass);
    expect(await mayClose()).toBe(false);
    expect(pass).not.toHaveBeenCalled(); // (the first guard already kept it open)
    keep();
    expect(await mayClose()).toBe(true);
    expect(pass).toHaveBeenCalledOnce();
    stop();
  });

  it("a guard that fails does not keep the window open", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const stop = registerCloseGuard(async () => {
      throw new Error("broken");
    });
    expect(await mayClose()).toBe(true);
    stop();
    error.mockRestore();
  });

  it("a save that never ends counts as the fallback after the limit", async () => {
    vi.useFakeTimers();
    const result = within(new Promise<boolean>(() => {}), 8000, false);
    vi.advanceTimersByTime(8000);
    expect(await result).toBe(false);
    vi.useRealTimers();
    expect(await within(Promise.resolve(true), 8000, false)).toBe(true);
    expect(await within(Promise.reject(new Error("disk")), 8000, false)).toBe(false);
  });
});
