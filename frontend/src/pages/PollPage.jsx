import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api';

function getVoterId() {
  let id = localStorage.getItem('voter_id');
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem('voter_id', id);
  }
  return id;
}

export default function PollPage() {
  const { id } = useParams();
  const [poll, setPoll] = useState(null);
  const [votes, setVotes] = useState({});
  const [total, setTotal] = useState(0);
  const [hasVoted, setHasVoted] = useState(!!localStorage.getItem(`voted_${id}`));
  const [selectedIdx, setSelectedIdx] = useState(() => {
    const saved = localStorage.getItem(`voted_opt_${id}`);
    return saved !== null ? Number(saved) : null;
  });
  const [error, setError] = useState('');
  const [live, setLive] = useState(false);
  const [pulseIsland, setPulseIsland] = useState(false);
  const [copied, setCopied] = useState(false);
  const [spot, setSpot] = useState({ x: 50, y: 50 });

  useEffect(() => {
    api.get(`/polls/${id}`)
      .then((res) => {
        setPoll(res.data);
        setVotes(res.data.votes || {});
        setTotal(res.data.total || 0);
      })
      .catch(() => setError('Poll not found'));

    const wsBase = import.meta.env.VITE_WS_URL || 'ws://localhost:8080/api';
    const ws = new WebSocket(`${wsBase}/polls/${id}/ws`);

    ws.onopen = () => setLive(true);
    ws.onclose = () => setLive(false);
    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      setVotes(data.votes);
      setTotal(data.total);
      setPulseIsland(true);
      setTimeout(() => setPulseIsland(false), 1600);
    };

    return () => ws.close();
  }, [id]);

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setSpot({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
    });
  };

  const handleVote = async (optionIndex) => {
    setError('');
    try {
      const { data } = await api.post(`/polls/${id}/vote`, {
        option_index: optionIndex,
        voter_id: getVoterId(),
      });
      setVotes(data.votes);
      setTotal(data.total);
      setHasVoted(true);
      setSelectedIdx(optionIndex);
      localStorage.setItem(`voted_${id}`, 'true');
      localStorage.setItem(`voted_opt_${id}`, String(optionIndex));
    } catch (err) {
      setError(err.response?.data?.error || 'Could not record vote');
      if (err.response?.status === 409) {
        setHasVoted(true);
      }
    }
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (error && !poll) {
    return (
      <div className="min-h-screen bg-[#050507] text-white flex flex-col items-center justify-center p-4">
        <div className="apple-glass rounded-[28px] p-8 text-center max-w-sm">
          <p className="text-rose-300 font-medium mb-4">{error}</p>
          <Link
            to="/"
            className="inline-block px-5 py-2 rounded-full bg-white text-black text-sm font-semibold"
          >
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  if (!poll) {
    return (
      <div className="min-h-screen bg-[#050507] text-white/60 flex items-center justify-center">
        <div className="px-5 py-2.5 rounded-full bg-black border border-white/15 text-sm flex items-center gap-2.5">
          <span className="w-2 h-2 rounded-full bg-sky-400 animate-ping" />
          Connecting to Live Room...
        </div>
      </div>
    );
  }

  const maxVotes = Math.max(0, ...poll.options.map((_, i) => votes[String(i)] || 0));

  return (
    <div className="relative min-h-screen bg-[#050507] text-[#f5f5f7] flex flex-col items-center justify-center p-4 sm:p-6 overflow-hidden">
      {/* Ambient Aurora Mesh */}
      <div className="pointer-events-none absolute -top-36 -left-24 w-[480px] h-[480px] rounded-full bg-sky-500/20 blur-[140px] animate-aura-1" />
      <div className="pointer-events-none absolute -bottom-36 -right-24 w-[480px] h-[480px] rounded-full bg-indigo-600/25 blur-[140px] animate-aura-2" />

      {/* Apple Dynamic Island Telemetry Pill */}
      <div className="relative z-20 mb-6">
        <div
          className={`flex items-center gap-3 bg-black/95 border border-white/15 rounded-full shadow-[0_14px_34px_rgba(0,0,0,0.85)] transition-all duration-500 ${
            pulseIsland ? 'px-6 py-2.5 scale-105 border-sky-400/50' : 'px-4 py-2 scale-100'
          }`}
        >
          <span className="relative flex h-2.5 w-2.5">
            {live && (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            )}
            <span
              className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                live ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
            />
          </span>
          <span className="text-[12px] font-medium tracking-tight text-white/90">
            {pulseIsland ? 'Live vote synced' : live ? 'Live Stream' : 'Reconnecting...'}
          </span>
          <span className="h-3 w-[1px] bg-white/15" />
          <span className="text-[12px] font-semibold text-sky-300 tabular-nums">
            {total} {total === 1 ? 'vote' : 'votes'}
          </span>
        </div>
      </div>

      {/* Main visionOS Glass Poll Platter */}
      <div
        onMouseMove={handleMouseMove}
        className="relative w-full max-w-xl apple-glass rounded-[32px] p-6 sm:p-9 overflow-hidden"
      >
        {/* Interactive Glass Reflection */}
        <div
          className="pointer-events-none absolute inset-0 opacity-65"
          style={{
            background: `radial-gradient(380px circle at ${spot.x}% ${spot.y}%, rgba(255,255,255,0.08), transparent 70%)`,
          }}
        />

        {/* Top Bar inside Platter */}
        <div className="relative flex items-center justify-between gap-2 mb-6">
          <Link
            to="/dashboard"
            className="text-[12px] font-medium text-white/50 hover:text-white transition"
          >
            ← Dashboard
          </Link>
          <button
            onClick={handleShare}
            className="px-3.5 py-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.15] border border-white/10 text-[12px] font-medium text-white/90 transition active:scale-95"
          >
            {copied ? '✓ Copied Link' : 'Share Poll'}
          </button>
        </div>

        <h1 className="relative text-[24px] sm:text-[28px] font-semibold tracking-tight leading-snug text-white mb-7">
          {poll.question}
        </h1>

        {error && (
          <div className="relative mb-5 px-4 py-3 rounded-[14px] bg-rose-500/15 border border-rose-400/30 text-rose-200 text-[13px]">
            {error}
          </div>
        )}

        {/* Tactile Liquid-Fill Option Pills */}
        <div className="relative space-y-3">
          {poll.options.map((opt, idx) => {
            const count = votes[String(idx)] || 0;
            const pct = total > 0 ? Math.round((count / total) * 100) : 0;
            const isSelected = selectedIdx === idx;
            const isLeading = total > 0 && count === maxVotes && count > 0;

            return (
              <button
                key={idx}
                disabled={hasVoted}
                onClick={() => handleVote(idx)}
                className={`group w-full text-left relative overflow-hidden rounded-[20px] p-4 sm:p-[18px] transition-all duration-300 ${
                  isSelected
                    ? 'bg-white/[0.09] border border-sky-400/60 shadow-[0_0_24px_rgba(56,189,248,0.18)]'
                    : 'bg-white/[0.045] hover:bg-white/[0.08] border border-white/10 hover:border-white/25'
                } disabled:cursor-default active:scale-[0.99]`}
              >
                {/* Liquid Gradient Fill Bar */}
                <div
                  className={`spring-bar absolute inset-y-0 left-0 ${
                    isLeading
                      ? 'bg-gradient-to-r from-sky-500/35 via-blue-500/30 to-indigo-500/35 border-r border-sky-300/40'
                      : 'bg-gradient-to-r from-white/[0.12] to-white/[0.06] border-r border-white/20'
                  }`}
                  style={{ width: `${pct}%` }}
                />

                <div className="relative flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {/* Apple Radio / Checkmark Circle */}
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 transition-all ${
                        isSelected
                          ? 'bg-sky-400 text-slate-950 shadow-[0_0_12px_rgba(56,189,248,0.7)]'
                          : 'bg-white/[0.08] border border-white/15 text-white/65 group-hover:border-white/40'
                      }`}
                    >
                      {isSelected ? '✓' : String.fromCharCode(65 + idx)}
                    </span>

                    <span className="font-medium text-[15px] sm:text-[16px] text-white truncate">
                      {opt}
                    </span>

                    {isLeading && (
                      <span className="hidden sm:inline-block text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-sky-400/20 text-sky-200 border border-sky-300/30 shrink-0">
                        Leading
                      </span>
                    )}
                  </div>

                  <div className="flex items-baseline gap-2 shrink-0 tabular-nums">
                    <span className="text-[16px] font-semibold text-white">{pct}%</span>
                    <span className="text-[12px] text-white/45">({count})</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Footer Status */}
        <div className="relative mt-7 pt-4 border-t border-white/[0.08] flex items-center justify-between text-[12px] text-white/45">
          <span>
            {hasVoted ? 'Your vote is locked in' : 'Tap an option to cast your vote'}
          </span>
          <span className="text-white/35">Real-time WebSocket</span>
        </div>
      </div>
    </div>
  );
}
