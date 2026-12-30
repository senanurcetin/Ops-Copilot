import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const root = fileURLToPath(new URL('..', import.meta.url));

// Vercel's function launcher refuses require() of an ES module, whatever the
// Node version. firebase-admin loads jwks-rsa, which loads jose with require().
// jose 6 ships ES modules only, so every page that reads the session returned 500.
test('firebase-admin loads where require() of an ES module is refused', () => {
  const flag = '--no-experimental-require-module';
  const flags = process.allowedNodeEnvironmentFlags.has(flag) ? [flag] : [];
  for (const entry of ['firebase-admin/app', 'firebase-admin/auth', 'firebase-admin/firestore']) {
    const result = spawnSync(process.execPath, [...flags, '-e', `require(${JSON.stringify(entry)})`], {
      cwd: root,
      encoding: 'utf8',
    });
    assert.equal(result.status, 0, `${entry}: ${result.stderr}`);
  }
});

test('jwks-rsa still turns a public JWK into a PEM key', () => {
  const script = `
    const { generateKeyPairSync } = require('node:crypto');
    const { retrieveSigningKeys } = require('jwks-rsa/src/utils.js');
    const { publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
    const jwk = { ...publicKey.export({ format: 'jwk' }), use: 'sig', kid: 'test', alg: 'RS256' };
    retrieveSigningKeys([jwk]).then((keys) => {
      const same = keys.length === 1 && keys[0].getPublicKey().trim() === publicKey.export({ format: 'pem', type: 'spki' }).trim();
      process.exit(same ? 0 : 1);
    });`;
  const result = spawnSync(process.execPath, ['-e', script], { cwd: root, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
});
