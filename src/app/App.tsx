import { ORBITAL_MODEL } from '../modules/orbital/model/contracts';

export function App() {
  return (
    <main>
      <header>
        <p className="identity">AZWORX LAB</p>
        <h1>Mekanika Orbit</h1>
      </header>
      <section aria-labelledby="foundation-title">
        <h2 id="foundation-title">Fondasi aplikasi</h2>
        <p>Model: {ORBITAL_MODEL.name}.</p>
        <p>Engine numerik kandidat tersedia di core; antarmuka simulasi interaktif belum diimplementasikan.</p>
      </section>
    </main>
  );
}
