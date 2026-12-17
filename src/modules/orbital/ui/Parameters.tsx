// SPDX-License-Identifier: Apache-2.0
import { useState } from 'react';
import type { PresetId, ScenarioSI } from '../model/contracts';
import { preset, prepareScenario } from '../model/scenario';
import { fromSI, InputError, toSI } from '../model/units';
import type { Quantity } from '../model/units';
import { number, sameScenario } from './format';
import { initialUnit, saveUnit } from './preferences';
export const presets:Record<PresetId,string> = {circular:'Orbit lingkaran',elliptical:'Orbit elips','near-parabolic':'Hampir parabola',unbound:'Orbit lepas','equal-mass':'Dua massa setara',radial:'Gerak radial'};
type Draft = {massA:string;massB:string;separation:string;speed:string;angle:string;separationUnit:string;speedUnit:string;presetId:PresetId|'';exactSeparation:number|null;exactSpeed:number|null;exactAngle:number|null};
function toDraft(s:ScenarioSI,du='AU',su='km/s'):Draft {
  return {massA:String(s.massAKg),massB:String(s.massBKg),separation:String(fromSI(s.separationM,'distance',du)),
    speed:String(fromSI(s.relativeSpeedMps,'speed',su)),angle:String(fromSI(s.angleRad,'angle','deg')),separationUnit:du,speedUnit:su,presetId:s.presetId??'',exactSeparation:s.separationM,exactSpeed:s.relativeSpeedMps,exactAngle:s.angleRad};
}
function read(d:Draft):ScenarioSI {
  const readField=(field: keyof Draft,q:Quantity,u:string)=>{try{return toSI(d[field],q,u);}catch(e){throw new InputError(field,e instanceof Error?e.message:'Nilai tidak valid.');}};
  return {massAKg:readField('massA','mass','kg'),massBKg:readField('massB','mass','kg'),separationM:d.exactSeparation??readField('separation','distance',d.separationUnit),relativeSpeedMps:d.exactSpeed??readField('speed','speed',d.speedUnit),angleRad:d.exactAngle??readField('angle','angle','deg'),...(d.presetId?{presetId:d.presetId}:{})};
}
export function Parameters({applied,busy,running,onApply,onUnit}:{applied:ScenarioSI;busy:boolean;running:boolean;onApply:(s:ScenarioSI)=>void;onUnit:(unit:string)=>void}) {
  const [draft,setDraft]=useState(()=>toDraft(applied,initialUnit('distance'),initialUnit('speed')));
  let validated:ScenarioSI|null=null,error:InputError|null=null;
  try{const si=read(draft);const p=prepareScenario(si);validated={...si,angleRad:p.angleRad};}catch(e){error=e instanceof InputError?e:new InputError('scenario','Skenario tidak valid.');}
  let circular:number|null=null;
  try{circular=prepareScenario(read({...draft,speed:'0',angle:'0',exactSpeed:null,exactAngle:null})).velocityScaleMps;}catch{/* invalid mass or distance */}
  const dirty=!validated||!sameScenario(validated,applied);
  function change(field:keyof Draft,value:string){setDraft(d=>({...d,[field]:value,presetId:'',...(field==='separation'?{exactSeparation:null}:field==='speed'?{exactSpeed:null}:field==='angle'?{exactAngle:null}:{})}));}
  function unit(field:'separation'|'speed',next:string){
    const key=field==='separation'?'separationUnit':'speedUnit',q=field==='separation'?'distance':'speed';
    try {const exactKey=field==='separation'?'exactSeparation':'exactSpeed';const canonical=draft[exactKey]??toSI(draft[field],q,draft[key]);const v=fromSI(canonical,q,next);setDraft(d=>({...d,[field]:String(v),[key]:next,[exactKey]:canonical}));saveUnit(q,next);if(field==='separation')onUnit(next);}catch {/* Keep invalid draft and current unit. */}
  }
  function selectPreset(value:string){
    if(!value){setDraft(d=>({...d,presetId:''}));return;}
    setDraft(toDraft(preset(value as PresetId),draft.separationUnit,draft.speedUnit));
  }
  function apply(value:ScenarioSI){if(running&&!window.confirm('Eksperimen berjalan. Mengganti parameter akan menghapus jejak dan waktu saat ini. Lanjutkan?'))return;onApply(value);}
  function restore(){if(!window.confirm('Pulihkan parameter dan eksperimen ke orbit lingkaran awal?'))return;const s=preset('circular');setDraft(toDraft(s,draft.separationUnit,draft.speedUnit));onApply(s);}
  function helper(escape:boolean){if(circular===null)return;setDraft(d=>({...d,speed:String(fromSI(circular*(escape?Math.SQRT2:1),'speed',d.speedUnit)),angle:escape?d.angle:'90',exactSpeed:circular*(escape?Math.SQRT2:1),exactAngle:escape?d.exactAngle:Math.PI/2,presetId:''}));}
  function field(id:'massA'|'massB'|'separation'|'speed'|'angle',label:string,suffix:string,unitOptions?:string[]){
    const issue=error?.field===id;return <div className="field"><label htmlFor={id}>{label}</label><div className="input-row"><input id={id} name={id} inputMode="text" autoComplete="off" spellCheck={false} value={draft[id]} onChange={e=>change(id,e.target.value)} aria-invalid={issue} aria-describedby={issue?'param-error':undefined}/>
      {unitOptions?<select aria-label={'Satuan '+label} value={suffix} onChange={e=>unit(id as 'separation'|'speed',e.target.value)}>{unitOptions.map(u=><option key={u}>{u}</option>)}</select>:<span className="unit">{suffix}</span>}</div></div>;
  }
  return <section id="parameters" className="parameters panel" aria-labelledby="parameters-title"><div className="section-kicker">Kondisi awal</div><h2 id="parameters-title">Parameter orbit</h2><p className="intro">Tetapkan massa, pemisahan dan arah gerak relatif.</p>
    <form onSubmit={e=>{e.preventDefault();if(validated&&!busy)apply(validated);}}>
      <label className="field" htmlFor="preset">Preset eksperimen<select id="preset" value={draft.presetId} onChange={e=>selectPreset(e.target.value)}><option value="">Kustom</option>{Object.entries(presets).map(([id,name])=><option value={id} key={id}>{name}</option>)}</select></label>
      <div className="field-group"><div className="field-heading"><i className="dot a"/> Benda A <span>Primer</span></div>{field('massA','Massa A','kg')}<div className="field-heading"><i className="dot b"/> Benda B <span>Sekunder</span></div>{field('massB','Massa B','kg')}</div>
      {field('separation','Jarak awal',draft.separationUnit,['AU','km','m'])}
      {field('speed','Kelajuan relatif',draft.speedUnit,['km/s','m/s'])}
      {field('angle','Arah relatif','°')}
      <div className="direction"><div className="direction-diagram" aria-hidden="true"><span>+90°</span><b>↑</b><span>← · →</span><span>0°</span></div><p>0° radial keluar; +90° tangensial berlawanan arah jarum jam. Rentang −180° hingga 180°.</p></div>
      <div className="helper"><p>Kelajuan lingkaran: <strong>{circular===null?'—':number(circular/1000)+' km/s'}</strong><br/>Kelajuan lepas: <strong>{circular===null?'—':number(circular*Math.SQRT2/1000)+' km/s'}</strong></p><div className="helper-actions"><button type="button" disabled={circular===null} onClick={()=>helper(false)}>v lingkar (+90°)</button><button type="button" disabled={circular===null} onClick={()=>helper(true)}>v lepas</button></div></div>
      <p id="param-error" className={error?'error':'fine'} role="status">{error?error.message:dirty?'Perubahan belum diterapkan.':'Parameter sesuai eksperimen aktif.'}</p>
      <button type="submit" className="primary full" disabled={!validated||busy}>Terapkan parameter <span aria-hidden="true">→</span></button><button type="button" className="full restore" disabled={busy} onClick={restore}>Pulihkan default</button>
    </form>
  </section>;
}
