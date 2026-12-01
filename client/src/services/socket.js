import { io } from 'socket.io-client';

let socket = null;

export function getSocket() {
  if (!socket) {
    // Connect to same host or proxy
    socket = io(window.location.origin, {
      autoConnect: true,
      transports: ['websocket', 'polling']
    });

    socket.on('connect', () => {
      console.log('🔌 Connected to LocalWatch WebSocket server:', socket.id);
    });

    socket.on('disconnect', () => {
      console.log('⚡ Disconnected from LocalWatch WebSocket server');
    });
  }
  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
