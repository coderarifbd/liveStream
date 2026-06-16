"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Plus, Trash2, Edit2, LogOut, Tv, Folder, Save, X, ExternalLink, 
  Sparkles, CheckCircle, AlertCircle, RefreshCw, Calendar, Flame, ToggleLeft,
  Upload, Image as ImageIcon, Settings
} from 'lucide-react';

export default function AdminDashboard() {
  const router = useRouter();
  
  // Dashboard view state
  const [activeTab, setActiveTab] = useState('matches'); // 'matches' | 'categories'
  const [categories, setCategories] = useState([]);
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState({ type: '', message: '' });

  // Category Form State
  const [catName, setCatName] = useState('');
  const [catPriority, setCatPriority] = useState(0);
  const [editingCatId, setEditingCatId] = useState(null);

  // Match Form State
  const [matchTitle, setMatchTitle] = useState('');
  const [matchStreamUrl, setMatchStreamUrl] = useState('');
  const [matchReferer, setMatchReferer] = useState('');
  const [matchThumbnail, setMatchThumbnail] = useState('');
  const [matchBannerUrl, setMatchBannerUrl] = useState('');
  const [matchCategoryId, setMatchCategoryId] = useState('');
  const [matchStatus, setMatchStatus] = useState('live'); // 'live' | 'upcoming' | 'ended'
  const [matchIsEmbed, setMatchIsEmbed] = useState(false);
  const [matchEmbedCode, setMatchEmbedCode] = useState('');
  const [matchUseProxy, setMatchUseProxy] = useState(true);
  const [matchPriority, setMatchPriority] = useState(0);
  const [matchIsPinned, setMatchIsPinned] = useState(false);
  const [matchSlug, setMatchSlug] = useState('');
  const [editingMatchId, setEditingMatchId] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);

  // Settings State
  const [fifaLink, setFifaLink] = useState('/?search=fifa');
  const [telegramLink, setTelegramLink] = useState('https://t.me/cricfootlivematch');
  const [monetagDirectLink, setMonetagDirectLink] = useState('https://omg10.com/4/11149632');
  const [cloudflareWorkerUrl, setCloudflareWorkerUrl] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);

  // Load categories and matches
  async function loadData() {
    try {
      setLoading(true);
      const [catRes, matchRes] = await Promise.all([
        fetch('/api/categories'),
        fetch('/api/matches')
      ]);

      if (catRes.status === 401 || matchRes.status === 401) {
        router.push('/admin/login');
        return;
      }

      if (catRes.ok && matchRes.ok) {
        const catData = await catRes.json();
        const matchData = await matchRes.json();
        setCategories(catData);
        setMatches(matchData);
      }
    } catch (error) {
      showNotification('error', 'Failed to refresh records');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
    loadSettings();
  }, []);

  async function loadSettings() {
    try {
      const res = await fetch(`/api/settings?t=${Date.now()}`, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setFifaLink(data.fifaLink);
        setTelegramLink(data.telegramLink);
        setMonetagDirectLink(data.monetagDirectLink);
        setCloudflareWorkerUrl(data.cloudflareWorkerUrl || '');
      }
    } catch (error) {
      console.error("Failed to load settings in admin page:", error);
    }
  }

  const showNotification = (type, message) => {
    setNotification({ type, message });
    setTimeout(() => setNotification({ type: '', message: '' }), 4000);
  };

  // Logout
  const handleLogout = async () => {
    try {
      const res = await fetch('/api/auth/logout', { method: 'POST' });
      if (res.ok) {
        router.refresh();
        router.push('/admin/login');
      }
    } catch (err) {
      showNotification('error', 'Logout failed');
    }
  };

  // Handle Thumbnail File Upload
  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showNotification('error', 'Please select an image file');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    try {
      setUploading(true);
      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      });

      const data = await res.json();

      if (res.ok) {
        setMatchThumbnail(data.url);
        showNotification('success', 'Thumbnail uploaded successfully');
      } else {
        showNotification('error', data.error || 'Upload failed');
      }
    } catch (err) {
      showNotification('error', 'Upload request failed');
    } finally {
      setUploading(false);
    }
  };

  // Handle Banner File Upload
  const handleBannerUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showNotification('error', 'Please select an image file');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    try {
      setUploadingBanner(true);
      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      });

      const data = await res.json();

      if (res.ok) {
        setMatchBannerUrl(data.url);
        showNotification('success', 'Banner image uploaded successfully');
      } else {
        showNotification('error', data.error || 'Upload failed');
      }
    } catch (err) {
      showNotification('error', 'Upload request failed');
    } finally {
      setUploadingBanner(false);
    }
  };

  // CATEGORY SUBMIT
  const handleCategorySubmit = async (e) => {
    e.preventDefault();
    if (!catName.trim()) {
      showNotification('error', 'Category name is required');
      return;
    }

    try {
      const url = editingCatId ? `/api/categories/${editingCatId}` : '/api/categories';
      const method = editingCatId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: catName, priority: catPriority })
      });

      const data = await res.json();

      if (res.ok) {
        showNotification('success', editingCatId ? 'Category updated' : 'Category created');
        setCatName('');
        setCatPriority(0);
        setEditingCatId(null);
        loadData();
      } else {
        showNotification('error', data.error || 'Operation failed');
      }
    } catch (err) {
      showNotification('error', 'Network failure');
    }
  };

  // CATEGORY DELETE
  const handleCategoryDelete = async (id) => {
    if (!confirm('Are you sure? Deleting a category will delete all associated matches.')) return;

    try {
      const res = await fetch(`/api/categories/${id}`, { method: 'DELETE' });
      const data = await res.json();

      if (res.ok) {
        showNotification('success', 'Category deleted successfully');
        loadData();
      } else {
        showNotification('error', data.error || 'Deletion failed');
      }
    } catch (err) {
      showNotification('error', 'Network failure');
    }
  };

  // MATCH SUBMIT
  const handleMatchSubmit = async (e) => {
    e.preventDefault();
    if (!matchTitle.trim() || (!matchStreamUrl.trim() && !matchEmbedCode.trim()) || !matchCategoryId) {
      showNotification('error', 'Title, stream URL/embed code, and category are required');
      return;
    }

    try {
      const url = editingMatchId ? `/api/matches/${editingMatchId}` : '/api/matches';
      const method = editingMatchId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: matchTitle,
          streamUrl: matchStreamUrl,
          referer: matchReferer,
          thumbnail: matchThumbnail,
          bannerUrl: matchBannerUrl,
          categoryId: matchCategoryId,
          status: matchStatus,
          isEmbed: matchIsEmbed,
          embedCode: matchEmbedCode,
          useProxy: matchUseProxy,
          priority: parseInt(matchPriority, 10) || 0,
          isPinned: !!matchIsPinned,
          slug: matchSlug.trim() || undefined
        })
      });

      const data = await res.json();

      if (res.ok) {
        showNotification('success', editingMatchId ? 'Match details updated' : 'Live stream scheduled');
        clearMatchForm();
        loadData();
      } else {
        const errorMsg = data.error || 'Operation failed';
        const errorDetails = data.details ? ` (${data.details})` : '';
        showNotification('error', `${errorMsg}${errorDetails}`);
      }
    } catch (err) {
      showNotification('error', 'Network failure');
    }
  };

  // MATCH DELETE
  const handleMatchDelete = async (id) => {
    if (!confirm('Are you sure you want to remove this stream?')) return;

    try {
      const res = await fetch(`/api/matches/${id}`, { method: 'DELETE' });
      const data = await res.json();

      if (res.ok) {
        showNotification('success', 'Stream removed successfully');
        loadData();
      } else {
        showNotification('error', data.error || 'Deletion failed');
      }
    } catch (err) {
      showNotification('error', 'Network failure');
    }
  };

  const handleSettingsSubmit = async (e) => {
    e.preventDefault();
    try {
      setSavingSettings(true);
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fifaLink, telegramLink, monetagDirectLink, cloudflareWorkerUrl })
      });
      const data = await res.json();
      if (res.ok) {
        showNotification('success', 'Site configuration saved successfully!');
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new Event('siteSettingsUpdated'));
        }
      } else {
        showNotification('error', data.error || 'Failed to save settings');
      }
    } catch (err) {
      showNotification('error', 'Network error occurred while saving settings');
    } finally {
      setSavingSettings(false);
    }
  };

  const startEditCategory = (cat) => {
    setEditingCatId(cat.id);
    setCatName(cat.name);
    setCatPriority(cat.priority || 0);
    setActiveTab('categories');
  };

  const startEditMatch = (match) => {
    setEditingMatchId(match.id);
    setMatchTitle(match.title);
    setMatchStreamUrl(match.streamUrl || '');
    setMatchReferer(match.referer || '');
    setMatchThumbnail(match.thumbnail || '');
    setMatchBannerUrl(match.bannerUrl || '');
    setMatchCategoryId(match.categoryId.toString());
    setMatchStatus(match.status);
    setMatchIsEmbed(!!match.isEmbed);
    setMatchEmbedCode(match.embedCode || '');
    setMatchUseProxy(match.useProxy !== undefined ? !!match.useProxy : true);
    setMatchPriority(match.priority !== undefined ? match.priority : 0);
    setMatchIsPinned(!!match.isPinned);
    setMatchSlug(match.slug || '');
    setActiveTab('matches');
  };

  const clearMatchForm = () => {
    setEditingMatchId(null);
    setMatchTitle('');
    setMatchStreamUrl('');
    setMatchReferer('');
    setMatchThumbnail('');
    setMatchBannerUrl('');
    setMatchCategoryId('');
    setMatchStatus('live');
    setMatchIsEmbed(false);
    setMatchEmbedCode('');
    setMatchUseProxy(true);
    setMatchPriority(0);
    setMatchIsPinned(false);
    setMatchSlug('');
  };

  return (
    <div className="flex-1 bg-[#08080c] min-h-screen text-white py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Banner header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/5 pb-8 mb-8">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white flex items-center gap-3">
              <Sparkles className="w-8 h-8 text-red-500" />
              Content Console
            </h1>
            <p className="text-gray-400 text-sm mt-1.5">
              Control sports categories, stream URLs, thumbnails, and status parameters.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={loadData}
              className="p-2.5 bg-white/5 border border-white/10 hover:bg-white/10 rounded-xl text-gray-300 hover:text-white transition-all cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              onClick={handleLogout}
              className="px-4 py-2.5 bg-red-950/20 border border-red-500/20 hover:bg-red-500/20 text-red-400 rounded-xl text-sm font-semibold flex items-center gap-2 transition-all cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Log Out
            </button>
          </div>
        </div>

        {/* Global Notification */}
        {notification.message && (
          <div className={`mb-8 p-4 rounded-2xl border flex items-start gap-3 text-sm animate-fade-in ${
            notification.type === 'success' 
              ? 'bg-green-500/10 border-green-500/20 text-green-400' 
              : 'bg-red-500/10 border-red-500/20 text-red-400'
          }`}>
            {notification.type === 'success' ? (
              <CheckCircle className="w-5 h-5 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            )}
            <span>{notification.message}</span>
          </div>
        )}

        {/* Console Navigation tabs */}
        <div className="flex gap-2 border-b border-white/5 mb-8">
          <button
            onClick={() => setActiveTab('matches')}
            className={`px-5 py-3 font-semibold text-sm border-b-2 flex items-center gap-2.5 transition-all cursor-pointer ${
              activeTab === 'matches'
                ? 'border-red-500 text-white bg-white/5'
                : 'border-transparent text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Tv className="w-4 h-4" />
            Live Channels ({matches.length})
          </button>
          <button
            onClick={() => setActiveTab('categories')}
            className={`px-5 py-3 font-semibold text-sm border-b-2 flex items-center gap-2.5 transition-all cursor-pointer ${
              activeTab === 'categories'
                ? 'border-red-500 text-white bg-white/5'
                : 'border-transparent text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Folder className="w-4 h-4" />
            Sports Categories ({categories.length})
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={`px-5 py-3 font-semibold text-sm border-b-2 flex items-center gap-2.5 transition-all cursor-pointer ${
              activeTab === 'settings'
                ? 'border-red-500 text-white bg-white/5'
                : 'border-transparent text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Settings className="w-4 h-4" />
            Site Configuration
          </button>
        </div>

        {/* Console grids */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          
          {/* Active form column (1/3 Width) */}
          <div className="border border-white/5 bg-[#0f0f16]/30 p-6 rounded-2xl backdrop-blur-sm shadow-xl">
            {activeTab === 'categories' ? (
              /* CATEGORIES FORM */
              <form onSubmit={handleCategorySubmit} className="space-y-5">
                <div className="flex items-center justify-between border-b border-white/5 pb-3">
                  <h3 className="text-lg font-bold">
                    {editingCatId ? 'Edit Category' : 'Create Category'}
                  </h3>
                  {editingCatId && (
                    <button
                      type="button"
                      onClick={() => { setEditingCatId(null); setCatName(''); setCatPriority(0); }}
                      className="p-1 text-gray-500 hover:text-white"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">
                    Category Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Football"
                    value={catName}
                    onChange={(e) => setCatName(e.target.value)}
                    className="w-full bg-black/60 border border-white/10 focus:border-red-500/50 rounded-xl py-3 px-4 text-sm outline-none text-white transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">
                    Priority / Sort Order
                  </label>
                  <input
                    type="number"
                    placeholder="e.g. 10 (higher shows first)"
                    value={catPriority}
                    onChange={(e) => setCatPriority(parseInt(e.target.value, 10) || 0)}
                    className="w-full bg-black/60 border border-white/10 focus:border-red-500/50 rounded-xl py-3 px-4 text-sm outline-none text-white transition-colors"
                  />
                  <p className="text-[10px] text-gray-500 mt-1">Higher numbers show first on homepage.</p>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 bg-red-500 hover:bg-red-400 text-white rounded-xl text-sm font-semibold flex items-center justify-center gap-2 shadow-lg shadow-red-500/20 hover:shadow-red-500/35 transition-all cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  {editingCatId ? 'Save Changes' : 'Create Category'}
                </button>
              </form>
            ) : activeTab === 'settings' ? (
              /* SETTINGS HELPER INFO */
              <div className="space-y-4">
                <div className="border-b border-white/5 pb-3">
                  <h3 className="text-lg font-bold flex items-center gap-2">
                    <Settings className="w-4 h-4 text-red-500 animate-pulse" />
                    Console Help
                  </h3>
                </div>
                <p className="text-xs text-gray-400 leading-relaxed">
                  These settings control all major redirects, advertising links, and promotional channels dynamically.
                </p>
                <div className="text-[11px] text-gray-500 space-y-3 pt-2">
                  <p>
                    <strong className="text-white block mb-0.5">1. FIFA World Cup Live</strong>
                    The path or external URL for the glowing FIFA badge in the header. Default is <code className="bg-black px-1 py-0.5 rounded text-red-400 text-[10px]">/?search=fifa</code>.
                  </p>
                  <p>
                    <strong className="text-white block mb-0.5">2. Telegram Channel</strong>
                    The redirect link triggered by the "Join Telegram" call-to-actions in the watch page chat.
                  </p>
                  <p>
                    <strong className="text-white block mb-0.5">3. Monetag Direct Link</strong>
                    Used for ad-monetization across high-speed server button redirects.
                  </p>
                </div>
              </div>
            ) : (
              /* MATCHES FORM */
              <form onSubmit={handleMatchSubmit} className="space-y-5">
                <div className="flex items-center justify-between border-b border-white/5 pb-3">
                  <h3 className="text-lg font-bold">
                    {editingMatchId ? 'Edit Match Stream' : 'Add Live Stream'}
                  </h3>
                  {editingMatchId && (
                    <button
                      type="button"
                      onClick={clearMatchForm}
                      className="p-1 text-gray-500 hover:text-white"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">
                    Match Title
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Real Madrid vs Barcelona"
                    value={matchTitle}
                    onChange={(e) => setMatchTitle(e.target.value)}
                    className="w-full bg-black/60 border border-white/10 focus:border-red-500/50 rounded-xl py-3 px-4 text-sm outline-none text-white transition-colors"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">
                      Sport Category
                    </label>
                    <select
                      value={matchCategoryId}
                      onChange={(e) => setMatchCategoryId(e.target.value)}
                      className="w-full bg-black/60 border border-white/10 focus:border-red-500/50 rounded-xl py-3 px-4 text-sm outline-none text-white transition-colors"
                    >
                      <option value="">Select Category</option>
                      {categories.map(cat => (
                        <option key={cat.id} value={cat.id}>{cat.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">
                      Stream Status
                    </label>
                    <select
                      value={matchStatus}
                      onChange={(e) => setMatchStatus(e.target.value)}
                      className="w-full bg-black/60 border border-white/10 focus:border-red-500/50 rounded-xl py-3 px-4 text-sm outline-none text-white transition-colors"
                    >
                      <option value="live">Live Now</option>
                      <option value="upcoming">Upcoming</option>
                      <option value="ended">Completed</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">
                      Sorting Priority
                    </label>
                    <input
                      type="number"
                      placeholder="e.g. 1, 2..."
                      value={matchPriority}
                      onChange={(e) => setMatchPriority(e.target.value)}
                      className="w-full bg-black/60 border border-white/10 focus:border-red-500/50 rounded-xl py-3 px-4 text-sm outline-none text-white transition-colors"
                    />
                  </div>
                  <div className="flex items-center gap-2 pt-6">
                    <input
                      type="checkbox"
                      id="isPinnedCheckbox"
                      checked={matchIsPinned}
                      onChange={(e) => setMatchIsPinned(e.target.checked)}
                      className="w-4.5 h-4.5 rounded text-red-500 bg-black/60 border-white/10 outline-none focus:ring-0 cursor-pointer"
                    />
                    <label htmlFor="isPinnedCheckbox" className="text-xs font-semibold text-gray-300 cursor-pointer select-none">
                      📌 Feature in Hero Slider / Pin
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">
                    Player Type
                  </label>
                  <select
                    value={matchIsEmbed ? "embed" : "player"}
                    onChange={(e) => setMatchIsEmbed(e.target.value === "embed")}
                    className="w-full bg-black/60 border border-white/10 focus:border-red-500/50 rounded-xl py-3 px-4 text-sm outline-none text-white transition-colors mb-2"
                  >
                    <option value="player">Video Player (M3U8 / FLV)</option>
                    <option value="embed">Iframe Embed (Third-Party Player)</option>
                  </select>
                </div>

                {matchIsEmbed ? (
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">
                      Iframe Embed Code / Playback URL
                    </label>
                    <textarea
                      rows="4"
                      placeholder="e.g. <iframe src='...'></iframe> or https://embed.xyz/play"
                      value={matchEmbedCode}
                      onChange={(e) => setMatchEmbedCode(e.target.value)}
                      className="w-full bg-black/60 border border-white/10 focus:border-red-500/50 rounded-xl py-3 px-4 text-sm outline-none text-white transition-colors font-mono text-xs"
                    />
                    <p className="text-[10px] text-gray-500 mt-1">
                      Paste the HTML iframe code or the direct embed URL. Sandboxed environment prevents annoying popups.
                    </p>
                  </div>
                ) : (
                  <>
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">
                        Stream Target URL
                      </label>
                      <input
                        type="url"
                        placeholder="e.g. https://domain.com/live.m3u8"
                        value={matchStreamUrl}
                        onChange={(e) => setMatchStreamUrl(e.target.value)}
                        className="w-full bg-black/60 border border-white/10 focus:border-red-500/50 rounded-xl py-3 px-4 text-sm outline-none text-white transition-colors"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">
                        Target Referer URL (Proxy)
                      </label>
                      <input
                        type="url"
                        placeholder="e.g. https://soco.buzzscorelinez.com/"
                        value={matchReferer}
                        onChange={(e) => setMatchReferer(e.target.value)}
                        className="w-full bg-black/60 border border-white/10 focus:border-red-500/50 rounded-xl py-3 px-4 text-sm outline-none text-white transition-colors"
                      />
                    </div>

                    <div className="flex items-center gap-3 py-2 bg-white/5 border border-white/10 rounded-xl px-4 mt-2">
                      <input
                        type="checkbox"
                        id="useProxyCheckbox"
                        checked={matchUseProxy}
                        onChange={(e) => setMatchUseProxy(e.target.checked)}
                        className="w-4 h-4 rounded text-red-500 bg-black/60 border-white/10 outline-none focus:ring-0 cursor-pointer"
                      />
                      <label htmlFor="useProxyCheckbox" className="text-xs font-semibold text-gray-300 cursor-pointer select-none">
                        Use Server-Side Proxy (High load/bypasses blocks, recommended only for restricted links)
                      </label>
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">
                    Thumbnail Image
                  </label>
                  
                  {/* File Upload Control */}
                  <div className="flex gap-3 items-center mb-3">
                    <label className="flex-1 flex items-center justify-center gap-2 border border-dashed border-white/10 hover:border-red-500/50 bg-black/40 hover:bg-black/60 rounded-xl py-3 px-4 text-xs font-semibold text-gray-300 hover:text-white cursor-pointer transition-all">
                      <Upload className="w-4 h-4 text-gray-400" />
                      <span>{uploading ? 'Uploading...' : 'Upload Image File'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        disabled={uploading}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {/* Thumbnail URL Input (Optional fallback) */}
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Or enter image URL... (e.g. https://images.com/preview.jpg)"
                      value={matchThumbnail}
                      onChange={(e) => setMatchThumbnail(e.target.value)}
                      className="w-full bg-black/60 border border-white/10 focus:border-red-500/50 rounded-xl py-3 px-4 text-xs outline-none text-white transition-colors"
                    />
                  </div>

                  {/* Image Preview */}
                  {matchThumbnail && (
                    <div className="mt-3 flex items-center gap-3 p-3 bg-white/5 border border-white/10 rounded-xl">
                      <img
                        src={matchThumbnail}
                        alt="Preview"
                        className="w-12 h-8 object-cover rounded bg-black shrink-0"
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.style.display = 'none';
                        }}
                      />
                      <span className="text-[10px] text-gray-400 truncate flex-1">{matchThumbnail}</span>
                      <button
                        type="button"
                        onClick={() => setMatchThumbnail('')}
                        className="text-[10px] text-red-400 hover:text-red-300 hover:underline font-bold"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">
                    Hero Banner Image (Widescreen, for Featured Slider)
                  </label>
                  
                  {/* File Upload Control */}
                  <div className="flex gap-3 items-center mb-3">
                    <label className="flex-1 flex items-center justify-center gap-2 border border-dashed border-white/10 hover:border-red-500/50 bg-black/40 hover:bg-black/60 rounded-xl py-3 px-4 text-xs font-semibold text-gray-300 hover:text-white cursor-pointer transition-all">
                      <Upload className="w-4 h-4 text-gray-400" />
                      <span>{uploadingBanner ? 'Uploading...' : 'Upload Banner File'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleBannerUpload}
                        disabled={uploadingBanner}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {/* Banner URL Input */}
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Or enter banner URL... (e.g. https://images.com/banner.jpg)"
                      value={matchBannerUrl}
                      onChange={(e) => setMatchBannerUrl(e.target.value)}
                      className="w-full bg-black/60 border border-white/10 focus:border-red-500/50 rounded-xl py-3 px-4 text-xs outline-none text-white transition-colors"
                    />
                  </div>

                  {/* Banner Image Preview */}
                  {matchBannerUrl && (
                    <div className="mt-3 flex items-center gap-3 p-3 bg-white/5 border border-white/10 rounded-xl">
                      <img
                        src={matchBannerUrl}
                        alt="Banner Preview"
                        className="w-16 h-8 object-cover rounded bg-black shrink-0"
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.style.display = 'none';
                        }}
                      />
                      <span className="text-[10px] text-gray-400 truncate flex-1">{matchBannerUrl}</span>
                      <button
                        type="button"
                        onClick={() => setMatchBannerUrl('')}
                        className="text-[10px] text-red-400 hover:text-red-300 hover:underline font-bold"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </div>

                {/* Custom URL Slug */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">
                    Custom URL Slug
                  </label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xs text-gray-500 select-none pointer-events-none">/watch/</span>
                    <input
                      type="text"
                      placeholder="e.g. real-madrid-vs-barcelona"
                      value={matchSlug}
                      onChange={(e) => {
                        // Auto-sanitize as user types: lowercase, dashes only
                        const sanitized = e.target.value
                          .toLowerCase()
                          .replace(/[^a-z0-9-]/g, '-')
                          .replace(/-{2,}/g, '-');
                        setMatchSlug(sanitized);
                      }}
                      className="w-full bg-black/60 border border-white/10 focus:border-red-500/50 rounded-xl py-3 pl-[72px] pr-4 text-sm outline-none text-white transition-colors font-mono"
                    />
                  </div>
                  <p className="text-[10px] text-gray-500 mt-1">
                    Leave empty to auto-generate from the title. URL will be: <code className="bg-black px-1 rounded text-red-400">/watch/{matchSlug || 'auto-generated'}</code>
                  </p>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 bg-red-500 hover:bg-red-400 text-white rounded-xl text-sm font-semibold flex items-center justify-center gap-2 shadow-lg shadow-red-500/20 hover:shadow-red-500/35 transition-all cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  {editingMatchId ? 'Save Changes' : 'Broadcast Live'}
                </button>
              </form>
            )}
          </div>

          {/* Records list column (2/3 Width) */}
          <div className="lg:col-span-2 border border-white/5 bg-[#0f0f16]/30 p-6 rounded-2xl backdrop-blur-sm shadow-xl min-h-[300px]">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-20 text-gray-500">
                <RefreshCw className="w-8 h-8 animate-spin mb-3" />
                <p className="text-xs font-medium">Refreshing list data...</p>
              </div>
            ) : activeTab === 'categories' ? (
              /* CATEGORIES LIST TABLE */
              categories.length === 0 ? (
                <div className="text-center py-20 text-gray-500">
                  <Folder className="w-10 h-10 mx-auto mb-3 text-gray-600" />
                  <p className="text-sm font-semibold">No Categories Listed</p>
                  <p className="text-xs text-gray-600 mt-1">Add your first sport category on the left side form.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-white/5 text-gray-400 font-bold text-xs uppercase tracking-wider">
                        <th className="pb-3 w-16">ID</th>
                        <th className="pb-3">Name</th>
                        <th className="pb-3">Slug</th>
                        <th className="pb-3 w-20 text-center">Priority</th>
                        <th className="pb-3 w-24 text-center">Channels</th>
                        <th className="pb-3 w-24 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {categories.map((cat) => (
                        <tr key={cat.id} className="hover:bg-white/5 transition-colors">
                          <td className="py-4 text-xs font-mono text-gray-500">#{cat.id}</td>
                          <td className="py-4 font-semibold text-white">{cat.name}</td>
                          <td className="py-4 text-xs text-gray-500">{cat.slug}</td>
                          <td className="py-4 text-center text-xs text-gray-400 font-semibold">{cat.priority || 0}</td>
                          <td className="py-4 text-center font-bold text-xs text-red-500">
                            {cat._count?.matches || 0}
                          </td>
                          <td className="py-4 text-right">
                            <div className="flex items-center justify-end gap-2.5">
                              <button
                                onClick={() => startEditCategory(cat)}
                                className="p-1.5 hover:bg-white/5 rounded text-gray-400 hover:text-white transition-colors cursor-pointer"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleCategoryDelete(cat.id)}
                                className="p-1.5 hover:bg-red-500/10 rounded text-gray-400 hover:text-red-500 transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            ) : activeTab === 'settings' ? (
              /* SITE SETTINGS FORM */
              <form onSubmit={handleSettingsSubmit} className="space-y-6">
                <div className="border-b border-white/5 pb-3">
                  <h3 className="text-lg font-bold">Dynamic Site Links & Configurations</h3>
                  <p className="text-xs text-gray-500 mt-1">Configure global URLs for dynamic buttons, channels, and ad links.</p>
                </div>

                <div className="space-y-5">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">
                      FIFA World Cup Live Button Link
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. /?search=fifa"
                      value={fifaLink}
                      onChange={(e) => setFifaLink(e.target.value)}
                      className="w-full bg-black/60 border border-white/10 focus:border-red-500/50 rounded-xl py-3.5 px-4 text-sm outline-none text-white transition-colors"
                    />
                    <p className="text-[10px] text-gray-500 mt-1">Use a relative path like <code className="bg-black px-1 text-red-400 text-[10px]">/?search=fifa</code> or an external link starting with http/https.</p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">
                      Telegram Channel Link
                    </label>
                    <input
                      type="url"
                      placeholder="e.g. https://t.me/cricfootlivematch"
                      value={telegramLink}
                      onChange={(e) => setTelegramLink(e.target.value)}
                      className="w-full bg-black/60 border border-white/10 focus:border-red-500/50 rounded-xl py-3.5 px-4 text-sm outline-none text-white transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">
                      Monetag Direct Link (Premium Ad Link)
                    </label>
                    <input
                      type="url"
                      placeholder="e.g. https://omg10.com/4/11149632"
                      value={monetagDirectLink}
                      onChange={(e) => setMonetagDirectLink(e.target.value)}
                      className="w-full bg-black/60 border border-white/10 focus:border-red-500/50 rounded-xl py-3.5 px-4 text-sm outline-none text-white transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">
                      Cloudflare Worker Proxy URL (Optional)
                    </label>
                    <input
                      type="url"
                      placeholder="e.g. https://my-stream-proxy.yourname.workers.dev"
                      value={cloudflareWorkerUrl}
                      onChange={(e) => setCloudflareWorkerUrl(e.target.value)}
                      className="w-full bg-black/60 border border-white/10 focus:border-red-500/50 rounded-xl py-3.5 px-4 text-sm outline-none text-white transition-colors"
                    />
                    <p className="text-[10px] text-gray-500 mt-1">
                      If provided, proxy streams will be offloaded serverlessly to this Cloudflare Worker instead of your server (protects against IP blocks and saves bandwidth).
                    </p>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={savingSettings}
                  className="px-5 py-3.5 bg-red-500 hover:bg-red-400 disabled:opacity-50 text-white rounded-xl text-sm font-semibold flex items-center justify-center gap-2 shadow-lg shadow-red-500/20 hover:shadow-red-500/35 transition-all cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  {savingSettings ? 'Saving Configuration...' : 'Save Configuration'}
                </button>
              </form>
            ) : (
              /* MATCHES LIST TABLE */
              matches.length === 0 ? (
                <div className="text-center py-20 text-gray-500">
                  <Tv className="w-10 h-10 mx-auto mb-3 text-gray-600" />
                  <p className="text-sm font-semibold">No Live Channels Added</p>
                  <p className="text-xs text-gray-600 mt-1">Submit your first live match or stream on the left side form.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-white/5 text-gray-400 font-bold text-xs uppercase tracking-wider">
                        <th className="pb-3">Title</th>
                        <th className="pb-3">Category</th>
                        <th className="pb-3 text-center">Status</th>
                        <th className="pb-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {matches.map((match) => {
                        const isLive = match.status === 'live';
                        const isUpcoming = match.status === 'upcoming';
                        return (
                          <tr key={match.id} className="hover:bg-white/5 transition-colors">
                            <td className="py-4">
                              <div className="flex flex-col gap-0.5">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  {match.isPinned && (
                                    <span className="text-[9px] bg-amber-500/20 px-1 py-0.5 rounded text-amber-400 font-extrabold flex items-center gap-0.5 uppercase tracking-wider border border-amber-500/10">
                                      📌 Pinned
                                    </span>
                                  )}
                                  <span className="font-semibold text-white leading-tight">{match.title}</span>
                                </div>
                                <span className="text-[10px] text-gray-500 truncate max-w-xs font-mono">
                                  {match.isEmbed ? '[Iframe Embed]' : (match.useProxy ? `[Proxy] ${match.streamUrl}` : `[Direct] ${match.streamUrl}`)}
                                  {match.priority !== undefined && ` | Priority: ${match.priority}`}
                                </span>
                                {match.slug && (
                                  <span className="text-[10px] text-green-500/70 font-mono">
                                    🔗 /watch/{match.slug}
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="py-4">
                              <span className="px-2 py-1 rounded bg-white/5 border border-white/10 text-xs font-medium text-gray-300">
                                {match.category?.name}
                              </span>
                            </td>
                            <td className="py-4 text-center">
                              {isLive && (
                                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-red-500/10 border border-red-500/20 text-[10px] text-red-400 font-bold uppercase tracking-wider">
                                  <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping" />
                                  Live
                                </span>
                              )}
                              {isUpcoming && (
                                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-blue-500/10 border border-blue-500/20 text-[10px] text-blue-400 font-bold uppercase tracking-wider">
                                  Upcoming
                                </span>
                              )}
                              {!isLive && !isUpcoming && (
                                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-gray-500/10 border border-gray-500/20 text-[10px] text-gray-400 font-bold uppercase tracking-wider">
                                  Finished
                                </span>
                              )}
                            </td>
                            <td className="py-4 text-right">
                              <div className="flex items-center justify-end gap-2.5">
                                <a
                                  href={`/watch/${match.id}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="p-1.5 hover:bg-white/5 rounded text-gray-400 hover:text-white transition-colors"
                                >
                                  <ExternalLink className="w-4 h-4" />
                                </a>
                                <button
                                  onClick={() => startEditMatch(match)}
                                  className="p-1.5 hover:bg-white/5 rounded text-gray-400 hover:text-white transition-colors cursor-pointer"
                                >
                                  <Edit2 className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleMatchDelete(match.id)}
                                  className="p-1.5 hover:bg-red-500/10 rounded text-gray-400 hover:text-red-500 transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )
            )}
          </div>

        </div>

      </div>
    </div>
  );
}
