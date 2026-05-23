/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  MapPin, 
  Coffee, 
  Heart, 
  Sparkles, 
  Clock, 
  Laptop, 
  Wifi, 
  Volume2, 
  VolumeX, 
  Award, 
  Compass, 
  Sliders, 
  Star, 
  MessageSquare, 
  Plus, 
  Send, 
  ChevronLeft, 
  User, 
  Check, 
  RotateCcw,
  SlidersHorizontal,
  ChevronRight,
  TrendingUp,
  Map as MapIcon
} from 'lucide-react';
import { INITIAL_CAFES } from './data/cafes';
import { Cafe, TasteProfile, MenuItem, Review } from './types';
import { soundManager } from './lib/audio';

export default function App() {
  // Cafe state management
  const [cafes, setCafes] = useState<Cafe[]>(INITIAL_CAFES);
  const [selectedCafeId, setSelectedCafeId] = useState<string>('velvet-brew');
  
  // Custom user parameters
  const [userLat, setUserLat] = useState<number>(37.7780);
  const [userLng, setUserLng] = useState<number>(-122.4250);
  const [favorites, setFavorites] = useState<string[]>(() => {
    const saved = localStorage.getItem('cafespot_favorites');
    return saved ? JSON.parse(saved) : ['velvet-brew'];
  });

  // Search and Filters
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterWorkFriendly, setFilterWorkFriendly] = useState<boolean>(false);
  const [filterOpenNow, setFilterOpenNow] = useState<boolean>(false);
  const [filterMinWifi, setFilterMinWifi] = useState<'any' | 'good' | 'excellent'>('any');
  const [showFavoritesOnly, setShowFavoritesOnly] = useState<boolean>(false);

  // Audio Synthesizer interface states
  const [isSynthPlaying, setIsSynthPlaying] = useState<boolean>(false);
  const [masterVolume, setMasterVolume] = useState<number>(0.4);
  const [steamVol, setSteamVol] = useState<number>(0.3);
  const [rainVol, setRainVol] = useState<number>(0.15);
  const [bellVol, setBellVol] = useState<number>(0.08);
  const [showAudioMixer, setShowAudioMixer] = useState<boolean>(false);

  // AI Coffee Taste Match profile
  const [tasteProfile, setTasteProfile] = useState<TasteProfile>({
    roastPreference: 'medium',
    sweetness: 3,
    flavorNotes: ['caramel', 'chocolatey'],
    dairyPreference: 'oat',
    strength: 'regular'
  });
  const [matchingScores, setMatchingScores] = useState<Record<string, { matchScore: number; reason: string }>>({});
  const [isMatchingLoading, setIsMatchingLoading] = useState<boolean>(false);

  // AI Rec Concierge query state
  const [aiPrompt, setAiPrompt] = useState<string>('');
  const [aiRecResult, setAiRecResult] = useState<string>('');
  const [isAiLoading, setIsAiLoading] = useState<boolean>(false);
  const [aiPresetUsed, setAiPresetUsed] = useState<string>('');

  // Interactive Review Submission
  const [newReviewAuthor, setNewReviewAuthor] = useState<string>('');
  const [newReviewRating, setNewReviewRating] = useState<number>(5);
  const [newReviewComment, setNewReviewComment] = useState<string>('');
  const [isSubmittingReview, setIsSubmittingReview] = useState<boolean>(false);
  const [reviewSuccessMsg, setReviewSuccessMsg] = useState<string>('');

  const currentCafe = cafes.find(c => c.id === selectedCafeId) || cafes[0];

  // Load reviews from server & configure favorites synchronization
  useEffect(() => {
    localStorage.setItem('cafespot_favorites', JSON.stringify(favorites));
  }, [favorites]);

  const fetchServerReviews = async () => {
    try {
      const res = await fetch('/api/cafes/reviews');
      if (res.ok) {
        const data = await res.json();
        if (data.reviews && data.reviews.length > 0) {
          // Merge reviews into the cafe list
          setCafes(prevCafes => {
            return prevCafes.map(cafe => {
              const matchedReviews = data.reviews.filter((r: any) => r.cafeId === cafe.id);
              if (matchedReviews.length > 0) {
                // Deduplicate reviews to prevent doubling
                const existingIds = new Set(cafe.reviews.map(r => r.id));
                const uniqueNew = matchedReviews.filter((r: any) => !existingIds.has(r.id));
                return {
                  ...cafe,
                  reviews: [...uniqueNew, ...cafe.reviews]
                };
              }
              return cafe;
            });
          });
        }
      }
    } catch (e) {
      console.warn("Failed to retrieve extra server reviews, using initial set.", e);
    }
  };

  useEffect(() => {
    fetchServerReviews();
  }, []);

  // Update sound synthesizer parameters synchronously
  useEffect(() => {
    if (isSynthPlaying) {
      soundManager.start();
      soundManager.setVolume(masterVolume);
      soundManager.setMix(steamVol, rainVol, bellVol);
    } else {
      soundManager.stop();
    }
  }, [isSynthPlaying]);

  useEffect(() => {
    if (isSynthPlaying) {
      soundManager.setVolume(masterVolume);
    }
  }, [masterVolume]);

  useEffect(() => {
    if (isSynthPlaying) {
      soundManager.setMix(steamVol, rainVol, bellVol);
    }
  }, [steamVol, rainVol, bellVol]);

  // Clean-up audio context on unmount
  useEffect(() => {
    return () => {
      soundManager.destroy();
    };
  }, []);

  // Format timestamp nicely
  const formatDate = (isoStr: string) => {
    try {
      const d = new Date(isoStr);
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    } catch (e) {
      return 'Recently';
    }
  };

  // Convert hours to readable string
  const formatTime = (timeStr: string) => {
    const [h, m] = timeStr.split(':').map(Number);
    const ampm = h >= 12 ? 'pm' : 'am';
    const displayH = h % 12 || 12;
    const displayM = m < 10 ? `0${m}` : m;
    return `${displayH}:${displayM}${ampm}`;
  };

  // Dynamic live cafe open calculation
  const getLiveStatus = (cafe: Cafe) => {
    const now = new Date();
    const currentHours = now.getHours();
    const currentMinutes = now.getMinutes();
    const currentDay = now.getDay(); // 0: Sunday, 1: Mon...

    const [openH, openM] = cafe.openingHours.open.split(':').map(Number);
    const [closeH, closeM] = cafe.openingHours.close.split(':').map(Number);

    // Filter by days
    let isCorrectDay = true;
    if (cafe.openingHours.days === 'Mon - Sat' && currentDay === 0) {
      isCorrectDay = false;
    } else if (cafe.openingHours.days === 'Tue - Sun' && currentDay === 1) {
      isCorrectDay = false;
    } else if (cafe.openingHours.days === 'Wed - Sun' && (currentDay === 1 || currentDay === 2)) {
      isCorrectDay = false;
    }

    const currentTotal = currentHours * 60 + currentMinutes;
    const openTotal = openH * 60 + openM;
    const closeTotal = closeH * 60 + closeM;

    const isOpen = isCorrectDay && (currentTotal >= openTotal && currentTotal < closeTotal);

    return {
      isOpen,
      text: isOpen 
        ? `Open Now • Closes at ${formatTime(cafe.openingHours.close)}` 
        : `Closed • Opens at ${formatTime(cafe.openingHours.open)}`
    };
  };

  const handleToggleFavorite = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (favorites.includes(id)) {
      setFavorites(favorites.filter(fav => fav !== id));
    } else {
      setFavorites([...favorites, id]);
    }
  };

  // Distance formula to user coordinates
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    // Elegant haversine approximations in miles
    const R = 3958.8; // Radius of earth in miles
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    const d = R * c;
    return d.toFixed(1);
  };

  // Convert world Coordinates to visual SVG coordinates on Map View
  // Lng range: -122.4650 to -122.4050
  // Lat range: 37.7600 to 37.7980
  const mapCoordsToSvg = (lat: number, lng: number) => {
    const minLng = -122.4670;
    const maxLng = -122.4030;
    const minLat = 37.7580;
    const maxLat = 37.8000;

    const x = ((lng - minLng) / (maxLng - minLng)) * 100;
    const y = (1 - (lat - minLat) / (maxLat - minLat)) * 100;

    return { x, y };
  };

  // Map raw click trigger to user mock coordinates so user can dynamically set their visual pin!
  const handleMapClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const svg = e.currentTarget;
    const rect = svg.getBoundingClientRect();
    const clickXPercent = ((e.clientX - rect.left) / rect.width) * 100;
    const clickYPercent = ((e.clientY - rect.top) / rect.height) * 100;

    const minLng = -122.4670;
    const maxLng = -122.4030;
    const minLat = 37.7580;
    const maxLat = 37.8000;

    const calculatedLng = minLng + (clickXPercent / 100) * (maxLng - minLng);
    const calculatedLat = minLat + (1 - (clickYPercent / 100)) * (maxLat - minLat);

    setUserLat(calculatedLat);
    setUserLng(calculatedLng);
  };

  // Filter application core
  const filteredCafes = cafes.filter(cafe => {
    const matchesSearch = cafe.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          cafe.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          cafe.features.some(f => f.toLowerCase().includes(searchQuery.toLowerCase()));

    if (!matchesSearch) return false;

    if (filterWorkFriendly && !cafe.workFriendly) return false;

    if (filterOpenNow && !getLiveStatus(cafe).isOpen) return false;

    if (showFavoritesOnly && !favorites.includes(cafe.id)) return false;

    if (filterMinWifi !== 'any') {
      const speed = cafe.workspaceMetrics?.wifiSpeed;
      if (filterMinWifi === 'excellent' && speed !== 'excellent') return false;
      if (filterMinWifi === 'good' && speed !== 'good' && speed !== 'excellent') return false;
    }

    return true;
  });

  // AI Taste Match Client Request
  const runTasteMatch = async () => {
    setIsMatchingLoading(true);
    // Grab all menu items of currently focused cafe
    const targetMenu = currentCafe.menu;
    try {
      const response = await fetch('/api/ai/taste-match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tasteProfile,
          menuItems: targetMenu
        })
      });

      if (response.ok) {
        const data = await response.json();
        if (data.matches) {
          const scoreMap: Record<string, { matchScore: number; reason: string }> = {};
          data.matches.forEach((m: any) => {
            scoreMap[m.itemId] = {
              matchScore: m.matchScore,
              reason: m.reason
            };
          });
          setMatchingScores(prev => ({ ...prev, ...scoreMap }));
        }
      }
    } catch (e) {
      console.error("Taste profile matching execution error:", e);
    } finally {
      setIsMatchingLoading(false);
    }
  };

  // AI Sommelier Coffee Recommendation Query
  const submitAiConciergeQuery = async (customPrompt?: string) => {
    const finalPrompt = customPrompt || aiPrompt;
    if (!finalPrompt.trim()) return;

    setIsAiLoading(true);
    setAiRecResult('');
    setAiPresetUsed(finalPrompt);

    try {
      const response = await fetch('/api/ai/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: finalPrompt,
          cafes: cafes
        })
      });

      if (response.ok) {
        const data = await response.json();
        setAiRecResult(data.text || '');
        
        // If the recommendation highlighted a specific cafe, let's gracefully highlight it as well
        const textLower = (data.text || '').toLowerCase();
        const bestMatchedCafe = cafes.find(c => textLower.includes(c.name.toLowerCase()) || textLower.includes(c.id.replace('-', ' ')));
        if (bestMatchedCafe) {
          setSelectedCafeId(bestMatchedCafe.id);
        }
      }
    } catch (e) {
      console.error("Failed to request AI recommendations", e);
      setAiRecResult("An error occurred matching your coffee request. Please check server connections and retry.");
    } finally {
      setIsAiLoading(false);
    }
  };

  const handlePostReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReviewAuthor.trim() || !newReviewComment.trim()) return;

    setIsSubmittingReview(true);
    setReviewSuccessMsg('');

    try {
      const response = await fetch('/api/cafes/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cafeId: selectedCafeId,
          userName: newReviewAuthor,
          rating: newReviewRating,
          comment: newReviewComment,
          userAvatar: `https://images.unsplash.com/photo-${1500000000000 + Math.floor(Math.random()*100000)}?auto=format&fit=crop&w=150&q=80`
        })
      });

      if (response.ok) {
        const createdReview = await response.json();
        
        // Refresh client data state smoothly
        setCafes(prevCafes => {
          return prevCafes.map(cafe => {
            if (cafe.id === selectedCafeId) {
              const updatedReviews = [createdReview, ...cafe.reviews];
              const updatedRating = Number(((cafe.rating * cafe.reviewCount + newReviewRating) / (cafe.reviewCount + 1)).toFixed(1));
              return {
                ...cafe,
                reviews: updatedReviews,
                rating: updatedRating,
                reviewCount: cafe.reviewCount + 1
              };
            }
            return cafe;
          });
        });

        setNewReviewAuthor('');
        setNewReviewComment('');
        setReviewSuccessMsg('Your boutique coffee review was logged successfully!');
        
        // Erase message after few seconds
        setTimeout(() => setReviewSuccessMsg(''), 5500);
      }
    } catch (e) {
      console.error("Failed posting review payload:", e);
    } finally {
      setIsSubmittingReview(false);
    }
  };

  // Helper arrays for taste profile
  const FLAVOR_OPTIONS = ['chocolatey', 'nutty', 'caramel', 'fruity', 'citrusy', 'floral', 'spicy', 'earthy'];

  const toggleFlavorNote = (note: string) => {
    if (tasteProfile.flavorNotes.includes(note)) {
      setTasteProfile({
        ...tasteProfile,
        flavorNotes: tasteProfile.flavorNotes.filter(n => n !== note)
      });
    } else {
      setTasteProfile({
        ...tasteProfile,
        flavorNotes: [...tasteProfile.flavorNotes, note]
      });
    }
  };

  // Active path coordinate markers calculation
  const pUser = mapCoordsToSvg(userLat, userLng);
  const pCafe = mapCoordsToSvg(currentCafe.lat, currentCafe.lng);

  return (
    <div id="cafespot-app" className="min-h-screen bg-gradient-to-br from-[#2C1810] via-[#1B1212] to-[#140D0B] text-[#F5F5DC] font-sans antialiased selection:bg-[#D4AF37]/30 flex flex-col">
      
      {/* LUXURY AMBIENT HEADER */}
      <header className="bg-[#1B1212]/80 text-[#F5F5DC] p-4 lg:px-8 border-b border-[#F5F5DC]/10 backdrop-blur-md relative luxury-glow shrink-0 z-20">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          
          {/* Logo Brand Title */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#D4AF37] to-[#4B3621] flex items-center justify-center text-[#1B1212] shadow-md border border-[#D4AF37]/20">
              <Coffee className="w-5.5 h-5.5 stroke-[1.8]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-3xl font-serif italic tracking-tight text-[#D4AF37]">CafeSpot</h1>
                <span className="text-[9px] uppercase tracking-[0.2em] bg-[#D4AF37]/20 text-[#D4AF37] px-2 py-0.5 rounded border border-[#D4AF37]/30 font-semibold font-mono">Atelier Edition</span>
              </div>
              <p className="text-[10px] text-[#F5F5DC]/60 uppercase tracking-widest font-mono">Boutique Coffee Workspace Concierge</p>
            </div>
          </div>

          {/* Core Master Soundscape Controls */}
          <div className="flex flex-wrap items-center gap-4 bg-[#F5F5DC]/5 px-4 py-2 rounded-full border border-[#F5F5DC]/10">
            <div className="flex items-center gap-2">
              <button 
                onClick={() => setIsSynthPlaying(!isSynthPlaying)}
                className={`p-2 rounded-full cursor-pointer flex items-center justify-center transition-all ${
                  isSynthPlaying 
                    ? 'bg-[#D4AF37] text-[#1B1212] glow-amber pulse-ambient scale-105' 
                    : 'bg-[#1B1212]/80 text-[#F5F5DC]/70 hover:text-[#D4AF37] hover:bg-[#F5F5DC]/10 border border-[#F5F5DC]/10'
                }`}
                title={isSynthPlaying ? "Pause ambient soundscape" : "Start synthesized shop ambience"}
              >
                {isSynthPlaying ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
              <div className="text-left">
                <p className="text-[11px] uppercase tracking-widest font-mono font-bold text-[#d4c5b9]">
                  {isSynthPlaying ? 'Cozy Ambient Active' : 'Soundscape Offline'}
                </p>
                <p className="text-[9px] text-[#8c7463]">Steam • Light Rain • Bells</p>
              </div>
            </div>

            {/* Micro sliders for synth mixing */}
            <div className="flex items-center gap-3 border-l border-[#4c392b] pl-4">
              <div className="hidden sm:flex items-center gap-2 text-xs">
                <span className="text-[10px] font-mono text-[#a99280]">Master</span>
                <input 
                  type="range" 
                  min="0" 
                  max="0.8" 
                  step="0.05"
                  value={masterVolume}
                  onChange={(e) => setMasterVolume(parseFloat(e.target.value))}
                  disabled={!isSynthPlaying}
                  className="w-16 h-1 bg-amber-950 accent-amber-600 rounded-lg cursor-pointer disabled:opacity-40" 
                />
              </div>

              <div className="relative">
                <button 
                  onClick={() => setShowAudioMixer(!showAudioMixer)}
                  className="text-xs font-mono text-[#D4AF37] hover:text-[#F5F5DC] flex items-center gap-1.5 py-1 px-2.5 bg-[#F5F5DC]/5 rounded-md border border-[#F5F5DC]/10"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Mix Ambient</span>
                </button>

                {/* Absolutely positioned dropdown sound mixer panel */}
                {showAudioMixer && (
                  <div className="absolute right-0 mt-3 w-56 bg-[#1B1212]/95 backdrop-blur-xl rounded-xl border border-[#D4AF37]/30 p-4 shadow-2xl z-50 text-left">
                    <h4 className="text-xs uppercase tracking-wider text-[#D4AF37] font-mono font-semibold mb-3">Soundscape Balance</h4>
                    <div className="space-y-3">
                      <div>
                        <div className="flex justify-between text-[11px] text-[#F5F5DC]/70 mb-1">
                          <span>Steam & Frothers</span>
                          <span>{Math.round(steamVol * 100)}%</span>
                        </div>
                        <input 
                          type="range" min="0" max="0.6" step="0.05" 
                          value={steamVol} onChange={(e) => setSteamVol(parseFloat(e.target.value))}
                          disabled={!isSynthPlaying}
                          className="w-full h-1 bg-[#140D0B] accent-[#D4AF37] rounded-lg"
                        />
                      </div>
                      <div>
                        <div className="flex justify-between text-[11px] text-[#F5F5DC]/70 mb-1">
                          <span>Rain on skylight</span>
                          <span>{Math.round(rainVol * 100)}%</span>
                        </div>
                        <input 
                          type="range" min="0" max="0.5" step="0.05" 
                          value={rainVol} onChange={(e) => setRainVol(parseFloat(e.target.value))}
                          disabled={!isSynthPlaying}
                          className="w-full h-1 bg-[#140D0B] accent-[#D4AF37] rounded-lg"
                        />
                      </div>
                      <div>
                        <div className="flex justify-between text-[11px] text-[#F5F5DC]/70 mb-1">
                          <span>Pentatonic bells</span>
                          <span>{Math.round(bellVol * 100)}%</span>
                        </div>
                        <input 
                          type="range" min="0" max="0.3" step="0.02" 
                          value={bellVol} onChange={(e) => setBellVol(parseFloat(e.target.value))}
                          disabled={!isSynthPlaying}
                          className="w-full h-1 bg-[#140D0B] accent-[#D4AF37] rounded-lg"
                        />
                      </div>
                    </div>
                    <p className="text-[10px] text-[#D4AF37]/60 mt-3 italic text-center">Synthesized instantly via Web Audio API.</p>
                  </div>
                )}
              </div>
            </div>

            {/* Quick Demo Location Reset */}
            <div className="hidden lg:block text-right">
              <span className="text-[10px] text-[#F5F5DC]/55 uppercase tracking-[0.2em] block">Your Mock Location</span>
              <span className="text-xs font-mono text-[#D4AF37]">{userLat.toFixed(4)}, {userLng.toFixed(4)}</span>
            </div>
          </div>

        </div>
      </header>

      {/* DETAILED BENTO SYSTEM PANEL GRID */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 lg:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch overflow-hidden">
        
        {/* LEFT COLUMN: MAP DIRECTORY & AI SOMMELIER (SPAN 7) */}
        <section className="lg:col-span-7 flex flex-col gap-6">
          
          {/* MAP CANVAS PANEL */}
          <div className="bg-[#1B1212]/40 rounded-2xl border border-[#F5F5DC]/10 p-4 relative luxury-glow flex flex-col group min-h-[380px] lg:h-[460px]">
            {/* Map Header with User Instruction tooltips */}
            <div className="flex items-center justify-between mb-3 shrink-0">
              <div className="flex items-center gap-2">
                <MapIcon className="w-5 h-5 text-[#D4AF37]" />
                <h3 className="font-serif font-bold text-lg text-[#F5F5DC]">Interactive Neighborhood Atelier Map</h3>
              </div>
              <span className="text-[11px] text-[#D4AF37] font-mono bg-[#D4AF37]/10 px-2.5 py-1 rounded-full border border-[#D4AF37]/20">
                Click map to reposition your location
              </span>
            </div>

            {/* Vector Map Canvas */}
            <div className="flex-1 bg-[#140D0B] rounded-xl relative border border-[#F5F5DC]/10 overflow-hidden shadow-inner cursor-crosshair">
              
              <svg 
                viewBox="0 0 100 100" 
                preserveAspectRatio="none"
                onClick={handleMapClick}
                className="absolute inset-0 w-full h-full select-none"
              >
                {/* 1. Neighborhood Forest Parks backgrounds */}
                <path d="M 0,0 L 40,0 L 35,28 L 0,38 Z" fill="#D4AF37" opacity="0.06" className="transition-all" />
                <path d="M 62,100 L 100,100 L 100,65 Q 85,75 70,82 Z" fill="#D4AF37" opacity="0.05" />
                <rect x="0" y="70" width="18" height="20" rx="3" fill="#D4AF37" opacity="0.04" />

                {/* Presidio Green Text tag */}
                <text x="12" y="16" fill="#D4AF37" fontSize="2.8" fontWeight="bold" fontFamily="monospace" opacity="0.6">Presidio Reserve Canopy</text>
                <text x="76" y="93" fill="#D4AF37" fontSize="2.8" fontWeight="bold" fontFamily="monospace" opacity="0.6">Artisan Gardens</text>

                {/* 2. Scenic Winding Water Streams */}
                <path d="M 0,90 Q 30,85 52,65 T 100,60" fill="none" stroke="#D4AF37" strokeWidth="1.5" strokeLinecap="round" opacity="0.12" />
                <path d="M 52,65 Q 60,35 100,10" fill="none" stroke="#D4AF37" strokeWidth="1.0" strokeLinecap="round" opacity="0.09" />

                {/* 3. Physical Roads Grid Network */}
                {/* Winding main boulevard */}
                <path d="M 20,0 L 25,100" fill="none" stroke="#F5F5DC" strokeWidth="4.5" opacity="0.08" />
                <path d="M 20,0 L 25,100" fill="none" stroke="#D4AF37" strokeWidth="0.6" strokeDasharray="2,2" opacity="0.2" />
                
                {/* Geary Blvd avenue cross-section */}
                <path d="M 0,35 Q 50,38 100,32" fill="none" stroke="#F5F5DC" strokeWidth="4" opacity="0.08" />
                <path d="M 0,35 Q 50,38 100,32" fill="none" stroke="#D4AF37" strokeWidth="0.6" strokeDasharray="3,2" opacity="0.2" />
                
                {/* Heights Avenue */}
                <path d="M 0,65 L 100,55" fill="none" stroke="#F5F5DC" strokeWidth="3" opacity="0.07" />
                <path d="M 0,65 L 100,55" fill="none" stroke="#F5F5DC" strokeWidth="0.4" opacity="0.06" />

                {/* Espresso Alley Loop */}
                <path d="M 60,15 C 80,18 90,45 75,50 C 65,55 52,40 50,20 Z" fill="none" stroke="#F5F5DC" strokeWidth="2.5" opacity="0.06" />
                
                {/* Mossy Lane connection */}
                <path d="M 45,100 L 55,54 L 100,75" fill="none" stroke="#F5F5DC" strokeWidth="2.5" opacity="0.05" />

                {/* Street Label Tags */}
                <text x="27" y="55" fill="#F5F5DC" fontSize="2.2" transform="rotate(82, 27, 55)" fontFamily="monospace" opacity="0.35">Amber Boulevard</text>
                <text x="45" y="32" fill="#F5F5DC" fontSize="2.2" transform="rotate(-3, 45, 32)" fontFamily="monospace" opacity="0.35">Geary Boulevard</text>
                <text x="68" y="27" fill="#F5F5DC" fontSize="1.8" fontFamily="monospace" opacity="0.3">Espresso Alley</text>

                {/* 4. Draw GLOWING dynamic light dotted path from user selected location to focused cafe! */}
                <path 
                  d={`M ${pUser.x},${pUser.y} Q ${(pUser.x + pCafe.x)/2 - 5},${(pUser.y + pCafe.y)/2 - 10} ${pCafe.x},${pCafe.y}`}
                  fill="none" 
                  stroke="#D4AF37" 
                  strokeWidth="0.9" 
                  strokeDasharray="2,1.5" 
                  className="animate-pulse"
                />
                
                {/* Double pulsing visual stream overlay on the dynamic path */}
                <circle r="1" fill="#D4AF37">
                  <animateMotion 
                    dur="5s" 
                    repeatCount="indefinite" 
                    path={`M ${pUser.x},${pUser.y} Q ${(pUser.x + pCafe.x)/2 - 5},${(pUser.y + pCafe.y)/2 - 10} ${pCafe.x},${pCafe.y}`} 
                  />
                </circle>

                {/* 5. Render active cafe pins with distinct glowing radius */}
                {cafes.map((cafe) => {
                  const { x, y } = mapCoordsToSvg(cafe.lat, cafe.lng);
                  const isSelected = cafe.id === selectedCafeId;
                  const isFavorite = favorites.includes(cafe.id);

                  return (
                    <g key={cafe.id} className="cursor-pointer" onClick={(e) => {
                      e.stopPropagation();
                      setSelectedCafeId(cafe.id);
                    }}>
                      {/* Pulse rings on active map pins */}
                      <circle cx={x} cy={y} r={isSelected ? "5.5" : "3.5"} fill={cafe.accentColor} opacity={isSelected ? 0.25 : 0.12} className="transition-all">
                        {isSelected && (
                          <animate attributeName="r" values="3.5;7.5;3.5" dur="3s" repeatCount="indefinite" />
                        )}
                      </circle>
                      <circle cx={x} cy={y} r={isSelected ? "3" : "1.8"} fill={cafe.accentColor} stroke="#ffffff" strokeWidth="0.6" className="shadow-lg transition-all" />
                      
                      {/* Tiny Coffee Mug icon vector overlay on pin */}
                      <path 
                        d={`M ${x-0.8},${y-0.7} h1.6 v1.2 c0,0.5 -0.4,0.9 -0.9,0.9 h-0.7 Z`} 
                        fill={isSelected ? "#ffffff" : cafe.accentColor} 
                        stroke="#ffffff" 
                        strokeWidth="0.2" 
                      />
                      <path 
                        d={`M ${x+0.8},${y-0.4} a0.5,0.5 0 0,1 0,0.8`} 
                        fill="none" 
                        stroke={isSelected ? "#ffffff" : "#fff"} 
                        strokeWidth="0.2" 
                      />
                    </g>
                  );
                })}

                {/* 6. User Current Coordinates Pointer Node */}
                <g>
                  {/* Outer pulse */}
                  <circle cx={pUser.x} cy={pUser.y} r="6.8" fill="#58a6ff" opacity="0.18">
                    <animate attributeName="r" values="3.5;8.5;3.5" dur="1.8s" repeatCount="indefinite" />
                  </circle>
                  {/* Dynamic direction angle indicator */}
                  <polygon 
                    points={`${pUser.x},${pUser.y-3.8} ${pUser.x-1.8},${pUser.y+1.2} ${pUser.x+1.8},${pUser.y+1.2}`} 
                    fill="#1565c0" 
                    transform={`rotate(${45}, ${pUser.x}, ${pUser.y})`} 
                  />
                  {/* Center blue orb core */}
                  <circle cx={pUser.x} cy={pUser.y} r="1.8" fill="#2196f3" stroke="#ffffff" strokeWidth="0.8" className="shadow-md" />
                </g>
              </svg>

              {/* Dynamic Path Distance Floating Card */}
              <div className="absolute right-3.5 bottom-3.5 bg-[#1B1212]/90 backdrop-blur-xl text-[#F5F5DC] text-[11px] py-2 px-3 rounded-xl border border-[#D4AF37]/30 shadow-xl space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-[#D4AF37]">
                  <Compass className="w-3.5 h-3.5 animate-spin" style={{ animationDuration: '8s' }} />
                  <span>Interactive Walkway</span>
                </div>
                <div className="font-mono text-[10px] text-[#F5F5DC]/80 space-y-0.5">
                  <p>To: <span className="text-[#F5F5DC] font-medium">{currentCafe.name}</span></p>
                  <p>Dist: <span className="text-[#D4AF37] font-bold">{calculateDistance(userLat, userLng, currentCafe.lat, currentCafe.lng)} miles</span></p>
                  <p>Walk: <span className="text-emerald-400 font-bold">~{(parseFloat(calculateDistance(userLat, userLng, currentCafe.lat, currentCafe.lng)) * 20).toFixed(0)} min</span></p>
                </div>
              </div>

              {/* Quick Preset Coordinates Buttons */}
              <div className="absolute left-3 bottom-3 flex flex-wrap gap-1.5 max-w-[70%]">
                <span className="text-[9px] bg-black/50 text-[#F5F5DC]/60 px-2 py-0.5 rounded backdrop-blur-sm self-center font-mono">Simulate location:</span>
                <button 
                  onClick={() => { setUserLat(37.7780); setUserLng(-122.4250); }}
                  className="bg-[#1B1212]/80 text-[10px] text-[#F5F5DC]/70 hover:text-[#D4AF37] px-2 py-0.5 rounded border border-[#F5F5DC]/10 font-mono transition-all hover:bg-[#1B1212]/90"
                >
                  Heights Hub
                </button>
                <button 
                  onClick={() => { setUserLat(37.7915); setUserLng(-122.4550); }}
                  className="bg-[#1B1212]/80 text-[10px] text-[#F5F5DC]/70 hover:text-[#D4AF37] px-2 py-0.5 rounded border border-[#F5F5DC]/10 font-mono transition-all hover:bg-[#1B1212]/90"
                >
                  Presidio Edge
                </button>
                <button 
                  onClick={() => { setUserLat(37.7680); setUserLng(-122.4100); }}
                  className="bg-[#1B1212]/80 text-[10px] text-[#F5F5DC]/70 hover:text-[#D4AF37] px-2 py-0.5 rounded border border-[#F5F5DC]/10 font-mono transition-all hover:bg-[#1B1212]/90"
                >
                  South Roastery
                </button>
              </div>
            </div>
          </div>

          {/* AI SOMMELIER CONCIERGE WORKSPACE MATCH PANEL */}
          <div className="bg-[#1B1212]/50 rounded-2xl border border-[#F5F5DC]/10 p-5 relative overflow-hidden luxury-glow flex flex-col gap-4 text-[#F5F5DC]">
            {/* Background design glow element */}
            <div className="absolute right-0 top-0 w-44 h-44 rounded-full bg-[#D4AF37]/5 blur-3xl pointer-events-none" />

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-[#D4AF37]/10 flex items-center justify-center border border-[#D4AF37]/20">
                  <Sparkles className="w-4 h-4 text-[#D4AF37]" />
                </div>
                <div>
                  <h3 className="font-serif font-semibold text-[#F5F5DC] text-base">AI Concierge & Workspace Finder</h3>
                  <p className="text-[10px] text-[#D4AF37] font-mono">Powered by Gemini 3.5 Flash</p>
                </div>
              </div>
              <TrendingUp className="w-4 h-4 text-[#D4AF37]/80" />
            </div>

            <p className="text-xs text-[#F5F5DC]/70 leading-relaxed">
              Describe your ideal workday or flavor mood. Gemini will process the local cafe catalog to pair you with the best workspace, seat style, and bespoke artisan drink.
            </p>

            {/* Prepended suggestions */}
            <div className="flex flex-wrap gap-2 py-0.5">
              {[
                "Highly quiet corner with high-speed fiber wi-fi & oat latte.",
                "Gourmet direct-trade espresso near Presidio trees.",
                "Late hours study pod with strong cold press options."
              ].map((preset, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setAiPrompt(preset);
                    submitAiConciergeQuery(preset);
                  }}
                  className={`text-[10px] text-left py-1.5 px-3 rounded-lg border transition-colors ${
                    aiPrompt === preset 
                      ? 'bg-[#D4AF37]/20 border-[#D4AF37] text-[#D4AF37]' 
                      : 'bg-[#140D0B] border-[#F5F5DC]/10 text-[#F5F5DC]/80 hover:bg-[#1B1212]'
                  }`}
                >
                  "{preset}"
                </button>
              ))}
            </div>

            {/* Query Form */}
            <div className="flex gap-2">
              <input 
                type="text"
                placeholder="e.g. A gorgeous garden patio with quiet jazz and specialty pour over..."
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && submitAiConciergeQuery()}
                className="flex-1 bg-[#140D0B] text-[#F5F5DC] placeholder-[#F5F5DC]/30 font-mono text-xs rounded-xl py-3 px-4 outline-none border border-[#F5F5DC]/10 focus:border-[#D4AF37]/50 focus:ring-1 focus:ring-[#D4AF37]/30 transition-all"
              />
              <button
                onClick={() => submitAiConciergeQuery()}
                disabled={isAiLoading || !aiPrompt.trim()}
                className="bg-[#D4AF37] hover:bg-[#D4AF37]/90 disabled:bg-[#1B1212]/40 disabled:text-[#F5F5DC]/30 text-[#1B1212] p-3 rounded-xl border border-[#D4AF37]/20 cursor-pointer flex items-center justify-center transition-all disabled:cursor-not-allowed shrink-0 font-bold"
              >
                {isAiLoading ? (
                  <div className="w-5 h-5 border-2 border-[#1B1212] border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </button>
            </div>

            {/* AI Response Output Block */}
            {aiRecResult && (
              <div className="bg-[#140D0B]/80 rounded-xl p-4 border border-[#D4AF37]/30 text-left relative transition-all animate-fade-in">
                <div className="flex items-center justify-between border-b border-[#F5F5DC]/10 pb-2 mb-3">
                  <div className="flex items-center gap-1.5 text-xs text-[#D4AF37] font-mono">
                    <Sparkles className="w-3 h-3 text-[#D4AF37]" />
                    <span>Gemini Rec Recommendation</span>
                  </div>
                  <button 
                    onClick={() => { setAiRecResult(''); setAiPrompt(''); }}
                    className="text-[#F5F5DC]/60 hover:text-[#D4AF37] text-[10px] font-mono hover:underline"
                  >
                    Clear Match
                  </button>
                </div>
                
                {/* Format server markdown block simply */}
                <div className="text-xs text-[#F5F5DC] leading-relaxed space-y-2 prose-invert">
                  {aiRecResult.split('\n').map((line, lidx) => {
                    if (line.startsWith('###')) {
                      return <h4 key={lidx} className="text-sm font-serif font-bold text-[#D4AF37] mt-2">{line.replace('###', '')}</h4>;
                    }
                    if (line.startsWith('**') || line.startsWith('1.') || line.startsWith('2.') || line.startsWith('3.')) {
                      return (
                        <p key={lidx} className="font-mono text-[11px] text-[#F5F5DC] pl-1">
                          {line.split('**').map((tok, tidx) => tidx % 2 === 1 ? <strong key={tidx} className="text-[#D4AF37] font-serif font-black">{tok}</strong> : tok)}
                        </p>
                      );
                    }
                    return <p key={lidx}>{line}</p>;
                  })}
                </div>

                <div className="text-[10px] text-[#F5F5DC]/40 font-mono mt-3 text-right">
                  Optimized based on real-time sensory matches & local workspace parameters.
                </div>
              </div>
            )}
          </div>

        </section>

        {/* RIGHT COLUMN: DISCOVERY LIST & FILTER SYSTEM (SPAN 5) */}
        <section className="lg:col-span-5 flex flex-col gap-6">

          {/* AMBIENT COGNITIVE FILTERS PANEL */}
          <div className="bg-[#1B1212]/40 rounded-2xl border border-[#F5F5DC]/10 p-5 luxury-glow flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h3 className="font-serif font-black text-lg text-[#F5F5DC] flex items-center gap-2">
                <Sliders className="w-4 h-4 text-[#D4AF37]" />
                <span>Sensory Discovery Rails</span>
              </h3>
              {(filterWorkFriendly || filterOpenNow || filterMinWifi !== 'any' || showFavoritesOnly) && (
                <button 
                  onClick={() => {
                    setFilterWorkFriendly(false);
                    setFilterOpenNow(false);
                    setFilterMinWifi('any');
                    setShowFavoritesOnly(false);
                  }}
                  className="text-xs text-[#D4AF37] hover:underline font-mono"
                >
                  Reset active
                </button>
              )}
            </div>

            {/* Quick Filter Sliders Grid */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              
              <button 
                onClick={() => setFilterWorkFriendly(!filterWorkFriendly)}
                className={`py-2 px-3 rounded-xl border flex items-center gap-2 transition-all cursor-pointer ${
                  filterWorkFriendly 
                    ? 'bg-[#D4AF37] text-[#1B1212] border-[#D4AF37] shadow-md font-bold' 
                    : 'bg-[#140D0B] border-[#F5F5DC]/10 text-[#F5F5DC] hover:bg-[#F5F5DC]/10'
                }`}
              >
                <Laptop className="w-3.5 h-3.5" />
                <span className="font-medium text-left">Work Friendly Only</span>
              </button>

              <button 
                onClick={() => setFilterOpenNow(!filterOpenNow)}
                className={`py-2 px-3 rounded-xl border flex items-center gap-2 transition-all cursor-pointer ${
                  filterOpenNow 
                    ? 'bg-[#D4AF37] text-[#1B1212] border-[#D4AF37] shadow-md font-bold' 
                    : 'bg-[#140D0B] border-[#F5F5DC]/10 text-[#F5F5DC] hover:bg-[#F5F5DC]/10'
                }`}
              >
                <Clock className="w-3.5 h-3.5 animate-pulse" />
                <span className="font-medium text-left">Live Open Now</span>
              </button>

              {/* Favorites trigger Toggle */}
              <button 
                onClick={() => setShowFavoritesOnly(!showFavoritesOnly)}
                className={`py-2 px-3 rounded-xl border flex items-center gap-2 transition-all cursor-pointer ${
                  showFavoritesOnly 
                    ? 'bg-rose-900 text-rose-100 border-rose-900 shadow-md font-bold' 
                    : 'bg-[#140D0B] border-[#F5F5DC]/10 text-rose-455 hover:bg-[#F5F5DC]/10'
                }`}
              >
                <Heart className={`w-3.5 h-3.5 ${showFavoritesOnly ? 'fill-rose-500 stroke-none' : 'text-rose-500'}`} />
                <span className="font-medium text-left">My Loved ({favorites.length})</span>
              </button>

              {/* Direct Search Bar */}
              <div className="relative">
                <input 
                  type="text" 
                  placeholder="Keyword search..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full py-2 pl-3 pr-3 rounded-xl border border-[#F5F5DC]/10 text-xs bg-[#140D0B] outline-none text-[#F5F5DC] focus:border-[#D4AF37] focus:ring-1 focus:ring-[#D4AF37]/30 transition-all placeholder-[#F5F5DC]/30"
                />
              </div>

            </div>

            {/* Wifi Filter Options Row */}
            <div className="border-t border-[#F5F5DC]/10 pt-3 flex items-center justify-between text-xs">
              <span className="font-mono text-[11px] text-[#F5F5DC]/50 uppercase">Min Wi-Fi Rating</span>
              <div className="flex gap-1.5 bg-[#140D0B] p-0.5 rounded-lg border border-[#F5F5DC]/10">
                {(['any', 'good', 'excellent'] as const).map((level) => (
                  <button
                    key={level}
                    onClick={() => setFilterMinWifi(level)}
                    className={`py-1 px-2.5 rounded-md font-mono text-[10px] capitalize transition-all cursor-pointer ${
                      filterMinWifi === level 
                        ? 'bg-[#D4AF37] text-[#1B1212] shadow-sm font-semibold' 
                        : 'text-[#F5F5DC]/60 hover:text-[#F5F5DC]'
                    }`}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* CAFE DISCOVERY CATALOG LIST */}
          <div className="bg-[#1B1212]/40 rounded-2xl border border-[#F5F5DC]/10 p-5 luxury-glow flex-1 flex flex-col min-h-[300px]">
            <h3 className="font-serif font-black text-base text-[#F5F5DC] mb-4 flex items-center justify-between">
              <span>Gourmet Cafe Catalog ({filteredCafes.length})</span>
              <span className="text-xs text-[#D4AF37] font-mono font-normal">Sorted by Rating</span>
            </h3>

            {filteredCafes.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-8 text-[#F5F5DC]/50 rounded-xl border border-dashed border-[#F5F5DC]/15">
                <Coffee className="w-10 h-10 stroke-[1.2] opacity-50 mb-3 animate-bounce" style={{ animationDuration: '3s' }} />
                <p className="text-sm font-serif italic">No matching cafes found near Aura District.</p>
                <p className="text-[11px] font-mono mt-1">Try relaxing your work filters or clearing searches.</p>
              </div>
            ) : (
              <div className="space-y-4 overflow-y-auto max-h-[580px] pr-1.5 scrollbar">
                {filteredCafes.sort((a,b) => b.rating - a.rating).map((cafe) => {
                  const isSelected = cafe.id === selectedCafeId;
                  const isFav = favorites.includes(cafe.id);
                  const isCurrentlyOpen = getLiveStatus(cafe).isOpen;
                  const distance = calculateDistance(userLat, userLng, cafe.lat, cafe.lng);

                  return (
                    <div
                      key={cafe.id}
                      onClick={() => setSelectedCafeId(cafe.id)}
                      className={`group p-4 rounded-xl border transition-all cursor-pointer text-left relative ${
                        isSelected 
                          ? 'bg-[#1B1212] text-[#F5F5DC] border-[#D4AF37] shadow-md scale-[1.01]' 
                          : 'bg-[#140D0B] hover:bg-[#1B1212] border-[#F5F5DC]/10 hover:border-[#D4AF37]/30'
                      }`}
                    >
                      {/* Brand Label Accent bar color */}
                      <div 
                        className="absolute left-0 top-0 bottom-0 w-1.5 rounded-l-xl transition-all" 
                        style={{ backgroundColor: cafe.accentColor }} 
                      />

                      <div className="pl-2.5">
                        
                        {/* Header details: Status and Rating stars & heart */}
                        <div className="flex justify-between items-start gap-2 mb-1.5">
                          <span className={`text-[9px] uppercase tracking-wider font-mono font-semibold ${
                            isSelected 
                              ? (isCurrentlyOpen ? 'text-emerald-300' : 'text-amber-500') 
                              : (isCurrentlyOpen ? 'text-emerald-400' : 'text-amber-550')
                          }`}>
                            {getLiveStatus(cafe).text}
                          </span>

                          <div className="flex items-center gap-2">
                            <span className="flex items-center gap-0.5 text-xs text-amber-500 font-bold">
                              <Star className="w-3.5 h-3.5 fill-amber-550 stroke-none" />
                              <span>{cafe.rating}</span>
                            </span>
                            <button
                              onClick={(e) => handleToggleFavorite(cafe.id, e)}
                              className={`p-1.5 rounded-full cursor-pointer transition-all ${
                                isSelected 
                                  ? (isFav ? 'bg-[#D4AF37]/20 text-rose-455 hover:bg-rose-900/20' : 'bg-amber-900/40 text-[#D4AF37] hover:bg-[#F5F5DC]/10') 
                                  : (isFav ? 'bg-rose-950/40 text-rose-455 hover:bg-rose-900/30' : 'bg-[#140D0B] text-[#D4AF37] hover:bg-[#F5F5DC]/10 border border-[#F5F5DC]/10')
                              }`}
                            >
                              <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-rose-500 stroke-none' : ''}`} />
                            </button>
                          </div>
                        </div>

                        {/* Title block */}
                        <h4 className="font-serif font-black text-base tracking-wide group-hover:text-[#D4AF37] transition-colors leading-snug">
                          {cafe.name}
                        </h4>
                        <p className={`text-[11px] font-mono mt-0.5 truncate ${isSelected ? 'text-[#F5F5DC]/60' : 'text-[#F5F5DC]/50'}`}>
                          {cafe.address}
                        </p>

                        <p className={`text-xs mt-2 line-clamp-2 leading-relaxed ${isSelected ? 'text-[#F5F5DC]/80' : 'text-[#F5F5DC]/70'}`}>
                          {cafe.description}
                        </p>

                        {/* Workspace Metrics overview tags */}
                        {cafe.workFriendly && cafe.workspaceMetrics && (
                          <div className="flex flex-wrap items-center gap-3 mt-3.5 pt-2 border-t border-dashed border-[#F5F5DC]/10">
                            <span className="text-[10px] bg-[#D4AF37]/10 text-[#D4AF37] px-2 py-0.5 rounded font-mono font-semibold flex items-center gap-1">
                              <Wifi className="w-3 h-3 text-[#D4AF37]" />
                              <span>WiFi: {cafe.workspaceMetrics.wifiSpeed}</span>
                            </span>
                            <span className="text-[10px] bg-[#D4AF37]/10 text-[#D4AF37] px-2 py-0.5 rounded font-mono font-semibold flex items-center gap-1">
                              <Laptop className="w-3 h-3 text-[#D4AF37]" />
                              <span>Outlets: {cafe.workspaceMetrics.powerOutlets}</span>
                            </span>
                          </div>
                        )}

                        {/* Features chips footer */}
                        <div className="flex flex-wrap gap-1 mt-3">
                          {cafe.features.slice(0, 3).map((f) => (
                            <span 
                              key={f} 
                              className={`text-[9px] font-mono px-2 py-0.5 rounded-full ${
                                isSelected ? 'bg-amber-950/60 text-[#D4AF37] border border-amber-900/30' : 'bg-[#140D0B] text-[#D4AF37] border border-[#F5F5DC]/10'
                              }`}
                            >
                              {f}
                            </span>
                          ))}
                          {cafe.features.length > 3 && (
                            <span className={`text-[9.5px] font-mono self-center ${isSelected ? 'text-[#F5F5DC]/40' : 'text-[#F5F5DC]/50'}`}>
                              +{cafe.features.length - 3} more
                            </span>
                          )}
                        </div>

                        {/* Distance Footer */}
                        <div className="mt-3 text-[10px] font-mono flex items-center gap-1 justify-end text-right">
                          <MapPin className="w-3 h-3 text-[#D4AF37] animate-pulse" />
                          <span>{distance} miles away from you</span>
                        </div>

                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </section>
      </main>

      {/* FOCUS DRAWER: SELECTED CAFE IMMERSIVE COCKPIT */}
      <section className="bg-[#1B1212] text-[#F5F5DC] p-6 lg:p-8 border-t border-[#F5F5DC]/10 luxury-glow transition-all shrink-0 z-10 select-none">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* COCKPIT LEFT: SHOP HEADER DETAILS, IMAGES & FEEDBACK COCKPIT (SPAN 4) */}
          <div className="lg:col-span-4 space-y-6 text-left">
            
            <div className="relative rounded-2xl overflow-hidden group shadow-2xl border border-[#F5F5DC]/10">
              <img 
                src={currentCafe.image} 
                alt={currentCafe.name} 
                className="w-full h-52 object-cover object-center group-hover:scale-105 duration-700 transition-all opacity-85" 
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent flex flex-col justify-end p-4">
                <span 
                  className="self-start text-[10px] uppercase font-mono tracking-widest px-2.5 py-1 rounded mb-2 text-[#1B1212] font-bold"
                  style={{ backgroundColor: currentCafe.accentColor }}
                >
                  Featured Destination
                </span>
                <h2 className="text-2xl font-serif font-black tracking-wide text-[#F5F5DC] leading-tight">{currentCafe.name}</h2>
                <div className="flex items-center gap-1 text-[#F5F5DC]/75 text-xs font-mono mt-1">
                  <MapPin className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                  <p className="truncate">{currentCafe.address}</p>
                </div>
              </div>
            </div>
 
            {/* Workplace Scores Bento cockpit */}
            {currentCafe.workFriendly && currentCafe.workspaceMetrics ? (
              <div className="bg-[#140D0B] rounded-2xl p-5 border border-[#F5F5DC]/10 space-y-4">
                <div className="flex items-center justify-between border-b border-[#F5F5DC]/10 pb-2">
                  <div className="flex items-center gap-2">
                    <Laptop className="w-4 h-4 text-[#D4AF37]" />
                    <h4 className="text-xs uppercase tracking-wider text-[#D4AF37] font-mono font-semibold">Workspace Suitability</h4>
                  </div>
                  <div className="flex items-center gap-1 bg-[#D4AF37]/10 text-[#D4AF37] text-xs px-2 py-0.5 rounded font-mono border border-[#D4AF37]/20">
                    <Award className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>Score: {currentCafe.workspaceMetrics.workspaceRating}/5.0</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3.5 text-xs">
                  <div>
                    <span className="text-[10px] text-[#F5F5DC]/50 block uppercase tracking-wider font-mono">Wi-Fi Connection</span>
                    <span className="text-[#F5F5DC] font-serif font-bold text-sm block capitalize">{currentCafe.workspaceMetrics.wifiSpeed}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-[#F5F5DC]/50 block uppercase tracking-wider font-mono">Noise Level</span>
                    <span className="text-[#F5F5DC] font-serif font-bold text-sm block capitalize">{currentCafe.workspaceMetrics.noiseLevel}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-[#F5F5DC]/50 block uppercase tracking-wider font-mono">Power Outlets</span>
                    <span className="text-[#F5F5DC] font-serif font-bold text-sm block capitalize">{currentCafe.workspaceMetrics.powerOutlets}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-[#F5F5DC]/50 block uppercase tracking-wider font-mono">Seating Space</span>
                    <span className="text-[#F5F5DC] font-serif font-bold text-sm block capitalize">{currentCafe.workspaceMetrics.seatingCapacity}</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-[#140D0B] rounded-2xl p-5 border border-[#F5F5DC]/10 text-center space-y-2">
                <p className="text-xs italic text-[#D4AF37]">"A refuge to disconnect."</p>
                <p className="text-xs text-[#F5F5DC]/75 leading-relaxed">
                  This location explicitly prioritizes high-fidelity social conversations, silent meditation, or clay ceramics. Outlets are scarce and visual atmosphere is cozy-digital-free.
                </p>
              </div>
            )}

            {/* Boutique details bar */}
            <div className="space-y-2 font-mono text-xs text-[#F5F5DC]/50">
              <div className="flex justify-between py-1 border-b border-[#F5F5DC]/10">
                <span>Active hours:</span>
                <span className="text-[#F5F5DC]">{currentCafe.openingHours.days}, {currentCafe.openingHours.open} - {currentCafe.openingHours.close}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#F5F5DC]/10">
                <span>Distance context:</span>
                <span className="text-[#F5F5DC]">{calculateDistance(userLat, userLng, currentCafe.lat, currentCafe.lng)} miles away from user</span>
              </div>
            </div>

          </div>

                    {/* COCKPIT CENTER: HIGH END SENSORY TASTE PROFILE + SHOP MENU (SPAN 5) */}
          <div className="lg:col-span-5 space-y-6 text-left">
            
            {/* TASTE MATCHER CONFIG SECTION */}
            <div className="bg-[#140D0B] rounded-2xl p-5 border border-[#F5F5DC]/10 relative">
              
              <div className="flex items-center justify-between mb-3 border-b border-[#F5F5DC]/10 pb-2">
                <div className="flex items-center gap-1.5">
                  <SlidersHorizontal className="w-4 h-4 text-[#D4AF37]" />
                  <h4 className="text-xs uppercase tracking-wider text-[#D4AF37] font-mono font-semibold">AI Dynamic Taste Matcher</h4>
                </div>
                <span className="text-[10.5px] text-[#F5F5DC]/80 font-mono bg-[#1B1212] px-2 py-0.5 rounded border border-[#F5F5DC]/10">Gemini Scoring Engine</span>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs">
                {/* 1. Roast Selection */}
                <div>
                  <label className="text-[10px] text-[#F5F5DC]/45 uppercase tracking-wider font-mono font-bold block mb-1">Roast Profile</label>
                  <select 
                    value={tasteProfile.roastPreference}
                    onChange={(e) => setTasteProfile({ ...tasteProfile, roastPreference: e.target.value as any })}
                    className="w-full bg-[#1B1212] text-[#F5F5DC] text-xs py-2 px-2.5 rounded border border-[#F5F5DC]/10 outline-none focus:border-[#D4AF37] font-mono font-semibold cursor-pointer"
                  >
                    <option value="light">Light & Fruity</option>
                    <option value="medium">Medium & Nutty</option>
                    <option value="dark">Dark & Full-bodied</option>
                    <option value="any">Surprise Me</option>
                  </select>
                </div>

                {/* 2. Dairy Preferences */}
                <div>
                  <label className="text-[10px] text-[#F5F5DC]/45 uppercase tracking-wider font-mono font-bold block mb-1">Dairy / Alt Base</label>
                  <select 
                    value={tasteProfile.dairyPreference}
                    onChange={(e) => setTasteProfile({ ...tasteProfile, dairyPreference: e.target.value as any })}
                    className="w-full bg-[#1B1212] text-[#F5F5DC] text-xs py-2 px-2.5 rounded border border-[#F5F5DC]/10 outline-none focus:border-[#D4AF37] font-mono font-semibold cursor-pointer"
                  >
                    <option value="none">Pure Black (None)</option>
                    <option value="milk">Whole Milk</option>
                    <option value="oat">Artisan Oat milk</option>
                    <option value="almond">Almond milk</option>
                    <option value="coconut">Coconut nectar milk</option>
                  </select>
                </div>

                {/* 3. Strength slider */}
                <div>
                  <label className="text-[10px] text-[#F5F5DC]/45 uppercase tracking-wider font-mono font-semibold block mb-1">Extraction Level</label>
                  <div className="flex gap-1.5 bg-[#1B1212] p-1 rounded border border-[#F5F5DC]/10">
                    {(['mild', 'regular', 'bold'] as const).map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setTasteProfile({ ...tasteProfile, strength: s })}
                        className={`flex-1 text-[9.5px] py-1 px-1 rounded uppercase font-mono font-semibold transition-all cursor-pointer ${
                          tasteProfile.strength === s 
                            ? 'bg-[#D4AF37] text-[#1B1212] font-bold' 
                            : 'text-[#F5F5DC]/45 hover:text-[#D4AF37]'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 4. Sweetness slider */}
                <div>
                  <label className="text-[10px] text-[#F5F5DC]/45 uppercase tracking-wider font-mono font-bold block mb-1">Sweetness (1-5)</label>
                  <div className="flex items-center gap-2 mt-1">
                    <input 
                      type="range" min="1" max="5" 
                      value={tasteProfile.sweetness} 
                      onChange={(e) => setTasteProfile({ ...tasteProfile, sweetness: parseInt(e.target.value) })}
                      className="flex-1 h-1 bg-[#1B1212] accent-[#D4AF37] cursor-pointer rounded"
                    />
                    <span className="text-[#D4AF37] font-mono text-xs">{tasteProfile.sweetness}</span>
                  </div>
                </div>

              </div>

              {/* Flavor notes selection tag bundle */}
              <div className="mt-4">
                <label className="text-[10px] text-[#F5F5DC]/45 uppercase tracking-wider font-mono block mb-1.5">Acclaimed Flavor Accents</label>
                <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto pr-1">
                  {FLAVOR_OPTIONS.map((f) => {
                    const isSelected = tasteProfile.flavorNotes.includes(f);
                    return (
                      <button
                        key={f}
                        type="button"
                        onClick={() => toggleFlavorNote(f)}
                        className={`text-[9.5px] font-mono px-2 py-0.5 rounded cursor-pointer capitalize transition-all border ${
                          isSelected 
                            ? 'bg-[#D4AF37]/20 border-[#D4AF37] text-[#D4AF37] font-semibold' 
                            : 'bg-[#1B1212] border-[#F5F5DC]/10 text-[#F5F5DC]/60 hover:text-[#D4AF37] hover:border-[#D4AF37]'
                        }`}
                      >
                        {f}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Action Button */}
              <div className="mt-4 pt-3 border-t border-[#F5F5DC]/10 flex justify-between items-center gap-3">
                <p className="text-[10px] text-[#F5F5DC]/40 font-mono leading-tight">
                  Evaluates bean variety, extraction metrics, and custom syrups.
                </p>
                <button
                  type="button"
                  onClick={runTasteMatch}
                  disabled={isMatchingLoading}
                  className="bg-[#D4AF37] hover:bg-[#D4AF37]/90 disabled:bg-[#1B1212]/40 text-[#1B1212] py-2 px-4 rounded-xl text-xs font-mono font-bold hover:scale-[1.02] active:scale-95 transition-all text-right cursor-pointer flex items-center gap-1.5"
                >
                  {isMatchingLoading ? (
                    <div className="w-3.5 h-3.5 border-2 border-[#1B1212] border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5 text-[#1B1212]" />
                  )}
                  <span>Calculate Taste Fit</span>
                </button>
              </div>

            </div>

            {/* DRINK MENU CORE */}
            <div className="space-y-4">
              <h4 className="text-xs uppercase tracking-wider text-[#F5F5DC]/55 font-mono font-bold border-b border-[#F5F5DC]/10 pb-2 flex items-center justify-between">
                <span>The Beverage & Pastry Collection ({currentCafe.menu.length})</span>
                <span className="text-[10.5px] font-serif tracking-normal text-[#D4AF37] italic font-semibold">Specialty Prepared</span>
              </h4>

              <div className="space-y-3">
                {currentCafe.menu.map((item) => {
                  const matchResult = matchingScores[item.id];
                  
                  return (
                    <div 
                      key={item.id}
                      className="bg-[#140D0B] rounded-xl p-3.5 border border-[#F5F5DC]/10 flex items-start gap-3 justify-between"
                    >
                      <div className="flex-1 space-y-1.5 pr-2">
                        {/* Name & price */}
                        <div className="flex justify-between items-baseline gap-2">
                          <h5 className="font-serif font-black text-[#F5F5DC]/90 tracking-wide">{item.name}</h5>
                          <span className="text-[#D4AF37] font-mono text-xs font-bold shrink-0">${item.price.toFixed(2)}</span>
                        </div>
                        <p className="text-xs text-[#F5F5DC]/55 leading-relaxed select-text">{item.description}</p>

                        {/* Rendering dynamic Taste Match metrics generated by AI */}
                        {matchResult && (
                          <div className="bg-[#D4AF37]/10 p-2.5 rounded-lg border border-[#D4AF37]/20 text-[11px] space-y-1 text-left animate-fade-in">
                            <div className="flex items-center gap-1.5 text-[#D4AF37] font-mono font-bold">
                              <Star className="w-3.5 h-3.5 fill-[#D4AF37] stroke-none animate-pulse" />
                              <span>{matchResult.matchScore}% Sensory Compatibility</span>
                            </div>
                            <p className="text-[#F5F5DC]/80 italic">"{matchResult.reason}"</p>
                          </div>
                        )}
                      </div>

                      {/* Small thumbnail if present */}
                      <img 
                        src={item.image} 
                        alt={item.name} 
                        className="w-14 h-14 object-cover rounded-lg border border-[#F5F5DC]/10 shrink-0 opacity-80" 
                      />
                    </div>
                  );
                })}
              </div>

            </div>

          </div>

          {/* COCKPIT RIGHT: REVIEWS ENGINE TIMELINE & ADDS FEEDBACK (SPAN 3) */}
          <div className="lg:col-span-3 space-y-6 text-left">
            
            {/* WRITE REVIEWS BOX */}
            <div className="bg-[#140D0B] rounded-2xl p-5 border border-[#F5F5DC]/10 flex flex-col gap-3.5">
              <h4 className="text-xs uppercase tracking-wider text-[#D4AF37] font-mono font-semibold border-b border-[#F5F5DC]/10 pb-2">
                Log Workspace Review
              </h4>

              {reviewSuccessMsg && (
                <div className="bg-emerald-950/40 border border-emerald-500/20 text-emerald-300 text-xs py-2 px-3 rounded-lg text-center font-mono">
                  {reviewSuccessMsg}
                </div>
              )}

              <form onSubmit={handlePostReview} className="space-y-3.5">
                <div>
                  <label className="text-[10px] text-[#F5F5DC]/45 uppercase tracking-wider font-mono font-bold block mb-1">Your Nickname</label>
                  <input 
                    type="text" 
                    required
                    placeholder="e.g. CodeBrewMaster" 
                    value={newReviewAuthor}
                    onChange={(e) => setNewReviewAuthor(e.target.value)}
                    className="w-full bg-[#1B1212] text-[#F5F5DC] text-xs rounded border border-[#F5F5DC]/10 py-2 px-2.5 outline-none focus:border-[#D4AF37] font-mono"
                  />
                </div>

                <div>
                  <label className="text-[10px] text-[#F5F5DC]/45 uppercase tracking-wider font-mono font-bold block mb-1">Atmosphere Star Count</label>
                  <div className="flex gap-1 bg-[#1B1212] p-1.5 rounded border border-[#F5F5DC]/10 inline-flex">
                    {[1,2,3,4,5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setNewReviewRating(star)}
                        className="p-0.5 cursor-pointer transition-transform duration-100 active:scale-95"
                      >
                        <Star className={`w-4 h-4 ${newReviewRating >= star ? 'fill-[#D4AF37] stroke-none' : 'text-[#F5F5DC]/30'}`} />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-[10px] text-[#F5F5DC]/45 uppercase tracking-wider font-mono font-bold block mb-1">Atmosphere & Brew Review</label>
                  <textarea 
                    required
                    rows={3}
                    placeholder="Describe seating density, outlets, and bean temperature..." 
                    value={newReviewComment}
                    onChange={(e) => setNewReviewComment(e.target.value)}
                    className="w-full bg-[#1B1212] text-[#F5F5DC] text-xs rounded border border-[#F5F5DC]/10 py-2 px-2.5 outline-none focus:border-[#D4AF37] placeholder-[#F5F5DC]/30 resize-none font-mono"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmittingReview || !newReviewAuthor.trim() || !newReviewComment.trim()}
                  className="w-full bg-[#D4AF37] hover:bg-[#D4AF37]/90 disabled:bg-[#1B1212]/40 text-[#1B1212] py-2 rounded-xl text-xs font-mono font-bold hover:scale-[1.01] active:scale-95 transition-all text-center cursor-pointer disabled:cursor-not-allowed"
                >
                  {isSubmittingReview ? "Saving review..." : "Publish Review"}
                </button>
              </form>
            </div>

            {/* TIMELINE LIST */}
            <div className="space-y-4">
              <h4 className="text-xs uppercase tracking-wider text-[#F5F5DC]/55 font-mono font-bold border-b border-[#F5F5DC]/10 pb-2">
                Atmosphere Logs ({currentCafe.reviews.length})
              </h4>

              <div className="space-y-3.5 max-h-72 overflow-y-auto pr-1.5 scrollbar">
                {currentCafe.reviews.map((rev) => (
                  <div 
                    key={rev.id} 
                    className="bg-[#140D0B] rounded-xl p-3 border border-[#F5F5DC]/10 space-y-2 relative"
                  >
                    <div className="flex items-center gap-2 justify-between">
                      <div className="flex items-center gap-1.5">
                        <img 
                          src={rev.userAvatar} 
                          alt={rev.userName} 
                          className="w-5 h-5 rounded-full object-cover border border-[#F5F5DC]/10" 
                        />
                        <span className="font-serif font-black text-xs text-[#D4AF37]">{rev.userName}</span>
                      </div>
                      <div className="flex items-center gap-0.5">
                        <Star className="w-3.5 h-3.5 fill-[#D4AF37] stroke-none" />
                        <span className="text-[10px] text-[#F5F5DC] font-mono">{rev.rating}</span>
                      </div>
                    </div>

                    <p className="text-xs text-[#F5F5DC]/70 leading-relaxed select-text">{rev.comment}</p>
                    <div className="text-[9px] text-[#F5F5DC]/40 font-mono text-right scale-95 origin-right">
                      {formatDate(rev.createdAt)}
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>

        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#140D0B] text-[#F5F5DC]/40 text-xs py-10 border-t border-[#F5F5DC]/10 text-center shrink-0">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4 font-mono">
          <p>© 2026 CafeSpot Atelier Inc. Handcrafted single origin spaces.</p>
          <div className="flex items-center gap-4 text-[11px]">
            <span className="cursor-pointer hover:text-[#D4AF37]">Presidio Reserve Hub</span>
            <span>•</span>
            <span className="cursor-pointer hover:text-[#D4AF37]">Atelier Protocols</span>
            <span>•</span>
            <span className="cursor-pointer hover:text-[#D4AF37]" onClick={() => {
              // Quick reset
              setCafes(INITIAL_CAFES);
              setSelectedCafeId('velvet-brew');
              setMatchingScores({});
            }}>Core Reset</span>
          </div>
        </div>
      </footer>

    </div>
  );
}

