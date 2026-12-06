#!/usr/bin/env python3
"""Verify browser-generated marking PDFs, including their actual vector ruler lengths.

No physical printer, material or cutting accuracy is implied by this audit.
"""
import json
import math
import re
import sys
from pathlib import Path
from pypdf import PdfReader
from pypdf.generic import ContentStream

PAPER={"a4":(595.28,841.89),"letter":(612,792)}
PAGES={
    "hole-spacing-calculator":8,
    "shelf-spacing-calculator":6,
    "kerf-bending-calculator":1,
    "rafter-calculator":1,
    "wainscoting-calculator":5,
    "baluster-spacing-calculator":4,
    "fence-picket-calculator":4,
    "deck-board-calculator":4,
}
PT_PER_MM=72/25.4

def multiply(a,b):
    x,y,z,w,u,v=a
    A,B,C,D,E,F=b
    return (x*A+y*C,x*B+y*D,z*A+w*C,z*B+w*D,u*A+v*C+E,u*B+v*D+F)

def vector_segments(stream,reader,resources,matrix=(1,0,0,1,0,0),depth=0):
    # PDF current transformation matrices are composed in row-vector order.
    # Recurse into Form XObjects when Chromium places a drawing there.
    assert depth<12,"unexpected nested PDF forms"
    stack=[]; current=None
    for operands,op in ContentStream(stream,reader).operations:
        if op==b"q":
            stack.append(matrix)
        elif op==b"Q":
            matrix=stack.pop()
        elif op==b"cm":
            matrix=multiply(tuple(map(float,operands)),matrix)
        elif op in (b"m",b"l"):
            x,y=map(float,operands)
            a,b,c,d,e,f=matrix
            point=(a*x+c*y+e,b*x+d*y+f)
            if op==b"l" and current is not None:
                yield current,point
            current=point
        elif op==b"Do":
            xobjects=resources.get("/XObject")
            obj=xobjects.get_object().get(operands[0]) if xobjects is not None else None
            if obj is not None:
                obj=obj.get_object()
                if obj.get("/Subtype")=="/Form":
                    submatrix=multiply(tuple(map(float,obj.get("/Matrix",[1,0,0,1,0,0]))),matrix)
                    yield from vector_segments(obj,reader,obj.get("/Resources",resources).get_object(),submatrix,depth+1)

def find_ruler(segments,page_height,horizontal):
    # The ruler origins are fixed by the independent offline print stylesheet:
    # 10mm paper margin, 16mm header, 205mm tile, 3mm horizontal gap.
    expected=(14,233) if horizontal else (183,31)
    length=100 if horizontal else 50
    best=None
    for a,b in segments:
        x1,y1=a[0]/PT_PER_MM,(page_height-a[1])/PT_PER_MM
        x2,y2=b[0]/PT_PER_MM,(page_height-b[1])/PT_PER_MM
        if (horizontal and x1>x2) or (not horizontal and y1>y2):
            x1,y1,x2,y2=x2,y2,x1,y1
        if abs(x1-expected[0])>2 or abs(y1-expected[1])>2:
            continue
        cross=abs(y2-y1) if horizontal else abs(x2-x1)
        measured=abs(x2-x1) if horizontal else abs(y2-y1)
        if cross>.2 or abs(measured-length)>length*.005:
            continue
        if best is None or abs(measured-length)<abs(best-length):
            best=measured
    assert best is not None,("missing correctly sized vector ruler",expected,length)
    return round(best,5)

def audit(folder):
    results=[]
    for slug,expected_pages in PAGES.items():
        for paper,(width,height) in PAPER.items():
            file=folder/f"{slug}-{paper}.pdf"
            reader=PdfReader(str(file),strict=True)
            assert len(reader.pages)==expected_pages,(file,len(reader.pages),expected_pages)
            rows=[]
            for index,page in enumerate(reader.pages,1):
                assert abs(float(page.mediabox.width)-width)<1.5,(file,index,"width")
                assert abs(float(page.mediabox.height)-height)<1.5,(file,index,"height")
                text=" ".join((page.extract_text() or "").split())
                assert re.search(rf"Page\s+{index}\s*/\s*{expected_pages}\b",text),(file,index,"page sequence")
                assert "Actual size / 100%" in text and "99.5" in text and "49.75" in text,(file,index,"scale safety instructions")
                assert "overlap 10 mm" in text,(file,index,"overlap datum")
                assert not page.get("/Annots"),(file,index,"unexpected interactive annotations")
                seg=list(vector_segments(page.get_contents(),reader,page["/Resources"]))
                try:
                    h=find_ruler(seg,float(page.mediabox.height),True)
                    v=find_ruler(seg,float(page.mediabox.height),False)
                except AssertionError as exc:
                    raise AssertionError((str(file),index,exc.args)) from exc
                rows.append({"page":index,"horizontal_mm":h,"vertical_mm":v})
            results.append({"file":file.name,"pages":rows,"physical_print":"NOT RUN"})
    (folder/"marking-pdf-audit.json").write_text(json.dumps(results,indent=2)+"\n",encoding="utf8")
    print("PASS",len(results),"nominal marking PDFs;",sum(len(r["pages"]) for r in results),"pages with vector ruler checks; physical printer NOT RUN")

if __name__=="__main__":
    audit(Path(sys.argv[1] if len(sys.argv)>1 else "print-evidence/marking"))
