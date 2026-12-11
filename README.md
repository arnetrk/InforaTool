# InforaTool

SaaS zum feldweisen Abstimmen von Formularen über Gastzugänge: Admins erstellen Formulare,
Gäste schlagen pro Datenfeld Änderungen vor und kommentieren sie. Nach der finalen Freigabe
wird das Formular als JSON in das Fim-Repository-Format exportiert.

Die vollständige Spezifikation findest du im [MASTERPROMPT.md](./MASTERPROMPT.md).

## Start

```bash
npm install
npm run dev
```

Admin-Login unter `/admin/login` (Passwort via Umgebungsvariable `ADMIN_PASSWORD`, Default `admin123`).
Datenbank: SQLite (`node:sqlite`) unter `data/infora.db` (via `DB_PATH` konfigurierbar).
