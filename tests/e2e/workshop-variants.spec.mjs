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

test("study units convert existing dimensions and produce unit-correct CSV",async({page})=>{
 await page.goto("/rafter-calculator/");
 await expect(page.locator("#unit-select")).toBeEnabled();
 await page.locator("#variant-unit").selectOption("mm");
 await expect(page.locator("#variant-measuredRise")).toHaveValue("1524");
 await page.locator("#variant-run").click();
 await expect(page.locator("#variant-results")).toBeVisible();
 await expect(page.locator("#variant-metrics")).toContainText("1524 mm");
 await expect(page.locator("#variant-table thead")).toContainText("(mm)");
 await expect(page.locator("#variant-export-metrics")).toBeEnabled();
 const [download]=await Promise.all([page.waitForEvent("download"),page.locator("#variant-export").click()]);
 expect(download.suggestedFilename()).toBe("rafter-calculator-alternative.csv");
});
test("large segment study shows bounded preview and full export remains available",async({page})=>{
 await page.goto("/segmented-bowl-calculator/");
 await expect(page.locator("#unit-select")).toBeEnabled();
 await page.locator("#f-segments").fill("60");
 await page.locator("#f-rings").fill("3");
 await page.locator("#variant-run").click();
 await expect(page.locator("#variant-results")).toBeVisible();
 await expect(page.locator("#variant-table tbody tr")).toHaveCount(160);
 await expect(page.locator("#variant-row-count")).toContainText("160 of 180 rows");
 await expect(page.locator("#variant-export")).toBeEnabled();
});
