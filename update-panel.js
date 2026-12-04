import { downloadUrl, newerVersion, updatePreference, updateState } from './updates.js';

export function setupUpdatePanel({ $, on, installed }) {
  let state;
  let checking = false;
  function render() {
    const available = newerVersion(state?.version, installed);
    $('open-update').hidden = !available;
    $('open-update').textContent = available ? 'Update v' + state.version : 'Update available';
    $('update-download').hidden = !available;
    $('update-status').textContent = checking ? 'Checking GitHub…'
      : available ? 'Workbench v' + state.version + ' is available.' + (state.error ? ' ' + state.error : '')
      : state?.error || (state?.version ? 'Workbench v' + installed + ' is up to date.' : 'Waiting for the first version check.');
    $('update-time').hidden = !state?.checkedAt;
    $('update-time').textContent = state?.checkedAt ? 'Last check · ' + new Date(state.checkedAt).toLocaleString() : '';
    $('check-update').disabled = checking;
  }

  $('download-update').href = downloadUrl;
  on('open-update', 'click', () => {
    $('tab-settings').click();
    $('updates-card').open = true;
    $('updates-card').scrollIntoView({ block: 'nearest' });
    $('check-update').focus({ preventScroll: true });
  });
  on('update-enabled', 'change', () => chrome.storage.local.set({ [updatePreference]: $('update-enabled').checked }));
  on('check-update', 'click', async () => {
    if (checking) return;
    checking = true;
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
  });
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
