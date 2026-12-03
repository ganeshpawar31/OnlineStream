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

    const validateRoomParticipant = (roomId, userId) => {
      if (!roomId || !userId) return null;
      const formattedRoomId = roomId.toUpperCase();
      const room = roomStore.getRoom(formattedRoomId);
      if (!room) return null;

      const isParticipant = room.participants.some(p => p.userId === userId);
      if (!isParticipant) {
        socket.emit('error_message', { message: 'Only room participants can control playback.' });
        return null;
      }

      return { formattedRoomId, room };
    };

    // Playback: PLAY (Any room participant)
    socket.on('play', ({ roomId, userId, position }) => {
      const validated = validateRoomParticipant(roomId, userId);
      if (!validated) return;
      const { formattedRoomId } = validated;

      const newState = roomStore.updatePlayback(formattedRoomId, true, position);

      io.to(formattedRoomId).emit('playback_play', {
        position: newState.position,
        timestamp: newState.lastUpdated,
        triggeredBy: userId
      });
    });

    // Playback: PAUSE (Any room participant)
    socket.on('pause', ({ roomId, userId, position }) => {
      const validated = validateRoomParticipant(roomId, userId);
      if (!validated) return;
      const { formattedRoomId } = validated;

      const newState = roomStore.updatePlayback(formattedRoomId, false, position);

      io.to(formattedRoomId).emit('playback_pause', {
        position: newState.position,
        timestamp: newState.lastUpdated,
        triggeredBy: userId
      });
    });

    // Playback: SEEK (Any room participant)
    socket.on('seek', ({ roomId, userId, position }) => {
      const validated = validateRoomParticipant(roomId, userId);
      if (!validated) return;
      const { formattedRoomId, room } = validated;

      const newState = roomStore.updatePlayback(formattedRoomId, room.playbackState.isPlaying, position);

      io.to(formattedRoomId).emit('playback_seek', {
        position: newState.position,
        timestamp: newState.lastUpdated,
        triggeredBy: userId
      });
    });

    // Media changed event (Host only)
    socket.on('media_changed', ({ roomId, userId, media }) => {
      if (!roomId) return;
      const formattedRoomId = roomId.toUpperCase();
      const room = roomStore.getRoom(formattedRoomId);
      if (!room) return;
      if (userId && room.hostId !== userId) {
        socket.emit('error_message', { message: 'Only the host can change media.' });
        return;
      }

      io.to(formattedRoomId).emit('media_updated', {
        media,
        playbackState: room.playbackState
      });
    });

    // Chat Message
    socket.on('send_chat', ({ roomId, userId, message }) => {
      if (!roomId || !message || typeof message !== 'string' || !message.trim()) return;
      const formattedRoomId = roomId.toUpperCase();
      
      // Cap chat message length to 500 characters
      const cleanMessage = message.trim().slice(0, 500);
      const chatMsg = roomStore.addChatMessage(formattedRoomId, userId, cleanMessage);
      if (chatMsg) {
        io.to(formattedRoomId).emit('chat_received', chatMsg);
      }
    });

    // Update participant nickname / profile picture while in room
    socket.on('update_profile', ({ roomId, userId, nickname, profilePicture }) => {
      if (!roomId || !userId) return;
      const formattedRoomId = roomId.toUpperCase();
      const result = roomStore.updateParticipantProfile(formattedRoomId, userId, nickname, profilePicture);
      if (result.error) {
        socket.emit('error_message', { message: result.error });
        return;
      }

      const { room, participant, oldNickname } = result;
      if (oldNickname && oldNickname !== participant.nickname) {
        const sysMsg = roomStore.addSystemMessage(
          formattedRoomId,
          `${oldNickname} changed their nickname to ${participant.nickname}`
        );
        if (sysMsg) {
          io.to(formattedRoomId).emit('chat_received', sysMsg);
        }
      }

      io.to(formattedRoomId).emit('participants_updated', {
        participants: room.participants,
        hostId: room.hostId,
        hostNickname: room.hostNickname
      });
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
            if (participant.isHost) {
              const newHost = room.participants.find(p => p.isHost);
              if (newHost) {
                roomStore.addSystemMessage(roomId, `${newHost.nickname} is now the room host.`);
                io.to(roomId).emit('host_changed', { hostId: newHost.userId, hostNickname: newHost.nickname });
              }
            }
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
