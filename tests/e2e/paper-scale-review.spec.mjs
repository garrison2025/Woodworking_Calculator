import {test,expect} from "@playwright/test";

test("paper scale review is manual, rejects outside tolerance, and never prints controls",async({page})=>{
  await page.goto("/stud-calculator/");
  await expect(page.locator("#unit-select")).toBeEnabled();
  const review=page.locator("#paper-scale-review");
  await review.locator("summary").click();
  await expect(page.locator("#paper-scale-status")).toContainText("PENDING");
  await page.locator("#paper-mm").fill("100");
  await expect(page.locator("#paper-scale-status")).toContainText("PENDING");
  await page.locator("#paper-inch").fill("1.006");
  await expect(page.locator("#paper-scale-status")).toContainText("OUTSIDE");
  await page.locator("#paper-inch").fill("1.005");
  await expect(page.locator("#paper-scale-status")).toContainText("WITHIN");
  await page.locator("#paper-mm").fill("invalid");
  await expect(page.locator("#paper-scale-status")).toContainText("positive measured decimal");
  await page.emulateMedia({media:"print"});
  await expect(review).toBeHidden();
  await expect(page.locator("#print-calibration")).toBeVisible();
});
