import html
L=[("Propietario","WhatsApp"),("TopKey","Toki + agentes"),("Inmobiliaria","postventa"),("Constructora","o contratista")]
LT=[20,140,260,380]; LH=110
X=[150+112*i for i in range(9)]; W=100; H=64
steps=[(0,"1","Escribe y","manda foto"),(1,"2","Lo reconoce","por teléfono"),(1,"3","Plano del depto:","¿qué falla?"),(1,"4","Garantía 10/5/3","+ mantención"),(0,"5","Elige","horario"),(2,"6","Aprueba","en 1 clic"),(3,"7","Visita","y repara"),(0,"8","Confirma","y evalúa"),(2,"9","Informe de cierre","y cobro")]
lab={4:"caso listo",5:"orden de trabajo",6:"visita hecha",7:"nota"}
NAR="#FD884C";NAVY="#0B1F3A";AZ="#2356B2"
o=[]
o.append('<svg viewBox="0 0 1170 640" role="img" aria-label="Recorrido de un reclamo: el propietario escribe por WhatsApp, TopKey identifica, muestra el plano, revisa garantía y mantención, ofrece horarios, la inmobiliaria aprueba, el contratista repara, el propietario evalúa y la inmobiliaria recibe el informe y cobra." xmlns="http://www.w3.org/2000/svg" font-family="Helvetica, Arial, sans-serif">')
o.append(f'<defs><marker id="a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="{NAVY}"/></marker><marker id="b" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="{NAR}"/></marker></defs>')
for i,(n,s) in enumerate(L):
    y=LT[i]; fill=["#fff4ec","#eef3fb","#f4f6fa","#f4f6fa"][i]
    o.append(f'<rect x="0" y="{y}" width="1170" height="{LH-8}" rx="20" fill="{fill}"/>')
    o.append(f'<text x="22" y="{y+46}" font-size="15" font-weight="800" fill="{NAVY}">{n}</text><text x="22" y="{y+66}" font-size="12" fill="#64748b">{s}</text>')
cen=[]
for i,(ln,num,a,b) in enumerate(steps):
    x=X[i]; y=LT[ln]+(LH-8-H)//2; cen.append((x,y))
    stroke=NAR if ln==1 else NAVY
    o.append(f'<rect x="{x}" y="{y}" width="{W}" height="{H}" rx="16" fill="#fff" stroke="{stroke}" stroke-width="1.5"/>')
    o.append(f'<circle cx="{x+14}" cy="{y+14}" r="10" fill="{stroke}"/><text x="{x+14}" y="{y+18}" font-size="11" font-weight="800" text-anchor="middle" fill="{"#0B1F3A" if ln==1 else "#fff"}">{num}</text>')
    o.append(f'<text x="{x+W/2}" y="{y+36}" font-size="11.5" font-weight="700" text-anchor="middle" fill="{NAVY}">{html.escape(a)}</text><text x="{x+W/2}" y="{y+51}" font-size="11.5" text-anchor="middle" fill="#334155">{html.escape(b)}</text>')
for i in range(8):
    (x1,y1),(x2,y2)=cen[i],cen[i+1]
    sx=x1+W; sy=y1+H/2; ex=x2; ey=y2+H/2; mx=sx+6
    o.append(f'<path d="M{sx} {sy} H{mx} V{ey} H{ex-2}" fill="none" stroke="{NAVY}" stroke-width="1.5" marker-end="url(#a)"/>')
    if i in lab:
        ly=(sy+ey)/2; o.append(f'<text x="{mx+4}" y="{ly}" font-size="10.5" fill="#475569">{lab[i]}</text>')
# franjas abajo
y=505
o.append(f'<rect x="0" y="{y}" width="1170" height="56" rx="20" fill="{NAR}"/>')
o.append(f'<text x="22" y="{y+24}" font-size="14" font-weight="800" fill="{NAVY}">Siempre, entre reclamos</text><text x="22" y="{y+42}" font-size="12" fill="{NAVY}">Toki avisa las mantenciones → el propietario registra con foto → ficha «Mi depto al día» (garantías, mantenciones, historial). Alimenta el paso 4.</text>')
o.append(f'<path d="M536 {y} V{LT[1]+(LH-8-H)//2+H+2}" stroke="{NAR}" stroke-width="2" stroke-dasharray="5 4" fill="none" marker-end="url(#b)"/>')
y=572
o.append(f'<rect x="0" y="{y}" width="1170" height="56" rx="20" fill="{AZ}"/>')
o.append(f'<text x="22" y="{y+24}" font-size="14" font-weight="800" fill="#fff">Antes de todo: onboarding de la inmobiliaria</text><text x="22" y="{y+42}" font-size="12" fill="#D3DAE6">Proyecto y planos DXF → ficha por depto · propietarios · contratistas por partida · garantías, reglas y mantenciones · canales.</text>')
o.append('</svg>')
open('flujo.svg','w').write('\n'.join(o))
