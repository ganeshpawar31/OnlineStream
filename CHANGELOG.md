# Changelog

All notable changes to **OnlineStream (LocalWatch)** are documented in this file.

## [v1.1.0] - 2026-12-03

### Added
- **Collaborative Playback Controls**: Invited room participants can now play, pause, and scrub the video timeline in real time, synced back to the host and all connected viewers.
- **Video Upload Progress Screen**: Selecting or replacing a video via **Change Video** now displays a live upload overlay with filename, transferred/total bytes, progress bar, and percentage.
- **Delete Uploaded Media on Host Leave**: When the host clicks **Leave**, a confirmation modal lists uploaded room video(s) and offers **Delete & Leave** (removing the file(s) from server storage and notifying participants) or **Keep & Leave**.
- **Nickname Change & Logout**: Users can open their profile from the header to update their nickname/photo live inside a room, remove their photo, or click **Logout & Delete User Details** to clear stored profile data and exit any active room.
- **Direct Invite-Link Auto-Join**: Opening `<website>/<roomCode>` (or `/room/<roomCode>`) verifies the room, asks only for a nickname if the user has no profile yet, and joins directly; invalid or expired links redirect to the homepage.
- **Video Player Keyboard Shortcuts**: Added `F` (fullscreen), `L` (+10s forward), `K` / `Space` (play/pause), `M` (mute/unmute), and `Ctrl + M` (focus chat input).

### Fixed
- **Copy Code & Copy Link Buttons**: Added a `document.execCommand('copy')` fallback alongside `navigator.clipboard` so copying the room code or LAN share link works over non-HTTPS local Wi-Fi addresses (`http://192.168.x.x`).
- **Profile Modal Trigger**: Fixed the header profile button so clicking it opens the profile modal as expected.
- **Media Reload on Change Video**: Added cache-busting media URLs and `<video>` keying so changing videos reliably loads the new stream for all participants.

---

## [v1.0.0] - 2026-12-01

### Initial Release
- Create and join rooms via 6-character room codes over local Wi-Fi (`0.0.0.0`).
- Host-controlled video upload and HTTP Range streaming (`206 Partial Content`).
- Synchronized Socket.IO playback and real-time room chat with participant list.
- Nickname and optional avatar profile stored in browser `localStorage`.
