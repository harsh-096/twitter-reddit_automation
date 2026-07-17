import React, { useState, useEffect } from "react";
import {
  Twitter,
  Sparkles,
  History,
  Settings,
  Clock,
  Send,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Trash2,
  Copy,
  ExternalLink,
  Key,
  RefreshCw,
  FileText,
  ChevronRight,
  HelpCircle,
  Info,
  Globe,
  Paperclip,
  Image,
  Video,
  Download,
  Plus
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { CredentialsStatus, HistoryItem } from "./types";

export default function App() {
  // Tabs: 'create' | 'credentials' | 'schedule' | 'history'
  const [activeTab, setActiveTab] = useState<"create" | "credentials" | "schedule" | "history">("create");

  // Core Editor States
  const [title, setTitle] = useState("How we optimized webhook delivery at app.sension.io 🚀");
  const [body, setBody] = useState(
    "We recently overhauled our event architecture. By moving to a distributed queue, we reduced our P99 latency for webhook delivery down to 45ms. Here is a look at how we structured the payload..."
  );
  const [subreddit, setSubreddit] = useState("SaaS");
  const [twitterEnabled, setTwitterEnabled] = useState(true);
  const [redditEnabled, setRedditEnabled] = useState(true);

  // AI States
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");

  // Publish / History States
  const [publishLoading, setPublishLoading] = useState(false);
  const [publishMessage, setPublishMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [historyList, setHistoryList] = useState<HistoryItem[]>([]);
  const [credentialsStatus, setCredentialsStatus] = useState<CredentialsStatus | null>(null);
  const [refreshingStatus, setRefreshingStatus] = useState(false);

  // Serverless / Static Hosting States
  const [localGeminiKey, setLocalGeminiKey] = useState(localStorage.getItem("sp_gemini_api_key") || "");
  const [isServerlessMode, setIsServerlessMode] = useState(false);
  const [showLaunchpad, setShowLaunchpad] = useState(false);
  const [twitterLaunched, setTwitterLaunched] = useState(false);
  const [redditLaunched, setRedditLaunched] = useState(false);

  // Custom User Credentials (stored in LocalStorage for easy testing without server restarts)
  const [customTwitter, setCustomTwitter] = useState({
    consumerKey: localStorage.getItem("sp_tw_consumer_key") || "",
    consumerSecret: localStorage.getItem("sp_tw_consumer_secret") || "",
    accessToken: localStorage.getItem("sp_tw_access_token") || "",
    accessSecret: localStorage.getItem("sp_tw_access_secret") || "",
  });

  const [customReddit, setCustomReddit] = useState({
    clientId: localStorage.getItem("sp_rd_client_id") || "",
    clientSecret: localStorage.getItem("sp_rd_client_secret") || "",
    username: localStorage.getItem("sp_rd_username") || "",
    password: localStorage.getItem("sp_rd_password") || "",
    userAgent: localStorage.getItem("sp_rd_user_agent") || "SproutoBot/1.0",
  });

  const [showCustomCreds, setShowCustomCreds] = useState(false);
  const [copiedText, setCopiedText] = useState<string | null>(null);

  // Crawling & Grounding States
  const [crawlUrl, setCrawlUrl] = useState("");
  const [crawlLoading, setCrawlLoading] = useState(false);
  const [crawlError, setCrawlError] = useState("");
  const [groundingContext, setGroundingContext] = useState("");

  // Attached media states
  interface AttachedFile {
    id: string;
    name: string;
    type: string;
    size: number;
    url: string;
  }
  const [attachedFiles, setAttachedFiles] = useState<AttachedFile[]>([]);

  // Fetch status and history on mount
  useEffect(() => {
    const init = async () => {
      await fetchCredentialsStatus();
      await fetchHistory();
    };
    init();
  }, []);

  const fetchCredentialsStatus = async () => {
    setRefreshingStatus(true);
    try {
      const res = await fetch("/api/credentials/status");
      if (res.ok) {
        const data = await res.json();
        setCredentialsStatus(data);
        setIsServerlessMode(false);
      } else {
        setIsServerlessMode(true);
      }
    } catch (err) {
      console.error("Failed to fetch credentials status, switching to Serverless Mode", err);
      setIsServerlessMode(true);
    } finally {
      setRefreshingStatus(false);
    }
  };

  const loadHistoryFromLocalStorage = () => {
    const local = localStorage.getItem("sp_history_list");
    if (local) {
      try {
        setHistoryList(JSON.parse(local));
      } catch (e) {
        setHistoryList([]);
      }
    } else {
      setHistoryList([]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const filesArray = Array.from(e.target.files) as File[];
      const newFiles = filesArray.map(file => ({
        id: Math.random().toString(36).substring(2, 9),
        name: file.name,
        type: file.type,
        size: file.size,
        url: URL.createObjectURL(file)
      }));
      setAttachedFiles(prev => [...prev, ...newFiles]);
    }
  };

  const removeAttachedFile = (id: string) => {
    setAttachedFiles(prev => {
      const target = prev.find(f => f.id === id);
      if (target) {
        URL.revokeObjectURL(target.url);
      }
      return prev.filter(f => f.id !== id);
    });
  };

  const fetchHistory = async () => {
    try {
      const res = await fetch("/api/history");
      if (res.ok) {
        const data = await res.json();
        setHistoryList(data);
        localStorage.setItem("sp_history_list", JSON.stringify(data));
      } else {
        loadHistoryFromLocalStorage();
      }
    } catch (err) {
      console.error("Failed to fetch history list, loading from localStorage", err);
      loadHistoryFromLocalStorage();
    }
  };

  const handleSaveGeminiKey = () => {
    localStorage.setItem("sp_gemini_api_key", localGeminiKey);
    setPublishMessage({ type: "success", text: "Gemini API key saved locally in your browser!" });
    setTimeout(() => setPublishMessage(null), 3000);
  };

  const handleClearGeminiKey = () => {
    setLocalGeminiKey("");
    localStorage.removeItem("sp_gemini_api_key");
    setPublishMessage({ type: "success", text: "Gemini API key cleared from browser storage." });
    setTimeout(() => setPublishMessage(null), 3000);
  };

  const handleSaveCustomCredentials = (platform: "twitter" | "reddit") => {
    if (platform === "twitter") {
      localStorage.setItem("sp_tw_consumer_key", customTwitter.consumerKey);
      localStorage.setItem("sp_tw_consumer_secret", customTwitter.consumerSecret);
      localStorage.setItem("sp_tw_access_token", customTwitter.accessToken);
      localStorage.setItem("sp_tw_access_secret", customTwitter.accessSecret);
    } else {
      localStorage.setItem("sp_rd_client_id", customReddit.clientId);
      localStorage.setItem("sp_rd_client_secret", customReddit.clientSecret);
      localStorage.setItem("sp_rd_username", customReddit.username);
      localStorage.setItem("sp_rd_password", customReddit.password);
      localStorage.setItem("sp_rd_user_agent", customReddit.userAgent);
    }
    setPublishMessage({ type: "success", text: `${platform === "twitter" ? "Twitter" : "Reddit"} custom credentials saved to browser session.` });
    setTimeout(() => setPublishMessage(null), 3000);
  };

  const handleClearCustomCredentials = (platform: "twitter" | "reddit") => {
    if (platform === "twitter") {
      setCustomTwitter({ consumerKey: "", consumerSecret: "", accessToken: "", accessSecret: "" });
      localStorage.removeItem("sp_tw_consumer_key");
      localStorage.removeItem("sp_tw_consumer_secret");
      localStorage.removeItem("sp_tw_access_token");
      localStorage.removeItem("sp_tw_access_secret");
    } else {
      setCustomReddit({ clientId: "", clientSecret: "", username: "", password: "", userAgent: "SproutoBot/1.0" });
      localStorage.removeItem("sp_rd_client_id");
      localStorage.removeItem("sp_rd_client_secret");
      localStorage.removeItem("sp_rd_username");
      localStorage.removeItem("sp_rd_password");
      localStorage.removeItem("sp_rd_user_agent");
    }
    setPublishMessage({ type: "success", text: `${platform === "twitter" ? "Twitter" : "Reddit"} custom credentials cleared.` });
    setTimeout(() => setPublishMessage(null), 3000);
  };

  const handleAiDraftClientSide = async (prompt: string, apiKey: string, context?: string) => {
    const systemInstruction = `You are a professional social media marketing assistant. Your job is to draft content for both Twitter (X) and Reddit based on a single topic or prompt, heavily grounded in any provided reference material (like documentation, changelogs, or articles).
You must output a strictly formatted JSON object with exactly three properties:
- "title": A catchy, attention-grabbing title suitable for a blog post or Reddit post. It should be concise and professional.
- "tweet": A short-form version of the content optimized for Twitter. It MUST be under 240 characters to leave room for formatting. It should use professional tone, custom emoji accents (at most 2), and include highly relevant hashtags if appropriate.
- "body": A long-form post written in standard Markdown, perfect for a Reddit post. It should be comprehensive, well-structured (using bullet points, bold sections, and short paragraphs), engaging, and professional.

Ensure your entire output is valid JSON matching this schema. Avoid any extra formatting outside the JSON codeblock. Do not include markdown code ticks around the JSON output, just plain valid JSON text.`;

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:generateContent?key=${apiKey}`;
    
    let textPrompt = `Draft a post for the following topic: ${prompt}`;
    if (context) {
      textPrompt += `\n\nReference Material/Context to ground the draft on:\n${context}`;
    }

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: textPrompt
          }]
        }],
        systemInstruction: {
          parts: [{
            text: systemInstruction
          }]
        },
        generationConfig: {
          responseMimeType: "application/json"
        }
      })
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.error?.message || `Gemini API error: ${response.statusText}`);
    }

    const resData = await response.json();
    const text = resData.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      throw new Error("Empty response received from Gemini API.");
    }

    return JSON.parse(text);
  };

  const handleAiDraft = async () => {
    if (!aiPrompt.trim()) return;
    setAiLoading(true);
    setAiError("");
    try {
      let data;
      const activeGeminiKey = localGeminiKey || localStorage.getItem("sp_gemini_api_key");
      
      if (isServerlessMode || activeGeminiKey) {
        if (!activeGeminiKey) {
          throw new Error("Gemini API key is not configured. Please go to the 'Credentials & API Setup' tab to enter your free key for static serverless mode.");
        }
        data = await handleAiDraftClientSide(aiPrompt, activeGeminiKey, groundingContext);
      } else {
        const res = await fetch("/api/ai/draft", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt: aiPrompt, groundingContext }),
        });
        
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || "Failed to generate AI draft");
        }
        data = await res.json();
      }

      setTitle(data.title || "");
      setBody(data.body || "");
      setAiPrompt("");
      setPublishMessage({ type: "success", text: "AI Draft successfully generated!" });
      setTimeout(() => setPublishMessage(null), 4000);
    } catch (err: any) {
      setAiError(err.message || "An error occurred while calling the Gemini API.");
    } finally {
      setAiLoading(false);
    }
  };

  const handleCrawlUrl = async () => {
    if (!crawlUrl.trim()) return;
    setCrawlLoading(true);
    setCrawlError("");
    try {
      if (isServerlessMode) {
        throw new Error("Direct web crawling is restricted in static browser mode due to CORS safety. However, you can paste your documentation or changelog text directly into the 'Grounding Context' field below!");
      }

      const res = await fetch("/api/crawl", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: crawlUrl }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Failed to crawl the URL");
      }

      const data = await res.json();
      setGroundingContext(data.text || "");
      setPublishMessage({ type: "success", text: "Successfully crawled and loaded document context! Gemini will now use this to ground your draft." });
      setTimeout(() => setPublishMessage(null), 5000);
    } catch (err: any) {
      setCrawlError(err.message || "An error occurred while crawling.");
    } finally {
      setCrawlLoading(false);
    }
  };

  const fileToBase64 = (fileUrl: string): Promise<string> => {
    return new Promise(async (resolve, reject) => {
      try {
        const response = await fetch(fileUrl);
        const blob = await response.blob();
        const reader = new FileReader();
        reader.onloadend = () => {
          resolve(reader.result as string);
        };
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      } catch (e) {
        reject(e);
      }
    });
  };

  const handlePublish = async () => {
    if (!title.trim() || !body.trim()) {
      setPublishMessage({ type: "error", text: "Please enter a title and content body." });
      return;
    }
    if (!twitterEnabled && !redditEnabled) {
      setPublishMessage({ type: "error", text: "Please enable at least one platform (Twitter or Reddit)." });
      return;
    }

    if (isServerlessMode) {
      // Show Quick-Post Launchpad directly
      setTwitterLaunched(false);
      setRedditLaunched(false);
      setShowLaunchpad(true);
      return;
    }

    setPublishLoading(true);
    setPublishMessage(null);

    try {
      // Convert attachments to base64 for server delivery
      const attachedMedia = await Promise.all(
        attachedFiles.map(async (file) => {
          try {
            const base64Data = await fileToBase64(file.url);
            return {
              name: file.name,
              type: file.type,
              base64: base64Data,
            };
          } catch (e) {
            console.error("Failed to convert file to base64:", file.name, e);
            return null;
          }
        })
      );

      const filteredMedia = attachedMedia.filter((m) => m !== null);

      const payload = {
        title,
        body,
        subreddit,
        twitterEnabled,
        redditEnabled,
        attachedMedia: filteredMedia,
        customTwitter: showCustomCreds && customTwitter.consumerKey ? customTwitter : undefined,
        customReddit: showCustomCreds && customReddit.clientId ? customReddit : undefined,
      };

      const res = await fetch("/api/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (data.success) {
        setPublishMessage({
          type: "success",
          text: "🎉 Cross-platform publication completed successfully!",
        });
      } else {
        const errors: string[] = [];
        if (twitterEnabled && !data.results?.twitter?.success) {
          errors.push(`Twitter: ${data.results?.twitter?.error || "Unknown error"}`);
        }
        if (redditEnabled && !data.results?.reddit?.success) {
          errors.push(`Reddit: ${data.results?.reddit?.error || "Unknown error"}`);
        }
        setPublishMessage({
          type: "error",
          text: `Publication failed. ${errors.join(" | ")}`,
        });
      }

      fetchHistory();
    } catch (err: any) {
      setPublishMessage({
        type: "error",
        text: err.message || "A network error occurred while publishing.",
      });
    } finally {
      setPublishLoading(false);
    }
  };

  const addLocalHistoryItem = (statusResults: any) => {
    const newItem: HistoryItem = {
      id: Date.now().toString(),
      timestamp: new Date().toISOString(),
      title,
      body,
      subreddit: subreddit || "SaaS",
      twitterEnabled,
      redditEnabled,
      results: statusResults,
    };

    const updatedHistory = [newItem, ...historyList];
    setHistoryList(updatedHistory);
    localStorage.setItem("sp_history_list", JSON.stringify(updatedHistory));
  };

  const handleMarkAsPublishedLocal = () => {
    const results = {
      twitter: {
        success: twitterEnabled ? twitterLaunched : false,
        link: twitterEnabled ? "https://twitter.com" : undefined,
        error: twitterEnabled && !twitterLaunched ? "Skipped manual click" : null
      },
      reddit: {
        success: redditEnabled ? redditLaunched : false,
        link: redditEnabled ? `https://www.reddit.com/r/${subreddit}/new/` : undefined,
        error: redditEnabled && !redditLaunched ? "Skipped manual click" : null
      }
    };

    addLocalHistoryItem(results);
    setShowLaunchpad(false);
    setPublishMessage({
      type: "success",
      text: "🎉 Draft logged to local published history successfully!"
    });
    setTimeout(() => setPublishMessage(null), 5000);
  };

  const handleDeleteHistory = async (id: string) => {
    const updatedHistory = historyList.filter((item) => item.id !== id);
    setHistoryList(updatedHistory);
    localStorage.setItem("sp_history_list", JSON.stringify(updatedHistory));

    if (!isServerlessMode) {
      try {
        await fetch(`/api/history/${id}`, { method: "DELETE" });
      } catch (err) {
        console.error("Failed to delete history item on server", err);
      }
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(label);
    setTimeout(() => setCopiedText(null), 2000);
  };

  // Pre-calculated tweet preview lengths
  const tweetTextLength = `${title}\n\n${body.substring(0, 197)}...`.length;
  const isTweetOverlimit = tweetTextLength > 280;

  // Determine configuration badges
  const isTwitterConfigured = credentialsStatus?.twitterConfigured || (customTwitter.consumerKey && customTwitter.accessToken);
  const isRedditConfigured = credentialsStatus?.redditConfigured || (customReddit.clientId && customReddit.username);

  return (
    <div className="min-h-screen bg-[#050505] text-[#d1d5db] font-sans antialiased pb-20 selection:bg-blue-500/20 flex flex-col">
      {/* Top Header */}
      <header className="border-b border-white/10 bg-[#050505]/80 backdrop-blur-md sticky top-0 z-40 px-4 md:px-8 py-4 glass-panel">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-600 text-white rounded-xl flex items-center justify-center border border-blue-500/30 glow-blue">
              <Sparkles className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <h1 className="text-xl md:text-2xl font-display font-semibold tracking-tight text-white">
                Sprouto <span className="text-blue-500 underline decoration-blue-500/30 underline-offset-4">Automation</span> Hub
              </h1>
              <p className="text-xs text-slate-500 mt-0.5 font-medium uppercase tracking-widest">
                Prepare, draft with AI, and publish updates to Twitter/X & Reddit simultaneously.
              </p>
            </div>
          </div>

          {/* Quick status indicators */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 bg-white/5 px-3 py-1.5 rounded-full border border-white/10 text-xs">
              <span className="font-medium text-slate-400">Twitter:</span>
              <span className="flex items-center gap-1.5">
                <span className={`w-2.5 h-2.5 rounded-full ${isTwitterConfigured ? "bg-green-500 glow-green" : "bg-amber-500 animate-pulse"}`} />
                <span className={isTwitterConfigured ? "text-green-400 font-semibold" : "text-amber-400 font-semibold"}>
                  {isTwitterConfigured ? "Configured" : "Unset"}
                </span>
              </span>
            </div>

            <div className="flex items-center gap-2 bg-white/5 px-3 py-1.5 rounded-full border border-white/10 text-xs">
              <span className="font-medium text-slate-400">Reddit:</span>
              <span className="flex items-center gap-1.5">
                <span className={`w-2.5 h-2.5 rounded-full ${isRedditConfigured ? "bg-green-500 glow-green" : "bg-amber-500 animate-pulse"}`} />
                <span className={isRedditConfigured ? "text-green-400 font-semibold" : "text-amber-400 font-semibold"}>
                  {isRedditConfigured ? "Configured" : "Unset"}
                </span>
              </span>
            </div>

            {/* Pulsing Active indicator */}
            <div className={`flex items-center gap-2 bg-white/5 border border-white/10 rounded-full px-3 py-1.5 text-xs font-semibold uppercase tracking-widest ${isServerlessMode ? "text-blue-400" : "text-green-400"}`}>
              <span className={`w-2 h-2 rounded-full ${isServerlessMode ? "bg-blue-500 glow-blue animate-pulse" : "bg-green-500 animate-pulse glow-green"}`}></span>
              <span>{isServerlessMode ? "Serverless Mode" : "Active Server"}</span>
            </div>

            <button
              onClick={fetchCredentialsStatus}
              disabled={refreshingStatus}
              className="p-2 hover:bg-white/10 rounded-lg transition-colors border border-transparent hover:border-white/10 text-slate-400 hover:text-white"
              title="Refresh Configuration Status"
            >
              <RefreshCw className={`w-4 h-4 ${refreshingStatus ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 md:px-8 mt-6 flex-1">
        {/* Navigation Tabs */}
        <div className="flex border-b border-white/10 mb-6 overflow-x-auto no-scrollbar scroll-smooth gap-1">
          <button
            onClick={() => setActiveTab("create")}
            className={`flex items-center gap-2 px-5 py-3 text-sm font-semibold border-b-2 transition-all cursor-pointer whitespace-nowrap min-h-[44px] ${
              activeTab === "create"
                ? "border-blue-500 text-blue-400 bg-blue-500/10 shadow-[0_0_15px_rgba(59,130,246,0.1)]"
                : "border-transparent text-slate-400 hover:text-white hover:bg-white/5"
            }`}
          >
            <Sparkles className="w-4 h-4" />
            Create & Preview
          </button>

          <button
            onClick={() => setActiveTab("credentials")}
            className={`flex items-center gap-2 px-5 py-3 text-sm font-semibold border-b-2 transition-all cursor-pointer whitespace-nowrap min-h-[44px] ${
              activeTab === "credentials"
                ? "border-blue-500 text-blue-400 bg-blue-500/10 shadow-[0_0_15px_rgba(59,130,246,0.1)]"
                : "border-transparent text-slate-400 hover:text-white hover:bg-white/5"
            }`}
          >
            <Settings className="w-4 h-4" />
            Credentials & API Setup
          </button>

          <button
            onClick={() => setActiveTab("schedule")}
            className={`flex items-center gap-2 px-5 py-3 text-sm font-semibold border-b-2 transition-all cursor-pointer whitespace-nowrap min-h-[44px] ${
              activeTab === "schedule"
                ? "border-blue-500 text-blue-400 bg-blue-500/10 shadow-[0_0_15px_rgba(59,130,246,0.1)]"
                : "border-transparent text-slate-400 hover:text-white hover:bg-white/5"
            }`}
          >
            <Clock className="w-4 h-4" />
            Scheduled Automation
          </button>

          <button
            onClick={() => setActiveTab("history")}
            className={`flex items-center gap-2 px-5 py-3 text-sm font-semibold border-b-2 transition-all cursor-pointer whitespace-nowrap min-h-[44px] ${
              activeTab === "history"
                ? "border-blue-500 text-blue-400 bg-blue-500/10 shadow-[0_0_15px_rgba(59,130,246,0.1)]"
                : "border-transparent text-slate-400 hover:text-white hover:bg-white/5"
            }`}
          >
            <History className="w-4 h-4" />
            Published History
            {historyList.length > 0 && (
              <span className="ml-1 bg-blue-600 text-white text-[10px] px-1.5 py-0.5 rounded-full font-bold glow-blue">
                {historyList.length}
              </span>
            )}
          </button>
        </div>

        {/* Feedback Messages */}
        <AnimatePresence mode="wait">
          {publishMessage && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className={`mb-6 p-4 rounded-xl border flex items-start gap-3 shadow-md ${
                publishMessage.type === "success"
                  ? "bg-emerald-950/20 border-emerald-500/30 text-emerald-300"
                  : "bg-rose-950/20 border-rose-500/30 text-rose-300"
              }`}
            >
              {publishMessage.type === "success" ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              )}
              <div className="text-sm font-medium">{publishMessage.text}</div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Tab 1: Create & Preview */}
        {activeTab === "create" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Editor Side (7 cols) */}
            <div className="lg:col-span-7 space-y-6">
              {/* Gemini AI Writer Card */}
              <div className="bg-gradient-to-br from-blue-950/20 to-slate-950/40 border border-blue-500/20 rounded-2xl p-5 shadow-lg shadow-blue-950/10 relative overflow-hidden glass-panel space-y-4">
                <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-full -mr-16 -mt-16 blur-3xl"></div>
                <div className="flex items-center justify-between relative z-10">
                  <div className="flex items-center gap-2">
                    <div className="p-1 bg-blue-600 text-white rounded-lg glow-blue">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <h3 className="text-xs font-display font-bold text-blue-400 uppercase tracking-widest">
                      Gemini AI Co-Writer
                    </h3>
                  </div>
                  {groundingContext && (
                    <span className="text-[10px] bg-blue-500/10 border border-blue-500/20 text-blue-400 px-2 py-0.5 rounded-full font-bold">
                      Grounded
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400 relative z-10 leading-relaxed">
                  Brainstorming? Enter your topic, product name, or website URL and let Gemini draft the optimal catchy tweet and rich Reddit Markdown body for you.
                </p>

                {/* Primary Topic Prompt input */}
                <div className="flex gap-2 relative z-10">
                  <input
                    type="text"
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                    placeholder="e.g. How we migrated from REST to gRPC API and saw a 3x speedup"
                    disabled={aiLoading}
                    className="flex-1 px-4 py-2.5 bg-black/40 border border-white/10 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:opacity-50 text-white placeholder-slate-500 font-sans"
                    onKeyDown={(e) => e.key === "Enter" && handleAiDraft()}
                  />
                  <button
                    onClick={handleAiDraft}
                    disabled={aiLoading || !aiPrompt.trim()}
                    className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-sm font-semibold transition-all shadow-lg shadow-blue-900/20 glow-blue flex items-center justify-center gap-2 min-h-[44px] cursor-pointer disabled:opacity-50 shrink-0"
                  >
                    {aiLoading ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <Sparkles className="w-4 h-4" />
                    )}
                    Draft
                  </button>
                </div>

                {/* Scraper / Grounding Section */}
                <div className="border-t border-white/5 pt-3.5 mt-2 space-y-3 relative z-10">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                      <Globe className="w-3.5 h-3.5 text-blue-400" />
                      Advanced: Ground with Docs / Changelog
                    </span>
                    {groundingContext && (
                      <button
                        onClick={() => setGroundingContext("")}
                        className="text-[10px] text-rose-400 hover:underline cursor-pointer"
                      >
                        Clear context
                      </button>
                    )}
                  </div>

                  <p className="text-[10px] text-slate-500 leading-normal">
                    Ground Gemini's draft in real documentation! Paste a URL to scrape, or write/paste release notes manually below.
                  </p>

                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Globe className="w-3.5 h-3.5 text-slate-600" />
                      </span>
                      <input
                        type="url"
                        placeholder="e.g. https://github.com/facebook/react/releases"
                        value={crawlUrl}
                        onChange={(e) => setCrawlUrl(e.target.value)}
                        className="w-full pl-9 pr-4 py-2 bg-black/30 border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:ring-1 focus:ring-blue-500 placeholder-slate-600"
                      />
                    </div>
                    <button
                      onClick={handleCrawlUrl}
                      disabled={crawlLoading || !crawlUrl.trim()}
                      className="px-3 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-white font-semibold rounded-lg text-xs cursor-pointer transition-all flex items-center gap-1 disabled:opacity-50 shrink-0"
                    >
                      {crawlLoading ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Globe className="w-3 h-3" />}
                      Scrape URL
                    </button>
                  </div>

                  {crawlError && (
                    <div className="text-[10px] bg-rose-950/20 text-rose-400 p-2 rounded-lg border border-rose-900/20 leading-relaxed font-sans">
                      ⚠️ {crawlError}
                    </div>
                  )}

                  {/* Manual / Scraped Grounding Context Box */}
                  <div className="space-y-1">
                    <div className="flex justify-between items-center text-[10px] text-slate-500">
                      <span>Grounding Context (Reference Material)</span>
                      <span>{groundingContext.length} chars</span>
                    </div>
                    <textarea
                      rows={3}
                      value={groundingContext}
                      onChange={(e) => setGroundingContext(e.target.value)}
                      placeholder="Paste changelogs, API docs, release notes, or let the crawler populate this. Gemini will base its entire draft directly on this text!"
                      className="w-full px-3 py-2 bg-black/30 border border-white/10 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-300 placeholder-slate-600 font-mono"
                    />
                  </div>
                </div>

                {aiError && (
                  <div className="mt-3 flex items-center gap-2 text-xs text-rose-400 bg-rose-950/20 p-2.5 rounded-lg border border-rose-900/30 relative z-10">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 text-rose-400" />
                    <span>{aiError}</span>
                  </div>
                )}
              </div>

              {/* Publisher Editor Form */}
              <div className="glass-panel rounded-2xl p-6 shadow-sm space-y-5">
                <h3 className="font-display font-semibold text-white text-base border-b border-white/5 pb-3">
                  Post Content Builder
                </h3>

                {/* Target Platforms */}
                <div className="grid grid-cols-2 gap-4">
                  <label
                    className={`flex items-center justify-between p-3 rounded-xl border-2 cursor-pointer transition-all ${
                      twitterEnabled
                        ? "border-blue-500 bg-blue-500/10 text-white shadow-[0_0_15px_rgba(59,130,246,0.1)]"
                        : "border-white/10 bg-black/20 hover:bg-white/5 text-slate-400"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <div className={`p-1.5 rounded-lg ${twitterEnabled ? "bg-blue-600 text-white glow-blue" : "bg-white/5 text-slate-500"}`}>
                        <Twitter className="w-4 h-4" />
                      </div>
                      <span className="text-sm font-medium">Post to Twitter/X</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={twitterEnabled}
                      onChange={(e) => setTwitterEnabled(e.target.checked)}
                      className="rounded text-blue-500 focus:ring-blue-500 cursor-pointer bg-black/20 border-white/20"
                    />
                  </label>

                  <label
                    className={`flex items-center justify-between p-3 rounded-xl border-2 cursor-pointer transition-all ${
                      redditEnabled
                        ? "border-orange-500 bg-orange-500/10 text-white shadow-[0_0_15px_rgba(249,115,22,0.1)]"
                        : "border-white/10 bg-black/20 hover:bg-white/5 text-slate-400"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <div className={`p-1.5 rounded-lg ${redditEnabled ? "bg-[#ff4500] text-white" : "bg-white/5 text-slate-500"}`}>
                        <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                          <path d="M24 11.5c0-1.65-1.35-3-3-3-.96 0-1.86.48-2.42 1.24-1.64-1-3.85-1.64-6.23-1.72l1.32-4.14 4.3 1c.02.97.82 1.76 1.79 1.76 1.02 0 1.84-.83 1.84-1.84S19.8 1.16 18.78 1.16c-.73 0-1.38.43-1.68 1.07l-4.83-1.12c-.22-.05-.45.06-.52.28L10.36 5.8C7.9 5.86 5.6 6.5 3.92 7.52c-.56-.75-1.45-1.22-2.47-1.22-1.65 0-3 1.35-3 3 0 .96.47 1.84 1.2 2.4-.1.37-.15.75-.15 1.14 0 3.74 4.39 6.78 9.77 6.78 5.38 0 9.76-3.04 9.76-6.78 0-.39-.05-.77-.15-1.14.73-.55 1.2-1.43 1.2-2.4M5.1 13.5c0-1 1-1.8 2.2-1.8s2.2.8 2.2 1.8c0 1-1 1.8-2.2 1.8s-2.2-.8-2.2-1.8m11.6 4.3c-1.8 1.8-5.2 1.8-7 0-.22-.22-.22-.58 0-.8.22-.22.58-.22.8 0 1.38 1.38 4.02 1.38 5.4 0 .22-.22.58-.22.8 0 .22.22.22.58 0 .8M14.5 15.3c-1.2 0-2.2-.8-2.2-1.8s1-1.8 2.2-1.8 2.2.8 2.2 1.8-1 1.8-2.2 1.8z" />
                        </svg>
                      </div>
                      <span className="text-sm font-medium">Post to Reddit</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={redditEnabled}
                      onChange={(e) => setRedditEnabled(e.target.checked)}
                      className="rounded text-orange-500 focus:ring-orange-500 cursor-pointer bg-black/20 border-white/20"
                    />
                  </label>
                </div>

                {/* Subreddit (Conditional on Reddit Enabled) */}
                {redditEnabled && (
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center">
                      <label className="text-xs font-semibold uppercase tracking-widest text-slate-500 flex items-center gap-1">
                        Target Subreddit
                      </label>
                      <span className="text-xs text-slate-500">e.g. SaaS, entrepreneurs, webdev</span>
                    </div>
                    <div className="flex rounded-xl shadow-sm border border-white/10 overflow-hidden bg-black/20">
                      <span className="inline-flex items-center px-3.5 bg-white/5 border-r border-white/10 text-sm text-slate-400 font-medium select-none">
                        r/
                      </span>
                      <input
                        type="text"
                        value={subreddit}
                        onChange={(e) => setSubreddit(e.target.value)}
                        className="flex-1 px-4 py-2.5 bg-transparent text-sm focus:outline-none focus:ring-0 text-white"
                        placeholder="SaaS"
                      />
                    </div>
                  </div>
                )}

                {/* Post Title */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-widest text-slate-500">
                    Post Title
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-4 py-2.5 bg-black/20 border border-white/10 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-white placeholder-slate-500"
                    placeholder="Enter an engaging post title..."
                  />
                </div>

                {/* Body Content */}
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <label className="text-xs font-semibold uppercase tracking-widest text-slate-500">
                      Post Content (Full Body)
                    </label>
                    <span className="text-[11px] text-slate-500 font-mono">
                      Markdown formatting supported for Reddit
                    </span>
                  </div>
                  <textarea
                    rows={8}
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    className="w-full px-4 py-3 bg-black/20 border border-white/10 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-white font-sans"
                    placeholder="Write your long-form announcement here..."
                  />
                </div>

                {/* Media Attachments Section */}
                <div className="space-y-2 border-t border-white/5 pt-4">
                  <div className="flex justify-between items-center">
                    <label className="text-xs font-semibold uppercase tracking-widest text-slate-500 flex items-center gap-1">
                      <Paperclip className="w-3.5 h-3.5" />
                      Attach Photos & Videos
                    </label>
                    <span className="text-[10px] text-slate-500">
                      Supports PNG, JPG, WEBP, MP4 (Max 4 files)
                    </span>
                  </div>

                  {/* Dropzone/Browse Zone */}
                  <div className="relative border border-dashed border-white/10 hover:border-blue-500/50 rounded-xl p-4 bg-black/20 transition-all text-center flex flex-col items-center justify-center group cursor-pointer">
                    <input
                      type="file"
                      multiple
                      accept="image/*,video/*"
                      onChange={handleFileChange}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                    <div className="p-2.5 bg-white/5 rounded-xl group-hover:scale-105 transition-all text-slate-400 group-hover:text-blue-400 mb-2">
                      <Image className="w-5 h-5" />
                    </div>
                    <p className="text-xs font-medium text-slate-300">
                      Click to upload photos or videos
                    </p>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      or drag and drop them here
                    </p>
                  </div>

                  {/* Attachment Previews */}
                  {attachedFiles.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3">
                      {attachedFiles.map((file) => (
                        <div key={file.id} className="relative group rounded-xl overflow-hidden border border-white/10 bg-black/40 aspect-square flex flex-col">
                          {file.type.startsWith("image/") ? (
                            <img
                              src={file.url}
                              alt={file.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900 text-slate-400 relative">
                              <Video className="w-6 h-6 text-slate-500 mb-1" />
                              <span className="text-[10px] px-1 font-mono truncate max-w-full text-center">{file.name}</span>
                              <video src={file.url} className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none" muted playsInline />
                            </div>
                          )}

                          {/* Hover action bar */}
                          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-all flex items-center justify-center gap-2">
                            <button
                              onClick={() => removeAttachedFile(file.id)}
                              className="p-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg cursor-pointer transition-all shadow-md"
                              title="Delete attachment"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {/* Size label */}
                          <div className="absolute bottom-1 left-1 bg-black/75 px-1.5 py-0.5 rounded text-[9px] font-mono text-slate-300">
                            {(file.size / 1024 / 1024).toFixed(2)} MB
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Custom Credentials overrides warning/drawer */}
                <div className="pt-2">
                  <button
                    onClick={() => setShowCustomCreds(!showCustomCreds)}
                    className="text-xs text-blue-400 hover:text-blue-300 font-medium flex items-center gap-1 cursor-pointer"
                  >
                    <Key className="w-3.5 h-3.5" />
                    {showCustomCreds ? "Hide" : "Show"} temporary credentials overrides (for testing)
                  </button>

                  {showCustomCreds && (
                    <div className="mt-4 p-4 border border-white/10 bg-black/40 rounded-xl space-y-4">
                      <div className="flex items-center gap-1.5 text-xs text-blue-400 font-medium bg-blue-950/20 p-2.5 rounded-lg border border-blue-900/30">
                        <Info className="w-4 h-4 shrink-0" />
                        <span>Keys specified here will override the server .env variables. They remain stored in your browser's localStorage.</span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Twitter keys */}
                        <div className="space-y-2 border-r border-white/10 pr-0 md:pr-4">
                          <h4 className="text-xs font-bold text-white flex items-center gap-1">
                            <Twitter className="w-3.5 h-3.5 text-blue-400" /> Twitter Credentials Override
                          </h4>
                          <input
                            type="password"
                            placeholder="Consumer Key (API Key)"
                            value={customTwitter.consumerKey}
                            onChange={(e) => setCustomTwitter({ ...customTwitter, consumerKey: e.target.value })}
                            className="w-full px-3 py-1.5 bg-black/20 border border-white/10 rounded-lg text-xs text-white"
                          />
                          <input
                            type="password"
                            placeholder="Consumer Secret (API Secret)"
                            value={customTwitter.consumerSecret}
                            onChange={(e) => setCustomTwitter({ ...customTwitter, consumerSecret: e.target.value })}
                            className="w-full px-3 py-1.5 bg-black/20 border border-white/10 rounded-lg text-xs text-white"
                          />
                          <input
                            type="password"
                            placeholder="Access Token"
                            value={customTwitter.accessToken}
                            onChange={(e) => setCustomTwitter({ ...customTwitter, accessToken: e.target.value })}
                            className="w-full px-3 py-1.5 bg-black/20 border border-white/10 rounded-lg text-xs text-white"
                          />
                          <input
                            type="password"
                            placeholder="Access Token Secret"
                            value={customTwitter.accessSecret}
                            onChange={(e) => setCustomTwitter({ ...customTwitter, accessSecret: e.target.value })}
                            className="w-full px-3 py-1.5 bg-black/20 border border-white/10 rounded-lg text-xs text-white"
                          />
                          <div className="flex gap-2 pt-1">
                            <button
                              onClick={() => handleSaveCustomCredentials("twitter")}
                              className="px-2.5 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded text-[11px] font-semibold cursor-pointer glow-blue shadow-md"
                            >
                              Save Twitter
                            </button>
                            <button
                              onClick={() => handleClearCustomCredentials("twitter")}
                              className="px-2.5 py-1 bg-white/5 text-slate-300 hover:bg-rose-950/30 hover:text-rose-400 rounded border border-white/10 text-[11px] font-semibold cursor-pointer transition-all"
                            >
                              Clear
                            </button>
                          </div>
                        </div>

                        {/* Reddit keys */}
                        <div className="space-y-2">
                          <h4 className="text-xs font-bold text-white flex items-center gap-1">
                            <svg className="w-3.5 h-3.5 fill-[#ff4500]" viewBox="0 0 24 24">
                              <path d="M24 11.5c0-1.65-1.35-3-3-3-.96 0-1.86.48-2.42 1.24-1.64-1-3.85-1.64-6.23-1.72l1.32-4.14 4.3 1c.02.97.82 1.76 1.79 1.76 1.02 0 1.84-.83 1.84-1.84S19.8 1.16 18.78 1.16c-.73 0-1.38.43-1.68 1.07l-4.83-1.12c-.22-.05-.45.06-.52.28L10.36 5.8C7.9 5.86 5.6 6.5 3.92 7.52c-.56-.75-1.45-1.22-2.47-1.22-1.65 0-3 1.35-3 3 0 .96.47 1.84 1.2 2.4-.1.37-.15.75-.15 1.14 0 3.74 4.39 6.78 9.77 6.78 5.38 0 9.76-3.04 9.76-6.78 0-.39-.05-.77-.15-1.14.73-.55 1.2-1.43 1.2-2.4M5.1 13.5c0-1 1-1.8 2.2-1.8s2.2.8 2.2 1.8c0 1-1 1.8-2.2 1.8s-2.2-.8-2.2-1.8m11.6 4.3c-1.8 1.8-5.2 1.8-7 0-.22-.22-.22-.58 0-.8.22-.22.58-.22.8 0 1.38 1.38 4.02 1.38 5.4 0 .22-.22.58-.22.8 0 .22.22.58 0 .8M14.5 15.3c-1.2 0-2.2-.8-2.2-1.8s1-1.8 2.2-1.8 2.2.8 2.2 1.8-1 1.8-2.2 1.8z" />
                            </svg>
                            Reddit Credentials Override
                          </h4>
                          <input
                            type="password"
                            placeholder="Client ID"
                            value={customReddit.clientId}
                            onChange={(e) => setCustomReddit({ ...customReddit, clientId: e.target.value })}
                            className="w-full px-3 py-1.5 bg-black/20 border border-white/10 rounded-lg text-xs text-white"
                          />
                          <input
                            type="password"
                            placeholder="Client Secret"
                            value={customReddit.clientSecret}
                            onChange={(e) => setCustomReddit({ ...customReddit, clientSecret: e.target.value })}
                            className="w-full px-3 py-1.5 bg-black/20 border border-white/10 rounded-lg text-xs text-white"
                          />
                          <input
                            type="text"
                            placeholder="Reddit Username"
                            value={customReddit.username}
                            onChange={(e) => setCustomReddit({ ...customReddit, username: e.target.value })}
                            className="w-full px-3 py-1.5 bg-black/20 border border-white/10 rounded-lg text-xs text-white"
                          />
                          <input
                            type="password"
                            placeholder="Reddit Password"
                            value={customReddit.password}
                            onChange={(e) => setCustomReddit({ ...customReddit, password: e.target.value })}
                            className="w-full px-3 py-1.5 bg-black/20 border border-white/10 rounded-lg text-xs text-white"
                          />
                          <input
                            type="text"
                            placeholder="User Agent"
                            value={customReddit.userAgent}
                            onChange={(e) => setCustomReddit({ ...customReddit, userAgent: e.target.value })}
                            className="w-full px-3 py-1.5 bg-black/20 border border-white/10 rounded-lg text-xs text-white"
                          />
                          <div className="flex gap-2 pt-1">
                            <button
                              onClick={() => handleSaveCustomCredentials("reddit")}
                              className="px-2.5 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded text-[11px] font-semibold cursor-pointer glow-blue shadow-md"
                            >
                              Save Reddit
                            </button>
                            <button
                              onClick={() => handleClearCustomCredentials("reddit")}
                              className="px-2.5 py-1 bg-white/5 text-slate-300 hover:bg-rose-950/30 hover:text-rose-400 rounded border border-white/10 text-[11px] font-semibold cursor-pointer transition-all"
                            >
                              Clear
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Primary CTA button */}
                <div className="pt-4 border-t border-white/5">
                  <button
                    onClick={handlePublish}
                    disabled={publishLoading}
                    className="w-full px-6 py-4.5 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 text-white font-semibold rounded-xl shadow-lg shadow-blue-900/20 glow-blue transition-all flex items-center justify-center gap-3 cursor-pointer min-h-[48px]"
                  >
                    {publishLoading ? (
                      <>
                        <RefreshCw className="w-5 h-5 animate-spin" />
                        <span>Executing Simultaneous Cross-Platform Broadcast...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-5 h-5" />
                        <span>Broadcast Post to Selected Networks</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Preview Side (5 cols) */}
            <div className="lg:col-span-5 space-y-6">
              <h3 className="font-display font-semibold text-slate-400 text-xs uppercase tracking-widest">
                Interactive Live Previews
              </h3>

              {/* Twitter X Preview Container */}
              {twitterEnabled ? (
                <div className="glass-panel border border-white/10 rounded-2xl shadow-lg overflow-hidden">
                  <div className="bg-white/5 px-4 py-3 border-b border-white/10 flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-400">
                      <Twitter className="w-4 h-4 text-blue-400" />
                      <span>Twitter / X Format Preview</span>
                    </div>
                    <span
                      className={`text-xs font-mono font-medium px-2 py-0.5 rounded border ${
                        isTweetOverlimit 
                          ? "bg-rose-950/40 text-rose-400 border-rose-900/30" 
                          : "bg-blue-950/40 text-blue-400 border-blue-900/30"
                      }`}
                    >
                      {tweetTextLength} / 280
                    </span>
                  </div>

                  <div className="p-5 space-y-4">
                    {/* Tweet Structure */}
                    <div className="flex gap-3">
                      {/* Avatar */}
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white font-bold text-sm shrink-0 glow-blue">
                        SP
                      </div>

                      <div className="flex-1 min-w-0">
                        {/* Twitter User Info */}
                        <div className="flex items-center gap-1">
                          <span className="font-bold text-sm text-white hover:underline cursor-pointer">Sprouto Solutions</span>
                          <span className="text-xs text-slate-500">@sprouto_bot</span>
                          <span className="text-xs text-slate-500">· Just now</span>
                        </div>

                        {/* Tweet Text Content */}
                        <div className="text-[14px] text-slate-200 leading-relaxed whitespace-pre-wrap mt-1">
                          <span className="font-semibold text-white block mb-1">{title}</span>
                          <span>{body.length > 200 ? body.substring(0, 197) + "..." : body}</span>
                        </div>

                        {/* Twitter Media Grid */}
                        {attachedFiles.length > 0 && (
                          <div className={`mt-3 rounded-2xl overflow-hidden border border-white/10 grid gap-1 bg-black/40 ${
                            attachedFiles.length === 1 ? "grid-cols-1" : "grid-cols-2"
                          }`}>
                            {attachedFiles.map((file) => (
                              <div key={file.id} className="relative aspect-video overflow-hidden">
                                {file.type.startsWith("image/") ? (
                                  <img src={file.url} alt={file.name} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                                ) : (
                                  <video src={file.url} className="w-full h-full object-cover" controls muted />
                                )}
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Post Limit Warning */}
                        {isTweetOverlimit && (
                          <div className="mt-3 p-2.5 bg-rose-950/20 border border-rose-900/30 rounded-lg text-rose-400 text-xs flex items-center gap-1.5">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>This preview exceeds the 280-char limit! Twitter API will reject this unless shortened or premium account bypasses.</span>
                          </div>
                        )}

                        {/* Twitter Interactions Footer */}
                        <div className="flex items-center justify-between text-slate-500 mt-4 pt-1 max-w-xs text-xs">
                          <span className="hover:text-blue-400 cursor-pointer flex items-center gap-1.5 transition-colors">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                            </svg>
                            0
                          </span>
                          <span className="hover:text-emerald-400 cursor-pointer flex items-center gap-1.5 transition-colors">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 1121.21 19l-1.272-1.272" />
                            </svg>
                            0
                          </span>
                          <span className="hover:text-rose-400 cursor-pointer flex items-center gap-1.5 transition-colors">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                            </svg>
                            0
                          </span>
                          <span className="hover:text-blue-400 cursor-pointer transition-colors">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                            </svg>
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-white/5 border border-white/10 rounded-2xl p-5 text-center text-slate-500 text-sm">
                  Twitter cross-posting disabled
                </div>
              )}

              {/* Reddit Preview Container */}
              {redditEnabled ? (
                <div className="glass-panel border border-white/10 rounded-2xl shadow-lg overflow-hidden">
                  <div className="bg-white/5 px-4 py-3 border-b border-white/10 flex items-center gap-1.5 text-xs font-semibold text-slate-400">
                    <svg className="w-4 h-4 fill-orange-500" viewBox="0 0 24 24">
                      <path d="M24 11.5c0-1.65-1.35-3-3-3-.96 0-1.86.48-2.42 1.24-1.64-1-3.85-1.64-6.23-1.72l1.32-4.14 4.3 1c.02.97.82 1.76 1.79 1.76 1.02 0 1.84-.83 1.84-1.84S19.8 1.16 18.78 1.16c-.73 0-1.38.43-1.68 1.07l-4.83-1.12c-.22-.05-.45.06-.52.28L10.36 5.8C7.9 5.86 5.6 6.5 3.92 7.52c-.56-.75-1.45-1.22-2.47-1.22-1.65 0-3 1.35-3 3 0 .96.47 1.84 1.2 2.4-.1.37-.15.75-.15 1.14 0 3.74 4.39 6.78 9.77 6.78 5.38 0 9.76-3.04 9.76-6.78 0-.39-.05-.77-.15-1.14.73-.55 1.2-1.43 1.2-2.4M5.1 13.5c0-1 1-1.8 2.2-1.8s2.2.8 2.2 1.8c0 1-1 1.8-2.2 1.8s-2.2-.8-2.2-1.8m11.6 4.3c-1.8 1.8-5.2 1.8-7 0-.22-.22-.22-.58 0-.8.22-.22.58-.22.8 0 1.38 1.38 4.02 1.38 5.4 0 .22-.22.58-.22.8 0 .22.22.58 0 .8M14.5 15.3c-1.2 0-2.2-.8-2.2-1.8s1-1.8 2.2-1.8 2.2.8 2.2 1.8-1 1.8-2.2 1.8z" />
                    </svg>
                    <span>Reddit Format Preview (Markdown)</span>
                  </div>

                  <div className="p-5 flex gap-4">
                    {/* Reddit Upvote Column */}
                    <div className="flex flex-col items-center bg-white/5 px-2 py-3 rounded-lg text-slate-400 h-fit text-xs font-bold gap-2 select-none shrink-0 border border-white/5">
                      <svg className="w-4 h-4 hover:text-orange-500 cursor-pointer transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 15l7-7 7 7" />
                      </svg>
                      <span>1.2k</span>
                      <svg className="w-4 h-4 hover:text-blue-400 cursor-pointer transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" />
                      </svg>
                    </div>

                    {/* Reddit Thread Body */}
                    <div className="flex-1 min-w-0">
                      {/* Thread Header */}
                      <div className="flex items-center flex-wrap gap-1.5 text-xs text-slate-400">
                        <span className="font-bold text-white hover:underline hover:text-blue-400 cursor-pointer">
                          r/{subreddit || "SaaS"}
                        </span>
                        <span>· Posted by u/Sprouto_Bot</span>
                        <span>just now</span>
                      </div>

                      {/* Thread Title */}
                      <h4 className="font-display font-semibold text-white text-base md:text-lg mt-1.5 leading-snug">
                        {title}
                      </h4>

                      {/* Reddit Body Text (Formatted simulation) */}
                      <div className="mt-3 text-sm text-slate-300 space-y-3 leading-relaxed break-words font-sans bg-black/40 p-3 rounded-xl border border-white/10">
                        <p className="whitespace-pre-wrap">{body}</p>

                        {/* Reddit Attached Media Previews */}
                        {attachedFiles.length > 0 && (
                          <div className="mt-4 space-y-3 pt-3 border-t border-white/5">
                            <span className="text-[10px] uppercase tracking-wider font-bold text-slate-500 block">Attached Media</span>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              {attachedFiles.map((file) => (
                                <div key={file.id} className="rounded-lg overflow-hidden border border-white/10 bg-black/20 relative aspect-video">
                                  {file.type.startsWith("image/") ? (
                                    <img src={file.url} alt={file.name} referrerPolicy="no-referrer" className="w-full h-full object-contain" />
                                  ) : (
                                    <video src={file.url} className="w-full h-full object-contain" controls muted />
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Reddit Thread Footer */}
                      <div className="flex items-center gap-4 text-xs font-semibold text-slate-400 mt-4">
                        <span className="flex items-center gap-1.5 hover:bg-white/5 px-2 py-1.5 rounded cursor-pointer transition-colors">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                          </svg>
                          <span>42 Comments</span>
                        </span>
                        <span className="flex items-center gap-1.5 hover:bg-white/5 px-2 py-1.5 rounded cursor-pointer transition-colors">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                          </svg>
                          <span>Share</span>
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-white/5 border border-white/10 rounded-2xl p-5 text-center text-slate-500 text-sm">
                  Reddit cross-posting disabled
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Credentials Setup & status */}
        {activeTab === "credentials" && (
          <div className="glass-panel rounded-2xl p-6 md:p-8 shadow-sm max-w-4xl mx-auto space-y-8">
            <div className="border-b border-white/5 pb-4">
              <h2 className="text-xl font-display font-semibold text-white flex items-center gap-2">
                <Key className="w-5 h-5 text-blue-400" />
                API Credentials Configuration
              </h2>
              <p className="text-sm text-slate-400 mt-1">
                Configure API variables so the backend can automatically authorize with Twitter and Reddit.
              </p>
            </div>

            {/* Quick Setup Checklist */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Twitter Guide */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-base font-semibold text-blue-400">
                  <Twitter className="w-5 h-5" />
                  <span>1. Twitter (X) API Setup</span>
                </div>
                <div className="p-4 bg-black/20 border border-white/10 rounded-xl">
                  <ol className="list-decimal list-inside text-xs text-slate-300 space-y-2.5 leading-relaxed">
                    <li>Go to the <a href="https://developer.twitter.com" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline font-medium hover:text-blue-300 transition-colors">Twitter Developer Portal</a> and log in.</li>
                    <li>Create a new Project and an associated App.</li>
                    <li>Navigate to <strong>User authentication settings</strong>. Configure it for <strong>OAuth 1.0a</strong> with <strong>Read and Write</strong> permissions.</li>
                    <li>Go to the <strong>Keys and Tokens</strong> tab.</li>
                    <li>Generate and save: API Key, API Key Secret, Access Token, and Access Token Secret.</li>
                    <li>Add these to your environment configuration (or use override fields).</li>
                  </ol>
                </div>
              </div>

              {/* Reddit Guide */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-base font-semibold text-orange-500">
                  <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                    <path d="M24 11.5c0-1.65-1.35-3-3-3-.96 0-1.86.48-2.42 1.24-1.64-1-3.85-1.64-6.23-1.72l1.32-4.14 4.3 1c.02.97.82 1.76 1.79 1.76 1.02 0 1.84-.83 1.84-1.84S19.8 1.16 18.78 1.16c-.73 0-1.38.43-1.68 1.07l-4.83-1.12c-.22-.05-.45.06-.52.28L10.36 5.8C7.9 5.86 5.6 6.5 3.92 7.52c-.56-.75-1.45-1.22-2.47-1.22-1.65 0-3 1.35-3 3 0 .96.47 1.84 1.2 2.4-.1.37-.15.75-.15 1.14 0 3.74 4.39 6.78 9.77 6.78 5.38 0 9.76-3.04 9.76-6.78 0-.39-.05-.77-.15-1.14.73-.55 1.2-1.43 1.2-2.4M5.1 13.5c0-1 1-1.8 2.2-1.8s2.2.8 2.2 1.8c0 1-1 1.8-2.2 1.8s-2.2-.8-2.2-1.8m11.6 4.3c-1.8 1.8-5.2 1.8-7 0-.22-.22-.22-.58 0-.8.22-.22.58-.22.8 0 1.38 1.38 4.02 1.38 5.4 0 .22-.22.58-.22.8 0 .22.22.58 0 .8M14.5 15.3c-1.2 0-2.2-.8-2.2-1.8s1-1.8 2.2-1.8 2.2.8 2.2 1.8-1 1.8-2.2 1.8z" />
                  </svg>
                  <span>2. Reddit API Setup</span>
                </div>
                <div className="p-4 bg-black/20 border border-white/10 rounded-xl">
                  <ol className="list-decimal list-inside text-xs text-slate-300 space-y-2.5 leading-relaxed">
                    <li>Log into Reddit and go to <a href="https://www.reddit.com/prefs/apps" target="_blank" rel="noopener noreferrer" className="text-orange-500 hover:underline font-medium hover:text-orange-400 transition-colors">App Preferences</a>.</li>
                    <li>Click <strong>Are you a developer? Create an app...</strong> at the bottom.</li>
                    <li>Select the <strong>script</strong> radio button. Name it (e.g. "Sprouto InfoSolutions Bot").</li>
                    <li>Set redirect URI to <code>http://localhost:8080</code> (required even if unused).</li>
                    <li>Note your <strong>Client ID</strong> (under the app title) and your <strong>Client Secret</strong>.</li>
                    <li>Your <strong>Reddit Username</strong> and <strong>Password</strong> are also needed for authentication.</li>
                  </ol>
                </div>
              </div>
            </div>

            {/* Config environment variables display */}
            <div className="border-t border-white/5 pt-6 space-y-4">
              <h3 className="text-sm font-semibold text-white">
                Environment Variables Reference (.env.example)
              </h3>
              <p className="text-xs text-slate-400">
                To persist keys permanently in the server without storing them in your browser session, save these inside your server's <code>.env</code> file:
              </p>

              <div className="relative bg-black/40 text-slate-300 font-mono text-xs p-5 rounded-xl border border-white/10 shadow-inner max-w-full overflow-x-auto">
                <button
                  onClick={() => copyToClipboard(`TWITTER_CONSUMER_KEY="your_api_key"
TWITTER_CONSUMER_SECRET="your_api_secret"
TWITTER_ACCESS_TOKEN="your_access_token"
TWITTER_ACCESS_SECRET="your_access_token_secret"

REDDIT_CLIENT_ID="your_client_id"
REDDIT_CLIENT_SECRET="your_client_secret"
REDDIT_USERNAME="your_reddit_username"
REDDIT_PASSWORD="your_reddit_password"
REDDIT_USER_AGENT="SproutoBot/1.0"`, "env_variables")}
                  className="absolute right-4 top-4 px-2.5 py-1 bg-white/5 border border-white/10 hover:bg-white/10 text-slate-300 rounded hover:text-white transition-all text-[11px] cursor-pointer min-h-[28px] font-sans"
                >
                  {copiedText === "env_variables" ? "Copied!" : "Copy template"}
                </button>
                <pre>{`# TWITTER (X) CREDENTIALS
TWITTER_CONSUMER_KEY="your_twitter_api_key"
TWITTER_CONSUMER_SECRET="your_twitter_api_secret"
TWITTER_ACCESS_TOKEN="your_access_token"
TWITTER_ACCESS_SECRET="your_access_secret"

# REDDIT CREDENTIALS
REDDIT_CLIENT_ID="your_reddit_client_id"
REDDIT_CLIENT_SECRET="your_reddit_client_secret"
REDDIT_USERNAME="your_reddit_username"
REDDIT_PASSWORD="your_reddit_password"
REDDIT_USER_AGENT="SproutoBot/1.0"`}</pre>
              </div>
            </div>

            {/* Client-Side Static Mode Settings */}
            <div className="border-t border-white/5 pt-6 space-y-4">
              <div className="flex items-center gap-2 text-base font-semibold text-blue-400">
                <Sparkles className="w-5 h-5" />
                <span>3. Gemini AI Serverless Configuration</span>
              </div>
              <p className="text-xs text-slate-400">
                Are you hosting on free static platforms like Vercel or GitHub Pages? Enter your free <strong>Gemini API Key</strong> here. This enables the AI Co-Writer to draft posts directly in your browser with zero paid server hosting costs!
              </p>
              
              <div className="p-5 bg-black/20 border border-white/10 rounded-xl space-y-4 max-w-2xl">
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-xs font-semibold uppercase tracking-widest text-slate-500">
                    <span>Your Gemini API Key</span>
                    <a href="https://aistudio.google.com/" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline hover:text-blue-300 transition-colors lowercase font-normal font-sans">
                      get free key from google ai studio ↗
                    </a>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="password"
                      placeholder="AIzaSy..."
                      value={localGeminiKey}
                      onChange={(e) => setLocalGeminiKey(e.target.value)}
                      className="flex-1 px-4 py-2 bg-black/40 border border-white/10 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 text-white placeholder-slate-600 font-mono"
                    />
                    <button
                      onClick={handleSaveGeminiKey}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-xl cursor-pointer glow-blue transition-all"
                    >
                      Save Key
                    </button>
                    {localGeminiKey && (
                      <button
                        onClick={handleClearGeminiKey}
                        className="px-3 py-2 bg-white/5 border border-white/10 text-slate-300 hover:bg-rose-950/30 hover:text-rose-400 rounded-xl text-xs font-semibold cursor-pointer transition-all"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Scheduled Automation */}
        {activeTab === "schedule" && (
          <div className="glass-panel rounded-2xl p-6 md:p-8 shadow-sm max-w-4xl mx-auto space-y-6">
            <div className="border-b border-white/5 pb-4">
              <h2 className="text-xl font-display font-semibold text-white flex items-center gap-2">
                <Clock className="w-5 h-5 text-blue-400" />
                Automated Scheduling Instructions
              </h2>
              <p className="text-sm text-slate-400 mt-1">
                Learn how to execute your postings automatically via schedules, GitHub Actions, or simple Cron Jobs.
              </p>
            </div>

            <div className="space-y-6">
              {/* Option A: Server Webhook endpoint */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-white flex items-center gap-1.5">
                  <div className="w-5 h-5 rounded-full bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-xs font-bold text-blue-400">A</div>
                  <span>Triggering via HTTP POST API (Webhook)</span>
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Your server exposes a secure publication endpoint at <code>/api/publish</code>. You can trigger simultaneous posts by sending an HTTP POST request from any external scheduler (e.g. Cron-job.org, AWS Lambda, or a simple Linux server cron).
                </p>

                <div className="relative bg-black/40 text-slate-300 font-mono text-xs p-4 rounded-xl border border-white/10 shadow-inner max-w-full overflow-x-auto">
                  <button
                    onClick={() => copyToClipboard(`curl -X POST https://your-app-url.com/api/publish \\
  -H "Content-Type: application/json" \\
  -d '{
    "title": "Optimizing Webhook Latency 🚀",
    "body": "Check out our latest architectural upgrade reducing latency by 70%. Full documentation at app.sension.io.",
    "subreddit": "SaaS",
    "twitterEnabled": true,
    "redditEnabled": true
  }'`, "curl_command")}
                    className="absolute right-4 top-4 px-2.5 py-1 bg-white/5 border border-white/10 hover:bg-white/10 text-slate-300 rounded hover:text-white transition-all text-[11px] cursor-pointer min-h-[28px] font-sans"
                  >
                    {copiedText === "curl_command" ? "Copied!" : "Copy Curl"}
                  </button>
                  <pre>{`curl -X POST https://your-app-url.com/api/publish \\
  -H "Content-Type: application/json" \\
  -d '{
    "title": "Optimizing Webhook Latency 🚀",
    "body": "Check out our latest architectural upgrade reducing latency by 70%. Full documentation at app.sension.io.",
    "subreddit": "SaaS",
    "twitterEnabled": true,
    "redditEnabled": true
  }'`}</pre>
                </div>
              </div>

              {/* Option B: GitHub Actions Automation */}
              <div className="space-y-3 border-t border-white/5 pt-6">
                <h3 className="text-sm font-semibold text-white flex items-center gap-1.5">
                  <div className="w-5 h-5 rounded-full bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-xs font-bold text-blue-400">B</div>
                  <span>Triggering via GitHub Actions (Whenever code pushes)</span>
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Place your post contents in your repository as markdown files. Set up this GitHub Actions Workflow YAML file under <code>.github/workflows/publish.yml</code> to run automatically on any code push or scheduled cron interval:
                </p>

                <div className="relative bg-black/40 text-slate-300 font-mono text-[11px] p-4 rounded-xl border border-white/10 shadow-inner max-w-full overflow-x-auto">
                  <button
                    onClick={() => copyToClipboard(`name: Cross Platform Publisher

on:
  push:
    branches: [ main ]
  schedule:
    - cron: '0 9 * * *' # Every day at 9 AM

jobs:
  publish:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout Code
        uses: actions/checkout@v3

      - name: Broadcast Content via Webhook
        run: |
          curl -X POST "\${{ secrets.APP_URL }}/api/publish" \\
            -H "Content-Type: application/json" \\
            -d '{
              "title": "Daily automated SaaS update from GitHub Actions",
              "body": "We pushed new code changes automatically to production. Check details on app.sension.io!",
              "subreddit": "SaaS",
              "twitterEnabled": true,
              "redditEnabled": true
            }'`, "github_action")}
                    className="absolute right-4 top-4 px-2.5 py-1 bg-white/5 border border-white/10 hover:bg-white/10 text-slate-300 rounded hover:text-white transition-all text-[11px] cursor-pointer min-h-[28px] font-sans"
                  >
                    {copiedText === "github_action" ? "Copied!" : "Copy YAML"}
                  </button>
                  <pre>{`name: Cross Platform Publisher

on:
  push:
    branches: [ main ]
  schedule:
    - cron: '0 9 * * *' # Every day at 9 AM UTC

jobs:
  publish:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout Code
        uses: actions/checkout@v3

      - name: Broadcast Content via Webhook
        run: |
          curl -X POST "\${{ secrets.APP_URL }}/api/publish" \\
            -H "Content-Type: application/json" \\
            -d '{
              "title": "Daily automated SaaS update from GitHub Actions",
              "body": "We pushed new code changes automatically to production. Check details on app.sension.io!",
              "subreddit": "SaaS",
              "twitterEnabled": true,
              "redditEnabled": true
            }'`}</pre>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 4: Published History */}
        {activeTab === "history" && (
          <div className="space-y-6">
            <div className="flex justify-between items-center glass-panel border border-white/10 p-4 rounded-2xl shadow-sm">
              <div>
                <h2 className="text-base font-display font-semibold text-white">
                  Broadcast Logs & History
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Track previous publishing attempts and their status results.
                </p>
              </div>
              <button
                onClick={fetchHistory}
                className="px-3.5 py-1.5 text-xs font-semibold text-blue-400 hover:bg-blue-500/10 border border-blue-500/20 rounded-lg cursor-pointer flex items-center gap-1.5 transition-all glow-blue/10 hover:border-blue-500/40 shadow-sm"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Refresh Logs
              </button>
            </div>

            {historyList.length === 0 ? (
              <div className="glass-panel border border-white/10 rounded-2xl p-12 text-center max-w-md mx-auto space-y-4">
                <div className="w-12 h-12 bg-white/5 border border-white/10 rounded-full flex items-center justify-center mx-auto text-slate-400">
                  <FileText className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm text-white">No broadcasts logged yet</h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Your published updates will appear here along with success statuses and platform links.
                  </p>
                </div>
                <button
                  onClick={() => setActiveTab("create")}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg cursor-pointer glow-blue transition-all"
                >
                  Create a Post
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {historyList.map((item) => (
                  <div key={item.id} className="glass-panel border border-white/10 rounded-2xl p-5 shadow-sm space-y-4">
                    {/* Log Header */}
                    <div className="flex justify-between items-start gap-4">
                      <div>
                        <span className="text-[10px] font-mono text-slate-500 block">
                          ID: {item.id} · {new Date(item.timestamp).toLocaleString()}
                        </span>
                        <h4 className="font-display font-semibold text-white text-sm md:text-base mt-1">
                          {item.title}
                        </h4>
                        <span className="inline-block text-xs text-slate-300 mt-1 font-medium bg-white/5 px-2 py-0.5 rounded border border-white/10">
                          r/{item.subreddit}
                        </span>
                      </div>

                      <button
                        onClick={() => handleDeleteHistory(item.id)}
                        className="p-2 text-slate-500 hover:text-rose-400 hover:bg-rose-950/30 rounded-lg border border-transparent hover:border-rose-900/30 transition-all cursor-pointer"
                        title="Delete this history item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Content Preview */}
                    <p className="text-xs text-slate-300 line-clamp-3 bg-black/40 p-3 rounded-lg border border-white/5 font-mono leading-relaxed">
                      {item.body}
                    </p>

                    {/* Results status section */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-white/5">
                      {/* Twitter result */}
                      <div className="p-3 rounded-xl bg-white/5 border border-white/5 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <Twitter className={`w-4 h-4 ${item.twitterEnabled ? "text-blue-400" : "text-slate-600"}`} />
                          <div>
                            <span className="text-[11px] font-bold text-white block">Twitter (X) Broadcast</span>
                            <span className={`text-[10px] ${
                              !item.twitterEnabled 
                                ? "text-slate-500" 
                                : item.results?.twitter?.success 
                                ? "text-emerald-400 font-medium" 
                                : "text-rose-400 font-medium"
                            }`}>
                              {!item.twitterEnabled
                                ? "Disabled"
                                : item.results?.twitter?.success
                                ? "Successful"
                                : "Failed"}
                            </span>
                          </div>
                        </div>

                        {item.twitterEnabled && (
                          <div>
                            {item.results?.twitter?.success ? (
                              <a
                                href={item.results.twitter.link}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-1 text-[11px] font-bold text-blue-400 hover:text-blue-300 hover:underline transition-colors"
                              >
                                Live link <ExternalLink className="w-3 h-3" />
                              </a>
                            ) : (
                              <span
                                className="text-[10px] text-rose-400 hover:text-rose-300 cursor-help underline decoration-dotted transition-colors"
                                title={item.results?.twitter?.error}
                              >
                                View Error
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Reddit result */}
                      <div className="p-3 rounded-xl bg-white/5 border border-white/5 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <svg
                            className={`w-4 h-4 fill-current ${item.redditEnabled ? "text-orange-500" : "text-slate-600"}`}
                            viewBox="0 0 24 24"
                          >
                            <path d="M24 11.5c0-1.65-1.35-3-3-3-.96 0-1.86.48-2.42 1.24-1.64-1-3.85-1.64-6.23-1.72l1.32-4.14 4.3 1c.02.97.82 1.76 1.79 1.76 1.02 0 1.84-.83 1.84-1.84S19.8 1.16 18.78 1.16c-.73 0-1.38.43-1.68 1.07l-4.83-1.12c-.22-.05-.45.06-.52.28L10.36 5.8C7.9 5.86 5.6 6.5 3.92 7.52c-.56-.75-1.45-1.22-2.47-1.22-1.65 0-3 1.35-3 3 0 .96.47 1.84 1.2 2.4-.1.37-.15.75-.15 1.14 0 3.74 4.39 6.78 9.77 6.78 5.38 0 9.76-3.04 9.76-6.78 0-.39-.05-.77-.15-1.14.73-.55 1.2-1.43 1.2-2.4M5.1 13.5c0-1 1-1.8 2.2-1.8s2.2.8 2.2 1.8c0 1-1 1.8-2.2 1.8s-2.2-.8-2.2-1.8m11.6 4.3c-1.8 1.8-5.2 1.8-7 0-.22-.22-.22-.58 0-.8.22-.22.58-.22.8 0 1.38 1.38 4.02 1.38 5.4 0 .22-.22.58-.22.8 0 .22.22.58 0 .8M14.5 15.3c-1.2 0-2.2-.8-2.2-1.8s1-1.8 2.2-1.8 2.2.8 2.2 1.8-1 1.8-2.2 1.8z" />
                          </svg>
                          <div>
                            <span className="text-[11px] font-bold text-white block">Reddit r/{item.subreddit}</span>
                            <span className={`text-[10px] ${
                              !item.redditEnabled 
                                ? "text-slate-500" 
                                : item.results?.reddit?.success 
                                ? "text-emerald-400 font-medium" 
                                : "text-rose-400 font-medium"
                            }`}>
                              {!item.redditEnabled
                                ? "Disabled"
                                : item.results?.reddit?.success
                                ? "Successful"
                                : "Failed"}
                            </span>
                          </div>
                        </div>

                        {item.redditEnabled && (
                          <div>
                            {item.results?.reddit?.success ? (
                              <a
                                href={item.results.reddit.link}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-1 text-[11px] font-bold text-blue-400 hover:text-blue-300 hover:underline transition-colors"
                              >
                                Live link <ExternalLink className="w-3 h-3" />
                              </a>
                            ) : (
                              <span
                                className="text-[10px] text-rose-400 hover:text-rose-300 cursor-help underline decoration-dotted transition-colors"
                                title={item.results?.reddit?.error}
                              >
                                View Error
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Footer / Status bar */}
      <footer className="border-t border-white/5 bg-[#050505]/40 backdrop-blur-md px-4 md:px-8 py-6 mt-12 text-xs text-slate-500 font-medium">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500 glow-blue"></span>
            <span>Sprouto Automation Hub v1.2.0</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-slate-600">|</span>
            <span className="flex items-center gap-1.5">
              <span className="text-slate-400">Gemini AI Engine:</span> Active
            </span>
            <span className="text-slate-600">|</span>
            <span>Secure Offline-First Local Session Mode</span>
          </div>
        </div>
      </footer>

      {/* Serverless Launchpad Modal */}
      <AnimatePresence>
        {showLaunchpad && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="glass-panel border border-white/15 bg-[#0a0a0a] rounded-2xl p-6 md:p-8 max-w-2xl w-full shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex justify-between items-start border-b border-white/5 pb-4">
                <div>
                  <h3 className="text-lg font-display font-semibold text-white flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-blue-400 animate-pulse" />
                    Quick-Post Launchpad (Serverless Mode)
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Your post is ready! Since this app is hosted serverless, open these direct launch links to publish.
                  </p>
                </div>
                <button
                  onClick={() => setShowLaunchpad(false)}
                  className="text-slate-400 hover:text-white p-1 hover:bg-white/10 rounded-lg cursor-pointer"
                >
                  <XCircle className="w-5 h-5" />
                </button>
              </div>

              {/* Steps/Tasks */}
              <div className="space-y-4">
                {/* Step 1: Twitter/X if enabled */}
                {twitterEnabled && (
                  <div className={`p-4 rounded-xl border transition-all ${twitterLaunched ? "bg-emerald-950/10 border-emerald-500/30" : "bg-white/5 border-white/10"}`}>
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <Twitter className={`w-4 h-4 ${twitterLaunched ? "text-emerald-400" : "text-blue-400"}`} />
                          <span className="text-sm font-semibold text-white">Post to Twitter / X</span>
                          {twitterLaunched && (
                            <span className="text-[10px] bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded border border-emerald-500/20 font-bold">Opened</span>
                          )}
                        </div>
                        <p className="text-xs text-slate-400 line-clamp-2 italic font-mono max-w-md mt-1">
                          "{title}\n\n{body.substring(0, 197)}..."
                        </p>
                      </div>
                      <button
                        onClick={() => {
                          const tweetText = `${title}\n\n${body.length > 200 ? body.substring(0, 197) + "..." : body}`;
                          window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetText)}`, "_blank");
                          setTwitterLaunched(true);
                        }}
                        className={`px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                          twitterLaunched 
                            ? "bg-emerald-600 hover:bg-emerald-500 text-white animate-pulse" 
                            : "bg-blue-600 hover:bg-blue-500 text-white glow-blue"
                        }`}
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        {twitterLaunched ? "Launch Again" : "Launch on Twitter"}
                      </button>
                    </div>
                  </div>
                )}

                {/* Step 2: Reddit if enabled */}
                {redditEnabled && (
                  <div className={`p-4 rounded-xl border transition-all ${redditLaunched ? "bg-emerald-950/10 border-emerald-500/30" : "bg-white/5 border-white/10"}`}>
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <svg className={`w-4 h-4 fill-current ${redditLaunched ? "text-emerald-400" : "text-orange-500"}`} viewBox="0 0 24 24">
                            <path d="M24 11.5c0-1.65-1.35-3-3-3-.96 0-1.86.48-2.42 1.24-1.64-1-3.85-1.64-6.23-1.72l1.32-4.14 4.3 1c.02.97.82 1.76 1.79 1.76 1.02 0 1.84-.83 1.84-1.84S19.8 1.16 18.78 1.16c-.73 0-1.38.43-1.68 1.07l-4.83-1.12c-.22-.05-.45.06-.52.28L10.36 5.8C7.9 5.86 5.6 6.5 3.92 7.52c-.56-.75-1.45-1.22-2.47-1.22-1.65 0-3 1.35-3 3 0 .96.47 1.84 1.2 2.4-.1.37-.15.75-.15 1.14 0 3.74 4.39 6.78 9.77 6.78 5.38 0 9.76-3.04 9.76-6.78 0-.39-.05-.77-.15-1.14.73-.55 1.2-1.43 1.2-2.4M5.1 13.5c0-1 1-1.8 2.2-1.8s2.2.8 2.2 1.8c0 1-1 1.8-2.2 1.8s-2.2-.8-2.2-1.8m11.6 4.3c-1.8 1.8-5.2 1.8-7 0-.22-.22-.22-.58 0-.8.22-.22.58-.22.8 0 1.38 1.38 4.02 1.38 5.4 0 .22-.22.58-.22.8 0 .22.22.58 0 .8M14.5 15.3c-1.2 0-2.2-.8-2.2-1.8s1-1.8 2.2-1.8 2.2.8 2.2 1.8-1 1.8-2.2 1.8z" />
                          </svg>
                          <span className="text-sm font-semibold text-white">Post to Reddit r/{subreddit}</span>
                          {redditLaunched && (
                            <span className="text-[10px] bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded border border-emerald-500/20 font-bold">Opened</span>
                          )}
                        </div>
                        <p className="text-xs text-slate-400 font-medium mt-1">
                          Title: <span className="text-slate-300 font-normal">"{title}"</span>
                        </p>
                      </div>
                      <button
                        onClick={() => {
                          window.open(`https://www.reddit.com/r/${subreddit}/submit?title=${encodeURIComponent(title)}&text=${encodeURIComponent(body)}`, "_blank");
                          setRedditLaunched(true);
                        }}
                        className={`px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                          redditLaunched 
                            ? "bg-emerald-600 hover:bg-emerald-500 text-white" 
                            : "bg-orange-600 hover:bg-orange-500 text-white"
                        }`}
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        {redditLaunched ? "Launch Again" : "Launch on Reddit"}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Complete & Log Button */}
              <div className="pt-4 border-t border-white/5 flex flex-col sm:flex-row sm:justify-between items-center gap-4">
                <span className="text-xs text-slate-500 text-center sm:text-left">
                  Note: Make sure to click the launch links above to post, then click below to log this draft in your local history!
                </span>
                <button
                  onClick={handleMarkAsPublishedLocal}
                  className="w-full sm:w-auto px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold rounded-xl cursor-pointer transition-all glow-green flex items-center justify-center gap-2 shrink-0"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Confirm & Log to History
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
