from PIL import Image,ImageDraw
import math
S=2048;i=Image.new('RGBA',(S,S),(0,0,0,0));d=ImageDraw.Draw(i)
d.rounded_rectangle((200,200,1848,1848),370,fill=(26,40,46,255))
cols=['#ff7a59','#f5b94a','#9fd06b','#4cc9a7','#56b8e6'];hs=[420,860,1160,700,320]
for k,(c,h) in enumerate(zip(cols,hs)):
    x=424+k*250;d.rounded_rectangle((x,1024-h/2,x+200,1024+h/2),70,fill=c)
i=i.resize((1024,1024),Image.LANCZOS);i.save('icon.png');i.save('icon.icns')
