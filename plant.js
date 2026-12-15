const tankNames=['DM Water Tank','Mixing Tank','Coolant Tank','Coolant Machine Tank','Vehicle Tank'];
const tanks=[[-6,2.6],[0,2.6],[6,2.6],[-3.9,-4.5],[3.9,-4.5]];
const liquid=['#47b9e2','#38bab2','#df9a49','#38bab2','#38bab2'];
const pumpPoints=[[-3.2,.44,2.6],[3.2,.44,2.6],[8.8,.44,4.8]];
const meterPoints=[[-3.2,1.5,1.65],[3.2,1.5,1.65],[8.8,2.5,-.3]];
const valvePoints=[[-3.2,2.65,1.65],[3.2,2.65,1.65],[-3.9,4.2,-4.5],[3.9,4.2,-4.5]];
const paths=[
 [[-6,.44,2.6],pumpPoints[0],[-3.2,.44,1.65],[-3.2,3.85,1.65],[-.55,3.85,1.65],[-.55,3.85,2.6],[-.55,3.1,2.6]],
 [[6,.44,2.6],pumpPoints[1],[3.2,.44,1.65],[3.2,3.85,1.65],[.55,3.85,1.65],[.55,3.85,2.6],[.55,3.1,2.6]],
 [[0,.44,2.6],[0,.44,4.8],pumpPoints[2],[8.8,.44,-.3],[8.8,4.7,-.3],[8.8,4.7,-4.5],[3.9,4.7,-4.5]],
 [[3.9,4.7,-4.5],[-3.9,4.7,-4.5],[-3.9,3.25,-4.5]],
 [[3.9,4.7,-4.5],[3.9,3.25,-4.5]]
];
// Each active meter feeds one receiving vessel. The falling jet begins below its lid.
function incomingMeter(state,tank) {
 if(state.paused)return -1;
 if(tank===1 && state.flow[0]>0)return 0;
 if(tank===1 && state.flow[1]>0)return 1;
 if(tank===state.dest && state.flow[2]>0)return 2;
 return -1;
}
function drawFallingLiquid(c,x,top,surface,width,colour,seconds,surfaceTilt){
 const fall=Math.max(0,surface-top);
 c.save();
 if(fall>1){
   const gradient=c.createLinearGradient(x-width,0,x+width,0);
   gradient.addColorStop(0,colour+'70');gradient.addColorStop(.28,'#f5ffffe0');
   gradient.addColorStop(.52,colour+'dc');gradient.addColorStop(.83,colour+'a0');gradient.addColorStop(1,'#dbffffa0');
   c.beginPath();
   for(const side of [-1,1]){
     for(let k=0;k<=12;k++){
       const t=side<0?k/12:1-k/12;
       const radius=width*(1-.32*t+.09*t*Math.sin(t*15-seconds*14));
       const px=x+side*radius+width*.08*t*Math.sin(t*10-seconds*10);
       if(side<0&&k===0)c.moveTo(px,top);else c.lineTo(px,top+fall*t);
     }
   }
   c.closePath();c.fillStyle=gradient;c.fill();
   c.strokeStyle='#efffffbe';c.lineWidth=Math.max(.8,width*.22);
   for(let k=0;k<7;k++){
     const t=((seconds*1.8+k/7)%1)**1.5;
     const px=x+Math.sin(k*8.3)*width*.47;
     c.beginPath();c.moveTo(px,top+fall*t);c.lineTo(px,surface-Math.max(0,fall*(1-t)-width*2));c.stroke();
   }
 }
 for(let k=0;k<3;k++){
   const t=(seconds*.9+k/3)%1,r=width*(1+4.6*t);
   c.beginPath();c.ellipse(x,surface,r,r*surfaceTilt,0,0,Math.PI*2);
   c.strokeStyle='rgba(224,255,255,'+(.8*(1-t))+')';c.lineWidth=Math.max(1,width*.22);c.stroke();
 }
 if(fall>width){
   for(let k=0;k<9;k++){
     const t=(seconds*(1.6+(k%3)*.23)+k*.37)%1,side=k%2?1:-1;
     const px=x+side*width*(.6+t*(1.4+k%4)),py=surface-4*t*(1-t)*Math.min(fall*.32,width*(1.3+k%3));
     c.beginPath();c.ellipse(px,py,width*.15,width*.24,0,0,Math.PI*2);c.fillStyle='rgba(222,255,255,'+(1-t)+')';c.fill();
   }
 }
 c.restore();
}
function motorRunning(state,i){
 return state.pump&&!state.paused&&state.stage===[0,1,3][i];
}
const equipmentMotion={motor:[0,0,0],valve:[0,0,0],state:null};
function advanceEquipment(state,dt){
 if(equipmentMotion.state!==state){
   equipmentMotion.state=state;equipmentMotion.motor.fill(0);equipmentMotion.valve.fill(0);
 }
 equipmentMotion.motor.forEach((angle,i)=>{
   if(motorRunning(state,i))equipmentMotion.motor[i]=(angle+dt*5.5)%(Math.PI*2);
 });
 equipmentMotion.valve.forEach((position,i)=>{
   const delta=Number(state.valves[i])-position;
   equipmentMotion.valve[i]+=Math.sign(delta)*Math.min(Math.abs(delta),dt*4);
 });
}
function equipmentBadge(c,x,y,scale,isPump,i,state,side=1){
 const active=isPump?motorRunning(state,i):state.valves[i];
 const paint=active?'#007348':'#48525d',light=active?'#89ffd0':'#e0e5eb';
 const caption=(isPump?'P':'V')+(i+1)+' '+(isPump?(active?'ON':'OFF'):(active?'OPEN':'CLOSED'));
 c.save();c.translate(x,y);c.scale(scale,scale);
 c.font='bold 11px Segoe UI';const width=c.measureText(caption).width+10;
 const left=side>0?10:-10-width;
 c.fillStyle=paint;c.fillRect(left,-9,width,18);c.fillStyle='white';c.textAlign='left';c.fillText(caption,left+5,4);
 c.beginPath();c.arc(0,0,11,0,Math.PI*2);c.fillStyle='#182832';c.fill();c.strokeStyle=light;c.lineWidth=1.5;c.stroke();
 c.rotate(isPump?equipmentMotion.motor[i]:equipmentMotion.valve[i]*Math.PI/2);
 if(isPump){
   c.fillStyle=light;
   for(let blade=0;blade<3;blade++){
     c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(1,-9,8,-6);c.quadraticCurveTo(8,-1,0,0);c.fill();c.rotate(Math.PI*2/3);
   }
 }else{c.fillStyle=light;c.fillRect(-8,-2,16,4)}
 c.restore();
}
class PlantView {
 constructor(canvas) {
  this.canvas=canvas; this.c=canvas.getContext('2d'); this.labels=true; this.reset();
  let drag=null;
  canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)};
  canvas.onpointermove=e=>{if(drag){this.angle-=(e.clientX-drag[0])*.009;this.pitch=Math.max(.23,Math.min(1.24,this.pitch+(e.clientY-drag[1])*.006));drag=[e.clientX,e.clientY]}};
  canvas.onpointerup=canvas.onpointercancel=()=>drag=null;
  canvas.onwheel=e=>{e.preventDefault();this.zoom=Math.max(.65,Math.min(1.65,this.zoom*Math.exp(-e.deltaY*.001)))};
  canvas.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){this.angle+=e.key==='ArrowLeft'?-.12:.12;e.preventDefault()}};
 }
 reset(){this.angle=-.19;this.pitch=.55;this.zoom=1}
 draw(sim,eye=null) {
  const canvas=this.canvas,c=this.c,w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  const dpr=Math.min(window.devicePixelRatio||1,2);
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}
  c.setTransform(dpr,0,0,dpr,0,0);
  const a=eye?0:this.angle,cs=Math.cos(a),sn=Math.sin(a),p=eye ? .09 : this.pitch,sp=Math.sin(p),cp=Math.cos(p);
  const s=Math.min(w/24,h/13)*this.zoom;
  const eyeTour=eye?.tour;
  const eyeZ=eyeTour?.z??6.1;
  const eyeHeight=1.68+(eyeTour?.phase==='walking'?Math.sin(2*eyeTour.gait)*.026:0);
  const near=.32;
  let focal,pan,centre,yaw=0,pitch=0;
  if(eye){
    const dx=eye.aimX-eyeTour.x,dz=eyeZ-eye.aimZ;
    const aimDistance=Math.max(near,Math.hypot(dx,dz));
    const field=eye.atControls&&!eye.look?Math.min(w*.70,h*.91):Math.min(w*.52,h*.82);
    const fittedField=eye.fitHeight&&!eye.look?Math.min(field,aimDistance*h*.74/eye.fitHeight):field;
    const desired={
      pan:eye.look||eye.directional?0:dx/Math.max(near,dz),
      focal:fittedField,
      centre:eye.atControls&&!eye.look&&w>650 ? .36 : .50,
      yaw:eye.look?.yaw??(eye.directional?Math.atan2(dx,dz):0),
      pitch:eye.look?.pitch??(eye.aimY?Math.atan((eye.aimY-eyeHeight)/aimDistance+h*.08/fittedField):0)
    };
    const previous=this.eyeFraming;
    const smooth=previous?.tour===eyeTour&&!eye.look&&eye.dt>0;
    const blend=smooth?1-Math.exp(-eye.dt*6):1;
    const ease=(key)=>smooth?previous[key]+(desired[key]-previous[key])*blend:desired[key];
    pan=ease('pan');
    focal=ease('focal');
    centre=ease('centre');
    pitch=ease('pitch');
    const turn=desired.yaw-(previous?.yaw??0);
    yaw=smooth?previous.yaw+Math.atan2(Math.sin(turn),Math.cos(turn))*blend:desired.yaw;
    this.eyeFraming={tour:eyeTour,pan,focal,centre,yaw,pitch};
  }else this.eyeFraming=null;
  const eyeCos=Math.cos(yaw),eyeSin=Math.sin(yaw);
  const eyeDepth=([x,,z])=>(x-eyeTour.x)*eyeSin+(eyeZ-z)*eyeCos;
  const worldScale=pt=>eye?focal/Math.max(near,eyeDepth(pt)):s;
  const proj=eye?([x,y,z])=>{
    const scale=worldScale([x,y,z]);
    const right=(x-eyeTour.x)*eyeCos-(eyeZ-z)*eyeSin;
    return [w*centre+right*scale-focal*pan,h*.41-(y-eyeHeight)*scale+focal*Math.tan(pitch)];
  }:([x,y,z])=>[w*.48+s*(x*cs-z*sn),h*.52+s*((x*sn+z*cs)*sp-(y-1.65)*cp)];
  const depth=eye?pt=>-eyeDepth(pt):([x,y,z])=>(x*sn+z*cs)*cp+y*sp;
  const visible=pt=>!eye||eyeDepth(pt)>=near;
  const cutEdge=(u,v,du,dv)=>u.map((n,i)=>n+(v[i]-n)*(near-du)/(dv-du));
  // Clip geometry before projecting so the camera can face any direction from the aisle.
  const clipSegment=(u,v)=>{
    if(!eye)return [u,v];
    const du=eyeDepth(u),dv=eyeDepth(v);
    if(du<near&&dv<near)return null;
    return [du<near?cutEdge(u,v,du,dv):u,dv<near?cutEdge(u,v,du,dv):v];
  };
  const clipPolygon=vertices=>{
    if(!eye)return vertices;
    const clipped=[];
    for(let i=0;i<vertices.length;i++){
      const u=vertices[(i+vertices.length-1)%vertices.length],v=vertices[i];
      const du=eyeDepth(u),dv=eyeDepth(v);
      if((du<near)!==(dv<near))clipped.push(cutEdge(u,v,du,dv));
      if(dv>=near)clipped.push(v);
    }
    return clipped;
  };
  const line=(u,v,color,width)=>{c.beginPath();c.moveTo(...u);c.lineTo(...v);c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.stroke()};
  const worldLine=(u,v,color,width)=>{
    const segment=clipSegment(u,v);
    if(segment)line(proj(segment[0]),proj(segment[1]),color,width);
  };
  const ellipse=(x,y,rx,ry,color)=>{c.beginPath();c.ellipse(x,y,Math.max(.2,rx),Math.max(.2,ry),0,0,Math.PI*2);c.fillStyle=color;c.fill()};
  const grad=c.createLinearGradient(0,0,0,h);
  grad.addColorStop(0,eye?'#dce6e9':'#d6dce0');
  grad.addColorStop(.44,eye?'#c0cbcc':'#cec6ae');
  grad.addColorStop(1,eye?'#818e92':'#9c927b');
  c.fillStyle=grad;c.fillRect(0,0,w,h);
  for(let k=-30;k<=30;k+=2){
    if(!eye||Math.abs(k)<=14)worldLine([eye?-19:-30,0,k],[eye?19:30,0,k],'#ffffff28',1);
    if(!eye||Math.abs(k)<19)worldLine([k,0,eye?-14:-30],[k,0,eye?14:30],'#ffffff28',1);
  }
  const queue=[],labels=[];
  let inHall=Boolean(eye);
  const hall=[];
  const add=(pt,fn)=>inHall?hall.push(fn):queue.push([depth(pt),fn]);
  // Model the assembly hall and buses in plant coordinates so they rotate with the skid.
  const polygon=(vertices,colour)=>{
    const points=clipPolygon(vertices);
    if(points.length<3)return;
    const centre=[0,1,2].map(j=>points.reduce((v,p)=>v+p[j],0)/points.length);
    add(centre,()=>{c.beginPath();points.forEach((p,i)=>{const q=proj(p);if(i)c.lineTo(...q);else c.moveTo(...q)});c.closePath();c.fillStyle=colour;c.fill()});
  };
  const beam=(u,v,colour,width)=>{
    const segment=clipSegment(u,v);
    if(!segment)return;
    const [start,end]=segment;
    const middle=start.map((n,i)=>(n+end[i])/2);
    add(middle,()=>line(proj(start),proj(end),colour,Math.max(1,width*worldScale(middle))));
  };
  const hallPhoto=document.querySelector('#picture img');
  // An orthographic projection maps each rectangular wall panel to a parallelogram.
  const texture=(origin,right,bottom,crop)=>{
    if(!hallPhoto?.naturalWidth||[origin,right,bottom].some(pt=>!visible(pt)))return;
    if(eye&&Math.abs(yaw)>.08)return;
    const centre=right.map((v,i)=>(v+bottom[i])/2);
    add(centre,()=>{
      const start=proj(origin),end=proj(right),base=proj(bottom);
      c.save();c.transform(end[0]-start[0],end[1]-start[1],base[0]-start[0],base[1]-start[1],...start);
      c.drawImage(hallPhoto,...crop,0,0,1,1);c.restore();
    });
  };
  // Leave the near walls cut away as the operator circles the process equipment.
  for(const side of [-1,1]){
    const z=side*14;
    if(eye||z*cs<0){
      const edge=eye?19:22;
      polygon([[-edge,0,z],[edge,0,z],[edge,8,z],[-edge,8,z]],'#a7b6bb');
      for(let x=-edge;x<edge-1;x+=4){
        polygon([[x+.15,3,z],[x+3.85,3,z],[x+3.85,6.6,z],[x+.15,6.6,z]],'#d5e8ec');
        beam([x,0,z],[x,8,z],'#4d6270',.18);
        beam([x,6.8,z],[x+4,7.9,z],'#5a6972',.12);
      }
      beam([-edge,7.9,z],[edge,7.9,z],'#465965',.27);
      beam([-edge,6.8,z],[edge,6.8,z],'#596976',.19);
      texture([22*side,10,z],[-22*side,10,z],[22*side,6.8,z],[0,0,1672,174]);
    }
    const x=side*19;
    if(eye||x*sn<0){
      polygon([[x,0,-14],[x,0,14],[x,8,14],[x,8,-14]],'#a4afb1');
      for(let z=-14;z<14;z+=4){
        polygon([[x,3,z+.2],[x,3,z+3.8],[x,6.6,z+3.8],[x,6.6,z+.2]],'#c6dbe2');
        beam([x,0,z],[x,8,z],'#546774',.16);
      }
      texture([x,10,14*side],[x,10,-14*side],[x,6.8,14*side],[300,0,1200,165]);
    }
  }
  if(eye){
    polygon([[-19,8,-14],[19,8,-14],[19,8,14],[-19,8,14]],'#b8c7cb');
    for(let z=-12;z<=12;z+=4){
      beam([-19,7.7,z],[19,7.7,z],'#566a74',.24);
      for(let x=-12;x<=12;x+=6)beam([x-1.05,7.6,z],[x+1.05,7.6,z],'#e5f8f8',.13);
    }
    hall.forEach(draw=>draw());
    inHall=false;
  }
  for(const [x,z] of [[-10,-8.8],[7,-10.2]]){
    const face=(coords,colour)=>polygon(coords.map(([u,y,v])=>[x+u,y,z+v]),colour);
    for(const side of [-1,1]){
      const v=side*1.05;
      face([[-3.7,.38,v],[3.7,.38,v],[3.7,2.85,v],[-3.7,2.85,v]],side===1?'#67b3d1':'#599ab7');
      for(let k=0;k<6;k++){
        const u=-3.55+k*1.2;
        face([[u,1.45,v*1.01],[u+1.12,1.45,v*1.01],[u+1.12,2.73,v*1.01],[u,2.73,v*1.01]],'#26383f');
      }
      for(const u of [-2.42,2.42]){
        const pt=[x+u,.46,z+v*1.04];
        if(visible(pt))add(pt,()=>{const q=proj(pt),scale=worldScale(pt);ellipse(...q,scale*.43*Math.max(.16,eye?Math.abs(eyeCos):Math.abs(cs)),scale*.44,'#253238');ellipse(...q,scale*.21*Math.max(.16,eye?Math.abs(eyeCos):Math.abs(cs)),scale*.21,'#8e9da2')});
      }
      const sign=[x,1,z+v*1.02];
      if(visible(sign))add(sign,()=>{const q=proj(sign);if(Math.abs(eye?eyeCos:cs)>.45){c.fillStyle='white';c.font='bold '+Math.max(8,worldScale(sign)*.28)+'px Segoe UI';c.textAlign='center';c.fillText('SWITCH',...q)}});
    }
    for(const u of [-3.7,3.7]){
      face([[u,.38,-1.05],[u,.38,1.05],[u,2.85,1.05],[u,2.85,-1.05]],'#77bbd6');
      face([[u*1.001,1.24,-.96],[u*1.001,1.24,.96],[u*1.001,2.69,.96],[u*1.001,2.69,-.96]],'#293d47');
    }
    face([[-3.7,2.85,-1.05],[3.7,2.85,-1.05],[3.7,2.85,1.05],[-3.7,2.85,1.05]],'#a0d7e5');
  }
  const pipe=(u,v,color,r,metal=true)=>{
    const n=Math.max(1,Math.ceil(Math.hypot(...u.map((x,i)=>x-v[i]))/.65));
    for(let i=0;i<n;i++){
      const at=t=>u.map((x,j)=>x+(v[j]-x)*t);
      const segment=clipSegment(at(i/n),at((i+1)/n));
      if(!segment)continue;
      const [start,end]=segment,middle=start.map((val,k)=>(val+end[k])/2);
      const x=proj(start),y=proj(end),width=Math.min(160,r*worldScale(middle));
      add(middle,()=>{
        line(x,y,metal?'#d9faff4d':'#28343a',width+2);
        line(x,y,color,width);
        if(metal)line([x[0],x[1]-width*.2],[y[0],y[1]-width*.2],'#ffffff75',Math.max(1,width*.21));
      });
    }
  };
  for(const x of [-11,11])worldLine([x,.01,-7],[x,.01,6.5],'#d9b858',2);
  for(const z of [-7,6.5])worldLine([-11,.01,z],[11,.01,z],'#d9b858',2);
  for(const x of [-10,-5,0,5,10]){pipe([x,0,-7],[x,1.1,-7],'#e3b64d',.1,false)}
  pipe([-10,1.1,-7],[10,1.1,-7],'#dfae39',.11,false);
  tanks.forEach(([x,z],i)=>{
    if(!visible([x,0,z]))return;
    const s=worldScale([x,0,z]);
    const rad=i===1?1.48:1.35,high=i===1?3.25:3.45;
    const [bx,by]=proj([x,.38,z]),[tx,ty]=proj([x,high,z]),rr=rad*s,ey=rr*sp;
    if(eye&&(bx+rr*1.35<0||bx-rr*1.35>w))return;
    const [sx,sy]=proj([x,0,z]);ellipse(sx,sy,rr*1.32,ey*1.18,'#14242c55');
    add([x,high*.42,z],()=>{
      for(const dx of [-.74,.74])line(proj([x+dx,.05,z+.4]),proj([x+dx,.69,z+.4]),'#717e82',s*.18);
      const g=c.createLinearGradient(bx-rr,0,bx+rr,0);
      for(const [n,col] of [[0,'#6f7e83'],[.13,'#bbc6c8'],[.3,'#edf1ef'],[.49,'#adbbbd'],[.76,'#87969a'],[.92,'#cbd1cf'],[1,'#718186']])g.addColorStop(n,col);
      const fraction=sim.level[i]/sim.capacity[i], surface=by-(by-ty)*fraction;
      ellipse(bx,by,rr,ey,'#667e87');
      c.globalAlpha=.23;c.fillStyle=g;c.fillRect(tx-rr,ty,rr*2,by-ty);c.globalAlpha=1;
      if(fraction>0){c.globalAlpha=.64;c.fillStyle=liquid[i];c.fillRect(tx-rr+2,surface,rr*2-4,by-surface);ellipse(bx,by,rr-2,ey,liquid[i]);c.globalAlpha=.85;ellipse(bx,surface,rr-2,ey,liquid[i]);c.globalAlpha=1;}
      const meter=incomingMeter(sim,i);
      if(meter>=0){
        const inletX=i===1?x+(meter===0?-.55:.55):x;
        const inlet=proj([inletX,high-.18,z]);
        const hit=proj([inletX,.38+(high-.38)*fraction,z]);
        drawFallingLiquid(c,inlet[0],inlet[1],hit[1],Math.max(2,s*.09),liquid[[0,2,1][meter]],performance.now()/1000,sp*.7);
      }
      for(const side of [-1,1]){line([bx+side*rr,by],[tx+side*rr,ty],'#d3ebefaa',2);line([bx+side*rr*.87,by],[tx+side*rr*.87,ty],'#e0faff55',2);}
      ellipse(tx,ty,rr,ey,'#c5d1d1');ellipse(tx,ty-2,rr*.9,ey*.84,'#afbdc0');
      for(const f of [.22,.73]){c.beginPath();c.ellipse(bx,ty+(by-ty)*f,rr,ey,0,0,Math.PI);c.strokeStyle='#707f8080';c.lineWidth=1;c.stroke()}
      const gh=(by-ty)*.78,gy=ty+(by-ty)*.16,gx=bx+rr*.55;
      c.fillStyle='#35464a';c.fillRect(gx,gy,rr*.15,gh);
      const ratio=sim.level[i]/sim.capacity[i];c.fillStyle=liquid[i];c.fillRect(gx+1,gy+gh*(1-ratio),rr*.15-2,gh*ratio);
      ellipse(tx,ty-ey*.35,rr*.17,ey*.18,'#63767a');
      if(i===1 && sim.stage===2 && !sim.paused){const rot=sim.mixTime*2;line([tx-rr*.25*Math.cos(rot),ty-ey*.25*Math.sin(rot)],[tx+rr*.25*Math.cos(rot),ty+ey*.25*Math.sin(rot)],'#127970',3)}
    });
    labels.push([proj([x,high+.4,z]),tankNames[i],i]);
  });
  paths.forEach((path,i)=>{
    const active=i<3?sim.flow[i]>0:sim.flow[2]>0 && sim.dest===i;
    let distance=0;
    for(let j=1;j<path.length;j++){
      const u=path[j-1],v=path[j],len=Math.hypot(...u.map((k,l)=>k-v[l]));
      pipe(u,v,'#abcdd05a',.28);
      if(active){
        const segment=clipSegment(u,v);
        if(!segment){distance+=len;continue}
        const [from,to]=segment,start=proj(from),end=proj(to),dx=end[0]-start[0],dy=end[1]-start[1];
        const pixels=Math.max(.01,Math.hypot(dx,dy)),nx=-dy/pixels,ny=dx/pixels,r=Math.min(60,worldScale(from.map((val,k)=>(val+to[k])/2))*.098);
        const tones=i===0?['#176a9b','#7be2f6','#319bd1']:i===1?['#94621e','#ffd898','#d59640']:['#176e68','#81ead6','#30bda4'];
        const fill=c.createLinearGradient(start[0]-nx*r,start[1]-ny*r,start[0]+nx*r,start[1]+ny*r);
        tones.forEach((tone,k)=>fill.addColorStop(k/2,tone));
        const count=Math.ceil(len/.65);
        for(let k=0;k<count;k++){
          const at=t=>u.map((v0,axis)=>v0+(v[axis]-v0)*t);
          add(at((k+.5)/count),()=>worldLine(at(k/count),at((k+1)/count),fill,2*r));
        }
        // Keep the apparent velocity readable even in an accelerated batch.
        const rate=sim.flow[Math.min(i,2)],spacing=.84;
        const offset=((performance.now()*.001*rate/70-distance)%spacing+spacing)%spacing;
        for(let t=offset;t<len;t+=spacing){
          const pt=u.map((n,k)=>n+(v[k]-n)*t/len);
          if(!visible(pt))continue;
          add(pt,()=>{const q=proj(pt);c.save();c.translate(...q);c.rotate(Math.atan2(dy,dx));
            ellipse(0,-r*.16,r*.86,r*.23,'#e8ffffc0');
            ellipse(-r*1.25,r*.22,r*.28,r*.18,'#e6ffff94');c.restore()});
        }
      }
      distance+=len;
    }
  });
  const device=(pt,col,r,motor=null)=>{if(!visible(pt))return;add(pt,()=>{const [x,y]=proj(pt);const rr=r*worldScale(pt);
    const g=c.createLinearGradient(x-rr,y-rr,x+rr,y+rr);g.addColorStop(0,'#e1ece8');g.addColorStop(.32,col);g.addColorStop(1,'#1b363d');
    ellipse(x,y,rr*1.2,rr,g);ellipse(x,y,rr*.56,rr*.56,'#263d47');
    if(motor!==null){
      const t=equipmentMotion.motor[motor];
      const active=motorRunning(sim,motor);
      for(let blade=0;blade<3;blade++){
        const angle=t+blade*Math.PI*2/3;
        line([x,y],[x+rr*.41*Math.cos(angle),y+rr*.41*Math.sin(angle)],active?'#65d7b9':'#8c9a9c',Math.max(1,rr*.10));
      }
    }
  })};
  pumpPoints.forEach((pt,i)=>device(pt,'#297aa4',.39,i));
  meterPoints.forEach(pt=>device(pt,'#508ba2',.24));
  valvePoints.forEach((pt,i)=>device(pt,sim.valves[i]?'#26bd91':'#75818d',.24));
  // Operator in the user's SWITCH uniform. All points share plant coordinates,
  // so the figure turns and scales with the factory camera.
  const presenting=typeof tour!=='undefined'&&tour&&!$('workflow').hidden;
  const operator=presenting?[tour.x,0,tour.z]:[-2.1,0,6.1];
  const op=(dx,y,dz=0)=>proj([operator[0]+dx,y,operator[2]+dz]);
  const stride=presenting&&tour.phase==='walking'?Math.sin(tour.gait)*.26:0;
  const reach=presenting&&tour.phase==='acting'?Math.sin(Math.PI*tour.gesture):0;
  if(presenting&&!eye)stations.forEach(([x,title],i)=>{
    const selected=selectedReceivingTank();
    const station=i===5&&selected!==null?actionStation(5,selected):{x,z:frontAisleZ,name:title};
    const pt=[station.x+.4,1.15,station.z+.38];add(pt,()=>{
      const q=proj(pt);line(proj([pt[0],0,pt[2]]),q,'#516577',s*.09);
      c.fillStyle='#27394d';c.fillRect(q[0]-s*.28,q[1]-s*.17,s*.56,s*.34);
      ellipse(q[0],q[1],s*.075,s*.075,i===actions[tour.step][0]?'#59ffbc':'#8aa3aa');
      if(i===actions[tour.step][0]){c.font='bold 12px Segoe UI';c.textAlign='center';c.fillStyle='#142c39';c.fillText(station.name,q[0],q[1]-s*.24)}
    });
  });
  if(!eye)add([operator[0],1.1,operator[2]],()=>{
    const shape=(points,colour)=>{c.beginPath();points.forEach((p,i)=>i?c.lineTo(...op(...p)):c.moveTo(...op(...p)));c.closePath();c.fillStyle=colour;c.fill()};
    const stroke=(points,colour,width)=>{c.beginPath();points.forEach((p,i)=>i?c.lineTo(...op(...p)):c.moveTo(...op(...p)));c.strokeStyle=colour;c.lineWidth=width*s;c.lineCap='round';c.lineJoin='round';c.stroke()};
    const spot=(pt,rx,ry,colour)=>{const q=op(...pt);ellipse(q[0],q[1],rx*s,ry*s,colour)};
    spot([0,.02,0],.42,.11,'#18313b66');
    const foot=op(0,0,0);
    const direction=presenting?Math.sign((tour.moveX??1)*cs-(tour.moveZ??0)*sn)||1:Math.sign(cs||1);
    if(typeof photoOperator==='function'&&photoOperator(c,document.getElementById('operatorPhoto'),foot[0],foot[1],s*2.05,
      presenting?tour.gait:0,presenting&&tour.phase==='walking',direction,reach,
      presenting&&actions[tour.step][2]==='scan')){
      if(presenting&&reach>.5&&actions[tour.step][2]==='scan')line([foot[0]+s*.44,foot[1]-s*1.03],op(.4,1.15,.38),'#ed534e',2);
      return;
    }
    stroke([[-.17,.81,0],[-.18+stride*.4,.47,0],[-.22+stride,.14,0]],'#202942',.24);
    stroke([[.17,.81,0],[.18-stride*.4,.47,0],[.2-stride,.14,0]],'#202942',.24);
    stroke([[-.23+stride,.12,-.09],[-.28+stride,.08,.17]],'#111820',.22);
    stroke([[.2-stride,.12,-.09],[.27-stride,.08,.17]],'#111820',.22);
    shape([[-.3,.88,0],[.3,.88,0],[.29,1.49,0],[-.29,1.49,0]],'#85b8eb');
    shape([[-.28,.88,.08],[.17,.88,.08],[.27,1.49,.08],[-.29,1.49,.08]],'#a5cbf5');
    stroke([[-.38,1.42,0],[-.49,1.11,.03],[-.42,.87,.08]],'#84b3e5',.19);
    const hand=[.43, .88+.27*reach,.1+.28*reach];
    stroke([[.38,1.42,0],[.5,1.12,.04],hand],'#91c0f1',.19);
    spot([-.42,.86,.08],.11,.12,'#52565c');spot(hand,.10,.10,'#52565c');
    if(presenting&&actions[tour.step][2]==='scan'){
      stroke([hand,[hand[0],hand[1]+.14,hand[2]+.06]],'#173947',.1);
      if(reach>.4)line(op(...hand),op(.4,1.15,.38),'#f64943',2);
    }
    spot([0,1.68,.01],.2,.22,'#b98569');
    spot([0,1.84,0],.32,.13,'#f5752c');
    spot([0,1.88,0],.23,.12,'#ff9b4c');
    stroke([[-.25,1.76,.02],[.25,1.76,.02]],'#dd571f',.065);
    stroke([[-.16,1.69,.17],[.16,1.69,.17]],'#d9edf2',.035);
    const badge=op(.15,1.34,.12);c.fillStyle='#2847c9';c.font='bold '+Math.max(6,s*.12)+'px Segoe UI';c.textAlign='center';c.fillText('SWITCH',...badge);
  });
  queue.sort((x,y)=>x[0]-y[0]).forEach(x=>x[1]());
  if(eye){
    if(eye.clean)return;
    for(const [points,isPump] of [[pumpPoints,true],[valvePoints,false]]){
      points.forEach((point,i)=>{
        if(!visible(point))return;
        const [x,y]=proj(point);
        if(x>12&&x<w-12&&y>12&&y<h-12)equipmentBadge(c,x,y,1,isPump,i,sim,x>w-95?-1:1);
      });
    }
    if(!eye.atControls||eye.look){
      c.font='600 11px Segoe UI';
      for(const [[x,y],name,i] of labels){
        if((!eye.look&&!eye.tankIds.includes(i))||x<10||x>w-10||y>h-24)continue;
        const caption=name+' · '+format(sim.level[i])+' L';
        const width=c.measureText(caption).width+16;
        const boxX=Math.max(4,Math.min(w-width-4,x-width/2));
        const boxY=Math.max(60,y-6);
        c.fillStyle='#122b36eb';c.fillRect(boxX,boxY,width,21);
        c.fillStyle='#68ecc3';c.fillRect(boxX,boxY,3,21);
        c.fillStyle='#f4ffff';c.textAlign='left';c.fillText(caption,boxX+8,boxY+14);
      }
    }
    return;
  }
  if(this.labels)for(const [[x,y],name,i] of labels){c.font='600 11px Segoe UI';const ww=c.measureText(name).width+16;
    c.fillStyle='#14282eeb';c.fillRect(x-ww/2,y-18,ww,19);c.textAlign='center';c.fillStyle='#eaf5f4';c.fillText(name,x,y-5);
  }
  const cards=[];
  meterPoints.forEach((pt,i)=>{
    const [ax,ay]=proj(pt), width=106,height=36;
    const x=Math.max(3,Math.min(w-width-3,ax-width/2));
    let y=Math.max(3,Math.min(h-height-5,ay+12));
    for(const card of cards)if(x<card.x+width && x+width>card.x && Math.abs(y-card.y)<height+3)y=card.y>h/2?card.y-height-4:card.y+height+4;
    cards.push({x,y,width,height});line([ax,ay],[x+width/2,y+height/2],'#354c65',1);
    c.fillStyle='#18253bef';c.fillRect(x,y,width,height);c.fillStyle=sim.flow[i]>0?'#63eed0':'#bacbd5';
    c.textAlign='left';c.font='600 10px Segoe UI';c.fillText('FM'+(i+1)+'   '+format(sim.flow[i])+' L/min',x+7,y+13);
    c.fillStyle='white';c.font='bold 12px Segoe UI';c.fillText(format(sim.total[i])+' L sent',x+7,y+28);
  });
  for(const [points,isPump] of [[pumpPoints,true],[valvePoints,false]]){
    points.forEach((pt,i)=>{
      const [x,y]=proj(pt),side=x>w-95?-1:1;
      let badgeY=y;
      while(cards.some(card=>x+80>card.x && x-80<card.x+card.width && badgeY+11>card.y && badgeY-11<card.y+card.height))badgeY+=12;
      if(badgeY!==y)line([x,y],[x,badgeY],'#516675',1);
      equipmentBadge(c,x,badgeY,1,isPump,i,sim,side);
      cards.push({x:side>0?x-11:x-86,y:badgeY-11,width:96,height:22});
    });
  }
 }
}
