'use client';

import { useState, useEffect, useCallback } from 'react';

interface CallLog {
  id: string;
  device_id: string;
  number: string;
  name: string;
  type: string;
  timestamp: number;
  duration: number;
  created_at: string;
}

export default function Home() {
  const [token, setToken] = useState<string | null>(null);
  const [inputToken, setInputToken] = useState('');
  const [logs, setLogs] = useState<CallLog[]>([]);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('ALL');
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Load token from localStorage on mount
  useEffect(() => {
    const savedToken = localStorage.getItem('call_monitor_token');
    if (savedToken) {
      setToken(savedToken);
    }
  }, []);

  const fetchLogs = useCallback(async (authToken: string) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/logs?token=${authToken}`);
      const data = await res.json();
      if (res.ok && data.success) {
        setLogs(data.logs);
      } else {
        setError(data.error || 'Failed to retrieve call logs.');
        if (res.status === 401 || res.status === 403) {
          localStorage.removeItem('call_monitor_token');
          setToken(null);
        }
      }
    } catch (err) {
      setError('Connection error. Is the server running?');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch logs when token changes or is unlocked
  useEffect(() => {
    if (token) {
      fetchLogs(token);
    }
  }, [token, fetchLogs]);

  // Set up polling auto-refresh
  useEffect(() => {
    if (!token || !autoRefresh) return;
    const interval = setInterval(() => {
      fetchLogs(token);
    }, 5000);
    return () => clearInterval(interval);
  }, [token, autoRefresh, fetchLogs]);

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputToken.trim()) return;
    localStorage.setItem('call_monitor_token', inputToken.trim());
    setToken(inputToken.trim());
  };

  const handleLogout = () => {
    localStorage.removeItem('call_monitor_token');
    setToken(null);
    setLogs([]);
  };

  // Helper formatting functions
  const formatDuration = (seconds: number) => {
    if (seconds === 0) return 'Missed / Rejected';
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    if (m > 0) return `${m}m ${s}s`;
    return `${seconds}s`;
  };

  const getCallTypeStyle = (type: string) => {
    switch (type) {
      case 'INCOMING': return 'bg-emerald-950/50 text-emerald-400 border border-emerald-800/50';
      case 'OUTGOING': return 'bg-blue-950/50 text-blue-400 border border-blue-800/50';
      case 'MISSED': return 'bg-red-950/50 text-red-400 border border-red-800/50';
      case 'REJECTED': return 'bg-pink-950/50 text-pink-400 border border-pink-800/50';
      case 'BLOCKED': return 'bg-zinc-900 text-zinc-400 border border-zinc-800';
      default: return 'bg-zinc-800 text-zinc-300';
    }
  };

  const formatRelativeTime = (timestamp: number) => {
    const diff = Date.now() - timestamp;
    const mins = Math.floor(diff / 60000);
    const hours = Math.floor(mins / 60);
    const days = Math.floor(hours / 24);

    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago (${new Date(timestamp).toLocaleDateString()})`;
  };

  // Filter logs based on search query & selected type
  const filteredLogs = logs.filter(log => {
    const matchesSearch = 
      log.number.toLowerCase().includes(search.toLowerCase()) ||
      log.name.toLowerCase().includes(search.toLowerCase()) ||
      log.device_id.toLowerCase().includes(search.toLowerCase());
    
    const matchesType = filterType === 'ALL' || log.type === filterType;
    
    return matchesSearch && matchesType;
  });

  // Calculate statistics
  const totalCount = logs.length;
  const incomingCount = logs.filter(l => l.type === 'INCOMING').length;
  const outgoingCount = logs.filter(l => l.type === 'OUTGOING').length;
  const missedCount = logs.filter(l => l.type === 'MISSED' || l.type === 'REJECTED' || l.type === 'BLOCKED').length;

  if (!token) {
    // LOCK SCREEN
    return (
      <div className="min-h-screen bg-[#09090b] text-zinc-100 flex items-center justify-center p-4">
        <div className="bg-[#18181b] border border-zinc-800 p-8 rounded-2xl shadow-2xl max-w-sm w-full">
          <div className="flex flex-col items-center mb-6">
            <div className="w-12 h-12 bg-zinc-900 border border-zinc-800 rounded-xl flex items-center justify-center text-xl mb-3">
              🔑
            </div>
            <h1 className="text-xl font-bold tracking-tight text-white font-sans">System Access Control</h1>
            <p className="text-sm text-zinc-400 mt-1 text-center font-sans">Enter your security token to view the logs</p>
          </div>

          <form onSubmit={handleUnlock} className="space-y-4">
            <div>
              <label htmlFor="token" className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2 font-sans">
                Security Token
              </label>
              <input
                id="token"
                type="password"
                value={inputToken}
                onChange={(e) => setInputToken(e.target.value)}
                placeholder="Enter authorization secret key"
                className="w-full px-4 py-3 rounded-lg bg-zinc-950 border border-zinc-800 text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-500 transition duration-200 font-sans"
                required
              />
            </div>
            <button
              type="submit"
              className="w-full bg-zinc-100 hover:bg-zinc-200 text-zinc-900 font-bold py-3 rounded-lg transition duration-200 shadow-md font-sans"
            >
              Unlock Dashboard
            </button>
          </form>
          {error && <p className="text-red-400 text-xs mt-3 text-center font-sans">{error}</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 font-sans selection:bg-zinc-800 selection:text-white">
      {/* NAVBAR */}
      <nav className="bg-[#18181b]/50 backdrop-blur-md border-b border-zinc-800/80 sticky top-0 z-50 px-6 py-4">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <span className="text-xl font-extrabold tracking-wider bg-clip-text text-transparent bg-gradient-to-r from-zinc-200 to-zinc-450">
              📡 REMOTE CALL MONITOR PORTAL
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-xs font-medium text-emerald-400 bg-emerald-950/30 border border-emerald-900/50 px-3 py-1.5 rounded-full flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              Live connection
            </span>
            <button
              onClick={handleLogout}
              className="text-xs font-bold text-zinc-400 hover:text-white bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 px-3.5 py-2 rounded-lg transition duration-200"
            >
              Log Out
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto p-6 space-y-8">
        {/* STATS */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          <div className="bg-[#18181b] border border-zinc-800/80 p-6 rounded-2xl shadow-sm">
            <p className="text-zinc-500 text-xs font-bold uppercase tracking-wider mb-2">Total Logged</p>
            <h3 className="text-3xl font-extrabold text-white">{totalCount}</h3>
          </div>
          <div className="bg-[#18181b] border border-zinc-800/80 p-6 rounded-2xl shadow-sm">
            <p className="text-emerald-400 text-xs font-bold uppercase tracking-wider mb-2">Incoming</p>
            <h3 className="text-3xl font-extrabold text-emerald-400">{incomingCount}</h3>
          </div>
          <div className="bg-[#18181b] border border-zinc-800/80 p-6 rounded-2xl shadow-sm">
            <p className="text-blue-400 text-xs font-bold uppercase tracking-wider mb-2">Outgoing</p>
            <h3 className="text-3xl font-extrabold text-blue-400">{outgoingCount}</h3>
          </div>
          <div className="bg-[#18181b] border border-zinc-800/80 p-6 rounded-2xl shadow-sm">
            <p className="text-red-400 text-xs font-bold uppercase tracking-wider mb-2">Missed / Other</p>
            <h3 className="text-3xl font-extrabold text-red-400">{missedCount}</h3>
          </div>
        </div>

        {/* LOGS LIST */}
        <div className="bg-[#18181b] border border-zinc-800/80 rounded-2xl shadow-lg overflow-hidden">
          {/* Controls Bar */}
          <div className="p-6 border-b border-zinc-800/80 flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4">
            <div className="flex-1 flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by contact, phone number, or device..."
                className="flex-1 px-4 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-sm focus:outline-none focus:border-zinc-500 transition duration-200"
              />
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="px-4 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-zinc-355 focus:outline-none focus:border-zinc-500 transition duration-200"
              >
                <option value="ALL">All Types</option>
                <option value="INCOMING">Incoming</option>
                <option value="OUTGOING">Outgoing</option>
                <option value="MISSED">Missed</option>
                <option value="REJECTED">Rejected</option>
                <option value="BLOCKED">Blocked</option>
              </select>
            </div>

            <div className="flex items-center justify-between sm:justify-start gap-4 text-sm text-zinc-400">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={autoRefresh}
                  onChange={(e) => setAutoRefresh(e.target.checked)}
                  className="rounded border-zinc-800 text-zinc-900 focus:ring-zinc-800 bg-zinc-950 w-4 h-4"
                />
                Auto-refresh (5s)
              </label>

              <button
                onClick={() => fetchLogs(token)}
                disabled={loading}
                className="bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-white font-semibold px-4 py-2 rounded-lg text-xs transition duration-200 flex items-center gap-1.5"
              >
                {loading ? 'Refreshing...' : 'Refresh Now'}
              </button>
            </div>
          </div>

          {/* Table Container */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-zinc-950/30 border-b border-zinc-800/80 text-zinc-500 text-xs font-bold uppercase tracking-wider">
                  <th className="px-6 py-4">Phone Number / Contact</th>
                  <th className="px-6 py-4 font-semibold">Type</th>
                  <th className="px-6 py-4 font-semibold">Duration</th>
                  <th className="px-6 py-4 font-semibold">Date & Time</th>
                  <th className="px-6 py-4 font-semibold">Device</th>
                  <th className="px-6 py-4 font-semibold">Record ID</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/80">
                {filteredLogs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-16 text-zinc-500">
                      {loading ? 'Querying database...' : 'No call logs match your query.'}
                    </td>
                  </tr>
                ) : (
                  filteredLogs.map((log) => {
                    const hasName = log.name && log.name !== 'unknown';
                    return (
                      <tr key={log.id} className="hover:bg-zinc-800/10 transition duration-150">
                        <td className="px-6 py-4.5 font-medium text-white">
                          <div className="text-[15px] font-semibold">{hasName ? log.name : log.number}</div>
                          {hasName && <div className="text-xs text-zinc-500 mt-0.5">{log.number}</div>}
                        </td>
                        <td className="px-6 py-4.5">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${getCallTypeStyle(log.type)}`}>
                            {log.type}
                          </span>
                        </td>
                        <td className="px-6 py-4.5 text-zinc-300 text-sm">
                          {formatDuration(log.duration)}
                        </td>
                        <td className="px-6 py-4.5 text-zinc-300 text-sm">
                          <div className="font-medium">{formatRelativeTime(log.timestamp)}</div>
                          <div className="text-[11px] text-zinc-500 mt-0.5">{new Date(log.timestamp).toLocaleString()}</div>
                        </td>
                        <td className="px-6 py-4.5">
                          <span className="bg-zinc-900 border border-zinc-800 text-zinc-400 px-2.5 py-1 rounded-md text-[11px] font-bold font-mono">
                            {log.device_id}
                          </span>
                        </td>
                        <td className="px-6 py-4.5 text-zinc-600 text-xs font-mono">
                          {log.id}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
