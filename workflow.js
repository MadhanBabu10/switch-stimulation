// The outer aisle connects the front stations to both receiving tanks.
const stations=[[-5.2,'Batch scanner'],[-3.2,'DM water'],[2.9,'Concentrate'],[.4,'Mixer'],[5.6,'Destination'],[7.5,'Discharge']];
const frontAisleZ=6.1;
const receivingAisleZ=-1.25;
const outerAisleX=10.5;
const actions=[
  [0,'Scan the work order','scan'],[1,'Start DM water preparation','press'],
  [2,'Dose coolant concentrate','press'],[3,'Start mixing','press'],
  [4,'Scan the delivery station','scan'],[5,'Start delivery','press'],[0,'Confirm the batch','press']
];
let tour, receipt;
function selectedReceivingTank(){
  const selection=$('destinationChoice').value;
  return selection==='VEHICLE'?4:selection==='PLANT'?3:null;
}
function actionStation(step,dest){
  const [x,name]=stations[actions[step][0]];
  if(step!==5)return {x,z:frontAisleZ,name};
  if(dest===null)return {x,z:frontAisleZ,name:'receiving tank'};
  return {x:tanks[dest][0]+1.55,z:receivingAisleZ,name:tankNames[dest]};
}
function stationRoute(step,dest,z){
  const station=actionStation(step,dest);
  const corner={x:outerAisleX,z:frontAisleZ};
  const entrance={x:outerAisleX,z:receivingAisleZ};
  if(step===5)return [corner,entrance,station];
  if(z===receivingAisleZ)return [entrance,corner,station];
  return [station];
}
function remainingWalk(){
  let x=tour.x,z=tour.z,length=0;
  for(const point of tour.walkPath){
    length+=Math.hypot(point.x-x,point.z-z);
    x=point.x;z=point.z;
  }
  return length;
}
function resetTour(){
  sim=new CoolantProcess();last=performance.now();eventKey='';
  tour={step:0,x:-7.3,z:frontAisleZ,walkPath:[],gait:0,gesture:0,phase:'ready',paused:false,auto:false,batch:'SW-1000-70',volume:1000,share:70,dest:3};
  $('scanCode').value=tour.batch;$('destinationChoice').value='';$('workflowMessage').textContent='';receipt='';
  $('tourSize').value=1000;$('tourShare').value=70;$('tourSpeed').value=$('speed').value;
  refresh();renderTour();
}
function startAction(){
  if(tour.phase==='atStation'&&!tour.paused){tour.phase='acting';tour.gesture=0;renderTour();return}
  if(tour.phase!=='ready'||tour.paused)return;
  if(tour.step===0){
    const match=/^SW-(\d{2,4})-(\d{1,2})$/i.exec($('scanCode').value.trim());
    if(!match||+match[1]<10||+match[1]>2000||+match[2]<1||+match[2]>99){
      tour.auto=false;$('workflowMessage').textContent='Enter a batch such as SW-1000-70.';return;
    }
    tour.batch=match[0].toUpperCase();tour.volume=+match[1];tour.share=+match[2];
    $('tourSize').value=tour.volume;$('tourShare').value=tour.share;
  }
  if(tour.step===5){
    const destination=selectedReceivingTank();
    if(destination===null)return;
    if(sim.capacity[destination]-sim.level[destination]<tour.volume){
      tour.auto=false;$('workflowMessage').textContent='Insufficient free capacity. Choose another destination or reset.';return;
    }
    tour.dest=destination;
  }
  tour.walkPath=stationRoute(tour.step,tour.dest,tour.z);
  tour.phase='walking';tour.walkSpeed=0;tour.gesture=0;$('workflowMessage').textContent='';renderTour();
}
function contact(){
  switch(tour.step){
    case 0: sim.record('Scanned '+tour.batch);break;
    case 1: sim.begin(tour.volume,tour.share,tour.dest,'Operator');sim.activateOperatorStep();break;
    case 2: sim.activateOperatorStep();break;
    case 3: sim.startOperatorMix();break;
    case 4: sim.record('Scanned delivery station');break;
    case 5: sim.dest=tour.dest;sim.record('Delivery to '+tankNames[tour.dest]);sim.activateOperatorStep();break;
    case 6:{
      const record={batch:tour.batch,destination:$('destinationChoice').value,water:sim.total[0],concentrate:sim.total[1],delivered:sim.total[2],date:new Date().toLocaleString()};
      receipt=record.batch+' · '+record.destination+' · '+format(record.water)+' L water + '+format(record.concentrate)+' L concentrate · '+format(record.delivered)+' L delivered';
      try{const history=JSON.parse(localStorage.getItem('switch-batches')||'[]');localStorage.setItem('switch-batches',JSON.stringify([record,...history].slice(0,25)));}
      catch{receipt+=' · Available for this session only';}
    }
  }
}
function advanceTour(dt){
  if(!tour||$('workflow').hidden||tour.paused)return;
  if(tour.phase==='ready'){if(tour.auto&&tour.step!==5)startAction();return}
  if(tour.phase==='walking'){
    const next=tour.walkPath[0];
    const dx=next.x-tour.x,dz=next.z-tour.z;
    const distance=Math.hypot(dx,dz);
    tour.walkSpeed=Math.min(1.48,tour.walkSpeed+dt*3.5,Math.sqrt(7*distance));
    const travel=Math.min(distance,dt*tour.walkSpeed);
    if(distance){
      tour.moveX=dx/distance;tour.moveZ=dz/distance;
      tour.x+=tour.moveX*travel;tour.z+=tour.moveZ*travel;tour.gait+=travel*4.6;
    }
    if(distance<=travel){
      tour.x=next.x;tour.z=next.z;
      tour.walkPath.shift();
      if(tour.walkPath.length)return;
      tour.phase=typeof operatorEye!=='undefined'&&operatorEye&&!tour.auto?'atStation':'acting';
      tour.gesture=0;
    }
  }else if(tour.phase==='acting'){
    const before=tour.gesture;tour.gesture=Math.min(1,tour.gesture+dt/1.3);
    if(before<.5&&tour.gesture>=.5)contact();
    if(tour.gesture===1){
      tour.phase='monitor';
      tour.monitorSeconds=0;
    }
  }else if(tour.phase==='monitor'){
    if(sim.phase==='Blocked'){tour.phase='stopped';return}
    const requiredStage=({1:1,2:2,3:3,5:4})[tour.step];
    if(requiredStage!==undefined&&sim.stage<requiredStage)return;
    // Leave time to look up at the tank even when the batch finishes at high speed.
    if(requiredStage!==undefined&&typeof operatorEye!=='undefined'&&operatorEye){
      tour.monitorSeconds+=dt;
      if(tour.monitorSeconds<1.2)return;
    }
    if(tour.step===6){tour.phase='done';tour.auto=false}
    else{tour.step++;tour.phase='ready';tour.gesture=0}
  }
}
function renderTour(){
  if(!tour||$('workflow').hidden)return;
  const [,title]=actions[tour.step],finished=tour.phase==='done',ended=finished||tour.phase==='stopped';
  const {name:stationName}=actionStation(tour.step,selectedReceivingTank());
  $('workflowNumber').textContent='Step '+[1,2,3,3,4,5,6][tour.step]+' of 6';
  $('workflowTitle').textContent=finished?'Batch confirmed':tour.phase==='stopped'?'Batch stopped':title;
  $('workflowHelp').textContent=tour.paused?'Presentation paused':({ready:tour.step===5?'Choose a tank and walk to its delivery controls':'Ready at the factory',walking:'Walking to '+stationName,atStation:'At '+stationName+' · Use the station control',acting:actions[tour.step][2]==='scan'?'Reading the station code':'Pressing the machine button',monitor:sim.phase,done:'Delivery record',stopped:'Reset to run another demonstration'})[tour.phase];
  $('scanForm').hidden=tour.step!==0||ended;$('scanCode').disabled=tour.phase!=='ready';
  $('tourSize').disabled=$('tourShare').disabled=tour.step!==0||tour.phase!=='ready';
  $('destinationRow').hidden=tour.step!==5||ended;$('destinationChoice').disabled=tour.phase!=='ready'||tour.paused;
  $('workflowDetails').textContent=receipt||tour.batch+' · '+format(tour.volume)+' L';
  const walkFirst=tour.phase==='ready'&&(tour.step===5||(typeof operatorEye!=='undefined'&&operatorEye));
  $('workflowAction').textContent=walkFirst?'Walk to '+stationName:title;
  $('workflowAction').disabled=!['ready','atStation'].includes(tour.phase)||tour.paused||(tour.step===5&&!$('destinationChoice').value);
  $('playTour').disabled=tour.auto||ended||tour.paused;$('workflowPause').textContent=tour.paused?'Resume':'Pause';
  $('workflowPause').disabled=ended;$('workflowStop').disabled=ended;
  $('workflowMeters').textContent=sim.total.map((v,i)=>'FM'+(i+1)+'   '+format(sim.flow[i])+' L/min   ·   '+format(v)+' L sent').join('\n');
}
function openTour(){
  chooseView('Orbit');$('workflow').hidden=false;resetTour();
  for(const id of ['quick','options','factory'])$(id).disabled=true;
}
$('operatorMode').onclick=()=>{if($('workflow').hidden)openTour()};
$('closeWorkflow').onclick=()=>{
  $('workflow').hidden=true;
  if(typeof setOperatorEye==='function')setOperatorEye(false);
  resetTour();for(const id of ['quick','options','factory'])$(id).disabled=false;
};
$('resetTour').onclick=resetTour;
$('reset').onclick=resetTour;
$('operatorMode').textContent='Present factory';
$('workflowAction').onclick=startAction;
$('destinationChoice').onchange=()=>{$('workflowMessage').textContent='';renderTour()};
$('tourShare').oninput=$('tourSize').oninput=()=>{$('scanCode').value='SW-'+$('tourSize').value+'-'+$('tourShare').value};
$('tourSpeed').onchange=()=>{$('speed').value=$('tourSpeed').value};
$('scanForm').onsubmit=e=>{e.preventDefault();startAction()};
$('playTour').onclick=()=>{tour.auto=true;startAction()};
$('workflowPause').onclick=()=>{tour.paused=!tour.paused;sim.paused=tour.paused;sim.flow.fill(0);renderTour()};
$('workflowStop').onclick=()=>{tour.auto=false;tour.paused=false;tour.phase='stopped';sim.paused=false;sim.phase='Blocked';sim.pump=false;sim.valves.fill(false);sim.flow.fill(0);sim.record('Stopped by operator');renderTour()};
