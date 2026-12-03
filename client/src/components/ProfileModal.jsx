import React, { useState, useEffect } from 'react';
import { User, Camera, Check, X, LogOut } from 'lucide-react';

export default function ProfileModal({
  isOpen,
  onClose,
  onSave,
  onLogout,
  initialProfile,
  roomParticipants = [],
  currentUserId = null,
  pendingRoomCode = '',
  externalError = ''
}) {
  const [nickname, setNickname] = useState(initialProfile?.nickname || '');
  const [profilePicture, setProfilePicture] = useState(initialProfile?.profilePicture || '');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setNickname(initialProfile?.nickname || '');
      setProfilePicture(initialProfile?.profilePicture || '');
      setError(externalError || '');
    }
  }, [isOpen, initialProfile, externalError]);

  if (!isOpen) return null;

  const isEditingExisting = Boolean(initialProfile?.nickname);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanNick = nickname.trim();
    if (!cleanNick) {
      setError('Please enter a valid nickname.');
      return;
    }

    if (roomParticipants.length > 0) {
      const duplicate = roomParticipants.find(
        (p) =>
          p.userId !== currentUserId &&
          p.nickname?.toLowerCase() === cleanNick.toLowerCase() &&
          p.connected !== false
      );
      if (duplicate) {
        setError('Nickname is already taken in this room.');
        return;
      }
    }

    setError('');
    const result = await onSave({ nickname: cleanNick, profilePicture });
    if (result !== false) {
      onClose();
    }
  };

  const handleLogoutClick = () => {
    setNickname('');
    setProfilePicture('');
    setError('');
    if (onLogout) onLogout();
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        setError('Please select a valid image file (JPG, PNG, WebP).');
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        setError('Image file size must be less than 10MB.');
        return;
      }
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const maxDim = 200;
          let width = img.width;
          let height = img.height;
          if (width > height) {
            if (width > maxDim) {
              height *= maxDim / width;
              width = maxDim;
            }
          } else {
            if (height > maxDim) {
              width *= maxDim / height;
              height = maxDim;
            }
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          setProfilePicture(canvas.toDataURL('image/jpeg', 0.8));
        };
        img.src = event.target.result;
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
      <div className="bg-[#141414] border border-[#2A2A2A] rounded-2xl w-full max-w-md p-6 shadow-2xl relative">
        {isEditingExisting && (
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 text-[#B3B3B3] hover:text-white p-1 rounded-full hover:bg-[#1F1F1F] cursor-pointer"
            aria-label="Close profile modal"
          >
            <X className="w-5 h-5" />
          </button>
        )}

        <h2 className="text-2xl font-bold text-white mb-1">
          {pendingRoomCode ? `Join Room ${pendingRoomCode}` : 'Your Profile'}
        </h2>
        <p className="text-sm text-[#B3B3B3] mb-6">
          {pendingRoomCode
            ? 'Enter your nickname to join the watch party directly'
            : isEditingExisting
              ? 'Update your nickname or profile picture'
              : 'Choose how your friends see you in LocalWatch'}
        </p>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Avatar preview & Upload */}
          <div className="flex flex-col items-center justify-center space-y-3">
            <div className="relative group cursor-pointer">
              {profilePicture ? (
                <img
                  src={profilePicture}
                  alt="Profile"
                  className="w-24 h-24 rounded-full object-cover border-2 border-[#E5093F]"
                />
              ) : (
                <div className="w-24 h-24 rounded-full bg-[#E5093F] text-white flex items-center justify-center font-bold text-3xl border-2 border-[#E5093F]">
                  {nickname ? nickname.charAt(0).toUpperCase() : <User className="w-10 h-10" />}
                </div>
              )}
              <label className="absolute inset-0 bg-black/60 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                <Camera className="w-7 h-7 text-white" />
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
            </div>
            <span className="text-xs text-[#777777]">Click avatar to change image (Optional)</span>
            {profilePicture && (
              <button
                type="button"
                onClick={() => setProfilePicture('')}
                className="text-xs text-red-400 hover:text-red-300 cursor-pointer"
              >
                Remove photo
              </button>
            )}
          </div>

          {/* Nickname Input */}
          <div>
            <label className="block text-xs font-semibold text-[#B3B3B3] uppercase tracking-wider mb-2">
              Nickname *
            </label>
            <input
              type="text"
              value={nickname}
              onChange={(e) => {
                setNickname(e.target.value);
                setError('');
              }}
              placeholder="e.g. Ganesh"
              maxLength={20}
              className="w-full bg-[#1F1F1F] border border-[#2A2A2A] focus:border-[#E5093F] text-white rounded-lg px-4 py-3 outline-none text-base transition-colors"
              required
            />
          </div>

          {error && <p className="text-sm text-red-500 font-medium">{error}</p>}

          <div className="space-y-3">
            <button
              type="submit"
              className="w-full bg-[#E5093F] hover:bg-[#F31A50] text-white font-semibold py-3 px-6 rounded-lg transition-colors shadow-lg shadow-[#E5093F]/20 flex items-center justify-center space-x-2 cursor-pointer"
            >
              <Check className="w-5 h-5" />
              <span>
                {pendingRoomCode
                  ? `Join Room ${pendingRoomCode}`
                  : isEditingExisting
                    ? 'Save Changes'
                    : 'Save Profile'}
              </span>
            </button>

            {isEditingExisting && onLogout && (
              <button
                type="button"
                onClick={handleLogoutClick}
                className="w-full bg-[#1F1F1F] hover:bg-red-950/40 text-red-400 hover:text-red-300 border border-[#2A2A2A] hover:border-red-500/40 font-semibold py-2.5 px-6 rounded-lg transition-colors flex items-center justify-center space-x-2 cursor-pointer text-sm"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout &amp; Delete User Details</span>
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
