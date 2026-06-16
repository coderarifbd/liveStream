"use client";

import React, { useState, useEffect, useRef, useMemo } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Tv, Shield, Home, Trophy, Search } from 'lucide-react';

export default function Navbar() {
  const pathname = usePathname();
  const [currentSearch, setCurrentSearch] = useState('');
  const [settings, setSettings] = useState({
    fifaLink: '/?search=fifa',
    telegramLink: 'https://t.me/cricfootlivematch',
    monetagDirectLink: 'https://omg10.com/4/11149632'
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [matches, setMatches] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const searchContainerRef = useRef(null);

  useEffect(() => {
    async function fetchMatches() {
      try {
        const res = await fetch('/api/matches');
        if (res.ok) {
          const data = await res.json();
          setMatches(data);
        }
      } catch (err) {
        console.error("Failed to load matches for search:", err);
      }
    }
    fetchMatches();
  }, [pathname]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredMatches = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return matches.filter(match =>
      match.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (match.category?.name && match.category.name.toLowerCase().includes(searchQuery.toLowerCase()))
    );
  }, [searchQuery, matches]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setCurrentSearch(window.location.search);
    }
  }, [pathname]);

  useEffect(() => {
    async function loadSettings() {
      try {
        const res = await fetch(`/api/settings?t=${Date.now()}`, { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          setSettings(data);
        }
      } catch (err) {
        console.error("Failed to load settings in Navbar:", err);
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

  const links = [
    { href: '/', label: 'Home', icon: Home },
    { href: settings.fifaLink, label: 'FIFA World Cup Live', icon: Trophy, isSpecial: true },
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b border-white/5 bg-[#0a0a0f]/80 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-8">
          {/* Logo (uses native <a> tag to force a clean reload and reset background ad scripts when returning Home) */}
          <a href="/" className="flex items-center gap-2 group">
            <div className="p-2 bg-red-500/10 rounded-xl border border-red-500/20 group-hover:bg-red-500/20 group-hover:border-red-500/30 transition-all duration-300 flex items-center justify-center">
              <Tv className="w-5 h-5 text-red-500" />
            </div>
            <span className="text-xl font-black tracking-tighter text-white group-hover:text-red-400 transition-colors duration-300 uppercase">
              CRICFOOT<span className="text-red-500">LIVE</span>
            </span>
            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse ml-0.5" />
          </a>

          {/* Navigation Links */}
          <nav className="flex items-center gap-1.5 sm:gap-2">
            {links.map((link) => {
              const Icon = link.icon;
              const isActive = link.href === '/'
                ? (pathname === '/' && !currentSearch.includes('search=fifa'))
                : (pathname === link.href || (link.href.includes('search=fifa') && pathname === '/' && currentSearch.includes('search=fifa')));

              if (link.isSpecial) {
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all duration-300 ${
                      isActive
                        ? 'bg-red-500/20 text-red-400 border border-red-500/30 shadow-lg shadow-red-500/10'
                        : 'bg-gradient-to-r from-red-500/10 via-amber-500/10 to-red-500/10 border border-red-500/20 text-red-400 hover:border-red-500/50 hover:bg-red-500/20 hover:scale-105'
                    }`}
                  >
                    <Icon className="w-4 h-4 text-amber-400 animate-pulse flex-shrink-0" />
                    <span className="hidden sm:inline">{link.label}</span>
                    <span className="sm:hidden">FIFA Live ⚡</span>
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping flex-shrink-0" />
                  </Link>
                );
              }

              const IsHome = link.href === '/';
              const LinkComponent = IsHome ? 'a' : Link;

              return (
                <LinkComponent
                  key={link.href}
                  href={link.href}
                  className={`flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-medium transition-all duration-300 ${
                    isActive
                      ? 'bg-white/10 text-white shadow-inner border border-white/5'
                      : 'text-gray-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  <span className="hidden sm:inline">{link.label}</span>
                </LinkComponent>
              );
            })}
          </nav>
        </div>

        {/* Global Premium Instant Search Bar on the Right */}
        <div ref={searchContainerRef} className="relative flex-1 max-w-[140px] xs:max-w-[180px] sm:max-w-xs w-full group ml-4">
          {/* Glowing back outline on hover / focus */}
          <div className="absolute inset-0 bg-gradient-to-r from-red-500 to-indigo-500 rounded-2xl blur-sm opacity-15 group-hover:opacity-30 group-focus-within:opacity-45 transition-opacity duration-300 pointer-events-none" />

          <div className="relative flex items-center bg-[#0d0d14]/90 border border-white/10 group-hover:border-white/20 focus-within:border-red-500/30 rounded-2xl p-1 sm:p-1.5 shadow-lg backdrop-blur-md transition-all duration-300">
            <Search className="w-3.5 h-3.5 text-gray-400 group-focus-within:text-red-500 transition-colors ml-2 flex-shrink-0" />
            <input
              type="text"
              placeholder="Search..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setShowDropdown(true);
              }}
              onFocus={() => setShowDropdown(true)}
              className="w-full bg-transparent border-0 outline-0 pl-2 text-xs sm:text-sm placeholder-gray-500 text-white focus:ring-0 focus:outline-none py-1"
            />
          </div>

          {/* Search Dropdown Overlay with Red Highlight Border */}
          {showDropdown && searchQuery.trim() && (
            <div className="absolute right-0 mt-3 w-72 sm:w-96 bg-[#0d0d14]/95 border border-white/10 border-t-red-500/30 rounded-2xl shadow-2xl shadow-red-500/5 backdrop-blur-lg z-50 overflow-hidden py-2 max-h-[320px] overflow-y-auto">
              {filteredMatches.length > 0 ? (
                <div className="flex flex-col">
                  <span className="text-[10px] uppercase font-bold text-gray-500 tracking-wider px-4 py-1.5 border-b border-white/5 block">
                    Search Results ({filteredMatches.length})
                  </span>
                  {filteredMatches.map(match => (
                    <a
                      key={match.id}
                      href={`/watch/${match.id}`}
                      onClick={() => {
                        setSearchQuery('');
                        setShowDropdown(false);
                      }}
                      className="flex items-center gap-3 px-4 py-2.5 hover:bg-white/5 border-b border-white/5 last:border-0 transition-colors"
                    >
                      <div className="relative w-12 aspect-video rounded overflow-hidden bg-black flex-shrink-0 flex items-center justify-center">
                        {match.thumbnail ? (
                          <img
                            src={match.thumbnail}
                            alt={match.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Tv className="w-4 h-4 text-white/20" />
                        )}
                        {match.status === 'live' && (
                          <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-red-500 shadow-[0_0_4px_#ef4444]" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <span className="text-[10px] text-red-500 font-semibold uppercase tracking-wider block leading-none mb-1">
                          {match.category?.name}
                        </span>
                        <h4 className="text-xs sm:text-sm font-bold text-white truncate leading-tight">
                          {match.title}
                        </h4>
                      </div>
                    </a>
                  ))}
                </div>
              ) : (
                <div className="px-4 py-6 text-center text-xs text-gray-500 font-medium">
                  No matches found for &ldquo;{searchQuery}&rdquo;
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
