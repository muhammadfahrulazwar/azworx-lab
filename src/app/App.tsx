// SPDX-License-Identifier: Apache-2.0
import { useEffect, useState } from 'react';
import { Lab } from '../modules/orbital/ui/Lab';
import plate from './assets/celestial-plate.webp';

type Theme = 'light'|'dark'|'system';
const getTheme=():Theme=>{try{const v=localStorage.getItem('azworx-theme');return v==='light'||v==='dark'?v:'system';}catch{return 'system';}};
const getPage=()=>typeof window!=='undefined'&&window.location.hash!=='#home'&&['#lab','#kajian','#parameters'].includes(window.location.hash)?'lab':'home';
function Armillary(){return <span className="armillary" aria-hidden="true"><i/><i/><i/><b>✦</b></span>;}
function Home(){return <main id="main-content" tabIndex={-1} className="home">
  <section className="hero"><div className="hero-copy"><div className="hero-eyebrow"><span>✦</span> AZWORXSCIENCE · Laboratorium virtual</div><h1>Jelajahi<br/>hukum alam.</h1><div className="ornament-rule"><span>✦</span></div><p>Temukan keteraturan semesta melalui matematika, visualisasi, dan eksperimen ilmiah interaktif.</p><a className="primary hero-button" href="#lab"><span>◎</span> Buka laboratorium orbit <span aria-hidden="true">→</span></a><p className="hero-note">Simulasi lokal · Gratis & open-source</p></div><figure className="celestial-plate"><img src={plate} alt="Ilustrasi orisinal planet bercincin di atas koordinat dan lingkaran geometris atlas astronomi." width={1000} height={760}/><figcaption><span>Atlas celestial</span><span>Ilustrasi konseptual · Bukan data observasi</span></figcaption></figure></section>
  <section className="home-labs" aria-labelledby="home-labs-title"><div className="home-section-heading"><div><div className="section-kicker">Eksperimen</div><h2 id="home-labs-title">Laboratorium sains</h2></div><span className="home-section-line"/></div>
    <a className="featured-lab" href="#lab"><div className="mini-orbit" aria-hidden="true"><span className="mini-axis"/><span className="mini-ring ring1"/><span className="mini-ring ring2"/><span className="mini-ring ring3"/><span className="mini-sun"/><span className="mini-body"/></div><div><span className="active-label">Tersedia</span><h3>Mekanika Orbit</h3><p>Eksplorasi gravitasi, gerak dua benda, hukum Kepler, lintasan, dan diagnostik numerik.</p></div><span className="feature-cta">Mulai eksperimen <span aria-hidden="true">→</span></span></a>
    <div className="planned-labs"><div><h3>Matematika</h3><p>Direncanakan</p></div><div><h3>Disiplin sains lainnya</h3><p>Direncanakan</p></div><p>Hanya mekanika orbit yang tersedia pada versi ini.</p></div>
  </section><footer className="home-footer"><span>AZWORX LAB · Proyek independen berafiliasi dengan AZWORXSCIENCE</span><a href="https://github.com/muhammadfahrulazwar/azworx-lab" target="_blank" rel="noreferrer">Kode sumber ↗</a></footer>
</main>;}
export function App(){
  const [preference,setPreference]=useState<Theme>(getTheme);
  const [system,setSystem]=useState(()=>typeof matchMedia!=='undefined'&&matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');
  const [page,setPage]=useState(getPage);
  const theme=preference==='system'?system:preference;
  useEffect(()=>{const mq=matchMedia('(prefers-color-scheme: dark)');const change=()=>setSystem(mq.matches?'dark':'light');mq.addEventListener('change',change);return()=>mq.removeEventListener('change',change);},[]);
  useEffect(()=>{document.documentElement.dataset.theme=theme;document.documentElement.style.colorScheme=theme;},[theme]);
  useEffect(()=>{try{localStorage.setItem('azworx-theme',preference);}catch{/* private storage */}},[preference]);
  useEffect(()=>{const route=()=>{if(location.hash==='#main-content')return;setPage(getPage());if(location.hash==='#lab'||location.hash==='#home')window.scrollTo({top:0});else requestAnimationFrame(()=>document.getElementById(location.hash.slice(1))?.scrollIntoView());};window.addEventListener('hashchange',route);if(location.hash==='#kajian'||location.hash==='#parameters')route();return()=>window.removeEventListener('hashchange',route);},[]);
  return <div className="app-shell" data-theme={theme}><a className="skip-link" href="#main-content" onClick={e=>{e.preventDefault();const main=document.getElementById('main-content');main?.focus();main?.scrollIntoView();}}>Lewati ke konten</a><header className="site-header"><a className="brand" href="#home"><Armillary/><span><strong>AZWORX LAB</strong><em>Celestial Mathematical Atlas</em></span></a><nav aria-label="Navigasi utama"><a href="#home" aria-current={page==='home'?'page':undefined}>Beranda</a><a href="#lab" aria-current={page==='lab'?'page':undefined}>Laboratorium</a><a href="#kajian">Kajian</a></nav><div className="theme-control"><span aria-hidden="true">{theme==='dark'?'☾':'☀'}</span><select aria-label="Tema tampilan" value={preference} onChange={e=>setPreference(e.target.value as Theme)}><option value="system">Sistem</option><option value="light">Terang</option><option value="dark">Gelap</option></select></div></header>{page==='lab'?<Lab theme={theme}/>:<Home/>}</div>;
}
