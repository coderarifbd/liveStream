"use client";

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import VideoPlayer from '@/components/VideoPlayer';
import { ArrowLeft, MessageSquare, Send, Users, Activity, Share2, AlertTriangle, Sparkles } from 'lucide-react';

// Generate consistent vibrant colors for chat usernames
const getNicknameColor = (username) => {
  if (!username) return 'hsl(0, 0%, 100%)';
  if (username === 'Admin') return 'hsl(346, 100%, 60%)'; // Red for Admin
  let hash = 0;
  for (let i = 0; i < username.length; i++) {
    hash = username.charCodeAt(i) + ((hash << 5) - hash);
  }
  const h = Math.abs(hash % 360);
  return `hsl(${h}, 85%, 75%)`;
};

export default function Watch() {
  const { id } = useParams();
  const router = useRouter();
  const [match, setMatch] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Chat state
  const [chatMessages, setChatMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [viewerCount, setViewerCount] = useState(1);
  const [username, setUsername] = useState('');
  const [isEditingName, setIsEditingName] = useState(false);
  const [tempName, setTempName] = useState('');
  const [showAdBanner, setShowAdBanner] = useState(false);
  const [settings, setSettings] = useState({
    fifaLink: '/?search=fifa',
    telegramLink: 'https://t.me/cricfootlivematch',
    monetagDirectLink: 'https://omg10.com/4/11149632',
    cloudflareWorkerUrl: ''
  });
  const chatBodyRef = useRef(null);

  // Tabbed sidebar state for retention optimization
  const [sidebarTab, setSidebarTab] = useState('chat'); // 'chat' or 'channels'
  const [allMatches, setAllMatches] = useState([]);

  // Fetch other channels to show in the sidebar TV list
  useEffect(() => {
    async function loadAllMatches() {
      try {
        const res = await fetch('/api/matches');
        if (res.ok) {
          const data = await res.json();
          setAllMatches(data);
        }
      } catch (err) {
        console.error("Failed to load other channels:", err);
      }
    }
    loadAllMatches();
  }, []);

  // Fetch match details
  useEffect(() => {
    async function fetchMatch() {
      try {
        const res = await fetch(`/api/matches/${id}`);
        if (!res.ok) {
          if (res.status === 404) throw new Error("Match not found");
          throw new Error("Failed to load match details");
        }
        const data = await res.json();
        
        // Update state if stream URL or referer changed to auto-reload player
        setMatch(prevMatch => {
          if (!prevMatch) return data;
          if (prevMatch.streamUrl !== data.streamUrl || prevMatch.referer !== data.referer) {
            return data;
          }
          return prevMatch;
        });
      } catch (err) {
        if (!match) setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    
    if (id) {
      fetchMatch();
      // Poll every 15 seconds to check if Admin updated the stream URL
      const interval = setInterval(fetchMatch, 15000);
      return () => clearInterval(interval);
    }
  }, [id]);

  // Initialize user nickname and ad banner preference on client side
  useEffect(() => {
    let savedName = localStorage.getItem('chat_nickname');
    if (!savedName) {
      savedName = `Guest_${Math.floor(1000 + Math.random() * 9000)}`;
      localStorage.setItem('chat_nickname', savedName);
    }
    setUsername(savedName);
    setTempName(savedName);

    const hideAdBanner = localStorage.getItem('hide_ad_banner');
    if (!hideAdBanner) {
      setShowAdBanner(true);
    }
  }, []);

  useEffect(() => {
    async function loadSettings() {
      try {
        const res = await fetch(`/api/settings?t=${Date.now()}`, { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          setSettings(data);
        }
      } catch (err) {
        console.error("Failed to load settings on watch page:", err);
      }
    }
    loadSettings();

    if (typeof window !== 'undefined') {
      window.addEventListener('siteSettingsUpdated', loadSettings);
      window.addEventListener('focus', loadSettings);
    }

    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('siteSettingsUpdated', loadSettings);
        window.removeEventListener('focus', loadSettings);
      }
    };
  }, []);

  // Inject Adsterra Native and Skyscraper ads after mount
  useEffect(() => {
    if (!match) return;

    // 1. Native Banner Ad
    const nativeContainer = document.getElementById('container-763114a527dcb28c7912dae149dd3325');
    if (nativeContainer && !nativeContainer.hasChildNodes()) {
      const script = document.createElement('script');
      script.async = true;
      script.dataset.cfasync = 'false';
      script.src = 'https://pl29747855.effectivecpmnetwork.com/763114a527dcb28c7912dae149dd3325/invoke.js';
      nativeContainer.appendChild(script);
    }

    // 2. Skyscraper Banner 160x300
    const skyContainer = document.getElementById('ad-skyscraper-container');
    if (skyContainer && !skyContainer.hasChildNodes()) {
      window.atOptions = {
        'key' : '3330a00a6df91f1e93d5f32a1d2a4226',
        'format' : 'iframe',
        'height' : 300,
        'width' : 160,
        'params' : {}
      };
      const script = document.createElement('script');
      script.src = 'https://www.highperformanceformat.com/3330a00a6df91f1e93d5f32a1d2a4226/invoke.js';
      skyContainer.appendChild(script);
    }
  }, [match]);

  const handleCloseAdBanner = () => {
    setShowAdBanner(false);
    localStorage.setItem('hide_ad_banner', 'true');
  };

  // Real live chat polling
  useEffect(() => {
    if (!match || match.status !== 'live') return;

    const fetchChat = async () => {
      try {
        const res = await fetch(`/api/chat?matchId=${id}`);
        if (res.ok) {
          const data = await res.json();
          setChatMessages(data);
        }
      } catch (err) {
        console.error("Error fetching chat messages:", err);
      }
    };

    fetchChat();
    const chatInterval = setInterval(fetchChat, 3000);

    return () => {
      clearInterval(chatInterval);
    };
  }, [match, id]);

  // Real active viewer session tracking (heartbeat)
  useEffect(() => {
    if (!match || match.status !== 'live') return;

    let clientId = localStorage.getItem('match_client_id');
    if (!clientId) {
      clientId = `c_${Math.random().toString(36).substring(2, 11)}_${Date.now()}`;
      localStorage.setItem('match_client_id', clientId);
    }

    const sendHeartbeat = async () => {
      try {
        const res = await fetch(`/api/matches/${id}/viewers`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ clientId })
        });
        if (res.ok) {
          const data = await res.json();
          setViewerCount(data.viewerCount);
        }
      } catch (err) {
        console.error("Heartbeat error:", err);
      }
    };

    sendHeartbeat();
    const interval = setInterval(sendHeartbeat, 10000); // Send heartbeat every 10 seconds

    return () => clearInterval(interval);
  }, [match, id]);

  // Scroll chat container to bottom on new messages if user is already near the bottom (prevents page jumps & scroll disruption)
  useEffect(() => {
    if (chatBodyRef.current) {
      const container = chatBodyRef.current;
      const threshold = 150; // px threshold from bottom
      const isNearBottom = container.scrollHeight - container.clientHeight - container.scrollTop < threshold;
      
      if (isNearBottom || chatMessages.length <= 1) {
        container.scrollTop = container.scrollHeight;
      }
    }
  }, [chatMessages]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputMessage.trim()) return;

    const currentText = inputMessage;
    setInputMessage(''); // snappy clear

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          username: username || 'Guest',
          text: currentText,
          matchId: parseInt(id, 10)
        })
      });

      if (res.ok) {
        const newMessage = await res.json();
        setChatMessages(prev => [...prev, newMessage]);
      } else {
        console.error("Failed to send message");
        setInputMessage(currentText);
      }
    } catch (err) {
      console.error("Error sending message:", err);
      setInputMessage(currentText);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-[70vh] bg-[#08080c] text-white">
        <div className="w-12 h-12 border-4 border-red-500 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-gray-400 text-sm font-medium">Loading live player session...</p>
      </div>
    );
  }

  if (error || !match) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-[70vh] bg-[#08080c] text-white px-4">
        <AlertTriangle className="w-16 h-16 text-red-500 mb-4 animate-pulse" />
        <h2 className="text-2xl font-bold mb-2">Error Loading Stream</h2>
        <p className="text-gray-400 mb-6 text-center max-w-sm">{error || "The requested match could not be found."}</p>
        <a href="/" className="px-5 py-2.5 bg-white/5 border border-white/10 hover:bg-white/10 rounded-xl flex items-center gap-2 text-sm font-semibold transition-all duration-300">
          <ArrowLeft className="w-4 h-4" />
          Back to Homepage
        </a>
      </div>
    );
  }

  const isLive = match.status === 'live';
  const isUpcoming = match.status === 'upcoming';

  return (
    <div className="flex-1 bg-[#08080c] text-white py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Back navigation */}
        <div className="mb-6">
          <a href="/" className="inline-flex items-center gap-2 text-sm font-medium text-gray-400 hover:text-white transition-colors duration-300">
            <ArrowLeft className="w-4 h-4" />
            Back to Channels
          </a>
        </div>

        {/* Player Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          
          {/* Main Video Stream Player Column */}
          <div className="lg:col-span-2 space-y-6">
            {match.isEmbed ? (
              <div className="w-full relative rounded-2xl overflow-hidden border border-white/10 shadow-2xl bg-black aspect-video flex items-center justify-center">
                {match.embedCode?.trim().startsWith('<iframe') ? (
                  <div 
                    className="w-full h-full [&_iframe]:w-full [&_iframe]:h-full"
                    dangerouslySetInnerHTML={{ 
                      __html: match.embedCode.replace('<iframe', '<iframe sandbox="allow-scripts allow-same-origin allow-presentation allow-pointer-lock"') 
                    }} 
                  />
                ) : (
                  <iframe
                    src={match.embedCode || match.streamUrl}
                    className="w-full h-full border-0"
                    allowFullScreen
                    sandbox="allow-scripts allow-same-origin allow-presentation allow-pointer-lock"
                  />
                )}
              </div>
            ) : (
              (() => {
                const getProxyUrl = (m) => {
                  if (!m.useProxy) return m.streamUrl?.trim();
                  const cfUrl = settings.cloudflareWorkerUrl?.trim().replace(/\/$/, '');
                  if (cfUrl) {
                    const refUrl = m.referer?.trim() || 'https://google.com/';
                    const refB64 = btoa(refUrl).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
                    const streamUrlClean = (m.streamUrl?.trim() || '').replace(/^https?:\/\//, '');
                    return `${cfUrl}/p/${refB64}/${streamUrlClean}`;
                  }
                  return `/api/proxy-stream/${m.id}`;
                };

                return (
                  <VideoPlayer 
                    key={match.streamUrl?.trim() + (match.referer?.trim() || '') + settings.cloudflareWorkerUrl}
                    src={getProxyUrl(match)} 
                    title={match.title} 
                    isFlv={match.streamUrl?.trim().includes('.flv')}
                    useProxy={match.useProxy}
                  />
                );
              })()
            )}

            {/* Match details & controls */}
            <div className="border border-white/5 bg-[#0f0f16]/30 rounded-2xl p-6 backdrop-blur-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/5 pb-5">
                <div>
                  <div className="flex items-center gap-2.5 mb-2.5">
                    <span className="text-xs font-bold text-red-500 uppercase tracking-widest">
                      {match.category?.name}
                    </span>
                    <span className="w-1.5 h-1.5 rounded-full bg-white/20" />
                    <span className="text-xs font-medium text-gray-400">
                      ID: #{match.id}
                    </span>
                  </div>
                  <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white leading-tight">
                    {match.title}
                  </h1>
                </div>

                <div className="flex items-center gap-3">
                  {isLive && (
                    <div className="flex items-center gap-1.5 px-3 py-1.5 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl text-xs font-bold uppercase tracking-wider">
                      <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
                      Live
                    </div>
                  )}
                  {isUpcoming && (
                    <div className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded-xl text-xs font-bold uppercase tracking-wider">
                      Upcoming
                    </div>
                  )}
                  {!isLive && !isUpcoming && (
                    <div className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-500/10 border border-gray-500/20 text-gray-400 rounded-xl text-xs font-bold uppercase tracking-wider">
                      Finished
                    </div>
                  )}
                </div>
              </div>

              {/* Status and Action bar */}
              <div className="flex items-center justify-between mt-5 text-sm text-gray-400">
                <div className="flex items-center gap-6">
                  {isLive && (
                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4 text-gray-500" />
                      <span><strong className="text-white font-semibold">{viewerCount}</strong> streaming now</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <Activity className="w-4 h-4 text-green-500" />
                    <span className="text-green-500 font-medium">HD 1080p Stream</span>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <a
                    href={settings.monetagDirectLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-red-500/20 transition-all duration-300"
                  >
                    <Activity className="w-3.5 h-3.5 animate-pulse" />
                    <span>Backup Fast Server</span>
                  </a>
                  
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(window.location.href);
                      alert("Match watch link copied to clipboard!");
                    }}
                    className="flex items-center gap-2 text-white hover:text-red-400 font-semibold transition-colors duration-300"
                  >
                    <Share2 className="w-4 h-4" />
                    <span>Share</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Native Ad Container */}
            <div className="border border-white/5 bg-[#0f0f16]/30 rounded-2xl p-4 backdrop-blur-sm">
              <div className="text-[10px] text-gray-500 uppercase tracking-widest font-bold mb-2">Sponsored Link</div>
              <div id="container-763114a527dcb28c7912dae149dd3325" className="w-full flex justify-center overflow-hidden min-h-[80px]" />
            </div>
          </div>

          {/* Sidebar Column (Chat + Skyscraper Ad) */}
          <div className="space-y-6 lg:col-span-1">
            {/* Sidebar (Live Chat Room) */}
            <div className="h-[520px] lg:h-[calc(100vh-280px)] min-h-[400px] max-h-[600px] border border-white/5 bg-[#0f0f16]/30 rounded-2xl flex flex-col backdrop-blur-sm overflow-hidden">
              {/* Sidebar Tabs */}
              <div className="flex border-b border-white/5 bg-white/5">
                <button
                  onClick={() => setSidebarTab('chat')}
                  className={`flex-1 py-3 text-center text-xs font-bold uppercase tracking-wider transition-all duration-300 cursor-pointer ${
                    sidebarTab === 'chat'
                      ? 'bg-white/[0.03] text-red-400 border-b-2 border-red-500'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  💬 Live Chat
                </button>
                <button
                  onClick={() => setSidebarTab('channels')}
                  className={`flex-1 py-3 text-center text-xs font-bold uppercase tracking-wider transition-all duration-300 cursor-pointer ${
                    sidebarTab === 'channels'
                      ? 'bg-white/[0.03] text-red-400 border-b-2 border-red-500'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  📺 TV Channels
                </button>
              </div>

              {sidebarTab === 'chat' ? (
                <>
                  {/* Telegram Channel Promotion Link */}
                  <a
                    href={settings.telegramLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-sky-500/10 border-b border-white/5 px-4 py-2.5 flex items-center justify-between hover:bg-sky-500/20 transition-all duration-300 group/tg"
                  >
                    <div className="flex items-center gap-2">
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-sky-500"></span>
                      </span>
                      <span className="text-[11px] font-semibold text-sky-400 group-hover/tg:text-sky-300 transition-colors">Join Telegram for Live Updates</span>
                    </div>
                    <span className="text-[10px] font-bold bg-sky-500 text-white px-2.5 py-0.5 rounded-lg shadow shadow-sky-500/30">Join</span>
                  </a>

                  {/* Chat Body messages */}
                  <div ref={chatBodyRef} className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin">
                    {chatMessages.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center text-center p-4">
                        <MessageSquare className="w-8 h-8 text-gray-600 mb-2" />
                        <p className="text-xs text-gray-500 max-w-[180px]">
                          {isLive ? "Waiting for chat messages..." : "Chat is disabled for completed/upcoming streams."}
                        </p>
                      </div>
                    ) : (
                      chatMessages.map((msg) => {
                        const msgTime = msg.createdAt ? new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }) : '';
                        return (
                          <div key={msg.id} className="text-sm leading-relaxed flex flex-col">
                            <div className="flex items-baseline gap-2 mb-0.5">
                              <span 
                                className="font-semibold text-xs"
                                style={{ color: getNicknameColor(msg.username) }}
                              >
                                {msg.username} {msg.isAdmin && <span className="text-[9px] bg-red-500/20 px-1 py-0.5 rounded text-red-400 ml-1">Admin</span>}
                              </span>
                              <span className="text-[9px] text-gray-600">{msgTime}</span>
                            </div>
                            <p className="text-gray-300 text-xs bg-white/5 px-3 py-2 rounded-xl rounded-tl-none border border-white/5 self-start break-all">
                              {msg.text}
                            </p>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Nickname display and editor */}
                  {isLive && (
                    <div className="px-4 py-2 border-t border-white/5 bg-white/[0.02] flex items-center justify-between text-xs text-gray-400">
                      {isEditingName ? (
                        <div className="flex items-center gap-2 w-full">
                          <input
                            type="text"
                            value={tempName}
                            onChange={(e) => setTempName(e.target.value)}
                            maxLength={20}
                            className="flex-1 bg-black/60 border border-white/20 rounded px-2 py-1 text-xs text-white outline-none focus:border-red-500/50"
                            placeholder="Enter nickname..."
                            autoFocus
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const name = tempName.trim() || `Guest_${Math.floor(1000 + Math.random() * 9000)}`;
                              setUsername(name);
                              setTempName(name);
                              localStorage.setItem('chat_nickname', name);
                              setIsEditingName(false);
                            }}
                            className="text-red-400 hover:text-red-300 font-bold px-2 py-1 bg-white/5 rounded text-[10px]"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setTempName(username);
                              setIsEditingName(false);
                            }}
                            className="text-gray-500 hover:text-gray-400 px-2 py-1 text-[10px]"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between w-full">
                          <span className="truncate">Chatting as: <strong style={{ color: getNicknameColor(username) }} className="font-semibold">{username}</strong></span>
                          <button
                            type="button"
                            onClick={() => setIsEditingName(true)}
                            className="text-red-400 hover:text-red-300 hover:underline text-[10px] font-bold"
                          >
                            Change Name
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Chat Input */}
                  <form onSubmit={handleSendMessage} className="p-4 border-t border-white/5 bg-white/5 flex gap-2">
                    <input
                      type="text"
                      placeholder={isLive ? "Type a message..." : "Chat unavailable"}
                      disabled={!isLive}
                      value={inputMessage}
                      onChange={(e) => setInputMessage(e.target.value)}
                      className="flex-1 bg-black/50 border border-white/10 rounded-xl px-3 text-xs outline-none text-white focus:border-red-500/50 disabled:opacity-50"
                    />
                    <button
                      type="submit"
                      disabled={!isLive || !inputMessage.trim()}
                      className="p-2.5 bg-red-500 hover:bg-red-400 disabled:opacity-50 text-white rounded-xl transition-all duration-300 flex items-center justify-center cursor-pointer shadow-lg shadow-red-500/25"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </form>
                </>
              ) : (
                /* TV Channels List View for Retention */
                <div className="flex-1 overflow-y-auto p-4 space-y-3 scrollbar-thin">
                  {allMatches.map(item => {
                    const isActive = item.id === parseInt(id, 10) || item.slug === id;
                    return (
                      <Link
                        key={item.id}
                        href={`/watch/${item.slug || item.id}`}
                        className={`flex items-center gap-3 p-2.5 rounded-xl border transition-all duration-300 cursor-pointer ${
                          isActive
                            ? 'bg-red-500/10 border-red-500/35 text-red-400 shadow-lg shadow-red-500/5'
                            : 'bg-white/[0.02] border-white/5 text-gray-300 hover:bg-white/[0.06] hover:text-white'
                        }`}
                      >
                        <div className="w-14 h-9 rounded-lg overflow-hidden bg-black flex-shrink-0 relative">
                          <img
                            src={item.thumbnail || 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?q=80&w=300'}
                            alt={item.title}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              e.target.onerror = null;
                              e.target.src = 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?q=80&w=300';
                            }}
                          />
                          {item.status === 'live' && (
                            <div className="absolute top-0.5 left-0.5 bg-red-600 text-[6px] font-black uppercase px-1 py-0.2 rounded tracking-widest animate-pulse">LIVE</div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="text-xs font-extrabold truncate leading-snug">{item.title}</h4>
                          <span className="text-[9px] text-gray-500 uppercase tracking-widest font-bold mt-0.5 block">
                            {item.category?.name}
                          </span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Skyscraper Banner 160x300 Ad */}
            <div className="border border-white/5 bg-[#0f0f16]/30 rounded-2xl p-4 backdrop-blur-sm flex flex-col items-center">
              <div className="text-[10px] text-gray-500 uppercase tracking-widest font-bold mb-2">Advertisement</div>
              <div id="ad-skyscraper-container" className="w-[160px] h-[300px] overflow-hidden flex items-center justify-center bg-black/10 border border-white/5 rounded-lg" />
            </div>
          </div>

        </div>

      </div>

      {/* Premium Server Sticky Bottom Banner */}
      {showAdBanner && (
        <div className="fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:max-w-md bg-[#0d0d14]/95 border border-red-500/30 rounded-2xl p-4 shadow-2xl backdrop-blur-lg z-50 animate-slide-up transition-all duration-300">
          <div className="flex gap-3">
            <div className="flex-shrink-0 mt-0.5">
              <div className="w-8 h-8 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400">
                <Sparkles className="w-4 h-4 text-amber-400 animate-pulse" />
              </div>
            </div>
            <div className="flex-1">
              <h4 className="text-sm font-bold text-white mb-1 flex items-center gap-1.5">
                ⚡ Stream Buffering?
              </h4>
              <p className="text-xs text-gray-400 leading-relaxed mb-3">
                Switch to our Premium High-Speed Server for smooth, buffer-free HD stream without any intrusive ads.
              </p>
              <div className="flex items-center gap-2">
                <a
                  href={settings.monetagDirectLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-1.5 bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-red-500/20 transition-all duration-300 flex items-center gap-1"
                >
                  Switch Server ⚡
                </a>
                <button
                  onClick={handleCloseAdBanner}
                  className="px-3 py-1.5 bg-white/5 border border-white/10 hover:bg-white/10 text-gray-400 hover:text-white rounded-xl text-xs font-semibold transition-all duration-300"
                >
                  Dismiss
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
