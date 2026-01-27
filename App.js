import React, { useState, useEffect, useCallback } from "react";
import {
  Play,
  Search,
  Info,
  TrendingUp,
  Film,
  Tv,
  X,
  Star,
  Menu,
  ChevronRight,
  Zap,
  Globe,
  Database,
  Sparkles,
  Bot,
  Send,
  ArrowRight,
} from "lucide-react";

// --- CONFIGURATION ---
const API_KEY = "626b65925f9533885a27c3dbbe9ed268";
const TMDB_BASE = "https://api.themoviedb.org/3";
const IMG_PATH = "https://image.tmdb.org/t/p/w500";
const HERO_PATH = "https://image.tmdb.org/t/p/original";
const VIDKING_BASE = "https://www.vidking.net/embed";

// Gemini API Key (Get one at https://aistudio.google.com/app/apikey)
const GEMINI_API_KEY = "";

// Premium Theme Colors
const BRAND_GOLD = "#e1b12c";
const BG_DARK = "#0a0a0a";

const App = () => {
  // --- STATE MANAGEMENT ---
  const [heroMovie, setHeroMovie] = useState(null);
  const [trending, setTrending] = useState([]);
  const [movies, setMovies] = useState([]);
  const [series, setSeries] = useState([]);
  const [anime, setAnime] = useState([]);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [view, setView] = useState("home"); // 'home', 'search', 'movies', 'series', 'anime'

  const [selectedMedia, setSelectedMedia] = useState(null);
  const [isWatching, setIsWatching] = useState(false);
  const [season, setSeason] = useState(1);
  const [episode, setEpisode] = useState(1);

  const [loading, setLoading] = useState(true);
  const [scrolled, setScrolled] = useState(false);

  // AI State
  const [showAiModal, setShowAiModal] = useState(false);
  const [aiMode, setAiMode] = useState("chat"); // 'chat' or 'insight'
  const [aiInput, setAiInput] = useState("");
  const [aiResponse, setAiResponse] = useState("");
  const [isAiLoading, setIsAiLoading] = useState(false);

  // --- EFFECTS & HELPERS ---

  // Handle Navbar Scroll Effect
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Generic Data Fetcher
  const fetchData = useCallback(async (endpoint, params = "") => {
    try {
      const res = await fetch(
        `${TMDB_BASE}${endpoint}?api_key=${API_KEY}&language=en-US${params}`
      );
      const data = await res.json();
      return data.results || [];
    } catch (err) {
      console.error("Data Load Error:", err);
      return [];
    }
  }, []);

  // Initial Data Load
  useEffect(() => {
    const init = async () => {
      setLoading(true);
      const [trends, popMovies, topSeries, topAnime] = await Promise.all([
        fetchData("/trending/all/week"),
        fetchData("/movie/popular"),
        fetchData("/tv/top_rated"),
        fetchData(
          "/discover/tv",
          "&with_genres=16&with_original_language=ja&sort_by=popularity.desc"
        ),
      ]);

      setTrending(trends);
      setMovies(popMovies);
      setSeries(topSeries);
      setAnime(topAnime);

      if (trends.length > 0) {
        setHeroMovie(trends[Math.floor(Math.random() * 5)]);
      }
      setLoading(false);
    };
    init();
  }, [fetchData]);

  // Live Search Logic
  useEffect(() => {
    if (searchQuery.length > 2) {
      const timer = setTimeout(async () => {
        const results = await fetchData(
          "/search/multi",
          `&query=${encodeURIComponent(searchQuery)}`
        );
        setSearchResults(results);
        setView("search");
      }, 500);
      return () => clearTimeout(timer);
    } else if (!searchQuery && view === "search") {
      setView("home");
    }
  }, [searchQuery, fetchData, view]);

  // --- AI INTEGRATION ---
  const callGemini = async (prompt) => {
    if (!GEMINI_API_KEY) {
      setAiResponse(
        "AI features require a generic API Key. Please add your key to the code configuration."
      );
      return;
    }

    setIsAiLoading(true);
    setAiResponse("");

    try {
      const payload = { contents: [{ parts: [{ text: prompt }] }] };
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${GEMINI_API_KEY}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const data = await response.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      setAiResponse(text || "Sorry, I couldn't generate a response.");
    } catch (error) {
      setAiResponse("Connection error. Please try again later.");
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleAiChat = (e) => {
    e.preventDefault();
    if (!aiInput.trim()) return;
    callGemini(
      `Act as a movie expert. User asks: "${aiInput}". Recommend 5 titles with a 1-sentence reason for each.`
    );
    setAiInput("");
  };

  const openAiInsight = (media) => {
    setAiMode("insight");
    setShowAiModal(true);
    const type = media.media_type === "tv" ? "TV Show" : "Movie";
    callGemini(
      `Analyze the ${type} "${
        media.title || media.name
      }". Give a 3-word "Vibe Check", 1 reason to watch, and 1 fun fact.`
    );
  };

  // --- PLAYER LOGIC ---
  const getEmbedUrl = () => {
    if (!selectedMedia) return "";
    const id = selectedMedia.id;
    const isTV =
      selectedMedia.media_type === "tv" || selectedMedia.first_air_date;
    const path = isTV ? `tv/${id}/${season}/${episode}` : `movie/${id}`;
    const color = BRAND_GOLD.replace("#", "");
    return `${VIDKING_BASE}/${path}?color=${color}&autoPlay=true&nextEpisode=true&episodeSelector=true`;
  };

  const openMedia = (item) => {
    setSelectedMedia(item);
    setIsWatching(false);
    setSeason(1);
    setEpisode(1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // --- COMPONENTS ---
  const PosterCard = ({ item, landscape = false }) => (
    <div
      onClick={() => openMedia(item)}
      className={`group relative flex-none cursor-pointer transition-all duration-300 hover:z-20 ${
        landscape ? "w-64 sm:w-80" : "w-36 sm:w-48"
      }`}
    >
      <div
        className={`overflow-hidden rounded-lg bg-gray-900 shadow-xl relative ${
          landscape ? "aspect-video" : "aspect-[2/3]"
        }`}
      >
        <img
          src={
            landscape
              ? item.backdrop_path
                ? `${IMG_PATH}${item.backdrop_path}`
                : "https://via.placeholder.com/500x280"
              : item.poster_path
              ? `${IMG_PATH}${item.poster_path}`
              : "https://via.placeholder.com/300x450"
          }
          className="w-full h-full object-cover opacity-90 group-hover:opacity-100 group-hover:scale-105 transition-all duration-500"
          alt={item.title}
          loading="lazy"
        />
        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-[2px]">
          <div className="bg-[#e1b12c] text-black rounded-full p-3 transform scale-50 group-hover:scale-100 transition-transform duration-300 shadow-lg shadow-[#e1b12c]/40">
            <Play fill="black" size={20} />
          </div>
        </div>
        <div className="absolute top-2 right-2 bg-black/80 backdrop-blur border border-[#e1b12c]/30 px-2 py-1 rounded text-[10px] font-bold text-[#e1b12c] flex items-center gap-1">
          <Star size={10} fill="#e1b12c" />
          {item.vote_average?.toFixed(1)}
        </div>
      </div>
      <div className="mt-2.5 px-1">
        <h3 className="text-sm font-bold text-gray-200 truncate group-hover:text-[#e1b12c] transition-colors">
          {item.title || item.name}
        </h3>
        <p className="text-[10px] text-gray-500 font-medium">
          {new Date(item.release_date || item.first_air_date).getFullYear() ||
            "N/A"}
        </p>
      </div>
    </div>
  );

  const Section = ({ title, items, landscape = false, targetView }) => (
    <section className="py-8 border-b border-white/5 last:border-0">
      <div className="px-6 md:px-12 mb-5 flex items-end justify-between">
        <h2 className="text-xl font-bold text-white tracking-wide flex items-center gap-2">
          {title === "Trending Now" && (
            <TrendingUp className="text-[#e1b12c]" size={20} />
          )}
          {title}
        </h2>
        {targetView && (
          <button
            onClick={() => {
              setView(targetView);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="flex items-center gap-1 text-xs font-bold text-[#e1b12c] hover:text-white transition-colors uppercase tracking-widest"
          >
            View All <ArrowRight size={14} />
          </button>
        )}
      </div>
      <div className="flex gap-4 overflow-x-auto px-6 md:px-12 pb-8 scrollbar-hide snap-x">
        {items.map((item) => (
          <PosterCard key={item.id} item={item} landscape={landscape} />
        ))}
      </div>
    </section>
  );

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-gray-100 font-sans selection:bg-[#e1b12c] selection:text-black">
      {/* GLOBAL STYLES (Hide Scrollbars) */}
      <style>{`
        ::-webkit-scrollbar { display: none; }
        body, html { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>

      {/* NAVBAR */}
      <nav
        className={`fixed top-0 w-full z-50 transition-all duration-500 ${
          scrolled
            ? "bg-black/95 backdrop-blur-md shadow-2xl py-3"
            : "bg-transparent py-6"
        }`}
      >
        <div className="max-w-[1920px] mx-auto px-6 md:px-12 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <div
              onClick={() => {
                setView("home");
                setSearchQuery("");
                setSelectedMedia(null);
              }}
              className="group cursor-pointer flex items-center gap-2"
            >
              <div className="w-8 h-8 bg-[#e1b12c] rounded flex items-center justify-center font-black text-black text-xl shadow-[0_0_15px_rgba(225,177,44,0.4)]">
                B
              </div>
              <div className="flex flex-col">
                <span className="text-lg font-black tracking-tight leading-none text-white">
                  BEN'S
                </span>
                <span className="text-[10px] font-bold tracking-[0.2em] text-[#e1b12c] leading-none">
                  COLLECTION
                </span>
              </div>
            </div>

            <button
              onClick={() => {
                setAiMode("chat");
                setShowAiModal(true);
              }}
              className="hidden lg:flex items-center gap-2 bg-gradient-to-r from-purple-900/50 to-blue-900/50 hover:from-purple-800 hover:to-blue-800 border border-purple-500/30 px-3 py-1.5 rounded-full transition-all group"
            >
              <Sparkles
                size={14}
                className="text-purple-300 group-hover:text-white"
              />
              <span className="text-xs font-bold text-purple-200 group-hover:text-white uppercase tracking-wider">
                Ask AI
              </span>
            </button>

            <div className="hidden md:flex items-center gap-6 text-sm font-medium text-gray-400 ml-4">
              {["Home", "Movies", "Series", "Anime"].map((item) => (
                <button
                  key={item}
                  onClick={() => {
                    setView(item.toLowerCase());
                    setSearchQuery("");
                  }}
                  className={`hover:text-white transition-colors ${
                    view === item.toLowerCase() ? "text-white" : ""
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div className="relative flex items-center transition-all duration-300 w-48 focus-within:w-64">
            <Search className="absolute left-3 text-gray-400 z-10" size={16} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Find movies..."
              className="w-full bg-white/10 hover:bg-white/15 focus:bg-black focus:border-[#e1b12c] border border-transparent rounded-full py-2 pl-10 pr-4 text-sm transition-all outline-none text-white placeholder-gray-500"
            />
          </div>
        </div>
      </nav>

      {/* AI MODAL */}
      {showAiModal && (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#121212] border border-white/10 w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-300">
            <div className="bg-[#1a1a1a] p-4 flex items-center justify-between border-b border-white/5">
              <div className="flex items-center gap-3">
                <div
                  className={`p-2 rounded-lg ${
                    aiMode === "insight"
                      ? "bg-[#e1b12c]/20"
                      : "bg-purple-500/20"
                  }`}
                >
                  {aiMode === "insight" ? (
                    <Bot className="text-[#e1b12c]" size={20} />
                  ) : (
                    <Sparkles className="text-purple-400" size={20} />
                  )}
                </div>
                <div>
                  <h3 className="font-bold text-white text-lg">
                    {aiMode === "insight" ? "Ben's Insight" : "AI Assistant"}
                  </h3>
                  <p className="text-[10px] text-gray-400 uppercase tracking-widest">
                    {aiMode === "insight"
                      ? "Trivia & Analysis"
                      : "Powered by Gemini"}
                  </p>
                </div>
              </div>
              <button onClick={() => setShowAiModal(false)}>
                <X size={20} className="text-gray-400 hover:text-white" />
              </button>
            </div>
            <div className="p-6 min-h-[200px] max-h-[60vh] overflow-y-auto">
              {isAiLoading ? (
                <div className="flex flex-col items-center justify-center py-8">
                  <Sparkles className="w-8 h-8 animate-spin text-[#e1b12c]" />
                  <p className="text-xs text-gray-500 mt-2">Thinking...</p>
                </div>
              ) : aiResponse ? (
                <div className="text-gray-200 text-sm whitespace-pre-wrap leading-relaxed">
                  {aiResponse}
                </div>
              ) : (
                <p className="text-center text-gray-500 text-sm py-8">
                  {aiMode === "chat"
                    ? "Ask me for recommendations!"
                    : "Select a movie to see insights."}
                </p>
              )}
            </div>
            {aiMode === "chat" && (
              <form
                onSubmit={handleAiChat}
                className="p-4 bg-[#0a0a0a] border-t border-white/5 flex gap-2"
              >
                <input
                  type="text"
                  value={aiInput}
                  onChange={(e) => setAiInput(e.target.value)}
                  placeholder="Type here..."
                  className="flex-1 bg-[#1a1a1a] border border-white/10 rounded-full px-4 py-2 text-sm text-white focus:outline-none focus:border-purple-500"
                />
                <button
                  type="submit"
                  disabled={!aiInput.trim() || isAiLoading}
                  className="bg-purple-600 text-white p-2 rounded-full"
                >
                  <Send size={16} />
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* HERO BANNER */}
      {view === "home" && !selectedMedia && heroMovie && (
        <div className="relative w-full h-[80vh] overflow-hidden">
          <div className="absolute inset-0 bg-black">
            <img
              src={`${HERO_PATH}${heroMovie.backdrop_path}`}
              className="w-full h-full object-cover opacity-80"
              alt="Hero"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a] via-[#0a0a0a]/40 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0a0a0a] via-[#0a0a0a]/60 to-transparent" />
          </div>
          <div className="absolute bottom-0 left-0 w-full p-6 md:p-12 pb-20 flex items-end">
            <div className="max-w-4xl space-y-6">
              <div className="flex items-center gap-3 animate-in fade-in slide-in-from-bottom-4 duration-700">
                <span className="bg-[#e1b12c] text-black text-[10px] font-black px-2 py-0.5 rounded uppercase tracking-wider">
                  Top Trending
                </span>
              </div>
              <h1 className="text-4xl md:text-7xl font-black text-white tracking-tight leading-none animate-in fade-in slide-in-from-bottom-6 duration-1000">
                {heroMovie.title || heroMovie.name}
              </h1>
              <p className="text-gray-300 text-sm md:text-lg max-w-xl line-clamp-3 animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-100 leading-relaxed">
                {heroMovie.overview}
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-4 animate-in fade-in slide-in-from-bottom-10 duration-1000 delay-200">
                <button
                  onClick={() => openMedia(heroMovie)}
                  className="bg-[#e1b12c] text-black px-8 py-3.5 rounded-lg font-bold flex items-center gap-2 hover:bg-white transition-colors"
                >
                  <Play fill="black" size={20} /> Start Watching
                </button>
                <button
                  onClick={() => openAiInsight(heroMovie)}
                  className="bg-white/10 backdrop-blur-md border border-white/10 text-white px-8 py-3.5 rounded-lg font-bold flex items-center gap-2 hover:bg-white/20 transition-colors"
                >
                  <Sparkles size={20} className="text-[#e1b12c]" /> AI Insight
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MAIN CONTENT AREA */}
      <main
        className={`relative z-10 ${
          selectedMedia ? "pt-24" : "-mt-16"
        } min-h-screen`}
      >
        {loading ? (
          <div className="h-96 flex flex-col items-center justify-center gap-4">
            <div className="w-12 h-12 border-4 border-[#e1b12c] border-t-transparent rounded-full animate-spin"></div>
            <p className="text-[#e1b12c] text-xs font-bold tracking-widest uppercase animate-pulse">
              Loading Library...
            </p>
          </div>
        ) : (
          <>
            {/* PLAYER / DETAILS OVERLAY */}
            {selectedMedia && (
              <div className="px-4 md:px-12 pb-20 animate-in fade-in zoom-in-95 duration-500">
                <div className="bg-[#121212] rounded-2xl overflow-hidden border border-white/5 shadow-2xl">
                  {isWatching ? (
                    <div className="flex flex-col bg-black">
                      <div className="relative w-full aspect-video bg-black">
                        <iframe
                          src={getEmbedUrl()}
                          className="absolute inset-0 w-full h-full"
                          allowFullScreen
                          frameBorder="0"
                        />
                      </div>
                      <div className="p-4 bg-[#1a1a1a] border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                          <button
                            onClick={() => setIsWatching(false)}
                            className="text-gray-400 hover:text-white text-xs font-bold flex items-center gap-1 uppercase tracking-wider"
                          >
                            <ChevronRight className="rotate-180" size={14} />{" "}
                            Back
                          </button>
                          <span className="text-gray-600">|</span>
                          <span className="text-white font-bold text-sm truncate max-w-[200px]">
                            {selectedMedia.title || selectedMedia.name}
                          </span>
                        </div>
                        {(selectedMedia.media_type === "tv" ||
                          selectedMedia.first_air_date) && (
                          <div className="flex items-center gap-4">
                            <div className="flex flex-col">
                              <label className="text-[9px] text-gray-500 font-bold uppercase mb-0.5">
                                Season
                              </label>
                              <input
                                type="number"
                                min="1"
                                value={season}
                                onChange={(e) => setSeason(e.target.value)}
                                className="bg-black border border-white/10 rounded px-2 py-1 text-xs text-white w-14 outline-none focus:border-[#e1b12c]"
                              />
                            </div>
                            <div className="flex flex-col">
                              <label className="text-[9px] text-gray-500 font-bold uppercase mb-0.5">
                                Episode
                              </label>
                              <input
                                type="number"
                                min="1"
                                value={episode}
                                onChange={(e) => setEpisode(e.target.value)}
                                className="bg-black border border-white/10 rounded px-2 py-1 text-xs text-white w-14 outline-none focus:border-[#e1b12c]"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="relative min-h-[500px]">
                      <div className="absolute inset-0">
                        <img
                          src={`${HERO_PATH}${selectedMedia.backdrop_path}`}
                          className="w-full h-full object-cover opacity-10 blur-sm"
                          alt=""
                        />
                        <div className="absolute inset-0 bg-gradient-to-r from-[#121212] via-[#121212]/90 to-transparent" />
                      </div>
                      <div className="relative z-10 p-8 md:p-12 flex flex-col md:flex-row gap-10">
                        <img
                          src={`${IMG_PATH}${selectedMedia.poster_path}`}
                          className="w-56 rounded-lg shadow-[0_0_40px_rgba(0,0,0,0.5)] border border-white/10 self-center md:self-start"
                          alt="Poster"
                        />
                        <div className="flex-1 space-y-6 pt-2">
                          <div>
                            <h2 className="text-3xl md:text-5xl font-black text-white mb-2">
                              {selectedMedia.title || selectedMedia.name}
                            </h2>
                            <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-gray-400 uppercase tracking-wider">
                              <span className="text-[#e1b12c] flex items-center gap-1">
                                <Star size={12} fill="#e1b12c" />{" "}
                                {selectedMedia.vote_average?.toFixed(1)} RATING
                              </span>
                              <span>
                                {new Date(
                                  selectedMedia.release_date ||
                                    selectedMedia.first_air_date
                                ).getFullYear()}
                              </span>
                            </div>
                          </div>
                          <p className="text-gray-300 text-lg leading-relaxed max-w-3xl font-light">
                            {selectedMedia.overview}
                          </p>
                          <div className="flex flex-wrap items-center gap-4 pt-6">
                            <button
                              onClick={() => setIsWatching(true)}
                              className="bg-[#e1b12c] hover:bg-white text-black px-10 py-4 rounded-lg font-bold text-lg flex items-center gap-3 transition-all hover:scale-105 shadow-xl shadow-[#e1b12c]/20"
                            >
                              <Play fill="black" size={24} /> Play Now
                            </button>
                            <button
                              onClick={() => openAiInsight(selectedMedia)}
                              className="bg-white/5 hover:bg-white/10 border border-white/10 text-white px-8 py-4 rounded-lg font-bold text-lg flex items-center gap-3 transition-colors group"
                            >
                              <Sparkles
                                size={20}
                                className="text-[#e1b12c] group-hover:animate-spin-slow"
                              />{" "}
                              AI Insight
                            </button>
                            <button
                              onClick={() => setSelectedMedia(null)}
                              className="px-6 py-4 rounded-lg font-medium text-gray-400 hover:text-white transition-colors"
                            >
                              Close
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* --- HOME VIEW --- */}
            {view === "home" && (
              <div className="pb-20 space-y-2">
                <Section title="Trending Now" items={trending} />
                <Section
                  title="Popular Movies"
                  items={movies}
                  landscape={true}
                  targetView="movies"
                />
                <Section
                  title="Top Rated Series"
                  items={series}
                  targetView="series"
                />
                <Section
                  title="Anime Collection"
                  items={anime}
                  targetView="anime"
                />
              </div>
            )}

            {/* --- GRID VIEWS --- */}
            {view !== "home" && (
              <div className="px-6 md:px-12 pb-20 pt-28 min-h-screen">
                <h2 className="text-2xl font-bold mb-8 flex items-center gap-3 text-white">
                  {view === "search" && (
                    <>
                      <Search className="text-[#e1b12c]" /> Results for "
                      {searchQuery}"
                    </>
                  )}
                  {view === "movies" && (
                    <>
                      <Film className="text-[#e1b12c]" /> Popular Movies
                    </>
                  )}
                  {view === "series" && (
                    <>
                      <Tv className="text-[#e1b12c]" /> Top Series
                    </>
                  )}
                  {view === "anime" && (
                    <>
                      <Zap className="text-[#e1b12c]" /> Anime Collection
                    </>
                  )}
                </h2>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6">
                  {view === "search" &&
                    searchResults.map(
                      (item) =>
                        item.poster_path && (
                          <PosterCard key={item.id} item={item} />
                        )
                    )}
                  {view === "movies" &&
                    movies.map((item) => (
                      <PosterCard key={item.id} item={item} />
                    ))}
                  {view === "series" &&
                    series.map((item) => (
                      <PosterCard key={item.id} item={item} />
                    ))}
                  {view === "anime" &&
                    anime.map((item) => (
                      <PosterCard key={item.id} item={item} />
                    ))}
                </div>

                {view === "search" && searchResults.length === 0 && (
                  <div className="text-gray-500 text-lg">No results found.</div>
                )}
              </div>
            )}
          </>
        )}
      </main>

      {/* FOOTER */}
      <footer className="bg-black py-16 border-t border-white/5 relative z-10">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <div className="flex items-center justify-center gap-2 mb-6 opacity-50 grayscale hover:grayscale-0 transition-all duration-500">
            <div className="w-6 h-6 bg-[#e1b12c] rounded flex items-center justify-center font-black text-black text-sm">
              B
            </div>
            <span className="text-xl font-black text-white">
              BEN'S <span className="text-[#e1b12c]">COLLECTION</span>
            </span>
          </div>
          <p className="text-gray-800 text-[10px] max-w-lg mx-auto leading-relaxed">
            This website utilizes the TMDB API for metadata and the VidKing
            Embed API for video playback. We do not host any files on our
            servers. All content is provided by non-affiliated third parties.
          </p>
          <p className="text-gray-800 text-[10px] mt-2">
            © 2026 Ben's Collection
          </p>
        </div>
      </footer>
    </div>
  );
};

export default App;
