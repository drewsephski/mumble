import { safeStorage } from "electron";
import { logger } from "../main/logger";

const PREFIX = "encrypted:";

/**
 * Encrypts a secret with a key that the system keeps for this app (Keychain on
 * macOS, DPAPI on Windows). Returns it unchanged where the system offers no
 * such key, as on some Linux desktops.
 */
export function encryptToken(token: string): string {
  return safeStorage.isEncryptionAvailable()
    ? PREFIX + safeStorage.encryptString(token).toString("base64")
    : token;
}

/** Reads a token from `encryptToken`, or one saved before tokens were
 * encrypted. Null when this computer cannot decrypt it. */
export function decryptToken(stored: string): string | null {
  if (!stored.startsWith(PREFIX)) return stored;
  try {
    return safeStorage.decryptString(
      Buffer.from(stored.slice(PREFIX.length), "base64"),
    );
  } catch (error) {
    logger.main.warn("Could not decrypt a saved sign-in", { error });
    return null;
  }
}
