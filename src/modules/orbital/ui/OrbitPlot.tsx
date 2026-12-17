// SPDX-License-Identifier: Apache-2.0
import { useEffect, useMemo, useRef, useState } from 'react';
import type { SolverSnapshot, Vec2 } from '../model/contracts';
import type { PreparedScenario } from '../model/scenario';
import { acceleration, barycentric, conicSegments } from '../model/physics';
import { fromSI, toSI } from '../model/units';
import type { TrailPoint } from '../runtime/scheduler';
import { number } from './format';

type Camera = {x:number;y:number;radius:number};
type Props = {scenario:PreparedScenario; snapshot:SolverSnapshot; trail:TrailPoint[]; unit:string; theme:string};
function nice(n:number) {const p=10**Math.floor(Math.log10(n)); const f=n/p;return p*(f<2?1:f<5?2:5);}
export function OrbitPlot({scenario,snapshot,trail,unit,theme}:Props) {
  const canvas=useRef<HTMLCanvasElement>(null);
  const drag=useRef<{x:number;y:number;camera:Camera}|null>(null);
  const [size,setSize]=useState({width:600,height:430});
  const [actual,setActual]=useState(true),[predicted,setPredicted]=useState(true);
  const [velocity,setVelocity]=useState(false),[force,setForce]=useState(false);
  const [expanded,setExpanded]=useState(false);
  const segments=useMemo(()=>conicSegments(scenario.elements).map(segment=>segment.map(p=>barycentric(p,scenario.massAKg,scenario.massBKg,scenario.lengthScaleM))),[scenario]);
  const baseRadius=useMemo(()=>{
    const bound=scenario.elements.apocentre;
    return Math.max(scenario.lengthScaleM, bound===null?scenario.lengthScaleM:Math.min(bound,50)*scenario.lengthScaleM)*1.2;
  },[scenario]);
  const [camera,setCamera]=useState<Camera>({x:0,y:0,radius:baseRadius});
  const scale=Math.min(size.width-76,size.height-80)/(camera.radius*2);
  function fit() {setCamera({x:0,y:0,radius:Math.max(baseRadius,Math.hypot(...snapshot.positionAM)*1.25,Math.hypot(...snapshot.positionBM)*1.25)});}
  function zoom(factor:number) {setCamera(c=>({...c,radius:Math.max(scenario.lengthScaleM*.0005,Math.min(scenario.lengthScaleM*150,c.radius*factor))}));}
  function pan(dx:number,dy:number) {setCamera(c=>({...c,x:c.x+dx*c.radius*.24,y:c.y+dy*c.radius*.24}));}
  useEffect(()=>{
    const element=canvas.current;if(!element)return;
    const ro=new ResizeObserver(()=>{const r=element.getBoundingClientRect();setSize({width:r.width,height:r.height});});
    ro.observe(element);return()=>ro.disconnect();
  },[]);
  useEffect(()=>{
    const el=canvas.current;if(!el||scale<=0)return;
    const ctx=el.getContext('2d');if(!ctx)return;
    const w=size.width,h=size.height,dpr=Math.min(2,window.devicePixelRatio||1);
    const dw=Math.round(w*dpr),dh=Math.round(h*dpr);
    if(el.width!==dw||el.height!==dh){el.width=dw;el.height=dh;}
    ctx.setTransform(dpr,0,0,dpr,0,0);
    const style=getComputedStyle(el);
    const color=(name:string)=>style.getPropertyValue('--'+name).trim();
    const xy=(p:Vec2):Vec2=>[w/2+(p[0]-camera.x)*scale,h/2-(p[1]-camera.y)*scale];
    const line=(a:Vec2,b:Vec2)=>{ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke();};
    ctx.fillStyle=color('plot');ctx.fillRect(0,0,w,h);
    ctx.font='12px system-ui';ctx.lineWidth=.75;ctx.fillStyle=color('muted');ctx.strokeStyle=color('grid');
    const tick=toSI(nice(fromSI(110/scale,'distance',unit)),'distance',unit);
    const minX=camera.x-w/2/scale,maxX=camera.x+w/2/scale,minY=camera.y-h/2/scale,maxY=camera.y+h/2/scale;
    ctx.save();ctx.beginPath();ctx.rect(32,20,w-52,h-48);ctx.clip();
    for(let x=Math.ceil(minX/tick)*tick;x<=maxX;x+=tick){const [px]=xy([x,0]);line([px,20],[px,h-28]);}
    for(let y=Math.ceil(minY/tick)*tick;y<=maxY;y+=tick){const [,py]=xy([0,y]);line([32,py],[w-20,py]);}
    // Equal-distance concentric rings: geometry only, not an extra orbit prediction.
    const origin=xy([0,0]);ctx.setLineDash([2,5]);
    for(let i=1;i<=4;i++){ctx.beginPath();ctx.arc(...origin,i*tick*scale,0,Math.PI*2);ctx.stroke();}
    ctx.setLineDash([]);ctx.strokeStyle=color('axis');ctx.lineWidth=1.1;
    line([32,origin[1]],[w-20,origin[1]]);line([origin[0],20],[origin[0],h-28]);
    function path(points:readonly Vec2[],stroke:string,dash:number[]) {
      if(points.length<2||!ctx)return;ctx.strokeStyle=stroke;ctx.lineWidth=dash.length?1.3:2.2;ctx.setLineDash(dash);
      ctx.beginPath();points.forEach((p,i)=>{const pos=xy(p);if(i===0)ctx.moveTo(...pos);else ctx.lineTo(...pos);});ctx.stroke();ctx.setLineDash([]);
    }
    if(predicted)for(const segment of segments){path(segment.map(p=>p.a),color('body-a'),[6,5]);path(segment.map(p=>p.b),color('body-b'),[6,5]);}
    if(actual){path([...trail.map(p=>p.a),snapshot.positionAM],color('body-a'),[]);path([...trail.map(p=>p.b),snapshot.positionBM],color('body-b'),[]);}
    const a=xy(snapshot.positionAM),b=xy(snapshot.positionBM);
    if(snapshot.stopReason==='close-approach'||scenario.elements.category==='radial'){
      ctx.strokeStyle=color('danger');ctx.setLineDash([3,3]);ctx.beginPath();ctx.arc(...a,scenario.guardM*scale,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
    }
    function arrow(p:Vec2,v:Vec2,factor:number,stroke:string,dashed=false){
      if(!ctx)return;const q:Vec2=[p[0]+v[0]*factor,p[1]-v[1]*factor],dx=q[0]-p[0],dy=q[1]-p[1];
      if(Math.hypot(dx,dy)<2)return;
      ctx.strokeStyle=stroke;ctx.lineWidth=1.6;ctx.setLineDash(dashed?[4,3]:[]);line(p,q);ctx.setLineDash([]);const t=Math.atan2(dy,dx);
      line(q,[q[0]-7*Math.cos(t-.48),q[1]-7*Math.sin(t-.48)]);line(q,[q[0]-7*Math.cos(t+.48),q[1]-7*Math.sin(t+.48)]);
    }
    if(velocity){arrow(a,snapshot.velocityAMps,scenario.timeScaleS*.16*scale,color('velocity'));arrow(b,snapshot.velocityBMps,scenario.timeScaleS*.16*scale,color('velocity'));}
    if(force){
      const rel:Vec2=[(snapshot.positionBM[0]-snapshot.positionAM[0])/scenario.lengthScaleM,(snapshot.positionBM[1]-snapshot.positionAM[1])/scenario.lengthScaleM];
      if(Math.hypot(...rel)>.01){const acc=barycentric(acceleration(rel),scenario.massAKg,scenario.massBKg,scenario.lengthScaleM);arrow(a,acc.a,.16*scale,color('acceleration'),true);arrow(b,acc.b,.16*scale,color('acceleration'),true);}
    }
    ctx.fillStyle=color('ink');ctx.strokeStyle=color('ink');ctx.lineWidth=1.2;
    line([origin[0]-6,origin[1]],[origin[0]+6,origin[1]]);line([origin[0],origin[1]-6],[origin[0],origin[1]+6]);
    ctx.font='italic 11px Georgia';ctx.fillText('Pusat massa',origin[0]+9,origin[1]+22);
    for(const [p,name,c,r] of [[a,'A','body-a',7],[b,'B','body-b',6]] as const){
      ctx.fillStyle=color(c);ctx.beginPath();ctx.arc(...p,r,0,2*Math.PI);ctx.fill();
      ctx.strokeStyle=color('plot');ctx.lineWidth=1.5;ctx.stroke();
      ctx.fillStyle=color('ink');ctx.font='bold italic 15px Georgia';ctx.fillText(name,p[0]+9,p[1]-9);
    }
    // Keep the barycentre cross visible even when a symbolic body marker overlaps it.
    ctx.strokeStyle=color('plot');ctx.lineWidth=3;line([origin[0]-6,origin[1]],[origin[0]+6,origin[1]]);line([origin[0],origin[1]-6],[origin[0],origin[1]+6]);
    ctx.strokeStyle=color('ink');ctx.lineWidth=1.2;line([origin[0]-6,origin[1]],[origin[0]+6,origin[1]]);line([origin[0],origin[1]-6],[origin[0],origin[1]+6]);
    ctx.restore();
    ctx.fillStyle=color('muted');ctx.font='11px system-ui';ctx.textAlign='center';
    for(let x=Math.ceil(minX/tick)*tick;x<=maxX;x+=tick){const [px]=xy([x,0]);if(px>35&&px<w-24)ctx.fillText(number(fromSI(Math.abs(x)<tick*1e-9?0:x,'distance',unit),3),px,h-13);}
    ctx.textAlign='right';
    for(let y=Math.ceil(minY/tick)*tick;y<=maxY;y+=tick){const [,py]=xy([0,y]);if(py>27&&py<h-30)ctx.fillText(number(fromSI(Math.abs(y)<tick*1e-9?0:y,'distance',unit),3),29,py+4);}
    ctx.textAlign='left';ctx.fillText('y ('+unit+')',36,14);ctx.textAlign='right';ctx.fillText('x ('+unit+')',w-10,h-1);
    const bar=toSI(nice(fromSI(90/scale,'distance',unit)),'distance',unit),len=bar*scale;
    ctx.strokeStyle=color('ink');ctx.lineWidth=1.5;line([w-25-len,34],[w-25,34]);line([w-25-len,30],[w-25-len,38]);line([w-25,30],[w-25,38]);
    ctx.fillStyle=color('ink');ctx.fillText(number(fromSI(bar,'distance',unit),3)+' '+unit,w-25,26);
  },[camera,size,scale,scenario,snapshot,trail,unit,theme,segments,actual,predicted,velocity,force]);
  return <section className={'plot-panel '+(expanded?'plot-expanded':'')} aria-labelledby="plot-title">
    <div className="plot-heading"><div><h2 id="plot-title">Atlas lintasan orbit</h2><p>Kerangka inersial pusat massa · 2D</p></div><button className="icon-button" onClick={()=>setExpanded(!expanded)} aria-label={expanded?'Perkecil tampilan':'Perluas tampilan'} title={expanded?'Perkecil':'Perluas'}>{expanded?'⊡':'⛶'}</button></div>
    <canvas ref={canvas} role="img" aria-label="Diagram posisi badan A dan B, pusat massa di titik nol, lintasan numerik aktual dan prediksi analitis. Sumbu x ke kanan dan y ke atas; data numerik tersedia pada hasil simulasi." style={{touchAction:'none'}} onPointerDown={e=>{drag.current={x:e.clientX,y:e.clientY,camera};e.currentTarget.setPointerCapture(e.pointerId);}} onPointerMove={e=>{const d=drag.current;if(d&&scale>0)setCamera({...d.camera,x:d.camera.x-(e.clientX-d.x)/scale,y:d.camera.y+(e.clientY-d.y)/scale});}} onPointerUp={()=>drag.current=null} onPointerCancel={()=>drag.current=null}/>
    <div className="plot-legend"><span><i className="dot a"/>A</span><span><i className="dot b"/>B</span><span>＋ Pusat massa</span><span><i className="solid-line"/> Aktual</span><span><i className="dash-line"/> Prediksi</span></div>
    <div className="plot-tools"><div className="view-controls"><label><input type="checkbox" checked={actual} onChange={e=>setActual(e.target.checked)}/>Jejak</label><label><input type="checkbox" checked={predicted} onChange={e=>setPredicted(e.target.checked)}/>Prediksi</label><label><input type="checkbox" checked={velocity} onChange={e=>setVelocity(e.target.checked)}/>Kecepatan</label><label><input type="checkbox" checked={force} onChange={e=>setForce(e.target.checked)}/>Percepatan</label></div>
    <div className="camera-controls"><button onClick={()=>zoom(1.4)} aria-label="Perkecil orbit">−</button><button onClick={()=>zoom(1/1.4)} aria-label="Perbesar orbit">+</button><button onClick={fit}>Pas</button><span className="control-divider"/>{([['←',-1,0,'kiri'],['→',1,0,'kanan'],['↑',0,1,'atas'],['↓',0,-1,'bawah']] as const).map(([symbol,dx,dy,label])=><button key={label} aria-label={'Geser '+label} onClick={()=>pan(dx,dy)}>{symbol}</button>)}</div></div>
    <p className="fine">Skala jarak linear; ukuran penanda simbolis. Jejak: maks. 2.048 sampel terakhir. {scenario.elements.category==='radial'?'Prediksi kerucut tidak berlaku untuk orbit radial.':''}{velocity?' Panah utuh: kecepatan × 0,16τ.':''}{force?' Panah putus: percepatan × 0,16τ².':''}</p>
  </section>;
}
