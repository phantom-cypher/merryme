# MERRYME — Interactive Christmas & Celebration Greeting Platform

**MERRYME** is a complete, free, responsive greeting platform for creating, personalizing, listening to, collaborating on, scheduling, and sharing interactive Christmas and all-occasion greetings.

---

## Key Features

- **Christmas-First, All-Occasion Architecture**: Rich Christmas presets, interactive snow, glowing Christmas lights garland, and festive themes alongside an extensible occasion registry (New Year, Valentine's Day, Birthdays, Easter, Mother's/Father's Day, Graduation, Anniversaries, Thank You, Hanukkah, Eid).
- **Multilingual Support (5 Languages)**: English, Twi (Akan), Ga, Ewe, and Dagbani with preserved diacritics (`ɛ`, `ɔ`, `ŋ`, `ɖ`, `ƒ`, `ɣ`, `ʋ`, `ʒ`), verified templates per relationship (`friends`, `family`, `partner`, `classmates`, `colleagues`, `customers`), and optional server-side AI translation clearly distinguished from verified translations.
- **Read-Aloud (Web Speech API)**: Honest browser voice detection per language, voice picker, speed control (`0.70x–1.35x`), and play/pause/resume/stop controls in both Studio and Reveal pages.
- **6 Interactive Reveal Experiences**: Christmas Gift Opening, 3D Wax-Sealed Envelope, Christmas Tree Reveal, Snowflake Reveal, Folded Greeting Card, and Surprise Message Reveal — plus procedural Web Audio chimes.
- **Group Greetings & Moderation**: Share contributor invite links, collect wishes, toggle contributor name visibility, moderate/approve/hide/delete wishes with creator token auth, and report spam/abuse.
- **Real Scheduled Delivery**: Node.js + SQLite (`node:sqlite`) backend scheduler with IANA time-zone awareness, edit/cancel support, and optional email dispatch.
- **Sharing, QR Codes & Exports**: Short `/g/:slug` links with dynamic Open Graph metadata, serverless `#c=...` compressed URLs, WhatsApp/Facebook/Email/SMS sharing, downloadable Gift Tag QR codes, `1200×1600` PNG export, animated video recording, offline `.html` card download, and Print/PDF.
- **Autosave, Undo/Redo & Greeting Library**: Automatic draft recovery, `Ctrl+Z` / `Ctrl+Shift+Z` undo/redo, favorite templates & cards, custom collections, safe delete confirmation, and design reuse.

---

## Development & Running

```bash
npm install

# Run tests, typecheck, and build
npm run lint
npm test
npm run build

# Run full-stack app (Node + SQLite API + built frontend)
npm start
```

For local dev with hot-reload:
```bash
npm run server   # Terminal 1: API & scheduler on http://localhost:8787
npm run dev      # Terminal 2: Vite dev server on http://localhost:5173
```

See **[DEPLOYMENT.md](./DEPLOYMENT.md)** for full deployment, environment variable, and service limitation documentation.
---

## Author & Portfolio

Built by **Bright Bentum Eshun (DEV CYPHER)** — explore more projects and technical writing at **[https://phantom-cypher.github.io/](https://phantom-cypher.github.io/)**.