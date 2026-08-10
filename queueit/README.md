# QueueIt - Virtual Queue Management System

A MERN stack app that lets people join queues remotely instead of standing in
line (cafeteria counters, gym equipment, lab desks, etc.) and lets admins
manage those queues in real time.

## Tech stack
- MongoDB + Mongoose
- Express
- React (Create React App) + React Router
- JWT auth with bcrypt password hashing
- Polling (every 3-4 sec) for live updates instead of websockets, to keep things simple

## Folder structure
```
queueit/
  server/     -> Express API
  client/     -> React frontend
```

## Setup

### 1. Backend
```
cd server
npm install
cp .env.example .env   # then edit MONGO_URI and JWT_SECRET
npm run dev
```
Needs MongoDB running locally (or an Atlas connection string in `.env`).
Server runs on `http://localhost:5000`.

### 2. Frontend
```
cd client
npm install
npm start
```
Runs on `http://localhost:3000` and talks to the API at `localhost:5000`
(hardcoded in `src/api/api.js` — change if you deploy).

## How to use it
1. Register an account. Pick "Admin (venue manager)" if you want to manage
   queues, otherwise "User".
2. As admin: go to `/admin`, create a Venue (e.g. "Main Cafeteria"), then
   create a Queue under it (e.g. "Veg Counter").
3. As a regular user: go to the homepage, click the venue, click Join on a
   queue. You'll get a token number and see your position update every few
   seconds.
4. Back on the admin side: click the queue in the left panel, then use
   Serve Next / Skip / Pause / Reset to control it live.

## What's simplified vs. a "real" production version
- No Super Admin role — just User and Admin.
- No SMS/push notifications (would need Twilio/FCM keys and setup).
- No Google OAuth — plain email/password.
- No WebSockets — status updates via polling, good enough for a small
  number of concurrent users.
- No analytics/reporting page yet.

These were left out to keep the project realistic for a 4-week build. Notes
on what to add if extending: WebSocket-based live updates (Socket.io),
an analytics route that aggregates `Queue.entries` by day, and a
notifications collection tied to FCM tokens.

## Known rough edges (be aware before a demo)
- If two admins hit "Serve Next" at the same exact moment there's no lock,
  so there's a tiny race condition possible on the `nowServingToken` update.
- Leaving a queue removes the entry entirely rather than keeping history —
  fine for a demo, would need a `left` status if you want full audit history.
- Frontend API URL is hardcoded to localhost, needs an env var for deployment.
