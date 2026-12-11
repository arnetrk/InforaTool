'use server';

import crypto from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { query, queryOne, run, getFormWithFields } from './db';
import { slugify } from './fim-export';
import { createSession, COOKIE_NAME, requireAdmin } from './auth';

function now() {
  return new Date().toISOString();
}

const FIELD_TYPES = ['text', 'textarea', 'number', 'date', 'select', 'checkbox'];

function assertFieldType(fieldType) {
  if (!FIELD_TYPES.includes(fieldType)) throw new Error('Ungültiger Feldtyp');
}

function assertDraft(formId) {
  const form = queryOne('SELECT * FROM forms WHERE id = ?', [formId]);
  if (!form) throw new Error('Formular nicht gefunden');
  if (form.status !== 'draft') throw new Error('Datenfelder sind nur im Status „Entwurf“ änderbar');
  return form;
}

function assertNotApproved(formId) {
  const form = queryOne('SELECT * FROM forms WHERE id = ?', [formId]);
  if (!form) throw new Error('Formular nicht gefunden');
  if (form.status === 'approved') throw new Error('Formular ist final freigegeben und schreibgeschützt');
  return form;
}

function timingSafeEqualStr(a, b) {
  const ha = crypto.createHash('sha256').update(a).digest();
  const hb = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

export async function loginAction(formData) {
  const password = String(formData.get('password') || '');
  const expected = process.env.ADMIN_PASSWORD || 'admin123';
  if (!timingSafeEqualStr(password, expected)) {
    throw new Error('Falsches Passwort');
  }
  const store = await cookies();
  store.set(COOKIE_NAME, createSession(), {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
  redirect('/admin');
}

export async function logoutAction() {
  const store = await cookies();
  store.delete(COOKIE_NAME);
  redirect('/admin/login');
}

export async function createFormAction(formData) {
  await requireAdmin();
  const id = crypto.randomUUID();
  const ts = now();
  run(
    'INSERT INTO forms (id, title, description, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
    [id, String(formData.get('title') || 'Neues Formular'), String(formData.get('description') || ''), 'draft', ts, ts]
  );
  revalidatePath('/admin');
  redirect(`/admin/forms/${id}`);
}

export async function updateFormAction(formId, formData) {
  await requireAdmin();
  const title = String(formData.get('title') || '').trim();
  if (!title) throw new Error('Titel darf nicht leer sein');
  run(
    'UPDATE forms SET title = ?, description = ?, updated_at = ? WHERE id = ?',
    [title, String(formData.get('description') || ''), now(), formId]
  );
  revalidatePath('/admin');
  revalidatePath(`/admin/forms/${formId}`);
}

export async function deleteFormAction(formId) {
  await requireAdmin();
  run('DELETE FROM forms WHERE id = ?', [formId]);
  revalidatePath('/admin');
  redirect('/admin');
}

export async function publishFormAction(formId) {
  await requireAdmin();
  const form = queryOne('SELECT * FROM forms WHERE id = ?', [formId]);
  if (!form) throw new Error('Formular nicht gefunden');
  const token = form.share_token || crypto.randomUUID();
  run('UPDATE forms SET status = ?, share_token = ?, updated_at = ? WHERE id = ?', ['open', token, now(), formId]);
  revalidatePath('/admin');
  revalidatePath(`/admin/forms/${formId}`);
}

export async function reopenFormAction(formId) {
  await requireAdmin();
  const form = queryOne('SELECT * FROM forms WHERE id = ?', [formId]);
  if (!form) throw new Error('Formular nicht gefunden');
  if (form.status !== 'open') throw new Error('Nur offene Formulare können zurück auf Entwurf gesetzt werden');
  run('UPDATE forms SET status = ?, updated_at = ? WHERE id = ?', ['draft', now(), formId]);
  revalidatePath('/admin');
  revalidatePath(`/admin/forms/${formId}`);
}

export async function approveFormAction(formId) {
  await requireAdmin();
  const form = queryOne('SELECT * FROM forms WHERE id = ?', [formId]);
  if (!form) throw new Error('Formular nicht gefunden');
  if (form.status !== 'open') throw new Error('Nur freigegebene Formulare (Status „offen“) können final freigegeben werden.');
  run('UPDATE forms SET status = ?, approved_at = ?, updated_at = ? WHERE id = ?', ['approved', now(), now(), formId]);
  revalidatePath('/admin');
  revalidatePath(`/admin/forms/${formId}`);
}

export async function addFieldAction(formId, formData) {
  await requireAdmin();
  assertDraft(formId);
  const label = String(formData.get('label') || 'Neues Feld').trim();
  if (!label) throw new Error('Feldbezeichnung darf nicht leer sein');
  const fieldType = String(formData.get('field_type') || 'text');
  assertFieldType(fieldType);
  const value = String(formData.get('value') || '');
  const required = formData.get('required') ? 1 : 0;
  const fimKey = String(formData.get('fim_key') || slugify(label));
  const pos = queryOne('SELECT COALESCE(MAX(position), -1) + 1 AS next FROM fields WHERE form_id = ?', [formId]).next;
  run(
    'INSERT INTO fields (id, form_id, label, field_type, value, required, fim_key, position) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [crypto.randomUUID(), formId, label, fieldType, value, required, fimKey, pos]
  );
  run('UPDATE forms SET updated_at = ? WHERE id = ?', [now(), formId]);
  revalidatePath(`/admin/forms/${formId}`);
}

export async function updateFieldAction(formId, fieldId, formData) {
  await requireAdmin();
  assertDraft(formId);
  const label = String(formData.get('label') || '').trim();
  if (!label) throw new Error('Feldbezeichnung darf nicht leer sein');
  const fieldType = String(formData.get('field_type') || 'text');
  assertFieldType(fieldType);
  run(
    'UPDATE fields SET label = ?, field_type = ?, value = ?, required = ?, fim_key = ? WHERE id = ? AND form_id = ?',
    [
      label,
      fieldType,
      String(formData.get('value') || ''),
      formData.get('required') ? 1 : 0,
      String(formData.get('fim_key') || ''),
      fieldId,
      formId,
    ]
  );
  run('UPDATE forms SET updated_at = ? WHERE id = ?', [now(), formId]);
  revalidatePath(`/admin/forms/${formId}`);
}

export async function deleteFieldAction(formId, fieldId) {
  await requireAdmin();
  assertDraft(formId);
  run('DELETE FROM fields WHERE id = ? AND form_id = ?', [fieldId, formId]);
  run('UPDATE forms SET updated_at = ? WHERE id = ?', [now(), formId]);
  revalidatePath(`/admin/forms/${formId}`);
}

export async function setProposalStatusAction(formId, proposalId, status) {
  await requireAdmin();
  assertNotApproved(formId);
  if (!['open', 'implemented', 'rejected'].includes(status)) throw new Error('Ungültiger Status');
  run('UPDATE proposals SET status = ? WHERE id = ? AND form_id = ?', [status, proposalId, formId]);
  revalidatePath(`/admin/forms/${formId}`);
}

export async function applyProposalAction(formId, proposalId) {
  await requireAdmin();
  assertNotApproved(formId);
  const proposal = queryOne('SELECT * FROM proposals WHERE id = ? AND form_id = ?', [proposalId, formId]);
  if (!proposal) throw new Error('Vorschlag nicht gefunden');
  run('UPDATE fields SET value = ? WHERE id = ?', [proposal.suggested_value, proposal.field_id]);
  run('UPDATE proposals SET status = ? WHERE id = ?', ['implemented', proposalId]);
  run('UPDATE forms SET updated_at = ? WHERE id = ?', [now(), formId]);
  revalidatePath(`/admin/forms/${formId}`);
}

export async function adminCommentAction(formId, proposalId, formData) {
  await requireAdmin();
  assertNotApproved(formId);
  const body = String(formData.get('body') || '').trim();
  if (!body) throw new Error('Kommentar darf nicht leer sein');
  run(
    'INSERT INTO proposal_comments (id, proposal_id, author, body, created_at) VALUES (?, ?, ?, ?, ?)',
    [crypto.randomUUID(), proposalId, 'Admin', body, now()]
  );
  revalidatePath(`/admin/forms/${formId}`);
}

export async function getAdminForms() {
  await requireAdmin();
  return query('SELECT * FROM forms ORDER BY created_at DESC');
}

export async function getAdminForm(formId) {
  await requireAdmin();
  const form = getFormWithFields(formId);
  if (!form) return null;
  const proposals = query(
    'SELECT p.*, f.label AS field_label FROM proposals p JOIN fields f ON f.id = p.field_id WHERE p.form_id = ? ORDER BY p.created_at ASC',
    [formId]
  );
  const comments = query(
    `SELECT c.*, p.field_id FROM proposal_comments c JOIN proposals p ON p.id = c.proposal_id WHERE p.form_id = ? ORDER BY c.created_at ASC`,
    [formId]
  );
  return { ...form, proposals, comments };
}
