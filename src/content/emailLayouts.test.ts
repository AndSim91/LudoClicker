import { describe, expect, it } from "vitest";
import { EMAIL_CATALOG } from "./emailCatalog";
import { getEmailLayout } from "./emailLayouts";
import { buildEmailHtmlSource } from "./finalEmail";

describe("campaign layouts", () => {
  it("preserves the original presentation through level 3 and for legacy templates", () => {
    for (const level of [0, 1, 2, 3]) {
      expect(getEmailLayout(level, EMAIL_CATALOG[0].id).name).toBe("onde");
    }
    expect(getEmailLayout(7, "unknown").name).toBe("onde");
  });

  it.each([4, 5, 6, 7])("rotates layouts without extra typing at level %i", presentationLevel => {
    const copy = { subject: "Prova", body: "Invito\n\nCiao Elena,", presentationLevel };
    const length = buildEmailHtmlSource(copy).length;
    const layouts = EMAIL_CATALOG.map(({ id }) => {
      const source = buildEmailHtmlSource({ ...copy, templateId: id });
      expect(source).toHaveLength(length);
      return getEmailLayout(presentationLevel, id).name;
    });

    expect(new Set(layouts)).toEqual(new Set(["arena", "prova", "scuola", "onde"]));
    for (let i = 0; i < layouts.length; i++) {
      expect(layouts[i]).not.toBe(layouts[(i + 1) % layouts.length]);
    }
  });
});
