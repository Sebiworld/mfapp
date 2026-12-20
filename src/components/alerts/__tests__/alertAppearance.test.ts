import { describe, expect, it } from "vitest";
import { AlertDto } from "@models/utility-types/alert-dto.model";
import { ImageDto } from "@models/image-dto.model";
import { resolveAlertAppearance } from "../alertAppearance";

const logo = { id: 1, url: "/logo.png" } as unknown as ImageDto;
const themeVars = [{ name: "main", value: "#cc272a" }];

describe("resolveAlertAppearance", () => {
  it("uses project color, logo and title, never tinted", () => {
    const result = resolveAlertAppearance({
      id: 1,
      severity: "warning",
      project: {
        id: 10,
        title: "Annie",
        logo_square: logo,
        theme_vars: themeVars,
      },
    });

    expect(result.color).toBe("projectPrimary");
    expect(result.cssVars?.["--mf-palette-projectPrimary-main"]).toBe(
      "#cc272a"
    );
    expect(result.media).toEqual({ kind: "logo", image: logo });
    expect(result.eyebrow).toBe("Annie");
    expect(result.tinted).toBe(false);
  });

  it("falls back to the icon when the project has no logo", () => {
    const result = resolveAlertAppearance({
      id: 1,
      icon: "ticket",
      project: { id: 10, title: "Annie" },
    });

    expect(result.media).toEqual({ kind: "icon", name: "ticket" });
    expect(result.eyebrow).toBe("Annie");
  });

  it("ignores theme_vars without main", () => {
    const result = resolveAlertAppearance({
      id: 1,
      color: "secondary",
      project: {
        id: 10,
        title: "Annie",
        theme_vars: [{ name: "500", value: "#111111" }],
      },
    });

    expect(result.color).toBe("secondary");
    expect(result.cssVars).toBeUndefined();
  });

  it("ignores an empty main color and falls back to color and severity", () => {
    const withColor = resolveAlertAppearance({
      id: 1,
      color: "secondary",
      project: {
        id: 10,
        title: "Annie",
        theme_vars: [{ name: "main", value: "" }],
      },
    });

    expect(withColor.color).toBe("secondary");
    expect(withColor.cssVars).toBeUndefined();

    const withSeverity = resolveAlertAppearance({
      id: 1,
      severity: "error",
      project: {
        id: 10,
        title: "Annie",
        theme_vars: [{ name: "main", value: " " }],
      },
    });

    expect(withSeverity.color).toBe("error");
    expect(withSeverity.tinted).toBe(true);
  });

  it("uses the page color and no media for a plain info alert", () => {
    const result = resolveAlertAppearance({
      id: 1,
      color: null,
      severity: "info",
      icon: null,
    });

    expect(result.color).toBe("projectPrimary");
    expect(result.cssVars).toBeUndefined();
    expect(result.media).toBeNull();
    expect(result.eyebrow).toBeUndefined();
  });

  it("derives color, icon and label from severity", () => {
    const warning = resolveAlertAppearance({ id: 1, severity: "warning" });
    expect(warning.color).toBe("warning");
    expect(warning.media).toEqual({ kind: "icon", name: "warning" });
    expect(warning.tinted).toBe(true);
    expect(warning.labelledSeverity).toBe("warning");

    const error = resolveAlertAppearance({ id: 1, severity: "error" });
    expect(error.color).toBe("error");
    expect(error.media).toEqual({ kind: "icon", name: "alert-circle" });
    expect(error.tinted).toBe(true);
    expect(error.labelledSeverity).toBe("error");

    const success = resolveAlertAppearance({ id: 1, severity: "success" });
    expect(success.color).toBe("success");
    expect(success.media).toEqual({ kind: "icon", name: "checkmark-circle" });
    expect(success.tinted).toBe(false);
    expect(success.labelledSeverity).toBeUndefined();
  });

  it("tints by effective color, not by severity", () => {
    const result = resolveAlertAppearance({
      id: 1,
      severity: "info",
      color: "error",
    });

    expect(result.tinted).toBe(true);
    expect(result.labelledSeverity).toBeUndefined();
  });

  it("copes with legacy stored alerts", () => {
    const legacy = {
      id: 1,
      icon: "logo-facebook",
      type: "filled",
      classes: "width-600",
      color: "bg",
    } as unknown as AlertDto;

    const result = resolveAlertAppearance(legacy);

    expect(result.media).toBeNull();
    expect(result.color).toBe("projectPrimary");
    expect(result.tinted).toBe(false);
  });
});
