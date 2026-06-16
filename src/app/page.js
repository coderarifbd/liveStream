"use client";

import React, { useState, useEffect, useRef, Suspense, useMemo } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Play, Trophy, Calendar, Search, Sparkles, Activity, Clock, ChevronLeft, ChevronRight } from 'lucide-react';

// Channel Card subcomponent to render unified streams
function MatchCard({ match }) {
  const isLive = match.status === 'live';
  const isUpcoming = match.status === 'upcoming';
  
  return (
    <div
      className="group relative rounded-2xl border border-white/5 bg-[#0f0f16]/35 hover:bg-[#0f0f16]/75 hover:border-red-500/35 hover:-translate-y-1.5 hover:shadow-2xl hover:shadow-red-500/5 transition-all duration-500 overflow-hidden flex flex-col justify-between"
    >
      {/* Glowing background glow on hover */}
      <div className="absolute inset-0 bg-gradient-to-tr from-red-500/10 via-transparent to-indigo-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none -z-10" />

      <Link href={`/watch/${match.slug || match.id}`} className="block relative w-full aspect-video bg-black overflow-hidden cursor-pointer">
        {/* Thumbnail fallback */}
        {match.thumbnail ? (
          <img
            src={match.thumbnail}
            alt={match.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            onError={(e) => {
              e.target.onerror = null;
              e.target.src = 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?q=80&w=800'; // fallback sports background
            }}
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-red-950/40 via-slate-900 to-indigo-950/40 flex items-center justify-center relative">
            <Trophy className="w-10 h-10 text-white/10" />
          </div>
        )}

        {/* Status Badge overlay */}
        <div className="absolute top-3 left-3 z-10">
          {isLive && (
            <span className="flex items-center gap-1.5 px-3 py-1 bg-red-600 text-white text-[10px] font-extrabold uppercase rounded-lg tracking-wider shadow-lg shadow-red-600/30 animate-pulse">
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
              Live
            </span>
          )}
          {isUpcoming && (
            <span className="flex items-center gap-1.5 px-3 py-1 bg-blue-600 text-white text-[10px] font-extrabold uppercase rounded-lg tracking-wider shadow-lg shadow-blue-600/25">
              <Clock className="w-3.5 h-3.5" />
              Upcoming
            </span>
          )}
          {!isLive && !isUpcoming && (
            <span className="flex items-center gap-1.5 px-3 py-1 bg-gray-700 text-gray-300 text-[10px] font-extrabold uppercase rounded-lg tracking-wider">
              Finished
            </span>
          )}
        </div>

        {/* Hover Play Button Overlay */}
        <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <div className="p-4 bg-red-500/90 rounded-full border border-red-400 shadow-xl shadow-red-500/30 transform scale-75 group-hover:scale-100 transition-all duration-300">
            <Play className="w-6 h-6 text-white fill-white ml-0.5" />
          </div>
        </div>
      </Link>

      {/* Info details */}
      <div className="p-5 flex-1 flex flex-col justify-between">
        <div>
          <span className="text-xs font-semibold text-red-500 uppercase tracking-widest block mb-1">
            {match.category?.name}
          </span>
          <h3 className="text-base font-bold text-white leading-snug line-clamp-2 hover:text-red-400 transition-colors duration-200">
            <Link href={`/watch/${match.slug || match.id}`}>{match.title}</Link>
          </h3>
        </div>
        
        <div className="mt-4 pt-4 border-t border-white/5 flex items-center justify-between text-xs text-gray-500">
          <div className="flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5" />
            <span>Stream Ready</span>
          </div>
          <Link
            href={`/watch/${match.slug || match.id}`}
            className="text-white group-hover:text-red-400 font-semibold flex items-center gap-1 transition-colors duration-200"
          >
            Watch Now
            <Play className="w-2.5 h-2.5 fill-current ml-0.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}

function HomeContent() {
  const [matches, setMatches] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [currentHeroSlide, setCurrentHeroSlide] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [dragOffset, setDragOffset] = useState(0);

  const startXRef = useRef(0);
  const isDraggingRef = useRef(false);

  const pinnedMatches = useMemo(() => {
    return matches.filter(m => m.isPinned);
  }, [matches]);

  const slides = useMemo(() => {
    if (pinnedMatches.length <= 1) return pinnedMatches;
    // Append a copy of the first slide to the end for a seamless infinite loop
    return [...pinnedMatches, pinnedMatches[0]];
  }, [pinnedMatches]);

  useEffect(() => {
    setCurrentHeroSlide(0);
    setIsTransitioning(true);
  }, [pinnedMatches.length]);

  useEffect(() => {
    if (pinnedMatches.length <= 1 || isHovered) return;
    const slideInterval = setInterval(() => {
      setIsTransitioning(true);
      setCurrentHeroSlide((prev) => prev + 1);
    }, 6000);
    return () => clearInterval(slideInterval);
  }, [pinnedMatches.length, currentHeroSlide, isHovered]);

  // Re-enable transition after the snap back to index 0 is rendered
  useEffect(() => {
    if (!isTransitioning && currentHeroSlide === 0) {
      const timer = setTimeout(() => {
        setIsTransitioning(true);
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [isTransitioning, currentHeroSlide]);

  const handleTransitionEnd = () => {
    if (currentHeroSlide >= pinnedMatches.length) {
      setIsTransitioning(false);
      setCurrentHeroSlide(0);
    }
  };

  const handleDragStart = (clientX) => {
    if (pinnedMatches.length <= 1) return;
    isDraggingRef.current = true;
    startXRef.current = clientX;
    setIsTransitioning(false);
  };

  const handleDragMove = (clientX) => {
    if (!isDraggingRef.current) return;
    const diff = clientX - startXRef.current;
    setDragOffset(diff);
  };

  const handleDragEnd = () => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    setIsTransitioning(true);

    const diff = dragOffset;
    setDragOffset(0);

    if (diff < -80) {
      // Dragged left: go to next slide
      setCurrentHeroSlide((prev) => prev + 1);
    } else if (diff > 80) {
      // Dragged right: go to previous slide
      setCurrentHeroSlide((prev) => (prev === 0 ? pinnedMatches.length - 1 : prev - 1));
    }
  };

  const searchParams = useSearchParams();

  // Sync search query parameters from URL to state
  useEffect(() => {
    const searchVal = searchParams.get('search') || '';
    setSearchQuery(searchVal);

    const categoryVal = searchParams.get('category') || 'all';
    setSelectedCategory(categoryVal);
  }, [searchParams]);

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);
        const [matchesRes, categoriesRes] = await Promise.all([
          fetch('/api/matches'),
          fetch('/api/categories')
        ]);
        
        if (matchesRes.ok && categoriesRes.ok) {
          const matchesData = await matchesRes.json();
          const categoriesData = await categoriesRes.json();
          setMatches(matchesData);
          setCategories(categoriesData);
        }
      } catch (error) {
        console.error("Error fetching homepage data:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  // Load Adsterra Native Ad at the bottom of the homepage
  useEffect(() => {
    const container = document.getElementById('container-763114a527dcb28c7912dae149dd3325');
    if (container && !container.hasChildNodes()) {
      const script = document.createElement('script');
      script.async = true;
      script.dataset.cfasync = 'false';
      script.src = 'https://pl29747855.effectivecpmnetwork.com/763114a527dcb28c7912dae149dd3325/invoke.js';
      container.appendChild(script);
    }
  }, [matches]);

  const filteredMatches = matches.filter(match => {
    const matchesCategory = selectedCategory === 'all' || match.category?.slug === selectedCategory;
    const matchesSearch = match.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          match.category?.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  // Group channels/matches by category to create a unified live-tv portal UI
  const groupedMatches = useMemo(() => {
    if (selectedCategory !== 'all') return [];
    const groups = {};
    matches.forEach(match => {
      const catName = match.category?.name || 'Live Channels';
      if (!groups[catName]) {
        groups[catName] = [];
      }
      groups[catName].push(match);
    });
    const grouped = Object.keys(groups).map(name => {
      // Find category priority from first match in group
      const firstMatch = groups[name][0];
      const priority = firstMatch?.category?.priority || 0;
      return {
        name,
        priority,
        matches: groups[name]
      };
    });
    // Sort descending by priority, then ascending by name
    return grouped.sort((a, b) => {
      if (b.priority !== a.priority) {
        return b.priority - a.priority;
      }
      return a.name.localeCompare(b.name);
    });
  }, [matches, selectedCategory]);

  return (
    <div className="min-h-screen bg-[#08080c] text-white">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-white/5 bg-[#08080c]">
        {loading ? (
          /* Premium Hero Loading Skeleton with matching size */
          <div className="relative w-full h-[360px] sm:h-[480px] md:h-[520px] bg-[#0c0c14] overflow-hidden flex items-center">
            {/* Pulsing light effect */}
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent animate-pulse" />
            <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 relative z-20">
              <div className="max-w-[90%] md:max-w-[48%] flex flex-col items-start gap-4 animate-pulse">
                {/* Status badge skeleton */}
                <div className="h-6 w-24 bg-white/10 rounded-lg" />
                {/* Title skeleton */}
                <div className="h-10 sm:h-12 w-5/6 bg-white/10 rounded-xl mt-2" />
                {/* Description skeleton */}
                <div className="h-4 w-full bg-white/5 rounded mt-2" />
                <div className="h-4 w-5/6 bg-white/5 rounded" />
                {/* Button skeleton */}
                <div className="h-12 w-44 bg-white/10 rounded-xl mt-4" />
              </div>
            </div>
          </div>
        ) : pinnedMatches.length > 0 ? (
          <div 
            className="group/slider relative w-full h-[360px] sm:h-[480px] md:h-[520px] overflow-hidden cursor-grab active:cursor-grabbing select-none"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => {
              setIsHovered(false);
              handleDragEnd();
            }}
            onMouseDown={(e) => handleDragStart(e.clientX)}
            onMouseMove={(e) => handleDragMove(e.clientX)}
            onMouseUp={handleDragEnd}
            onTouchStart={(e) => handleDragStart(e.touches[0].clientX)}
            onTouchMove={(e) => handleDragMove(e.touches[0].clientX)}
            onTouchEnd={handleDragEnd}
          >
            {/* Sliding Track */}
            <div 
              className="flex h-full"
              style={{ 
                width: `${slides.length * 100}%`,
                transform: `translateX(calc(-${(currentHeroSlide * 100) / slides.length}% + ${dragOffset}px))`,
                transition: isTransitioning ? 'transform 3000ms cubic-bezier(0.25, 1, 0.5, 1)' : 'none'
              }}
              onTransitionEnd={handleTransitionEnd}
            >
              {slides.map((match, idx) => {
                const isLive = match.status === 'live';
                const isUpcoming = match.status === 'upcoming';
                const isActive = idx === currentHeroSlide || (idx === 0 && currentHeroSlide === pinnedMatches.length);
                return (
                  <div
                    key={`${match.id}-${idx}`}
                    className={`relative h-full flex-shrink-0 flex items-center ${isActive ? 'active-hero-slide' : ''}`}
                    style={{ width: `${100 / slides.length}%` }}
                  >
                    {/* Background Image spanning full width with a perfect gradient mask */}
                    {match.bannerUrl || match.thumbnail ? (
                      <div className="absolute inset-0 w-full h-full overflow-hidden">
                        <img
                          src={match.bannerUrl || match.thumbnail}
                          alt={match.title}
                          draggable="false"
                          className="w-full h-full object-cover object-center md:object-right"
                          style={{
                            transform: isActive ? 'scale(1.04)' : 'scale(1.0)',
                            transition: isActive ? 'transform 6000ms cubic-bezier(0.25, 1, 0.5, 1)' : 'transform 1000ms ease'
                          }}
                          onError={(e) => {
                            e.target.onerror = null;
                            e.target.src = 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?q=80&w=1200';
                          }}
                        />
                        {/* Horizontal fade overlay covering the full background on desktop */}
                        <div 
                          className="absolute inset-0 hidden md:block z-10"
                          style={{
                            background: 'linear-gradient(to right, #08080c 0%, #08080c 42%, rgba(8, 8, 12, 0.95) 55%, rgba(8, 8, 12, 0.3) 75%, transparent 100%)'
                          }}
                        />
                      </div>
                    ) : (
                      <div className="absolute inset-0 bg-gradient-to-br from-red-950/40 via-slate-900 to-indigo-950/40" />
                    )}
                    {/* Dark gradient overlays to blend into the layout */}
                    <div className="absolute inset-0 bg-[#08080c]/30 z-10 pointer-events-none" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#08080c] via-[#08080c]/60 to-transparent z-10 pointer-events-none" />
                    <div className="absolute inset-0 bg-gradient-to-r from-[#08080c] via-[#08080c]/80 to-transparent z-10 md:hidden pointer-events-none" />

                    {/* Hero Content */}
                    <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 relative z-20 text-left">
                      <div className="max-w-[90%] md:max-w-[48%] flex flex-col items-start gap-4">
                        {/* Status and Category Badge */}
                        <div className="flex items-center gap-2 hero-slide-content-item delay-75">
                          {isLive && (
                            <span className="flex items-center gap-1.5 px-3 py-1 bg-red-600 text-white text-[10px] font-extrabold uppercase rounded-lg tracking-wider shadow-lg shadow-red-600/30 animate-pulse">
                              <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                              Live
                            </span>
                          )}
                          {isUpcoming && (
                            <span className="flex items-center gap-1.5 px-3 py-1 bg-blue-600 text-white text-[10px] font-extrabold uppercase rounded-lg tracking-wider shadow-lg shadow-blue-600/25">
                              <span className="w-1.5 h-1.5 rounded-full bg-white" />
                              Upcoming
                            </span>
                          )}
                          <span className="px-2.5 py-1 bg-white/10 backdrop-blur-md rounded-lg text-[10px] font-bold text-amber-400 uppercase tracking-widest border border-white/5">
                            {match.category?.name}
                          </span>
                        </div>

                        {/* Title */}
                        <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-white tracking-tight leading-tight drop-shadow-lg line-clamp-2 hero-slide-content-item delay-150">
                          {match.title}
                        </h1>

                        {/* Description */}
                        <p className="text-xs sm:text-sm text-gray-400 leading-relaxed font-medium drop-shadow max-w-[95%] hero-slide-content-item delay-225">
                          Stream {match.title} live in HD resolution. Enjoy uninterrupted streaming of your favorite matches with optimized HLS player controls and zero buffer delay.
                        </p>

                        {/* Action Button */}
                        <div className="flex items-center gap-4 mt-2 hero-slide-content-item delay-300">
                          <Link
                            href={`/watch/${match.id}`}
                            onClick={(e) => {
                              if (isDraggingRef.current || Math.abs(dragOffset) > 10) {
                                e.preventDefault();
                              }
                            }}
                            className="group/btn relative px-8 py-3.5 bg-[#e50914] hover:bg-[#ff0f1b] text-white text-xs sm:text-sm font-extrabold uppercase rounded-xl tracking-wider transition-all duration-300 shadow-[0_4px_20px_rgba(229,9,20,0.4),inset_0_1px_0_rgba(255,255,255,0.25),inset_0_-2px_5px_rgba(0,0,0,0.2)] hover:shadow-[0_8px_30px_rgba(229,9,20,0.75),inset_0_1px_0_rgba(255,255,255,0.45),inset_0_-2px_5px_rgba(0,0,0,0.15)] hover:-translate-y-0.5 hover:scale-[1.02] active:scale-[0.97] active:translate-y-0 flex items-center gap-3 border border-red-500/25 cursor-pointer overflow-hidden"
                          >
                            {/* Gloss overlay */}
                            <span className="absolute inset-x-0 top-0 h-[50%] bg-gradient-to-b from-white/12 to-transparent pointer-events-none" />

                            {/* Glass shine sweep effect */}
                            <span 
                              className="absolute inset-0 w-[50%] h-full bg-gradient-to-r from-transparent via-white/25 to-transparent -translate-x-[200%] group-hover/btn:translate-x-[250%] transition-transform duration-[1000ms] ease-out pointer-events-none"
                              style={{ transform: 'skewX(-25deg)' }}
                            />
                            <Play className="w-4.5 h-4.5 fill-white text-white shrink-0 group-hover/btn:translate-x-0.5 group-hover/btn:scale-110 transition-transform duration-300" />
                            <span className="relative z-10">Watch Live Stream</span>
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Navigation Dots */}
            {pinnedMatches.length > 1 && (
              <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-2.5 z-20 bg-black/30 backdrop-blur-lg px-4 py-2.5 rounded-full border border-white/10 shadow-2xl">
                {pinnedMatches.map((_, idx) => {
                  const isDotActive = idx === currentHeroSlide || (idx === 0 && currentHeroSlide === pinnedMatches.length);
                  return (
                    <button
                      key={idx}
                      onClick={() => {
                        setIsTransitioning(true);
                        setCurrentHeroSlide(idx);
                      }}
                      className={`h-2 rounded-full transition-all duration-500 cursor-pointer ${
                        isDotActive 
                          ? 'bg-red-500 w-8 shadow-[0_0_10px_rgba(239,68,68,0.5)]' 
                          : 'bg-white/20 hover:bg-white/40 w-2'
                      }`}
                    />
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          /* Fallback Static Hero Branding Banner */
          <div className="relative py-16 sm:py-24 bg-gradient-to-b from-[#0e0e1a] via-[#08080c] to-transparent">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[300px] bg-red-500/5 blur-[120px] rounded-full pointer-events-none" />
            <div className="absolute top-10 right-10 w-72 h-72 bg-indigo-500/5 blur-[120px] rounded-full pointer-events-none" />

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
              <a
                href="https://omg10.com/4/11149632"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-red-500/10 via-amber-500/10 to-red-500/10 border border-red-500/30 hover:border-red-500/60 text-xs font-extrabold text-red-400 mb-6 backdrop-blur-md shadow-lg transition-all duration-300 hover:scale-105"
              >
                <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                ⚡ Premium Ad-Free Server Available
              </a>
              
              <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white mb-6">
                Never Miss A <span className="bg-gradient-to-r from-red-500 via-orange-500 to-amber-400 bg-clip-text text-transparent">Live Match</span> Again
              </h1>
              <p className="max-w-2xl mx-auto text-lg text-gray-400 mb-0 leading-relaxed">
                Experience high-definition streams of football, cricket, basketball, and more. Free, fast, and optimized for all devices.
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        
        {/* BongoBD Style Circular Live TV Channels Strip */}
        {matches.length > 0 && !searchQuery && (
          <div className="mb-14">
            <h2 className="text-xl font-extrabold tracking-tight text-white mb-6 flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-pulse" />
              Live TV Channels
            </h2>

            <div className="flex overflow-x-auto pb-3 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent gap-6 w-full">
              {matches.map((matchItem) => {
                const isPinned = matchItem.isPinned;
                return (
                  <a
                    key={matchItem.id}
                    href={`/watch/${matchItem.slug || matchItem.id}`}
                    className="flex flex-col items-center gap-2.5 flex-shrink-0 group w-20 cursor-pointer"
                  >
                    <div className={`relative w-16 h-16 rounded-full overflow-hidden border-2 ${
                      isPinned 
                        ? 'border-amber-500/50 group-hover:border-amber-500 group-hover:shadow-[0_0_15px_rgba(245,158,11,0.25)]' 
                        : 'border-white/10 group-hover:border-red-500 group-hover:shadow-[0_0_15px_rgba(239,68,68,0.25)]'
                    } group-hover:scale-105 transition-all duration-300 flex items-center justify-center bg-[#0d0d14]`}>
                      {matchItem.thumbnail ? (
                        <img
                          src={matchItem.thumbnail}
                          alt={matchItem.title}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                          onError={(e) => {
                            e.target.onerror = null;
                            e.target.src = 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?q=80&w=300';
                          }}
                        />
                      ) : (
                        <Trophy className="w-7 h-7 text-white/20" />
                      )}
                      {matchItem.status === 'live' && (
                        <span className="absolute bottom-1 right-1/2 translate-x-1/2 w-2 h-2 rounded-full bg-red-500 shadow-[0_0_8px_#ef4444]" />
                      )}
                      {isPinned && (
                        <span className="absolute -top-1 -right-1 bg-amber-500 text-[8px] font-black text-black px-1 rounded-full border border-black shadow">
                          PIN
                        </span>
                      )}
                    </div>
                    <span className={`text-[11px] font-bold ${
                      isPinned ? 'text-amber-400 group-hover:text-amber-300' : 'text-gray-400 group-hover:text-white'
                    } text-center truncate w-full transition-colors duration-200`}>
                      {matchItem.title}
                    </span>
                  </a>
                );
              })}
            </div>
          </div>
        )}

        {/* Categories Bar */}
        <div className="flex flex-col gap-6 mb-12">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <Trophy className="w-6 h-6 text-red-500" />
              Explore Sports
            </h2>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-3 scrollbar-hide -mx-4 px-4 sm:mx-0 sm:px-0">
            <button
              onClick={() => setSelectedCategory('all')}
              className={`px-5 py-2.5 rounded-2xl text-sm font-semibold whitespace-nowrap border transition-all duration-300 cursor-pointer ${
                selectedCategory === 'all'
                  ? 'bg-red-500 border-red-600 text-white shadow-lg shadow-red-500/25'
                  : 'bg-white/5 border-white/5 text-gray-400 hover:text-white hover:bg-white/10'
              }`}
            >
              All Matches
            </button>
            {categories.map((category) => (
              <button
                key={category.id}
                onClick={() => setSelectedCategory(category.slug)}
                className={`px-5 py-2.5 rounded-2xl text-sm font-semibold whitespace-nowrap border transition-all duration-300 cursor-pointer ${
                  selectedCategory === category.slug
                    ? 'bg-red-500 border-red-600 text-white shadow-lg shadow-red-500/25'
                    : 'bg-white/5 border-white/5 text-gray-400 hover:text-white hover:bg-white/10'
                }`}
              >
                {category.name}
              </button>
            ))}
          </div>
        </div>

        {/* Loading State */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="rounded-2xl border border-white/5 bg-[#0f0f16]/40 p-4 h-64 animate-pulse flex flex-col justify-between">
                <div className="w-full h-40 bg-white/5 rounded-xl" />
                <div className="h-4 bg-white/10 rounded w-3/4 mt-4" />
                <div className="h-3 bg-white/5 rounded w-1/2 mt-2" />
              </div>
            ))}
          </div>
        ) : filteredMatches.length === 0 ? (
          <div className="text-center py-20 border border-dashed border-white/10 rounded-3xl bg-[#0d0d14]/40 backdrop-blur-sm">
            <Activity className="w-12 h-12 text-gray-600 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-400 mb-1">No Matches Found</h3>
            <p className="text-sm text-gray-600 max-w-sm mx-auto">
              We couldn't find any live or upcoming matches for this selection. Try searching for something else.
            </p>
          </div>
        ) : selectedCategory === 'all' ? (
          /* Grouped Category Shelves for Unified Live TV view */
          <div className="space-y-16">
            {groupedMatches.map(group => (
              <div key={group.name} className="space-y-6">
                <div className="flex items-center gap-3 border-b border-white/5 pb-3">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
                  <h3 className="text-xl font-extrabold tracking-tight text-white uppercase tracking-wider">{group.name}</h3>
                  <span className="text-[10px] bg-white/5 px-2.5 py-0.5 rounded-lg text-gray-400 font-bold tracking-wider">{group.matches.length} Channels</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                  {group.matches.map(match => (
                    <MatchCard key={match.id} match={match} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          /* Filtered Category Grid */
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {filteredMatches.map(match => (
              <MatchCard key={match.id} match={match} />
            ))}
          </div>
        )}



        {/* Bottom Banner Ad */}
        <div className="mt-12 border border-white/5 bg-[#0f0f16]/30 rounded-3xl p-6 backdrop-blur-sm flex flex-col items-center max-w-4xl mx-auto">
          <div className="text-[10px] text-gray-500 uppercase tracking-widest font-bold mb-3">Sponsored Link</div>
          <div id="container-763114a527dcb28c7912dae149dd3325" className="w-full flex justify-center overflow-hidden min-h-[80px]" />
        </div>
      </main>
    </div>
  );
}

export default function Home() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#08080c] text-white flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-red-500 border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <HomeContent />
    </Suspense>
  );
}
