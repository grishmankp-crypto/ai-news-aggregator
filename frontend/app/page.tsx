"use client";

import { useEffect, useMemo, useState } from "react";

const INTERESTS = [
  "Large Language Models (LLMs)",
  "Computer Vision",
  "Robotics & Autonomous Systems",
  "AI Research Papers",
  "Open-Source AI Tools",
  "AI for Web Development",
  "Machine Learning Ops (MLOps)",
  "Generative AI & Creative AI",
];

type DigestItem = {
  id: string;
  article_type: string;
  url: string;
  title: string;
  summary: string;
  created_at: string;
};

type OverviewData = {
  digests: DigestItem[];
  stats: {
    totalDigests: number;
    activeSubscribers: number;
    sourceCounts: Record<string, number>;
    lastDelivery: {
      sentAt: string;
      status: string;
      articlesCount: number;
    } | null;
  };
};

const SOURCE_LABELS: Record<string, string> = {
  all: "All Sources",
  openai: "OpenAI",
  anthropic: "Anthropic",
  hackernews: "Hacker News",
  youtube: "YouTube",
};

const SOURCE_BADGE_STYLE: Record<string, string> = {
  openai: "bg-zinc-900 text-white",
  anthropic: "bg-amber-950/10 text-amber-900 border border-amber-900/20",
  hackernews: "bg-orange-600/10 text-orange-800 border border-orange-700/20",
  youtube: "bg-rose-700/10 text-rose-800 border border-rose-700/20",
};

function formatShortDate(isoString: string | null | undefined): string {
  if (!isoString) return "—";
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatRelativeTime(isoString: string | null | undefined): string {
  if (!isoString) return "Pending";
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return "Pending";
  const diffMs = Date.now() - d.getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  if (diffHours < 1) return "Just now";
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 30) return `${diffDays}d ago`;
  return formatShortDate(isoString);
}

