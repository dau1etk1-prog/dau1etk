"""Пример для портфолио: однолинейная схема вымышленной КТП 10/0,4 кВ, А3, DXF+PDF+PNG."""
import ezdxf, math
from ezdxf.enums import TextEntityAlignment as A
from ezdxf.addons.drawing import Frontend, RenderContext
from ezdxf.addons.drawing.matplotlib import MatplotlibBackend
from ezdxf.addons.drawing.config import Configuration, ColorPolicy, BackgroundPolicy, LineweightPolicy
import matplotlib; matplotlib.use("Agg"); import matplotlib.pyplot as plt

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
        a = {"layer": layer, "style": "ГОСТ", "height": h, "width": w or wf}
        m.add_text(s, dxfattribs=a).set_placement((x, y), align=al)
    def box(t, x0, y0, x1, y1, layer="Схема_основные"):
        L(t, (x0,y0),(x1,y0),(x1,y1),(x0,y1),(x0,y0), layer=layer)
    def blk(n): return d.blocks.new(n)
    def dot(x, y):
        h = m.add_hatch(color=7, dxfattribs={"layer": "Схема_основные"})
        h.paths.add_edge_path().add_arc((x,y), .75, 0, 360)
    def ins(n, x, y): m.add_blockref(n, (x,y), dxfattribs={"layer": "Схема_основные"})
    # --- УГО; базовая точка - верхний вывод, цепь сверху вниз
    def contact(b):
        L(b,(0,0),(0,-5.34)); L(b,(0,-14),(-5,-5.34)); L(b,(0,-14),(0,-20))
    b = blk("УГО_РАЗЪЕД"); contact(b); L(b,(-2,-5.34),(2,-5.34))
    b = blk("УГО_АВТ"); contact(b)
    for s in (1,-1): L(b,(-1.5,-5.34-1.5*s),(1.5,-5.34+1.5*s))
    ux,uy = -.5,.866; cx,cy = -2.5-.866,-9.67-.5   # квадрат на ноже, со стороны отключения
    q=[(cx+i*ux+j*uy, cy+i*uy-j*ux) for i,j in((-1,-1),(1,-1),(1,1),(-1,1),(-1,-1))]; L(b,*q)
    b = blk("УГО_ПРЕД"); box(b,-2,-10,2,0); L(b,(0,0),(0,-10))
    b = blk("УГО_ТР_2ОБ"); b.add_circle((0,-5),5); b.add_circle((0,-12),5)
    b = blk("УГО_ТТ"); b.add_circle((0,-3),3); L(b,(0,0),(0,-6))
    b = blk("УГО_ЗАЗЕМЛ"); L(b,(0,0),(0,-4))
    for i,w in enumerate((3,2,1)): L(b,(-w,-4-1.5*i),(w,-4-1.5*i))
    b = blk("УГО_ОПН"); box(b,-2,-10,2,0); L(b,(-4,-10),(-4,-8),(4,-2))
    b = blk("УГО_ВЫВОД"); b.add_solid([(-.75,0),(.75,0),(0,-3)])
    # --- лист А3, рамка
    box(m,0,0,420,297,"Рамка_тонкие"); box(m,20,5,415,292,"Рамка")
    # --- питающая цепь
    X=185; B=135
    T("ВЛ-10 кВ",X+4,284,3.5); ins("УГО_ВЫВОД",X,284); L(m,(X,281),(X,275))
    ins("УГО_РАЗЪЕД",X,275); T("QS1",X+5,267); T("РЛНД-10/400",X+5,263)
    L(m,(X,255),(X,240)); dot(X,249)
    def opn(y,n,mk):
        L(m,(X,y),(X-25,y),(X-25,y-4)); ins("УГО_ОПН",X-25,y-4); ins("УГО_ЗАЗЕМЛ",X-25,y-14)
        T(n,X-31,y-7,al=A.MIDDLE_RIGHT); T(mk,X-31,y-11,al=A.MIDDLE_RIGHT)
    opn(249,"FV1","ОПН-10")
    ins("УГО_ПРЕД",X,240); T("FU1",X+5,237); T("ПКТ-10, 40 А",X+5,233)
    L(m,(X,230),(X,222)); ins("УГО_ТР_2ОБ",X,222)
    T("T1",X+8,219); T("ТМГ-250/10/0,4 кВ",X+8,215); T("250 кВ·А, Y/Yн-0",X+8,211)
    L(m,(X,205),(X,186)); dot(X,198); opn(198,"FV2","ОПН-0,4")
    ins("УГО_АВТ",X,186); T("QF1",X+5,178); T("400 А",X+5,174)
    L(m,(X,166),(X,160)); ins("УГО_ТТ",X,160); T("TA1",X+6,159); T("400/5",X+6,155)
    L(m,(X,154),(X,B)); dot(X,B)
    # --- шина 0,4 кВ и отходящие линии
    L(m,(65,B),(305,B),layer="Схема_шины"); T("РУ-0,4 кВ",28,B,3.5)
    F=[("QF2","100","Жилой дом 1"),("QF3","100","Жилой дом 2"),("QF4","160","Мастерская"),
       ("QF5","63","Насосная"),("QF6","25","Наружное освещение")]
    for i,(q,a,nm) in enumerate(F):
        x=85+50*i; dot(x,B); L(m,(x,B),(x,B-5)); ins("УГО_АВТ",x,B-5); T(q,x+5,B-14)
        L(m,(x,B-25),(x,B-31)); ins("УГО_ВЫВОД",x,B-31)
    y0,rh=95,7
    for r,h in enumerate(("Линия","Аппарат","Iном, А","Потребитель")):
        T(h,27,y0-rh*r-rh/2,layer="Таблицы")
        for i,f in enumerate(F):
            T((f"Л{i+1}",f[0],f[1],f[2])[r],85+50*i,y0-rh*r-rh/2,al=A.MIDDLE_CENTER,layer="Таблицы")
    for r in range(5): L(m,(25,y0-rh*r),(310,y0-rh*r),layer="Таблицы")
    for x in [25]+[60+50*i for i in range(6)]: L(m,(x,y0),(x,y0-28),layer="Таблицы")
    # --- перечень элементов
    R=[("Поз.","Наименование","Кол."),("QS1","Разъединитель 10 кВ, 400 А","1"),("FV1","ОПН 10 кВ","1"),
       ("FU1","Предохранитель 10 кВ, 40 А","3"),("T1","Трансформатор ТМГ-250/10/0,4","1"),("FV2","ОПН 0,4 кВ","1"),
       ("QF1","Выключатель автом. 400 А","1"),("TA1","Трансформатор тока 400/5","3"),
       ("QF2, QF3","Выключатель автом. 100 А","2"),("QF4","Выключатель автом. 160 А","1"),
       ("QF5","Выключатель автом. 63 А","1"),("QF6","Выключатель автом. 25 А","1")]
    R[2]=("FV1","ОПН 10 кВ","3"); R[5]=("FV2","ОПН 0,4 кВ","3")
    xs=(300,325,398,413); yt=280
    T("Перечень элементов",356,285,3.5,A.MIDDLE_CENTER,"Таблицы")
    for r,row in enumerate(R):
        y=yt-7*r-3.5; T(row[0],302,y,layer="Таблицы"); T(row[1],327,y,layer="Таблицы")
        T(row[2],405.5,y,al=A.MIDDLE_CENTER,layer="Таблицы")
    for r in range(len(R)+1): L(m,(300,yt-7*r),(413,yt-7*r),layer="Таблицы")
    for x in xs: L(m,(x,yt),(x,yt-7*len(R)),layer="Таблицы")
    # --- основная надпись, форма 1, 185x55
    f,t="Рамка","Рамка_тонкие"; box(m,230,5,415,60,f)
    for i in range(1,11): L(m,(230,5+5*i),(295,5+5*i),layer=f if i in(6,7) else t)
    for x in (247,270,285): L(m,(x,5),(x,35),layer=f)
    for x in (237,247,257,270,285): L(m,(x,35),(x,60),layer=f)
    L(m,(295,5),(295,60),layer=f); L(m,(295,45),(415,45),layer=f); L(m,(295,20),(415,20),layer=f)
    L(m,(365,5),(365,45),layer=f)
    for y in (40,25): L(m,(365,y),(415,y),layer=f)
    for x in (380,397): L(m,(x,25),(x,45),layer=f)
    for x in (370,375): L(m,(x,25),(x,40),layer=t)
    L(m,(385,20),(385,25),layer=f)
    S=lambda s,x,y,h=2.5,w=None: T(s,x,y,h,A.MIDDLE_CENTER,"Штамп_текст",w)
    for s,x in (("Изм.",233.5),("Кол.уч",242),("Лист",252),("№ док.",263.5),("Подп.",277.5),("Дата",290)): S(s,x,37.5,w=wf*.8)
    for i,s in enumerate(("Разраб.","Пров.","Т.контр.","","Н.контр.","Утв.")): T(s,231,32.5-5*i,layer="Штамп_текст",w=wf*.9)
    S("ПРИМЕР-01 Э3",355,52.5,5)
    S("КТП 250/10/0,4 кВ",330,39,3.5); S("Схема электрическая",330,33); S("принципиальная однолинейная",330,28); 
    for s,x in (("Лит.",372.5),("Масса",388.5),("Масштаб",406)): S(s,x,42.5,w=wf*.9)
    S("-",388.5,32.5); S("-",406,32.5); S("Лист 1",375,22.5); S("Листов 1",400,22.5)
    S("Пример для портфолио.",330,14.5); S("Объект вымышленный",330,10)
    S("Формат А3",400,2.3)
    return d
build("isocpeur.ttf",.9).saveas("КТП_однолинейная.dxf")
d=build("LiberationSans-Regular.ttf",.8)
fig=plt.figure(figsize=(420/25.4,297/25.4)); ax=fig.add_axes([0,0,1,1])
cfg=Configuration(color_policy=ColorPolicy.BLACK,background_policy=BackgroundPolicy.WHITE,lineweight_policy=LineweightPolicy.ABSOLUTE)
Frontend(RenderContext(d),MatplotlibBackend(ax),config=cfg).draw_layout(d.modelspace(),finalize=False)
ax.set_xlim(0,420); ax.set_ylim(0,297); ax.set_aspect("equal"); ax.axis("off")
fig.savefig("КТП_однолинейная.pdf"); fig.savefig("КТП_однолинейная.png",dpi=150)
a=ezdxf.readfile("КТП_однолинейная.dxf").audit(); print("ошибок DXF:",len(a.errors))
