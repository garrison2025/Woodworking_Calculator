import {test} from "node:test";
import assert from "node:assert/strict";
import {optimizeLinearStock,parseLinearStockInput} from "../src/cut-list.mjs";

test("mixed quoted lengths reserve both ends and all kerfs, conserve every piece and length",()=>{
  const result=optimizeLinearStock({cuts:[{quantity:1,length:70},{quantity:1,length:50}],
    offers:[{length:100,price:10},{length:60,price:7}],trim:1,kerf:.125});
  assert.equal(result.purchaseCost,17);
  assert.equal(result.certified,true);
  assert.equal(result.bars.length,2);
  assert.equal(result.pieceCount,2);
  assert.equal(result.totalLength,160);
  assert.equal(result.retained,120);
  assert.equal(result.trims,4);
  assert.equal(result.kerfs,.25);
  assert.equal(result.unallocated,35.75);
  assert.ok(result.rows.every(r=>r.start===1&&r.end+r.kerfAfter<=r.stockLength-1));
});
test("fractional inches and metric inputs use the selected unit explicitly",()=>{
  const a=parseLinearStockInput({cuts:"2 | 3 1/2",offers:"12 | 4.25",trim:"1/8",kerf:"1/16",unit:"in"});
  assert.equal(a.cuts[0].length,3.5);
  assert.equal(a.trim,.125);assert.equal(a.kerf,.0625);
  const b=parseLinearStockInput({cuts:"2 | 25.4",offers:"254 | 4.25",trim:"0",kerf:"0",unit:"mm"});
  assert.equal(b.cuts[0].length,1);assert.equal(b.offers[0].length,10);
});
test("large stock plans are estimates, never certified",()=>{
  const result=optimizeLinearStock({cuts:[{quantity:20,length:3}],offers:[{length:12,price:2}],kerf:.125});
  assert.equal(result.certified,false);assert.equal(result.pieceCount,20);
  assert.equal(result.bars.length,7);
});
test("invalid dimensions, stock shortages and malformed rows are rejected",()=>{
  assert.throws(()=>optimizeLinearStock({cuts:[{quantity:1,length:9}],offers:[{length:10,price:1}],trim:1}),/longer/);
  assert.throws(()=>optimizeLinearStock({cuts:[{quantity:301,length:1}],offers:[{length:10,price:1}]}));
  assert.throws(()=>optimizeLinearStock({cuts:[{quantity:1,length:1}],offers:[{length:10,price:0}]}));
  assert.throws(()=>parseLinearStockInput({cuts:"1|1|1",offers:"10|2",trim:"0",kerf:"0",unit:"in"}));
});
