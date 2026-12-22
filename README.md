<div align="center">

# ykapf.com

**My portfolio, built as something to play with rather than read.**

A pixel-art racer, a retro desktop full of pop-ups, a vending machine at a train station that hands out my projects, and a radio that keeps playing the whole way down.

### [Visit ykapf.com](https://ykapf.com/)

[![The pixel-art OutRun racer at the top of ykapf.com](docs/readme/hero.png)](https://ykapf.com/)

</div>

## What's on the site

### The racer

The site opens on a hand-drawn OutRun-style drive along a Miami coast at sunset: a red F40 with a YKAPF plate, palm trees, neon clubs and a sun that sets behind the road. The arcade HUD is live. Score, streaks, best day and commits this week all come from my real GitHub contribution numbers.

### YKAPF 95

[![The YKAPF 95 desktop buried under parody pop-ups](docs/readme/desktop.png)](https://ykapf.com/#pixel-desktop)

A Windows 95-style desktop that is immediately buried under spam. Close the pop-ups (if you can), then open the icons to find my projects, GitHub and LinkedIn. It has a working browser with parody sites, ads and a news feed, an email inbox, a bank, and a casino you play with fake chips.

### The vending machine

[![The vending machine on its station platform](docs/readme/vending.png)](https://ykapf.com/#vending)

Scroll to the Portfolio title and the camera flies through the clouds to a vending machine on a train station platform. Every snack is a project. Pick one and it types the code, the coil turns, the snack drops, and a close-up of the tray shows it land before the project opens.

Leave it alone for a bit and the camera pulls back. Express trains blur past, or a train stops and a rush-hour crowd gets off and wanders away. Above them there's a plane with a contrail, a blimp, a hot-air balloon, and a banner plane looping round with YKAPF.COM on the back.

### GTA Radio

[![The GTA Radio station wheel](docs/readme/radio.png)](https://ykapf.com/#gta-radio)

A radio wheel with stations from GTA IV, V and VI. Every station is synced to a shared clock, so everyone who tunes in hears the same song at the same moment, ad breaks and Weazel News included. The mini player follows you down the page and changes its look to match each section: neon on the racer, Windows 95 on the desktop, a departure board at the station.

### The projects

Below that there are proper write-ups, with live GitHub stats, for [GTA Radio](https://github.com/ykapf/GTAV-Radio), [Diskli](https://diskli.com), [lobbv](https://www.lobbv.com) and Kaplan Construction.

### The README card

The animated racer card on my GitHub profile comes from this repo too. `/api/readme-racer` takes a pre-rendered loop of the racer and stamps my current GitHub stats onto every frame.

## How it's built

There's no game engine and no sprite sheets. Every pixel scene is drawn in code onto a small canvas, about 480 pixels across, then scaled up with nearest-neighbour so it stays crisp.

| Folder (`src/app/components/`) | What it is |
| --- | --- |
| `retro-racer/` | The racer: road and track, the background layers, the sprites, the HUD and the pixel font |
| `pixel-desktop/` | YKAPF 95: windows, pop-ups, the browser and its pages, the ads and the casino |
| `vending/` | The station: the machine and its stock, the sky, the station, the trains, the crowd |
| `radio/` | The station list, the clock-synced schedule, the YouTube player and the pixel mini player |

| API route | Does |
| --- | --- |
| `/api/github-stats` | Fetches my GitHub contribution numbers for the racer HUD |
| `/api/repo-stats` | Star, watcher and fork counts for the project sections |
| `/api/radio-clock` | The shared clock every radio listener syncs to |
| `/api/readme-racer` | The animated GitHub profile card |

**Stack:** Next.js 16 (App Router), React, TypeScript, Tailwind CSS, HTML canvas, the YouTube IFrame API, and `sharp` for the README card. Hosted on Vercel.

## Running it locally

You need Node 24 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:3000. No environment variables are needed: the GitHub stats come from GitHub's public API.

| Script | Does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` | ESLint |
| `npm run render:readme` | Re-renders the racer loop behind the README card (`public/readme/racer.webp`) with Playwright and Chrome. Run it after changing the racer scene |

If your shell sets `NODE_ENV=production`, unset it for development (`env -u NODE_ENV npm run dev`), or Next.js will refuse to start properly.

## Credits

Code and pixel art by Yusuf Kaplan ([@ykapf](https://github.com/ykapf)).

GTA, its radio stations, station logos and music belong to Rockstar Games and their owners. The radio plays them through YouTube and is a fan project with no connection to Rockstar. The ads and websites inside YKAPF 95 are parodies.

No open-source licence is granted for this repository. Feel free to look around and learn from it, but please ask before reusing the art or the code.
