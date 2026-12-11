// Lock Check: a page behind a password.
//
// The content is encrypted with AES-GCM 256. The key comes from the password
// through PBKDF2-SHA-256 with 310,000 rounds. Everything runs in the browser:
// no server sees the password and no server sees the text.
//
// The published file holds the ciphertext and a small unlock script. Without
// the password the ciphertext is useless.

export const ITERATIONS = 310000;
export const ROUNDS_TEXT = '310,000';

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export function toBase64(bytes) {
  const data = new Uint8Array(bytes);
  let text = '';
  for (let i = 0; i < data.length; i += 0x8000) {
    text += String.fromCharCode.apply(null, data.subarray(i, i + 0x8000));
  }
  return btoa(text);
}

export function fromBase64(text) {
  const raw = atob(text);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

async function deriveKey(password, salt) {
  const base = await crypto.subtle.importKey(
    'raw', encoder.encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: ITERATIONS, hash: 'SHA-256' },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

// data: { title, body }. Returns the vault object that goes into the page.
export async function encryptVault(data, password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(password, salt);
  const plain = encoder.encode(JSON.stringify({ title: data.title, body: data.body }));
  const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain);
  return { v: 1, salt: toBase64(salt), iv: toBase64(iv), cipher: toBase64(cipher) };
}

export async function decryptVault(vault, password) {
  const key = await deriveKey(password, fromBase64(vault.salt));
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: fromBase64(vault.iv) },
    key, fromBase64(vault.cipher));
  return JSON.parse(decoder.decode(plain));
}

// A complete, self-contained HTML file. The unlock script is inline, so the
// file works from a disk, a static host or GitHub Pages.
export function buildPage(vault) {
  const data = JSON.stringify(vault);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex" />
<title>Locked page</title>
<style>
  :root { color-scheme: dark; }
  * { box-sizing: border-box; }
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 24px;
    background: #12111c; color: #ece9fb;
    font: 16px/1.6 Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
  main { width: 100%; max-width: 620px; background: #1a1830; border: 1px solid #2e2b48;
    border-radius: 16px; padding: 30px; }
  h1 { margin: 0 0 8px; font-size: 26px; letter-spacing: -.01em; }
  p { margin: 0 0 12px; color: #a8a3c4; }
  form { display: flex; gap: 8px; margin: 18px 0 8px; }
  input { flex: 1; font: inherit; padding: 10px 12px; border-radius: 10px;
    border: 1px solid #2e2b48; background: transparent; color: #ece9fb; }
  input:focus { outline: 2px solid #a78bfa; outline-offset: 1px; }
  button { font: inherit; font-weight: 600; padding: 10px 16px; border-radius: 10px;
    border: 1px solid #a78bfa; background: #a78bfa; color: #17152a; cursor: pointer; }
  #error { color: #ff8a80; min-height: 24px; margin: 0; }
  .small { font-size: 13px; color: #7d7899; margin: 16px 0 0; }
  #content h1 { font-size: 30px; }
  #content p { color: #e6e3f6; margin: 0 0 14px; }
</style>
</head>
<body>
<main id="lock">
  <h1>Locked page</h1>
  <p>This page is encrypted. Type the password to read it.</p>
  <form id="form">
    <input id="password" type="password" autocomplete="current-password" placeholder="Password" autofocus />
    <button type="submit">Unlock</button>
  </form>
  <p id="error" role="alert"></p>
  <p class="small">AES-GCM 256, key from PBKDF2-SHA-256 with 310,000 rounds. The password never leaves this browser.</p>
</main>
<main id="content" hidden></main>
<script type="application/json" id="vault">${data}</script>
<script>
(function () {
  'use strict';
  var vault = JSON.parse(document.getElementById('vault').textContent);
  var encoder = new TextEncoder();
  var decoder = new TextDecoder();

  function fromBase64(text) {
    var raw = atob(text);
    var out = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }

  async function keyFrom(password, salt) {
    var base = await crypto.subtle.importKey(
      'raw', encoder.encode(password), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt: salt, iterations: 310000, hash: 'SHA-256' },
      base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  }

  function show(data) {
    document.getElementById('lock').hidden = true;
    var box = document.getElementById('content');
    box.hidden = false;
    var head = document.createElement('h1');
    head.textContent = data.title;
    box.appendChild(head);
    data.body.split(/\\n{2,}/).forEach(function (part) {
      var p = document.createElement('p');
      p.textContent = part;
      box.appendChild(p);
    });
    document.title = data.title;
  }

  document.getElementById('form').addEventListener('submit', async function (event) {
    event.preventDefault();
    var error = document.getElementById('error');
    error.textContent = '';
    try {
      var key = await keyFrom(document.getElementById('password').value, fromBase64(vault.salt));
      var plain = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: fromBase64(vault.iv) }, key, fromBase64(vault.cipher));
      show(JSON.parse(decoder.decode(plain)));
    } catch (err) {
      error.textContent = 'That password does not open this page.';
    }
  });
})();
</script>
</body>
</html>
`;
}
