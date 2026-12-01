import React from 'react';
import { Users, Crown, Shield } from 'lucide-react';

export default function ParticipantList({ participants = [], hostId }) {
  return (
    <div className="bg-[#141414] border border-[#2A2A2A] rounded-xl p-4 flex flex-col h-full">
      <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#2A2A2A]">
        <div className="flex items-center space-x-2">
          <Users className="w-5 h-5 text-[#E5093F]" />
          <h3 className="font-bold text-white text-base">Watching Together</h3>
        </div>
        <span className="bg-[#1F1F1F] border border-[#2A2A2A] text-xs text-[#B3B3B3] px-2.5 py-1 rounded-full font-mono">
          {participants.length}
        </span>
      </div>

      <div className="space-y-2 overflow-y-auto flex-1 max-h-[220px] md:max-h-none pr-1">
        {participants.map((p) => {
          const isHostUser = p.isHost || p.userId === hostId;
          return (
            <div
              key={p.userId}
              className="flex items-center justify-between p-2.5 bg-[#1F1F1F]/60 border border-[#2A2A2A]/50 rounded-lg hover:border-[#2A2A2A] transition-colors"
            >
              <div className="flex items-center space-x-3 min-w-0">
                {p.profilePicture ? (
                  <img
                    src={p.profilePicture}
                    alt={p.nickname}
                    className="w-8 h-8 rounded-full object-cover border border-[#2A2A2A]"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-[#E5093F] text-white flex items-center justify-center font-bold text-xs">
                    {p.nickname ? p.nickname.charAt(0).toUpperCase() : 'U'}
                  </div>
                )}
                <span className="text-sm font-medium text-white truncate max-w-[120px]">
                  {p.nickname}
                </span>
              </div>

              {isHostUser && (
                <div className="flex items-center space-x-1 bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs px-2 py-0.5 rounded-full font-medium">
                  <Crown className="w-3 h-3 text-amber-400" />
                  <span>Host</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
