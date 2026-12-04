import { downloadUrl, newerVersion, updatePreference, updateState } from './updates.js';

export function setupUpdatePanel({ $, on, installed }) {
  let state;
  let checking = false;
  let checkedManually = false;
  function render() {
    const available = newerVersion(state?.version, installed);
    const button = $('open-update');
    button.disabled = checking;
    button.dataset.state = checking ? 'checking' : available ? 'available'
      : checkedManually && state?.error ? 'error' : checkedManually && state?.version ? 'current' : 'idle';
    const labels = { checking: 'Checking…', available: 'Update to v' + state?.version,
      error: 'Retry update', current: 'Up to date', idle: 'Update' };
    button.textContent = labels[button.dataset.state];
    button.title = available ? 'Open the download for Workbench v' + state.version : state?.error || 'Check for a Workbench update';
    $('update-download').hidden = !available;
    $('update-status').textContent = checking ? 'Checking GitHub…'
      : available ? 'Workbench v' + state.version + ' is available.' + (state.error ? ' ' + state.error : '')
      : state?.error || (state?.version ? 'Workbench v' + installed + ' is up to date.' : 'Waiting for the first version check.');
    $('update-time').hidden = !state?.checkedAt;
    $('update-time').textContent = state?.checkedAt ? 'Last check · ' + new Date(state.checkedAt).toLocaleString() : '';
    $('check-update').disabled = checking;
    const announcement = checkedManually || available ? $('update-status').textContent : '';
    if ($('header-update-status').textContent !== announcement) $('header-update-status').textContent = announcement;
  }

  async function checkNow() {
    if (checking) return;
    checking = true;
    checkedManually = true;
    render();
    try {
      const result = await chrome.runtime.sendMessage({ type: 'workbench:update-check' });
      if (!result?.state) throw new Error(result?.error || 'Could not start the version check.');
      state = result.state;
    } catch (error) {
      state = { ...state, error: error.message };
    } finally {
      checking = false;
      render();
    }
  }

  $('download-update').href = downloadUrl;
  on('open-update', 'click', () => {
    if (!newerVersion(state?.version, installed)) return checkNow();
    $('tab-settings').click();
    $('updates-card').open = true;
    $('updates-card').scrollIntoView({ block: 'nearest' });
    $('download-update').focus({ preventScroll: true });
  });
  on('update-enabled', 'change', () => chrome.storage.local.set({ [updatePreference]: $('update-enabled').checked }));
  on('check-update', 'click', checkNow);
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    if (changes[updateState]) state = changes[updateState].newValue;
    if (changes[updatePreference]) $('update-enabled').checked = changes[updatePreference].newValue !== false;
    render();
  });
  chrome.storage.local.get([updatePreference, updateState]).then(saved => {
    $('update-enabled').checked = saved[updatePreference] !== false;
    state = saved[updateState];
    render();
  }).catch(error => {
    state = { error: error.message };
    render();
  });
}
