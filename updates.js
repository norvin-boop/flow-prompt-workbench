const repository = 'norvin-boop/flow-prompt-workbench';
export const updateMinutes = 10;
export const updateAlarm = 'workbench-github-update';
export const updatePreference = 'workbench-github-update-enabled';
export const updateState = 'workbench-github-update-state';
export const versionManifestUrl = 'https://raw.githubusercontent.com/' + repository + '/main/manifest.json';
export const downloadUrl = 'https://github.com/' + repository + '/archive/refs/heads/main.zip';

function versionParts(version) {
  if (typeof version !== 'string' || !/^(?:0|[1-9]\d{0,4})(?:\.(?:0|[1-9]\d{0,4})){0,3}$/.test(version)) return null;
  const parts = version.split('.').map(Number);
  return parts.some(Boolean) && parts.every(part => part <= 65535) ? parts : null;
}

export function newerVersion(latest, installed) {
  const next = versionParts(latest);
  const current = versionParts(installed);
  if (!next || !current) return false;
  for (let index = 0; index < 4; index++) {
    const difference = (next[index] || 0) - (current[index] || 0);
    if (difference) return difference > 0;
  }
  return false;
}

export async function readGitHubVersion(request = fetch) {
  const response = await request(versionManifestUrl, {
    cache: 'no-store', credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(10000)
  });
  if (!response.ok) throw new Error('GitHub did not return the Workbench manifest.');
  const manifest = await response.json();
  if (manifest?.name !== 'Flow Prompt Workbench' || manifest.manifest_version !== 3 || !versionParts(manifest.version)) {
    throw new Error('GitHub returned an invalid Workbench manifest.');
  }
  return manifest.version;
}
