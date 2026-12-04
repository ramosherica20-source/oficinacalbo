// Visualização esquemática 3D dos módulos posicionados na planta.
const renderBefore3D = render;
let view3D = { yaw: -0.65, pitch: 0.65, zoom: 1, open: false, selected: null };
render = function () {
  if (tab !== 'visao3d') return renderBefore3D();
  const p = project();
  if (!p) return showHome();
  $('#pageTitle').textContent = p.name || 'Novo projeto';
  $('#subtitle').textContent = p.environment || 'Ambiente sem nome';
  $('#tabs').innerHTML = [['dados','Cliente'],['medidas','Medições'],['planta','Planta 2D'],['modulos','Módulos'],['visao3d','Visão 3D'],['croqui','Croqui'],['pecas','Peças'],['materiais','Materiais'],['resumo','Orçamento']]
    .map(([id,name])=>`<button data-tab="${id}" class="${tab===id?'active':''}">${name}</button>`).join('');
  $('#panel').innerHTML = render3D(p);
  bind3D(p);
};
function render3D(p) {
  const a=plan(p), modules=a.modules||[];
  if(!modules.some(m=>m.id===view3D.selected)) view3D.selected=modules[0]?.id||null;
  const selected=modules.find(m=>m.id===view3D.selected);
  const types=['Balcão inferior','Armário aéreo','Guarda-roupa','Torre','Painel','Estante','Outro'];
  const colors=[['Branco','#e7e5df'],['Freijó claro','#bd9466'],['Nogueira','#795a42'],['Cinza claro','#aaaeb0'],['Grafite','#444b4f'],['Verde oliva','#667656']];
  return `<div class="plan-layout"><section class="card"><div class="row between"><h2>Visão 3D do ambiente</h2><span class="pill">Estudo visual</span></div>
    <canvas id="room3d" width="1000" height="700" aria-label="Prévia 3D do ambiente" style="width:100%;height:auto;display:block;background:#e4e5df;border-radius:14px;touch-action:none"></canvas>
    <p class="plan-help">Arraste com o dedo ou caneta para girar. Use os controles para aproximar. Os móveis seguem a posição e as medidas da Planta 2D.</p>
    <div class="plan-tools no-print"><button class="btn secondary" type="button" id="viewLeft">Girar à esquerda</button><button class="btn secondary" type="button" id="viewRight">Girar à direita</button><button class="btn secondary" type="button" id="viewZoomIn">Aproximar</button><button class="btn secondary" type="button" id="viewZoomOut">Afastar</button><button class="btn secondary" type="button" id="viewDoors">${view3D.open?'Fechar portas':'Abrir portas'}</button><button class="btn secondary" type="button" id="export3d">Salvar imagem</button></div>
    <p class="hint">Prévia esquemática. Portas, prateleiras e cores ajudam a visualizar; os detalhes de fabricação, dobradiças e ferragens ainda precisam ser definidos antes da lista de corte.</p></section>
    <div><section class="card"><h2>Módulos do projeto</h2>${modules.length?modules.map(m=>`<button class="project" type="button" data-view-module="${m.id}"><span><strong>${esc(m.name)}</strong><small>${m.width} × ${m.depth} × ${m.height} mm · ${esc(m.type||'Módulo')}</small></span><span class="pill">${m.id===view3D.selected?'Editando':'Escolher'}</span></button>`).join(''):'<div class="empty">Crie um móvel na Planta 2D para vê-lo aqui.</div>'}<button class="btn ghost" type="button" data-tab="planta" style="margin-top:15px">Abrir Planta 2D</button></section>
    ${selected?`<section class="card"><h2>Opções de ${esc(selected.name)}</h2><form id="module3dForm"><div class="field"><label for="viewType">Tipo de móvel</label><select id="viewType">${options(types,selected.type||'Outro')}</select></div><div class="fields"><div class="field"><label for="viewDoorsCount">Portas iguais</label><input id="viewDoorsCount" type="number" min="0" max="20" step="1" value="${esc(selected.doors??2)}"></div><div class="field"><label for="viewShelves">Prateleiras</label><input id="viewShelves" type="number" min="0" max="12" step="1" value="${esc(selected.shelves??0)}"></div></div><div class="field"><label for="viewColor">Cor do móvel</label><select id="viewColor">${colors.map(([name,hex])=>`<option value="${hex}" ${selected.color===hex?'selected':''}>${name}</option>`).join('')}</select></div><button class="btn">Salvar opções</button></form><p class="hint">Para mudar largura, profundidade, altura ou posição, use a Planta 2D.</p></section>`:''}</div></div>`;
}
function bind3D(p) {
  const a=plan(p), canvas=$('#room3d'),ctx=canvas.getContext('2d');
  const W=1000,H=700,roomW=Math.max(1000,num(a.width)),roomD=Math.max(1000,num(a.depth));
  const base=Math.min(600/Math.hypot(roomW,roomD),230/Math.max(2500,num(a.height)))*view3D.zoom;
  function projection(x,y,z){let dx=x-roomW/2,dy=y-roomD/2,c=Math.cos(view3D.yaw),s=Math.sin(view3D.yaw),rx=c*dx-s*dy,ry=s*dx+c*dy;return [W/2+rx*base,H*.62+(ry*Math.sin(view3D.pitch)-z*Math.cos(view3D.pitch))*base]}
  function polygon(points,fill,stroke='#6e7777',line=1){ctx.beginPath();points.forEach((p,i)=>{let q=projection(...p);i?ctx.lineTo(...q):ctx.moveTo(...q)});ctx.closePath();ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=stroke;ctx.lineWidth=line;ctx.stroke()}
  function shade(hex,factor){let h=(hex||'#bd9466').replace('#','');if(!/^[0-9a-f]{6}$/i.test(h))h='bd9466';let n=[0,2,4].map(i=>Math.max(0,Math.min(255,Math.round(parseInt(h.slice(i,i+2),16)*factor))));return `rgb(${n.join(',')})`}
  function renderBox(m){let x=num(m.x),y=num(m.y),w=num(m.width),d=num(m.depth),h=num(m.height),z0=num(m.z);if(m.z==null&&(m.type||'').includes('aéreo'))z0=Math.max(0,num(a.height)-h-120);
    let A=[x,y,z0],B=[x+w,y,z0],C=[x+w,y+d,z0],D=[x,y+d,z0],E=[x,y,z0+h],F=[x+w,y,z0+h],G=[x+w,y+d,z0+h],I=[x,y+d,z0+h],color=m.color||'#bd9466';
    polygon([A,B,F,E],shade(color,.82));polygon([B,C,G,F],shade(color,.72));polygon([D,C,G,I],shade(color,.92));polygon([E,F,G,I],shade(color,1.12));
    let count=Math.max(0,Math.min(20,num(m.doors??2)));if(count){for(let j=0;j<count;j++){let x1=x+j*w/count,x2=x+(j+1)*w/count,gap=Math.min(8,w/count*.08);if(view3D.open){let hinge=x1+gap,span=(x2-x1-gap*2)*.75,sign=j%2?-1:1;polygon([[hinge,y+d+4,z0+10],[hinge+span*.24,y+d+sign*span,z0+10],[hinge+span*.24,y+d+sign*span,z0+h-10],[hinge,y+d+4,z0+h-10]],shade(color,1.08),'#5d5547',1)}else polygon([[x1+gap,y+d+4,z0+gap],[x2-gap,y+d+4,z0+gap],[x2-gap,y+d+4,z0+h-gap],[x1+gap,y+d+4,z0+h-gap]],shade(color,1.08),'#625f59',1)} }
    let shelves=Math.max(0,Math.min(12,num(m.shelves)));if(shelves&&(!count||view3D.open)){for(let j=1;j<=shelves;j++){let z=z0+h*j/(shelves+1);polygon([[x+15,y+d+6,z],[x+w-15,y+d+6,z],[x+w-15,y+d+6,z+8],[x+15,y+d+6,z+8]],shade(color,.7))}}
    if(m.wardrobe&&view3D.open){let cfg=m.wardrobe,t=Math.max(6,num(cfg.thickness)),bays=cfg.bays||[],usable=Math.max(1,w-t*(bays.length+1)),total=bays.reduce((sum,b)=>sum+Math.max(1,num(b.weight)),0),cursor=x+t;
      polygon([[x+t,y+d+9,z0+h-num(cfg.maleiro)],[x+w-t,y+d+9,z0+h-num(cfg.maleiro)],[x+w-t,y+d+9,z0+h-num(cfg.maleiro)+t],[x+t,y+d+9,z0+h-num(cfg.maleiro)+t]],shade(color,.7));
      bays.forEach((b,i)=>{let bw=i===bays.length-1?x+w-t-cursor:usable*Math.max(1,num(b.weight))/total;if(i>0)polygon([[cursor-t,y+d+10,z0+t],[cursor,y+d+10,z0+t],[cursor,y+d+10,z0+h-t],[cursor-t,y+d+10,z0+h-t]],shade(color,.6));let drawerHeight=Math.min(h*.65,num(b.drawers)*num(b.drawerHeight)),upper=Math.max(t,h-num(cfg.maleiro)-drawerHeight-2*t);for(let j=0;j<num(b.drawers);j++){let lo=z0+t+j*num(b.drawerHeight);polygon([[cursor+5,y+d+12,lo],[cursor+bw-5,y+d+12,lo],[cursor+bw-5,y+d+12,lo+num(b.drawerHeight)-5],[cursor+5,y+d+12,lo+num(b.drawerHeight)-5]],shade(color,1.2),'#687175',1)}for(let j=1;j<=num(b.shelves);j++){let zz=z0+t+drawerHeight+upper*j/(num(b.shelves)+1);polygon([[cursor+4,y+d+12,zz],[cursor+bw-4,y+d+12,zz],[cursor+bw-4,y+d+12,zz+t],[cursor+4,y+d+12,zz+t]],shade(color,.65))}if(num(b.rails)){let zz=z0+h-num(cfg.maleiro)-Math.min(160,upper*.25);polygon([[cursor+15,y+d+15,zz],[cursor+bw-15,y+d+15,zz],[cursor+bw-15,y+d+15,zz+8],[cursor+15,y+d+15,zz+8]],'#849da2')}cursor+=bw+t})}
    if(m.detail){let q=projection(x+w/2,y+d,z0+h*.45);ctx.font='16px system-ui';ctx.textAlign='center';ctx.fillStyle='#33434a';ctx.fillText(m.detail.slice(0,27),q[0],q[1])}
    let label=projection(x+w/2,y+d,z0+h+100);ctx.fillStyle='#263236';ctx.font='bold 19px system-ui';ctx.textAlign='center';ctx.fillText(m.name||'Módulo',label[0],label[1]);
  }
  function draw(){ctx.clearRect(0,0,W,H);ctx.fillStyle='#e4e5df';ctx.fillRect(0,0,W,H);polygon([[0,0,0],[roomW,0,0],[roomW,roomD,0],[0,roomD,0]],'#f5f3ee','#586268',3);const edge=[[0,0,0],[roomW,0,0],[roomW,roomD,0],[0,roomD,0],[0,0,0]];ctx.beginPath();edge.forEach((v,i)=>{let q=projection(...v);i?ctx.lineTo(...q):ctx.moveTo(...q)});ctx.strokeStyle='#536065';ctx.lineWidth=4;ctx.stroke();[0,1,2,3].forEach(i=>{let q=projection(...edge[i]),top=projection(edge[i][0],edge[i][1],num(a.height));ctx.beginPath();ctx.moveTo(...q);ctx.lineTo(...top);ctx.strokeStyle='rgba(80,91,92,.35)';ctx.lineWidth=2;ctx.stroke()});let sorted=[...(a.modules||[])].sort((m,n)=>{let s=Math.sin(view3D.yaw),c=Math.cos(view3D.yaw);return (s*(m.x+m.width/2-roomW/2)+c*(m.y+m.depth/2-roomD/2))-(s*(n.x+n.width/2-roomW/2)+c*(n.y+n.depth/2-roomD/2))});sorted.forEach(renderBox);ctx.fillStyle='#526067';ctx.font='20px system-ui';ctx.textAlign='left';ctx.fillText(`${roomW} × ${roomD} mm · pé-direito ${a.height} mm`,30,45)}
  let start=null;canvas.onpointerdown=e=>{start={x:e.clientX,y:e.clientY,yaw:view3D.yaw};canvas.setPointerCapture(e.pointerId)};canvas.onpointermove=e=>{if(!start)return;view3D.yaw=start.yaw+(e.clientX-start.x)*.008;draw()};canvas.onpointerup=canvas.onpointercancel=()=>start=null;
  $('#viewLeft').onclick=()=>{view3D.yaw-=Math.PI/8;draw()};$('#viewRight').onclick=()=>{view3D.yaw+=Math.PI/8;draw()};$('#viewZoomIn').onclick=()=>{view3D.zoom=Math.min(2.2,view3D.zoom*1.2);draw()};$('#viewZoomOut').onclick=()=>{view3D.zoom=Math.max(.55,view3D.zoom/1.2);draw()};$('#viewDoors').onclick=()=>{view3D.open=!view3D.open;$('#viewDoors').textContent=view3D.open?'Fechar portas':'Abrir portas';draw()};$('#export3d').onclick=()=>{let link=document.createElement('a');link.href=canvas.toDataURL('image/png');link.download='calbo-visao-3d.png';link.click()};
  $('#panel').querySelectorAll('[data-view-module]').forEach(b=>b.onclick=()=>{view3D.selected=b.dataset.viewModule;render()});
  let form=$('#module3dForm');if(form)form.onsubmit=e=>{e.preventDefault();let m=a.modules.find(x=>x.id===view3D.selected);if(!m)return;m.type=$('#viewType').value;m.doors=num($('#viewDoorsCount').value);m.shelves=num($('#viewShelves').value);m.color=$('#viewColor').value;save();render()};draw();
}
