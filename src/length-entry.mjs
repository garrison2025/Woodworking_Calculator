// US workshop dimension entry: exact binary inch fractions alongside decimals.
// The calculator engine and exports continue receiving decimal inches only.
// Fractions are intentionally limited to power-of-two denominators to avoid
// suggesting that arbitrary ratios are conventional fractional-inch marks.
const DECIMAL=/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i;
const INCH_FRACTION=/^([+-]?)(?:(\d+)(?:\s+|-))?(\d+)\/(\d+)$/;
// A tape-mark entry such as 8 feet 3 1/2 inches is accepted only in inch mode.
// Require explicit foot and inch marks so an unmarked 8 3/4 is not guessed.
const FEET_INCHES=/^([+-]?)(\d+)'(?:\s*(.+)")?$/;
const MAX_ENTRY_LENGTH=64;
const MAX_FRACTION_WHOLE=1e9;

export function parseEditableLength(raw,unit){
  let text=String(raw).trim();
  if(!text||text.length>MAX_ENTRY_LENGTH)return null;
  // Accept the typographic symbols commonly copied from plans or phones,
  // only in inch mode; never infer units for a metric field.
  if(unit==="in"){
    const vulgar={"½":"1/2","¼":"1/4","¾":"3/4","⅛":"1/8","⅜":"3/8","⅝":"5/8","⅞":"7/8"};
    text=text.replace(/[′‘’]/g,"'").replace(/[″“”]/g,'"')
      .replace(/(\d)?([½¼¾⅛⅜⅝⅞])/g,(_,whole,f)=>whole?whole+" "+vulgar[f]:vulgar[f]);
    if(text.endsWith('"')&&!text.includes("'"))text=text.slice(0,-1).trim();
    if(!text||text.length>MAX_ENTRY_LENGTH)return null;
  }
  if(DECIMAL.test(text)){
    const n=Number(text);
    return Number.isFinite(n)?n:null;
  }
  if(unit!=="in")return null;
  const feetEntry=FEET_INCHES.exec(text);
  if(feetEntry){
    const wholeFeet=Number(feetEntry[2]);
    if(!Number.isSafeInteger(wholeFeet)||wholeFeet>MAX_FRACTION_WHOLE)return null;
    const inchPart=feetEntry[3];
    // A second unit mark, signed inch part or >=12 inches is ambiguous.
    if(inchPart!==undefined&&(/['"]/.test(inchPart)||/^[+-]/.test(inchPart.trim())))return null;
    const inches=inchPart===undefined?0:parseEditableLength(inchPart,"in");
    if(inches===null||inches<0||inches>=12)return null;
    const total=wholeFeet*12+inches;
    return Number.isFinite(total)?total*(feetEntry[1]==="-"?-1:1):null;
  }
  const m=INCH_FRACTION.exec(text);
  if(!m)return null;
  const whole=m[2]===undefined?0:Number(m[2]);
  const numerator=Number(m[3]),denominator=Number(m[4]);
  // Only 1/2, 1/4, ..., 1/64 (including mixed 5 1/2 and 5-1/2).
  // Keep the numerator proper and the integer part in an exact range:
  // a silently rounded 1/64 inch would be an incorrect cut dimension.
  if(!Number.isSafeInteger(whole)||whole>MAX_FRACTION_WHOLE||
    !Number.isSafeInteger(numerator)||numerator<=0||
    !Number.isSafeInteger(denominator)||denominator<2||
    denominator>64||(denominator&(denominator-1))!==0||
    numerator>=denominator)return null;
  const value=(whole+numerator/denominator)*(m[1]==="-"?-1:1);
  return Number.isFinite(value)?value:null;
}

export function canonicalLengthText(raw,unit){
  const parsed=parseEditableLength(raw,unit);
  if(parsed===null)throw Error("Enter a decimal length or, in inches, a fraction (5 1/2) or a feet-and-inches entry.");
  return String(parsed);
}

// The user must measure both existing reference bars on real paper. These
// are horizontal reference measurements; no automatic printer adjustment,
// physical verification, vertical scaling or template certification follows.
export function assessPrintRulers(mmRaw,inchRaw){
  const mmText=String(mmRaw).trim(),inchText=String(inchRaw).trim();
  if(!mmText||!inchText)return {status:"PENDING"};
  const mm=DECIMAL.test(mmText)?Number(mmText):NaN;
  const inch=DECIMAL.test(inchText)?Number(inchText):NaN;
  if(!Number.isFinite(mm)||!Number.isFinite(inch)||mm<=0||inch<=0)
    return {status:"INVALID"};
  return {status:mm>=99.5&&mm<=100.5&&inch>=0.995&&inch<=1.005?"WITHIN":"OUTSIDE",
    mmErrorPercent:(mm/100-1)*100,inchErrorPercent:(inch-1)*100};
}
