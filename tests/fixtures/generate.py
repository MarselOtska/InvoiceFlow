from reportlab.pdfgen.canvas import Canvas
from pathlib import Path
p=Canvas(str(Path(__file__).with_name('INV-042.pdf')),pagesize=(400,480),invariant=True)
p.setFillColorRGB(.078,.169,.278)
def line(y,l,r='',size=12):
 p.setFont('Helvetica-Bold',size)
 p.drawString(30,y,l)
 p.drawRightString(370,y,r)
line(425,'Folio Press','INV-042',19)
line(380,'INVOICE','14 MAY 2026')
line(315,'Bill to','Studio North')
line(248,'Print services','EUR 100.00')
line(210,'VAT (19%)','EUR 19.00')
p.line(30,184,370,184)
line(145,'Total due','EUR 119.00',18)
line(32,'FICTIONAL DOCUMENT   /   INVOICEFLOW DEMO',size=9)
p.save()
