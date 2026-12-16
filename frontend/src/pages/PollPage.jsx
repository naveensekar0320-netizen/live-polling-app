import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Share2, Check } from 'lucide-react';
import api from '../api';

export default function PollPage() {
  const { id } = useParams();

  const [poll, setPoll] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [votedIndex, setVotedIndex] = useState(() => {
    const saved = localStorage.getItem(`voted_${id}`);
    return saved !== null ? Number(saved) : null;
  });
  const [submitting, setSubmitting] = useState(false);
  const [wsConnected, setWsConnected] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const loadPoll = async () => {
      try {
        setLoading(true);
        const res = await api.get(`/polls/${id}`);
        if (isMounted) {
          setPoll(res.data?.poll || res.data);
          setError('');
        }
      } catch (err) {
        if (isMounted) {
          setError(err.response?.data?.error || 'Poll not found.');
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadPoll();

    // Connect real-time WebSocket stream
    const wsBase = (import.meta.env.VITE_WS_URL || 'ws://localhost:8080/api').replace(/\/+$/, '');
    const ws = new WebSocket(`${wsBase}/polls/${id}/ws`);

    ws.onopen = () => {
      if (isMounted) setWsConnected(true);
    };

    ws.onmessage = (event) => {
      try {
        const incoming = JSON.parse(event.data);
        const updatedPoll = incoming?.poll || incoming;
        if (updatedPoll && updatedPoll.options && isMounted) {
          setPoll(updatedPoll);
        }
      } catch (e) {
        console.error('WebSocket message parse error:', e);
      }
    };

    ws.onclose = () => {
      if (isMounted) setWsConnected(false);
    };

    ws.onerror = () => {
      if (isMounted) setWsConnected(false);
    };

    return () => {
      isMounted = false;
      if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
        ws.close();
      }
    };
  }, [id]);

  const handleVote = async (index) => {
    if (submitting) return;
    try {
      setSubmitting(true);
      const res = await api.post(`/polls/${id}/vote`, {
        optionIndex: index,
        option_index: index,
      });
      const updated = res.data?.poll || res.data;
      if (updated && updated.options) {
        setPoll(updated);
      }
      setVotedIndex(index);
      localStorage.setItem(`voted_${id}`, String(index));
    } catch (err) {
      console.error('Vote failed:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#07090f] text-white flex items-center justify-center">
        <div className="text-sm text-white/50">Connecting to live poll room...</div>
      </div>
    );
  }

  if (error || !poll) {
    return (
      <div className="min-h-screen bg-[#07090f] text-white flex flex-col items-center justify-center px-4">
        <p className="text-red-400 mb-4">{error || 'Unable to load poll.'}</p>
        <Link
          to="/"
          className="text-sm text-[#0A84FF] hover:underline flex items-center gap-1.5"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Link>
      </div>
    );
  }

  const normalizedOptions = (poll.options || []).map((opt, idx) => {
    if (typeof opt === 'object' && opt !== null) {
      return { text: opt.text || opt.label || `Option ${idx + 1}`, votes: opt.votes || 0 };
    }
    return { text: String(opt), votes: poll.votes?.[idx] || 0 };
  });

  const totalVotes = normalizedOptions.reduce((sum, item) => sum + item.votes, 0);

  return (
    <div className="min-h-screen bg-[#07090f] text-white px-4 py-8 flex flex-col items-center justify-center">
      {/* Dynamic Island Live Telemetry Pill */}
      <div className="mb-6 flex items-center gap-3 bg-black/80 backdrop-blur-2xl border border-white/15 rounded-full px-4 py-1.5 shadow-2xl">
        <span className="flex items-center gap-1.5 text-xs font-medium text-white/90">
          <span
            className={`w-2 h-2 rounded-full ${
              wsConnected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
            }`}
          />
          {wsConnected ? 'Live Stream' : 'Connecting'}
        </span>
        <span className="text-xs text-white/40 border-l border-white/15 pl-3">
          {totalVotes} {totalVotes === 1 ? 'vote' : 'votes'}
        </span>
      </div>

      {/* Main Frosted Glass Poll Card */}
      <div className="w-full max-w-xl bg-white/[0.03] backdrop-blur-2xl border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl">
        <div className="flex items-center justify-between mb-6">
          <Link
            to="/"
            className="flex items-center gap-1.5 text-xs font-medium text-white/50 hover:text-white transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Dashboard
          </Link>

          <button
            onClick={handleShare}
            className="flex items-center gap-1.5 text-xs font-medium bg-white/[0.07] hover:bg-white/[0.14] border border-white/10 text-white/90 px-3.5 py-1.5 rounded-full transition"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400">Link Copied</span>
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5" />
                <span>Share Poll</span>
              </>
            )}
          </button>
        </div>

        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white mb-7 leading-snug">
          {poll.question}
        </h1>

        <div className="space-y-3.5">
          {normalizedOptions.map((item, idx) => {
            const pct = totalVotes > 0 ? Math.round((item.votes / totalVotes) * 100) : 0;
            const isSelected = votedIndex === idx;

            return (
              <button
                key={idx}
                onClick={() => handleVote(idx)}
                disabled={submitting}
                className={`relative w-full text-left overflow-hidden rounded-2xl border transition-all duration-300 p-4 ${
                  isSelected
                    ? 'border-[#0A84FF] bg-[#0A84FF]/10'
                    : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.06] hover:border-white/20'
                }`}
              >
                {/* Liquid Progress Fill */}
                <div
                  className={`absolute inset-y-0 left-0 transition-all duration-500 ease-out ${
                    isSelected ? 'bg-[#0A84FF]/25' : 'bg-white/[0.07]'
                  }`}
                  style={{ width: `${pct}%` }}
                />

                <div className="relative z-10 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                        isSelected
                          ? 'bg-[#0A84FF] text-white'
                          : 'bg-white/[0.08] text-white/60'
                      }`}
                    >
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span className="font-medium text-sm sm:text-base text-white">
                      {item.text}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 text-sm">
                    <span className="font-semibold text-white">{pct}%</span>
                    <span className="text-xs text-white/45">({item.votes})</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-7 pt-4 border-t border-white/10 flex items-center justify-between text-xs text-white/40">
          <span>{votedIndex !== null ? 'Vote recorded — tap another option to change' : 'Tap an option to cast your vote'}</span>
          <span>Real-time WebSocket</span>
        </div>
      </div>
    </div>
  );
}
