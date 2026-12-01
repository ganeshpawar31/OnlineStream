import React, { useState } from 'react';
import { User, Camera, Check, X } from 'lucide-react';

export default function ProfileModal({ isOpen, onClose, onSave, initialProfile }) {
  const [nickname, setNickname] = useState(initialProfile?.nickname || '');
  const [profilePicture, setProfilePicture] = useState(initialProfile?.profilePicture || '');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanNick = nickname.trim();
    if (!cleanNick) {
      setError('Please enter a valid nickname.');
      return;
    }
    setError('');
    onSave({ nickname: cleanNick, profilePicture });
    onClose();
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
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-[#B3B3B3] hover:text-white p-1 rounded-full hover:bg-[#1F1F1F]"
        >
          <X className="w-5 h-5" />
        </button>

        <h2 className="text-2xl font-bold text-white mb-1">Your Profile</h2>
        <p className="text-sm text-[#B3B3B3] mb-6">Choose how your friends see you in LocalWatch</p>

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

          <button
            type="submit"
            className="w-full bg-[#E5093F] hover:bg-[#F31A50] text-white font-semibold py-3 px-6 rounded-lg transition-colors shadow-lg shadow-[#E5093F]/20 flex items-center justify-center space-x-2"
          >
            <Check className="w-5 h-5" />
            <span>Save Profile</span>
          </button>
        </form>
      </div>
    </div>
  );
}
