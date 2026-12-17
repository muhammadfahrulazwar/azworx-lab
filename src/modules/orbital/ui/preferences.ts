// SPDX-License-Identifier: Apache-2.0
export function initialUnit(quantity:'distance'|'speed') {
  const options=quantity==='distance'?['AU','km','m']:['km/s','m/s'];
  try{const v=localStorage.getItem('azworx-unit-'+quantity);if(v&&options.includes(v))return v;}catch{/* unavailable storage */}
  return options[0]!;
}
export function saveUnit(quantity:'distance'|'speed',value:string) {
  try{localStorage.setItem('azworx-unit-'+quantity,value);}catch{/* unavailable storage */}
}
