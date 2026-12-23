import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Trash2, Share2, Check, LogOut, ExternalLink, BarChart3 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../api';

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [polls, setPolls] = useState([]);
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [loadingPolls, setLoadingPolls] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState(null);

  useEffect(() => {
    fetchMyPolls();
  }, []);

  const fetchMyPolls = async () => {
    try {
      setLoadingPolls(true);
      const res = await api.get('/my-polls');
      const list = Array.isArray(res.data) ? res.data : res.data?.polls || [];
      setPolls(list);
    } catch (err) {
      console.error('Failed to load polls:', err);
    } finally {
      setLoadingPolls(false);
    }
  };

  const handleOptionChange = (index, value) => {
    const updated = [...options];
    updated[index] = value;
    setOptions(updated);
  };

  const addOption = () => {
    if (options.length < 8) {
      setOptions([...options, '']);
    }
  };

  const removeOption = (index) => {
    if (options.length > 2) {
      setOptions(options.filter((_, i) => i !== index));
    }
  };

  const handleCreatePoll = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedQuestion = question.trim();
    const validOptions = options.map((opt) => opt.trim()).filter(Boolean);

    if (!trimmedQuestion) {
      setError('Please enter a poll question.');
      return;
    }
    if (validOptions.length < 2) {
      setError('Please provide at least two options.');
      return;
    }

    try {
      setCreating(true);
      const res = await api.post('/polls', {
        question: trimmedQuestion,
        options: validOptions,
      });

      const created = res.data?.poll || res.data;
      const newId = created?.id || created?._id;

      setQuestion('');
      setOptions(['', '']);

      if (newId) {
        navigate(`/poll/${newId}`);
      } else {
        fetchMyPolls();
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to launch poll. Please try again.');
    } finally {
      setCreating(false);
    }
  };

  const handleCopyLink = (pollId) => {
    const shareUrl = `${window.location.origin}/poll/${pollId}`;
    navigator.clipboard.writeText(shareUrl);
    setCopiedId(pollId);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const getTotalVotes = (poll) => {
    if (Array.isArray(poll.options)) {
      return poll.options.reduce((sum, opt, idx) => {
        if (typeof opt === 'object' && opt !== null) {
          return sum + (opt.votes || 0);
        }
        return sum + (poll.votes?.[idx] || 0);
      }, 0);
    }
    return 0;
  };

  return (
    <div className="min-h-screen bg-[#07090f] text-white px-4 py-8 flex flex-col items-center">
      <div className="w-full max-w-4xl flex items-center justify-between bg-white/5 backdrop-blur-2xl border border-white/10 rounded-full px-5 py-2.5 mb-8 shadow-2xl">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-[#0A84FF] flex items-center justify-center">
            <BarChart3 className="w-4 h-4 text-white" />
          </div>
          <span className="font-semibold tracking-tight text-sm">LivePoll Studio</span>
          {user?.email && (
            <span className="hidden sm:inline text-xs text-white/40 border-l border-white/10 pl-2.5">
              {user.email}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={logout}
          className="flex items-center gap-1.5 text-xs font-medium text-white/70 hover:text-white bg-white/10 hover:bg-white/20 px-3.5 py-1.5 rounded-full transition"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>

      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 bg-white/5 backdrop-blur-2xl border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-[#FF5F56]" />
              <span className="w-3 h-3 rounded-full bg-[#FFBD2E]" />
              <span className="w-3 h-3 rounded-full bg-[#27C93F]" />
            </div>
            <span className="text-[11px] font-medium tracking-wider uppercase text-white/40 bg-white/5 px-3 py-1 rounded-full border border-white/10">
              New Live Poll
            </span>
          </div>

          <h2 className="text-2xl font-bold tracking-tight mb-1">Launch a Poll</h2>
          <p className="text-sm text-white/50 mb-6">
            Create a room and share the link for instant WebSocket voting.
          </p>

          {error && (
            <div className="mb-4 px-4 py-3 rounded-2xl bg-red-500/15 border border-red-500/30 text-red-300 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleCreatePoll} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-white/60 mb-2">
                Poll Question
              </label>
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="e.g., Which programming language do you prefer?"
                className="w-full bg-white/5 border border-white/10 focus:border-[#0A84FF] rounded-2xl px-4 py-3 text-sm text-white placeholder-white/30 outline-none transition"
              />
            </div>

            <div className="space-y-2.5">
              <label className="block text-xs font-medium text-white/60">
                Options
              </label>
              {options.map((opt, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-full bg-white/10 border border-white/10 flex items-center justify-center text-xs font-semibold text-white/60 shrink-0">
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <input
                    type="text"
                    value={opt}
                    onChange={(e) => handleOptionChange(idx, e.target.value)}
                    placeholder={`Option ${idx + 1}`}
                    className="flex-1 bg-white/5 border border-white/10 focus:border-[#0A84FF] rounded-2xl px-4 py-2.5 text-sm text-white placeholder-white/30 outline-none transition"
                  />
                  {options.length > 2 && (
                    <button
                      type="button"
                      onClick={() => removeOption(idx)}
                      className="p-2 text-white/40 hover:text-red-400 transition"
                      title="Remove option"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={addOption}
                disabled={options.length >= 8}
                className="flex items-center gap-1.5 text-xs font-medium text-[#0A84FF] hover:text-blue-400 disabled:opacity-40 transition"
              >
                <Plus className="w-4 h-4" />
                Add Option
              </button>

              <button
                type="submit"
                disabled={creating}
                className="bg-[#0A84FF] hover:bg-blue-500 disabled:opacity-50 text-white font-semibold text-sm px-6 py-3 rounded-2xl shadow-lg shadow-blue-500/25 transition"
              >
                {creating ? 'Launching...' : 'Launch Live Poll'}
              </button>
            </div>
          </form>
        </div>

        <div className="lg:col-span-2 bg-white/5 backdrop-blur-2xl border border-white/10 rounded-3xl p-6 shadow-2xl flex flex-col">
          <h3 className="text-lg font-semibold tracking-tight mb-1">Your Polls</h3>
          <p className="text-xs text-white/45 mb-5">Open a live room or copy its share URL</p>

          {loadingPolls ? (
            <div className="text-sm text-white/40 py-8 text-center">Loading your polls...</div>
          ) : polls.length === 0 ? (
            <div className="text-sm text-white/40 py-8 text-center border border-dashed border-white/10 rounded-2xl">
              No polls launched yet. Create your first one on the left.
            </div>
          ) : (
            <div className="space-y-3 overflow-y-auto max-h-[420px] pr-1">
              {polls.map((poll) => {
                const pollId = poll.id || poll._id;
                const totalVotes = getTotalVotes(poll);
                return (
                  <div
                    key={pollId}
                    className="bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl p-4 transition"
                  >
                    <p className="font-medium text-sm text-white line-clamp-2 mb-3">
                      {poll.question}
                    </p>
                    <div className="flex items-center justify-between text-xs text-white/50">
                      <span>{totalVotes} {totalVotes === 1 ? 'vote' : 'votes'}</span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleCopyLink(pollId)}
                          className="flex items-center gap-1 bg-white/10 hover:bg-white/20 text-white/80 px-2.5 py-1 rounded-full transition"
                        >
                          {copiedId === pollId ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-400" />
                              <span className="text-emerald-400">Copied</span>
                            </>
                          ) : (
                            <>
                              <Share2 className="w-3 h-3" />
                              <span>Share</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate(`/poll/${pollId}`)}
                          className="flex items-center gap-1 bg-[#0A84FF]/20 hover:bg-[#0A84FF]/30 text-[#0A84FF] px-2.5 py-1 rounded-full font-medium transition"
                        >
                          <span>Open</span>
                          <ExternalLink className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}