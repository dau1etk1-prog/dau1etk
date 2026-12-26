"""Английская версия make_shchit.py."""
import ezdxf
from ezdxf.enums import TextEntityAlignment as A
from ezdxf.addons.drawing import Frontend, RenderContext
from ezdxf.addons.drawing.matplotlib import MatplotlibBackend
from ezdxf.addons.drawing.config import Configuration, ColorPolicy, BackgroundPolicy, LineweightPolicy
import matplotlib; matplotlib.use("Agg"); import matplotlib.pyplot as plt

# линия, аппарат, ток, утечка, кабель, фаза, потребитель, тип УГО
F=[("C1","QF2","B10, 1P","-","Cu 3x1.5 mm²","L1","Lighting","A"),
   ("C2","QFD1","C16, 1P+N","30 mA","Cu 3x2.5 mm²","L2","Room sockets","D"),
   ("C3","QFD2","C16, 1P+N","30 mA","Cu 3x2.5 mm²","L3","Kitchen sockets","D"),
   ("C4","QFD3","C16, 1P+N","30 mA","Cu 3x2.5 mm²","L1","Bathroom","D"),
   ("C5","QFD4","C16, 3P+N","30 mA","Cu 5x2.5 mm²","L1-L3","Electric cooker","D"),
   ("C6","QFD5","C10, 1P+N","30 mA","Cu 3x1.5 mm²","L2","Boiler, pump","D"),
   ("C7","QFD6","C16, 1P+N","30 mA","Cu 3x2.5 mm²","L3","Outdoor, garage","D"),
   ("C8","QF3","C16, 1P","-","-","L1","Spare","A")]

