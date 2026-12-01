import { expect, test } from "@playwright/test";
import { waitForReady } from "../helpers";
import { freshStart } from "./steps";

const TEXT =
  "Il a gagner son combat. La ceinture qu'il a obtenu brille. KO au 2ème round. Il compte quatre-vingt combats. On a jamais vu ça.";

test("18. Cinq fautes connues : toutes détectées, « Tout corriger » corrige les sûres et laisse les « À vérifier »", async ({
  page,
}) => {
  await freshStart(page);
  await page.goto("/french");
  await waitForReady(page);
  const field = page.getByRole("textbox", { name: "Texte à vérifier" });
  await field.fill(TEXT);

  // Les cinq fautes sont soulignées.
  const marks = page.locator("mark[data-issue]");
  await expect(marks).toHaveCount(5);
  for (const rule of [
    "pp-avoir-participe",
    "pp-cod-avant",
    "nb-ordinal-e",
    "nb-quatre-vingts",
    "homo-on-negation",
  ]) {
    await expect(page.locator(`mark[data-issue^="local:${rule}:"]`), rule).toHaveCount(1);
  }
  await expect(page.getByTestId("french-badge")).toHaveText(/4 fautes/);

  // « La ceinture qu'il a obtenu » : accord à vérifier (COD placé avant), pas une faute sûre.
  const doubt = page.locator('mark[data-issue^="local:pp-cod-avant:"]');
  const box = (await doubt.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page.getByTestId("french-issue")).toContainText("À vérifier");
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "Tout corriger" }).click();
  await expect(field).toHaveValue(
    "Il a gagné son combat. La ceinture qu'il a obtenu brille. KO au 2e round. Il compte quatre-vingts combats. On n'a jamais vu ça.",
  );
  await expect(marks).toHaveCount(1);
  await expect(doubt).toHaveCount(1);
  await expect(page.getByTestId("french-badge")).toHaveText(/1 point à vérifier/);
});
