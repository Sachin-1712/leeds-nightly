# colour, and packed normal (rg) + gloss (b), for every avatar. python tools/life/skins.py ids...
import sys,numpy as np
from PIL import Image
K=dict(M03='m004',M05='m007',M07='m009',M10='m013',M12='m023',M18='m024',F04='f004',F07='f007',F09='f009',F14='f017',F20='f014',F21='f015',F05='f005',F08='f008',F15='f018',M13='m010',M21='m112',M22='m015',M02='m003',M23='m018')
import os
for i in sys.argv[1:]:
    p='shots/life/'+K[i]+'_'
    for k,s in(('body',1024),('head',1024)):
        Image.open(p+k+'_color.tga').convert('RGB').resize((s,s),Image.LANCZOS).save(f'assets/life/{i}_{k}.webp',quality=84,method=5)
        q=512 if k=='body' else s;n=Image.open(p+k+'_normal.tga').convert('RGB').resize((q,q),Image.LANCZOS);g=Image.open(p+k+'_specular.tga').convert('L').resize((q,q),Image.LANCZOS);r,gr,_=n.split()
        Image.merge('RGB',(r,gr,g)).save(f'assets/life/{i}_{k}N.webp',quality=82,method=5)
    if os.path.exists(p+'opacity_color.tga'):
        im=Image.open(p+'opacity_color.tga').convert('RGBA').resize((512,512),Image.LANCZOS);im.save(f'assets/life/{i}_hair.webp',quality=84,method=5,exact=True)
    print(i,[round(os.path.getsize(f'assets/life/{i}_{k}.webp')/1024) for k in('body','head','bodyN','headN')])
