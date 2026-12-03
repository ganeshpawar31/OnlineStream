import React, { useRef, useState, useEffect } from 'react';
import { Play, Pause, Volume2, VolumeX, Upload, Film, Radio, RefreshCw, Loader2, Maximize2 } from 'lucide-react';
import { getMediaUrl, uploadMedia } from '../services/api';

export default function VideoPlayer({ roomId, isHost, userId, room, socket, onMediaUploaded, chatInputRef }) {
  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const isSeekingRef = useRef(false);
  const lastSeekEmitRef = useRef(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadingFile, setUploadingFile] = useState(null);

  const currentMedia = room?.currentMedia;
  const mediaUrl = currentMedia ? getMediaUrl(roomId, currentMedia.id) : null;

  useEffect(() => {
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
  }, [currentMedia?.id]);

  const toggleFullScreen = () => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().catch(err => console.warn(err));
    } else {
      document.exitFullscreen?.().catch(err => console.warn(err));
    }
  };

  const skipForward = () => {
    const v = videoRef.current;
    if (!v) return;
    const dur = duration || v.duration || 0;
    const newPos = Math.min(dur, v.currentTime + 10);
    v.currentTime = newPos;
    setCurrentTime(newPos);
    emitSeek(newPos, true);
  };

  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !isMuted;
    setIsMuted(!isMuted);
  };

  useEffect(() => {
    if (!socket) return;
    const handlePlay = ({ position, triggeredBy }) => {
      if (triggeredBy === userId) return;
      const v = videoRef.current;
      if (v) {
        if (Math.abs(v.currentTime - position) > 0.5) {
          v.currentTime = position;
          setCurrentTime(position);
        }
        v.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
      }
    };
    const handlePause = ({ position, triggeredBy }) => {
      if (triggeredBy === userId) return;
      const v = videoRef.current;
      if (v) {
        v.pause();
        if (Math.abs(v.currentTime - position) > 0.5) {
          v.currentTime = position;
        }
        setCurrentTime(position);
        setIsPlaying(false);
      }
    };
    const handleSeek = ({ position, triggeredBy }) => {
      if (triggeredBy === userId) return;
      if (videoRef.current) {
        videoRef.current.currentTime = position;
      }
      setCurrentTime(position);
    };
    const handleError = ({ message }) => {
      if (message) console.warn('Socket error:', message);
    };

    socket.on('playback_play', handlePlay);
    socket.on('playback_pause', handlePause);
    socket.on('playback_seek', handleSeek);
    socket.on('error_message', handleError);
    return () => {
      socket.off('playback_play', handlePlay);
      socket.off('playback_pause', handlePause);
      socket.off('playback_seek', handleSeek);
      socket.off('error_message', handleError);
    };
  }, [socket, userId]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      const activeEl = document.activeElement;
      const isInputFocused = activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA' || activeEl.isContentEditable);

      // 6. ctrl + m for message writing (for chat)
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'm') {
        e.preventDefault();
        chatInputRef?.current?.focus();
        return;
      }

      if (isInputFocused && activeEl !== chatInputRef?.current) {
        return;
      }

      if (!mediaUrl) return;

      const key = e.key.toLowerCase();

      if (key === 'f') {
        // 1. f for full screen
        e.preventDefault();
        toggleFullScreen();
      } else if (key === 'l') {
        // 2. l for 10sec forward
        e.preventDefault();
        skipForward();
      } else if (key === 'k') {
        // 3. k for pause
        e.preventDefault();
        togglePlay();
      } else if (key === 'm') {
        // 4. m for mute
        e.preventDefault();
        toggleMute();
      } else if (e.code === 'Space' || key === ' ') {
        // 5. spacebar for pause
        e.preventDefault();
        togglePlay();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [mediaUrl, isPlaying, isMuted, duration, socket, roomId, userId, chatInputRef]);

  const handleLoaded = () => {
    const v = videoRef.current;
    if (!v || !room?.playbackState) return;
    const dur = v.duration || 0;
    setDuration(dur);
    const { isPlaying: sPlay, position, lastUpdated } = room.playbackState;
    let target = position + (sPlay && lastUpdated ? (Date.now() - lastUpdated) / 1000 : 0);
    if (dur > 0) target = Math.min(target, dur);
    const safeTarget = Math.max(0, target);
    v.currentTime = safeTarget;
    setCurrentTime(safeTarget);
    if (sPlay) v.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
  };

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (isPlaying) {
      v.pause();
      setIsPlaying(false);
      socket?.emit('pause', { roomId, userId, position: v.currentTime });
    } else {
      v.play().then(() => {
        setIsPlaying(true);
        socket?.emit('play', { roomId, userId, position: v.currentTime });
      }).catch(console.error);
    }
  };

  const emitSeek = (position, force = false) => {
    const now = Date.now();
    if (force || now - lastSeekEmitRef.current >= 100) {
      lastSeekEmitRef.current = now;
      socket?.emit('seek', { roomId, userId, position });
    }
  };

  const handleSeek = (e) => {
    const newPos = parseFloat(e.target.value);
    setCurrentTime(newPos);
    if (videoRef.current) {
      videoRef.current.currentTime = newPos;
    }
    emitSeek(newPos, !isSeekingRef.current);
  };

  const commitSeek = (e) => {
    if (!isSeekingRef.current) return;
    isSeekingRef.current = false;
    const finalPos = parseFloat(e.target.value);
    setCurrentTime(finalPos);
    if (videoRef.current) {
      videoRef.current.currentTime = finalPos;
    }
    emitSeek(finalPos, true);
  };

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (videoRef.current && !videoRef.current.paused) {
      videoRef.current.pause();
      setIsPlaying(false);
    }

    try {
      setIsUploading(true);
      setUploadProgress(0);
      setUploadingFile({ name: file.name, size: file.size, uploadedBytes: 0 });
      const data = await uploadMedia(roomId, userId, file, (percent, loaded) => {
        setUploadProgress(percent);
        setUploadingFile((prev) => (prev ? { ...prev, uploadedBytes: loaded } : prev));
      });
      socket?.emit('media_changed', { roomId, userId, media: data.media });
      if (onMediaUploaded) onMediaUploaded(data.media, data.room);
    } catch (err) {
      alert(err.message || 'Upload failed.');
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
      setUploadingFile(null);
    }
  };

  const fmt = (s) => (!s || isNaN(s)) ? '00:00' : `${Math.floor(s/60).toString().padStart(2,'0')}:${Math.floor(s%60).toString().padStart(2,'0')}`;

  const formatBytes = (bytes) => {
    if (!bytes || bytes <= 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB'];
    const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
    return `${(bytes / (1024 ** idx)).toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`;
  };

  return (
    <div ref={containerRef} className="bg-[#141414] border border-[#2A2A2A] rounded-2xl overflow-hidden shadow-2xl flex flex-col">
      <div className="relative aspect-video bg-black flex items-center justify-center group">
        {mediaUrl ? (
          <video
            key={currentMedia?.id || 'empty'}
            ref={videoRef}
            src={mediaUrl}
            onTimeUpdate={() => {
              if (!isSeekingRef.current && videoRef.current) {
                setCurrentTime(videoRef.current.currentTime);
              }
            }}
            onLoadedMetadata={handleLoaded}
            onEnded={() => setIsPlaying(false)}
            className="w-full h-full object-contain"
            playsInline
          />
        ) : (
          <div className="p-8 text-center space-y-3">
            <div className="w-14 h-14 mx-auto rounded-full bg-[#1F1F1F] flex items-center justify-center text-[#E5093F]"><Film className="w-7 h-7" /></div>
            <h3 className="text-lg font-bold text-white">No Media Selected</h3>
            <p className="text-xs text-[#B3B3B3]">{isHost ? 'Select a local video file from your computer.' : 'Waiting for host...'}</p>
            {isHost && (
              <label className="bg-[#E5093F] hover:bg-[#F31A50] text-white font-bold py-2.5 px-5 rounded-xl cursor-pointer inline-flex items-center space-x-2 text-sm">
                <Upload className="w-4 h-4" /><span>Select Video</span>
                <input type="file" accept="video/mp4,video/webm,video/ogg,video/mkv" onChange={handleFile} disabled={isUploading} className="hidden" />
              </label>
            )}
          </div>
        )}

        {isUploading && (
          <div className="absolute inset-0 z-30 bg-[#0A0A0A]/95 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-[#E5093F]/15 border border-[#E5093F]/40 flex items-center justify-center text-[#E5093F]">
              <Loader2 className="w-8 h-8 animate-spin" />
            </div>
            <div className="space-y-1 max-w-md w-full">
              <h3 className="text-lg font-bold text-white">
                {uploadProgress >= 100 ? 'Processing Video...' : 'Uploading Video...'}
              </h3>
              {uploadingFile?.name && (
                <p className="text-xs text-[#B3B3B3] truncate px-4">{uploadingFile.name}</p>
              )}
            </div>
            <div className="w-full max-w-md space-y-2">
              <div className="w-full h-2.5 bg-[#1F1F1F] border border-[#2A2A2A] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#E5093F] transition-all duration-150 ease-out rounded-full"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-xs text-[#B3B3B3] font-mono">
                <span>
                  {uploadingFile ? `${formatBytes(uploadingFile.uploadedBytes)} / ${formatBytes(uploadingFile.size)}` : ''}
                </span>
                <span className="text-white font-semibold">{uploadProgress}%</span>
              </div>
            </div>
            <p className="text-[11px] text-[#777]">Please keep this tab open until the upload finishes.</p>
          </div>
        )}

        <div className="absolute top-3 left-3 z-20 flex items-center space-x-1.5 bg-black/60 px-2.5 py-1 rounded-full border border-white/10 text-[11px]">
          <Radio className="w-3 h-3 text-emerald-400 animate-pulse" />
          <span className="text-white font-medium">● SYNCED</span>
        </div>
        {isHost && mediaUrl && !isUploading && (
          <label className="absolute top-3 right-3 z-20 opacity-0 group-hover:opacity-100 bg-black/70 hover:bg-black/90 text-white text-xs px-2.5 py-1 rounded-lg cursor-pointer flex items-center space-x-1 transition-opacity">
            <RefreshCw className="w-3 h-3" /><span>Change Video</span>
            <input type="file" accept="video/mp4,video/webm,video/ogg,video/mkv" onChange={handleFile} disabled={isUploading} className="hidden" />
          </label>
        )}
      </div>

      {mediaUrl && (
        <div className="p-3 bg-[#0D0D0D] border-t border-[#2A2A2A] space-y-2">
          <div className="flex items-center space-x-2 text-xs">
            <span className="font-mono text-[#B3B3B3]">{fmt(currentTime)}</span>
            <input
              type="range"
              min={0}
              max={duration || 100}
              step="any"
              value={currentTime}
              onChange={handleSeek}
              onPointerDown={() => { isSeekingRef.current = true; }}
              onPointerUp={commitSeek}
              onPointerCancel={commitSeek}
              disabled={isUploading}
              className="flex-1 accent-[#E5093F] h-1.5 bg-[#2A2A2A] rounded-lg cursor-pointer"
            />
            <span className="font-mono text-[#B3B3B3]">{fmt(duration)}</span>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <button onClick={togglePlay} disabled={isUploading} title="Play/Pause (k / Space)" className="w-9 h-9 rounded-lg bg-[#E5093F] hover:bg-[#F31A50] text-white flex items-center justify-center cursor-pointer disabled:opacity-50">
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
              </button>
              <button onClick={toggleMute} title="Mute/Unmute (m)" className="text-[#B3B3B3] hover:text-white p-1 cursor-pointer">
                {isMuted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </div>
            <div className="flex items-center space-x-3">
              <span className="text-xs text-[#777] truncate max-w-[180px]">{currentMedia?.originalName}</span>
              <button onClick={toggleFullScreen} title="Fullscreen (f)" className="text-[#B3B3B3] hover:text-white p-1 cursor-pointer">
                <Maximize2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
