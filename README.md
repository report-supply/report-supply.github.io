# Jubail Supply Info

A community-reported supplier directory for Jubail, Saudi Arabia — helping workers check Good suppliers and avoid Bad/Fraud suppliers before joining or paying anything.

**Live site:** https://report-supply.github.io/

> Together, we will help to get jobs.

## What it shows

- **Good suppliers** and **Bad / fraud suppliers** lists, switched with pill buttons in the header.
- Compact single-line rows; long names slide after a short pause.
- Tap any row to expand: Supply Photo, Location, Contact info, and Channel Link placeholders (filled in as details are reported).
- Labels: blue **TRUSTED** with shield for verified good suppliers, red **FRAUD** for critical fraud, yellow icons for other bad suppliers.
- Fuzzy search (partial words and small typos match, e.g. "Fah te" finds "Fahim Tech") with an A–Z sort button inside the search bar.
- Light theme by default, dark theme toggle, responsive for small phones, large phones, tablets, laptops, PC (two-column list) and large monitors.
- Welcome popup on every open/refresh, privacy policy in the footer, total visit counter, and a sticky "Join us" WhatsApp channel button.
- "Want to add more suppliers? Report us." opens the [submit page](https://report-supply.github.io/submit/) — report a Good or Bad/Fraud supplier there and a success popup confirms it, no redirect.

## Maintaining the lists

Supplier data lives outside `index.html`:

- `supplylist/good.js` — Good suppliers (`var GOOD`)
- `supplylist/bad.js` — Bad / fraud suppliers (`var BAD`)

`index.html` loads both files with script tags. To add or edit a supplier, edit the matching file in `supplylist/` — each entry is `[name, description, phone, critical, location, channelLink, "", label]` and only the name is required. The format is also documented at the top of each file.

## Contributing

Lists are based on community reports. To add or correct a supplier, use the [submit page](https://report-supply.github.io/submit/), or report via WhatsApp or email from the site's developer card.

**Privacy policy:** The author is not responsible for any negative reports; all lists are based on community reports. Always verify a supplier yourself before joining or paying anything.

## Developer

- **Habibullah Muaz**
- WhatsApp: +966 57 049 3263
- Email: ksa.official.report@gmail.com

Made with ❤️ from Bangladesh. © All Rights Reserved.

## Changelog

Full version, commit and publishing-date history: [`changelog.txt`](changelog.txt) (live: https://report-supply.github.io/changelog.txt).

**Rule for every future push:** also add a new line at the end of `changelog.txt` in the same push — new version, publishing date/time (Asia/Riyadh), commit and change, one entry per line. Version rule: v1.0.0 was the initial release; a new publishing day bumps the minor version, each push on the same day bumps the patch version, and the major version bumps only for a big redesign decided by Muaz. A push's own commit hash is unknown before committing, so write `(pending)` for it and fill in the real hash on the next push.
