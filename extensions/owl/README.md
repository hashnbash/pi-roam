# Pi Roam Owl

[Night Owl](https://github.com/sdras/night-owl-vscode-theme) for Pi Roam, with a sidebar built around your projects.

<picture>
  <source media="(prefers-color-scheme: light)" srcset="docs/screenshots/light-owl.png">
  <img alt="Pi Roam Owl with three projects in the sidebar and a TypeScript example in the active session" src="docs/screenshots/night-owl.png">
</picture>

- [Night Owl](docs/screenshots/night-owl.png) in dark, [Light Owl](docs/screenshots/light-owl.png) in light, code included
- [Geist](https://vercel.com/font) for text, Geist Mono for code
- Projects with their sessions, sortable, one click to a new one
- Your installed plugins in the sidebar
- Transcript follows new text near the end, stays put further up
- A mark for each message you sent, left of the transcript: hover to read it, click to go there
- Keyboard shortcuts for panels and tabs

## Install

**Plugins → Add plugin**, then select the `extensions/owl` folder in your local clone of [hashnbash/pi-roam](https://github.com/hashnbash/pi-roam). Requires Pi Roam 1.10+.

## Project sidebar

**New** in the sidebar uses the current chat’s working folder, or the default folder on the start screen.
Owl opens the composer in the matching project (same machine and full path), creating one named after the folder if needed.
Use **+** beside **No project** to start a chat outside any project. Scratch folders stay temporary. Existing chats aren’t moved.

| Sort projects | Manage sessions |
| --- | --- |
| ![Project sorting menu with Alphabetical, Last updated and Last created](docs/screenshots/sort.png) | ![Session menu showing shortcuts for Pin, Rename, Archive and Delete](docs/screenshots/menu.png) |
| Sort by name or activity. Use **+** beside a project to start a session there. | Open **⋯** on a session, then press **P** to pin it or **R** to rename it. |

## Shortcuts

| Command | Keys |
| --- | --- |
| Open settings | ⌘ , |
| Toggle files | ⌘ ⇧ E |
| Toggle changes | ⌘ ⇧ G |
| Toggle terminal | ⌃ ` |
| Toggle sidebar | ⌘ B |
| Close focused tab | ⌘ W |
| Open session 1 to 9, from the top of the sidebar | ⌘ 1 to ⌘ 9 |

Rebind: **Your preferences → Keyboard shortcuts**

While a session's menu is open (⋯ or right click); these can't be rebound:

| Item | Key |
| --- | --- |
| Pin or Unpin | P |
| Rename | R |
| Archive | A |
| Delete… | ⌫ |

## Develop

```sh
npm install --ignore-scripts
npm run format
npm run check
npm test

# In a real browser
npx playwright install chromium-headless-shell
CHROMIUM_BIN=<path to Chromium> npm run test:browser
```

## License

MIT

- Colors: [Night Owl](https://github.com/sdras/night-owl-vscode-theme) by [Sarah Drasner](https://github.com/sdras), MIT
- Fonts: [Geist and Geist Mono](https://github.com/vercel/geist-font) by Vercel, [OFL 1.1](fonts/OFL.txt)
