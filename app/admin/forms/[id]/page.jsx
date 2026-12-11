import Link from 'next/link';
import { redirect } from 'next/navigation';
import { isAdmin } from '../../../../lib/auth';
import {
  getAdminForm,
  updateFormAction,
  deleteFormAction,
  publishFormAction,
  reopenFormAction,
  approveFormAction,
  addFieldAction,
  updateFieldAction,
  deleteFieldAction,
  setProposalStatusAction,
  applyProposalAction,
  adminCommentAction,
} from '../../../../lib/actions-admin';
import { buildFimExport } from '../../../../lib/fim-export';

export const dynamic = 'force-dynamic';

const STATUS_LABEL = { draft: 'Entwurf', open: 'Offen (Gast-Link aktiv)', approved: 'Freigegeben' };
const FIELD_TYPES = ['text', 'textarea', 'number', 'date', 'select', 'checkbox'];
const PROPOSAL_STATUS_LABEL = { open: 'Offen', implemented: 'Umgesetzt', rejected: 'Nicht umgesetzt' };

function bind(action, ...args) {
  return action.bind(null, ...args);
}

export default async function AdminFormPage({ params }) {
  if (!(await isAdmin())) redirect('/admin/login');
  const { id } = await params;
  const form = await getAdminForm(id);
  if (!form) redirect('/admin');

  const exportData = form.status === 'approved' ? buildFimExport(id) : null;
  const base = `/admin/forms/${id}`;

  return (
    <>
      <header className="topbar">
        <span className="brand">InforaTool – Admin</span>
        <nav>
          <Link href="/admin">Übersicht</Link>
        </nav>
      </header>
      <main>
        <div className="card">
          <h1>
            {form.title} <span className={`badge ${form.status}`}>{STATUS_LABEL[form.status]}</span>
          </h1>
          <form action={bind(updateFormAction, id)} className="row">
            <div>
              <label htmlFor="title">Titel</label>
              <input id="title" name="title" type="text" defaultValue={form.title} required />
            </div>
            <div>
              <label htmlFor="description">Beschreibung</label>
              <input id="description" name="description" type="text" defaultValue={form.description} />
            </div>
            <div style={{ flex: '0 0 auto' }}>
              <button type="submit">Speichern</button>
            </div>
          </form>
          <div style={{ marginTop: 12, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {form.status === 'draft' && (
              <form action={bind(publishFormAction, id)} className="inline-form">
                <button type="submit">Für Gäste freigeben (Share-Link erzeugen)</button>
              </form>
            )}
            {form.status === 'open' && (
              <>
                <p className="muted" style={{ width: '100%' }}>
                  Gast-Link: <span className="mono">{`/f/${form.share_token}`}</span>
                </p>
                <form action={bind(approveFormAction, id)} className="inline-form">
                  <button type="submit">Final freigeben (für Fim-Export sperren)</button>
                </form>
                <form action={bind(reopenFormAction, id)} className="inline-form">
                  <button type="submit" className="secondary">Zurück zu Entwurf</button>
                </form>
              </>
            )}
            <form action={bind(deleteFormAction, id)} className="inline-form">
              <button type="submit" className="danger">Formular löschen</button>
            </form>
          </div>
        </div>

        <div className="card">
          <h2>Datenfelder</h2>
          {form.fields.length === 0 && <p className="muted">Noch keine Felder. Lege unten das erste Feld an.</p>}
          {form.fields.map((field) => {
            const fieldProposals = form.proposals.filter((p) => p.field_id === field.id);
            return (
              <div className="field-block" key={field.id}>
                {form.status !== 'draft' ? (
                  <p>
                    <strong>{field.label}</strong> ({field.field_type}
                    {field.required ? ', Pflichtfeld' : ''}) – Wert:{' '}
                    <span className="mono">{field.value || '(leer)'}</span> – Fim-Key:{' '}
                    <span className="mono">{field.fim_key}</span>
                  </p>
                ) : (
                <form action={bind(updateFieldAction, id, field.id)} className="row">
                  <div>
                    <label>Bezeichnung</label>
                    <input name="label" type="text" defaultValue={field.label} required />
                  </div>
                  <div>
                    <label>Typ</label>
                    <select name="field_type" defaultValue={field.field_type}>
                      {FIELD_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div>
                    <label>Aktueller Wert</label>
                    <input name="value" type="text" defaultValue={field.value} />
                  </div>
                  <div>
                    <label>Fim-Key (Eigenschaft im Fim-Portal)</label>
                    <input name="fim_key" type="text" defaultValue={field.fim_key} />
                  </div>
                  <div style={{ flex: '0 0 auto' }}>
                    <label><input name="required" type="checkbox" defaultChecked={!!field.required} /> Pflichtfeld</label>
                  </div>
                  <div style={{ flex: '0 0 auto', display: 'flex', gap: 6 }}>
                    <button type="submit">Feld speichern</button>
                    <button formAction={bind(deleteFieldAction, id, field.id)} className="danger small">Löschen</button>
                  </div>
                </form>
                )}

                {fieldProposals.map((p) => (
                  <div className="comment" key={p.id}>
                    <strong>{p.author}</strong> schlägt für dieses Feld vor:{' '}
                    <span className="mono">{p.suggested_value || '(leer)'}</span>{' '}
                    <span className={`badge ${p.status}`}>{PROPOSAL_STATUS_LABEL[p.status]}</span>
                    {p.comment && <p className="muted" style={{ margin: '4px 0' }}>{p.comment}</p>}
                    {form.comments.filter((c) => c.proposal_id === p.id).map((c) => (
                      <p className="muted" key={c.id} style={{ margin: '2px 0' }}>
                        <strong>{c.author}:</strong> {c.body}
                      </p>
                    ))}
                    {form.status !== 'approved' && (
                      <div style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
                        <button className="small" formAction={bind(applyProposalAction, id, p.id)}>Vorschlag übernehmen</button>
                        <button className="small secondary" formAction={bind(setProposalStatusAction, id, p.id, 'implemented')}>Umgesetzt</button>
                        <button className="small secondary" formAction={bind(setProposalStatusAction, id, p.id, 'rejected')}>Nicht umgesetzt</button>
                        <form action={bind(adminCommentAction, id, p.id)} style={{ display: 'flex', gap: 6, flex: 1 }}>
                          <input name="body" type="text" placeholder="Als Admin antworten …" required />
                          <button type="submit" className="small secondary">Antworten</button>
                        </form>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            );
          })}

          {form.status === 'draft' && (
            <form action={bind(addFieldAction, id)} className="row" style={{ marginTop: 16 }}>
              <div>
                <label htmlFor="label">Neues Feld – Bezeichnung</label>
                <input id="label" name="label" type="text" required />
              </div>
              <div>
                <label htmlFor="field_type">Typ</label>
                <select id="field_type" name="field_type" defaultValue="text">
                  {FIELD_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="value">Startwert</label>
                <input id="value" name="value" type="text" />
              </div>
              <div>
                <label htmlFor="fim_key">Fim-Key</label>
                <input id="fim_key" name="fim_key" type="text" placeholder="z. B. projekt_name" />
              </div>
              <div style={{ flex: '0 0 auto' }}>
                <label><input name="required" type="checkbox" /> Pflichtfeld</label>
              </div>
              <div style={{ flex: '0 0 auto' }}>
                <button type="submit">Feld hinzufügen</button>
              </div>
            </form>
          )}
        </div>

        <div className="card">
          <h2>Fim-Export</h2>
          {form.status !== 'approved' ? (
            <p className="muted">
              Der Export steht nach der finalen Freigabe zur Verfügung. Jedem Feld wird über den
              Fim-Key die Eigenschaft im Fim-Portal zugeordnet, die das Fim-Portal zum Anlegen benötigt.
            </p>
          ) : (
            <>
              <p className="muted">
                JSON für das Fim-Portal (Admin-Endpunkt: <span className="mono">{`/api/export/${id}`}</span>):
              </p>
              <pre>{JSON.stringify(exportData, null, 2)}</pre>
            </>
          )}
        </div>
      </main>
    </>
  );
}
