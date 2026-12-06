import {test,expect} from "@playwright/test";
test("alternative balanced deck study leaves main result unchanged and invalidates export",async({page})=>{
 await page.goto("/deck-board-calculator/");
 await expect(page.locator("#unit-select")).toBeEnabled();
 const metric=await page.locator("#result-cards .main-metric").innerText();
 await page.locator("#variant-run").click();
 await expect(page.locator("#variant-results")).toBeVisible();
 await expect(page.locator("#variant-metrics")).toContainText("Equal edge board widths");
 await expect(page.locator("#result-cards .main-metric")).toHaveText(metric);
 await page.locator("#variant-minimumEdge").fill("4");
 await expect(page.locator("#variant-export")).toBeDisabled();
 await page.emulateMedia({media:"print"});
 await expect(page.locator("#workshop-variant")).toBeHidden();
});
