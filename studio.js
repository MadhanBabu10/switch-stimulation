/* Coordinates follow the clear vessel walls in the 1672 × 941 factory view. */
const glassTanks=[
 {x:264,rx:114,top:482,bottom:642,ry:17},
 {x:769,rx:109,top:501,bottom:670,ry:17},
 {x:1262,rx:111,top:481,bottom:641,ry:17},
 {x:581,rx:119,top:229,bottom:372,ry:10},
 {x:1045,rx:115,top:229,bottom:372,ry:10}
];
function svgNode(tag,attrs,parent) {
 const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
 for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);
 parent.append(node);return node;
}
const defs=svgNode('defs',{},overlay);
const fills=glassTanks.map((g,i)=>{
 const gradient=svgNode('linearGradient',{id:'liquid-'+i},defs);
 for(const [offset,opacity] of [[0,.76],[.08,.4],[.18,.23],[.43,.65],[.84,.72],[.96,.3],[1,.76]]){
   svgNode('stop',{offset,'stop-color':liquid[i],'stop-opacity':opacity},gradient);
 }
 const body=svgNode('path',{class:'fluid',fill:'url(#liquid-'+i+')'},overlay);
 body.style.fill='url(#liquid-'+i+')';
 const surface=svgNode('ellipse',{cx:g.x,rx:g.rx,ry:g.ry,fill:liquid[i],opacity:.72,stroke:'#daffff','stroke-width':1.5},overlay);
 return {body,surface};
});
// Preserve opaque motors, actuators and meters in front of the pipe contents.
const mask=svgNode('mask',{id:'bores',maskUnits:'userSpaceOnUse',x:0,y:0,width:1672,height:941},defs);
svgNode('rect',{width:1672,height:941,fill:'white'},mask);
for(const [x,y,w,h] of [[382,605,73,61],[486,604,43,51],[555,601,37,48],[942,601,42,48],[1008,604,40,46],[1081,601,80,58],[1408,732,167,82],[1423,307,60,60],[567,149,38,40],[1026,149,37,41]]){
 svgNode('rect',{x,y,width:w,height:h,fill:'black'},mask);
}
const cores=photoRoutes.map((path,i)=>{
 const core=svgNode('path',{class:'core',d:path.getAttribute('d'),mask:'url(#bores)'},overlay);
 const color=i===0?'#34bbf3':i===1?'#f2ae45':'#2ed6bb';
 core.style.stroke=color;path.style.stroke='#e6ffff';path.classList.add('stream');path.setAttribute('mask','url(#bores)');overlay.append(path);
 return core;
});
const spray=document.createElement('canvas');
spray.className='inflowLayer';spray.width=1672;spray.height=941;
spray.setAttribute('aria-hidden','true');$('picture').insertBefore(spray,$('photoLabels'));
const sprayContext=spray.getContext('2d');
let hadInflow=false;
function drawFactoryInflow(now){
 const active=sim.flow.findIndex(rate=>rate>0);
 sprayContext.clearRect(0,0,spray.width,spray.height);
 [[422,635],[1119,635],[1504,777]].forEach(([x,y],i)=>equipmentBadge(sprayContext,x,y,1.55,true,i,sim));
 [[572,583],[965,583],[626,142],[1085,142]].forEach(([x,y],i)=>equipmentBadge(sprayContext,x,y,1.55,false,i,sim));
 hadInflow=active>=0;
 if(!hadInflow)return;
 const tank=active===2?sim.dest:1;
 const g=glassTanks[tank],fraction=sim.level[tank]/sim.capacity[tank];
 const impact=g.bottom-(g.bottom-g.top)*fraction;
 const x=active===0?704:active===1?829:tank===3?586:1045;
 drawFallingLiquid(sprayContext,x,g.top,impact,active===2?6.5:5.3,liquid[[0,2,1][active]],now/1000,.23);
}
const inspection=document.createElement('section');
inspection.className='assetInspection';inspection.hidden=true;
inspection.innerHTML='<div><small>Flow instrument</small><button aria-label="Close equipment details">×</button></div><strong></strong><p></p>';
$('picture').append(inspection);
let inspectedMeter=-1;
inspection.querySelector('button').onclick=()=>{inspection.hidden=true;inspectedMeter=-1};
function inspectMeter(i){
 inspectedMeter=i;inspection.hidden=false;
 inspection.querySelector('strong').textContent=pumpNames[i];
 inspection.querySelector('p').textContent='FM'+(i+1)+'  ·  '+format(sim.flow[i])+' L/min  ·  '+format(sim.total[i])+' L transferred';
}
const frontMeters=[];
for(const [name,x,y] of [['DM Water Transfer Pump',25,74],['FM1',30,68],['FM2',61.5,68],['Coolant Transfer Pump',67,74],['Discharge Pump',89,89],['Flow Meter 3',91,36]]){
 const tag=document.createElement('button');tag.className='instrumentTag';tag.textContent=name;tag.style.left=x+'%';tag.style.top=y+'%';$('photoLabels').append(tag);
 const meter=({'FM1':0,'FM2':1,'Flow Meter 3':2})[name]??pumpNames.indexOf(name);
 if(!name.includes('Pump')){frontMeters[meter]=tag;tag.classList.add('meterReadout')}
 tag.onclick=()=>inspectMeter(meter);tag.title='Inspect '+name;
}
function updateStudio(){
 frontMeters.forEach((tag,i)=>tag.textContent='FM'+(i+1)+' · '+format(sim.flow[i])+' L/min\n'+format(sim.total[i])+' L sent');
 if(inspectedMeter>=0)inspectMeter(inspectedMeter);
 glassTanks.forEach(({x,rx,top,bottom,ry},i)=>{
   const ratio=Math.max(0,Math.min(1,sim.level[i]/sim.capacity[i])),y=bottom-(bottom-top)*ratio;
   const {body,surface}=fills[i];
   body.style.display=surface.style.display=ratio>0?'':'none';
   body.setAttribute('d',`M ${x-rx} ${y} A ${rx} ${ry} 0 0 1 ${x+rx} ${y} V ${bottom} A ${rx} ${ry} 0 0 1 ${x-rx} ${bottom} Z`);
   surface.setAttribute('cy',y);
 });
 cores.forEach((core,i)=>core.style.display=photoRoutes[i].style.display);
 $('quick').textContent=sim.phase==='Ready'?'Start batch':['Complete','Blocked'].includes(sim.phase)?'Reset batch':sim.paused?'Resume':'Pause';
 $('summary').textContent=sim.paused?'Paused':sim.phase;
}
$('quick').onclick=()=>{
 if(sim.phase==='Ready')$('settings').requestSubmit();
 else if(['Complete','Blocked'].includes(sim.phase))$('reset').click();
 else $('pause').click();
 if(sim.mode==='Manual' && !$('controlPanel').open)$('controlPanel').showModal();
};
$('options').onclick=()=>$('controlPanel').showModal();
$('instruments').onclick=()=>$('instrumentPanel').showModal();
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>$(b.dataset.close).close());
$('full').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{$('full').textContent='Use browser full screen (F11)'}
};
document.addEventListener('fullscreenchange',()=>$('full').textContent=document.fullscreenElement?'Exit full screen':'Full screen');
updateStudio();
