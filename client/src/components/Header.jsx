import React from 'react';
import { Film, Copy, Check, LogOut, Wifi, User as UserIcon } from 'lucide-react';

export default function Header({ 
  userProfile, 
  room, 
  shareUrl, 
  copied, 
  onCopyLink, 
  onLeaveRoom, 
  onOpenProfileModal,
  hostLanIp
}) {
  return (
    <header className="w-full bg-[#080808]/90 backdrop-blur-md border-b border-[#2A2A2A] px-4 md:px-8 py-3 flex items-center justify-between sticky top-0 z-40">
      {/* Brand */}
      <div className="flex items-center space-x-3">
        <div className="w-9 h-9 rounded-lg bg-[#E5093F] flex items-center justify-center shadow-lg shadow-[#E5093F]/20">
          <Film className="w-5 h-5 text-white" />
        </div>
        <div>
          <span className="text-xl font-extrabold tracking-wider text-white">
            LOCAL<span className="text-[#E5093F]">WATCH</span>
          </span>
          {hostLanIp && (
            <div className="hidden sm:flex items-center space-x-1.5 text-xs text-[#B3B3B3]">
              <Wifi className="w-3 h-3 text-emerald-400" />
              <span>LAN: {hostLanIp}</span>
            </div>
          )}
        </div>
      </div>

      {/* Center Room Code & Copy Link if in room */}
      {room && (
        <div className="flex items-center space-x-2 bg-[#141414] border border-[#2A2A2A] rounded-full px-3 py-1.5">
          <span className="text-xs text-[#B3B3B3]">ROOM:</span>
          <span className="font-mono font-bold tracking-widest text-[#E5093F] text-sm">
            {room.roomId}
          </span>
          <button
            onClick={onCopyLink}
            className="ml-1 p-1 hover:bg-[#1F1F1F] rounded-full text-[#B3B3B3] hover:text-white transition-colors"
            title="Copy Shareable LAN Link"
          >
            {copied ? (
              <Check className="w-4 h-4 text-emerald-400" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
          </button>
        </div>
      )}

      {/* Right Controls */}
      <div className="flex items-center space-x-3">
        {userProfile && (
          <button
            onClick={onOpenProfileModal}
            className="flex items-center space-x-2.5 bg-[#141414] hover:bg-[#1F1F1F] border border-[#2A2A2A] px-3 py-1.5 rounded-full transition-colors"
          >
            {userProfile.profilePicture ? (
              <img
                src={userProfile.profilePicture}
                alt={userProfile.nickname}
                className="w-6 h-6 rounded-full object-cover border border-[#E5093F]"
              />
            ) : (
              <div className="w-6 h-6 rounded-full bg-[#E5093F] text-white flex items-center justify-center font-bold text-xs">
                {userProfile.nickname ? userProfile.nickname.charAt(0).toUpperCase() : 'U'}
              </div>
            )}
            <span className="text-sm font-medium text-white max-w-[100px] truncate">
              {userProfile.nickname}
            </span>
          </button>
        )}

        {room && (
          <button
            onClick={onLeaveRoom}
            className="flex items-center space-x-1.5 bg-[#1F1F1F] hover:bg-red-950/40 text-gray-300 hover:text-red-400 border border-[#2A2A2A] hover:border-red-500/30 px-3 py-1.5 rounded-lg text-sm transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Leave</span>
          </button>
        )}
      </div>
    </header>
  );
}
