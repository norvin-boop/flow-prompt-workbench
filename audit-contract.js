export const auditPort = 7464;
export const nativeAuditHost = 'com.flow_prompt_workbench.codex';
export const auditHostPermission = 'http://127.0.0.1/*';
export const auditInputLimits = { script: 36000, plan: 56000, sheets: 5000, direction: 14000 };
export const auditSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['status', 'findings', 'revision'],
  properties: {
    status: { type: 'string', enum: ['ready', 'revise', 'blocked'] },
    findings: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['reference', 'note'],
        properties: { reference: { type: 'string' }, note: { type: 'string' } }
      }
    },
    revision: { type: 'string' }
  }
};

export function auditInput(value) {
  const input = {};
  for (const [field, limit] of Object.entries(auditInputLimits)) {
    const entry = value?.[field];
    if (typeof entry !== 'string' || !entry.trim() || entry.length > limit) {
      throw new Error('Provide the ' + field + ' in ' + limit.toLocaleString('en-US') + ' characters or fewer.');
    }
    input[field] = entry.trim();
  }
  return input;
}

export function auditResult(value) {
  if (!auditSchema.properties.status.enum.includes(value?.status) || !Array.isArray(value.findings)
      || value.findings.length > 25 || !value.findings.every(item => typeof item?.reference === 'string'
        && item.reference.trim() && item.reference.length <= 120 && typeof item.note === 'string'
        && item.note.trim() && item.note.length <= 1500)
      || typeof value.revision !== 'string' || value.revision.length > 12000
      || Boolean(value.revision.trim()) !== (value.status === 'revise')
      || (value.status !== 'ready' && !value.findings.length)) {
    throw new Error('Codex did not return a complete shot-direction audit.');
  }
  return value;
}

export function revisionDraft(revision) {
  return [
    'Revise only the shot-direction plan in this Flow Agent session. This request is for text review only.',
    'Use the production script and exact approved Char and Loc sheet IDs. Keep valid scene, clip, and shot IDs, selected model, duration, framing settings, and audio mode. Ask if any required asset or instruction is unclear.',
    'Return one complete revised shot plan and list the changes by shot ID. Wait for the specialist’s separate approval before generating media, editing assets, or spending credits.',
    'Apply these audit findings to the plan:',
    revision
  ].join('\n\n');
}
