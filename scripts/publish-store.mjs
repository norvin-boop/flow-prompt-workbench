import { readFile } from 'node:fs/promises';
import { setTimeout as wait } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';

const chromeApi = 'https://chromewebstore.googleapis.com';
const edgeApi = 'https://api.addons.microsoftedge.microsoft.com';

function needed(env, name, format = /\S/) {
  const value = env[name]?.trim();
  if (!value || !format.test(value)) throw new Error('Configure ' + name + ' for this release.');
  return value;
}

async function send(request, label, url, options = {}) {
  const response = await request(url, { ...options, redirect: 'error', signal: AbortSignal.timeout(45000) });
  if (!response.ok) throw new Error(label + ' failed (HTTP ' + response.status + '). Inspect the store dashboard.');
  return response;
}

async function publishChrome({ env, archive, request, sleep }) {
  const publisher = needed(env, 'CHROME_PUBLISHER_ID', /^[\w-]+$/);
  const item = needed(env, 'CHROME_EXTENSION_ID', /^[a-p]{32}$/);
  const tokenResponse = await send(request, 'Chrome developer sign-in', 'https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      client_id: needed(env, 'CHROME_CLIENT_ID'),
      client_secret: needed(env, 'CHROME_CLIENT_SECRET'),
      refresh_token: needed(env, 'CHROME_REFRESH_TOKEN')
    })
  });
  const { access_token: token } = await tokenResponse.json();
  if (!token) throw new Error('Chrome did not return an access token.');
  const auth = { Authorization: 'Bearer ' + token };
  const resource = '/v2/publishers/' + publisher + '/items/' + item;
  const uploaded = await send(request, 'Chrome package upload', chromeApi + '/upload' + resource + ':upload', {
    method: 'POST', headers: { ...auth, 'Content-Type': 'application/zip' }, body: archive
  });
  let status = (await uploaded.json()).uploadState;
  for (let attempt = 0; status === 'IN_PROGRESS' && attempt < 12; attempt++) {
    await sleep(5000);
    const response = await send(request, 'Chrome upload status', chromeApi + resource + ':fetchStatus', { headers: auth });
    status = (await response.json()).lastAsyncUploadState;
  }
  if (status !== 'SUCCEEDED') {
    throw new Error('Chrome upload status is ' + (status || 'unknown') + '. Check the upload in the dashboard before publishing.');
  }
  const published = await send(request, 'Chrome submission', chromeApi + resource + ':publish', {
    method: 'POST', headers: { ...auth, 'Content-Type': 'application/json' }, body: '{}'
  });
  const result = await published.json();
  if (result.state === 'REJECTED' || result.state === 'PUBLISHING_FAILED') throw new Error('Chrome rejected the submission.');
  console.log('Chrome submission accepted. Check the dashboard for review status.');
}

function operationUrl(response, prefix) {
  const location = response.headers.get('location');
  if (!location) throw new Error('Edge did not return an operation URL. Check Partner Center.');
  const url = new URL(location, edgeApi);
  if (!url.href.startsWith(edgeApi + prefix) || !/^[\w-]+$/.test(url.href.slice((edgeApi + prefix).length))) {
    throw new Error('Edge returned an unexpected operation URL.');
  }
  return url.href;
}

async function waitForEdge({ request, url, headers, sleep }) {
  for (let attempt = 0; attempt < 12; attempt++) {
    const response = await send(request, 'Edge upload status', url, { headers });
    const status = String((await response.json()).status || '').replace(/[^a-z]/gi, '').toLowerCase();
    if (status === 'succeeded') return;
    if (!['inprogress', 'notstarted', 'pending'].includes(status)) {
      throw new Error('Edge did not confirm the upload. Check Partner Center before retrying.');
    }
    await sleep(5000);
  }
  throw new Error('Edge is still processing the upload. Check Partner Center before publishing.');
}

async function publishEdge({ env, archive, request, sleep }) {
  const product = needed(env, 'EDGE_PRODUCT_ID', /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i);
  const headers = {
    Authorization: 'ApiKey ' + needed(env, 'EDGE_API_KEY'),
    'X-ClientID': needed(env, 'EDGE_CLIENT_ID')
  };
  const resource = '/v1/products/' + product + '/submissions';
  const uploaded = await send(request, 'Edge package upload', edgeApi + resource + '/draft/package', {
    method: 'POST', headers: { ...headers, 'Content-Type': 'application/zip' }, body: archive
  });
  await waitForEdge({ request, headers, sleep, url: operationUrl(uploaded, resource + '/draft/package/operations/') });
  const published = await send(request, 'Edge submission', edgeApi + resource, {
    method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ notes: 'Workbench version update. Local Codex and Drive helpers are optional and documented in the project README.' })
  });
  operationUrl(published, resource + '/operations/');
  console.log('Edge submission accepted. Check Partner Center for certification status.');
}

export async function publishStore(store, archive, { env = process.env, request = fetch, sleep = wait } = {}) {
  if (store === 'chrome') return publishChrome({ env, archive, request, sleep });
  if (store === 'edge') return publishEdge({ env, archive, request, sleep });
  throw new Error('Choose chrome or edge.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const [, , store, path] = process.argv;
    await publishStore(store, await readFile(path));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