export default function Home() {
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(true);
  const [activeSource, setActiveSource] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [activeView, setActiveView] = useState<"feed" | "architecture">("feed");

  // Subscription form state
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [interests, setInterests] = useState<string[]>([
    "Large Language Models (LLMs)",
    "AI Research Papers",
    "Open-Source AI Tools",
  ]);
  const [status, setStatus] = useState<{
    type: "success" | "error" | null;
    message: string;
  }>({ type: null, message: "" });
  const [submitting, setSubmitting] = useState(false);

  const fetchOverview = async () => {
    try {
      const res = await fetch("/api/overview", { cache: "no-store" });
      if (res.ok) {
        const data: OverviewData = await res.json();
        setOverview(data);
      }
    } catch {
      // Keep UI usable even if overview fetch fails
    } finally {
      setLoadingOverview(false);
    }
  };

  useEffect(() => {
    fetchOverview();
  }, []);

  const filteredDigests = useMemo(() => {
    const items = overview?.digests ?? [];
    return items.filter((item) => {
      const matchesSource =
        activeSource === "all" ||
        item.article_type.toLowerCase() === activeSource;
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q);
      return matchesSource && matchesQuery;
    });
  }, [overview, activeSource, searchQuery]);

  const toggleInterest = (interest: string) => {
    setInterests((prev) =>
      prev.includes(interest)
        ? prev.filter((i) => i !== interest)
        : [...prev, interest]
    );
  };

  const toggleAllInterests = () => {
    if (interests.length === INTERESTS.length) {
      setInterests([]);
    } else {
      setInterests([...INTERESTS]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || interests.length === 0) {
      setStatus({
        type: "error",
        message: "Enter your name, email, and select at least one topic.",
      });
      return;
    }

    setSubmitting(true);
    setStatus({ type: null, message: "" });

    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), email: email.trim(), interests }),
      });

      const data = await res.json();
      if (res.ok) {
        setStatus({
          type: "success",
          message:
            data.message ||
            "Subscribed. Your first personalized digest arrives at 08:30 IST.",
        });
        setName("");
        setEmail("");
        fetchOverview();
      } else {
        setStatus({
          type: "error",
          message: data.message || "Could not subscribe. Please try again.",
        });
      }
    } catch {
      setStatus({
        type: "error",
        message: "Network error. Please try again in a moment.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const stats = overview?.stats;
  const latestDigestDate = overview?.digests?.[0]?.created_at;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Masthead */}
      <header className="border-b border-zinc-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-baseline gap-3">
            <span className="text-lg font-bold tracking-tight text-zinc-950">
              AI RADAR
            </span>
            <span className="text-xs font-mono text-zinc-500 border-l border-zinc-200 pl-3">
              Multi-Agent Daily Briefing
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-600">
            <span className="inline-flex items-center gap-1.5 font-mono">
              <span
                className={`h-2 w-2 rounded-full ${
                  stats && stats.totalDigests > 0
                    ? "bg-emerald-600"
                    : "bg-zinc-400"
                }`}
              />
              {latestDigestDate
                ? `Updated ${formatRelativeTime(latestDigestDate)}`
                : "Connecting to Neon DB"}
            </span>
            <span className="hidden sm:inline text-zinc-300">|</span>
            <span className="font-mono text-zinc-500">
              Cron: 08:30 IST daily
            </span>
            <a
              href="#subscribe"
              className="sm:hidden inline-flex items-center px-3 py-1.5 rounded-md bg-zinc-900 text-white font-medium"
            >
              Subscribe
            </a>
          </div>
        </div>
      </header>

      {/* Editorial Intro + Telemetry Strip */}
      <section className="border-b border-zinc-200 bg-white/70">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 md:py-10">
          <div className="max-w-3xl">
            <p className="text-xs font-mono uppercase tracking-wider text-zinc-500 mb-2">
              OpenAI · Anthropic · Hacker News · YouTube Research
            </p>
            <h1 className="text-3xl md:text-4xl font-semibold tracking-tight text-zinc-950 leading-tight">
              Signal from the AI engineering cycle, summarized once a day.
            </h1>
            <p className="mt-3 text-base text-zinc-600 leading-relaxed">
              Every morning, a three-stage agent pipeline scrapes primary
              research blogs, engineering posts, and technical talks, summarizes
              them into concise briefs, and ranks each edition against your
              selected topics.
            </p>
          </div>

          {/* 4-cell hairline telemetry strip */}
          <div className="mt-7 grid grid-cols-2 md:grid-cols-4 border border-zinc-200 bg-white rounded-lg divide-y md:divide-y-0 md:divide-x divide-zinc-200 overflow-hidden">
            <div className="p-4">
              <div className="text-xs font-mono text-zinc-500">
                DIGESTS INDEXED
              </div>
              <div className="mt-1 text-2xl font-semibold tabular-nums text-zinc-950">
                {loadingOverview ? "—" : stats?.totalDigests ?? 0}
              </div>
            </div>
            <div className="p-4">
              <div className="text-xs font-mono text-zinc-500">
                ACTIVE READERS
              </div>
              <div className="mt-1 text-2xl font-semibold tabular-nums text-zinc-950">
                {loadingOverview ? "—" : stats?.activeSubscribers ?? 0}
              </div>
            </div>
            <div className="p-4">
              <div className="text-xs font-mono text-zinc-500">
                SOURCES TRACKED
              </div>
              <div className="mt-1 text-2xl font-semibold tabular-nums text-zinc-950">
                4
              </div>
            </div>
            <div className="p-4">
              <div className="text-xs font-mono text-zinc-500">
                LAST DISPATCH
              </div>
              <div className="mt-1 text-sm font-medium text-zinc-900 truncate">
                {loadingOverview
                  ? "—"
                  : stats?.lastDelivery
                  ? `${formatShortDate(stats.lastDelivery.sentAt)} · ${
                      stats.lastDelivery.status
                    }`
                  : "No dispatches logged"}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Workspace */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Live Digests or Architecture */}
          <div className="lg:col-span-7 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-zinc-200">
              <div className="flex items-center gap-1 bg-zinc-200/70 p-1 rounded-md w-fit">
                <button
                  type="button"
                  onClick={() => setActiveView("feed")}
                  className={`px-3 py-1.5 text-xs font-medium rounded transition ${
                    activeView === "feed"
                      ? "bg-white text-zinc-950 shadow-sm"
                      : "text-zinc-600 hover:text-zinc-900"
                  }`}
                >
                  Latest Briefing
                </button>
                <button
                  type="button"
                  onClick={() => setActiveView("architecture")}
                  className={`px-3 py-1.5 text-xs font-medium rounded transition ${
                    activeView === "architecture"
                      ? "bg-white text-zinc-950 shadow-sm"
                      : "text-zinc-600 hover:text-zinc-900"
                  }`}
                >
                  Pipeline Architecture
                </button>
              </div>

              {activeView === "feed" && (
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter topics or keywords..."
                  className="w-full sm:w-56 px-3 py-1.5 text-xs bg-white border border-zinc-200 rounded-md focus:outline-none focus:border-zinc-400"
                />
              )}
            </div>

            {activeView === "feed" ? (
              <>
                {/* Source Filter Pills */}
                <div className="flex flex-wrap gap-1.5">
                  {Object.entries(SOURCE_LABELS).map(([key, label]) => {
                    const count =
                      key === "all"
                        ? overview?.digests?.length ?? 0
                        : overview?.digests?.filter(
                            (d) => d.article_type.toLowerCase() === key
                          ).length ?? 0;
                    const isSelected = activeSource === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setActiveSource(key)}
                        className={`px-2.5 py-1 text-xs rounded-md border transition font-medium ${
                          isSelected
                            ? "bg-zinc-900 text-white border-zinc-900"
                            : "bg-white text-zinc-700 border-zinc-200 hover:border-zinc-300"
                        }`}
                      >
                        {label}
                        <span
                          className={`ml-1.5 font-mono text-[11px] ${
                            isSelected ? "text-zinc-300" : "text-zinc-400"
                          }`}
                        >
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Digest Feed List */}
                <div className="bg-white border border-zinc-200 rounded-lg divide-y divide-zinc-200">
                  {loadingOverview ? (
                    <div className="p-6 space-y-4">
                      {[1, 2, 3].map((n) => (
                        <div key={n} className="animate-pulse space-y-2">
                          <div className="h-3 w-24 bg-zinc-200 rounded" />
                          <div className="h-5 w-3/4 bg-zinc-200 rounded" />
                          <div className="h-3 w-full bg-zinc-100 rounded" />
                        </div>
                      ))}
                    </div>
                  ) : filteredDigests.length === 0 ? (
                    <div className="p-8 text-center text-sm text-zinc-500">
                      No matching digests found for the selected filter.
                    </div>
                  ) : (
                    filteredDigests.map((item) => {
                      const typeKey = item.article_type.toLowerCase();
                      const badgeStyle =
                        SOURCE_BADGE_STYLE[typeKey] ||
                        "bg-zinc-100 text-zinc-700";
                      return (
                        <article
                          key={item.id}
                          className="p-5 hover:bg-zinc-50/70 transition"
                        >
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono uppercase tracking-wide ${badgeStyle}`}
                            >
                              {SOURCE_LABELS[typeKey] || item.article_type}
                            </span>
                            <span className="text-xs font-mono text-zinc-400">
                              {formatShortDate(item.created_at)}
                            </span>
                          </div>

                          <h2 className="text-base font-semibold text-zinc-950 leading-snug">
                            <a
                              href={item.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="hover:underline decoration-zinc-400 underline-offset-4"
                            >
                              {item.title}
                            </a>
                          </h2>

                          <p className="mt-2 text-sm text-zinc-600 leading-relaxed">
                            {item.summary}
                          </p>

                          <div className="mt-3">
                            <a
                              href={item.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center text-xs font-medium text-blue-700 hover:text-blue-800"
                            >
                              Read primary source ↗
                            </a>
                          </div>
                        </article>
                      );
                    })
                  )}
                </div>
              </>
            ) : (
              /* Pipeline Architecture Tab */
              <div className="bg-white border border-zinc-200 rounded-lg p-6 space-y-6">
                <div>
                  <h2 className="text-base font-semibold text-zinc-950">
                    How the Daily Pipeline Runs
                  </h2>
                  <p className="mt-1 text-sm text-zinc-600">
                    Designed to operate on a zero-cost serverless stack while
                    scaling cleanly across subscribers with O(1) LLM ranking
                    calls.
                  </p>
                </div>

                <ol className="space-y-4 border-l border-zinc-200 ml-2 pl-5">
                  <li className="relative">
                    <span className="absolute -left-[25px] top-1 h-2.5 w-2.5 rounded-full bg-zinc-900" />
                    <div className="text-xs font-mono text-zinc-500">
                      01 · INGESTION (72H ROLLING WINDOW)
                    </div>
                    <div className="text-sm font-medium text-zinc-900 mt-0.5">
                      Multi-Source Scrapers → Neon PostgreSQL
                    </div>
                    <p className="text-xs text-zinc-600 mt-1 leading-relaxed">
                      Pulls OpenAI RSS, Anthropic research feeds, YouTube AI
                      channel transcripts, and top AI stories from Hacker News
                      Algolia API, deduplicated by GUID/ID.
                    </p>
                  </li>

                  <li className="relative">
                    <span className="absolute -left-[25px] top-1 h-2.5 w-2.5 rounded-full bg-zinc-700" />
                    <div className="text-xs font-mono text-zinc-500">
                      02 · AGENT 1 — DIGEST AGENT
                    </div>
                    <div className="text-sm font-medium text-zinc-900 mt-0.5">
                      Structured Technical Summarization
                    </div>
                    <p className="text-xs text-zinc-600 mt-1 leading-relaxed">
                      Converts long transcripts and research articles into
                      Pydantic-validated 2–3 sentence technical summaries via
                      Groq inference with automatic retry and model fallback.
                    </p>
                  </li>

                  <li className="relative">
                    <span className="absolute -left-[25px] top-1 h-2.5 w-2.5 rounded-full bg-zinc-500" />
                    <div className="text-xs font-mono text-zinc-500">
                      03 · AGENT 2 — CURATOR AGENT
                    </div>
                    <div className="text-sm font-medium text-zinc-900 mt-0.5">
                      Shared Global Ranking + Per-User Interest Filter
                    </div>
                    <p className="text-xs text-zinc-600 mt-1 leading-relaxed">
                      Ranks the candidate pool once globally (O(1) LLM call) and
                      re-scores per reader using their selected interests,
                      avoiding N× rate-limit bottlenecks.
                    </p>
                  </li>

                  <li className="relative">
                    <span className="absolute -left-[25px] top-1 h-2.5 w-2.5 rounded-full bg-emerald-600" />
                    <div className="text-xs font-mono text-zinc-500">
                      04 · AGENT 3 — EMAIL AGENT & DELIVERY
                    </div>
                    <div className="text-sm font-medium text-zinc-900 mt-0.5">
                      Personalized Intro + Resend / Gmail SMTP Fallback
                    </div>
                    <p className="text-xs text-zinc-600 mt-1 leading-relaxed">
                      Renders responsive HTML newsletters with one-click
                      unsubscribe links and logs delivery telemetry to{" "}
                      <code className="font-mono text-[11px] bg-zinc-100 px-1 py-0.5 rounded">
                        email_logs
                      </code>
                      .
                    </p>
                  </li>
                </ol>

                {stats && (
                  <div className="pt-4 border-t border-zinc-200 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    {Object.entries(stats.sourceCounts).map(([src, cnt]) => (
                      <div
                        key={src}
                        className="p-3 bg-zinc-50 border border-zinc-200 rounded-md"
                      >
                        <div className="font-mono uppercase text-zinc-500">
                          {src}
                        </div>
                        <div className="mt-1 text-base font-semibold text-zinc-900 tabular-nums">
                          {cnt} digests
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Column: Subscription Form (Sticky) */}
          <aside id="subscribe" className="lg:col-span-5 lg:sticky lg:top-6">
            <div className="bg-white border border-zinc-200 rounded-lg p-6">
              <div className="border-b border-zinc-200 pb-4 mb-5">
                <h2 className="text-lg font-semibold text-zinc-950">
                  Subscribe to the Daily Edition
                </h2>
                <p className="mt-1 text-xs text-zinc-600">
                  Delivered daily at 08:30 IST. Tailored to the topics you
                  choose below.
                </p>
              </div>

              {status.message && (
                <div
                  className={`mb-5 p-3.5 rounded-md text-xs leading-relaxed border ${
                    status.type === "success"
                      ? "bg-emerald-50 text-emerald-900 border-emerald-200"
                      : "bg-red-50 text-red-900 border-red-200"
                  }`}
                >
                  {status.message}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="name"
                    className="block text-xs font-medium text-zinc-700 mb-1"
                  >
                    Full Name
                  </label>
                  <input
                    type="text"
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Grishmank Parate"
                    className="w-full px-3 py-2 text-sm bg-white border border-zinc-300 rounded-md focus:outline-none focus:border-zinc-900 transition"
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="email"
                    className="block text-xs font-medium text-zinc-700 mb-1"
                  >
                    Email Address
                  </label>
                  <input
                    type="email"
                    id="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.com"
                    className="w-full px-3 py-2 text-sm bg-white border border-zinc-300 rounded-md focus:outline-none focus:border-zinc-900 transition"
                    required
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-medium text-zinc-700">
                      Focus Topics ({interests.length}/{INTERESTS.length})
                    </span>
                    <button
                      type="button"
                      onClick={toggleAllInterests}
                      className="text-xs font-mono text-zinc-500 hover:text-zinc-900 underline underline-offset-2"
                    >
                      {interests.length === INTERESTS.length
                        ? "Clear all"
                        : "Select all"}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-1.5">
                    {INTERESTS.map((interest) => {
                      const checked = interests.includes(interest);
                      return (
                        <label
                          key={interest}
                          className={`flex items-center gap-2.5 px-3 py-2 rounded-md border text-xs cursor-pointer transition ${
                            checked
                              ? "border-zinc-900 bg-zinc-900/[0.03] text-zinc-950 font-medium"
                              : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleInterest(interest)}
                            className="h-3.5 w-3.5 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-900"
                          />
                          <span>{interest}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 px-4 rounded-md bg-zinc-950 hover:bg-zinc-800 text-white text-sm font-medium transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submitting ? "Saving subscription..." : "Subscribe"}
                </button>

                <p className="text-[11px] text-zinc-500 text-center pt-1">
                  Stored in Neon PostgreSQL. Unsubscribe anytime in one click.
                </p>
              </form>
            </div>
          </aside>
        </div>
      </main>

      <footer className="border-t border-zinc-200 bg-white mt-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-zinc-500">
          <span>AI Radar · Multi-Agent News Aggregator</span>
          <span className="font-mono">
            Next.js · Neon PostgreSQL · Groq · GitHub Actions
          </span>
        </div>
      </footer>
    </div>
  );
}
