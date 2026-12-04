import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { pathToFileURL } from 'node:url';
import { auditInput, auditResult } from './audit-contract.js';
import { runShotAudit } from './codex-bridge.mjs';

const exec = promisify(execFile);
const maxMessageSize = 600000;

async function readMessage(stream) {
  const chunks = [];
  let bytes = 0;
  let length;
  for await (const chunk of stream.iterator({ destroyOnReturn: false })) {
    chunks.push(chunk);
    bytes += chunk.length;
    if (bytes > maxMessageSize + 4) throw new Error('The audit input is too large.');
    if (!length && bytes >= 4) {
      length = Buffer.concat(chunks, bytes).readUInt32LE();
      if (!length || length > maxMessageSize) throw new Error('The audit message length is invalid.');
    }
    if (length && bytes >= length + 4) {
      if (bytes !== length + 4) throw new Error('The native helper accepts one request at a time.');
      return JSON.parse(Buffer.concat(chunks, bytes).toString('utf8', 4));
    }
  }
  throw new Error('The native helper did not receive a complete request.');
}

async function checkLogin(executable) {
  try {
    await exec(executable, ['login', 'status'], { windowsHide: true, timeout: 5000 });
  } catch (error) {
    if (error.code === 1 && !error.killed) throw new Error('Sign in to your Codex CLI, then check the connection again.');
    throw new Error('The helper could not check the Codex CLI. Verify that Codex opens from this computer.');
  }
}

export async function handleNativeAudit({ origin, executable, input, check = checkLogin, audit = runShotAudit }) {
  try {
    if (!/^chrome-extension:\/\/[a-p]{32}\/?$/.test(origin || '')) {
      throw new Error('The native helper requires a browser extension connection.');
    }
    const request = await readMessage(input);
    if (request?.type === 'status') {
      await check(executable);
      return { ok: true };
    }
    if (request?.type === 'audit') {
      const result = auditResult(await audit(auditInput(request.input), executable));
      return { ok: true, result };
    }
    throw new Error('The native helper supports connection checks and shot-direction audits.');
  } catch (error) {
    return { ok: false, message: error instanceof SyntaxError ? 'The native helper received invalid JSON.' : error.message };
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , executable, origin] = process.argv;
  const reply = await handleNativeAudit({ origin, executable, input: process.stdin });
  process.stdin.pause();
  const body = Buffer.from(JSON.stringify(reply));
  const size = Buffer.alloc(4);
  size.writeUInt32LE(body.length);
  process.stdout.write(Buffer.concat([size, body]));
}
