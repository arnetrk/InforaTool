import { loginAction } from '../../../lib/actions-admin';

export default function LoginPage() {
  return (
    <main>
      <div className="card" style={{ maxWidth: 380 }}>
        <h1>Admin-Login</h1>
        <form action={loginAction}>
          <label htmlFor="password">Passwort</label>
          <input id="password" name="password" type="password" required autoFocus />
          <div style={{ marginTop: 12 }}>
            <button type="submit">Anmelden</button>
          </div>
        </form>
        <p className="muted" style={{ marginTop: 12 }}>
          Standard-Passwort für die Entwicklung: <span className="mono">admin123</span> (über
          Umgebungsvariable <span className="mono">ADMIN_PASSWORD</span> änderbar).
        </p>
      </div>
    </main>
  );
}
