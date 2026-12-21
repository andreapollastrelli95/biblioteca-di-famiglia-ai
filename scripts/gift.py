"""Crea il biglietto da dati privati. Il PDF non è materiale di distribuzione."""
from pathlib import Path
from urllib.request import urlopen
from urllib.parse import urlparse
import sys
import pymupdf, qrcode, zxingcpp
from PIL import Image
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.pagesizes import A5
from reportlab.lib.colors import HexColor
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfbase import pdfmetrics

url = sys.argv[1] if len(sys.argv)>1 else ''
if url:
    p=urlparse(url)
    assert p.scheme=='https' and p.path in ('','/') and not (p.username or p.password or p.query or p.fragment)
    with urlopen(url, timeout=20) as r:
        assert r.status==200 and 'La Biblioteca di Famiglia AI' in r.read().decode()
root=Path('output/pdf')
root.mkdir(parents=True,exist_ok=True)
tmp=Path('tmp/pdfs')
tmp.mkdir(parents=True,exist_ok=True)
for font, file in [('Book','georgia'),('Italic','georgiai')]:
    pdfmetrics.registerFont(TTFont(font, 'C:/Windows/Fonts/'+file+'.ttf'))
gift_path=Path('private/dedica-famiglia.txt')
if not gift_path.exists():
    gift_path=Path('private/dedica.txt')
gift=gift_path.read_text(encoding='utf-8').strip()
w,h=A5
file=root/('Biglietto-di-Natale.pdf' if url else 'Prova-di-stampa.pdf')
c=Canvas(str(file),pagesize=A5)
c.setTitle('La Biblioteca di Famiglia AI · Natale 2026')
c.setAuthor('La Biblioteca di Famiglia')
green='#103529'
gold='#C9A660'
ivory='#FCF8EB'
def rect(x,y,width,height,colour):
    c.setFillColor(HexColor(colour))
    c.rect(x,y,width,height,stroke=0,fill=1)
def line(y,x1,x2,color=gold):
    c.setStrokeColor(HexColor(color))
    c.setLineWidth(.6)
    c.line(x1,y,x2,y)
def text(s,y,font='Book',size=12,color=green):
    c.setFont(font,size)
    c.setFillColor(HexColor(color))
    assert pdfmetrics.stringWidth(s,font,size)<w-58
    c.drawCentredString(w/2,y,s)
def jewel(x,y,a):
    c.setFillColor(HexColor(gold))
    path=c.beginPath()
    for i,(dx,dy) in enumerate([(0,2),(.42,.4),(1.6,0),(.42,-.4),(0,-2),(-.42,-.4),(-1.6,0),(-.42,.4)]):
        (path.moveTo if i==0 else path.lineTo)(x+a*dx,y+a*dy)
    path.close()
    c.drawPath(path,stroke=0,fill=1)
rect(0,0,w,h,ivory)
rect(0,h-151,w,151,green)
rect(0,0,w,26,green)
c.setStrokeColor(HexColor(gold))
for a,b in [(11,1),(15,.35)]:
    c.setLineWidth(b);c.rect(a,a,w-2*a,h-2*a)
c.drawImage('public/icon-512.png',w/2-36,h-89,72,72)
for sign in [1,-1]:
    line(h-53,w/2+sign*44,w/2+sign*117)
    jewel(w/2+sign*126,h-53,3.8)
text('La Biblioteca di Famiglia AI',h-109,'Book',22,ivory)
text('N  A  T  A  L  E      2  0  2  6',h-132,'Helvetica-Bold',8,gold)
y=h-183
for i,s in enumerate(gift.splitlines()):
    if s:
        text(s,y,'Italic',15.8 if i==0 else 12.2)
        y-=18.5
    else:
        y-=8.8
line(171,93,w/2-13);line(171,w/2+13,w-93);jewel(w/2,171,3.5)
if url:
    qr=qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_Q,box_size=10,border=4)
    qr.add_data(url);qr.make(fit=True)
    matrix=qr.get_matrix()
    unit=95/len(matrix)
    rect(w/2-47.5,65,95,95,'#ffffff')
    for j,row in enumerate(matrix):
        for i,bit in enumerate(row):
            if bit:rect(w/2-47.5+i*unit,160-(j+1)*unit,unit+.05,unit+.05,green)
    qr.make_image(fill_color=green,back_color='white').save(root/'QR-biblioteca.png')
    text('Inquadra per aprire la biblioteca',54,'Book',10)
    text(url,37,'Helvetica',8)
    c.linkURL(url,(32,31,w-32,164),relative=0)
else:
    text('Il sapere di oggi,',116,'Italic',16)
    text('da condividere domani.',95,'Italic',16)
    text('PROVA DI STAMPA  /  IN ATTESA DEL LINK',47,'Helvetica',7.4)
c.save()
pdf=pymupdf.open(file)
assert len(pdf)==1 and gift.splitlines()[0] in pdf[0].get_text()
pdf[0].get_pixmap(matrix=pymupdf.Matrix(1.5,1.5)).save(tmp/'review.png')
if url:
    pix=pdf[0].get_pixmap(matrix=pymupdf.Matrix(4,4))
    scan=zxingcpp.read_barcode(Image.frombytes('RGB',(pix.width,pix.height),pix.samples))
    assert scan and scan.text==url and zxingcpp.read_barcode(Image.open(root/'QR-biblioteca.png')).text==url
    print('URL e QR del PDF e del PNG verificati',url)
print(file)
