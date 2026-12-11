'use server';

import crypto from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { queryOne, run, getFormByToken } from './db';

function now() {
  return new Date().toISOString();
}

async function getOpenFormByToken(token) {
  const form = getFormByToken(token);
  if (!form || form.status !== 'open') return null;
  return form;
}

export async function guestProposalAction(token, fieldId, formData) {
  const form = await getOpenFormByToken(token);
  if (!form) throw new Error('Formular nicht gefunden oder nicht freigegeben');
  if (!form.fields.some((f) => f.id === fieldId)) throw new Error('Feld gehört nicht zum Formular');
  run(
    'INSERT INTO proposals (id, form_id, field_id, author, suggested_value, comment, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [
      crypto.randomUUID(),
      form.id,
      fieldId,
      String(formData.get('author') || 'Gast').slice(0, 80) || 'Gast',
      String(formData.get('suggested_value') || ''),
      String(formData.get('comment') || ''),
      'open',
      now(),
    ]
  );
  revalidatePath(`/f/${token}`);
}

export async function guestCommentAction(token, proposalId, formData) {
  const form = await getOpenFormByToken(token);
  if (!form) throw new Error('Formular nicht gefunden oder nicht freigegeben');
  if (!form.proposals.some((p) => p.id === proposalId)) throw new Error('Vorschlag nicht gefunden');
  run(
    'INSERT INTO proposal_comments (id, proposal_id, author, body, created_at) VALUES (?, ?, ?, ?, ?)',
    [
      crypto.randomUUID(),
      proposalId,
      String(formData.get('author') || 'Gast').slice(0, 80) || 'Gast',
      String(formData.get('body') || ''),
      now(),
    ]
  );
  revalidatePath(`/f/${token}`);
}

export async function getGuestForm(token) {
  const form = await getOpenFormByToken(token);
  if (!form) return null;
  const proposals = form.proposals.map((p) => ({
    ...p,
    comments: form.comments.filter((c) => c.proposal_id === p.id),
  }));
  return { ...form, proposals };
}
