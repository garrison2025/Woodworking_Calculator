import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
test("hole template downloads as standalone physical-unit tiled markup",async({page})=>{
  await page.goto("/hole-spacing-calculator/");
  await expect(page.locator("#unit-select")).toBeEnabled();
  await page.locator("#f-length").fill("20");
  await page.locator("#template-paper").selectOption("Letter");
  const [download]=await Promise.all([page.waitForEvent("download"),page.locator("#download-marking-template").click()]);
  const html=await readFile(await download.path(),"utf8");
  expect(download.suggestedFilename()).toBe("hole-spacing-calculator-Letter-marking-reference.html");
  expect(html).toContain("@page{size:Letter portrait");
  expect(html).toContain('width="166mm" height="205mm"');
  expect(html).toContain("100 mm horizontal");
  expect(html).toContain("50 mm vertical");
  expect(html).not.toContain("<script");
  await page.emulateMedia({media:"print"});
  await expect(page.locator(".marking-template-controls")).toBeHidden();
});
