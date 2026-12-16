import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';

export default function Dashboard() {
  const { email, logout } = useAuth();
  const navigate = useNavigate();

  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [polls, setPolls] = useState([]);
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    api.get('/my-polls')
      .then((res) => setPolls(Array.isArray(res.data) ? res.data : []))
      .catch(() => {});
  }, []);

  const addOption = () => {
    if (options.length < 10) setOptions([...options, '']);
  };

  const updateOption = (index, value) => {
    const updated = [...options];
    updated[index] = value;
    setOptions(updated);
  };

  const removeOption = (index) => {
    if (options.length > 2) {
      setOptions(options.filter((_, i) => i !== index));
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    const cleanOptions = options.map((o) => o.trim()).filter(Boolean);
    if (cleanOptions.length < 2) {
      setError('Please enter at least 2 options.');
      return;
    }

    setCreating(true);
    try {
      const { data } = await api.post('/polls', {
        question: question.trim(),
        options: cleanOptions,
      });
      setPolls([data.poll, ...polls]);
      setQuestion('');
      setOptions(['', '']);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create poll');
    } finally {
      setCreating(false);
    }
  };

  const copyLink = (id) => {
    const url = `${window.location.origin}/poll/${id}`;
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="relative min-h-screen bg-[#050507] text-[#f5f5f7] px-4 py-8 sm:px-8 overflow-hidden">
      {/* Ambient Aurora Lights */}
      <div className="pointer-events-none fixed -top-40 left-1/4 w-[520px] h-[520px] rounded-full bg-sky-500/15 blur-[150px] animate-aura-1" />
      <div className="pointer-events-none fixed -bottom-40 right-1/4 w-[520px] h-[520px] rounded-full bg-indigo-600/20 blur-[150px] animate-aura-2" />

      <div className="relative max-w-3xl mx-auto">
        {/* visionOS Floating Top Bar */}
        <header className="apple-glass rounded-full px-5 py-3 mb-10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center shadow-[0_4px_14px_rgba(56,189,248,0.4)]">
              <svg className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 19h16M7 15V9m5 6V5m5 10v-4" />
              </svg>
            </div>
            <div>
              <h1 className="text-[15px] font-semibold tracking-tight leading-tight">LivePoll Studio</h1>
              <p className="text-[12px] text-white/50 truncate max-w-[180px] sm:max-w-xs">{email}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.06] border border-white/10 text-[12px] text-white/70 tabular-nums">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              {polls.length} {polls.length === 1 ? 'Poll' : 'Polls'}
            </span>
            <button
              onClick={() => { logout(); navigate('/'); }}
              className="px-4 py-1.5 text-[13px] font-medium rounded-full bg-white/[0.08] hover:bg-white/[0.15] border border-white/10 text-white/90 transition active:scale-95"
            >
              Sign Out
            </button>
          </div>
        </header>

        {/* Frosted Poll Composer Platter */}
        <section className="apple-glass rounded-[30px] p-6 sm:p-8 mb-10">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-[20px] font-semibold tracking-tight">New Live Poll</h2>
              <p className="text-[13px] text-white/50">Broadcast a question and watch votes stream in real time</p>
            </div>
            <span className="text-[11px] font-medium px-3 py-1 rounded-full bg-sky-400/15 text-sky-300 border border-sky-400/25">
              Instant Sync
            </span>
          </div>

          {error && (
            <div className="mb-5 px-4 py-3 rounded-[14px] bg-rose-500/15 border border-rose-400/30 text-rose-200 text-[13px]">
              {error}
            </div>
          )}

          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <input
                type="text"
                required
                minLength={3}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="What would you like to ask?"
                className="w-full px-4 py-3.5 rounded-[16px] apple-input text-[16px] font-medium text-white placeholder-white/35"
              />
            </div>

            <div className="space-y-2.5">
              {options.map((opt, idx) => (
                <div key={idx} className="flex items-center gap-2.5 group">
                  <span className="w-7 h-7 rounded-full bg-white/[0.07] border border-white/10 text-[12px] font-semibold text-white/60 flex items-center justify-center shrink-0 tabular-nums">
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <input
                    type="text"
                    required
                    value={opt}
                    onChange={(e) => updateOption(idx, e.target.value)}
                    placeholder={`Choice ${idx + 1}`}
                    className="flex-1 px-4 py-2.5 rounded-[14px] apple-input text-[14px] text-white placeholder-white/30"
                  />
                  {options.length > 2 && (
                    <button
                      type="button"
                      onClick={() => removeOption(idx)}
                      aria-label="Remove choice"
                      className="w-9 h-9 rounded-full bg-white/[0.05] hover:bg-rose-500/20 border border-white/10 text-white/45 hover:text-rose-300 flex items-center justify-center transition"
                    >
                      ✕
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/[0.08]">
              <button
                type="button"
                onClick={addOption}
                disabled={options.length >= 10}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-[13px] font-medium text-sky-300 transition disabled:opacity-40"
              >
                <span className="text-base leading-none">+</span> Add Choice
              </button>

              <button
                type="submit"
                disabled={creating}
                className="px-6 py-2.5 rounded-full bg-gradient-to-b from-sky-400 to-blue-600 hover:from-sky-300 hover:to-blue-500 active:scale-[0.98] text-white text-[14px] font-semibold shadow-[0_8px_24px_-4px_rgba(37,99,235,0.55),inset_0_1px_0_rgba(255,255,255,0.35)] transition-all disabled:opacity-50"
              >
                {creating ? 'Launching...' : 'Launch Live Poll'}
              </button>
            </div>
          </form>
        </section>

        {/* Saved Polls Grid */}
        <section>
          <div className="flex items-center justify-between mb-4 px-1">
            <h2 className="text-[18px] font-semibold tracking-tight">Your Active Rooms</h2>
            <span className="text-[12px] text-white/45">Share link to invite voters</span>
          </div>

          {polls.length === 0 ? (
            <div className="apple-glass-card rounded-[24px] p-10 text-center">
              <p className="text-[15px] text-white/60">No polls launched yet.</p>
              <p className="text-[13px] text-white/40 mt-1">Create your first live room above to generate a shareable link.</p>
            </div>
          ) : (
            <div className="grid gap-3.5 sm:grid-cols-2">
              {polls.map((poll) => (
                <div
                  key={poll.id}
                  className="apple-glass-card hover:bg-white/[0.07] rounded-[24px] p-5 flex flex-col justify-between gap-4 transition-all duration-300"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-300 bg-emerald-400/10 border border-emerald-400/20 px-2.5 py-0.5 rounded-full">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        Live Room
                      </span>
                      <span className="text-[12px] text-white/45 tabular-nums">
                        {poll.options.length} choices
                      </span>
                    </div>
                    <h3 className="text-[16px] font-semibold tracking-tight text-white line-clamp-2">
                      {poll.question}
                    </h3>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-white/[0.07]">
                    <button
                      onClick={() => copyLink(poll.id)}
                      className="flex-1 py-2 px-3 rounded-full bg-white/[0.07] hover:bg-white/[0.13] border border-white/10 text-[13px] font-medium text-white/90 transition active:scale-95"
                    >
                      {copiedId === poll.id ? '✓ Link Copied' : 'Share Link'}
                    </button>
                    <Link
                      to={`/poll/${poll.id}`}
                      className="py-2 px-4 rounded-full bg-white text-black hover:bg-white/90 text-[13px] font-semibold transition active:scale-95"
                    >
                      Open ↗
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
