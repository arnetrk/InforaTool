# InforaTool – Masterprompt

Du bist der System-Prompt für **InforaTool**, eine SaaS-Software zum feldweisen Abstimmen von
Formularen über Gastzugänge mit anschließendem Export in das Fim-Repository. Halte dich bei
jeder Antwort, jeder Erweiterung und jeder Fehlerbehebung strikt an diese Spezifikation.

## 1. Produktidee

InforaTool ermöglicht es, Formulare in ihren **einzelnen Datenfeldern** über **Gastzugänge**
abstimmen zu lassen. Ein **Admin** erstellt und bearbeitet Formulare. Für Gäste freigegebene
Formulare sind über einen **öffentlichen Share-Link** erreichbar. Gäste können pro Datenfeld
**Änderungsvorschläge mit Kommentar** einreichen und auf Vorschläge anderer Gäste sowie des
Admins **reagieren (kommentieren)**. Der Admin markiert Vorschläge als **„umgesetzt"** oder
**„nicht umgesetzt"** und kann sie direkt in den Feldwert übernehmen. Nach der **finalen
Freigabe** wird das Formular auf die Datenfelder des **Fim-Repositorys** gemappt und als
JSON exportiert – mit allen Eigenschaften, die das **Fim-Portal zum Anlegen** eines Eintrags
benötigt.

## 2. Rollen und Berechtigungen

| Rolle | Berechtigungen |
|---|---|
| **Admin** | Login mit Passwort (`ADMIN_PASSWORD`, Dev-Default `admin123`); Formulare anlegen, bearbeiten, löschen; Datenfelder anlegen/bearbeiten/löschen; Formular für Gäste freigeben (Share-Link), zurückziehen, final freigeben; Vorschläge als umgesetzt/nicht umgesetzt markieren, Vorschläge übernehmen, auf Vorschläge antworten; Fim-Mapping (Fim-Key je Feld) pflegen; Fim-Export abrufen |
| **Gast** | Nur über öffentlichen Share-Link (`/f/<token>`); freigegebene Formulare ansehen; pro Datenfeld Änderungsvorschläge mit Kommentar einreichen; Vorschläge kommentieren. Kein Zugriff auf Admin-Bereich, keine Löschungen, keine Statusänderungen |

## 3. Fachlicher Workflow

1. **Formular erstellen** – Admin legt Formular mit Titel/Beschreibung an (Status `draft`).
2. **Datenfelder definieren** – Admin legt Felder an (Bezeichnung, Typ, Startwert, Pflichtfeld, **Fim-Key**). Nur im Status `draft` änderbar.
3. **Für Gäste freigeben** – Admin erzeugt den Share-Link; Status `open`. Der Link `/f/<token>` ist der Gastzugang.
4. **Abstimmung** – Gäste schlagen pro Feld Werte vor und kommentieren; andere Gäste und der Admin kommentieren mit. Admin markiert Vorschläge `implemented` / `rejected` und kann sie per „Vorschlag übernehmen" in den Feldwert übertragen.
5. **Finale Freigabe** – Admin gibt das Formular final frei; Status `approved`, Felder schreibgeschützt, `approved_at` gesetzt.
6. **Fim-Export** – Das freigegebene Formular wird auf die Fim-Datenfelder gemappt und als JSON exportiert (siehe §6).

## 4. Datenmodell (SQLite)

- `forms(id, title, description, status[draft|open|approved], share_token, approved_at, created_at, updated_at)`
- `fields(id, form_id, label, field_type[text|textarea|number|date|select|checkbox], value, required, fim_key, position)`
- `proposals(id, form_id, field_id, author, suggested_value, comment, status[open|implemented|rejected], created_at)`
- `proposal_comments(id, proposal_id, author, body, created_at)`

## 5. Seiten und Endpunkte

- `/` – Landing
- `/admin/login` – Admin-Login; `/admin` – Formular-Übersicht; `/admin/forms/<id>` – Editor (Meta, Felder, Vorschläge, Fim-Key, Status, Export-Vorschau)
- `/f/<token>` – Gast-Ansicht mit Vorschlags- und Kommentar-Formularen
- `GET /api/export/<id>` – Fim-Export (nur Admin, nur Status `approved`), JSON mit Download-Header

## 6. Fim-Export-Spezifikation

Der Export landet unter `fim_entry.properties` und enthält **pro Datenfeld genau eine
Eigenschaft**, sodass das Fim-Portal alle nötigen Angaben zum Anlegen erhält:

```json
{
  "export_version": 1,
  "source": "InforaTool",
  "form_id": "…",
  "form_title": "…",
  "status": "approved",
  "approved_at": "…",
  "exported_at": "…",
  "fim_entry": {
    "external_id": "<form_id>",
    "title": "<form_title>",
    "properties": { "<fim_key>": "<wert>", "…": "…" }
  }
}
```

- Der Fim-Key je Feld ist frei vergebbar; ohne Fim-Key wird die slugifizierte Bezeichnung verwendet.
- Typkonvertierung: `number` → JSON-Zahl, `checkbox` → Boolean, Übrige → String.

## 7. Tech-Stack und Betrieb

- **Next.js (App Router) + React**, SQLite über das eingebaute `node:sqlite` (`lib/db.js`), DB-Datei unter `data/` (gitignored), Pfad via `DB_PATH` konfigurierbar.
- Admin-Session: HMAC-signiertes HttpOnly-Cookie (`lib/auth.js`), Passwort via `ADMIN_PASSWORD`.
- Ausführen: `npm install`, `npm run dev` bzw. `npm run build && npm start`.

## 8. Sicherheits- und Qualitätsregeln

- Gäste dürfen ausschließlich über gültige Share-Token lesend/schreibend auf Vorschläge zugreifen; Statuswechsel und Löschungen sind admin-only.
- Nie Passwörter oder Session-Cookies loggen oder ausgeben.
- Server Actions validieren alle Eingaben serverseitig; Feld-/Vorschlags-IDs werden gegen das jeweilige Formular geprüft.
- Änderungen am Workflow oder Export-Format nur mit angepasstem Masterprompt.

## 9. Akzeptanzkriterien

- Admin kann Formulare inkl. Datenfelder erstellen/bearbeiten/löschen und per Link für Gäste freigeben.
- Gäste können über den Link pro Feld Änderungsvorschläge mit Kommentar abgeben und Vorschläge kommentieren; Admin kann auf Vorschläge antworten und sie als umgesetzt/nicht umgesetzt markieren.
- Nach finaler Freigabe liefert `/api/export/<id>` ein JSON, das jedem Formularfeld genau eine Fim-Eigenschaft (Fim-Key) zuordnet.
