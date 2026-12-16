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
      {/* Top Dynamic Island Header */}
      <div className="w-full max-w-4xl flex items-center justify-between bg-white/[0.04] backdrop-blur-2xl border border-white/10 rounded-full px-5 py-2.5 mb-8 shadow-2xl">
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
          onClick={logout}
          className="flex items-center gap-1.5 text-xs font-medium text-white/70 hover:text-white bg-white
