"use client";

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Shield, Key, AlertCircle } from 'lucide-react';

export default function AdminLogin() {
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!password.trim()) {
      setError('Password is required');
      return;
    }

    try {
      setLoading(true);
      setError('');
      
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password })
      });

      const data = await res.json();
      
      if (res.ok && data.success) {
        router.refresh(); // Refresh route trees/cookies
        router.push('/admin');
      } else {
        setError(data.message || 'Authentication failed');
      }
    } catch (err) {
      setError('An error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center min-h-[70vh] bg-[#08080c] text-white px-4">
      {/* Glow Backing */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[450px] h-[450px] bg-red-500/5 blur-[120px] rounded-full pointer-events-none" />

      <div className="relative w-full max-w-md border border-white/5 bg-[#0f0f16]/40 rounded-3xl p-8 shadow-2xl backdrop-blur-md">
        
        {/* Header */}
        <div className="flex flex-col items-center text-center mb-8">
          <div className="p-3 bg-red-500/10 rounded-2xl border border-red-500/20 mb-4 text-red-500">
            <Shield className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-black tracking-tight text-white mb-2">
            Secure Admin Portal
          </h1>
          <p className="text-sm text-gray-500 max-w-xs">
            Enter the administration access key to manage sports categories and streams.
          </p>
        </div>

        {/* Error notification */}
        {error && (
          <div className="mb-6 p-4 rounded-2xl bg-red-500/10 border border-red-500/25 text-red-400 text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">
              Access Password
            </label>
            <div className="relative flex items-center group">
              <Key className="absolute left-4 w-4 h-4 text-gray-500 group-focus-within:text-red-500 transition-colors duration-200" />
              <input
                type="password"
                placeholder="••••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-black/60 border border-white/10 group-focus-within:border-red-500/50 rounded-xl py-3 pl-11 pr-4 text-sm outline-none text-white transition-colors duration-200"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-gradient-to-r from-red-600 to-red-500 hover:from-red-500 hover:to-red-400 disabled:opacity-50 text-white rounded-xl text-sm font-semibold tracking-wide shadow-lg shadow-red-500/20 hover:shadow-red-500/35 transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer border border-red-500/20"
          >
            {loading ? (
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              'Unlock Dashboard'
            )}
          </button>
        </form>

      </div>
    </div>
  );
}
