import React from 'react';
import { Film, Search, User as UserIcon } from 'lucide-react';

export default function DashboardHeader({ userProfile, onOpenProfileModal, hostLanIp }) {
  return (
    <header className="w-full bg-white border-b border-[#e2e8f0] px-4 md:px-6 py-3 flex items-center justify-between sticky top-0 z-40 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
      {/* Brand */}
      <div className="flex items-center space-x-3">
        <div className="w-9 h-9 rounded-xl bg-[#e5093f] flex items-center justify-center shadow-md shadow-[#e5093f]/20">
          <Film className="w-5 h-5 text-white" />
        </div>
        <div>
          <span className="text-base md:text-lg font-bold tracking-tight text-[#1a1a2e]">
            LOCAL<span className="text-[#e5093f]">WATCH</span>
          </span>
          {hostLanIp && (
            <div className="hidden sm:flex items-center space-x-1.5 text-[11px] text-[#64748b]">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span>{hostLanIp}</span>
            </div>
          )}
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center space-x-3">
        <button className="w-9 h-9 rounded-full bg-[#f5f7fa] hover:bg-[#e2e8f0] flex items-center justify-center transition-colors" title="Search">
          <Search className="w-4 h-4 text-[#64748b]" />
        </button>
        {userProfile && (
          <button
            onClick={onOpenProfileModal}
            className="w-9 h-9 rounded-full hover:ring-2 hover:ring-[#e5093f]/30 transition-all"
            title="Profile"
          >
            {userProfile.profilePicture ? (
              <img
                src={userProfile.profilePicture}
                alt={userProfile.nickname}
                className="w-9 h-9 rounded-full object-cover border-2 border-white shadow-sm"
              />
            ) : (
              <div className="w-9 h-9 rounded-full bg-[#e5093f] text-white flex items-center justify-center font-bold text-sm shadow-sm">
                {userProfile.nickname ? userProfile.nickname.charAt(0).toUpperCase() : 'U'}
              </div>
            )}
          </button>
        )}
      </div>
    </header>
  );
}

//