// Tests for Lock Check in Node: the crypto round trip and the built page.

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  encryptVault, decryptVault, buildPage, toBase64, fromBase64, ITERATIONS
} from '../docs/lock.js';

const CONTENT = {
  title: 'Private notes',
  body: 'First line of the private text.\n\nA second paragraph with a number: 4711.'
};

test('base64 keeps the bytes', () => {
  const bytes = new Uint8Array([0, 1, 2, 250, 255, 128]);
  assert.deepEqual(Array.from(fromBase64(toBase64(bytes))), Array.from(bytes));
});

test('the key derivation has enough rounds', () => {
  assert.ok(ITERATIONS >= 200000, 'got ' + ITERATIONS);
});

test('a vault opens with the same password', async () => {
  const vault = await encryptVault(CONTENT, 'correct horse battery');
  const back = await decryptVault(vault, 'correct horse battery');
  assert.deepEqual(back, CONTENT);
});

test('a wrong password does not open the vault', async () => {
  const vault = await encryptVault(CONTENT, 'correct horse battery');
  await assert.rejects(() => decryptVault(vault, 'wrong password'));
});

test('every vault gets a new salt and iv', async () => {
  const a = await encryptVault(CONTENT, 'secret');
  const b = await encryptVault(CONTENT, 'secret');
  assert.notEqual(a.salt, b.salt);
  assert.notEqual(a.iv, b.iv);
  assert.notEqual(a.cipher, b.cipher);
});

test('the vault holds no plain text', async () => {
  const vault = await encryptVault(CONTENT, 'secret');
  const packed = JSON.stringify(vault);
  assert.ok(!packed.includes('Private notes'));
  assert.ok(!packed.includes('4711'));
});

test('the built page is one file and holds only ciphertext', async () => {
  const vault = await encryptVault(CONTENT, 'secret');
  const page = buildPage(vault);
  assert.ok(page.startsWith('<!doctype html>'));
  assert.ok(page.includes('id="vault"'));
  assert.ok(page.includes('AES-GCM 256'));
  assert.ok(!page.includes('Private notes'));
  assert.ok(!page.includes('4711'));
  assert.ok(!/src=|href=/.test(page), 'no external file is loaded');
  assert.ok(page.includes('310000'), 'the unlock script uses the same rounds');
});

test('two pages from the same text differ', async () => {
  const first = buildPage(await encryptVault(CONTENT, 'secret'));
  const second = buildPage(await encryptVault(CONTENT, 'secret'));
  assert.notEqual(first, second);
});
