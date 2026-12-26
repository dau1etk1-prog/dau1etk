"""Квадратные обложки 1200x1200 для портфолио из готовых PNG."""
from PIL import Image, ImageDraw, ImageFont
B="/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"; R=B.replace("-Bold","-Regular")
def cover(src,out,crop,t,s):
    c=Image.new("RGB",(1200,1200),"white"); d=ImageDraw.Draw(c)
    im=Image.open(src).convert("RGB").crop(crop); im.thumbnail((1120,880),Image.LANCZOS)
    c.paste(im,((1200-im.width)//2,290+(880-im.height)//2))
    d.rectangle((0,0,1200,250),fill="#12344d")
    d.text((50,48),t,font=ImageFont.truetype(B,68),fill="white"); d.text((50,150),s,font=ImageFont.truetype(R,42),fill="white")
    c.save(out)
cover("Щит_дома_однолинейная.png","Обложка_щит.png",(400,40,1740,1080),"Схема щита дома 140 м²","380/220 В, 15 кВт. AutoCAD, ГОСТ")
cover("КТП_однолинейная.png","Обложка_КТП.png",(360,40,1765,1180),"Схема КТП 10/0,4 кВ","250 кВА, однолинейная. AutoCAD, ГОСТ")
a,b=(Image.open(x) for x in("Обложка_щит.png","Обложка_КТП.png")); p=Image.new("RGB",(2420,1200),"gray"); p.paste(a,(0,0)); p.paste(b,(1220,0)); p.resize((1210,600)).save("/tmp/claude-0/s/411729011270/scratchpad/c.png")
