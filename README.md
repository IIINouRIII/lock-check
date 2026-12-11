# Lock Check

A page behind a password. Write a page, choose a password, and download one
HTML file. The file holds only ciphertext. Host it on GitHub Pages, any static
host, or keep it on a USB stick.

Live: https://iiinouriii.github.io/lock-check/

## Why this exists

GitHub Pages cannot publish a private site: a Pages site is public even when its
repository is private. Private Pages need GitHub Enterprise Cloud. This tool
takes the other way: the page is public, but its content is encrypted. The host
serves noise. Only a person with the password reads the text.

## How it works

1. The password goes through PBKDF2-SHA-256 with 310,000 rounds. The result is
   an AES-GCM 256 key.
2. A random 16-byte salt and a random 12-byte IV go with each page. The title
   and the text are encrypted together as JSON.
3. The file you get is one HTML page: the ciphertext in a `script` tag, a
   password field, and a small inline script that derives the key and decrypts.

Everything runs in the browser. There is no server, no account and no upload.
The password never leaves the tab.

## Use

Open `docs/index.html` (or the live site), fill in the title and the text,
type the password twice, then press **Create the locked page**. The browser
downloads `locked.html`. Put it anywhere:

- a repository with GitHub Pages,
- any static host,
- a shared folder or a USB stick.

The file needs a secure context (`https://` or `localhost`) or a local file,
because browsers only give `crypto.subtle` there.

## Limits, said plainly

- **Lose the password, lose the text.** There is no reset and no copy.
- **An attacker can guess offline.** They have the file. A short or common
  password falls quickly. Use a long sentence, not a short puzzle.
- **The length is visible.** Ciphertext length shows roughly how much text the
  page holds. A very short note is easy to spot.
- **The host sees visits.** GitHub logs requests like any host.
- **No multi-user access.** One page, one password. Change the text means
  create the page again.

This is not a login system. It is a sealed file.

## Tests

- Native: `node --test tests/lock.test.mjs` in Node 22 or newer (the same module
  runs in the browser through WebCrypto).
- Browser: open `docs/tests.html`. It checks the crypto and opens a real
  generated page in a frame, then tries a wrong and the right password.

## Why no C++ core

The other tools here keep their core in freestanding C++ and compile it to
WebAssembly. This one does not, on purpose: WebCrypto is audited browser code.
A hand-written AES-GCM in wasm would be slower to trust and slower to review.
The job needs correct crypto, not a new cipher.

## Files

- `docs/index.html` — the tool.
- `docs/lock.js` — key derivation, encryption, page builder (ES module).
- `docs/tests.html` — browser tests.
- `tests/lock.test.mjs` — the same checks in Node.

MIT license.
