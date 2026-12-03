const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const roomStore = require('../services/roomStore');
const { getLocalIpAddress } = require('../utils/network');

// Uploads directory
const UPLOADS_DIR = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Multer storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOADS_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, 'media-' + Date.now() + '-' + Math.round(Math.random() * 1e9) + ext);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 * 1024 }, // 5GB
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('video/') || file.originalname.match(/\.(mp4|webm|ogg|mkv|mov|avi)$/i)) {
      cb(null, true);
    } else {
      cb(new Error('Unsupported media format. Use MP4, WebM, or OGG.'));
    }
  }
});

// Host LAN config
router.get('/config', (req, res) => {
  const hostLanIp = getLocalIpAddress();
  const port = process.env.PORT || 5000;
  res.json({ hostLanIp, port, baseUrl: `http://${hostLanIp}:${port}` });
});

// Create Room
router.post('/rooms', (req, res) => {
  let { nickname, profilePicture } = req.body;
  if (!nickname || typeof nickname !== 'string' || !nickname.trim()) {
    return res.status(400).json({ error: 'Nickname is required.' });
  }
  const { room, hostUserId } = roomStore.createRoom(nickname.trim(), profilePicture || null);
  const hostLanIp = getLocalIpAddress();
  const port = process.env.PORT || 5000;
  res.json({
    roomId: room.roomId,
    hostId: hostUserId,
    hostLanIp,
    shareUrl: `http://${hostLanIp}:${port}/${room.roomId}`,
    room
  });
});

// Join Room
router.post('/rooms/:roomId/join', (req, res) => {
  const { roomId } = req.params;
  let { nickname, profilePicture } = req.body;
  if (!nickname || typeof nickname !== 'string' || !nickname.trim()) {
    return res.status(400).json({ error: 'Please enter a nickname.' });
  }
  const result = roomStore.joinRoom(roomId, nickname.trim(), profilePicture || null);
  if (result.error) {
    return res.status(result.status || 400).json({ error: result.error });
  }
  const hostLanIp = getLocalIpAddress();
  const port = process.env.PORT || 5000;
  res.json({
    userId: result.userId,
    roomId: result.room.roomId,
    shareUrl: `http://${hostLanIp}:${port}/${result.room.roomId}`,
    room: result.room
  });
});

// Host Authorization Middleware for Uploads
const verifyHostAuth = (req, res, next) => {
  const { roomId } = req.params;
  const userId = req.headers['x-user-id'];
  const room = roomStore.getRoom(roomId);
  if (!room) return res.status(404).json({ error: 'Room not found.' });
  if (room.hostId !== userId) {
    return res.status(403).json({ error: 'Only the room host can select or upload media.' });
  }
  req.room = room;
  next();
};

// Upload Local Media File (Host only)
router.post('/rooms/:roomId/media', verifyHostAuth, upload.single('media'), (req, res) => {
  const { roomId } = req.params;
  const room = req.room;
  if (!req.file) return res.status(400).json({ error: 'No media file was uploaded.' });

  const mediaData = {
    id: 'media_' + Date.now(),
    originalName: req.file.originalname,
    fileName: req.file.filename,
    filePath: req.file.path,
    mimeType: req.file.mimetype || 'video/mp4',
    size: req.file.size
  };

  roomStore.updateMedia(roomId, mediaData);
  res.json({ message: 'Media selected successfully.', media: mediaData, room });
});

// Delete Uploaded Media Files for a Room (Host only)
router.delete('/rooms/:roomId/media', verifyHostAuth, (req, res) => {
  const { roomId } = req.params;
  const room = req.room;
  const resolvedUploadsDir = path.resolve(UPLOADS_DIR);

  const filesToCheck = [];
  if (Array.isArray(room.uploadedFiles)) {
    filesToCheck.push(...room.uploadedFiles);
  }
  if (room.currentMedia && !filesToCheck.some(f => f.filePath === room.currentMedia.filePath)) {
    filesToCheck.push(room.currentMedia);
  }

  const deletedFiles = [];
  const seenPaths = new Set();

  for (const media of filesToCheck) {
    if (!media?.filePath) continue;
    const resolvedPath = path.resolve(media.filePath);
    if (seenPaths.has(resolvedPath)) continue;
    seenPaths.add(resolvedPath);

    const relative = path.relative(resolvedUploadsDir, resolvedPath);
    if (relative.startsWith('..') || path.isAbsolute(relative)) {
      continue;
    }

    if (fs.existsSync(resolvedPath)) {
      try {
        fs.unlinkSync(resolvedPath);
        deletedFiles.push(media.originalName || media.fileName);
      } catch (err) {
        console.error('Failed to delete uploaded media file:', resolvedPath, err.message);
        return res.status(500).json({ error: 'Failed to delete uploaded media file from disk.' });
      }
    }
  }

  roomStore.clearMedia(roomId);

  const io = req.app.get('io');
  if (io) {
    io.to(room.roomId).emit('media_updated', {
      media: null,
      playbackState: room.playbackState
    });
  }

  res.json({
    message: 'Uploaded media deleted.',
    deletedCount: deletedFiles.length,
    deletedFiles,
    room
  });
});

// Stream Media (HTTP Range Requests + Path Security)
router.get('/rooms/:roomId/media', (req, res) => {
  const { roomId } = req.params;
  const room = roomStore.getRoom(roomId);
  if (!room) return res.status(404).json({ error: 'Room not found.' });
  if (!room.currentMedia) return res.status(404).json({ error: 'No media selected for this room.' });

  const resolvedPath = path.resolve(room.currentMedia.filePath);
  const resolvedUploadsDir = path.resolve(UPLOADS_DIR);
  const relative = path.relative(resolvedUploadsDir, resolvedPath);

  if (relative.startsWith('..') || path.isAbsolute(relative)) {
    return res.status(403).json({ error: 'Access denied: Invalid media path.' });
  }

  if (!fs.existsSync(resolvedPath)) {
    return res.status(404).json({ error: 'Media file is no longer available on host.' });
  }

  const stat = fs.statSync(resolvedPath);
  const fileSize = stat.size;
  const range = req.headers.range;

  if (range) {
    const parts = range.replace(/bytes=/, "").split("-");
    let start = parseInt(parts[0], 10);
    let end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;

    if (isNaN(start)) {
      start = Math.max(0, fileSize - (parseInt(parts[1], 10) || 0));
      end = fileSize - 1;
    }

    if (isNaN(start) || isNaN(end) || start < 0 || start >= fileSize || end >= fileSize || start > end) {
      res.status(416).set('Content-Range', `bytes */${fileSize}`);
      return res.end();
    }

    const chunksize = (end - start) + 1;
    const stream = fs.createReadStream(resolvedPath, { start, end });
    res.writeHead(206, {
      'Content-Range': `bytes ${start}-${end}/${fileSize}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': chunksize,
      'Content-Type': room.currentMedia.mimeType || 'video/mp4',
      'Cache-Control': 'no-cache'
    });
    stream.pipe(res);
  } else {
    res.writeHead(200, {
      'Content-Length': fileSize,
      'Content-Type': room.currentMedia.mimeType || 'video/mp4',
      'Accept-Ranges': 'bytes'
    });
    fs.createReadStream(resolvedPath).pipe(res);
  }
});

// Get Room Info
router.get('/rooms/:roomId', (req, res) => {
  const { roomId } = req.params;
  const room = roomStore.getRoom(roomId);
  if (!room) return res.status(404).json({ error: 'Room not found.' });
  res.json({ room, currentPosition: roomStore.getCurrentPosition(room) });
});

module.exports = router;
