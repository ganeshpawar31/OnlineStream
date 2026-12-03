import React, { useState, useEffect, useRef } from 'react';
import { Send, MessageSquare, ArrowDown } from 'lucide-react';

export default function ChatBox({ messages = [], onSendMessage, currentUserId, inputRef }) {
  const [inputMsg, setInputMsg] = useState('');
  const [showScrollButton, setShowScrollButton] = useState(false);
  const chatContainerRef = useRef(null);
  const messagesEndRef = useRef(null);
  const prevMessagesLengthRef = useRef(messages.length);

  const scrollToBottom = (smooth = true) => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTo({
        top: chatContainerRef.current.scrollHeight,
        behavior: smooth ? 'smooth' : 'auto',
      });
    } else {
      messagesEndRef.current?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto' });
    }
    setShowScrollButton(false);
  };

  const handleScroll = () => {
    if (!chatContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = chatContainerRef.current;
    if (scrollHeight - scrollTop - clientHeight < 100) {
      setShowScrollButton(false);
    }
  };

  useEffect(() => {
    if (!chatContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = chatContainerRef.current;
    const isNearBottom = scrollHeight - scrollTop - clientHeight < 150;
    const lastMsg = messages[messages.length - 1];
    const isOwnMsg = lastMsg && lastMsg.userId === currentUserId;

    if (messages.length > prevMessagesLengthRef.current) {
      if (isNearBottom || isOwnMsg) {
        scrollToBottom(true);
      } else {
        setShowScrollButton(true);
      }
    } else if (messages.length > 0 && prevMessagesLengthRef.current === 0) {
      scrollToBottom(false);
    }

    prevMessagesLengthRef.current = messages.length;
  }, [messages, currentUserId]);

  const handleSend = (e) => {
    e.preventDefault();
    if (!inputMsg.trim()) return;
    onSendMessage(inputMsg);
    setInputMsg('');
    setTimeout(() => scrollToBottom(true), 50);
  };

  const formatTime = (ts) => {
    if (!ts) return '';
    const d = new Date(ts);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="bg-[#141414] border border-[#2A2A2A] rounded-xl flex flex-col h-[400px] lg:h-[480px] shadow-xl overflow-hidden relative">
      {/* Chat Header */}
      <div className="p-3.5 px-4 border-b border-[#2A2A2A] bg-[#141414] flex items-center justify-between z-10">
        <div className="flex items-center space-x-2">
          <MessageSquare className="w-5 h-5 text-[#E5093F]" />
          <h3 className="font-bold text-white text-base tracking-wide">Room Chat</h3>
        </div>
        <span className="text-xs text-[#777] font-medium">
          {messages.filter((m) => !m.isSystem).length} msgs
        </span>
      </div>

      {/* Messages Scroll Area */}
      <div
        ref={chatContainerRef}
        onScroll={handleScroll}
        className="flex-1 p-4 overflow-y-auto scroll-smooth space-y-3 min-h-0"
      >
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center text-[#777] text-sm space-y-1">
            <MessageSquare className="w-8 h-8 opacity-40 text-[#B3B3B3]" />
            <p>No messages yet.</p>
            <p className="text-xs text-[#555]">Say hello 👋</p>
          </div>
        ) : (
          messages.map((msg) => {
            if (msg.isSystem) {
              return (
                <div key={msg.id} className="text-center my-2 animate-chat-slide-in">
                  <span className="text-[11px] text-[#777777] bg-[#1F1F1F] px-3 py-1 rounded-full border border-[#2A2A2A] inline-block shadow-sm">
                    {msg.message}
                  </span>
                </div>
              );
            }

            const isOwn = msg.userId === currentUserId;

            return (
              <div
                key={msg.id}
                className={`flex items-start space-x-2.5 animate-chat-slide-in ${
                  isOwn ? 'flex-row-reverse space-x-reverse' : ''
                }`}
              >
                {/* Avatar */}
                {msg.profilePicture ? (
                  <img
                    src={msg.profilePicture}
                    alt={msg.nickname}
                    className="w-7 h-7 rounded-full object-cover border border-[#2A2A2A] mt-0.5 shrink-0"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-[#E5093F] text-white flex items-center justify-center font-bold text-xs mt-0.5 shrink-0 shadow-md">
                    {msg.nickname ? msg.nickname.charAt(0).toUpperCase() : 'U'}
                  </div>
                )}

                {/* Message Bubble */}
                <div className={`max-w-[80%] flex flex-col ${isOwn ? 'items-end' : 'items-start'}`}>
                  <div className="flex items-center space-x-2 mb-1 px-1">
                    <span className="text-xs font-semibold text-[#B3B3B3]">
                      {msg.nickname}
                    </span>
                    <span className="text-[10px] text-[#777777]">
                      {formatTime(msg.timestamp)}
                    </span>
                  </div>
                  <div
                    className={`px-3.5 py-2 rounded-2xl text-sm leading-relaxed break-words shadow-md ${
                      isOwn
                        ? 'bg-[#E5093F] text-white rounded-tr-none'
                        : 'bg-[#1F1F1F] text-gray-100 border border-[#2A2A2A] rounded-tl-none'
                    }`}
                  >
                    {msg.message}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Floating Scroll to Bottom Button */}
      {showScrollButton && (
        <button
          onClick={() => scrollToBottom(true)}
          className="absolute bottom-16 right-4 z-20 bg-[#E5093F] hover:bg-[#F31A50] text-white text-xs px-3 py-1.5 rounded-full shadow-lg border border-white/20 flex items-center space-x-1.5 transition-all transform hover:scale-105 animate-bounce cursor-pointer"
        >
          <ArrowDown className="w-3.5 h-3.5" />
          <span>New messages</span>
        </button>
      )}

      {/* Input Footer */}
      <form
        onSubmit={handleSend}
        className="p-3 border-t border-[#2A2A2A] bg-[#0D0D0D] flex space-x-2 rounded-b-xl z-10"
      >
        <input
          ref={inputRef}
          type="text"
          value={inputMsg}
          onChange={(e) => setInputMsg(e.target.value)}
          placeholder="Send a message..."
          className="flex-1 bg-[#1F1F1F] border border-[#2A2A2A] focus:border-[#E5093F] text-white text-sm rounded-lg px-3.5 py-2 outline-none transition-colors"
        />
        <button
          type="submit"
          className="bg-[#E5093F] hover:bg-[#F31A50] text-white p-2.5 rounded-lg transition-all active:scale-95 flex items-center justify-center cursor-pointer shadow-md"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
