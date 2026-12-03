# OnlineStream (LocalWatch)

A real-time local-network synchronized video streaming and watch-party application. Host a room from your computer, share the link or 6-character room code with friends over Wi-Fi, watch videos together in sync, and chat in real time.

---

## 📦 Versions & Downloads

Download any release directly from GitHub ([All Releases & Tags](https://github.com/ganeshpawar31/OnlineStream/tags)):

| Version | Release Date | Highlights | Direct Downloads |
| :--- | :--- | :--- | :--- |
| **v1.1.0** *(Latest)* | 2026-12-03 | Guest pause & scrub sync, upload progress screen, delete-on-leave prompt, profile nickname edit & logout, direct invite-link auto-join, keyboard shortcuts, HTTP LAN copy fix | [Download ZIP](https://github.com/ganeshpawar31/OnlineStream/archive/refs/tags/v1.1.0.zip) • [Download TAR.GZ](https://github.com/ganeshpawar31/OnlineStream/archive/refs/tags/v1.1.0.tar.gz) • [Release Notes](https://github.com/ganeshpawar31/OnlineStream/releases/tag/v1.1.0) |
| **v1.0.0** | 2026-12-01 | Initial release: room creation/joining, LAN HTTP Range video streaming, host playback sync, live chat, participant list, local profiles | [Download ZIP](https://github.com/ganeshpawar31/OnlineStream/archive/refs/tags/v1.0.0.zip) • [Download TAR.GZ](https://github.com/ganeshpawar31/OnlineStream/archive/refs/tags/v1.0.0.tar.gz) • [Release Notes](https://github.com/ganeshpawar31/OnlineStream/releases/tag/v1.0.0) |

> See [CHANGELOG.md](./CHANGELOG.md) for the full list of changes in each version.

---

## ✨ Features

- **Room Management & Direct Invite Links**
  - Create a room or join with a 6-character code.
  - Share direct links (`http://<host-lan-ip>:5000/<ROOM_CODE>`): guests without a profile are only asked for a nickname and join the room automatically; invalid/expired links redirect to the homepage.
  - Reliable **Copy Code** and **Copy Link** buttons (with HTTP LAN clipboard fallback).
- **Synchronized Video Streaming**
  - Stream local video files (`MP4`, `WebM`, `OGG`, `MKV`, `MOV`, `AVI`) via HTTP Range requests (`206 Partial Content`).
  - Both host and invited participants can play, pause, and scrub the progress bar in sync.
  - Live **Uploading Video...** screen with byte counter and percentage progress bar when selecting or replacing a video via **Change Video**.
  - Host **Delete & Leave** confirmation modal to optionally delete uploaded room video(s) from server storage when exiting.
- **Profiles & Real-Time Chat**
  - Customize nickname and optional profile picture (updated live for everyone in the room).
  - **Logout & Delete User Details** option inside the profile modal to clear saved browser details and leave any active room.
  - Live room chat with participant list and system notifications.

---

## ⌨️ Video Player Keyboard Shortcuts

| Key | Action |
| :--- | :--- |
| `F` | Toggle Fullscreen |
| `K` or `Space` | Play / Pause (synced with room) |
| `L` | Skip forward 10 seconds (synced with room) |
| `M` | Mute / Unmute |
| `Ctrl + M` | Focus chat message box |

---

## 🛠️ Tech Stack

- **Frontend**: React 19, Vite 6, Tailwind CSS 4, Lucide Icons, Socket.IO Client
- **Backend**: Node.js, Express 5, Socket.IO, Multer

---

## 🚀 Getting Started

### 1. Install Dependencies
```bash
cd server && npm install
cd ../client && npm install
```

### 2. Build Frontend & Start Server
From the project root:
```bash
npm run build
npm start
```
The server starts on port `5000` (`0.0.0.0`) and prints your local machine URL (`http://localhost:5000`) and LAN URL (`http://<your-lan-ip>:5000`) for friends on the same Wi-Fi network.

### Development Mode (Optional)
Run backend and Vite dev server separately:
```bash
# Terminal 1 (Backend)
cd server && npm start

# Terminal 2 (Frontend with hot reload)
cd client && npm run dev
```
