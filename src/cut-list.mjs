/**
 * Deterministic, Excel-friendly measurement schedules.
 * Engine coordinates are always inches; this module applies the selected
 * display unit ONLY at the CSV boundary, avoiding repeated rounding.
 */
import {convertFromInches,exactFramingStock} from "./calcs.mjs";
import {parseEditableLength} from "./length-entry.mjs";
import {convertToInches} from "./calcs.mjs";

const UNITS=new Set(["in","ft","mm","cm","m"]);
const numeric=(n)=>Number(n.toPrecision(12)).toString();
// The geometry engine stores coordinates quantized to 1e-8 inch. Translating
// that to mm can expose harmless 1e-7 mm conversion tails (e.g. 4.999999906).
// Normalize only exported metric lengths well below woodworking resolution;
// never round actual engine geometry or change machine-readable unit headers.
const outputLength=(inches,unit)=>{
  const v=convertFromInches(inches,unit);
  const digits={mm:6,cm:7,m:10}[unit];
  return numeric(digits===undefined?v:Number(v.toFixed(digits)));
};
const csvEscape=(value,isNumeric=false)=>{
  let text=String(value??"");
  // Spreadsheet programs can evaluate formulas in untrusted labels.
  if(!isNumeric && /^[\s\u0000-\u001f]*[=+@\-]/u.test(text))text="'"+text;
  return '"'+text.replace(/"/g,'""')+'"';
};
const titleCase=(key)=>key.replace(/([A-Z])/g," $1").replace(/^./,ch=>ch.toUpperCase());
const fieldType=(key,records)=>{
  if(/AreaFt2$/.test(key))return "area";
  if(key==="facePitchPer12")return "plain";
  // Board-foot volume is cubic wood pricing (NOT a linear inch measurement).
  // Quotes, taxes and quantities are monetary or count columns.
  if(/^(?:boardFeetPerPiece|orderedBoardFeet|pricePerBoardFoot|subtotal|taxAmount|totalCost|quantity)$/.test(key))return "plain";
  if(key==="cutVertices"||key==="planVertices"||key==="stockCutVertices")return "vertices";
  if(key==="seamStations")return "lengthList";
  if(!records.some(r=>typeof r[key]==="number"))return "plain";
  // Ring/segment indexes are counts, never lengths. Angular sweeps are degrees.
  if(/(?:angle|degrees|deg)$/i.test(key))return "angle";
  if(/^(?:number|count|ring|rings|segment|segments|index|row|column|quantity|pieces|risers|treads|planeIndex|cutParameter)$/i.test(key))return "plain";
  // Purchase quantities and user-quoted currency amounts are NOT dimensions.
  // Their denomination appears in the separate currency column, never "(in)".
  if(/(?:Sticks|Price|Cost|Quantity|Count|Packs|PiecesPerRow|PerContact|References|Seams|Contacts|rowNumber|columnNumber|shelfNumber)$/i.test(key))return "plain";
  return "length";
};
const unitLabel=(kind,unit)=>{
  if(kind==="area")return ["in","ft"].includes(unit)?"ft²":"m²";
  if(kind==="angle")return "°";
  if(kind==="vertices"||kind==="length"||kind==="lengthList")return unit;
  return null;
};
export const scheduleColumns=(records,unit)=>{
  if(!UNITS.has(unit))throw Error("Unsupported unit.");
  if(!Array.isArray(records))throw Error("Invalid schedule.");
  return [...new Set(records.flatMap(row=>Object.keys(row)))].map(key=>{
    const kind=fieldType(key,records);
    const label=key==="stockCutVertices"?"Stock Cut Vertices":key==="cutAngleDeg"?"Cut Angle":key==="roughBlankAreaFt2"?"Rough Blank Area":key==="segmentFaceAreaFt2"?"Segment Face Area":key==="cutAreaFt2"?"Cut Area":key==="offcutAreaFt2"?"Offcut Area":key==="cutVertices"?"Cut Vertices":key==="planVertices"?"Plan Projection Vertices":titleCase(key).replace(/ Ft2$/,"");
    const suffix=unitLabel(kind,unit);
    return {key,kind,label:label+(suffix?" ("+suffix+")":"")};
  });
};
const converted=(key,value,kind,unit)=>{
  if(value===null||value===undefined)return "";
  if(kind==="vertices"&&Array.isArray(value))
    return JSON.stringify(value.map(pair=>pair.map(v=>Number(outputLength(v,unit)))));
  // A list of seam coordinates has the SAME physical unit as scalar lengths.
  // Never export raw inch strings inside an otherwise metric worksheet.
  if(kind==="lengthList"&&Array.isArray(value))
    return value.map(v=>outputLength(v,unit)).join("; ");
  if(kind==="area"&&typeof value==="number")
    return numeric(["in","ft"].includes(unit)?value:value*.09290304);
  if(kind==="length"&&typeof value==="number")
    return outputLength(value,unit);
  if(typeof value==="number")return numeric(value);
  return String(value);
};

// Screen preview and CSV use the same unit-aware value conversion.
export function formatScheduleCell(row,column,unit){
  return converted(column.key,row[column.key],column.kind,unit);
}
/**
 * @returns {string} Excel-compatible RFC4180 quoted CSV, with BOM and CRLF.
 * Header physical units match the selected unit. Numeric cells are plain
 * numbers (no localized commas, suffixes or fraction rounding).
 * The final "Source note" row is explicitly non-schedule metadata.
 */
// A calculator with summary metrics but NO cut schedule must export actual
// numeric values, not display-rounded strings such as "26.565°" or "1,200 mm".
// The exported Unit column also prevents mixing counts, degrees and lengths.
export function buildMetricsCsv(metrics,unit,sourceNote="",currency="USD"){
  if(!UNITS.has(unit))throw Error("Unsupported unit.");
  if(!Array.isArray(metrics)||!metrics.length)throw Error("No metrics available.");
  const metricValue=(value,kind)=>{
    if(!Number.isFinite(value))return "";
    if(kind==="L")return outputLength(value,unit);
    if(kind==="FT")return numeric(["mm","cm","m"].includes(unit)?value*.3048:value);
    if(kind==="FT2")return numeric(["mm","cm","m"].includes(unit)?value*.09290304:value);
    return numeric(value);
  };
  const metricUnit=kind=>({
    L:unit,N:"count",BF:"board feet",A:"°",D:"%",P:"rise per 12 run",
    C:currency,FT:["mm","cm","m"].includes(unit)?"m":"ft",
    FT2:["mm","cm","m"].includes(unit)?"m²":"ft²"
  })[kind]??"";
  const lines=['"Measurement","Value","Unit"'];
  for(const m of metrics){
    const value=metricValue(m.value,m.kind);
    lines.push([csvEscape(m.label),csvEscape(value,value!==""),csvEscape(metricUnit(m.kind))].join(","));
  }
  lines.push([csvEscape("Source note"),csvEscape(sourceNote),csvEscape("")].join(","));
  return "\uFEFF"+lines.join("\r\n")+"\r\n";
}

export function buildScheduleCsv(records,unit,sourceNote=""){
  if(!UNITS.has(unit))throw Error("Unsupported unit.");
  if(!Array.isArray(records)||!records.length)throw Error("No schedule available.");
  const columns=scheduleColumns(records,unit);
  const lines=[columns.map(col=>csvEscape(col.label)).join(",")];
  for(const row of records)
    lines.push(columns.map(col=>csvEscape(converted(col.key,row[col.key],col.kind,unit),typeof row[col.key]==="number")).join(","));
  // Keep metadata on one final row for CSV column-count consistency.
  const note=columns.map((col,i)=>csvEscape(i===0?"Source note":i===1?sourceNote:"")).join(",");
  lines.push(note);
  return "\uFEFF"+lines.join("\r\n")+"\r\n";
}

// Independent single-profile linear stock estimate. All lengths are nominal
// inches internally. One terminal kerf is reserved on EVERY purchased stick;
// additional kerfs occur between pieces. No splice, mixed profile, grade,
// physical inspection or purchasing authorization is inferred.
const stockRequire=(ok,message)=>{if(!ok)throw Error(message)};
const stockQ=x=>Math.round(x*1e8)/1e8;
const stockLengthValue=(n,label,allowZero=false)=>{
  stockRequire(typeof n==="number"&&Number.isFinite(n)&&n>=0&&n<=1000000&&
    (allowZero||n>=1e-7)&&(n===0||n>=1e-7),label+" is outside the measurable supported range.");
  return stockQ(n);
};
const readStockLines=(raw,kind,unit)=>{
  stockRequire(typeof raw==="string"&&raw.length<=12000,"Input is too long.");
  const lines=raw.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
  stockRequire(lines.length>=1&&lines.length<=(kind==="cuts"?300:6),"Enter 1–"+(kind==="cuts"?300:6)+" rows.");
  const length=raw=>{
    const value=parseEditableLength(raw,unit);
    stockRequire(value!==null,"Invalid length: "+raw);
    return stockLengthValue(convertToInches(value,unit),"Length");
  };
  return lines.map((line,i)=>{
    const parts=line.split("|").map(s=>s.trim());
    stockRequire(parts.length===2&&parts.every(Boolean),"Row "+(i+1)+": use two fields separated by |.");
    if(kind==="cuts"){
      stockRequire(/^\d+$/.test(parts[0]),"Row "+(i+1)+": quantity must be a positive whole number.");
      const quantity=Number(parts[0]);
      stockRequire(quantity>=1&&quantity<=300,"Row "+(i+1)+": quantity must be 1–300.");
      return {quantity,length:length(parts[1])};
    }
    stockRequire(/^\d+(?:\.\d{1,2})?$/.test(parts[1]),"Row "+(i+1)+": enter a positive quoted price with at most two decimals.");
    const price=Number(parts[1]);
    stockRequire(price>0&&price<=100000,"Row "+(i+1)+": price must be greater than zero and at most 100000.");
    return {length:length(parts[0]),price};
  });
};
export function parseLinearStockInput({cuts,offers,unit,trim,kerf}){
  stockRequire(UNITS.has(unit),"Unsupported stock length unit.");
  const loss=(raw,label)=>{
    const n=parseEditableLength(raw,unit);
    stockRequire(n!==null,label+" is invalid.");
    return stockLengthValue(convertToInches(n,unit),label,true);
  };
  return {cuts:readStockLines(cuts,"cuts",unit),offers:readStockLines(offers,"offers",unit),
    trim:loss(trim,"Per-end trim"),kerf:loss(kerf,"Kerf")};
}
export function optimizeLinearStock({cuts,offers,trim=0,kerf=0}){
  stockRequire(Array.isArray(cuts)&&cuts.length>=1&&cuts.length<=300,"Enter 1–300 cut rows.");
  stockRequire(Array.isArray(offers)&&offers.length>=1&&offers.length<=6,"Enter 1–6 stock offers.");
  trim=stockLengthValue(trim,"Per-end trim",true);kerf=stockLengthValue(kerf,"Kerf",true);
  let count=0;
  const pieces=cuts.flatMap((row,i)=>{
    stockRequire(Number.isSafeInteger(row.quantity)&&row.quantity>=1&&row.quantity<=300,"Invalid piece quantity.");
    count+=row.quantity;stockRequire(count<=300,"Maximum 300 individual pieces.");
    const cutLength=stockLengthValue(row.length,"Cut length");
    return Array.from({length:row.quantity},(_,j)=>({item:"C"+(i+1)+"-"+(j+1),cutLength}));
  }).sort((a,b)=>b.cutLength-a.cutLength||a.item.localeCompare(b.item));
  const stocks=offers.map((row,i)=>{
    const rawLength=stockLengthValue(row.length,"Stock length");
    stockRequire(Number.isFinite(row.price)&&row.price>0&&row.price<=100000&&
      Math.abs(row.price*100-Math.round(row.price*100))<1e-6,"Supply a positive two-decimal quote for every offer.");
    const stockLength=stockQ(rawLength-2*trim-kerf);
    stockRequire(stockLength>=1e-7,"Stock must exceed both trims and the reserved terminal kerf.");
    return {code:"S"+(i+1),rawLength,stockLength,unitPrice:Math.round(row.price*100)/100};
  });
  const pack=(options,mode)=>{
    const bars=[];
    for(const piece of pieces){
      const choices=bars.filter(b=>stockQ(b.used+kerf+piece.cutLength)<=b.offer.stockLength+1e-12)
        .sort((a,b)=>(a.offer.stockLength-a.used)-(b.offer.stockLength-b.used));
      if(choices.length){
        choices[0].used=stockQ(choices[0].used+kerf+piece.cutLength);choices[0].cuts.push(piece);
      }else{
        const eligible=options.filter(o=>o.stockLength+1e-12>=piece.cutLength).sort((a,b)=>
          (mode==="ratio"?a.unitPrice/a.stockLength-b.unitPrice/b.stockLength:a.unitPrice-b.unitPrice)||
          a.stockLength-b.stockLength||a.code.localeCompare(b.code));
        if(!eligible.length)return null;
        bars.push({offer:eligible[0],used:piece.cutLength,cuts:[piece]});
      }
    }
    return {bars,purchaseCount:bars.length,purchaseCost:bars.reduce((sum,b)=>sum+Math.round(b.offer.unitPrice*100),0)/100};
  };
  const tail=plan=>stockQ(plan.bars.reduce((sum,b)=>sum+b.offer.stockLength-b.used,0));
  const ranking=(a,b)=>a.purchaseCost-b.purchaseCost||tail(a)-tail(b)||a.purchaseCount-b.purchaseCount;
  const candidates=[...stocks.map(o=>({name:o.code,plan:pack([o],"price")})),
    {name:"Mixed / price",plan:pack(stocks,"price")},{name:"Mixed / value",plan:pack(stocks,"ratio")}]
    .filter(c=>c.plan).sort((a,b)=>ranking(a.plan,b.plan));
  stockRequire(candidates.length,"At least one cut is longer than every usable stock offer. No splicing is allowed.");
  let winner=candidates[0].plan;
  // Reuse the existing bounded exact engine, with already-reserved per-stick
  // losses subtracted from offer capacity. Its cost objective is unchanged.
  const proof=exactFramingStock(pieces,stocks,kerf,0,winner,{nodeLimit:12000});
  if(proof.candidate){
    const bars=proof.candidate.bars;
    const plan={bars,purchaseCount:bars.length,purchaseCost:bars.reduce((sum,b)=>sum+Math.round(b.offer.unitPrice*100),0)/100};
    if(ranking(plan,winner)<=0)winner=plan;
  }
  const rows=[],bars=winner.bars.map((bar,i)=>{
    const stockId="B"+(i+1);
    let pos=trim;
    const cuts=bar.cuts.map((piece,j)=>{
      const start=pos,end=stockQ(start+piece.cutLength);
      pos=stockQ(end+kerf);
      const last=j===bar.cuts.length-1;
      const unallocated=last?stockQ(bar.offer.rawLength-trim-pos):null;
      stockRequire(!last||unallocated>=-1e-8,"Internal stock fit validation failed.");
      const row={item:piece.item,stockId,offer:bar.offer.code,stockLength:bar.offer.rawLength,
        cutLength:piece.cutLength,start,end,kerfAfter:kerf,unallocatedTail:last?Math.max(0,unallocated):null,
        stockPrice:j===0?bar.offer.unitPrice:null};
      rows.push(row);return row;
    });
    const unallocated=cuts.at(-1).unallocatedTail;
    return {stockId,offer:bar.offer.code,stockLength:bar.offer.rawLength,unitPrice:bar.offer.unitPrice,cuts,unallocated};
  });
  stockRequire(rows.length===pieces.length&&new Set(rows.map(r=>r.item)).size===pieces.length,"Internal piece conservation failed.");
  const totalLength=stockQ(bars.reduce((n,b)=>n+b.stockLength,0)),retained=stockQ(pieces.reduce((n,p)=>n+p.cutLength,0));
  const trims=stockQ(2*trim*bars.length),kerfs=stockQ(kerf*pieces.length),unallocated=stockQ(bars.reduce((n,b)=>n+b.unallocated,0));
  stockRequire(Math.abs(totalLength-retained-trims-kerfs-unallocated)<=Math.max(1e-6,totalLength*1e-12),"Internal length conservation failed.");
  return {bars,rows,totalLength,retained,trims,kerfs,unallocated,utilization:100*retained/totalLength,
    purchaseCost:winner.purchaseCost,pieceCount:pieces.length,certified:proof.certified,proofStatus:proof.status,
    nodes:proof.nodes,candidates:candidates.map(c=>({name:c.name,stockCount:c.plan.purchaseCount,cost:c.plan.purchaseCost,tail:tail(c.plan)}))};
}
