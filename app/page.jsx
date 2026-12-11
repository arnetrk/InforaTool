import Link from 'next/link';

export default function Home() {
  return (
    <main>
      <div className="card">
        <h1>InforaTool</h1>
        <p>
          SaaS zum feldweisen Abstimmen von Formularen über Gastzugänge. Admins erstellen und
          bearbeiten Formulare, Gäste schlagen Änderungen pro Datenfeld vor und kommentieren sie.
          Nach der finalen Freigabe wird das Formular in das Fim-Repository-Format exportiert.
        </p>
        <p>
          <Link className="btn" href="/admin">Zum Admin-Bereich</Link>
        </p>
      </div>
    </main>
  );
}
