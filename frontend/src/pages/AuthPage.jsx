import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [spot, setSpot] = useState({ x: 50, y: 50 });

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setSpot({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const endpoint = isLogin ? '/auth/login' : '/auth/signup';
      const { data } = await api.post(endpoint, { email, password });
      login(data.token, data.email);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#050507] text-[#f5f5f7] flex items-center justify-center p-5 overflow-hidden">
      {/* Ambient macOS Sequoia / visionOS Aurora Mesh */}
      <div className="pointer-events-none absolute -top-32 -left-24 w-[460px] h-[460px] rounded-full bg-sky-500/20 blur-[130px] animate-aura-1" />
      <div className="pointer-events-none absolute -bottom-36 -right-20 w-[500px] h-[500px] rounded-full bg-indigo-600/25 blur-[140px] animate-aura-2" />
      <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[340px] h-[340px] rounded-full bg-violet-500/10 blur-[120px]" />

      {/* Main Frosted Glass Window */}
      <div
        onMouseMove={handleMouseMove}
        className="relative w-full max-w-[420px] apple-glass rounded-[32px] p-8 overflow-hidden"
      >
        {/* Subtle Interactive Glass Specular Reflection */}
        <div
          className="pointer-events-none absolute inset-0 opacity-60 transition-opacity duration-300"
          style={{
            background: `radial-gradient(320px circle at ${spot.x}% ${spot.y}%, rgba(255,255,255,0.08), transparent 70%)`,
          }}
        />

        {/* macOS Window Traffic Lights & Pill */}
        <div className="relative flex items-center justify-between mb-7">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-[#FF5F57] shadow-[0_0_8px_rgba(255,95,87,0.4)]" />
            <span className="w-3 h-3 rounded-full bg-[#FEBC2E] shadow-[0_0_8px_rgba(254,188,46,0.4)]" />
            <span className="w-3 h-3 rounded-full bg-[#28C840] shadow-[0_0_8px_rgba(40,200,64,0.4)]" />
          </div>
          <span className="text-[11px] font-medium tracking-wider uppercase text-white/45 px-2.5 py-0.5 rounded-full bg-white/[0.06] border border-white/10">
            LivePoll OS
          </span>
        </div>

        {/* App Icon & Title */}
        <div className="relative flex flex-col items-center text-center mb-7">
          <div className="w-14 h-14 rounded-[18px] bg-gradient-to-br from-sky-400 via-blue-500 to-indigo-600 p-[1px] shadow-[0_12px_28px_rgba(56,189,248,0.35)] mb-4">
            <div className="w-full h-full rounded-[17px] bg-slate-950/30 backdrop-blur-md flex items-center justify-center">
              <svg className="w-7 h-7 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 19h16M7 15V9m5 6V5m5 10v-4" />
              </svg>
            </div>
          </div>
          <h1 className="text-[26px] font-semibold tracking-tight text-white">
            {isLogin ? 'Welcome Back' : 'Create Apple-Clean Polls'}
          </h1>
          <p className="text-[14px] text-white/55 mt-1">
            {isLogin
              ? 'Sign in to launch real-time interactive polls'
              : 'Instant WebSocket voting powered by Go & Redis'}
          </p>
        </div>

        {/* Apple Sliding Segmented Control */}
        <div className="relative grid grid-cols-2 p-1 rounded-[14px] bg-black/45 border border-white/10 mb-6">
          <div
            className={`absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-[10px] bg-white/[0.14] border border-white/15 shadow-sm transition-transform duration-300 ease-out ${
              isLogin ? 'translate-x-0' : 'translate-x-[calc(100%+4px)]'
            }`}
          />
          <button
            type="button"
            onClick={() => { setIsLogin(true); setError(''); }}
            className={`relative z-10 py-1.5 text-[13px] font-medium transition-colors ${
              isLogin ? 'text-white' : 'text-white/50 hover:text-white/80'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => { setIsLogin(false); setError(''); }}
            className={`relative z-10 py-1.5 text-[13px] font-medium transition-colors ${
              !isLogin ? 'text-white' : 'text-white/50 hover:text-white/80'
            }`}
          >
            Sign Up
          </button>
        </div>

        {error && (
          <div className="relative mb-5 px-4 py-3 rounded-[14px] bg-rose-500/15 border border-rose-400/30 text-rose-200 text-[13px] flex items-center gap-2.5">
            <span className="w-2 h-2 rounded-full bg-rose-400 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="relative space-y-4">
          <div>
            <label className="block text-[12px] font-medium text-white/60 mb-1.5 ml-1">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 rounded-[14px] apple-input text-[15px] text-white placeholder-white/30"
              placeholder="name@icloud.com"
            />
          </div>

          <div>
            <label className="block text-[12px] font-medium text-white/60 mb-1.5 ml-1">
              Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 rounded-[14px] apple-input text-[15px] text-white placeholder-white/30"
              placeholder="At least 6 characters"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 py-3 rounded-[14px] bg-gradient-to-b from-sky-400 to-blue-600 hover:from-sky-300 hover:to-blue-500 active:scale-[0.985] text-white font-semibold text-[15px] shadow-[0_10px_25px_-5px_rgba(37,99,235,0.55),inset_0_1px_0_rgba(255,255,255,0.35)] transition-all disabled:opacity-50"
          >
            {loading ? 'Authenticating...' : isLogin ? 'Continue' : 'Create Account'}
          </button>
        </form>
      </div>
    </div>
  );
}
