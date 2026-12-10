import { describe, expect, it } from "vitest";
import { dateOfInput, inputOfDate } from "@/lib/date-input";

describe("valeur d'un champ de date", () => {
  it("lit une date AAAA-MM-JJ en date locale", () => {
    const date = dateOfInput("2026-03-29");
    expect(date?.getFullYear()).toBe(2026);
    expect(date?.getMonth()).toBe(2);
    expect(date?.getDate()).toBe(29);
  });

  it("refuse une valeur vide, mal formée ou impossible", () => {
    expect(dateOfInput("")).toBeUndefined();
    expect(dateOfInput(undefined)).toBeUndefined();
    expect(dateOfInput("29/03/2026")).toBeUndefined();
    expect(dateOfInput("2026-02-30")).toBeUndefined();
    expect(dateOfInput("2026-13-01")).toBeUndefined();
  });

  it("fait l'aller-retour sans décaler le jour", () => {
    for (const value of ["2026-01-01", "2026-03-29", "2026-10-25", "2028-02-29", "2026-12-31"]) {
      const date = dateOfInput(value);
      expect(date).toBeDefined();
      expect(inputOfDate(date as Date)).toBe(value);
    }
  });
});
