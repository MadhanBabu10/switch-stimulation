// The first person camera follows the existing tour position and station actions.
let operatorEye=false;
let cleanOperatorEye=false;
let eyeWave=null;
let eyeLook=null;
let eyeDrag=null;
const eyeScene=$('eyeScene');
const eyeToggle=$('eyeView');
const eyeAction=$('eyeAct');
const eyeStation=$('eyeStation');
const stationControl=$('eyeControl');
const eyeCleanButton=$('eyeClean');
const eyeWaveButton=$('eyeWave');
const eyeFollowButton=$('eyeFollow');
const eyeLookPad=$('eyeLookPad');
const eyeDirections={
  Left:[-.19,0],
  Up:[0,.14],
  Down:[0,-.14],
  Right:[.19,0]
};
const stationPrompts={
  ready:'Walk to the station',
  walking:'Walking to the station',
  atStation:'Operate the station control',
  acting:'Waiting for contact',
  monitor:'Monitoring the process',
  done:'Batch confirmed',
  stopped:'Reset to run another batch'
};

function setOperatorEye(enabled){
  operatorEye=enabled;
  eyeScene.hidden=!enabled;
  eyeCleanButton.hidden=eyeWaveButton.hidden=eyeFollowButton.hidden=eyeLookPad.hidden=!enabled;
  followOperator();
  if(!enabled){
    eyeWave=null;
    setEyeClean(false);
    renderEyeGesture({});
  }
  plant.canvas.tabIndex=enabled?-1:0;
  eyeToggle.textContent=enabled?'Orbit camera':'Operator eye';
  eyeToggle.setAttribute('aria-pressed',String(enabled));
  $('cameraHint').textContent=enabled?'Drag or use arrows to look around':'Drag to orbit · Scroll to zoom';
  $('labels').hidden=$('homeView').hidden=enabled;
  renderTour();
  plant.draw(sim,enabled?drawOperatorEye(0):null);
}

function followOperator(){
  eyeLook=null;
  eyeDrag=null;
  eyeFollowButton.disabled=true;
}

function turnOperatorEye(yawDelta,pitchDelta){
  if(!eyeLook||eyeLook.tour!==tour){
    const framing=plant.eyeFraming;
    const pan=framing?framing.pan+plant.canvas.clientWidth*(.5-framing.centre)/Math.max(1,framing.focal):0;
    eyeLook={tour,yaw:(framing?.yaw??0)+Math.atan(pan),pitch:framing?.pitch??0};
  }
  const turn=eyeLook.yaw+yawDelta;
  eyeLook.yaw=Math.atan2(Math.sin(turn),Math.cos(turn));
  eyeLook.pitch=Math.max(-.67,Math.min(.67,eyeLook.pitch+pitchDelta));
  eyeFollowButton.disabled=false;
}

eyeFollowButton.onclick=()=>{
  followOperator();
  eyeScene.focus({preventScroll:true});
};
eyeScene.onpointerdown=event=>{
  if(eyeDrag||event.button!==0||event.target.closest('button, input, select, textarea, a'))return;
  eyeDrag={pointer:event.pointerId,x:event.clientX,y:event.clientY,moving:false};
  // Some embedded previews dispatch pointer events without a capturable pointer.
  try{eyeScene.setPointerCapture(event.pointerId)}catch{}
  eyeScene.focus({preventScroll:true});
};
function moveEyeDrag(event){
  if(!eyeDrag||event.pointerId!==eyeDrag.pointer)return;
  const dx=event.clientX-eyeDrag.x,dy=event.clientY-eyeDrag.y;
  if(!eyeDrag.moving&&Math.hypot(dx,dy)<3)return;
  turnOperatorEye(dx*.006,-dy*.006);
  Object.assign(eyeDrag,{x:event.clientX,y:event.clientY,moving:true});
}
function endEyeDrag(event){
  if(eyeDrag?.pointer===event.pointerId)eyeDrag=null;
}
eyeScene.onpointermove=moveEyeDrag;
eyeScene.onlostpointercapture=endEyeDrag;
document.addEventListener('pointermove',event=>{
  if(eyeDrag&&!eyeScene.contains(event.target))moveEyeDrag(event);
});
document.addEventListener('pointerup',endEyeDrag,true);
document.addEventListener('pointercancel',endEyeDrag,true);
function handleEyeKey(event){
  if(event.key==='Home'){
    followOperator();
    event.preventDefault();
    return;
  }
  if(!event.key.startsWith('Arrow'))return;
  const delta=eyeDirections[event.key.slice(5)];
  if(!delta)return;
  event.preventDefault();
  turnOperatorEye(...delta);
}
eyeScene.onkeydown=event=>{if(event.target===eyeScene)handleEyeKey(event)};
eyeLookPad.onkeydown=handleEyeKey;
for(const [direction,delta] of Object.entries(eyeDirections)){
  $('eyeLook'+direction).onclick=()=>turnOperatorEye(...delta);
}

