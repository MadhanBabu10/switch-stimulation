// Joint positions and silhouettes are in pixels of the supplied front photograph.
const uniformPieces={
  body:[[482,146],[479,119],[493,85],[513,55],[550,39],[585,28],[617,33],[647,51],[662,83],[665,133],[651,150],[642,198],[625,233],[614,252],[619,274],[663,290],[721,315],[752,331],[775,399],[732,494],[717,615],[733,745],[704,760],[450,760],[422,746],[433,617],[424,498],[383,418],[398,334],[433,308],[529,276],[532,246],[510,221],[495,182]],
  sleeveL:[[403,328],[458,321],[455,401],[416,515],[319,480],[351,418]],
  armL:[[328,479],[410,508],[385,568],[369,626],[340,704],[315,738],[270,717],[280,665],[298,597],[313,535]],
  gloveL:[[272,699],[316,707],[323,742],[333,818],[326,838],[315,838],[311,804],[306,809],[309,853],[299,873],[284,878],[268,869],[256,855],[248,826],[247,795],[255,753]],
  sleeveR:[[700,321],[752,330],[780,382],[816,481],[736,519],[707,445]],
  armR:[[738,512],[807,486],[823,541],[844,609],[860,692],[862,718],[816,728],[804,681],[773,621],[757,568]],
  gloveR:[[817,702],[859,696],[869,724],[874,767],[881,812],[875,842],[855,862],[840,871],[828,864],[833,831],[822,846],[808,841],[804,825],[811,759]],
  thighL:[[440,741],[583,745],[568,852],[548,946],[526,1060],[423,1061],[401,994],[403,922],[414,843]],
  shinL:[[423,1008],[531,1014],[519,1113],[500,1218],[482,1358],[390,1362],[383,1335],[399,1244],[405,1140]],
  bootL:[[390,1351],[479,1352],[481,1389],[467,1418],[469,1447],[451,1460],[384,1459],[370,1448],[369,1428],[378,1405]],
  thighR:[[555,744],[709,743],[731,828],[733,961],[717,1056],[617,1064],[594,961],[566,853]],
  shinR:[[610,1019],[713,1009],[709,1118],[733,1243],[751,1339],[742,1360],[646,1360],[631,1266],[612,1159]],
  bootR:[[645,1353],[740,1356],[743,1374],[760,1404],[769,1434],[762,1456],[734,1461],[674,1460],[648,1449],[646,1412]]
};
const pieceCache={};
function photoOperator(c,img,footX,footY,height,phase,walking,direction,reach,scanning){
  if(!img?.naturalWidth)return false;
  const atlas=document.getElementById('operatorWalk');
  if(walking&&atlas?.naturalWidth){
    const frame=Math.floor(phase*8/(2*Math.PI))%8;
    const cellW=atlas.naturalWidth/4,cellH=atlas.naturalHeight/2;
    const unit=height/(cellH*.91);
    c.save();c.translate(footX,footY);c.scale(direction<0?-unit:unit,unit);
    c.drawImage(atlas,frame%4*cellW,Math.floor(frame/4)*cellH,cellW,cellH,-cellW*.525,-cellH*.93,cellW,cellH);
    c.restore();return true;
  }
  if(!pieceCache.body)for(const [name,points] of Object.entries(uniformPieces)){
    const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
    const x=Math.min(...xs),y=Math.min(...ys),tile=document.createElement('canvas');
    tile.width=Math.max(...xs)-x+1;tile.height=Math.max(...ys)-y+1;
    const g=tile.getContext('2d');g.translate(-x,-y);g.beginPath();
    points.forEach(([u,v],i)=>i?g.lineTo(u,v):g.moveTo(u,v));g.closePath();g.clip();g.drawImage(img,0,0);
    pieceCache[name]={tile,x,y};
  }
  const draw=name=>{const p=pieceCache[name];c.drawImage(p.tile,p.x,p.y)};
  const rotate=(x,y,r)=>{c.translate(x,y);c.rotate(r);c.translate(-x,-y)};
  c.save();c.translate(footX,footY);const scale=height/1430;c.scale(scale,scale);
  const bounce=walking?12*Math.sin(phase)**2:0;c.translate(-570,-1460-bounce);
  for(const [side,hip,knee,ankle,offset] of [['R',634,659,691,Math.PI],['L',496,475,435,0]]){
    const swing=walking?Math.sin(phase+offset):0,lift=walking?Math.max(0,Math.cos(phase+offset)):0;
    c.save();rotate(hip,758,-direction*swing*.37);draw('thigh'+side);
    rotate(knee,1036,direction*lift*.65);draw('shin'+side);
    rotate(ankle,1355,direction*(swing*.28-lift*.55));draw('boot'+side);c.restore();
  }
  draw('body');
  for(const [side,x,elbow,wrist,sign] of [['L',422,349,288,1],['R',728,797,844,-1]]){
    const swing=walking?direction*Math.sin(phase)*sign*.23:0;
    c.save();rotate(x,352,swing-(side==='R'?reach*.35:0));draw('sleeve'+side);
    rotate(elbow,500,side==='R'?-reach*.8:0);draw('arm'+side);draw('glove'+side);
    if(side==='R'&&scanning){c.fillStyle='#16323c';c.fillRect(wrist-5,797,42,56);c.fillStyle='#7aebbf';c.fillRect(wrist,802,30,15)}
    c.restore();
  }
  c.restore();return true;
}
