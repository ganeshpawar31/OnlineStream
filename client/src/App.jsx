import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import ProfileModal from './components/ProfileModal';
import CreateJoinRoom from './components/CreateJoinRoom';
import VideoPlayer from './components/VideoPlayer';
import ParticipantList from './components/ParticipantList';
import ChatBox from './components/ChatBox';
import { fetchConfig, createRoom, joinRoom } from './services/api';
import { getSocket, disconnectSocket } from './services/socket';

export default function App() {
  const [userProfile, setUserProfile] = useState(() => {
    const saved = localStorage.getItem('localwatch_profile');
    return saved ? JSON.parse(saved) : null;
  });
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [config, setConfig] = useState(null);
  const [room, setRoom] = useState(null);
  const [currentUserId, setCurrentUserId] = useState(null);
  const [copied, setCopied] = useState(false);
  const [errorBanner, setErrorBanner] = useState('');
  const [initialRoomCode, setInitialRoomCode] = useState('');
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    fetchConfig().then(cfg => { if (cfg) setConfig(cfg); });
    const path = window.location.pathname;
    if (path.startsWith('/room/')) {
      const code = path.split('/room/')[1]?.toUpperCase();
      if (code) setInitialRoomCode(code);
    }
  }, []);

  useEffect(() => {
    if (!userProfile) setIsProfileModalOpen(true);
  }, [userProfile]);

  const handleSaveProfile = (data) => {
    setUserProfile(data);
    localStorage.setItem('localwatch_profile', JSON.stringify(data));
  };

  const handleCreateRoom = async () => {
    if (!userProfile?.nickname) { setIsProfileModalOpen(true); throw new Error('Set nickname first.'); }
    setErrorBanner('');
    const data = await createRoom(userProfile.nickname, userProfile.profilePicture);
    setRoom(data.room);
    setCurrentUserId(data.hostId);
    setupRoomSocket(data.roomId, data.hostId, userProfile);
    window.history.pushState({}, '', `/room/${data.roomId}`);
    return data;
  };

  const handleJoinRoom = async (code) => {
    if (!userProfile?.nickname) { setIsProfileModalOpen(true); return; }
    try {
      setErrorBanner('');
      const data = await joinRoom(code, userProfile.nickname, userProfile.profilePicture);
      setRoom(data.room);
      setCurrentUserId(data.userId);
      setupRoomSocket(data.roomId, data.userId, userProfile);
      window.history.pushState({}, '', `/room/${data.roomId}`);
    } catch (err) { setErrorBanner(err.message || 'Failed to join room.'); }
  };

  const setupRoomSocket = (roomId, userId, profile) => {
    const sock = getSocket();
    setSocket(sock);
    sock.emit('join_room', { roomId, userId, nickname: profile.nickname, profilePicture: profile.profilePicture });
    sock.off('room_state').off('participants_updated').off('chat_received').off('media_updated').off('room_closed').off('host_changed');
    sock.on('room_state', ({ room: r }) => setRoom(r));
    sock.on('participants_updated', ({ participants, hostId }) => setRoom(p => p ? { ...p, participants, hostId } : p));
    sock.on('host_changed', ({ hostId, hostNickname }) => setRoom(p => p ? { ...p, hostId, hostNickname } : p));
    sock.on('chat_received', (msg) => setRoom(p => p ? { ...p, chatMessages: [...(p.chatMessages || []), msg] } : p));
    sock.on('media_updated', ({ media }) => setRoom(p => p ? { ...p, currentMedia: media } : p));
    sock.on('room_closed', ({ message }) => { setErrorBanner(message || 'Room closed.'); leaveRoom(); });
  };

  const leaveRoom = () => {
    disconnectSocket();
    setSocket(null);
    setRoom(null);
    setCurrentUserId(null);
    window.history.pushState({}, '', '/');
  };

  const handleCopyLink = () => {
    if (!room) return;
    const hostIp = config?.hostLanIp || window.location.hostname;
    const port = config?.port || window.location.port || '5000';
    navigator.clipboard.writeText(`http://${hostIp}:${port}/room/${room.roomId}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isHost = room && currentUserId && room.hostId === currentUserId;

  return (
    <div className="min-h-screen bg-netflix-container flex flex-col text-white">
      <div className="bg-netflix-overlay min-h-screen flex flex-col">
        <Header userProfile={userProfile} room={room} shareUrl={room ? `http://${config?.hostLanIp}:${config?.port}/room/${room.roomId}` : ''} copied={copied} onCopyLink={handleCopyLink} onLeaveRoom={leaveRoom} onOpenProfileModal={() => setIsProfileModalOpen(false)} hostLanIp={config?.hostLanIp} />
        {errorBanner && <div className="bg-red-900/90 py-2 px-4 text-sm text-center">{errorBanner}</div>}
        <main className="flex-1 flex flex-col">
          {!room ? (
            <div className="flex-1 flex items-center justify-center">
              <CreateJoinRoom onCreateRoom={handleCreateRoom} onJoinRoom={handleJoinRoom} hostLanIp={config?.hostLanIp} initialRoomCode={initialRoomCode} />
            </div>
          ) : (
            <div className="flex-1 p-4 md:p-6 grid grid-cols-1 lg:grid-cols-4 gap-6 max-w-7xl w-full mx-auto">
              <div className="lg:col-span-3 flex flex-col space-y-4">
                <VideoPlayer roomId={room.roomId} isHost={isHost} userId={currentUserId} room={room} socket={socket} onMediaUploaded={(m) => setRoom(p => p ? { ...p, currentMedia: m } : p)} />
              </div>
              <div className="lg:col-span-1 flex flex-col space-y-4">
                <ChatBox messages={room.chatMessages || []} onSendMessage={(txt) => socket?.emit('send_chat', { roomId: room.roomId, userId: currentUserId, message: txt })} currentUserId={currentUserId} />
                <ParticipantList participants={room.participants || []} hostId={room.hostId} />
              </div>
            </div>
          )}
        </main>
      </div>
      <ProfileModal isOpen={isProfileModalOpen} onClose={() => setIsProfileModalOpen(false)} onSave={handleSaveProfile} initialProfile={userProfile} />
    </div>
  );
}
