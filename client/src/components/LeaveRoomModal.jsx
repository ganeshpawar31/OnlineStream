import React from 'react';
import { Trash2, LogOut, X, Film, Loader2 } from 'lucide-react';

export default function LeaveRoomModal({
  isOpen,
  uploadedFiles = [],
  currentMedia,
  isDeleting,
  error,
  onDeleteAndLeave,
  onKeepAndLeave,
  onCancel
}) {
  if (!isOpen) return null;

  const uniqueFiles = [];
  const seen = new Set();
  for (const item of [...uploadedFiles, ...(currentMedia ? [currentMedia] : [])]) {
    if (!item?.fileName && !item?.originalName) continue;
    const key = item.fileName || item.originalName;
    if (seen.has(key)) continue;
    seen.add(key);
    uniqueFiles.push(item);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
      <div className="bg-[#141414] border border-[#2A2A2A] rounded-2xl w-full max-w-md p-6 shadow-2xl relative space-y-5">
        <button
          type="button"
          onClick={onCancel}
          disabled={isDeleting}
          className="absolute top-4 right-4 text-[#B3B3B3] hover:text-white p-1 rounded-full hover:bg-[#1F1F1F] cursor-pointer disabled:opacity-50"
          aria-label="Cancel"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-start space-x-3 pr-6">
          <div className="w-11 h-11 rounded-xl bg-[#E5093F]/15 border border-[#E5093F]/30 text-[#E5093F] flex items-center justify-center shrink-0">
            <Trash2 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">Delete Uploaded Video?</h2>
            <p className="text-sm text-[#B3B3B3] mt-1">
              You are leaving the room. Would you like to delete the uploaded video file{uniqueFiles.length > 1 ? 's' : ''} saved on the server?
            </p>
          </div>
        </div>

        {uniqueFiles.length > 0 && (
          <div className="bg-[#1F1F1F] border border-[#2A2A2A] rounded-xl p-3 max-h-36 overflow-y-auto space-y-2">
            {uniqueFiles.map((file) => (
              <div key={file.fileName || file.id || file.originalName} className="flex items-center space-x-2.5 text-xs text-gray-200">
                <Film className="w-4 h-4 text-[#E5093F] shrink-0" />
                <span className="truncate">{file.originalName || file.fileName}</span>
              </div>
            ))}
          </div>
        )}

        {error && (
          <div className="bg-red-950/60 border border-red-500/40 rounded-lg p-3 text-xs text-red-200">
            {error}
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
          <button
            type="button"
            onClick={onDeleteAndLeave}
            disabled={isDeleting}
            className="flex-1 bg-[#E5093F] hover:bg-[#F31A50] text-white font-semibold py-2.5 px-4 rounded-xl transition-colors flex items-center justify-center space-x-2 text-sm cursor-pointer disabled:opacity-60"
          >
            {isDeleting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Deleting...</span>
              </>
            ) : (
              <>
                <Trash2 className="w-4 h-4" />
                <span>Delete &amp; Leave</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onKeepAndLeave}
            disabled={isDeleting}
            className="flex-1 bg-[#1F1F1F] hover:bg-[#2A2A2A] border border-[#2A2A2A] text-white font-semibold py-2.5 px-4 rounded-xl transition-colors flex items-center justify-center space-x-2 text-sm cursor-pointer disabled:opacity-60"
          >
            <LogOut className="w-4 h-4" />
            <span>Keep &amp; Leave</span>
          </button>
        </div>
      </div>
    </div>
  );
}
