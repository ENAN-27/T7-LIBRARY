import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Lock, Mail, KeyRound } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../contexts/AuthContext';
import { grantOrRevokeAdmin } from '../../services/settingsService';

export const AdminLoginPage: React.FC = () => {
  const { currentUser, isAdmin, loginWithEmail, refreshAdminClaim, logout } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [bootstrapping, setBootstrapping] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await loginWithEmail(email, password);
      const verified = await refreshAdminClaim();
      if (verified) {
        toast.success('Admin session verified!');
        navigate('/admin', { replace: true });
      } else {
        toast.error('This account does not have backend Admin privileges.');
      }
    } catch (err: any) {
      toast.error(err.message || 'Admin login failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleBootstrapFirstAdmin = async () => {
    if (!currentUser?.email) return;
    setBootstrapping(true);
    try {
      await grantOrRevokeAdmin(currentUser.email, true);
      const ok = await refreshAdminClaim();
      if (ok) {
        toast.success('Initial Admin role activated!');
        navigate('/admin', { replace: true });
      }
    } catch (err: any) {
      toast.error(err.message || 'Bootstrap failed. Verify INITIAL_ADMIN_EMAIL in Functions.');
    } finally {
      setBootstrapping(false);
    }
  };

  if (currentUser && isAdmin) {
    navigate('/admin', { replace: true });
    return null;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center px-4">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-teal-600 flex items-center justify-center mx-auto">
            <ShieldCheck className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-2xl font-extrabold">T7 Library Admin Portal</h1>
          <p className="text-xs text-slate-400">
            Authorized Personnel Only • Custom-Claim Protected
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div className="relative">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Admin Email"
              className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-800 border border-slate-700 text-sm outline-none focus:border-teal-500"
            />
            <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          </div>

          <div className="relative">
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-800 border border-slate-700 text-sm outline-none focus:border-teal-500"
            />
            <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl bg-teal-600 hover:bg-teal-500 font-bold text-sm transition-colors disabled:opacity-60"
          >
            {loading ? 'Verifying Credentials...' : 'Sign In to Admin Dashboard'}
          </button>
        </form>

        {/* First-time Setup Helper when user is logged in but not yet claimed */}
        {currentUser && !isAdmin && (
          <div className="p-4 rounded-2xl bg-slate-800/80 border border-slate-700 space-y-3 text-xs">
            <p className="text-slate-300">
              Signed in as <strong>{currentUser.email}</strong> (no admin claim yet).
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleBootstrapFirstAdmin}
                disabled={bootstrapping}
                className="flex-1 py-2 px-3 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold inline-flex items-center justify-center gap-1.5"
              >
                <KeyRound className="w-3.5 h-3.5" />
                {bootstrapping ? 'Claiming...' : 'Activate First Admin'}
              </button>
              <button
                type="button"
                onClick={logout}
                className="py-2 px-3 rounded-lg bg-slate-700 hover:bg-slate-600 font-semibold"
              >
                Logout
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};