def build(font, wf):
    d = ezdxf.new("R2010", setup=True); d.units = 4; d.header["$LWDISPLAY"] = 1
    d.styles.new("ГОСТ", dxfattribs={"font": font, "width": wf})
    for n, w in (("Рамка",50),("Рамка_тонкие",25),("Штамп_текст",25),("Схема_основные",50),
                 ("Схема_шины",100),("Схема_надписи",25),("Таблицы",25)):
        d.layers.new(n, dxfattribs={"lineweight": w, "color": 7})
    m = d.modelspace()
    def L(t, *p, layer="Схема_основные"):
        for a, b in zip(p, p[1:]): t.add_line(a, b, dxfattribs={"layer": layer})
    def T(s, x, y, h=2.5, al=A.MIDDLE_LEFT, layer="Схема_надписи", w=None):
        m.add_text(s, dxfattribs={"layer": layer, "style": "ГОСТ", "height": h, "width": w or wf}).set_placement((x, y), align=al)
    def box(t, x0, y0, x1, y1, layer="Схема_основные"):
        L(t, (x0,y0),(x1,y0),(x1,y1),(x0,y1),(x0,y0), layer=layer)
    def dot(x, y):
        m.add_hatch(color=7, dxfattribs={"layer": "Схема_основные"}).paths.add_edge_path().add_arc((x,y), .75, 0, 360)
    def ins(n, x, y): m.add_blockref(n, (x,y), dxfattribs={"layer": "Схема_основные"})
    def contact(b): L(b,(0,0),(0,-5.34)); L(b,(0,-14),(-5,-5.34)); L(b,(0,-14),(0,-20))
    def auto(b):
        contact(b)
        for s in (1,-1): L(b,(-1.5,-5.34-1.5*s),(1.5,-5.34+1.5*s))
        ux,uy,cx,cy=-.5,.866,-3.366,-10.17
        L(b,*[(cx+i*ux+j*uy, cy+i*uy-j*ux) for i,j in((-1,-1),(1,-1),(1,1),(-1,1),(-1,-1))])
    def diff(b): b.add_ellipse((0,-17),(3,0),.4)   # датчик дифференциального тока
    b=d.blocks.new("УГО_АВТ"); auto(b)
    b=d.blocks.new("УГО_ДИФАВТ"); auto(b); diff(b)
    b=d.blocks.new("УГО_УЗО"); contact(b); L(b,(-2,-5.34),(2,-5.34)); b.add_circle((0,-6.34),1); diff(b)
    b=d.blocks.new("УГО_СЧЁТЧИК"); box(b,-5,-14,5,0); L(b,(-5,-4),(5,-4))
    b=d.blocks.new("УГО_УЗИП"); box(b,-2,-10,2,0); L(b,(-4,-10),(-4,-8),(4,-2))
    b=d.blocks.new("УГО_ЗАЗЕМЛ"); L(b,(0,0),(0,-4))
    for i,w in enumerate((3,2,1)): L(b,(-w,-4-1.5*i),(w,-4-1.5*i))
    b=d.blocks.new("УГО_ВЫВОД"); b.add_solid([(-.75,0),(.75,0),(0,-3)])
    box(m,0,0,420,297,"Рамка_тонкие"); box(m,20,5,415,292,"Рамка")
    X=193; B=160; N=len(F); W=38
    ins("УГО_ВЫВОД",X,287); T("Supply 380/220 V, 15 kW, TN-C-S",X+5,285,3.5); T("Cable 5x10 mm² (copper)",X+5,280)
    L(m,(X,284),(X,272)); ins("УГО_АВТ",X,272); T("QF1",X+6,264); T("Main breaker C25, 3P",X+6,260)
    L(m,(X,252),(X,247)); ins("УГО_СЧЁТЧИК",X,247); T("Wh",X,238,2.5,A.MIDDLE_CENTER)
    T("PI1",X+8,242); T("3-phase energy meter 5(60) A",X+8,238)
    L(m,(X,233),(X,208)); dot(X,222)
    L(m,(X,222),(X-25,222),(X-25,218)); ins("УГО_УЗИП",X-25,218); ins("УГО_ЗАЗЕМЛ",X-25,208)
    T("FV1",X-31,215,al=A.MIDDLE_RIGHT); T("SPD, type 2",X-31,211,al=A.MIDDLE_RIGHT); T("to PE bar",X-31,203,al=A.MIDDLE_RIGHT)
    ins("УГО_УЗО",X,208); T("QD1",X+6,200); T("Selective RCD 40 A, 100 mA, type S, 4P",X+6,196)
    L(m,(X,188),(X,B)); dot(X,B)
    L(m,(65,B),(360,B),layer="Схема_шины"); T("DB, 380/220 V",27,B+5,3.5)
    for i,f in enumerate(F):
        x=60+W*i+W/2; dot(x,B); L(m,(x,B),(x,B-8)); ins("УГО_АВТ" if f[7]=="A" else "УГО_ДИФАВТ",x,B-8); T(f[1],x+4.5,B-17)
        L(m,(x,B-28),(x,B-38)); ins("УГО_ВЫВОД",x,B-38)
    y0,rh=112,6.5; H=("Circuit","Device","Rating, poles","Residual current","Cable","Phase","Load")
    for r,h in enumerate(H):
        y=y0-rh*r-rh/2; T(h,26.5,y,layer="Таблицы")
        for i,f in enumerate(F): T(f[r],60+W*i+W/2,y,al=A.MIDDLE_CENTER,layer="Таблицы")
    for r in range(8): L(m,(25,y0-rh*r),(60+W*N,y0-rh*r),layer="Таблицы")
    for x in [25]+[60+W*i for i in range(N+1)]: L(m,(x,y0),(x,y0-7*rh),layer="Таблицы")
    for i,s in enumerate(("Notes:","1. Sample drawing. The object is fictional.",
        "2. For a real project, ratings and cable sizes must be verified","    by calculation and local code by a qualified engineer.",
        "3. Do not join neutrals downstream of RCD / RCBO devices.")): T(s,26,56-5*i)
    f,t="Рамка","Рамка_тонкие"; box(m,230,5,415,60,f)
    for i in range(1,11): L(m,(230,5+5*i),(295,5+5*i),layer=f if i in(6,7) else t)
    for x in (247,270,285): L(m,(x,5),(x,35),layer=f)
    for x in (237,247,257,270,285): L(m,(x,35),(x,60),layer=f)
    L(m,(295,5),(295,60),layer=f); L(m,(295,45),(415,45),layer=f); L(m,(295,20),(415,20),layer=f); L(m,(365,5),(365,45),layer=f)
    for y in (40,25): L(m,(365,y),(415,y),layer=f)
    for x in (380,397): L(m,(x,25),(x,45),layer=f)
    for x in (370,375): L(m,(x,25),(x,40),layer=t)
    L(m,(385,20),(385,25),layer=f)
    S=lambda s,x,y,h=2.5,w=None: T(s,x,y,h,A.MIDDLE_CENTER,"Штамп_текст",w)
    for s,x in (("Rev.",233.5),("Qty",242),("Sheet",252),("Doc. No.",263.5),("Sign.",277.5),("Date",290)): S(s,x,37.5,w=wf*.8)
    for i,s in enumerate(("Drawn","Checked","Tech.","","Std.","Appr.")): T(s,231,32.5-5*i,layer="Штамп_текст",w=wf*.9)
    S("SAMPLE-02",355,52.5,5); S("House Distribution Board",330,39,3.5); S("Electrical diagram",330,33); S("Single-line diagram",330,28)
    for s,x in (("Stage",372.5),("Mass",388.5),("Scale",406)): S(s,x,42.5,w=wf*.9)
    S("-",388.5,32.5); S("-",406,32.5); S("Sheet 1",375,22.5); S("Sheets 1",400,22.5)
    S("Portfolio sample.",330,14.5); S("Fictional object",330,10); S("Format A3",400,2.3)
    return d
N="House_Panel_SLD_EN"
build("isocpeur.ttf",.9).saveas(N+".dxf"); d=build("LiberationSans-Regular.ttf",.8)
fig=plt.figure(figsize=(420/25.4,297/25.4)); ax=fig.add_axes([0,0,1,1])
cfg=Configuration(color_policy=ColorPolicy.BLACK,background_policy=BackgroundPolicy.WHITE,lineweight_policy=LineweightPolicy.ABSOLUTE)
Frontend(RenderContext(d),MatplotlibBackend(ax),config=cfg).draw_layout(d.modelspace(),finalize=False)
ax.set_xlim(0,420); ax.set_ylim(0,297); ax.set_aspect("equal"); ax.axis("off")
fig.savefig(N+".pdf"); fig.savefig(N+".png",dpi=300)
print("ошибок DXF:",len(ezdxf.readfile(N+".dxf").audit().errors))
