"""Original schematic datum diagrams; explanatory, not numerically scaled."""
from html import escape

def line(x1,y1,x2,y2,kind="edge"):
    return f'<line class="{kind}" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}"/>'
def box(x,y,w,h):
    return f'<rect class="wood" x="{x}" y="{y}" width="{w}" height="{h}" rx="2"/>'
def path(d,kind="edge"):
    return f'<path class="{kind}" d="{d}"/>'
def text(x,y,s):
    return f'<text x="{x}" y="{y}">{escape(s)}</text>'
def dim(x1,y1,x2,y2,label,tx,ty):
    return line(x1,y1,x2,y2,"dim")+text(tx,ty,label)
def circle(x,y,r):
    return f'<circle class="hole" cx="{x}" cy="{y}" r="{r}"/>'

ART={
 "stud-calculator":("Sloping top plate, vertical stud stations and first-to-last centerline run",
    path("M78 208 L78 150 L478 55 L478 208 Z","outline")+''.join(line(x,208,x,150-(x-78)*95/400,"member") for x in [78,158,238,318,398,478])+dim(78,244,478,244,"Centerline run",207,268)+text(78,128,"Start height")+text(380,42,"Rake top")),
 "wall-stud-calculator":("Level wall stud centers, face widths and on-center interval",
    box(70,58,420,18)+box(70,205,420,18)+''.join(box(x,76,15,129) for x in [78,158,238,318,398,463])+dim(85,244,165,244,"OC",110,267)+dim(85,38,470,38,"End centers",225,30)),
 "framing-calculator":("Wall opening with king and jack studs, header and rough-opening width",
    box(60,44,440,14)+box(60,225,440,14)+''.join(box(x,58,14,167) for x in [60,145,205,341,401,486])+box(219,120,122,21)+box(233,141,14,84)+box(313,141,14,84)+''.join(box(x,58,12,62) for x in [245,285,325])+dim(247,195,313,195,"RO",265,185)+text(245,113,"Header")+text(161,185,"King")+text(345,185,"Jack")),
 "deck-board-calculator":("Parallel decking board faces, gap and final rip across the measured deck",
    ''.join(box(75+i*68,65,57,142) for i in range(5))+box(415,65,34,142)+dim(75,238,449,238,"Measured coverage",175,265)+dim(132,48,143,48,"Gap",117,38)+dim(415,48,449,48,"Rip",415,38)),
 "deck-material-calculator":("Decking rows crossing joist centerlines, with butt joints reviewed separately",
    ''.join(box(65,60+i*34,440,26) for i in range(5))+''.join(line(x,46,x,238,"dash") for x in [85,185,285,385,485])+dim(85,251,185,251,"Joist OC",106,275)+text(300,40,"Joist centerlines")),
 "baluster-spacing-calculator":("Clear railing opening, repeated baluster faces, clear gap and center pitch",
    box(52,62,25,153)+box(483,62,25,153)+''.join(box(x,80,19,117) for x in [113,190,267,344,421])+dim(132,224,190,224,"Gap",147,250)+dim(122,45,199,45,"Center pitch",109,35)+text(220,273,"Clear opening")),
 "rafter-calculator":("Common rafter horizontal run, vertical rise and local birdsmouth seat reference",
    path("M75 215 L460 65 L460 215 Z","outline")+line(75,215,460,65,"member")+dim(75,244,460,244,"Horizontal run",205,269)+dim(480,65,480,215,"Rise",485,145)+text(180,123,"Slope line")+path("M75 215 L110 215 L110 201","edge")+text(63,198,"Seat")),
 "stair-stringer-calculator":("Repeated rise and tread legs of a nominal stair stringer, distinct from the diagonal",
    path("M70 225 V185 H155 V145 H240 V105 H325 V65 H410 V35","member")+line(70,225,410,35,"dash")+dim(70,250,410,250,"Total horizontal run",168,274)+dim(155,145,155,185,"Rise",160,170)+dim(155,130,240,130,"Tread",175,120)+text(330,218,"Not a stock outline")),
 "wainscoting-calculator":("Equal panel faces, wall margins and spaces between panels",
    path("M60 60 H500 V221 H60 Z","outline")+''.join(box(x,85,110,110) for x in [86,225,364])+dim(60,245,500,245,"Wall width",220,270)+dim(196,70,225,70,"Gap",196,57)+text(61,48,"Margin")),
 "hole-spacing-calculator":("Board datum edges with repeated drilled centers and hole pitch",
    box(65,60,430,150)+''.join(circle(x,y,11) for x in [110,195,280,365,450] for y in [103,167])+dim(110,235,195,235,"Pitch",135,259)+dim(65,43,110,43,"Offset",64,31)+line(110,80,110,190,"dash")+text(308,40,"Centers, not edges")),
 "shelf-spacing-calculator":("Interior cabinet height, shelf faces, clear gaps and bottom datum",
    path("M110 42 H450 V238 H110 Z","outline")+''.join(box(110,y,340,13) for y in [93,149,205])+dim(83,42,83,238,"Interior",13,144)+dim(470,106,470,149,"Gap",475,132)+text(170,264,"Inside bottom datum")),
 "kerf-bending-calculator":("Flat reference strip with repeated kerf mouths and retained continuous web",
    box(65,83,430,119)+''.join(path(f"M{x} 83 V179 H{x+8} V83","edge") for x in [95,145,195,245,295,345,395,445])+dim(99,55,149,55,"Pitch",106,43)+dim(511,179,511,202,"Web",518,197)+text(175,240,"Trial geometry only")),
 "lumber-price-calculator":("Lumber volume datums measured as thickness, face width and piece length",
    path("M65 124 L410 124 L489 64 L145 64 Z","wood")+path("M65 124 H410 V167 H65 Z","wood")+path("M410 124 L489 64 V106 L410 167 Z","wood")+dim(65,205,410,205,"Length",210,230)+dim(420,47,489,47,"Width",431,33)+dim(45,124,45,167,"T",25,150)+text(197,265,"Use supplier billing dimensions")),
 "crown-molding-calculator":("Crown molding wall and ceiling reference faces with spring-angle convention",
    path("M110 214 V58 H440","member")+path("M110 214 Q160 150 265 58","wood")+line(110,214,265,58,"dash")+path("M110 178 A36 36 0 0 1 135 188","dim")+text(140,174,"Spring angle")+text(115,43,"Ceiling")+text(58,140,"Wall")),
 "fence-picket-calculator":("Clear fence bay, repeated picket edges and individual top heights",
    box(62,42,24,185)+box(474,42,24,185)+''.join(box(x,y,25,220-y) for x,y in [(118,94),(192,77),(266,64),(340,77),(414,94)])+dim(86,250,474,250,"Clear bay",231,275)+text(183,45,"Individual height"))
}

def svg(slug):
    caption,shapes=ART[slug]
    return ('<svg xmlns="http://www.w3.org/2000/svg" width="580" height="300" viewBox="0 0 580 300" role="img">'
            f'<title>{escape(caption)}</title><desc>Original WoodLayout datum illustration. Not to scale; enter measured values in the calculator.</desc>'
            '<defs><marker id="arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10z" fill="#426b5a"/></marker></defs>'
            '<style>.edge,.outline,.member,.dash,.dim{fill:none;stroke:#31564a;stroke-width:2}.member{stroke-width:7;stroke-linejoin:round}.outline{fill:#f6f0e4}.wood{fill:#d8b98c;stroke:#725d40;stroke-width:1.6}.hole{fill:#faf9f4;stroke:#31564a;stroke-width:2}.dash{stroke-dasharray:5 4}.dim{stroke:#426b5a;stroke-width:1.2;marker-start:url(#arrow);marker-end:url(#arrow)}text{font:13px system-ui,sans-serif;fill:#284d40;font-weight:600}</style>'
            '<rect width="580" height="300" rx="10" fill="#faf9f4"/>'+shapes+'</svg>')
