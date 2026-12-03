# CampFire

An animated, faith-filled multiplayer party game arcade built for remote friend groups to play together in real time, keep daily streaks alive, and compete on shared group leaderboards.

## Features

- **Real-Time Multiplayer Rooms**: Create or join rooms with a 4-character room code, choose game modes, difficulty levels (`easy`, `medium`, `hard`), and round counts, or play solo.
- **5 Party Game Modes**:
  - **Bible Trivia** — Timed speed quiz with power-ups (`50/50`, `2x Boost`, `Time Freeze`) and in-game answer streak multipliers.
  - **Scripture Riddles** — Progressive 4-clue reveal system where faster guesses earn higher points.
  - **Who Said It?** — Guess which biblical figure spoke the quote.
  - **Emoji Pictionary** — Decode scripture stories and concepts from emoji clues.
  - **Skribbl** — Real-time drawing and guessing with friends.
- **Groups (Tribes) & Leaderboards**: Create or join a group via invite code and compete on daily streak, longest streak, total points, and games played.
- **Friends, Chat & 1v1 Challenges**: Add friends, send direct messages, and play turn-based challenges (**Trivia Blitz**, **Tic-Tac-Toe**, and **Word Duel**).
- **Onboarding & Progression**: Firebase authentication (with local demo sign-in support), customizable avatars, faith-based nickname generator, and achievements.

## Tech Stack

- **Client**: React 19, TypeScript, Vite, Tailwind CSS v4, Framer Motion, Lucide React, Socket.IO Client, Firebase
- **Server**: Node.js, Express, TypeScript (`tsx`), Socket.IO, Firebase Admin

## Project Structure

```text
.
├── client/          # React + Vite frontend
├── server/          # Express + Socket.IO backend
├── firebase.json    # Firebase configuration
├── SRS.md           # Software Requirements Specification
└── package.json     # Root workspace scripts
```

## Getting Started

### 1. Install dependencies

```bash
npm run install:all
```

### 2. Configure environment variables

Copy the example environment files and fill in your credentials:

```bash
cp client/.env.example client/.env.local
cp server/.env.example server/.env.local
```

- **Client** (`client/.env.local`): `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`
- **Server** (`server/.env.local`): `PORT`, `CLIENT_ORIGIN`, `FIREBASE_SERVICE_ACCOUNT_JSON` (or `GOOGLE_APPLICATION_CREDENTIALS`), `FIREBASE_PROJECT_ID`

### 3. Run in development

```bash
npm run dev
```

### 4. Build for production

```bash
npm run build
```

## Deploying Client to GitHub Pages

A GitHub Actions workflow is included at `.github/workflows/deploy-pages.yml` to build and deploy `client/` to `https://goodnewscodes.github.io/CampFire/`.

1. **Enable GitHub Pages**: In your repository, go to **Settings → Pages → Build and deployment**, and set **Source** to **GitHub Actions**.
2. **Add Repository Secrets**: Go to **Settings → Secrets and variables → Actions** and add:
   - `VITE_API_URL` — Public URL of your deployed backend server (e.g. `https://your-server.onrender.com`)
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
3. **Configure Backend & Firebase**:
   - Set `CLIENT_ORIGIN=https://goodnewscodes.github.io` on your backend server so CORS and Socket.IO allow requests from GitHub Pages.
   - Add `goodnewscodes.github.io` to **Firebase Console → Authentication → Settings → Authorized domains**.
4. **Deploy**: Push to `main` (or trigger **Actions → Deploy Client to GitHub Pages → Run workflow**).

## License

This project is licensed under the [MIT License](LICENSE).
