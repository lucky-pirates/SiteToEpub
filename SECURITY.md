# Security policy

## Reporting a vulnerability

Please report security issues **privately**, not as a public issue.

Use GitHub's private vulnerability reporting: go to the **Security** tab of this
repository and choose **Report a vulnerability**. That opens a private thread
visible only to the maintainer.

Please include what you can: which version, which browser, what an attacker
controls, and the steps to reproduce. A page that demonstrates the problem is
worth more than a description — see `test/pages/hostile.html` for the shape of
one.

There is no bounty. Reports are handled by one person in their own time, so
expect a reply in days rather than hours.

## What counts

The interesting trust boundary runs **from a hostile web page, through the
generated EPUB, into the reader application** that opens it. The extension reads
pages the user chooses to save, and those pages are entirely attacker-controlled.

Things worth reporting:

- Content from a saved page escaping the sanitiser into the generated XHTML —
  any element, attribute or URL scheme that should not have survived.
- Anything that makes the extension write a file outside the chosen folder, or
  under a name the user did not agree to.
- A way to make the extension fetch addresses the user never chose, or to make
  it send page content anywhere.
- Page JavaScript reaching anything in the extension's isolated world or its
  privileged contexts.
- A way to make translation, image fetching or pagination act on something other
  than the article being saved.

Things that are known and are not findings:

- The extension injects article detection into every page the user visits in
  order to colour its toolbar icon. It runs in an isolated world, so page
  JavaScript cannot reach it. This is a deliberate trade for that one feature.
- `host_permissions` covers all sites. The reasons are in
  `store/permissions.md`.
- Translation sends text to the browser's own on-device translator. That is the
  feature.

## How the generated book is kept clean

Worth knowing before you go looking, because it is where the interesting bug was.

The content script marks the places where images and translatable text belong,
using placeholder strings, and the service worker substitutes the real values
back in afterwards. That substitution happens on already-serialised XHTML, which
means it bypasses the serialiser's own quoting. Two things keep it safe:

1. **The placeholders carry a random component, generated per run.** A page can
   put a literal placeholder into its own text or into an attribute value, but
   it cannot guess the run's token, so the forgery never matches and stays inert
   text.
2. **The substitution escapes `"` as well as `&`, `<` and `>`.** Even if a
   substitution did land inside an attribute value, it could not break out of
   it.

Earlier versions had only a fixed placeholder and did not escape the quote,
which let a crafted page get its own attribute — an `onload`, for instance —
into the saved book. `test/pages/hostile.html` reproduces that attack; against
a current build the only attributes left in the document are the extension's
own.

## Supported versions

Only the latest release is supported. There are no backports.
