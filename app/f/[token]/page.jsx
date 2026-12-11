import { getGuestForm, guestProposalAction, guestCommentAction } from '../../../lib/actions-guest';

export const dynamic = 'force-dynamic';

const PROPOSAL_STATUS_LABEL = { open: 'Offen', implemented: 'Umgesetzt', rejected: 'Nicht umgesetzt' };

function bind(action, ...args) {
  return action.bind(null, ...args);
}

export default async function GuestFormPage({ params }) {
  const { token } = await params;
  const form = await getGuestForm(token);

  if (!form) {
    return (
      <main>
        <div className="card">
          <h1>Formular nicht verfügbar</h1>
          <p className="muted">Dieser Link ist ungültig oder das Formular wurde nicht (mehr) für Gäste freigegeben.</p>
        </div>
      </main>
    );
  }

  return (
    <>
      <header className="topbar">
        <span className="brand">InforaTool</span>
      </header>
      <main>
        <div className="card">
          <h1>{form.title}</h1>
          {form.description && <p className="muted">{form.description}</p>}
          <p className="muted">
            {form.status === 'approved'
              ? 'Dieses Formular wurde final freigegeben und ist schreibgeschützt. Du siehst hier den finalen Stand.'
              : 'Du bist als Gast eingeladen, die folgenden Datenfelder zu kommentieren und Änderungen vorzuschlagen. Der Admin entscheidet, welche Vorschläge umgesetzt werden.'}
          </p>
        </div>

        {form.fields.map((field) => {
          const proposals = form.proposals.filter((p) => p.field_id === field.id);
          return (
            <div className="card" key={field.id}>
              <h2>
                {field.label}
                {field.required === 1 && <span className="muted"> (Pflichtfeld)</span>}
              </h2>
              <p>
                Aktueller Wert: <span className="mono">{field.value || '(leer)'}</span>
              </p>

              {form.status === 'open' && (
              <form action={bind(guestProposalAction, token, field.id)} className="row">
                <div>
                  <label htmlFor={`author-${field.id}`}>Dein Name (optional)</label>
                  <input id={`author-${field.id}`} name="author" type="text" placeholder="Gast" />
                </div>
                <div>
                  <label htmlFor={`suggested-${field.id}`}>Vorgeschlagener Wert</label>
                  <input id={`suggested-${field.id}`} name="suggested_value" type="text" />
                </div>
                <div style={{ flex: '2 1 100%' }}>
                  <label htmlFor={`comment-${field.id}`}>Kommentar</label>
                  <textarea id={`comment-${field.id}`} name="comment" placeholder="Begründung / Anmerkung …" />
                </div>
                <div style={{ flex: '0 0 auto' }}>
                  <button type="submit">Änderung vorschlagen</button>
                </div>
              </form>
              )}

              {proposals.length > 0 && (
                <>
                  <h3>Vorschläge zu diesem Feld</h3>
                  {proposals.map((p) => (
                    <div className="comment" key={p.id}>
                      <strong>{p.author}</strong> schlägt vor: <span className="mono">{p.suggested_value || '(leer)'}</span>{' '}
                      <span className={`badge ${p.status}`}>{PROPOSAL_STATUS_LABEL[p.status]}</span>
                      {p.comment && <p style={{ margin: '4px 0' }}>{p.comment}</p>}
                      {p.comments.map((c) => (
                        <p className="muted" key={c.id} style={{ margin: '2px 0' }}>
                          <strong>{c.author}:</strong> {c.body}
                        </p>
                      ))}
                      {form.status === 'open' && (
                      <form action={bind(guestCommentAction, token, p.id)} className="row" style={{ marginTop: 6 }}>
                        <div style={{ maxWidth: 200 }}>
                          <input name="author" type="text" placeholder="Dein Name (optional)" />
                        </div>
                        <div>
                          <input name="body" type="text" placeholder="Auf diesen Vorschlag reagieren …" required />
                        </div>
                        <div style={{ flex: '0 0 auto' }}>
                          <button type="submit" className="secondary small">Kommentieren</button>
                        </div>
                      </form>
                      )}
                    </div>
                  ))}
                </>
              )}
            </div>
          );
        })}
      </main>
    </>
  );
}
