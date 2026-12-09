import Database from "better-sqlite3";
import * as fs from "node:fs";
import { tmpdir } from "node:os";
import * as path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { importLegacyProfile } from "../../src/db/legacy-profile";

describe("importLegacyProfile", () => {
  let root: string;
  let legacy: string;
  let profile: string;

  const readNotes = (dir: string) => {
    const db = new Database(path.join(dir, "amical.db"), { readonly: true });
    try {
      return db.prepare("SELECT body FROM notes").pluck().all();
    } finally {
      db.close();
    }
  };

  const createLegacyDb = () => {
    fs.mkdirSync(legacy, { recursive: true });
    const db = new Database(path.join(legacy, "amical.db"));
    db.exec("CREATE TABLE notes (body TEXT)");
    db.prepare("INSERT INTO notes VALUES (?)").run("old note");
    return db;
  };

  beforeEach(() => {
    root = fs.mkdtempSync(path.join(tmpdir(), "legacy-profile-"));
    legacy = path.join(root, "Amical");
    profile = path.join(root, "Mumble");
  });

  afterEach(() => fs.rmSync(root, { recursive: true, force: true }));

  it("copies the database and models and leaves the old profile as it was", () => {
    createLegacyDb().close();
    fs.mkdirSync(path.join(legacy, "models"));
    fs.writeFileSync(path.join(legacy, "models", "ggml.bin"), "weights");

    expect(importLegacyProfile(legacy, profile)).toBe(true);

    expect(readNotes(profile)).toEqual(["old note"]);
    expect(
      fs.readFileSync(path.join(profile, "models", "ggml.bin"), "utf8"),
    ).toBe("weights");
    expect(readNotes(legacy)).toEqual(["old note"]);
    expect(fs.existsSync(path.join(legacy, "models", "ggml.bin"))).toBe(true);
  });

  it("includes rows the old app has not moved out of its write-ahead log", () => {
    const running = createLegacyDb();
    running.pragma("journal_mode = WAL");
    running.prepare("INSERT INTO notes VALUES (?)").run("just written");
    try {
      importLegacyProfile(legacy, profile);
      expect(readNotes(profile)).toEqual(["old note", "just written"]);
    } finally {
      running.close();
    }
  });

  it("does not bring the old history back after Reset app", () => {
    createLegacyDb().close();
    importLegacyProfile(legacy, profile);
    fs.rmSync(path.join(profile, "amical.db"));

    expect(importLegacyProfile(legacy, profile)).toBe(false);
    expect(fs.existsSync(path.join(profile, "amical.db"))).toBe(false);
  });

  it("never replaces a database that is already there", () => {
    createLegacyDb().close();
    fs.mkdirSync(profile);
    fs.writeFileSync(path.join(profile, "amical.db"), "mine");

    expect(importLegacyProfile(legacy, profile)).toBe(false);
    expect(fs.readFileSync(path.join(profile, "amical.db"), "utf8")).toBe(
      "mine",
    );
  });

  it("starts clean when there is no old profile", () => {
    expect(importLegacyProfile(legacy, profile)).toBe(false);
    expect(fs.existsSync(path.join(profile, "amical.db"))).toBe(false);
  });

  it("fails without leaving a database, so the next launch tries again", () => {
    fs.mkdirSync(legacy);
    fs.writeFileSync(
      path.join(legacy, "amical.db"),
      "not a database".repeat(99),
    );
    expect(() => importLegacyProfile(legacy, profile)).toThrow();
    expect(fs.existsSync(path.join(profile, "amical.db"))).toBe(false);

    fs.rmSync(path.join(legacy, "amical.db"));
    createLegacyDb().close();
    expect(importLegacyProfile(legacy, profile)).toBe(true);
    expect(readNotes(profile)).toEqual(["old note"]);
  });
});
