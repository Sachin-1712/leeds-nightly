# fine material names -> material in the page, colour (sRGB hex), roughness, metalness. Everything opaque that is not paint is ONE material with these per vertex.
M={'trim':('solid',0x26282c,.50,0),'gloss':('solid',0x050506,.07,0),'dark':('solid',0x060607,.85,0),'black':('solid',0x050505,.9,0),'rubber':('solid',0x0b0b0c,.75,0),'well':('solid',0x070707,.95,0),'seam':('solid',0x030303,.9,0),
'chrome':('solid',0xb9bdc4,.12,1),'proj':('solid',0x39414b,.04,.3),'lampin':('solid',0x111215,.28,.3),'exh':('solid',0x2a2826,.30,1),'badge':('solid',0xa98640,.25,1),'mirror':('solid',0x3d434a,.03,1),'glassy':('solid',0x5d646b,.03,1),'bezel':('solid',0x16181b,.16,.4),'letter':('solid',0x7d8187,.34,.6),'knob':('solid',0x44474c,.34,.9),'rimtrim':('solid',0x3a3c40,.35,.9),'reflector':('solid',0x8c0a0c,.15,0),
'tyre':('solid',0x111112,.80,0),'groove':('solid',0x040404,.95,0),'rim':('solid',0x2b2d31,.36,.45),'disc':('solid',0x97989b,.34,1),'cal':('solid',0xa80c10,.30,0),'red_ano':('solid',0x8a1014,.28,.8),
# interior
'leather':('solid',0x141416,.55,0),'leather2':('solid',0x1a1a1c,.62,0),'suede':('solid',0x121214,.95,0),'fabric':('solid',0x232427,.92,0),'stitch':('solid',0x9ea1a6,.7,0),'carbon':('solid',0x0e0f11,.22,.1),'alu':('solid',0x8d9096,.32,1),'head_l':('solid',0x36373c,.95,0),'carpet':('solid',0x0c0c0d,1,0),'plastic':('solid',0x101113,.6,0),'belt':('solid',0x15151a,.7,0),'whitet':('solid',0xd4d4d4,.4,0),'seamt':('solid',0x050505,.3,0),'white':('solid',0xd4d4d4,.4,0),'red':('solid',0x9a1015,.4,0)}
# lights: index into the uniform array in porsche.js
L=['head','drl','tail','tail2','brake','revl','ind_l','ind_r','amb','key','lens_r'];LI={n:i for i,n in enumerate(L)}
ATLAS=('decal','decal2','plate');KEEP=('paint','glass','glass_t','lens','screen')
