import React, { useRef, useState, useEffect } from 'react';
import { Play, Pause, Volume2, VolumeX, Upload, Film, Radio, RefreshCw } from 'lucide-react';
import { getMediaUrl, uploadMedia } from '../services/api';

export default function VideoPlayer({ roomId, isHost, userId, room, socket, onMediaUploaded }) {
  const videoRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const currentMedia = room?.currentMedia;
  const mediaUrl = currentMedia ? getMediaUrl(roomId) : null;

  useEffect(() => {
    if (!socket) return;
    const handlePlay = ({ position, triggeredBy }) => {
      if (triggeredBy === userId) return;
      const v = videoRef.current;
      if (v) {
        if (Math.abs(v.currentTime - position) > 0.5) v.currentTime = position;
        v.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
      }
    };
    const handlePause = ({ position, triggeredBy }) => {
      if (triggeredBy === userId) return;
      const v = videoRef.current;
      if (v) {
        v.pause();
        if (Math.abs(v.currentTime - position) > 0.5) v.currentTime = position;
        setIsPlaying(false);
      }
    };
    const handleSeek = ({ position, triggeredBy }) => {
      if (triggeredBy === userId) return;
      if (videoRef.current) videoRef.current.currentTime = position;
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

  const handleLoaded = () => {
    const v = videoRef.current;
    if (!v || !room?.playbackState) return;
    const dur = v.duration || 0;
    setDuration(dur);
    const { isPlaying: sPlay, position, lastUpdated } = room.playbackState;
    let target = position + (sPlay && lastUpdated ? (Date.now() - lastUpdated) / 1000 : 0);
    if (dur > 0) target = Math.min(target, dur);
    v.currentTime = Math.max(0, target);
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

  const handleSeek = (e) => {
    const newPos = parseFloat(e.target.value);
    setCurrentTime(newPos);
    if (videoRef.current) {
      videoRef.current.currentTime = newPos;
      socket?.emit('seek', { roomId, userId, position: newPos });
    }
  };

  const handleFile = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      setIsUploading(true);
      const data = await uploadMedia(roomId, userId, file);
      socket?.emit('media_changed', { roomId, userId, media: data.media });
      if (onMediaUploaded) onMediaUploaded(data.media);
    } catch (err) { alert(err.message || 'Upload failed.'); }
    finally { setIsUploading(false); }
  };

  const fmt = (s) => (!s || isNaN(s)) ? '00:00' : `${Math.floor(s/60).toString().padStart(2,'0')}:${Math.floor(s%60).toString().padStart(2,'0')}`;


  return (
    <div className="bg-[#141414] border border-[#2A2A2A] rounded-2xl overflow-hidden shadow-2xl flex flex-col">
      <div className="relative aspect-video bg-black flex items-center justify-center group">
        {mediaUrl ? (
          <video ref={videoRef} src={mediaUrl} onTimeUpdate={() => videoRef.current && setCurrentTime(videoRef.current.currentTime)} onLoadedMetadata={handleLoaded} className="w-full h-full object-contain" playsInline />
        ) : (
          <div className="p-8 text-center space-y-3">
            <div className="w-14 h-14 mx-auto rounded-full bg-[#1F1F1F] flex items-center justify-center text-[#E5093F]"><Film className="w-7 h-7" /></div>
            <h3 className="text-lg font-bold text-white">No Media Selected</h3>
            <p className="text-xs text-[#B3B3B3]">{isHost ? 'Select a local video file from your computer.' : 'Waiting for host...'}</p>
            {isHost && (
              <label className="bg-[#E5093F] hover:bg-[#F31A50] text-white font-bold py-2.5 px-5 rounded-xl cursor-pointer inline-flex items-center space-x-2 text-sm">
                <Upload className="w-4 h-4" /><span>{isUploading ? 'Uploading...' : 'Select Video'}</span>
                <input type="file" accept="video/mp4,video/webm,video/ogg,video/mkv" onChange={handleFile} disabled={isUploading} className="hidden" />
              </label>
            )}
          </div>
        )}
        <div className="absolute top-3 left-3 z-20 flex items-center space-x-1.5 bg-black/60 px-2.5 py-1 rounded-full border border-white/10 text-[11px]">
          <Radio className="w-3 h-3 text-emerald-400 animate-pulse" />
          <span className="text-white font-medium">● SYNCED</span>
        </div>
        {isHost && mediaUrl && (
          <label className="absolute top-3 right-3 z-20 opacity-0 group-hover:opacity-100 bg-black/70 text-white text-xs px-2.5 py-1 rounded-lg cursor-pointer flex items-center space-x-1">
            <RefreshCw className="w-3 h-3" /><span>Change Video</span>
            <input type="file" accept="video/mp4,video/webm,video/ogg,video/mkv" onChange={handleFile} className="hidden" />
          </label>
        )}
      </div>

      {mediaUrl && (
        <div className="p-3 bg-[#0D0D0D] border-t border-[#2A2A2A] space-y-2">
          <div className="flex items-center space-x-2 text-xs">
            <span className="font-mono text-[#B3B3B3]">{fmt(currentTime)}</span>
            <input type="range" min={0} max={duration || 100} value={currentTime} onChange={handleSeek} disabled={!isHost} className="flex-1 accent-[#E5093F] h-1.5 bg-[#2A2A2A] rounded-lg" />
            <span className="font-mono text-[#B3B3B3]">{fmt(duration)}</span>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <button onClick={togglePlay} className="w-9 h-9 rounded-lg bg-[#E5093F] text-white flex items-center justify-center cursor-pointer">
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
              </button>
              <button onClick={() => { if (videoRef.current) { videoRef.current.muted = !isMuted; setIsMuted(!isMuted); } }} className="text-[#B3B3B3] hover:text-white p-1">
                {isMuted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </div>
            <span className="text-xs text-[#777] truncate max-w-[180px]">{currentMedia?.originalName}</span>
          </div>
        </div>
      )}
    </div>
  );
}
