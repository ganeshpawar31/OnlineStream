const roomStore = require('../services/roomStore');

function setupSocket(io) {
  io.on('connection', (socket) => {
    let currentSocketRoomId = null;
    let currentSocketUserId = null;

    // Join room event
    socket.on('join_room', ({ roomId, userId, nickname, profilePicture }) => {
      if (!roomId || !userId) return;

      const formattedRoomId = roomId.toUpperCase();
      const room = roomStore.getRoom(formattedRoomId);

      if (!room) {
        socket.emit('error_message', { message: 'Room not found.' });
        return;
      }

      currentSocketRoomId = formattedRoomId;
      currentSocketUserId = userId;

      // Bind socket ID to participant
      roomStore.addSocketToParticipant(formattedRoomId, userId, socket.id);
      socket.join(formattedRoomId);

      // System notification
      roomStore.addSystemMessage(formattedRoomId, `${nickname} joined the room`);

      // Broadcast join event to all other clients in room
      socket.to(formattedRoomId).emit('user_joined', {
        userId,
        nickname,
        profilePicture,
        roomState: room
      });

      // Send initial room state & synchronized position to joining client
      socket.emit('room_state', {
        room,
        currentPosition: roomStore.getCurrentPosition(room)
      });

      // Broadcast updated participant list to everyone in room
      io.to(formattedRoomId).emit('participants_updated', {
        participants: room.participants,
        hostId: room.hostId
      });
    });

    // Playback: PLAY
    socket.on('play', ({ roomId, userId, position }) => {
      if (!roomId) return;
      const formattedRoomId = roomId.toUpperCase();
      const room = roomStore.getRoom(formattedRoomId);
      if (!room) return;

      // Update room playback state
      const newState = roomStore.updatePlayback(formattedRoomId, true, position);
      
      // Broadcast to room (including sender or target listeners)
      io.to(formattedRoomId).emit('playback_play', {
        position: newState.position,
        timestamp: newState.lastUpdated,
        triggeredBy: userId
      });
    });

    // Playback: PAUSE
    socket.on('pause', ({ roomId, userId, position }) => {
      if (!roomId) return;
      const formattedRoomId = roomId.toUpperCase();
      const room = roomStore.getRoom(formattedRoomId);
      if (!room) return;

      const newState = roomStore.updatePlayback(formattedRoomId, false, position);

      io.to(formattedRoomId).emit('playback_pause', {
        position: newState.position,
        timestamp: newState.lastUpdated,
        triggeredBy: userId
      });
    });

    // Playback: SEEK
    socket.on('seek', ({ roomId, userId, position }) => {
      if (!roomId) return;
      const formattedRoomId = roomId.toUpperCase();
      const room = roomStore.getRoom(formattedRoomId);
      if (!room) return;

      const newState = roomStore.updatePlayback(formattedRoomId, room.playbackState.isPlaying, position);

      io.to(formattedRoomId).emit('playback_seek', {
        position: newState.position,
        timestamp: newState.lastUpdated,
        triggeredBy: userId
      });
    });

    // Media changed event (broadcast when host selects new file)
    socket.on('media_changed', ({ roomId, media }) => {
      if (!roomId) return;
      const formattedRoomId = roomId.toUpperCase();
      const room = roomStore.getRoom(formattedRoomId);
      if (!room) return;

      io.to(formattedRoomId).emit('media_updated', {
        media,
        playbackState: room.playbackState
      });
    });

    // Chat Message
    socket.on('send_chat', ({ roomId, userId, message }) => {
      if (!roomId || !message || !message.trim()) return;
      const formattedRoomId = roomId.toUpperCase();
      
      const chatMsg = roomStore.addChatMessage(formattedRoomId, userId, message);
      if (chatMsg) {
        io.to(formattedRoomId).emit('chat_received', chatMsg);
      }
    });

    // Disconnect event
    socket.on('disconnect', () => {
      if (socket.id) {
        const result = roomStore.removeParticipantBySocketId(socket.id);
        if (result) {
          const { room, roomId, participant, roomClosed } = result;
          if (roomClosed) {
            io.to(roomId).emit('room_closed', { message: 'The host has left and closed the room.' });
          } else {
            roomStore.addSystemMessage(roomId, `${participant.nickname} left the room`);
            io.to(roomId).emit('user_left', {
              userId: participant.userId,
              nickname: participant.nickname,
              hostId: room.hostId
            });
            io.to(roomId).emit('participants_updated', {
              participants: room.participants,
              hostId: room.hostId
            });
          }
        }
      }
    });
  });
}

module.exports = setupSocket;
