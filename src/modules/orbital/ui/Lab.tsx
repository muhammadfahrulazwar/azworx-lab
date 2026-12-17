// SPDX-License-Identifier: Apache-2.0
import { useMemo, useState } from 'react';
import { prepareScenario } from '../model/scenario';
import { ORBITAL_MODEL } from '../model/contracts';
import { useExperiment } from '../runtime/useExperiment';
import { RATES } from '../runtime/scheduler';
import type { Rate } from '../runtime/scheduler';
import { experimentExport } from '../runtime/export';
import { Parameters } from './Parameters';
import { OrbitPlot } from './OrbitPlot';
import { Science } from './Science';
import { distance, labels, number, reasons, time } from './format';
import { initialUnit } from './preferences';

export function Lab({theme}:{theme:string}) {
  const exp=useExperiment(),{snapshot,warning,throttled,actualRate}=exp.update;
  const scenario=useMemo(()=>prepareScenario(exp.applied),[exp.applied]);
  const [unit,setUnit]=useState(()=>initialUnit('distance')),[exportStatus,setExportStatus]=useState('');
  const {diagnostics:d,status,stopReason}=snapshot;
  const running=status==='running',terminal=status==='terminal';
  const statusText=terminal?'Dihentikan':running?'Simulasi berjalan':status==='paused'?'Dijeda':'Siap';
  const distElement=(v:number|null)=>v===null?'Tidak berlaku':distance(v*scenario.lengthScaleM,unit);
  const entries=[['Waktu simulasi',time(snapshot.elapsedSeconds)],['Pemisahan |r|',distance(d.separationM,unit)],['Kelajuan relatif',number(d.relativeSpeedMps/1000)+' km/s'],['Energi spesifik ε',number(d.specificEnergyJPerKg)+' J/kg'],['Eksentrisitas awal e',number(d.initialEccentricity)],['Periode orbit T',time(d.periodSeconds)]];
  const exportData=()=>JSON.stringify(experimentExport(exp.applied,scenario,exp.update),null,2);
  function download(){
    try {const url=URL.createObjectURL(new Blob([exportData()],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='azworx-orbit-experiment.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);setExportStatus('Ekspor JSON disiapkan untuk diunduh.');}
    catch{setExportStatus('Unduhan gagal. Coba salin JSON.');}
  }
  async function copy(){try{await navigator.clipboard.writeText(exportData());setExportStatus('JSON disalin.');}catch{setExportStatus('Akses clipboard ditolak. Gunakan unduhan JSON.');}}
  return <main id="main-content" tabIndex={-1} className="lab-page">
    <div className="lab-title"><a href="#home" className="back-link">← Beranda</a><div><h1>Laboratorium Mekanika Orbit</h1><p>Celestial Mathematical Atlas</p></div><a className="model-link" href="#kajian">Model & referensi ↓</a></div>
    <a className="mobile-jump" href="#parameters">Ubah parameter ↓</a>
    <div className="workbench">
      <Parameters applied={exp.applied} busy={exp.busy} running={running} onApply={s=>{setExportStatus('');exp.initialize(s);}} onUnit={setUnit}/>
      <div className="center-column">
        <OrbitPlot key={snapshot.runId} scenario={scenario} snapshot={snapshot} trail={exp.trail} unit={unit} theme={theme}/>
        <section className="run-toolbar panel" aria-label="Kontrol simulasi">
          <div className="run-buttons"><button className="primary run" disabled={exp.busy||terminal} onClick={exp.toggle}>{running?'Ⅱ Jeda':status==='paused'?'▸ Lanjutkan':'▸ Mulai'}</button><button disabled={exp.busy||running||terminal} onClick={exp.step}>▷ Langkah</button><button disabled={exp.busy} onClick={exp.restart}>↻ Ulangi</button></div>
          <div className="run-secondary"><label htmlFor="time-rate">Kecepatan waktu</label><select id="time-rate" value={exp.rate} disabled={exp.busy||terminal} onChange={e=>exp.changeRate(Number(e.target.value) as Rate)}>{RATES.map(r=><option value={r} key={r}>{r}×</option>)}</select><div className="run-state" role="status"><i className={'status-dot '+(terminal?'terminal':'')}/>{exp.busy?'Memproses…':statusText}</div></div>
          <p className="fine rate-info">1× = τ/2 detik simulasi per detik nyata. {running?'Aktual: '+number(actualRate,3)+' s/s. ':''}{throttled?'Perangkat membatasi kecepatan; langkah fisika tetap. ':''}{exp.fallback?'Mode lokal terbatas. ':''}Ulangi memakai parameter yang telah diterapkan.</p>
        </section>
        {stopReason&&<div role="alert" className="notice error">{reasons[stopReason]}{exp.update.bracket&&<p>Rentang waktu pendekatan: {exp.update.bracket.map(t=>time(t*scenario.timeScaleS)).join(' – ')}.</p>}</div>}
      </div>
      <section className="results panel" aria-labelledby="results-title"><div className="section-kicker">Observasi kuantitatif</div><h2 id="results-title">Hasil simulasi</h2>
        <div className="classification"><span>Kategori awal</span><strong>{labels[d.initialCategory]}</strong></div>
        <dl className="readouts">{entries.map(([label,val])=><div key={label}><dt>{label}</dt><dd>{val}</dd></div>)}</dl>
        <div className="drift"><h3>Diagnostik numerik</h3><dl className="readouts"><div><dt>Residual energi</dt><dd>{number(d.energyResidualNormalized)}</dd></div><div><dt>Residual momentum sudut</dt><dd>{number(d.angularMomentumResidualNormalized)}</dd></div></dl><p className={warning?'error':'fine'}>{warning?'Peringatan drift numerik.':'Residual ternormalisasi (tanpa satuan).'}</p></div>
        <details><summary>Detail ilmiah & kondisi terapan</summary><dl className="readouts detail-readouts">
          <div><dt>Massa A</dt><dd>{number(scenario.massAKg)} kg</dd></div><div><dt>Massa B</dt><dd>{number(scenario.massBKg)} kg</dd></div><div><dt>Jarak awal</dt><dd>{distance(scenario.separationM,unit)}</dd></div><div><dt>Kelajuan awal</dt><dd>{number(scenario.relativeSpeedMps/1000)} km/s</dd></div><div><dt>Arah awal</dt><dd>{number(scenario.angleRad*180/Math.PI)}°</dd></div>
          <div><dt>Posisi A (x, y)</dt><dd>{snapshot.positionAM.map(x=>distance(x,unit)).join('; ')}</dd></div><div><dt>Posisi B (x, y)</dt><dd>{snapshot.positionBM.map(x=>distance(x,unit)).join('; ')}</dd></div>
          <div><dt>Momentum spesifik h</dt><dd>{number(d.specificAngularMomentumM2PerS)} m²/s</dd></div><div><dt>Parameter gravitasi μ</dt><dd>{number(scenario.gravitationalParameter)} m³/s²</dd></div><div><dt>Sumbu semi-mayor a</dt><dd>{distElement(scenario.elements.semimajorAxis)}</dd></div><div><dt>Perisenter q</dt><dd>{distElement(scenario.elements.pericentre)}</dd></div><div><dt>Aposenter Q</dt><dd>{distElement(scenario.elements.apocentre)}</dd></div><div><dt>Periode awal (SI)</dt><dd>{d.periodSeconds===null?'Tidak berlaku':number(d.periodSeconds)+' s'}</dd></div><div><dt>Langkah tetap Δt</dt><dd>{number(scenario.dimensionlessStep*scenario.timeScaleS)} s</dd></div><div><dt>Langkah diterima</dt><dd data-testid="step-index">{snapshot.stepIndex}</dd></div><div><dt>Konstanta G</dt><dd>{ORBITAL_MODEL.constantsSI.G.toExponential(5)} m³/kg/s²</dd></div><div><dt>Batas pendekatan</dt><dd>{distance(scenario.guardM,unit)}</dd></div>
        </dl><p className="fine">G dan Δt tidak dapat diubah langsung.</p></details>
        <div className="export"><button className="full" disabled={exp.busy} onClick={download}>↓ Ekspor JSON</button><button className="full subtle" disabled={exp.busy} onClick={copy}>Salin data JSON</button><p role="status" className="fine">{exportStatus}</p></div>
      </section>
    </div>
    <Science/>
    <footer className="lab-footer"><span>Newtonian two-body · {ORBITAL_MODEL.version}</span><span>Simulasi pendidikan · AZWORX LAB</span></footer>
  </main>;
}
