// Foreground animation for the operator's right hand. The tap pose is anchored at the index fingertip.
function renderEyeGesture({pose,progress=0,gait=0,target=null}){
  const canvas=$('eyeGesture');
  canvas.hidden=!pose;
  if(!pose)return;

  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  const dpr=Math.min(window.devicePixelRatio||1,2);
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
    canvas.width=Math.round(w*dpr);
    canvas.height=Math.round(h*dpr);
  }
  const c=canvas.getContext('2d');
  c.setTransform(dpr,0,0,dpr,0,0);
  c.clearRect(0,0,w,h);
  const scale=Math.max(.52,Math.min(w/760,h/510,1.16));

  if(pose==='tap'||pose==='scan'){
    const reach=progress<.5?easeGesture(progress*2):easeGesture((1-progress)/.36);
    const scanning=pose==='scan';
    const restX=Math.min(w+24,target.x+128*scale);
    const restY=h+18;
    const laser=scanning&&progress>=.5&&progress<.68;
    const x=restX+(target.x+(scanning?45*scale:0)-restX)*reach;
    const y=restY+(target.y+(scanning?33*scale:0)-restY)*reach;
    const rotation=-.44+(1-reach)*.32;
    if(laser){
      c.strokeStyle='#ff6464';
      c.shadowBlur=8;
      c.shadowColor='#ff3f41';
      c.lineWidth=2;
      const lensX=x+(12*Math.cos(rotation)+7*Math.sin(rotation))*scale;
      const lensY=y+(12*Math.sin(rotation)-7*Math.cos(rotation))*scale;
      c.beginPath();c.moveTo(lensX,lensY);c.lineTo(target.x,target.y);c.stroke();
      c.shadowBlur=0;
      c.fillStyle='#ff4449';
      c.beginPath();c.arc(target.x,target.y,3,0,Math.PI*2);c.fill();
    }
    drawEyeArm(c,x,y,scale,rotation,pose);
  }else if(pose==='wave'){
    const lift=easeGesture(Math.min(progress/.42,(2.25-progress)/.48));
    const swing=.27*Math.sin((progress-.38)*13)*lift;
    drawEyeArm(c,w*.76,h+(h*.68-h)*lift,scale,swing,'wave');
  }else{
    const swing=Math.sin(gait);
    drawEyeArm(c,w*.87+swing*9,h-23+swing*18,scale*.79,-.47+swing*.1,'walk');
  }
}

function easeGesture(t){
  t=Math.max(0,Math.min(1,t));
  return t*t*(3-2*t);
}

function drawEyeArm(c,x,y,size,rotation,pose){
  const waving=pose==='wave';
  const tapping=pose==='tap';
  const scanning=pose==='scan';
  c.save();
  c.translate(x,y);
  c.rotate(rotation);
  c.scale(size,size);
  c.translate(waving?-45:-23,waving?-116:0);
  const fill=(colour,path)=>{
    c.fillStyle=colour;
    c.beginPath();
    path();
    c.fill();
  };
  const gradient=(x0,x1,stops)=>{
    const g=c.createLinearGradient(x0,0,x1,0);
    for(const [position,colour] of stops)g.addColorStop(position,colour);
    return g;
  };
  const stitch=(x0,y0,x1,y1,colour,width=1.3)=>{
    c.strokeStyle=colour;c.lineWidth=width;c.lineCap='round';
    c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke();
  };

  const skin=gradient(16,89,[[0,'#744a39'],[.44,'#b98261'],[.75,'#a77455'],[1,'#684736']]);
  fill(skin,()=>{
    c.moveTo(26,105);c.quadraticCurveTo(25,148,12,210);
    c.lineTo(95,225);c.quadraticCurveTo(75,158,65,105);c.closePath();
  });
  const shirt=gradient(6,107,[[0,'#3c6195'],[.25,'#81a9d8'],[.52,'#a7c8e9'],[1,'#426b9b']]);
  fill(shirt,()=>{
    c.moveTo(15,177);c.quadraticCurveTo(53,196,85,187);
    c.lineTo(114,440);c.lineTo(-1,440);c.closePath();
  });
  stitch(15,182,85,192,'#376295',3);
  stitch(31,192,20,267,'#add3f54f',4);

  const glove=gradient(7,78,[[0,'#30363b'],[.36,'#777e83'],[.6,'#606970'],[1,'#292f34']]);
  const finger=(baseX,baseY,midX,midY,tipX,tipY,width)=>{
    c.lineCap='round';
    for(const [paint,weight] of [['#262d32',width+2],[glove,width]]){
      c.strokeStyle=paint;c.lineWidth=weight;
      c.beginPath();c.moveTo(baseX,baseY);
      c.quadraticCurveTo(midX,midY,tipX,tipY);c.stroke();
    }
    stitch(tipX-3,tipY+8,tipX+3,tipY+9,'#27323b88');
  };
  if(waving){
    finger(22,67,17,32,13,12,14);
    finger(35,58,35,27,34,7,15);
    finger(50,61,53,31,54,14,14);
    finger(65,71,72,46,73,28,12);
    finger(22,92,13,77,2,64,15);
  }else{
    if(tapping)finger(26,62,25,33,23,8,14);
    else finger(24,66,17,39,22,32,15);
    finger(39,63,43,39,39,43,17);
    finger(56,68,61,48,54,49,16);
    finger(65,79,75,60,65,60,14);
    finger(25,94,6,82,12,65,16);
  }
  fill(glove,()=>{
    c.moveTo(23,55);c.bezierCurveTo(38,49,63,55,72,69);
    c.quadraticCurveTo(80,89,67,111);c.lineTo(67,124);
    c.lineTo(24,124);c.lineTo(22,110);c.quadraticCurveTo(11,87,17,70);c.closePath();
  });
  fill('#8c969b66',()=>{
    c.moveTo(25,62);c.quadraticCurveTo(46,55,65,67);
    c.lineTo(60,82);c.quadraticCurveTo(39,75,23,81);c.closePath();
  });
  stitch(27,95,38,106,'#3b454d',2);
  stitch(54,94,61,105,'#3b454d',2);
  fill('#20292e',()=>c.rect(23,112,46,16));
  stitch(25,114,66,114,'#a36651',2);
  stitch(28,120,64,120,'#6c757a');

  if(scanning){
    fill('#18262d',()=>{
      c.moveTo(11,-9);c.lineTo(59,-9);c.quadraticCurveTo(65,-9,65,-1);
      c.lineTo(60,27);c.lineTo(47,51);c.lineTo(27,48);c.lineTo(28,20);c.lineTo(11,16);c.closePath();
    });
    fill('#576c76',()=>c.rect(12,-9,47,12));
    fill('#a8e5df',()=>c.rect(15,-7,34,4));
    fill('#d95047',()=>c.rect(45,17,7,5));
  }
  c.restore();
}
