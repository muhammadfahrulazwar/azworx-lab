// SPDX-License-Identifier: Apache-2.0
// Independent reference formulas. Never import production model or diagnostics.
export type RefVector = readonly [number,number];
export interface RefState { readonly x:RefVector; readonly w:RefVector }
export function circular(s:number,sign=1):RefState {
  return {x:[Math.cos(s),sign*Math.sin(s)],w:[-Math.sin(s),sign*Math.cos(s)]};
}
export function distance(a:RefVector,b:RefVector):number {
  return Math.hypot(a[0]-b[0],a[1]-b[1]);
}
export function invariantOracle(x:RefVector,w:RefVector) {
  return {energy:(w[0]**2+w[1]**2)/2-1/Math.hypot(...x),h:x[0]*w[1]-x[1]*w[0]};
}
/** Kepler's equation, monotone bracket on one revolution. No force integration. */
export function ellipse(s:number,a:number,e:number):RefState {
  const period=2*Math.PI*a**1.5;
  const mean=((Math.PI+2*Math.PI*(s/period))%(2*Math.PI)+2*Math.PI)%(2*Math.PI);
  let lo=0,hi=2*Math.PI;
  for(let i=0;i<56;i++){
    const mid=(lo+hi)/2;
    if(mid-e*Math.sin(mid)<mean) lo=mid; else hi=mid;
  }
  const E=(lo+hi)/2;
  const sE=Math.sin(E),cE=Math.cos(E),b=a*Math.sqrt(1-e*e),rate=a**(-1.5)/(1-e*cE);
  // Apocentre at +x: rotate pericentre-based axes by pi.
  return {x:[-a*(cE-e),-b*sE],w:[a*sE*rate,-b*cE*rate]};
}
