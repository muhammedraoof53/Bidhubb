# 🪐 BidHub — Auction the Universe

A deep-space themed auction/bidding platform (eBay-style) built as a fully client-side web app — no server required.

## 🚀 Live Demo

Deploy instantly to **GitHub Pages** — no build step, no dependencies.

## 📁 Project Structure

```
bidhub/
├── index.html          ← Main SPA entry point
├── css/
│   └── style.css       ← Deep space galaxy theme
├── js/
│   ├── space.js        ← Animated star/nebula canvas
│   └── app.js          ← Full app logic (auth, bidding, routing)
├── data/
│   └── db.json         ← Demo database (users + products)
└── README.md
```

## ✨ Features

- **🌌 Deep Space UI** — Animated star field with depth parallax, shooting stars, nebula glows
- **🪐 3D Hero Scene** — Floating planet, rings and moon that tilt with your cursor
- **🖼️ Real Product Photos** — Listings show actual photos with a realistic hover-tilt and zoom
- **🔐 Login & Register** — Session-based auth with demo accounts
- **🏷️ Auction Listings** — 8 product categories, live countdown timers
- **🚀 Bidding System** — Place bids, Buy Now, bid history
- **💜 Watchlist** — Save items, persisted in localStorage
- **📊 Dashboard** — Track your bids, wins, and balance
- **➕ Create Listings** — List your own items for auction
- **🔍 Search & Filter** — Search by keyword, filter by category, sort

## 🔑 Demo Accounts

| Email | Password |
|-------|----------|
| `demo@bidhub.space` | `password` |
| `nebula@bidhub.space` | `demo123` |
| `stardust@bidhub.space` | `demo123` |
| `cosmic@bidhub.space` | `demo123` |

## 📦 Deploy to GitHub Pages

1. Create a new GitHub repository (e.g., `bidhub`)
2. Upload all files maintaining the folder structure
3. Go to **Settings → Pages**
4. Set source to **Deploy from a branch → main → / (root)**
5. Your site will be live at `https://yourusername.github.io/bidhub/`

> ⚠️ **Note:** This is a frontend-only demo. Data resets on page refresh (except watchlist, which persists in localStorage). For production, connect to a real backend (Node.js/Firebase/Supabase).

## 🛠️ Tech Stack

- Vanilla HTML, CSS, JavaScript — zero dependencies
- Google Fonts (Inter)
- Canvas API for the animated, depth-parallax space background
- CSS 3D transforms for the hero planet scene and tilting product cards
- localStorage for watchlist persistence
- sessionStorage for login sessions

## 🎨 Design System

| Token | Value |
|-------|-------|
| Primary | `#7c3aed` (Pulsar Violet) |
| Accent | `#06b6d4` (Nova Cyan) |
| Highlight | `#fbbf24` (Stardust Gold) |
| Display Font | Inter |
| Body Font | Inter |

---

Built with ♥ for the cosmos.
