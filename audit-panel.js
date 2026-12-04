import { auditHostPermission, auditInput, auditPort, auditResult, nativeAuditHost, revisionDraft } from './audit-contract.js';

const storageKey = 'workbench-codex-pairing';
const verdicts = { ready: 'Ready for specialist approval', revise: 'Changes suggested', blocked: 'Needs more evidence' };

async function callNative(type, input) {
  const response = await chrome.runtime.sendNativeMessage(nativeAuditHost, { type, input });
  if (!response?.ok) throw new Error(response?.message || 'The installed Codex helper returned no result.');
  return response.result;
}

async function callHelper(key, path, input) {
  let response;
  try {
    response = await fetch('http://127.0.0.1:' + auditPort + path, {
      ...(input ? { method: 'POST', body: JSON.stringify(input) } : {}),
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(100000), credentials: 'omit', cache: 'no-store', redirect: 'error'
    });
  } catch {
    throw new Error('The local Codex helper did not respond. Check that it is running and pair it again.');
  }
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) throw new Error(result?.message || 'The Codex helper returned an invalid response.');
  return result;
}

export function setupAuditPanel({ $, on, status, currentTarget, getContext, showPreview }) {
  let pairingKey = '';
  let projectKey;
  let result = null;
  let operation = false;
  let pairing = false;
  let localReady = false;
  let detecting = false;
  let nativeMessage = 'Checking for the installed Codex helper…';
  const evidence = new Map();

  function feedback(message, state = '') {
    $('audit-status').textContent = message;
    $('audit-status').dataset.state = state;
  }

  function render() {
    $('audit-run').disabled = operation || pairing || !(localReady || pairingKey);
    $('audit-detect').disabled = detecting || operation;
    $('audit-connect').disabled = pairing || operation;
    $('audit-disconnect').disabled = pairing || operation || !pairingKey;
    $('audit-stage').hidden = !result?.revision;
    $('audit-stage').disabled = operation;
    $('audit-revision-wrap').hidden = !result?.revision;
    $('audit-revision').value = result?.revision || '';
    $('audit-findings').replaceChildren(...(result?.findings || []).map(finding => {
      const item = document.createElement('li');
      item.textContent = finding.reference + ' · ' + finding.note;
      return item;
    }));
    $('audit-findings').hidden = !result?.findings.length;
  }

  function updateConnection(message) {
    $('audit-connection').textContent = message || (localReady ? 'Connected to your local Codex sign-in.'
      : pairingKey ? 'Connected through manual pairing for this browser session.' : nativeMessage);
    render();
  }

  async function detectHelper() {
    if (detecting || operation) return;
    detecting = true;
    updateConnection('Checking for your local Codex sign-in…');
    try {
      await callNative('status');
      localReady = true;
    } catch (error) {
      localReady = false;
      nativeMessage = /not found|not registered|not allowed|sendNativeMessage/i.test(error.message)
        ? 'Install the local Codex helper once to connect automatically.'
        : 'Codex helper unavailable. ' + error.message;
    } finally {
      detecting = false;
      updateConnection();
    }
  }

  function input() {
    const { script, direction } = getContext();
    return auditInput({
      script: $('audit-script').value.trim() || script, direction,
      plan: $('audit-plan').value, sheets: $('audit-sheets').value
    });
  }

  async function requireFlow() {
    const target = await currentTarget();
    if (target.error || target.busy) throw new Error(target.error || 'Wait for Flow to finish before continuing.');
    return target;
  }

  on('audit-detect', 'click', detectHelper);
  on('audit-connect', 'click', async () => {
    const code = $('audit-pairing').value.trim();
    if (!/^[A-Za-z0-9_-]{43}$/.test(code)) throw new Error('Enter the pairing code from the local Codex helper.');
    pairing = true;
    updateConnection('Checking the local helper…');
    try {
      if (!await chrome.permissions.request({ origins: [auditHostPermission] })) {
        throw new Error('Allow Workbench to access the local helper.');
      }
      await callHelper(code, '/status');
      await chrome.storage.session.set({ [storageKey]: code });
      pairingKey = code;
      $('audit-pairing').value = '';
      updateConnection();
      status('Local Codex helper paired.');
    } catch (error) {
      updateConnection(error.message);
      throw error;
    } finally {
      pairing = false;
      render();
    }
  });

  on('audit-disconnect', 'click', async () => {
    await chrome.storage.session.remove(storageKey);
    pairingKey = '';
    result = null;
    feedback(localReady ? 'The installed Codex helper is connected.' : 'Install or pair the local Codex helper to audit.');
    updateConnection();
  });

  for (const id of ['audit-plan', 'audit-sheets', 'audit-script']) {
    on(id, 'input', () => {
      if (projectKey) evidence.set(projectKey, ['audit-plan', 'audit-sheets', 'audit-script'].map(field => $(field).value));
      if (!result) return;
      result = null;
      feedback('Evidence changed. Run a new audit when ready.');
      render();
    });
  }

  on('audit-run', 'click', async () => {
    if (operation || !(localReady || pairingKey)) return;
    const target = await requireFlow();
    if (operation || target.key !== projectKey) return;
    const job = input();
    const snapshot = JSON.stringify(job);
    operation = true;
    result = null;
    feedback('Codex is reviewing the written shot plan…', 'working');
    render();
    try {
      const verdict = auditResult(await (localReady ? callNative('audit', job) : callHelper(pairingKey, '/audit', job)));
      const current = await requireFlow();
      if (target.key !== projectKey || target.key !== current.key || target.tabId !== current.tabId
          || JSON.stringify(input()) !== snapshot) throw new Error('Project or audit evidence changed. Run a new audit when ready.');
      result = { revision: verdict.revision, findings: verdict.findings, snapshot, target };
      feedback(verdicts[verdict.status], verdict.status);
    } catch (error) {
      if (target.key === projectKey) feedback(error.message, 'stopped');
    } finally {
      operation = false;
      render();
    }
  });

  on('audit-stage', 'click', async () => {
    if (operation || !result?.revision) return;
    const audit = result;
    operation = true;
    render();
    try {
      const target = await requireFlow();
      if (result !== audit || target.key !== audit.target.key || target.tabId !== audit.target.tabId
          || JSON.stringify(input()) !== audit.snapshot) throw new Error('The project or audit evidence changed. Run a new audit before inserting.');
      const text = revisionDraft(audit.revision);
      showPreview('Codex · Shot Direction Revision', text);
      const inserted = await chrome.tabs.sendMessage(target.tabId, { type: 'flow:insert', key: target.key, text });
      if (!inserted?.ok) throw new Error(inserted?.message || 'Refresh and link the Flow Agent box, or copy the revision from Prompt Preview.');
      feedback('Revision inserted. Review and send it in Flow. Paste the revised plan here for another audit.', 'ready');
    } catch (error) {
      feedback(error.message, 'stopped');
    } finally {
      operation = false;
      render();
    }
  });

  chrome.storage.session.get(storageKey).then(saved => {
    pairingKey = saved[storageKey] || '';
    updateConnection();
  }).catch(error => updateConnection(error.message));
  if (typeof chrome.runtime?.sendNativeMessage === 'function') detectHelper();
  else {
    nativeMessage = 'Automatic connection is unavailable in this browser.';
    updateConnection();
  }
  render();
  return {
    load(key) {
      if (key === projectKey) return;
      projectKey = key;
      result = null;
      const fields = ['audit-plan', 'audit-sheets', 'audit-script'];
      const values = evidence.get(key) || [];
      fields.forEach((id, index) => { $(id).value = values[index] || ''; });
      feedback('Paste the current Flow draft to start.');
      render();
    }
  };
}
