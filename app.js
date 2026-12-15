const $=id=>document.getElementById(id);
let sim=new CoolantProcess(), view='Factory', last=performance.now(), lastUI=0;
const plant=new PlantView(document.querySelector('canvas'));
const format=n=>n.toLocaleString('en-US',{maximumFractionDigits:1});
const time=n=>new Date(Math.floor(n)*1000).toISOString().slice(11,19);
const pumpNames=['DM Water Transfer Pump','Coolant Transfer Pump','Discharge Pump'];
const valveNames=['DM water','Coolant','Plant','Depot'];
const stages=['DM water','Coolant','Mix','Deliver','Complete'];
const positions=[[15.8,49],[45.9,51],[75.4,49],[34.6,23],[62.5,23]];
// Trace the visible pipe centre lines in the fixed factory illustration.
const overlay=document.createElementNS('http://www.w3.org/2000/svg','svg');
overlay.setAttribute('viewBox','0 0 1672 941');
overlay.setAttribute('aria-hidden','true');overlay.classList.add('pipeOverlay');
$('picture').insertBefore(overlay,$('photoLabels'));
const photoRoutes=[
 'M326 610 Q328 630 350 630 H600 Q615 630 615 610 V462 Q615 431 646 431 H704 Q720 431 720 456',
 'M1164 630 H944 Q919 630 919 610 V463 Q919 431 895 431 H855 Q837 431 837 456',
 'M767 729 V755 Q767 782 795 782 H1465 Q1432 763 1432 718 V142 Q1432 107 1400 107 H1046',
 'M1046 107 H607 Q586 107 586 130 V186',
 'M1046 107 V186'
].map(d=>{const path=document.createElementNS(overlay.namespaceURI,'path');path.setAttribute('d',d);overlay.append(path);return path});
const tanksUI=tankNames.map((name,i)=>{
 const div=document.createElement('div');div.className='tank';
 div.innerHTML='<strong>'+name+'</strong><span class="value"></span><div class="track"><i></i></div><small></small>';
 div.querySelector('i').style.background=liquid[i];$('inventory').append(div);
 const badge=document.createElement('span');badge.className='photoTag';
 badge.style.left=positions[i][0]+'%';badge.style.top=positions[i][1]+'%';$('photoLabels').append(badge);
 return {value:div.querySelector('.value'),bar:div.querySelector('i'),small:div.querySelector('small'),badge};
});
function chooseView(next){
 view=next; $('pan').hidden=next!=='Factory'; $('picture').hidden=next!=='Factory';$('model').hidden=next!=='Orbit';
 for(const [id,on] of [['factory',next==='Factory'],['orbit',next==='Orbit']]){
   $(id).classList.toggle('selected',on);$(id).setAttribute('aria-pressed',on);
 }
 if(next==='Orbit')plant.draw(sim);
}
$('factory').onclick=()=>chooseView('Factory');$('orbit').onclick=()=>chooseView('Orbit');
$('homeView').onclick=()=>plant.reset();
$('labels').onclick=()=>{plant.labels=!plant.labels;$('labels').textContent=plant.labels?'Hide labels':'Show labels'};
function recipe(){
 const b=Number($('size').value),r=Number($('share').value);
 $('recipe').textContent=b>=10&&b<=2000&&r>=1&&r<=99?format(b*r/100)+' L water + '+format(b*(1-r/100))+' L concentrate':'Enter a valid demo recipe.';
}
$('size').oninput=$('share').oninput=recipe;
$('settings').onsubmit=e=>{
 e.preventDefault();
 try{sim.begin(Number($('size').value),Number($('share').value),Number($('dest').value),$('mode').value);last=performance.now();refresh()}
 catch(err){$('notice').textContent=err.message}
};
$('pause').onclick=()=>{sim.togglePause();last=performance.now();refresh()};
$('reset').onclick=()=>{sim=new CoolantProcess();last=performance.now();refresh()};
$('valve').onclick=()=>{sim.toggleValve();refresh()};$('pump').onclick=()=>{sim.togglePump();refresh()};
let eventKey='';
function refresh(){
 const ready=sim.phase==='Ready',terminal=['Complete','Blocked'].includes(sim.phase);
 const activeMeter=sim.stage===3?2:sim.stage;
 photoRoutes.forEach((path,i)=>{path.style.display=(i<3?sim.flow[i]>0:sim.flow[2]>0&&sim.dest===i)?'':'none'});
 $('clock').textContent=time(sim.elapsed);$('status').textContent=sim.paused?'Paused':sim.phase;
 ['mode','size','share','dest','start'].forEach(id=>$(id).disabled=!ready);
 $('pause').disabled=ready||terminal;$('pause').textContent=sim.paused?'Resume':'Pause';
 $('manual').hidden=sim.mode!=='Manual'||ready||terminal||sim.stage===2;
 if(!$('manual').hidden){
   $('route').textContent=pumpNames[activeMeter]+' · '+valveNames[sim.valveIndex()]+' valve';
   $('valve').textContent=sim.valves[sim.valveIndex()]?'Close valve':'Open valve';
   $('pump').textContent=sim.pump?'Stop pump':'Start pump';
   $('pump').disabled=$('valve').disabled=!sim.manualEnabled();
 }
 $('notice').textContent=ready?'Choose a recipe and destination to begin.':sim.paused?'Batch paused. Levels are held.':sim.phase==='Blocked'?sim.events[0].message+' · Reset to start again.':sim.phase==='Complete'?'Delivered '+format(sim.total[2])+' L to '+tankNames[sim.dest]+'.':sim.stage===2?'Mixing · '+Math.ceil(Math.max(0,20-sim.mixTime))+' simulated seconds remaining.':sim.manualEnabled()&&(!sim.pump||!sim.valves[sim.valveIndex()])?'Manual transfer requires an open route valve and a running pump.':format(sim.total[activeMeter])+' / '+format(sim.targets[activeMeter])+' L · '+sim.phase;
 $('sequence').innerHTML=stages.map((t,i)=>'<span class="step '+(!ready&&sim.stage===i?'on':'')+'">'+(i+1)+' · '+t+'</span>').join('');
 tanksUI.forEach((u,i)=>{
   const pct=100*sim.level[i]/sim.capacity[i];u.value.textContent=format(sim.level[i])+' L';u.bar.style.width=pct+'%';
   u.small.textContent=format(pct)+'% of '+format(sim.capacity[i])+' L'+(pct>=100?' · Full':pct===0?' · Empty':'');
   u.badge.textContent=tankNames[i]+' · '+format(pct)+'%';u.badge.title=tankNames[i]+' · '+format(sim.level[i])+' L';
   const moving=(sim.flow[0]>0 && [0,1].includes(i))||(sim.flow[1]>0&&[2,1].includes(i))||(sim.flow[2]>0&&[1,sim.dest].includes(i));
   u.badge.classList.toggle('active',moving);
 });
 $('meters').innerHTML=pumpNames.map((n,i)=>'<tr><td><b>FM'+(i+1)+'</b> · '+n+'</td><td>'+format(sim.flow[i])+' L/min</td><td>'+format(sim.total[i])+' L</td><td>'+(sim.pump&&!sim.paused&&activeMeter===i?'Running':'Off')+'</td></tr>').join('');
 $('valves').textContent='Auto valves   ·   '+valveNames.map((v,i)=>v+' '+(sim.valves[i]?'open':'closed')).join('   |   ');
 const key=sim.events.length+sim.events[0].message;
 if(key!==eventKey){eventKey=key;$('events').innerHTML=sim.events.map(e=>'<div class="event"><time>'+time(e.time)+'</time><span>'+e.message+'</span></div>').join('')}
 if(typeof updateStudio==='function')updateStudio();
 if(typeof renderTour==='function'&&!$('workflow').hidden)renderTour();
}
function frame(now){
 const elapsed=Math.min((now-last)/1000,.25);last=now;
 if(typeof advanceTour==='function')advanceTour(elapsed);
 const eye=view==='Orbit'&&typeof operatorEye!=='undefined'&&operatorEye;
 let speed=Number($('speed').value);
 // Very small batches still need time for the audience to see the receiving jet.
 if(eye&&tour.step===5&&sim.stage===3&&sim.pump){
   const secondsAtNormalRate=sim.targets[2]*60/sim.rates[2];
   speed=Math.min(speed,secondsAtNormalRate/2.5);
 }
 sim.tick(elapsed*speed);
 advanceEquipment(sim,elapsed);
 if(view==='Orbit'){
   plant.draw(sim,eye?drawOperatorEye(elapsed):null);
 }
 else if(typeof drawFactoryInflow==='function')drawFactoryInflow(now);
 if(now-lastUI>120){refresh();lastUI=now}
 requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange',()=>last=performance.now());
chooseView('Orbit');recipe();refresh();requestAnimationFrame(frame);
