import { extractFormattedText } from "@amical/dictation-common-utils";
import { FormattingProvider, FormatParams } from "../../core/pipeline-types";
import { logger } from "../../../main/logger";
import { DEFAULT_CLEANUP_MODEL } from "../../../constants/openrouter-models";
import { createOpenRouter } from "@openrouter/ai-sdk-provider";

import { generateText } from "ai";
import type { OpenRouterAccess } from "../../../services/openrouter-access";
import { getUserAgent } from "../../../utils/http-client";

export class OpenRouterProvider implements FormattingProvider {
  readonly name = "openrouter";

  constructor(
    private readonly access: OpenRouterAccess,
    private readonly model: string,
  ) {}

  async format(params: FormatParams): Promise<string> {
    try {
      const {
        text,
        prompt: { systemPrompt, userPrompt },
        signal,
      } = params;

      // Build user prompt with context
      const userPromptContent = userPrompt(text);
      const requestPayload = {
        provider: this.name,
        endpoint: this.access.baseUrl,
        model: this.model,
        temperature: 0.1,
        maxTokens: 5000,
        instructions: systemPrompt,
        prompt: userPromptContent,
      };

      logger.pipeline.debug("Formatting LLM request payload", requestPayload);

      const provider = createOpenRouter({
        apiKey: await this.access.getToken(),
        baseURL: this.access.baseUrl,
        headers: { "User-Agent": getUserAgent() },
      });
      const { text: aiResponse } = await generateText({
        // Cleanup needs no reasoning, and dictation waits for the answer. Other
        // models may refuse to have it turned off.
        model: provider(
          this.model,
          this.model === DEFAULT_CLEANUP_MODEL.id
            ? { reasoning: { effort: "none" } }
            : undefined,
        ),
        instructions: requestPayload.instructions,
        prompt: requestPayload.prompt,
        temperature: requestPayload.temperature,
        maxOutputTokens: requestPayload.maxTokens,
        abortSignal: signal,
      });

      logger.pipeline.debug("Formatting LLM raw response", {
        provider: this.name,
        model: this.model,
        rawResponse: aiResponse,
      });

      // Extract formatted text from XML tags, with original input as fallback
      const extraction = extractFormattedText(aiResponse, text);

      if (extraction.usedFallback) {
        logger.pipeline.warn(
          {
            model: this.model,
            reason: extraction.reason,
            rawResponseLength: aiResponse.length,
          },
          "Formatting XML extraction failed, returning original text",
        );
      }

      logger.pipeline.debug("Formatting LLM parsed response", {
        provider: this.name,
        original: text,
        formatted: extraction.text,
        usedFallback: extraction.usedFallback,
        fallbackReason: extraction.reason,
      });

      return extraction.text;
    } catch (error) {
      logger.pipeline.error("Formatting failed:", error);
      throw error;
    }
  }
}
