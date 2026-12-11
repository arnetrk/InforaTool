import Link from 'next/link';

export default function Home() {
  return (
    <main>
      <div className="card hero">
        <span className="hero-badge">Infora GmbH</span>
        <h1>InforaTool</h1>
        <p>
          Formulare feldweise über Gastzugänge abstimmen: Admins erstellen und bearbeiten
          Formulare, Gäste schlagen Änderungen pro Datenfeld vor und kommentieren sie. Nach der
          finalen Freigabe wird das Formular in das Fim-Repository-Format exportiert.
        </p>
        <div className="cta-row">
          <Link className="btn" href="/admin">Zum Admin-Bereich</Link>
        </div>
      </div>
    </main>
  );
}
