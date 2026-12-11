import { getFormWithFields } from './db';

export function slugify(label) {
  return label
    .toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export function buildFimExport(formId) {
  const form = getFormWithFields(formId);
  if (!form) return null;
  const properties = {};
  for (const field of form.fields) {
    let key = field.fim_key || slugify(field.label);
    if (!key) key = 'feld';
    let i = 2;
    while (Object.prototype.hasOwnProperty.call(properties, key)) {
      key = `${(field.fim_key || slugify(field.label) || 'feld')}_${i}`;
      i += 1;
    }
    let value = field.value;
    if (field.field_type === 'number') {
      const n = Number(value);
      value = Number.isFinite(n) && value !== '' ? n : null;
    } else if (field.field_type === 'checkbox') {
      value = value === 'true' || value === '1' || value === 'on';
    }
    properties[key] = value;
  }
  return {
    export_version: 1,
    source: 'InforaTool',
    form_id: form.id,
    form_title: form.title,
    status: form.status,
    approved_at: form.approved_at,
    exported_at: new Date().toISOString(),
    fim_entry: {
      external_id: form.id,
      title: form.title,
      properties,
    },
  };
}
