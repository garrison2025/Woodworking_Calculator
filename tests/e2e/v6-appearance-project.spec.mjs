import {test,expect} from "@playwright/test";
test("dark appearance persists across tool and legal pages, and does not affect print geometry",async({page})=>{
  await page.goto("/stud-calculator/");
  await expect(page.locator("#unit-select")).toBeEnabled();
  const source=await page.locator("#dimension-svg svg").getAttribute("viewBox");
  await page.locator("#site-theme").selectOption("dark");
  await expect(page.locator("html")).toHaveAttribute("data-appearance","dark");
  expect(await page.locator("body").evaluate(e=>getComputedStyle(e).backgroundColor)).toBe("rgb(20, 33, 30)");
  expect(await page.locator("#dimension-svg svg").getAttribute("viewBox")).toBe(source);
  await page.emulateMedia({media:"print"});
  await expect(page.locator(".site-preferences")).toBeHidden();
  expect(await page.locator("body").evaluate(e=>getComputedStyle(e).backgroundColor)).toBe("rgb(255, 255, 255)");
  await page.emulateMedia({media:"screen"});
  await page.goto("/privacy/");
  await expect(page.locator("html")).toHaveAttribute("data-appearance","dark");
  await page.locator("#site-theme").selectOption("light");
  await expect(page.locator("html")).toHaveAttribute("data-appearance","light");
});
test("basic mode hides only unchanged optional values without changing results",async({page})=>{
  await page.goto("/deck-board-calculator/");
  await expect(page.locator("#unit-select")).toBeEnabled();
  const before=await page.locator("#result-cards .main-metric").innerText();
  await page.locator("#workbench-mode").selectOption("basic");
  await expect(page.locator("#f-boardEndTrim")).toBeHidden();
  expect(await page.locator("#result-cards .main-metric").innerText()).toBe(before);
  await page.locator("#workbench-mode").selectOption("professional");
  await page.locator("#f-boardEndTrim").fill("0.5");
  await page.locator("#workbench-mode").selectOption("basic");
  await expect(page.locator("#f-boardEndTrim")).toBeVisible();
  await expect(page.locator("#f-boardCrosscutKerf")).toBeHidden();
});
test("project takeoff keeps separate saved worksheet metrics",async({page})=>{
  for(const route of ["deck-board-calculator","deck-material-calculator"]){
    await page.goto("/"+route+"/");
    await expect(page.locator("#unit-select")).toBeEnabled();
    await page.locator("#local-projects summary").click();
    await page.locator("#project-name").fill("Deck check");
    await page.locator("#project-save").click();
    await expect(page.locator("#project-status")).toContainText("Saved this tool");
  }
  await page.locator("#project-report").click();
  await expect(page.locator("#project-status")).toContainText("2 of 2 saved worksheets recalculated");
  await expect(page.locator("#project-report-results section")).toHaveCount(2);
  await expect(page.locator("#project-report-results")).toContainText("not an additive purchase total");
});
