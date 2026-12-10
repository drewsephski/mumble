import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ModelService } from "../../src/services/model-service";

const MODEL = "whisper-large-v3-turbo";

const createService = () => {
  const service = new (ModelService as unknown as new (
    settings: unknown,
    auth: unknown,
  ) => ModelService)({}, {});
  vi.spyOn(service, "isModelDownloaded").mockResolvedValue(false);
  return service;
};

describe("downloading a model that is already downloading", () => {
  let answer: (response: Response) => void;
  const fetchMock = vi.fn(
    () => new Promise<Response>((resolve) => (answer = resolve)),
  );

  beforeEach(() => {
    fetchMock.mockClear();
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("joins the running download and reports its progress", async () => {
    const service = createService();
    const progress = vi.fn();

    const first = service.downloadModel(MODEL);
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    service.on("download-progress", progress);
    const second = service.downloadModel(MODEL);
    await vi.waitFor(() => expect(progress).toHaveBeenCalledTimes(1));
    expect(progress.mock.calls[0]).toMatchObject([
      MODEL,
      { modelId: MODEL, status: "downloading" },
    ]);

    answer(new Response(null, { status: 503, statusText: "Busy" }));
    const results = await Promise.allSettled([first, second]);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    for (const result of results) {
      expect(result).toMatchObject({
        status: "rejected",
        reason: { message: "Failed to download: 503 Busy" },
      });
    }
  });

  it("starts again after a failed download", async () => {
    const service = createService();
    for (const attempt of [1, 2]) {
      const download = service.downloadModel(MODEL);
      const failed = expect(download).rejects.toThrow("503");
      await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(attempt));
      answer(new Response(null, { status: 503 }));
      await failed;
    }
  });
});
