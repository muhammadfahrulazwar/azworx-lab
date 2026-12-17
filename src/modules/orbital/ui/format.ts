// SPDX-License-Identifier: Apache-2.0
import type { OrbitCategory, ScenarioSI, TerminalReason } from '../model/contracts';
import { fromSI } from '../model/units';
export const labels:Record<OrbitCategory,string> = {'near-circular':'Hampir melingkar','elliptical':'Elips (terikat)','near-parabolic':'Hampir parabola','hyperbolic':'Hiperbola (tak terikat)','radial':'Radial'};
export const reasons:Record<TerminalReason,string> = {
  'close-approach':'Batas pendekatan model tercapai. Tabrakan tidak dimodelkan.',
  'range-limit':'Batas jangkauan eksperimen tercapai, bukan batas alam.',
  'time-limit':'Batas waktu eksperimen tercapai. Ulangi untuk memulai lagi.',
  'step-limit':'Batas jumlah langkah eksperimen tercapai.',
  'nonfinite':'Keadaan numerik tidak berhingga ditolak.',
  'speed-limit':'Batas kelajuan model tercapai.',
  'numerical-error':'Ketelitian numerik melewati ambang; keadaan valid terakhir ditampilkan.',
  'worker-error':'Proses simulasi terputus. Ulangi untuk mencoba lagi.',
};
export function number(v:number|null, digits=5):string {
  if (v===null || !Number.isFinite(v)) return 'Tidak berlaku';
  if (v===0) return '0';
  if (Math.abs(v)>=1e6 || Math.abs(v)<0.001) return v.toExponential(Math.min(digits-1,4)).replace('.',',');
  return new Intl.NumberFormat('id-ID',{maximumSignificantDigits:digits}).format(v);
}
export const distance = (m:number,unit:string) => number(fromSI(m,'distance',unit))+' '+unit;
export const time = (s:number|null) => s===null?'Tidak berlaku': s>=86400?number(s/86400)+' hari':number(s)+' s';
export const sameScenario=(a:ScenarioSI,b:ScenarioSI)=>a.massAKg===b.massAKg&&a.massBKg===b.massBKg&&a.separationM===b.separationM&&a.relativeSpeedMps===b.relativeSpeedMps&&a.angleRad===b.angleRad;
