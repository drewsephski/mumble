import { Data } from "effect";

/**
 * OpenRouter refused a request for a reason the user can act on. Network and
 * server failures use the shared NetworkFailure and ServerRejected variants.
 * - key: no key is saved, or OpenRouter does not accept it
 * - credits: the account or the key has nothing left to spend
 * - busy: too many requests right now
 */
export class OpenRouterRefused extends Data.TaggedError("OpenRouterRefused")<{
  message: string;
  reason: "key" | "credits" | "busy";
  httpStatus?: number;
}> {}
