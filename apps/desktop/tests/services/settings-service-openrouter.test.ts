import { afterEach, describe, expect, it, vi } from "vitest";
import { SettingsService } from "@services/settings-service";

const db = vi.hoisted(() => ({
  getSettingsSection: vi.fn(),
  updateSettingsSection: vi.fn(),
}));

vi.mock("@db/app-settings", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  ...db,
}));

describe("SettingsService.getOpenRouterConfig", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  const read = () =>
    SettingsService.prototype.getOpenRouterConfig.call(
      Object.create(SettingsService.prototype),
    );

  it("uses OPENROUTER_API_KEY when no key is saved", async () => {
    db.getSettingsSection.mockResolvedValue(undefined);
    vi.stubEnv("OPENROUTER_API_KEY", " env-key ");
    expect(await read()).toEqual({ apiKey: "env-key" });
    expect(db.updateSettingsSection).not.toHaveBeenCalled();
  });

  it("prefers the saved key", async () => {
    db.getSettingsSection.mockResolvedValue({
      openRouter: { apiKey: "saved-key" },
    });
    vi.stubEnv("OPENROUTER_API_KEY", "env-key");
    expect(await read()).toEqual({ apiKey: "saved-key" });
  });

  it("returns nothing when the env value is blank", async () => {
    db.getSettingsSection.mockResolvedValue({});
    vi.stubEnv("OPENROUTER_API_KEY", "");
    expect(await read()).toBeUndefined();
  });
});
