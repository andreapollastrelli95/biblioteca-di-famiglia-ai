from PIL import Image,ImageDraw
im=Image.new('RGB',(1024,1024),'#103529')
d=ImageDraw.Draw(im)
gold='#e6c382'
d.ellipse((118,118,906,906),outline=gold,width=8)
d.ellipse((141,141,883,883),outline=gold,width=2)
for sign in [1,-1]:
 def line(coords,width):d.line([(512+sign*x,y) for x,y in coords],fill=gold,width=width,joint='curve')
 line([(0,720),(54,684),(132,660),(238,664),(238,399),(152,397),(73,425),(0,477),(0,720)],17)
 line([(0,726),(98,701),(210,704),(283,723),(283,450)],12)
 line([(45,453),(112,360)],7)
 line([(90,467),(176,425)],6)
d.polygon([(512,218),(535,305),(599,329),(535,353),(512,430),(489,353),(425,329),(489,305)],fill=gold)
for n in [180,192,512]:im.resize((n,n),Image.Resampling.LANCZOS).save('public/icon-'+str(n)+'.png')
