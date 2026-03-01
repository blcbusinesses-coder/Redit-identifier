'use client';

import { useState, useEffect, useCallback } from 'react';

// ─── Icons (inline SVGs, no dependency) ─────────────────────────────────────
const PlusIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
    </svg>
);
const EditIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536M9 13l6.586-6.586a2 2 0 112.828 2.828L11.828 15.828a2 2 0 01-1.414.586H9v-2a2 2 0 01.586-1.414z" />
    </svg>
);
const TrashIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5-4h4m-4 0a1 1 0 00-1 1v1h6V4a1 1 0 00-1-1m-4 0h4" />
    </svg>
);
const ChevronIcon = ({ open }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={`w-4 h-4 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
    </svg>
);
const ScanIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11A6 6 0 105 11a6 6 0 0012 0z" />
    </svg>
);
const RedditIcon = () => (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 4.028 12c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.906.617a1.214 1.214 0 0 1 1.108-.701zM9.25 12C8.561 12 8 12.562 8 13.25c0 .687.561 1.248 1.25 1.248.687 0 1.248-.561 1.248-1.249 0-.688-.561-1.249-1.249-1.249zm5.5 0c-.687 0-1.248.561-1.248 1.25 0 .687.561 1.248 1.249 1.248.688 0 1.249-.561 1.249-1.249 0-.687-.562-1.249-1.25-1.249zm-5.466 3.99a.327.327 0 0 0-.231.094.33.33 0 0 0 0 .463c.842.842 2.484.913 2.961.913.477 0 2.105-.056 2.961-.913a.361.361 0 0 0 .029-.463.33.33 0 0 0-.464 0c-.547.533-1.684.73-2.512.73-.828 0-1.979-.196-2.512-.73a.326.326 0 0 0-.232-.095z" />
    </svg>
);

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatDate(ts) {
    if (!ts) return '—';
    return new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function formatDateShort(ts) {
    if (!ts) return '—';
    return new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

// ─── Modal ────────────────────────────────────────────────────────────────────
function GroupModal({ group, onClose, onSaved }) {
    const isEdit = !!group;
    const [form, setForm] = useState({
        name: group?.name ?? '',
        description: group?.description ?? '',
        email: group?.email ?? '',
    });
    const [saving, setSaving] = useState(false);
    const [err, setErr] = useState('');

    const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

    async function handleSubmit(e) {
        e.preventDefault();
        if (!form.name.trim() || !form.email.trim()) {
            setErr('Name and email are required.');
            return;
        }
        setSaving(true);
        setErr('');
        try {
            const url = isEdit ? `/api/product-groups/${group.id}` : '/api/product-groups';
            const method = isEdit ? 'PATCH' : 'POST';
            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(form),
            });
            const json = await res.json();
            if (!res.ok) throw new Error(json.error ?? 'Failed to save');
            onSaved();
            onClose();
        } catch (e) {
            setErr(e.message);
        } finally {
            setSaving(false);
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
            {/* Panel */}
            <div className="relative w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-6">
                <h2 className="text-lg font-semibold text-white mb-5">
                    {isEdit ? 'Edit Product Group' : 'New Product Group'}
                </h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-xs font-medium text-slate-400 mb-1">Product Name</label>
                        <input
                            id="modal-name"
                            value={form.name}
                            onChange={set('name')}
                            placeholder="e.g. Notion AI, Loom, Linear"
                            className="w-full px-3 py-2 bg-slate-800 border border-slate-600 rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-500"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-slate-400 mb-1">Product Description</label>
                        <textarea
                            id="modal-description"
                            value={form.description}
                            onChange={set('description')}
                            rows={4}
                            placeholder="Describe what your product does and what problems it solves..."
                            className="w-full px-3 py-2 bg-slate-800 border border-slate-600 rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-500 resize-none"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-slate-400 mb-1">Email Address</label>
                        <input
                            id="modal-email"
                            type="email"
                            value={form.email}
                            onChange={set('email')}
                            placeholder="you@example.com"
                            className="w-full px-3 py-2 bg-slate-800 border border-slate-600 rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-500"
                        />
                    </div>
                    {err && <p className="text-xs text-red-400">{err}</p>}
                    <div className="flex gap-3 pt-1">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 px-4 py-2 rounded-lg text-sm font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            id="modal-save"
                            type="submit"
                            disabled={saving}
                            className="flex-1 px-4 py-2 rounded-lg text-sm font-medium text-white bg-violet-600 hover:bg-violet-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                            {saving ? 'Saving…' : 'Save'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

// ─── History Panel ────────────────────────────────────────────────────────────
function HistoryPanel({ groupId }) {
    const [logs, setLogs] = useState(null);

    useEffect(() => {
        fetch(`/api/scan-logs?group_id=${groupId}`)
            .then((r) => r.json())
            .then((j) => setLogs((j.data ?? []).slice(0, 5)))
            .catch(() => setLogs([]));
    }, [groupId]);

    if (!logs) return <p className="text-xs text-slate-500 py-2">Loading…</p>;
    if (!logs.length) return <p className="text-xs text-slate-500 py-2">No scans yet.</p>;

    return (
        <div className="mt-3 space-y-1">
            <div className="grid grid-cols-3 text-xs font-medium text-slate-500 pb-1 border-b border-slate-700/50">
                <span>Date</span>
                <span className="text-center">Hits</span>
                <span className="text-right">Email</span>
            </div>
            {logs.map((log) => (
                <div key={log.id} className="grid grid-cols-3 text-xs text-slate-300 py-1">
                    <span className="text-slate-400">{formatDateShort(log.created_at)}</span>
                    <span className="text-center font-medium text-white">{log.hits_found}</span>
                    <span className={`text-right font-medium ${log.email_sent ? 'text-emerald-400' : 'text-slate-500'}`}>
                        {log.email_sent ? '✓ Sent' : '—'}
                    </span>
                </div>
            ))}
        </div>
    );
}

// ─── Group Card ───────────────────────────────────────────────────────────────
function GroupCard({ group, lastLog, onEdit, onDelete, onRefresh }) {
    const [historyOpen, setHistoryOpen] = useState(false);
    const [scanning, setScanning] = useState(false);
    const [scanMsg, setScanMsg] = useState('');
    const [toggling, setToggling] = useState(false);

    async function handleToggleActive() {
        setToggling(true);
        try {
            await fetch(`/api/product-groups/${group.id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ active: !group.active }),
            });
            onRefresh();
        } finally {
            setToggling(false);
        }
    }

    async function handleDelete() {
        if (!window.confirm(`Delete "${group.name}"? This cannot be undone.`)) return;
        await fetch(`/api/product-groups/${group.id}`, { method: 'DELETE' });
        onRefresh();
    }

    async function handleScan() {
        setScanning(true);
        setScanMsg('');
        try {
            const res = await fetch('/api/scan', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ group_id: group.id }),
            });
            const json = await res.json();
            const s = json.summary?.[0];
            if (s?.error) setScanMsg(`Error: ${s.error}`);
            else setScanMsg(`Done — ${s?.hits ?? 0} hit${s?.hits !== 1 ? 's' : ''} found`);
            onRefresh();
        } catch (e) {
            setScanMsg('Scan failed: ' + e.message);
        } finally {
            setScanning(false);
        }
    }

    return (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col gap-4 hover:border-slate-700 transition-colors group">
            {/* Top Row */}
            <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-violet-500/10 text-violet-400 flex items-center justify-center flex-shrink-0">
                        <RedditIcon />
                    </div>
                    <div className="min-w-0">
                        <h3 className="font-semibold text-white truncate leading-tight">{group.name}</h3>
                        <p className="text-xs text-slate-400 truncate">{group.email}</p>
                    </div>
                </div>
                {/* Active Toggle */}
                <button
                    id={`toggle-${group.id}`}
                    onClick={handleToggleActive}
                    disabled={toggling}
                    title={group.active ? 'Pause group' : 'Activate group'}
                    className={`flex-shrink-0 w-10 h-6 rounded-full transition-colors duration-200 relative focus:outline-none focus:ring-2 focus:ring-violet-500 ${group.active ? 'bg-violet-600' : 'bg-slate-700'
                        } ${toggling ? 'opacity-50' : ''}`}
                >
                    <span className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform duration-200 ${group.active ? 'translate-x-5' : 'translate-x-1'}`} />
                </button>
            </div>

            {/* Description */}
            {group.description && (
                <p className="text-sm text-slate-400 line-clamp-2 leading-relaxed">{group.description}</p>
            )}

            {/* Last Scan Stats */}
            <div className="flex items-center gap-4 text-xs">
                <div className="flex flex-col">
                    <span className="text-slate-500">Last scan</span>
                    <span className="text-slate-300 font-medium">{formatDate(lastLog?.created_at)}</span>
                </div>
                <div className="w-px h-8 bg-slate-700" />
                <div className="flex flex-col">
                    <span className="text-slate-500">Hits found</span>
                    <span className={`font-semibold ${(lastLog?.hits_found ?? 0) > 0 ? 'text-emerald-400' : 'text-slate-400'}`}>
                        {lastLog?.hits_found ?? '—'}
                    </span>
                </div>
                <div className="w-px h-8 bg-slate-700" />
                <div className="flex flex-col">
                    <span className="text-slate-500">Status</span>
                    <span className={`font-medium ${group.active ? 'text-emerald-400' : 'text-amber-400'}`}>
                        {group.active ? 'Active' : 'Paused'}
                    </span>
                </div>
            </div>

            {/* Action Row */}
            <div className="flex items-center gap-2 pt-1 border-t border-slate-800">
                <button
                    id={`scan-${group.id}`}
                    onClick={handleScan}
                    disabled={scanning}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-violet-600 hover:bg-violet-500 text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                    <ScanIcon />
                    {scanning ? 'Scanning…' : 'Run Scan'}
                </button>
                <button
                    id={`edit-${group.id}`}
                    onClick={() => onEdit(group)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 transition-colors"
                >
                    <EditIcon /> Edit
                </button>
                <button
                    id={`delete-${group.id}`}
                    onClick={handleDelete}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-red-400 bg-slate-800 hover:bg-red-500/10 transition-colors"
                >
                    <TrashIcon /> Delete
                </button>

                {/* History toggle — pushed to the right */}
                <button
                    id={`history-${group.id}`}
                    onClick={() => setHistoryOpen((o) => !o)}
                    className="ml-auto flex items-center gap-1 text-xs text-slate-400 hover:text-slate-200 transition-colors"
                >
                    History <ChevronIcon open={historyOpen} />
                </button>
            </div>

            {/* Scan feedback */}
            {scanMsg && (
                <p className={`text-xs px-3 py-1.5 rounded-lg ${scanMsg.startsWith('Error') ? 'bg-red-500/10 text-red-400' : 'bg-emerald-500/10 text-emerald-400'}`}>
                    {scanMsg}
                </p>
            )}

            {/* History Panel */}
            {historyOpen && <HistoryPanel groupId={group.id} />}
        </div>
    );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function DashboardPage() {
    const [groups, setGroups] = useState([]);
    const [lastLogs, setLastLogs] = useState({}); // { [group_id]: log }
    const [loading, setLoading] = useState(true);
    const [modalGroup, setModalGroup] = useState(undefined); // undefined=closed, null=new, obj=edit
    const [error, setError] = useState('');

    const loadData = useCallback(async () => {
        setError('');
        try {
            const [gRes, lRes] = await Promise.all([
                fetch('/api/product-groups'),
                fetch('/api/scan-logs'),
            ]);
            const gJson = await gRes.json();
            const lJson = await lRes.json();

            const groupList = gJson.data ?? [];
            setGroups(groupList);

            // Latest log per group
            const logs = lJson.data ?? [];
            const map = {};
            for (const log of logs) {
                if (!map[log.group_id] || new Date(log.created_at) > new Date(map[log.group_id].created_at)) {
                    map[log.group_id] = log;
                }
            }
            setLastLogs(map);
        } catch (e) {
            setError('Failed to load data: ' + e.message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { loadData(); }, [loadData]);

    return (
        <div className="min-h-screen bg-slate-950">
            {/* Header */}
            <header className="border-b border-slate-800 bg-slate-950/80 backdrop-blur sticky top-0 z-40">
                <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-violet-600 flex items-center justify-center text-white">
                            <RedditIcon />
                        </div>
                        <div>
                            <h1 className="font-bold text-white leading-none">Reddit Lead Tool</h1>
                            <p className="text-xs text-slate-500 leading-none mt-0.5">Product Groups</p>
                        </div>
                    </div>
                    <button
                        id="new-group-btn"
                        onClick={() => setModalGroup(null)}
                        className="flex items-center gap-2 px-4 py-2 bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium rounded-xl transition-colors shadow-lg shadow-violet-500/20"
                    >
                        <PlusIcon /> New Group
                    </button>
                </div>
            </header>

            {/* Main */}
            <main className="max-w-6xl mx-auto px-6 py-10">
                {/* Error */}
                {error && (
                    <div className="mb-6 px-4 py-3 bg-red-500/10 border border-red-500/20 rounded-xl text-sm text-red-400">
                        {error}
                    </div>
                )}

                {/* Loading skeleton */}
                {loading && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                        {[1, 2, 3].map((i) => (
                            <div key={i} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 animate-pulse space-y-3">
                                <div className="flex gap-3">
                                    <div className="w-8 h-8 rounded-lg bg-slate-800" />
                                    <div className="flex-1 space-y-1.5">
                                        <div className="h-3.5 bg-slate-800 rounded w-2/3" />
                                        <div className="h-2.5 bg-slate-800 rounded w-1/2" />
                                    </div>
                                </div>
                                <div className="h-8 bg-slate-800 rounded" />
                                <div className="h-10 bg-slate-800 rounded" />
                            </div>
                        ))}
                    </div>
                )}

                {/* Empty state */}
                {!loading && groups.length === 0 && (
                    <div className="text-center py-24">
                        <div className="w-16 h-16 rounded-2xl bg-slate-800 flex items-center justify-center mx-auto mb-4 text-slate-600">
                            <RedditIcon />
                        </div>
                        <h2 className="text-lg font-semibold text-white mb-1">No product groups yet</h2>
                        <p className="text-slate-400 text-sm mb-6">Create your first group to start finding Reddit leads.</p>
                        <button
                            onClick={() => setModalGroup(null)}
                            className="px-5 py-2.5 bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium rounded-xl transition-colors"
                        >
                            Create First Group
                        </button>
                    </div>
                )}

                {/* Cards grid */}
                {!loading && groups.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                        {groups.map((g) => (
                            <GroupCard
                                key={g.id}
                                group={g}
                                lastLog={lastLogs[g.id]}
                                onEdit={(group) => setModalGroup(group)}
                                onDelete={() => { }}
                                onRefresh={loadData}
                            />
                        ))}
                    </div>
                )}
            </main>

            {/* Modal */}
            {modalGroup !== undefined && (
                <GroupModal
                    group={modalGroup}
                    onClose={() => setModalGroup(undefined)}
                    onSaved={loadData}
                />
            )}
        </div>
    );
}
