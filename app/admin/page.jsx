import Link from 'next/link';
import { redirect } from 'next/navigation';
import { isAdmin } from '../../lib/auth';
import { getAdminForms, createFormAction, logoutAction } from '../../lib/actions-admin';

export const dynamic = 'force-dynamic';

const STATUS_LABEL = { draft: 'Entwurf', open: 'Offen (Gast-Link aktiv)', approved: 'Freigegeben' };

export default async function AdminDashboard() {
  if (!(await isAdmin())) redirect('/admin/login');
  const forms = await getAdminForms();

  return (
    <>
      <header className="topbar">
        <span className="brand">InforaTool – Admin</span>
        <nav>
          <Link href="/">Start</Link>
          <form action={logoutAction} className="inline-form">
            <button type="submit" className="secondary small">Abmelden</button>
          </form>
        </nav>
      </header>
      <main>
        <div className="card">
          <h1>Formulare</h1>
          <form action={createFormAction} className="row">
            <div>
              <label htmlFor="title">Neues Formular</label>
              <input id="title" name="title" type="text" placeholder="Titel des Formulars" required />
            </div>
            <div style={{ flex: '0 0 auto' }}>
              <button type="submit">Anlegen</button>
            </div>
          </form>
        </div>

        {forms.length === 0 && <div className="card"><p className="muted">Noch keine Formulare vorhanden.</p></div>}

        {forms.map((form) => (
          <div className="card" key={form.id}>
            <h2>
              <Link href={`/admin/forms/${form.id}`}>{form.title}</Link>{' '}
              <span className={`badge ${form.status}`}>{STATUS_LABEL[form.status] || form.status}</span>
            </h2>
            {form.description && <p className="muted">{form.description}</p>}
            {form.status === 'open' && (
              <p className="muted">
                Gast-Link: <span className="mono">{`/f/${form.share_token}`}</span>
              </p>
            )}
            <p className="muted">Erstellt am {new Date(form.created_at).toLocaleString('de-DE')}</p>
          </div>
        ))}
      </main>
    </>
  );
}
