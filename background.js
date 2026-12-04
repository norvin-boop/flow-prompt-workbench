import { newerVersion, readGitHubVersion, updateAlarm, updateMinutes, updatePreference, updateState } from './updates.js';

let pendingCheck;
let schedule = Promise.resolve();

function reportFailure(error) {
  console.warn('Workbench update check:', error.message);
}

async function updateBadge(state) {
  const available = newerVersion(state?.version, chrome.runtime.getManifest().version);
  await chrome.action.setBadgeText({ text: available ? 'NEW' : '' });
}

function checkVersion() {
  if (pendingCheck) return pendingCheck;
  pendingCheck = (async () => {
    const checkedAt = Date.now();
    const saved = (await chrome.storage.local.get(updateState))[updateState];
    // Coalesce repeated clicks and alarm/startup overlap.
    if (saved?.checkedAt <= checkedAt && checkedAt - saved.checkedAt < 15000) {
      await updateBadge(saved);
      return saved;
    }
    let state;
    try {
      state = { version: await readGitHubVersion(), checkedAt };
    } catch {
      state = { ...saved, checkedAt, error: 'Could not check GitHub. Try again when connected.' };
    }
    await chrome.storage.local.set({ [updateState]: state });
    await updateBadge(state);
    return state;
  })().finally(() => { pendingCheck = undefined; });
  return pendingCheck;
}

async function syncSchedule(checkOnStartup) {
  const saved = await chrome.storage.local.get([updatePreference, updateState]);
  if (saved[updatePreference] === false) {
    await chrome.alarms.clear(updateAlarm);
    await updateBadge(saved[updateState]);
    return;
  }
  if (!(await chrome.alarms.get(updateAlarm))) {
    await chrome.alarms.create(updateAlarm, { periodInMinutes: updateMinutes });
  }
  await updateBadge(saved[updateState]);
  if (checkOnStartup && !(Date.now() - saved[updateState]?.checkedAt < updateMinutes * 60000)) await checkVersion();
}

function refreshSchedule(checkOnStartup) {
  schedule = schedule.then(() => syncSchedule(checkOnStartup)).catch(reportFailure);
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(reportFailure);
  refreshSchedule(true);
});
chrome.runtime.onStartup.addListener(() => refreshSchedule(true));
chrome.alarms.onAlarm.addListener(alarm => {
  if (alarm.name !== updateAlarm) return;
  chrome.storage.local.get(updatePreference).then(saved => {
    if (saved[updatePreference] !== false) return checkVersion();
  }).catch(reportFailure);
});
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes[updatePreference]) refreshSchedule(true);
});
chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (sender.id !== chrome.runtime.id || sender.url !== chrome.runtime.getURL('panel.html') || message?.type !== 'workbench:update-check') return;
  checkVersion().then(state => respond({ state }), error => respond({ error: error.message }));
  return true;
});

// Chromium may drop persisted alarms; restore the schedule when the worker wakes.
refreshSchedule(false);