function setEyeClean(enabled){
  cleanOperatorEye=enabled;
  eyeScene.dataset.clean=String(enabled);
  eyeCleanButton.textContent=enabled?'Show controls':'Clean view';
  eyeCleanButton.setAttribute('aria-pressed',String(enabled));
}

function canWave(){
  return !tour.paused&&['ready','monitor','done'].includes(tour.phase);
}

eyeToggle.onclick=()=>{
  if($('workflow').hidden)openTour();
  setOperatorEye(!operatorEye);
};
eyeCleanButton.onclick=()=>setEyeClean(!cleanOperatorEye);
eyeWaveButton.onclick=()=>{
  if(canWave()&&!eyeWave)eyeWave={tour,seconds:0};
};
eyeAction.onclick=stationControl.onclick=()=>startAction();

function drawOperatorEye(dt){
  if(eyeLook&&eyeLook.tour!==tour)followOperator();
  const [,title,type]=actions[tour.step];
  const destination=selectedReceivingTank();
  const {name:stationName}=actionStation(tour.step,destination);
  const moving=tour.phase==='walking';
  const distance=moving?remainingWalk():0;
  const acting=tour.phase==='acting';
  const atControls=!cleanOperatorEye&&(tour.phase==='atStation'||acting);
  const touching=acting&&tour.gesture>=.5;
  const status=tour.paused?'Paused':stationPrompts[tour.phase];
  const needsDestination=tour.step===5&&destination===null;
  const shot=operatorShot(destination,atControls,dt);
  eyeStation.hidden=!atControls;
  eyeScene.dataset.phase=tour.phase;
  eyeScene.dataset.action=type;
  eyeScene.classList.toggle('eyeDepressed',touching&&tour.gesture<.7);
  eyeScene.classList.toggle('eyeContact',touching);

  $('eyeStationName').textContent=stationName.toUpperCase();
  $('eyeStationState').textContent=touching?'ACCEPTED':tour.phase.toUpperCase().replace('ATSTATION','READY');
  $('eyeScreenTitle').textContent=type==='scan'?'WORK ORDER':'MACHINE CONTROL';
  $('eyeScreenValue').textContent=type==='scan'?$('scanCode').value||'—':title;
  $('eyeScreenDetail').textContent=moving
    ?format(distance)+' m to station'
    :tour.step===5&&destination!==null
      ?tankNames[destination]
      :tour.phase==='monitor'?sim.phase:status;
  $('eyeIndicatorText').textContent=touching?'Command accepted':status;
  const controlLabel=type==='scan'?'Scan code':tour.step===6?'Confirm batch':tour.step===5?'Start delivery':'Start';
  $('eyeControlLabel').textContent=touching?(type==='scan'?'Code accepted':'Command accepted'):controlLabel;
  eyeAction.textContent='Walk to '+stationName;
  eyeAction.hidden=tour.phase!=='ready';
  eyeAction.disabled=tour.paused||needsDestination;
  stationControl.disabled=!atControls||tour.phase!=='atStation'||tour.paused;
  $('eyeHudMessage').textContent=needsDestination?'Choose the receiving tank':touching
    ?type==='scan'?'Code scanned':'Screen tapped'
    :moving?'Walking to '+stationName+' · '+format(distance)+' m'
    :shot.watching?'Watching '+tankNames[shot.tankIds.at(-1)]
    :status;

  const meter=shot.meter??[0,0,1,1,2,2,2][tour.step];
  const eyeMeter=$('eyeHudMeter');
  eyeMeter.hidden=tour.step===0;
  eyeMeter.textContent='FM'+(meter+1)+'  '+format(sim.flow[meter])+' L/min  ·  '+format(sim.total[meter])+' L sent';
  updateEyeGesture(dt,acting&&atControls,type,moving);
  shot.clean=cleanOperatorEye;
  shot.look=eyeLook;
  return shot;
}

