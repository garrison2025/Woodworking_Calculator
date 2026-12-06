import {test,expect} from "@playwright/test";
test("alternative balanced deck study leaves main result unchanged and invalidates export",async({page})=>{
 await page.goto("/deck-board-calculator/");
 await expect(page.locator("#unit-select")).toBeEnabled();
 const metric=await page.locator("#result-cards .main-metric").innerText();
 await page.locator("#variant-run").click();
 await expect(page.locator("#variant-results")).toBeVisible();
 await expect(page.locator("#variant-metrics")).toContainText("Equal edge board widths");
 await expect(page.locator("#result-cards .main-metric")).toHaveText(metric,{useInnerText:true});
 await page.locator("#variant-minimumEdge").fill("4");
 await expect(page.locator("#variant-export")).toBeDisabled();
 await page.emulateMedia({media:"print"});
 await expect(page.locator("#workshop-variant")).toBeHidden();
});

test("programmatic reset invalidates an alternative result and its export",async({page})=>{
 await page.goto("/deck-board-calculator/");
 await expect(page.locator("#unit-select")).toBeEnabled();
 await page.locator("#f-width").fill("110");
 await page.locator("#variant-run").click();
 await expect(page.locator("#variant-results")).toBeVisible();
 await page.locator("#reset-values").click();
 await expect(page.locator("#variant-results")).toBeHidden();
 await expect(page.locator("#variant-export")).toBeDisabled();
});
