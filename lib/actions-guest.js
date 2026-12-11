'use server';

import crypto from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { queryOne, run, getFormByToken } from './db';

function now() {
  return new Date().toISOString();
}

function getViewableFormByToken(token) {
  const form = getFormByToken(token);
  if (!form || (form.status !== 'open' && form.status !== 'approved')) return null;
  return form;
}

function getOpenFormByToken(token) {
  const form = getViewableFormByToken(token);
  if (!form || form.status !== 'open') return null;
  return form;
}

export async function guestProposalAction(token, fieldId, formData) {
  const form = getOpenFormByToken(token);
  if (!form) throw new Error('Formular nicht gefunden oder nicht freigegeben');
  if (!form.fields.some((f) => f.id === fieldId)) throw new Error('Feld gehört nicht zum Formular');
  const suggestedValue = String(formData.get('suggested_value') || '').trim();
  const comment = String(formData.get('comment') || '').trim();
  if (!suggestedValue) throw new Error('Vorgeschlagener Wert darf nicht leer sein');
  if (!comment) throw new Error('Kommentar darf nicht leer sein');
  run(
    'INSERT INTO proposals (id, form_id, field_id, author, suggested_value, comment, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [
      crypto.randomUUID(),
      form.id,
      fieldId,
      String(formData.get('author') || 'Gast').slice(0, 80) || 'Gast',
      suggestedValue,
      comment,
      'open',
      now(),
    ]
  );
  revalidatePath(`/f/${token}`);
}

export async function guestCommentAction(token, proposalId, formData) {
  const form = getOpenFormByToken(token);
  if (!form) throw new Error('Formular nicht gefunden oder nicht freigegeben');
  if (!form.proposals.some((p) => p.id === proposalId)) throw new Error('Vorschlag nicht gefunden');
  const body = String(formData.get('body') || '').trim();
  if (!body) throw new Error('Kommentar darf nicht leer sein');
  run(
    'INSERT INTO proposal_comments (id, proposal_id, author, body, created_at) VALUES (?, ?, ?, ?, ?)',
    [
      crypto.randomUUID(),
      proposalId,
      String(formData.get('author') || 'Gast').slice(0, 80) || 'Gast',
      body,
      now(),
    ]
  );
  revalidatePath(`/f/${token}`);
}

export async function getGuestForm(token) {
  const form = getViewableFormByToken(token);
  if (!form) return null;
  const proposals = form.proposals.map((p) => ({
    ...p,
    comments: form.comments.filter((c) => c.proposal_id === p.id),
  }));
  return { ...form, proposals };
}
