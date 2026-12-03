# Truth Tribe Games — Software Requirements Specification (SRS)

## 1. Vision
An animated, **Vibrant Game-Show Arcade** web application built for a remote Christian friend group chat. Friends can play together in real time regardless of location, keep personal & group streaks alive, and compete on a shared group streak leaderboard.

## 2. Onboarding, Identity & Groups
- **Sign in with Google**: Real Google Identity Services (OAuth) sign-in when `GOOGLE_CLIENT_ID` is configured, plus a seamless **Demo Google Sign-In** mode for local testing without external keys.
- **Faith-Based Nickname Picker**: Upon first sign-in, players receive curated, shuffleable faith-based nickname suggestions (e.g., *BraveDeborah*, *JoyfulJoshua*, *WiseSolomon*, *ShiningEsther*) that they can accept or customize.
- **Optional Group (Tribe) Membership**: Players can create a Group, join an existing Group via invite code, or skip to play directly. Joining a Group places them on that Group's competing **Streak Leaderboard**.

## 3. Primary Streak System (Group Competition)
- **Daily Streak**: Playing a live game or completing a round increments the player's daily streak (with UTC-day tracking and longest-streak records).
- **Competing Group Leaderboard**: Within any Group, members are ranked by their active daily streak, longest streak, and total Tribe Points—creating friendly daily competition right alongside live game scores.
- **In-Game Answer Streaks**: Consecutive correct answers in live games build a fire combo multiplier (`1x` → `1.25x` → `1.5x` → `2x`).

## 4. Real-Time Multiplayer & Core Games
- **Live Rooms**: Host creates a room with a 4-character code & shareable link, selects the game mode, round count, and difficulty, and watches friends join in an animated lobby with live emoji reactions.
- **Game 1 — Live Bible Trivia / Speed Quiz**:
  - Kahoot-style timed rounds with animated countdowns and speed-based scoring.
  - **Power-Ups** (1 use per match each): `50/50` (eliminates 2 wrong options), `2x Boost` (doubles points for the round), and `Time Freeze` (pauses personal countdown pressure / grants bonus time).
  - **Streak Multipliers** for consecutive correct answers.
- **Game 2 — Scripture Riddles & "Who Am I?"**:
  - Progressive 4-clue reveal system (Clue 1 = 1000 pts, Clue 2 = 750 pts, Clue 3 = 500 pts, Clue 4 = 250 pts) + speed bonus.
  - Players race to type or select the answer as clues unlock every few seconds; fewer hints used = higher score.
  - Animated reveal of the answer, Bible reference, and round standings.
