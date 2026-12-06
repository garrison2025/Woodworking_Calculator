// Printable MARKING references only; no certified machine or cutting guide.
// Derive geometry from the same verified calculation object as the worksheet.
// SVG viewBox coordinates are millimeters and match explicit physical sizes.
const MM=25.4, TILE_W=166,TILE_H=205,OVERLAP=10,MAX_PAGES=60;
const n=value=>{
  if(!Number.isFinite(value)||Math.abs(value)>1e8)throw Error("Invalid template coordinate.");
  return Number(value.toFixed(7));
};
const mm=value=>n(value*MM);
const escape=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const line=(x1,y1,x2,y2,cls="mark")=>'<line class="'+cls+'" x1="'+n(x1)+'" y1="'+n(y1)+'" x2="'+n(x2)+'" y2="'+n(y2)+'"/>';
const rect=(x,y,w,h,cls="outline")=>'<rect class="'+cls+'" x="'+n(x)+'" y="'+n(y)+'" width="'+n(w)+'" height="'+n(h)+'"/>';
const hole=(x,y,r)=>'<circle class="outline" cx="'+n(x)+'" cy="'+n(y)+'" r="'+n(r)+'"/>'+
  line(x-2,y,x+2,y)+line(x,y-2,x,y+2);
function geometry(slug,data){
  if(!data||!Array.isArray(data.rows))throw Error("No valid measurement result.");
  let width,height,marks,title,note;
  if(slug==="hole-spacing-calculator"&&data.shape==="holes"){
    width=mm(data.span);height=mm(data.boardWidth);
    const r=mm(data.holeDiameter)/2;
    marks=data.holeCenters.map(p=>hole(mm(p.x),height-mm(p.y),r));
    title="Drilling center marking reference";
    note="X from left edge; Y from bottom edge. Crosses mark modeled centers; circles are reference outlines, NOT a physical drill jig.";
  }else if(slug==="shelf-spacing-calculator"&&data.shape==="shelves"&&data.shelfPinEnabled){
    width=mm(data.caseDepth);height=mm(data.interiorHeight);
    marks=data.sidePanelHoles.map(p=>hole(mm(p.x),height-mm(p.y),mm(data.supportHoleDiameter)/2));
    title="Shelf support-hole marking reference";
    note="X from the INSIDE FRONT, Y from the INSIDE BOTTOM. Use this coordinate reference separately on each side panel; confirm panel orientation and actual hardware.";
  }else if(slug==="kerf-bending-calculator"&&data.shape==="kerfs"){
    width=mm(data.kerfArcLength);height=20;
    marks=data.rows.map(row=>line(mm(row.slotLeft),0,mm(row.slotLeft),height,"outline")+
      line(mm(row.slotRight),0,mm(row.slotRight),height,"outline")+
      line(mm(row.position),0,mm(row.position),height,"mark"));
    title="Flat-stock kerf position marking strip";
    note="X positions are modeled slot mouths and centers. The 20 mm strip HEIGHT is illustrative, not the wood width or saw depth. Verify bending on scrap; this is not a blade path or safe cutting sequence.";
  }else if(slug==="rafter-calculator"&&data.shape==="rafter"&&data.birdsmouthCutRows?.length===2){
    const pts=[data.seatStart,data.heelTop,data.heelBottom];
    const x0=Math.min(...pts.map(p=>p.x)),y0=Math.min(...pts.map(p=>p.y));
    width=mm(Math.max(...pts.map(p=>p.x))-x0);height=mm(Math.max(...pts.map(p=>p.y))-y0);
    const xy=p=>[mm(p.x-x0),mm(p.y-y0)];
    marks=[line(...xy(pts[0]),...xy(pts[1])),line(...xy(pts[1]),...xy(pts[2])),
      line(...xy(pts[2]),...xy(pts[0]),"guide")];
    title="Birdsmouth seat and heel marking reference";
    note="Origin is the local seat-start corner; X right, Y vertically down. Dashed diagonal is the modeled lower edge. NOT a structural approval, complete rafter outline, or cutting guide.";
  }else if(slug==="wainscoting-calculator"&&data.shape==="panels"){
    width=mm(data.span);height=20;
    marks=data.rows.map(r=>line(mm(r.left),0,mm(r.left),height)+line(mm(r.right),0,mm(r.right),height));
    title="Wainscot panel edge marking strip";
    note="X from the measured left wall datum. The 20 mm strip HEIGHT is illustrative; marks represent only modeled panel face edges, not panel height, obstructions, or trim construction.";
  }else if(slug==="baluster-spacing-calculator"&&data.shape==="balusters"){
    width=mm(data.span);height=20;
    marks=data.rows.map(r=>line(mm(r.faceLeft),0,mm(r.faceLeft),height)+line(mm(r.faceRight),0,mm(r.faceRight),height)+line(mm(r.center),0,mm(r.center),height,"guide"));
    title="Baluster face and center marking strip";
    note="X from measured clear opening's left boundary. Solid face edges and dashed centers; strip height is illustrative. No railing load, fastening, or code approval.";
  }else if(slug==="fence-picket-calculator"&&data.shape==="picket-layout"){
    width=mm(data.span);height=20;
    marks=data.rows.map(r=>line(mm(r.faceLeft),0,mm(r.faceLeft),height)+line(mm(r.faceRight),0,mm(r.faceRight),height)+line(mm(r.position),0,mm(r.position),height,"guide"));
    title="Fence picket face and center marking strip";
    note="X from measured clear opening's left boundary. Solid face edges and dashed centers. Strip height is illustrative; use numeric cut heights separately, including any stepped top.";
  }else if(slug==="deck-board-calculator"&&data.shape==="boards"){
    width=mm(data.span);height=20;
    marks=data.rows.map(r=>line(mm(r.left),0,mm(r.left),height)+line(mm(r.right),0,mm(r.right),height));
    title="Deck board face marking strip";
    note="X across measured decking width, not along the boards. Solid lines mark modeled face edges. Strip height is illustrative. Does not establish joist support, fastening or joint approval.";
  }else throw Error("This result does not support a full-scale marking reference.");
  if(!(width>0&&height>0)||marks.length>600)throw Error("Template geometry is outside the supported range.");
  return {width,height,marks,title,note};
}
export function buildMarkingTemplate(slug,data,paper="A4"){
  if(!["A4","Letter"].includes(paper))throw Error("Select A4 or US Letter.");
  const {width,height,marks,title,note}=geometry(slug,data);
  const stepX=TILE_W-OVERLAP,stepY=TILE_H-OVERLAP;
  const columns=Math.max(1,Math.ceil(Math.max(0,width-OVERLAP)/stepX));
  const rows=Math.max(1,Math.ceil(Math.max(0,height-OVERLAP)/stepY));
  if(columns*rows>MAX_PAGES)throw Error("Template exceeds 60 pages; use a smaller marking area or the numeric CSV.");
  const sheets=[];
  // Each tile uses the same world coordinates, not individually fitted SVGs.
  for(let row=0;row<rows;row++)for(let col=0;col<columns;col++){
    const x=col*stepX,y=row*stepY,page=row*columns+col+1;
    let guides="";
    if(col>0)guides+=line(x+OVERLAP,y,x+OVERLAP,y+TILE_H,"guide");
    if(col<columns-1)guides+=line(x+stepX,y,x+stepX,y+TILE_H,"guide");
    if(row>0)guides+=line(x,y+OVERLAP,x+TILE_W,y+OVERLAP,"guide");
    if(row<rows-1)guides+=line(x,y+stepY,x+TILE_W,y+stepY,"guide");
    const canvas='<svg xmlns="http://www.w3.org/2000/svg" class="tile" width="'+TILE_W+'mm" height="'+TILE_H+'mm" viewBox="'+x+' '+y+' '+TILE_W+' '+TILE_H+'" preserveAspectRatio="xMinYMin meet" aria-label="Unverified nominal scale marking tile">'+
      rect(x+.2,y+.2,TILE_W-.4,TILE_H-.4,"guide")+rect(0,0,width,height)+marks.join("")+guides+'</svg>';
    sheets.push('<section class="sheet" data-col="'+col+'" data-row="'+row+'"><header><strong>'+escape(title)+'</strong><div>Page '+page+' / '+(rows*columns)+' · row '+(row+1)+' / '+rows+' · column '+(col+1)+' / '+columns+' · tile origin X '+x+' mm / down '+y+' mm · overlap 10 mm</div></header>'+
      '<div class="canvas">'+canvas+'<svg class="vertical" xmlns="http://www.w3.org/2000/svg" width="14mm" height="60mm" viewBox="0 0 14 60" aria-label="50 mm vertical scale bar">'+line(4,5,4,55)+line(1,5,7,5)+line(1,55,7,55)+'<text x="9" y="30" transform="rotate(90 9 30)" font-size="3">50 mm vertical</text></svg></div>'+
      '<footer><svg xmlns="http://www.w3.org/2000/svg" width="108mm" height="7mm" viewBox="0 0 108 7" aria-label="100 mm horizontal scale bar">'+line(4,2,104,2)+line(4,0.5,4,3.5)+line(104,.5,104,3.5)+'<text x="4" y="6" font-size="3">100 mm horizontal (measure both axes)</text></svg>'+
      '<div>Print at Actual size / 100%; disable Fit to page. Measure horizontal 99.5–100.5 mm and vertical 49.75–50.25 mm on EVERY page. Reject if outside tolerance. Align dashed overlap boundaries using tile origins; do not stretch paper.</div><div>'+escape(note)+'</div></footer></section>');
  }
  const html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><meta name="viewport" content="width=device-width,initial-scale=1"><title>WoodLayout nominal-scale marking reference</title><style>'+
    '@page{size:'+paper+' portrait;margin:10mm}*{box-sizing:border-box}body{margin:0;color:#111;background:white;font:11px system-ui,sans-serif}.sheet{width:186mm;height:246mm;overflow:hidden;break-after:page;page-break-after:always}.sheet:last-child{break-after:auto;page-break-after:auto}header{height:16mm;line-height:1.25;font-size:10px}header strong{font-size:12px}.canvas{display:flex;align-items:flex-start;gap:3mm;height:205mm}.tile{display:block;flex:none;width:166mm;height:205mm;overflow:hidden}.vertical{flex:none;display:block}.outline,.mark,.guide{fill:none;stroke:#111;stroke-width:.2}.guide{stroke-dasharray:2 1;stroke:#666}.mark{stroke-width:.18}footer{height:25mm;font-size:9px;line-height:1.2}footer svg{display:block}@media screen{body{background:#eee}.sheet{background:white;margin:10px auto;padding:0;box-shadow:0 1px 5px #999}.screen-help{margin:12px auto;max-width:650px;padding:12px;background:white}}@media print{.screen-help{display:none!important}}'+
    '</style></head><body><p class="screen-help">WoodLayout nominal physical-unit marking template — not physically verified. Use the browser Print command, select '+paper+', Actual size / 100%, and disable headers and footers. Verify both axes and actual material on every printed page. No external scripts or resources.</p>'+sheets.join("")+'</body></html>';
  return {html,pages:sheets.length,columns,rows,tileWidthMM:TILE_W,tileHeightMM:TILE_H,overlapMM:OVERLAP};
}
