# ☁️ Cloudpad — Writing Island

A cozy 3D writing game built with [Three.js](https://threejs.org/) and [Vite](https://vite.dev/). Write a few lines, decorate your island, or take a fishing break between paragraphs.

## Run locally

With [Bun](https://bun.sh/) installed, run these commands from the project folder:

```sh
bun install
bun run dev
```

Open [localhost:3001](http://localhost:3001) in a browser with WebGL enabled.

## How to play

Start typing in the notebook, or choose **Inspire me** for a story prompt. Each word earns **1 XP and 1 coin**. Every 50 XP, you level up and earn 10 bonus coins.

Drag to rotate the island and use **+** and **−** to zoom. Click a landmark to visit it:

- **Lighthouse** — Check your quests and claim rewards.
- **Cottage** — Spend coins on flowers, ducks, and other decorations.
- **Pier** — Cast a line and press **Space** or tap **Reel** when the float reaches the green zone.

Your notebook and island progress save automatically in your browser. To keep a separate copy of a page, open the book menu and choose **Download**.

## Production build

```sh
bun run build
bun run preview
```

The build goes into `dist/`. The preview command serves it locally.
