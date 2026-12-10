// @vitest-environment jsdom

import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OpenRouterKeyForm } from "../../src/components/openrouter-key-form";

const mocks = vi.hoisted(() => ({ openExternal: vi.fn() }));

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock("@/trpc/react", () => {
  const idle = () => ({ mutateAsync: vi.fn(), isPending: false });
  return {
    api: {
      useUtils: () => ({}),
      models: { validateOpenRouterConnection: { useMutation: idle } },
      settings: { setOpenRouterConfig: { useMutation: idle } },
      onboarding: {
        openExternal: { useMutation: () => ({ mutate: mocks.openExternal }) },
      },
    },
  };
});

describe("OpenRouterKeyForm", () => {
  beforeEach(() => {
    // All that onboarding-preload.ts gives the setup window.
    vi.stubGlobal("electronAPI", { platform: "darwin" });
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("opens the OpenRouter keys page from the setup window", () => {
    render(React.createElement(OpenRouterKeyForm));

    fireEvent.click(screen.getByText("openRouterKey.getKey"));

    expect(mocks.openExternal).toHaveBeenCalledWith({
      url: "https://openrouter.ai/keys",
    });
  });
});
