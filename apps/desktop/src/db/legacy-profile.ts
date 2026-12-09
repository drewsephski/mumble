import Database from "better-sqlite3";
import * as fs from "node:fs";
import * as path from "node:path";

// Mumble was named Amical, and the app name sets the userData folder. The
// first launch under the new name copies the old profile so history, settings
// and downloaded models are not lost.
export const LEGACY_APP_NAME = "Amical";

const DB_FILE = "amical.db";
const MODELS_DIR = "models";
// "Reset app" deletes the database. This marker outlives it, so a reset does
// not bring the old history back.
const MARKER_FILE = ".legacy-profile-checked";

/**
 * Copy the old profile's database and models into `profileDir`, once. The old
 * profile is only read, so an Amical that is still installed (or running)
 * keeps working. Returns true when a profile was copied.
 *
 * Throws when the copy fails: starting with an empty database instead would
 * look like data loss and stop the next launch from trying again.
 */
export function importLegacyProfile(
  legacyDir: string,
  profileDir: string,
): boolean {
  const marker = path.join(profileDir, MARKER_FILE);
  if (fs.existsSync(marker)) return false;

  const legacyDb = path.join(legacyDir, DB_FILE);
  const profileDb = path.join(profileDir, DB_FILE);
  fs.mkdirSync(profileDir, { recursive: true });

  const shouldImport = !fs.existsSync(profileDb) && fs.existsSync(legacyDb);
  if (shouldImport) {
    const legacyModels = path.join(legacyDir, MODELS_DIR);
    if (fs.existsSync(legacyModels)) {
      fs.cpSync(legacyModels, path.join(profileDir, MODELS_DIR), {
        recursive: true,
        // Models can be gigabytes: clone instead of copying where the file
        // system can (APFS).
        mode: fs.constants.COPYFILE_FICLONE,
      });
    }

    // serialize() is a consistent snapshot even while the old app writes; a
    // file copy is not. The rename comes last, so a copy that was cut short
    // is done again on the next launch.
    const source = new Database(legacyDb, { readonly: true });
    const partialDb = `${profileDb}.partial`;
    try {
      fs.writeFileSync(partialDb, source.serialize());
    } finally {
      source.close();
    }
    fs.renameSync(partialDb, profileDb);
  }

  fs.writeFileSync(marker, "");
  return shouldImport;
}
