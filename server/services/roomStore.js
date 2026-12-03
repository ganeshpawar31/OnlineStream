const crypto = require('crypto');

class RoomStore {
  constructor() {
    this.rooms = new Map();
    this.MAX_USERS_PER_ROOM = parseInt(process.env.MAX_USERS_PER_ROOM || '10', 10);
  }

  generateRoomId() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let result = '';
    for (let i = 0; i < 6; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  createRoom(hostNickname, hostProfilePicture = null) {
    let roomId = this.generateRoomId();
    while (this.rooms.has(roomId)) {
      roomId = this.generateRoomId();
    }

    const hostUserId = 'user_' + crypto.randomBytes(4).toString('hex');
    const room = {
      roomId,
      hostId: hostUserId,
      hostNickname,
      participants: [
        {
          userId: hostUserId,
          socketId: null,
          nickname: hostNickname,
          profilePicture: hostProfilePicture,
          isHost: true,
          connected: true,
          joinedAt: Date.now()
        }
      ],
      currentMedia: null,
      uploadedFiles: [],
      playbackState: {
        isPlaying: false,
        position: 0,
        lastUpdated: Date.now()
      },
      chatMessages: [],
      maxUsers: this.MAX_USERS_PER_ROOM,
      createdAt: Date.now()
    };

    this.rooms.set(roomId, room);
    return { room, hostUserId };
  }

  getRoom(roomId) {
    if (!roomId) return null;
    return this.rooms.get(roomId.toUpperCase()) || null;
  }

  joinRoom(roomId, nickname, profilePicture = null) {
    const room = this.getRoom(roomId);
    if (!room) {
      return { error: 'Room not found.', status: 404 };
    }

    if (room.participants.length >= room.maxUsers) {
      return { error: 'Room is full.', status: 400 };
    }

    // Check duplicate nickname in room
    const existingNick = room.participants.find(
      p => p.nickname.toLowerCase() === nickname.toLowerCase() && p.connected
    );
    if (existingNick) {
      return { error: 'Nickname is already taken in this room.', status: 400 };
    }

    const userId = 'user_' + crypto.randomBytes(4).toString('hex');
    const newParticipant = {
      userId,
      socketId: null,
      nickname,
      profilePicture,
      isHost: false,
      connected: true,
      joinedAt: Date.now()
    };

    room.participants.push(newParticipant);
    return { room, userId, participant: newParticipant };
  }

  addSocketToParticipant(roomId, userId, socketId) {
    const room = this.getRoom(roomId);
    if (!room) return null;
    const participant = room.participants.find(p => p.userId === userId);
    if (participant) {
      participant.socketId = socketId;
      participant.connected = true;
    }
    return room;
  }

  updateParticipantProfile(roomId, userId, nickname, profilePicture) {
    const room = this.getRoom(roomId);
    if (!room) return { error: 'Room not found.' };

    const cleanNickname = typeof nickname === 'string' ? nickname.trim().slice(0, 20) : '';
    if (!cleanNickname) {
      return { error: 'Please enter a valid nickname.' };
    }

    const duplicateNick = room.participants.find(
      p => p.userId !== userId && p.nickname.toLowerCase() === cleanNickname.toLowerCase() && p.connected
    );
    if (duplicateNick) {
      return { error: 'Nickname is already taken in this room.' };
    }

    const participant = room.participants.find(p => p.userId === userId);
    if (!participant) return { error: 'Participant not found.' };

    const oldNickname = participant.nickname;
    participant.nickname = cleanNickname;
    if (profilePicture !== undefined) {
      participant.profilePicture = profilePicture || null;
    }

    if (participant.isHost || room.hostId === userId) {
      room.hostNickname = cleanNickname;
    }

    return { room, participant, oldNickname };
  }

  removeParticipantBySocketId(socketId) {
    for (const [roomId, room] of this.rooms.entries()) {
      const pIndex = room.participants.findIndex(p => p.socketId === socketId);
      if (pIndex !== -1) {
        const participant = room.participants[pIndex];
        participant.connected = false;
        
        // Remove from list
        room.participants.splice(pIndex, 1);

        // If participant was host, close room or transfer host
        let roomClosed = false;
        if (participant.isHost) {
          if (room.participants.length > 0) {
            // Transfer host to next participant
            room.participants[0].isHost = true;
            room.hostId = room.participants[0].userId;
            room.hostNickname = room.participants[0].nickname;
          } else {
            // No users left, delete room
            this.rooms.delete(roomId);
            roomClosed = true;
          }
        }

        return {
          room,
          roomId,
          participant,
          roomClosed,
          isEmpty: room.participants.length === 0
        };
      }
    }
    return null;
  }

  updateMedia(roomId, mediaData) {
    const room = this.getRoom(roomId);
    if (!room) return false;
    room.currentMedia = mediaData;
    if (mediaData) {
      if (!Array.isArray(room.uploadedFiles)) {
        room.uploadedFiles = [];
      }
      room.uploadedFiles.push(mediaData);
    }
    room.playbackState = {
      isPlaying: false,
      position: 0,
      lastUpdated: Date.now()
    };
    return true;
  }

  clearMedia(roomId) {
    const room = this.getRoom(roomId);
    if (!room) return false;
    room.currentMedia = null;
    room.uploadedFiles = [];
    room.playbackState = {
      isPlaying: false,
      position: 0,
      lastUpdated: Date.now()
    };
    return true;
  }

  updatePlayback(roomId, isPlaying, position) {
    const room = this.getRoom(roomId);
    if (!room) return null;
    const parsedPosition = parseFloat(position);
    const safePosition = Number.isFinite(parsedPosition) && parsedPosition >= 0 ? parsedPosition : 0;
    room.playbackState = {
      isPlaying: Boolean(isPlaying),
      position: safePosition,
      lastUpdated: Date.now()
    };
    return room.playbackState;
  }

  getCurrentPosition(room) {
    if (!room || !room.playbackState) return 0;
    const { isPlaying, position, lastUpdated } = room.playbackState;
    if (!isPlaying) return position;
    const elapsed = (Date.now() - lastUpdated) / 1000;
    return position + elapsed;
  }

  addChatMessage(roomId, userId, message) {
    const room = this.getRoom(roomId);
    if (!room) return null;

    const participant = room.participants.find(p => p.userId === userId);
    if (!participant) return null;

    const chatMsg = {
      id: 'msg_' + crypto.randomBytes(4).toString('hex'),
      userId,
      nickname: participant.nickname,
      profilePicture: participant.profilePicture,
      message: message.trim(),
      timestamp: Date.now()
    };

    room.chatMessages.push(chatMsg);
    // Keep max 100 chat messages in memory
    if (room.chatMessages.length > 100) {
      room.chatMessages.shift();
    }

    return chatMsg;
  }

  addSystemMessage(roomId, text) {
    const room = this.getRoom(roomId);
    if (!room) return null;
    const sysMsg = {
      id: 'sys_' + crypto.randomBytes(4).toString('hex'),
      userId: 'system',
      nickname: 'System',
      message: text,
      timestamp: Date.now(),
      isSystem: true
    };
    room.chatMessages.push(sysMsg);
    return sysMsg;
  }
}

module.exports = new RoomStore();
