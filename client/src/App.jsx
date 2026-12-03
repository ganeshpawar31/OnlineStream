import React, { useState, useEffect, useRef } from 'react';
import Header from './components/Header';
import ProfileModal from './components/ProfileModal';
import CreateJoinRoom from './components/CreateJoinRoom';
import VideoPlayer from './components/VideoPlayer';
import ParticipantList from './components/ParticipantList';
import ChatBox from './components/ChatBox';
import LeaveRoomModal from './components/LeaveRoomModal';
import { fetchConfig, createRoom, joinRoom, getRoom, deleteRoomMedia } from './services/api';
import { getSocket, disconnectSocket } from './services/socket';
import { copyToClipboard } from './utils/clipboard';

function extractRoomCodeFromPath(pathname) {
  if (!pathname) return '';
  const match = pathname.match(/^\/(?:room\/)?([A-Za-z0-9]{6})\/?$/i);
  return match ? match[1].toUpperCase() : '';
}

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
  const [copiedCode, setCopiedCode] = useState(false);
  const [isLeaveModalOpen, setIsLeaveModalOpen] = useState(false);
  const [isDeletingOnLeave, setIsDeletingOnLeave] = useState(false);
  const [leaveModalError, setLeaveModalError] = useState('');
  const [errorBanner, setErrorBanner] = useState('');
  const [initialRoomCode, setInitialRoomCode] = useState('');
  const [pendingJoinCode, setPendingJoinCode] = useState('');
  const [isCheckingInvite, setIsCheckingInvite] = useState(false);
  const [profileModalError, setProfileModalError] = useState('');
  const [socket, setSocket] = useState(null);
  const chatInputRef = useRef(null);

  useEffect(() => {
    fetchConfig().then(cfg => { if (cfg) setConfig(cfg); });
    const urlCode = extractRoomCodeFromPath(window.location.pathname);
    if (!urlCode) {
      if (window.location.pathname !== '/') {
        window.history.replaceState({}, '', '/');
      }
      return;
    }

    let cancelled = false;
    setIsCheckingInvite(true);
    getRoom(urlCode)
      .then(() => {
        if (cancelled) return;
        setPendingJoinCode(urlCode);
        setInitialRoomCode(urlCode);
        if (userProfile?.nickname) {
          return handleJoinRoom(urlCode, userProfile, { fromInviteLink: true });
        }
      })
      .catch(() => {
        if (cancelled) return;
        setPendingJoinCode('');
        setInitialRoomCode('');
        window.history.replaceState({}, '', '/');
        setErrorBanner(`Room "${urlCode}" was not found or has ended.`);
      })
      .finally(() => {
        if (!cancelled) setIsCheckingInvite(false);
      });

    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!userProfile) setIsProfileModalOpen(true);
  }, [userProfile]);

  const handleSaveProfile = async (data) => {
    setUserProfile(data);
    setProfileModalError('');
    localStorage.setItem('localwatch_profile', JSON.stringify(data));
    if (room && socket && currentUserId) {
      socket.emit('update_profile', {
        roomId: room.roomId,
        userId: currentUserId,
        nickname: data.nickname,
        profilePicture: data.profilePicture
      });
      return;
    }

    if (pendingJoinCode && !room) {
      return await handleJoinRoom(pendingJoinCode, data, { fromInviteLink: true });
    }
    return true;
  };

  const handleLogout = () => {
    localStorage.removeItem('localwatch_profile');
    setPendingJoinCode('');
    setProfileModalError('');
    if (room) {
      leaveRoom();
    } else {
      disconnectSocket();
      setSocket(null);
      setCurrentUserId(null);
    }
    setErrorBanner('');
    setUserProfile(null);
    setIsProfileModalOpen(true);
  };

  const handleCreateRoom = async () => {
    if (!userProfile?.nickname) { setIsProfileModalOpen(true); throw new Error('Set nickname first.'); }
    setErrorBanner('');
    const data = await createRoom(userProfile.nickname, userProfile.profilePicture);
    setRoom(data.room);
    setCurrentUserId(data.hostId);
    setupRoomSocket(data.roomId, data.hostId, userProfile);
    window.history.pushState({}, '', `/${data.roomId}`);
    return data;
  };

  const handleJoinRoom = async (code, profileOverride = null, options = {}) => {
    const activeProfile = profileOverride || userProfile;
    if (!activeProfile?.nickname) {
      if (code) setPendingJoinCode(code.toUpperCase());
      setIsProfileModalOpen(true);
      return;
    }
    try {
      setErrorBanner('');
      setProfileModalError('');
      const data = await joinRoom(code, activeProfile.nickname, activeProfile.profilePicture);
      setRoom(data.room);
      setCurrentUserId(data.userId);
      setPendingJoinCode('');
      setInitialRoomCode('');
      setupRoomSocket(data.roomId, data.userId, activeProfile);
      window.history.pushState({}, '', `/${data.roomId}`);
      return true;
    } catch (err) {
      const msg = err.message || 'Failed to join room.';
      if (options.fromInviteLink && msg.toLowerCase().includes('nickname')) {
        setPendingJoinCode(code.toUpperCase());
        setProfileModalError(msg);
        setIsProfileModalOpen(true);
        return false;
      }
      if (options.fromInviteLink) {
        setPendingJoinCode('');
        setInitialRoomCode('');
        window.history.replaceState({}, '', '/');
      }
      setErrorBanner(msg);
      return false;
    }
  };

  const setupRoomSocket = (roomId, userId, profile) => {
    const sock = getSocket();
    setSocket(sock);
    sock.emit('join_room', { roomId, userId, nickname: profile.nickname, profilePicture: profile.profilePicture });
    sock.off('room_state').off('participants_updated').off('chat_received').off('media_updated').off('room_closed').off('host_changed');
    sock.on('room_state', ({ room: r }) => setRoom(r));
    sock.on('participants_updated', ({ participants, hostId, hostNickname }) => setRoom(p => p ? {
      ...p,
      participants,
      hostId,
      hostNickname: hostNickname ?? p.hostNickname
    } : p));
    sock.on('host_changed', ({ hostId, hostNickname }) => setRoom(p => p ? { ...p, hostId, hostNickname } : p));
    sock.on('chat_received', (msg) => setRoom(p => p ? { ...p, chatMessages: [...(p.chatMessages || []), msg] } : p));
    sock.on('media_updated', ({ media, playbackState }) => setRoom(p => p ? {
      ...p,
      currentMedia: media,
      playbackState: playbackState || { isPlaying: false, position: 0, lastUpdated: Date.now() }
    } : p));
    sock.on('room_closed', ({ message }) => { setErrorBanner(message || 'Room closed.'); leaveRoom(); });
  };

  const leaveRoom = () => {
    setIsLeaveModalOpen(false);
    setLeaveModalError('');
    disconnectSocket();
    setSocket(null);
    setRoom(null);
    setCurrentUserId(null);
    window.history.pushState({}, '', '/');
  };

  const handleRequestLeaveRoom = () => {
    const hasUploadedMedia = Boolean(
      room?.currentMedia || (room?.uploadedFiles && room.uploadedFiles.length > 0)
    );
    if (isHost && hasUploadedMedia) {
      setLeaveModalError('');
      setIsLeaveModalOpen(true);
    } else {
      leaveRoom();
    }
  };

  const handleDeleteAndLeave = async () => {
    if (!room || !currentUserId) {
      leaveRoom();
      return;
    }
    try {
      setIsDeletingOnLeave(true);
      setLeaveModalError('');
      await deleteRoomMedia(room.roomId, currentUserId);
      leaveRoom();
    } catch (err) {
      setLeaveModalError(err.message || 'Failed to delete uploaded media.');
    } finally {
      setIsDeletingOnLeave(false);
    }
  };

  const handleCopyCode = async () => {
    if (!room?.roomId) return;
    const ok = await copyToClipboard(room.roomId);
    if (ok) {
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  const handleCopyLink = async () => {
    if (!room) return;
    const hostIp = config?.hostLanIp || window.location.hostname;
    const port = config?.port || window.location.port || '5000';
    const ok = await copyToClipboard(`http://${hostIp}:${port}/${room.roomId}`);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const isHost = room && currentUserId && room.hostId === currentUserId;

  return (
    <div className="min-h-screen bg-netflix-container flex flex-col text-white">
      <div className="bg-netflix-overlay min-h-screen flex flex-col">
        <Header userProfile={userProfile} room={room} shareUrl={room ? `http://${config?.hostLanIp}:${config?.port}/${room.roomId}` : ''} copied={copied} copiedCode={copiedCode} onCopyLink={handleCopyLink} onCopyCode={handleCopyCode} onLeaveRoom={handleRequestLeaveRoom} onOpenProfileModal={() => setIsProfileModalOpen(true)} hostLanIp={config?.hostLanIp} />
        {errorBanner && <div className="bg-red-900/90 py-2 px-4 text-sm text-center">{errorBanner}</div>}
        <main className="flex-1 flex flex-col">
          {!room ? (
            <div className="flex-1 flex items-center justify-center">
              {isCheckingInvite && !isProfileModalOpen ? (
                <div className="text-sm text-[#B3B3B3] animate-pulse">Joining room...</div>
              ) : (
                <CreateJoinRoom onCreateRoom={handleCreateRoom} onJoinRoom={handleJoinRoom} hostLanIp={config?.hostLanIp} initialRoomCode={initialRoomCode} />
              )}
            </div>
          ) : (
            <div className="flex-1 p-4 md:p-6 grid grid-cols-1 lg:grid-cols-4 gap-6 max-w-7xl w-full mx-auto">
              <div className="lg:col-span-3 flex flex-col space-y-4">
                <VideoPlayer roomId={room.roomId} isHost={isHost} userId={currentUserId} room={room} socket={socket} onMediaUploaded={(m, updatedRoom) => setRoom(p => updatedRoom || (p ? { ...p, currentMedia: m, playbackState: { isPlaying: false, position: 0, lastUpdated: Date.now() } } : p))} chatInputRef={chatInputRef} />
              </div>
              <div className="lg:col-span-1 flex flex-col space-y-4">
                <ChatBox inputRef={chatInputRef} messages={room.chatMessages || []} onSendMessage={(txt) => socket?.emit('send_chat', { roomId: room.roomId, userId: currentUserId, message: txt })} currentUserId={currentUserId} />
                <ParticipantList participants={room.participants || []} hostId={room.hostId} />
              </div>
            </div>
          )}
        </main>
      </div>
      <ProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        onSave={handleSaveProfile}
        onLogout={handleLogout}
        initialProfile={userProfile}
        roomParticipants={room?.participants || []}
        currentUserId={currentUserId}
        pendingRoomCode={pendingJoinCode}
        externalError={profileModalError}
      />
      <LeaveRoomModal
        isOpen={isLeaveModalOpen}
        uploadedFiles={room?.uploadedFiles || []}
        currentMedia={room?.currentMedia}
        isDeleting={isDeletingOnLeave}
        error={leaveModalError}
        onDeleteAndLeave={handleDeleteAndLeave}
        onKeepAndLeave={leaveRoom}
        onCancel={() => !isDeletingOnLeave && setIsLeaveModalOpen(false)}
      />
    </div>
  );
}
