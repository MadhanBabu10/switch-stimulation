/* Volumes in litres, rates in L/min, elapsed time in simulated seconds. */
class CoolantProcess {
  constructor() {
    this.capacity = [8000,2000,4000,2000,1500];
    this.level = [6000,0,3000,500,250];
    this.rates = [120,75,180];
    this.total = [0,0,0];
    this.flow = [0,0,0];
    this.valves = [false,false,false,false];
    this.phase = 'Ready';
    this.stage = 0;
    this.paused = false;
    this.pump = false;
    this.elapsed = 0;
    this.mixTime = 0;
    this.mode = 'Auto';
    this.events = [];
    this.record('System ready');
  }
  record(message) { this.events.unshift({time:this.elapsed,message}); }
  begin(batch,percent,dest,mode) {
    if(this.phase!=='Ready') return;
    if(!Number.isFinite(batch)||batch<10||batch>2000||!Number.isFinite(percent)||percent<1||percent>99||![3,4].includes(dest)) throw Error('Use 10–2,000 L and a water share of 1–99%.');
    this.targets = [batch*percent/100,batch*(100-percent)/100,batch];
    this.dest = dest;
    this.mode = mode;
    this.setStage(0);
  }
  setStage(stage) {
    this.stage=stage;
    this.phase=['Dosing DM water','Dosing coolant','Mixing','Discharging','Complete'][stage];
    this.flow.fill(0); this.valves.fill(false); this.pump=false;
    if(this.mode==='Auto' && stage!==2 && stage!==4) {
      this.valves[this.valveIndex()]=true; this.pump=true;
    }
    this.record(this.phase);
  }
  valveIndex() { return this.stage===3 ? this.dest-1 : this.stage; }
  togglePause() {
    if(['Ready','Complete','Blocked'].includes(this.phase)) return;
    this.paused=!this.paused; this.flow.fill(0);
    this.record(this.paused?'Paused':'Resumed');
  }
  toggleValve() {
    if(!this.manualEnabled()) return;
    let i=this.valveIndex(); this.valves[i]=!this.valves[i];
    this.flow.fill(0); this.record(this.valves[i]?'Route valve opened':'Route valve closed');
  }
  togglePump() {
    if(!this.manualEnabled()) return;
    this.pump=!this.pump; this.flow.fill(0); this.record(this.pump?'Pump started':'Pump stopped');
  }
  activateOperatorStep() {
    if(this.mode!=='Operator'||this.paused||this.pump||![0,1,3].includes(this.stage)) return;
    this.valves[this.valveIndex()]=true;
    this.pump=true;
    this.record(this.phase+' started by operator');
  }
  startOperatorMix() {
    if(this.mode!=='Operator'||this.stage!==2||this.paused) return;
    this.mixingStarted=true;
    this.record('Mixing started by operator');
  }
  manualEnabled() { return this.mode==='Manual' && !this.paused && !['Ready','Blocked','Complete'].includes(this.phase) && this.stage!==2; }
  tick(dt) {
    this.flow.fill(0);
    if(this.paused||['Ready','Blocked','Complete'].includes(this.phase)||dt<=0) return;
    this.elapsed+=dt;
    if(this.stage===2) {
      if(this.mode==='Operator'&&!this.mixingStarted) return;
      this.mixTime+=dt;
      if(this.mixTime>=20) this.setStage(3);
      return;
    }
    if(!this.pump||!this.valves[this.valveIndex()]) return;
    const meter=this.stage===3?2:this.stage;
    const from=[0,2,1][meter], to=meter===2?this.dest:1;
    const remaining=this.targets[meter]-this.total[meter];
    const amount=Math.max(0,Math.min(this.rates[meter]*dt/60,remaining,this.level[from],this.capacity[to]-this.level[to]));
    this.level[from]-=amount; this.level[to]+=amount; this.total[meter]+=amount;
    this.flow[meter]=this.rates[meter];
    if(remaining-amount<1e-7) this.setStage(this.stage+1);
    else if(this.capacity[to]-this.level[to]<1e-7 || this.level[from]<1e-7) {
      this.phase='Blocked'; this.pump=false; this.valves.fill(false); this.flow.fill(0);
      this.record(this.level[from]<1e-7?'Source empty • transfer stopped':'Destination full • transfer stopped');
    }
  }
}
if(typeof module!=='undefined') module.exports=CoolantProcess;
