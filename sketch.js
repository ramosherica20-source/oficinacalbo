// Croqui local, compartilhado com o backup JSON de cada projeto.
const renderBeforeSketch = render;
let sketchMode = 'pen';
render = function () {
  if (tab !== 'croqui') return renderBeforeSketch();
  const p = project();
  if (!p) return showHome();
  $('#pageTitle').textContent = p.name || 'Novo projeto';
  $('#subtitle').textContent = p.environment || 'Ambiente sem nome';
  $('#tabs').innerHTML = [['dados','Cliente'],['medidas','Medições'],['planta','Planta 2D'],['modulos','Módulos'],['visao3d','Visão 3D'],['croqui','Croqui'],['pecas','Peças'],['materiais','Materiais'],['resumo','Orçamento']]
    .map(([id,name]) => `<button data-tab="${id}" class="${tab===id?'active':''}">${name}</button>`).join('');
  $('#panel').innerHTML = renderSketch(p);
  bindSketch(p);
};
function sketch(p) {
  if (!p.sketch) p.sketch = { items: [] };
  return p.sketch;
}
function renderSketch(p) {
  return `<section class="card"><h2>Croqui com dedo ou caneta</h2><p class="plan-help">Desenhe livremente. Segure o dedo ou a caneta por meio segundo antes de continuar para transformar o traço em linha reta. Use Retângulo para criar um módulo com portas iguais.</p>
    <div class="plan-tools no-print" id="sketchTools">
      ${[['pen','Lápis'],['line','Linha'],['rect','Retângulo'],['text','Texto']].map(([m,n])=>`<button class="btn ${sketchMode===m?'':'secondary'}" type="button" data-sketch-mode="${m}">${n}</button>`).join('')}
      <button type="button" class="btn secondary" id="sketchUndo">Desfazer</button>
      <button type="button" class="btn secondary" id="sketchExport">Salvar imagem</button>
    </div>
    <div class="grid" style="margin-top:15px"><div>
      <canvas id="sketchCanvas" width="1000" height="700" aria-label="Área de desenho do croqui" style="width:100%;height:auto;display:block;background:#f6f5f0;border-radius:12px;touch-action:none;border:1px solid #708057"></canvas>
      <p class="hint">O croqui fica no backup do projeto. O desenho é uma anotação visual e pode ser feito sem medidas exatas.</p>
    </div><form id="sketchSettings" class="card" style="margin:0">
      <h3>Dados do móvel desenhado</h3>
      ${field('sketchLabel','Nome do móvel','Balcão','text','required')}
      <div class="fields">${field('sketchWidth','Largura real (mm)',1800,'number','min="100" required')}${field('sketchDoors','Portas iguais',3,'number','min="1" max="20" required')}${field('sketchThickness','Espessura do MDF (mm)',18,'number','min="1" max="50" required')}${field('sketchGap','Folga entre portas (mm)',3,'number','min="0" max="20" required')}</div>
      <p class="hint">Ao desenhar um retângulo, o app divide a frente no número de portas escolhido. A largura visual por porta é (largura total − folgas) ÷ portas. A espessura de 18 mm fica registrada para o futuro detalhamento das peças; ainda não define recobrimento, dobradiças ou lista de corte.</p>
      <button class="btn secondary" type="submit">Aplicar ao último retângulo</button>
    </form></div></section>`;
}
function bindSketch(p) {
  const data = sketch(p), canvas = $('#sketchCanvas'), ctx = canvas.getContext('2d');
  let active = null, hold = null, lastRect = [...data.items].reverse().find(x => x.type === 'rect');
  const point = e => { const r = canvas.getBoundingClientRect(); return { x: Math.round((e.clientX-r.left)*1000/r.width), y: Math.round((e.clientY-r.top)*700/r.height) }; };
  const config = () => ({label:$('#sketchLabel').value.trim()||'Móvel',width:num($('#sketchWidth').value),doors:num($('#sketchDoors').value),thickness:num($('#sketchThickness').value),gap:num($('#sketchGap').value)});
  function paint(item) {
    ctx.strokeStyle='#27333a';ctx.fillStyle='#27333a';ctx.lineWidth=3;ctx.lineCap='round';ctx.lineJoin='round';
    if(item.type==='text'){ctx.font='24px system-ui';ctx.fillText(item.text,item.x,item.y);return}
    let a=item.points[0], b=item.points[item.points.length-1];if(!a||!b)return;
    if(item.type==='rect'){
      let x=Math.min(a.x,b.x),y=Math.min(a.y,b.y),w=Math.abs(a.x-b.x),h=Math.abs(a.y-b.y);
      ctx.strokeRect(x,y,w,h);
      const doors=Math.max(1,num(item.doors));for(let i=1;i<doors;i++){let dx=x+i*w/doors;ctx.beginPath();ctx.moveTo(dx,y);ctx.lineTo(dx,y+h);ctx.stroke()}
      ctx.font='20px system-ui';ctx.fillText(`${item.label||'Móvel'} · ${item.width||'?'} mm · ${doors} portas · MDF ${item.thickness||18} mm`,x,Math.max(24,y-10));
      return;
    }
    ctx.beginPath();ctx.moveTo(a.x,a.y);
    if(item.type==='line'||item.straight)ctx.lineTo(b.x,b.y);else for(const pt of item.points.slice(1))ctx.lineTo(pt.x,pt.y);
    ctx.stroke();
  }
  function draw() {ctx.clearRect(0,0,1000,700);ctx.fillStyle='#f6f5f0';ctx.fillRect(0,0,1000,700);data.items.forEach(paint);if(active)paint(active)}
  canvas.onpointerdown = e => {
    e.preventDefault();const pt=point(e);
    if(sketchMode==='text'){
      let value=$('#sketchLabel').value.trim();if(!value)value=prompt('Texto do croqui:')||'';
      if(value){data.items.push({type:'text',text:value,...pt});save();draw()}return;
    }
    active={type:sketchMode,points:[pt,pt],straight:false};canvas.setPointerCapture(e.pointerId);
    if(sketchMode==='pen')hold=setTimeout(()=>{if(active){active.straight=true;draw()}},550);
  };
  canvas.onpointermove=e=>{if(!active)return;e.preventDefault();const pt=point(e);if(active.type==='pen'&&!active.straight)active.points.push(pt);else active.points[active.points.length-1]=pt;draw()};
  const finish=e=>{if(!active)return;clearTimeout(hold);let end=point(e);active.points.push(end);if(active.type==='rect'){Object.assign(active,config());lastRect=active}let a=active.points[0];if(Math.hypot(end.x-a.x,end.y-a.y)>5){data.items.push(active);save()}active=null;draw()};
  canvas.onpointerup=finish;canvas.onpointercancel=finish;
  $('#sketchTools').onclick=e=>{const b=e.target.closest('[data-sketch-mode]');if(b){sketchMode=b.dataset.sketchMode;render()}};
  $('#sketchUndo').onclick=()=>{data.items.pop();lastRect=[...data.items].reverse().find(x=>x.type==='rect');save();draw()};
  $('#sketchSettings').onsubmit=e=>{e.preventDefault();if(!lastRect){alert('Desenhe primeiro um retângulo para aplicar as portas.');return}Object.assign(lastRect,config());save();draw()};
  $('#sketchExport').onclick=()=>{const a=document.createElement('a');a.download='calbo-croqui.png';a.href=canvas.toDataURL('image/png');a.click()};
  draw();
}