function updateEyeGesture(dt,touchingScreen,type,moving){
  if(eyeWave&&(eyeWave.tour!==tour||moving||tour.phase==='acting'||tour.phase==='stopped'))eyeWave=null;
  if(eyeWave&&!tour.paused){
    eyeWave.seconds+=dt;
    if(eyeWave.seconds>=2.25)eyeWave=null;
  }
  eyeWaveButton.disabled=!canWave()||Boolean(eyeWave);
  if(touchingScreen){
    const screen=stationControl.getBoundingClientRect();
    const scene=eyeScene.getBoundingClientRect();
    const target={x:screen.left+screen.width*.5-scene.left,y:screen.top+screen.height*.5-scene.top};
    renderEyeGesture({pose:type==='scan'?'scan':'tap',progress:tour.gesture,target});
  }else if(eyeWave){
    renderEyeGesture({pose:'wave',progress:eyeWave.seconds});
  }else{
    renderEyeGesture({pose:moving&&!cleanOperatorEye?'walk':null,gait:tour.gait});
  }
}

function operatorShot(destination,atControls,dt){
  const receivingTank=destination??tour.dest;
  const [receivingX,receivingZ]=tanks[receivingTank];
  const receivingView={
    aimX:receivingX,aimZ:receivingZ,aimY:2.4,
    tankIds:[receivingTank],meter:2,directional:true,fitHeight:4.55
  };
  const processViews={
    1:{aimX:-1.5,aimZ:2.6,tankIds:[0,1],meter:0},
    2:{aimX:1.5,aimZ:2.6,tankIds:[2,1],meter:1},
    3:{aimX:0,aimZ:2.6,tankIds:[1],meter:1}
  };
  const machineViews=[
    {aimX:-3.5,aimZ:2.6,tankIds:[0,1]},
    {aimX:-4.3,aimZ:2.6,tankIds:[0]},
    {aimX:4.1,aimZ:2.6,tankIds:[2]},
    processViews[3],
    {aimX:4,aimZ:2.6,tankIds:[2]},
    {aimX:6.8,aimZ:2.6,tankIds:[2]},
    {aimX:-3.5,aimZ:2.6,tankIds:[0,1]}
  ];
  const processStep=tour.phase==='ready'?tour.step-1:tour.step;
  const processView=['monitor','ready'].includes(tour.phase)&&processViews[processStep];
  let view=processView||machineViews[tour.step];
  let watching=Boolean(processView);
  if(tour.phase==='walking'&&tour.step>=5){
    const next=tour.walkPath[0];
    if(tour.step===5&&tour.walkPath.length===1)view=receivingView;
    else if(next)view={aimX:next.x,aimZ:next.z,tankIds:[],meter:2,directional:true};
  }else if(tour.z===receivingAisleZ&&tour.step>=5){
    view=receivingView;
    watching=tour.phase==='monitor'||tour.phase==='ready';
  }
  return {...view,tour,dt,atControls,watching};
}
