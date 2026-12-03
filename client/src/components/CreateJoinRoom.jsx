import React, { useState } from 'react';
import { PlusCircle, LogIn, Copy, Check, Tv, ArrowRight } from 'lucide-react';
import { copyToClipboard } from '../utils/clipboard';

export default function CreateJoinRoom({ onCreateRoom, onJoinRoom, hostLanIp, initialRoomCode = '' }) {
  const [roomCode, setRoomCode] = useState(initialRoomCode);
  const [createdRoomData, setCreatedRoomData] = useState(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const handleCreate = async () => {
    try {
      setIsCreating(true);
      setError('');
      const data = await onCreateRoom();
      setCreatedRoomData(data);
    } catch (err) {
      setError(err.message || 'Failed to create room.');
    } finally {
      setIsCreating(false);
    }
  };

  const handleJoinSubmit = (e) => {
    e.preventDefault();
    const cleanCode = roomCode.trim().toUpperCase();
    if (!cleanCode) return setError('Please enter a valid room code.');
    setError('');
    onJoinRoom(cleanCode);
  };

  const handleCopy = async () => {
    if (createdRoomData?.shareUrl) {
      const ok = await copyToClipboard(createdRoomData.shareUrl);
      if (ok) {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    }
  };

  const handleRoomCodeChange = (e) => {
    const raw = e.target.value.trim();
    const roomMatch = raw.match(/(?:\/room\/|\/)([A-Za-z0-9]{6})\/?$/i);
    const extracted = roomMatch ? roomMatch[1] : raw;
    setRoomCode(extracted.toUpperCase().slice(0, 6));
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-8">
      <div className="text-center mb-10">
        <h1 className="text-4xl md:text-6xl font-black text-white tracking-tight mb-3">
          Watch Together. <span className="text-[#E5093F]">Stay Connected.</span>
        </h1>
        <p className="text-lg text-[#B3B3B3] max-w-2xl mx-auto">
          Stream your local media synchronously with friends over Wi-Fi.
        </p>
      </div>

      {error && <div className="mb-6 p-4 bg-red-950/60 border border-red-500/40 rounded-xl text-red-200 text-center font-medium">{error}</div>}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-[#141414]/90 border border-[#2A2A2A] hover:border-[#E5093F]/50 rounded-2xl p-8 flex flex-col justify-between shadow-xl">
          <div>
            <div className="w-12 h-12 rounded-xl bg-[#E5093F]/10 text-[#E5093F] flex items-center justify-center mb-6"><Tv className="w-6 h-6" /></div>
            <h2 className="text-2xl font-bold text-white mb-2">Create Room</h2>
            <p className="text-[#B3B3B3] text-sm mb-6">Host a watch party from your computer. Select any local video file.</p>
          </div>
          {!createdRoomData ? (
            <button onClick={handleCreate} disabled={isCreating} className="w-full bg-[#E5093F] hover:bg-[#F31A50] text-white font-bold py-4 px-6 rounded-xl flex items-center justify-center space-x-2">
              <PlusCircle className="w-5 h-5" />
              <span>{isCreating ? 'Creating Room...' : 'Start New Room'}</span>
            </button>
          ) : (
            <div className="space-y-3 bg-[#1F1F1F] p-4 rounded-xl border border-[#2A2A2A]">
              <div className="flex items-center justify-between">
                <span className="text-xs text-[#B3B3B3]">Room Code:</span>
                <span className="font-mono text-xl font-bold text-[#E5093F]">{createdRoomData.roomId}</span>
              </div>
              <div className="text-xs text-[#777] break-all bg-[#141414] p-2 rounded border border-[#2A2A2A]">{createdRoomData.shareUrl}</div>
              <div className="flex space-x-2">
                <button onClick={handleCopy} className="flex-1 bg-[#2A2A2A] text-white py-2 px-3 rounded-lg flex items-center justify-center space-x-1 text-xs">
                  {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  <span>{copied ? 'Copied' : 'Copy LAN Link'}</span>
                </button>
                <button onClick={() => onJoinRoom(createdRoomData.roomId)} className="flex-1 bg-[#E5093F] text-white font-bold py-2 px-3 rounded-lg flex items-center justify-center space-x-1 text-xs">
                  <span>Enter Room</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="bg-[#141414]/90 border border-[#2A2A2A] hover:border-[#E5093F]/50 rounded-2xl p-8 flex flex-col justify-between shadow-xl">
          <div>
            <div className="w-12 h-12 rounded-xl bg-[#1F1F1F] text-white flex items-center justify-center mb-6"><LogIn className="w-6 h-6" /></div>
            <h2 className="text-2xl font-bold text-white mb-2">Join Room</h2>
            <p className="text-[#B3B3B3] text-sm mb-6">Enter the 6-character room code shared by the host.</p>
          </div>
          <form onSubmit={handleJoinSubmit} className="space-y-4">
            <input type="text" value={roomCode} onChange={handleRoomCodeChange} placeholder="e.g. ABX72K" className="w-full bg-[#1F1F1F] border border-[#2A2A2A] focus:border-[#E5093F] text-white font-mono font-bold tracking-widest text-center text-lg rounded-xl px-4 py-3 outline-none" required />
            <button type="submit" className="w-full bg-[#2A2A2A] hover:bg-[#333] border border-transparent hover:border-[#E5093F] text-white font-bold py-4 px-6 rounded-xl flex items-center justify-center space-x-2">
              <LogIn className="w-5 h-5" />
              <span>Join Room</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
