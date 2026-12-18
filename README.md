# ☁️ Cloudpad

A cozy browser notebook for quick notes, messy drafts, and stories that start with “what if?”

- **Make it yours.** Write in an illustrated notebook, or bring back the original pixel landscape and hot-air balloon with **Settings → Appearance → Pixel classic**.
- **Visit Writing Island.** Pick **Writing Island (3D)** in Appearance to earn XP and coins as you type. Visit the lighthouse for quests, shop for decorations, or fish at the pier. The 3D view uses WebGL 2.
- **Keep ideas on separate pages.** Jump between drafts with the colorful bookmark tabs. Each page has its own undo history.
- **Get unstuck.** Open **Magic** (`Ctrl+K` / `⌘K`) for a story prompt, or set a word goal and watch your garden bloom as you write.
- **Say hi to Mochi.** The notebook’s resident cat wakes up when you type. Click or tap Mochi to say hello.

## Run locally

With [Bun](https://bun.sh) installed:

```sh
bun install
bun run dev
```

Open [localhost:3001](http://localhost:3001). For a production build, run `bun run build`; `bun run preview` serves the built app.

## Where your notes live

Cloudpad autosaves each page to IndexedDB in your browser. Notes aren’t synced across devices, and clearing site data removes them. Use **Save** to download a copy of the current page.
