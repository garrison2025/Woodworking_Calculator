import {test,expect} from "@playwright/test";
import {mkdir,readFile} from "node:fs/promises";
import {safeCompute} from "../../src/calcs.mjs";
import {buildMarkingTemplate} from "../../src/print-templates.mjs";

const cases=[
 ["hole-spacing-calculator",{length:20,holes:6,edge:1,diameter:.5,boardWidth:10,rowCount:2,crossSetback:1}],
 ["shelf-spacing-calculator",{height:20,shelves:2,thickness:.75,top:1,bottom:1,caseDepth:10,frontPinInset:1,backPinInset:1,pinCenterDrop:.25,pinHoleDiameter:.125}],
 ["kerf-bending-calculator",{radius:4,angle:90,thickness:.75,web:.125,kerf:.125}],
 ["rafter-calculator",{run:120,pitch:6,ridge:0,overhang:12,depth:5.5,seat:3}],
 ["wainscoting-calculator",{wall:30,panels:3,margin:1,gap:1,height:36}],
 ["baluster-spacing-calculator",{length:20,width:1.5,gap:4}],
 ["fence-picket-calculator",{length:20,width:3.5,height:48,maxGap:4,archRise:0,archMode:0,layoutMode:0,edgeMode:0,count:3}],
 ["deck-board-calculator",{width:20,length:144,board:5.5,gap:.125,stock:144,waste:10}]
];
for(const [slug,inputs] of cases){
 for(const paper of ["A4","Letter"]){
  test("nominal marking PDF: "+slug+" "+paper,async({page,browserName})=>{
   test.skip(browserName!=="chromium","Chromium PDF generation only");
   const computed=safeCompute(slug,inputs);
   expect(computed.ok,computed.error).toBe(true);
   const template=buildMarkingTemplate(slug,computed.data,paper);
   let html=template.html;
   if(slug==="hole-spacing-calculator"){
    // Exercise the real download path and its offline result, not only a
    // direct invocation of the template builder.
    await page.goto("/"+slug+"/");
    await expect(page.locator("#unit-select")).toBeEnabled();
    await page.locator("#unit-select").selectOption("in");
    for(const [key,value] of Object.entries(inputs)){
     const field=page.locator("#f-"+key);
     const tag=await field.evaluate(el=>el.tagName);
     if(tag==="SELECT")await field.selectOption(String(value));else await field.fill(String(value));
    }
    await expect(page.locator("#calc-error")).toBeHidden();
    await page.locator("#template-paper").selectOption(paper);
    const [download]=await Promise.all([page.waitForEvent("download"),page.locator("#download-marking-template").click()]);
    html=await readFile(await download.path(),"utf8");
    expect(html).toBe(template.html);
   }
   await page.goto("about:blank");
   const requests=[];
   page.on("request",r=>{if(/^https?:/.test(r.url()))requests.push(r.url())});
   await page.setContent(html,{waitUntil:"load"});
   await page.emulateMedia({media:"print"});
   await expect(page.locator(".screen-help")).toBeHidden();
   await expect(page.locator(".sheet")).toHaveCount(template.pages);
   const audit=await page.locator(".sheet").evaluateAll(sheets=>sheets.map(s=>{
    const tile=s.querySelector(".tile"),vertical=s.querySelector(".vertical line"),horizontal=s.querySelector("footer svg line");
    const length=line=>{
     const m=line.getScreenCTM(),p=new DOMPoint(line.x1.baseVal.value,line.y1.baseVal.value).matrixTransform(m),
       q=new DOMPoint(line.x2.baseVal.value,line.y2.baseVal.value).matrixTransform(m);
     return Math.hypot(p.x-q.x,p.y-q.y)*25.4/96;
    };
    return {width:tile.getBoundingClientRect().width*25.4/96,height:tile.getBoundingClientRect().height*25.4/96,
      horizontal:length(horizontal),vertical:length(vertical),footerClipped:s.querySelector("footer").scrollHeight>s.querySelector("footer").clientHeight+1};
   }));
   for(const row of audit){
    expect(row.width).toBeCloseTo(166,1);expect(row.height).toBeCloseTo(205,1);
    expect(row.horizontal).toBeCloseTo(100,1);expect(row.vertical).toBeCloseTo(50,1);
    expect(row.footerClipped).toBe(false);
   }
   await mkdir("print-evidence/marking",{recursive:true});
   await page.pdf({path:"print-evidence/marking/"+slug+"-"+paper.toLowerCase()+".pdf",preferCSSPageSize:true,printBackground:true,displayHeaderFooter:false,scale:1});
   expect(requests).toEqual([]);
  });
 }
}
