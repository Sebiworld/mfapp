import { describe, expect, it } from "vitest";
import { toInternalPath } from "../toInternalPath";

describe("toInternalPath", () => {
  it.each(["/", "/projekte/abc", "/projekte/abc/?a=1#b"])(
    "keeps %s",
    (path) => {
      expect(toInternalPath(path)).toBe(path);
    }
  );

  it.each([
    "//evil.example",
    "///evil.example",
    "/\\evil.example",
    "/\t/evil.example",
    "/.//evil.example",
    "https://evil.example",
    "javascript:alert(1)",
    "evil.example",
    "",
    "/anmelden",
    "/registrieren",
    "/registrieren/bestaetigen?token=abc",
    "/passwort-vergessen",
    "/passwort-zuruecksetzen?token=abc",
    undefined,
    null,
    42,
  ])("answers %s with the home page", (path) => {
    expect(toInternalPath(path)).toBe("/");
  });
});
