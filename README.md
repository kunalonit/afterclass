# afterclass.

"No rules of the classroom. Just us." — a clean, modern social networking site for a private community of school friends and old classmates, with a playful Windows-XP taskbar and floating Messenger windows kept as a nod to the old days. Built with **only HTML, CSS and vanilla JavaScript**. No frameworks, no build step, no external assets.

## Run it

Serve the folder with any static server (ES modules/localStorage need a real origin):

```bash
cd the-circle
python3 -m http.server 8000 --bind 0.0.0.0
# then open http://localhost:8000
```

Click **“Enter with demo account”** (or log in / register with any details) to jump straight in as Aarav Mehta, Class of 2012 admin.

## Project structure

```
the-circle/
├── index.html          # Auth screens, app shell, taskbar, dock/toast/modal roots
├── css/
│   └── style.css       # All styling: FB-blue panels, XP windows, taskbar, responsive rules
└── js/
    ├── data.js         # Seed data: classmates, posts, chats, polls, tracks, albums, achievements
    ├── store.js        # localStorage persistence + shared helpers (DB, esc, points…)
    ├── components.js   # Reusable HTML builders: avatars, post cards, polls, user cards…
    ├── pages.js        # One template function per page/route
    └── app.js          # Router, auth, all click handlers, messenger dock, toasts, modals, player, admin
```

## What's inside

- **Redesigned homepage** — dark-blue header with pill search, left sidebar nav + The Lounge, circular story rings, "What's happening?" composer (Photo/Video/Feeling), Online Friends + Latest Notifications right rail
- **Login / registration** — clean sign-in card on a blue gradient (demo: `demo@afterclass.school`)
- **Simplified home** — focused three-column feed (sidebar nav · stories/composer/posts · online friends) with photo/video/feeling composer tools and like/comment/share
- **Mobile app layout + PWA** — under 900px the desktop rails/taskbar are replaced by a fixed bottom tab bar (Home · Friends · Create · Chats · Profile), full-width posts, scroll-snap story rings and full-screen chats with a back button; `manifest.webmanifest`, app icons (`icons/`) and a cache-first `sw.js` service worker make it installable and work offline
- **Real accounts (backend)** — Node + PostgreSQL auth server (`server/`, see `BACKEND.md`): registration with email verification, secure hashed-password login with HttpOnly sessions, password recovery, automatic profile creation, and Row Level Security so users can only touch their own profile. Run with `npm run migrate && npm start`, or `docker compose up`
- **2004 masthead & About** — full-width dark-blue header with a centered `[ afterclass ]` wordmark, small login/register/about links beneath it and a thin blue navigation strip below (search and account controls flank the wordmark in-app); the About page uses the classic two-column layout — narrow login panel left, centered `[ About ]` heading and bordered sections with dark-blue title bars (The Project, The People — Kunal, Founder & Creator, Contact Us) plus an About · Contact · Terms · Privacy footer, all on white with compact type
- **Clean minimal home** — flat white surfaces, thin borders and no gradients/shadows; the feed is one centered column (side rails removed on Home) with quiet stories and composer, while the classic masthead, XP taskbar and floating Messenger stay
- **Profiles** — covers, moods, photo wall, friends preview, message & friend actions
- **Friends** — requests, outgoing, searchable classmate grid
- **Messenger** — full chat page plus floating MSN-style dock windows, group chats, nudges, smileys, typing indicators and auto-replies
- **Memory Lane** — albums, lightbox with prev/next, like photos, upload real photos or pick scenic stand-ins, create albums
- **Notifications** — MSN popup toasts and unread badges
- **Customize profile** — live preview of name, mood, status (online/away/busy/invisible), colours, cover scene, hobbies
- **Admin dashboard** — stats, activity chart, moderation queue, member management (ban/promote), announcements, site toggles
- **XP taskbar** with Start menu and live clock

- **Profile pictures** — upload with a drag-to-crop, zoomable square cropper (Settings → Profile Picture or the profile page); photos show everywhere avatars appear
- **Stories** — 24-hour photo/video stories with rings on avatars, a segment-progress viewer, ♥ likes, viewer lists, replies that land as DMs, per-story privacy, close-friends controls and a private archive
- **Direct messages, upgraded** — emoji picker, animated sticker-GIFs, photo uploads and scene photos, per-message reactions, ✓✓ read receipts (incl. "Seen by…" in groups), typing indicators and presence dots in chats and the floating messenger dock

Everything persists in `localStorage` — your posts, messages and photos survive a refresh. Use **Settings → Reset demo data** to start over.

## Design notes

- **Polish pass:** Segoe UI/Tahoma type at 13.5px, a consistent 16px spacing rhythm, sticky blue header, uppercase panel labels, layered soft shadows, refined bevel buttons with press states, blue-gradient chat bubbles, and tuned responsive breakpoints — strictly blue & white
- Tahoma/Verdana, `#3b5998` Facebook blue, beveled XP buttons, gradient title bars with min/max/close glyphs
- Status dots: green online, amber away, red busy, grey invisible
- Fully responsive: three columns collapse gracefully to a single mobile column
- “Photos” are gradient scene illustrations (🏏 🚂 🎓…) so the site works offline with zero image assets — real uploads replace them instantly
