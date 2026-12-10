// @vitest-environment jsdom

import React from "react";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DownloadScreen } from "../../src/renderer/onboarding/components/screens/DownloadScreen";

const MODEL = "whisper-large-v3-turbo";

const mocks = vi.hoisted(() => ({
  download: vi.fn(),
  invalidate: vi.fn(),
  models: { data: undefined as unknown, isFetching: false },
  onProgress: undefined as undefined | ((data: unknown) => void),
}));

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock("@/trpc/react", () => {
  const utils = {
    models: { getDownloadedModels: { invalidate: mocks.invalidate } },
  };
  const download = { mutateAsync: mocks.download };
  const apply = { mutate: vi.fn() };
  return {
    api: {
      useUtils: () => utils,
      onboarding: {
        getRecommendedLocalModel: {
          useQuery: () => ({ data: "whisper-large-v3-turbo" }),
        },
        applySelectedModel: { useMutation: () => apply },
      },
      models: {
        downloadModel: { useMutation: () => download },
        getDownloadedModels: { useQuery: () => mocks.models },
        onDownloadProgress: {
          useSubscription: (
            _input: unknown,
            { onData }: { onData: (data: unknown) => void },
          ) => {
            mocks.onProgress = onData;
          },
        },
      },
    },
  };
});

const screenElement = () =>
  React.createElement(DownloadScreen, { onNext: vi.fn(), onBack: vi.fn() });

describe("DownloadScreen", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("shows the progress of a running download when the user comes back", () => {
    mocks.models = { data: {}, isFetching: false };
    mocks.download.mockReturnValue(new Promise(() => {}));
    render(screenElement()).unmount();
    render(screenElement());

    act(() =>
      mocks.onProgress?.({
        modelId: MODEL,
        progress: { progress: 42, bytesDownloaded: 42, totalBytes: 100 },
      }),
    );

    expect(screen.getByText("42%")).toBeTruthy();
    expect(screen.queryByText("onboarding.download.error")).toBeNull();
  });

  it("waits for a fresh list of models before it starts a download", () => {
    mocks.models = { data: {}, isFetching: true };
    const view = render(screenElement());
    expect(mocks.download).not.toHaveBeenCalled();

    mocks.models = {
      data: { [MODEL]: { id: MODEL, name: "Whisper Large v3 Turbo" } },
      isFetching: false,
    };
    view.rerender(screenElement());

    expect(mocks.download).not.toHaveBeenCalled();
    expect(
      screen.getByText("onboarding.download.alreadyInstalled"),
    ).toBeTruthy();
  });

  it("refreshes the list of models when the download is done", async () => {
    mocks.models = { data: {}, isFetching: false };
    mocks.download.mockResolvedValue(undefined);
    render(screenElement());
    await vi.waitFor(() => expect(mocks.invalidate).toHaveBeenCalledTimes(1));
  });
});
