import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch, removeToken } from '../lib/api';
import { Editor } from './Editor';

// --- Icon Components ---
const Ic = ({ children, size = 20, className = '' }: any) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>{children}</svg>
);
const Search = (p: any) => <Ic {...p}><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></Ic>;
const Plus = (p: any) => <Ic {...p}><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></Ic>;
const Trash2 = (p: any) => <Ic {...p}><path d="M3 6h18" /><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" /><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" /></Ic>;
const Moon = (p: any) => <Ic {...p}><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" /></Ic>;
const Sun = (p: any) => <Ic {...p}><circle cx="12" cy="12" r="5" /><line x1="12" y1="1" x2="12" y2="3" /><line x1="12" y1="21" x2="12" y2="23" /><line x1="4.22" y1="4.22" x2="5.64" y2="5.64" /><line x1="18.36" y1="18.36" x2="19.78" y2="19.78" /><line x1="1" y1="12" x2="3" y2="12" /><line x1="21" y1="12" x2="23" y2="12" /><line x1="4.22" y1="19.78" x2="5.64" y2="18.36" /><line x1="18.36" y1="5.64" x2="19.78" y2="4.22" /></Ic>;

const Clock = (p: any) => <Ic {...p}><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></Ic>;
const FileText = (p: any) => <Ic {...p}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /></Ic>;
const LogOut = (p: any) => <Ic {...p}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></Ic>;
const Settings2 = (p: any) => <Ic {...p}><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" /><circle cx="12" cy="12" r="3" /></Ic>;
const TagIcon = (p: any) => <Ic {...p}><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" /><line x1="7" y1="7" x2="7.01" y2="7" /></Ic>;
const XIcon = (p: any) => <Ic {...p}><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></Ic>;
const AlertIcon = (p: any) => <Ic {...p}><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></Ic>;
const ChevronRight = (p: any) => <Ic {...p}><polyline points="9 18 15 12 9 6" /></Ic>;


const StarFilled = ({ size = 16, className = '' }: any) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="1.5" className={className}>
        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
);
const StarEmpty = ({ size = 16, className = '' }: any) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={className}>
        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
);

// Tag color palette
const TAG_COLORS = [
    'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300',
    'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
    'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
    'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
    'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300',
    'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300',
];
const tagColor = (name: string) => TAG_COLORS[Math.abs(name.split('').reduce((a, c) => a + c.charCodeAt(0), 0)) % TAG_COLORS.length];

// --- Confirm Modal ---
function ConfirmModal({ title, message, confirmLabel = 'Confirm', confirmClass = 'bg-red-600 hover:bg-red-700', onConfirm, onCancel }: any) {
    return (
        <div className="fixed inset-0 bg-slate-900/50 dark:bg-black/70 backdrop-blur-sm z-[200] flex items-center justify-center p-4"
            style={{ animation: 'fadeIn 0.15s ease' }}>
            <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-800 w-full max-w-sm p-6"
                style={{ animation: 'scaleIn 0.15s ease' }}>
                <div className="flex items-center gap-3 mb-3">
                    <div className="p-2 bg-red-100 dark:bg-red-900/30 rounded-xl text-red-600 dark:text-red-400"><AlertIcon size={20} /></div>
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white">{title}</h3>
                </div>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-6 leading-relaxed">{message}</p>
                <div className="flex justify-end gap-2">
                    <button onClick={onCancel} className="px-4 py-2 text-sm font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-all active:scale-95">Cancel</button>
                    <button onClick={onConfirm} className={`px-4 py-2 text-sm font-semibold text-white rounded-xl transition-all active:scale-95 shadow-sm ${confirmClass}`}>{confirmLabel}</button>
                </div>
            </div>
        </div>
    );
}

// --- Note Tag Assign Modal ---
function NoteTagModal({ note, allTags, onClose, onTagsChanged }: { note: any, allTags: any[], onClose: () => void, onTagsChanged: (noteId: string, tags: any[]) => void }) {
    const noteTagIds = new Set<string>((note.tags || []).map((t: any) => t.id as string));
    const [pendingIds, setPendingIds] = useState<Set<string>>(new Set<string>(noteTagIds));
    const [saving, setSaving] = useState(false);

    const toggle = (tagId: string) => {
        setPendingIds(prev => {
            const next = new Set(prev);
            next.has(tagId) ? next.delete(tagId) : next.add(tagId);
            return next;
        });
    };

    const save = async () => {
        setSaving(true);
        try {
            // Add newly checked tags
            for (const tagId of pendingIds) {
                if (!noteTagIds.has(tagId)) {
                    await apiFetch(`/tags/notes/${note.id}/${tagId}`, { method: 'POST' });
                }
            }
            // Remove unchecked tags
            for (const tagId of noteTagIds) {
                if (!pendingIds.has(tagId)) {
                    await apiFetch(`/tags/notes/${note.id}/${tagId}`, { method: 'DELETE' });
                }
            }
            const newTags = allTags.filter(t => pendingIds.has(t.id));
            onTagsChanged(note.id, newTags);
            onClose();
        } catch (e) { console.error(e); }
        finally { setSaving(false); }
    };

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[200] flex items-center justify-center p-4"
            style={{ animation: 'fadeIn 0.15s ease' }}>
            <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-800 w-full max-w-xs p-5"
                style={{ animation: 'scaleIn 0.15s ease' }}>
                <div className="flex items-center justify-between mb-4">
                    <h3 className="font-bold text-gray-900 dark:text-white text-base flex items-center gap-2"><TagIcon size={16} /> Assign Tags</h3>
                    <button onClick={onClose} className="p-1 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all"><XIcon size={16} /></button>
                </div>
                <p className="text-xs text-gray-400 dark:text-gray-500 mb-3 font-medium">"{note.title}"</p>
                {allTags.length === 0 ? (
                    <p className="text-sm text-gray-400 py-4 text-center">No tags yet. Create tags first.</p>
                ) : (
                    <div className="space-y-1.5 max-h-56 overflow-y-auto mb-4">
                        {allTags.map(tag => (
                            <button key={tag.id} onClick={() => toggle(tag.id)}
                                className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-all active:scale-98 ${
                                    pendingIds.has(tag.id) ? 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300' : 'hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300'
                                }`}>
                                <div className={`w-4 h-4 rounded flex items-center justify-center border-2 transition-all ${
                                    pendingIds.has(tag.id) ? 'bg-indigo-500 border-indigo-500' : 'border-gray-300 dark:border-gray-600'
                                }`}>
                                    {pendingIds.has(tag.id) && <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3"><polyline points="20 6 9 17 4 12" /></svg>}
                                </div>
                                <span className={`px-2 py-0.5 rounded-md text-xs font-semibold ${tagColor(tag.name)}`}>{tag.name}</span>
                            </button>
                        ))}
                    </div>
                )}
                <div className="flex justify-end gap-2">
                    <button onClick={onClose} className="px-3 py-1.5 text-sm text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-all">Cancel</button>
                    <button onClick={save} disabled={saving || allTags.length === 0}
                        className="px-4 py-1.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-all active:scale-95 disabled:opacity-50">
                        {saving ? 'Saving…' : 'Apply'}
                    </button>
                </div>
            </div>
        </div>
    );
}

// --- Tag Manager Modal ---
function TagManagerModal({ onClose, onTagsChanged }: { onClose: () => void, onTagsChanged: () => void }) {
    const [tags, setTags] = useState<any[]>([]);
    const [newTagName, setNewTagName] = useState('');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        apiFetch('/tags').then(setTags).catch(console.error).finally(() => setLoading(false));
    }, []);

    const createTag = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newTagName.trim()) return;
        const tag = await apiFetch('/tags', { method: 'POST', body: JSON.stringify({ name: newTagName.trim() }) });
        setTags(prev => [...prev, tag]);
        setNewTagName('');
        onTagsChanged();
    };

    const deleteTag = async (id: string) => {
        await apiFetch(`/tags/${id}`, { method: 'DELETE' });
        setTags(prev => prev.filter(t => t.id !== id));
        onTagsChanged();
    };

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[200] flex items-center justify-center p-4"
            style={{ animation: 'fadeIn 0.15s ease' }}>
            <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-800 w-full max-w-sm p-5"
                style={{ animation: 'scaleIn 0.15s ease' }}>
                <div className="flex items-center justify-between mb-4">
                    <h3 className="font-bold text-gray-900 dark:text-white text-base flex items-center gap-2"><TagIcon size={16} /> Manage Tags</h3>
                    <button onClick={onClose} className="p-1 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all"><XIcon size={16} /></button>
                </div>
                <form onSubmit={createTag} className="flex gap-2 mb-4">
                    <input value={newTagName} onChange={e => setNewTagName(e.target.value)} placeholder="New tag name…"
                        className="flex-1 px-3 py-2 text-sm border-2 border-gray-200 dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-800 dark:text-white focus:border-indigo-500 focus:outline-none transition-all" />
                    <button type="submit" className="px-3 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-xl hover:bg-indigo-700 transition-all active:scale-95">Add</button>
                </form>
                <div className="space-y-1.5 max-h-52 overflow-y-auto">
                    {loading && <p className="text-sm text-gray-400 py-2 text-center animate-pulse">Loading…</p>}
                    {!loading && tags.length === 0 && <p className="text-sm text-gray-400 py-2 text-center">No tags yet.</p>}
                    {tags.map(tag => (
                        <div key={tag.id} className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 transition-all group">
                            <span className={`px-2.5 py-0.5 rounded-lg text-xs font-semibold ${tagColor(tag.name)}`}>{tag.name}</span>
                            <button onClick={() => deleteTag(tag.id)}
                                className="p-1 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 opacity-0 group-hover:opacity-100 transition-all">
                                <XIcon size={14} />
                            </button>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

// --- Main Dashboard ---
export function Dashboard({ user, darkMode, toggleDarkMode }: any) {
    const navigate = useNavigate();
    const searchRef = useRef<HTMLInputElement>(null);

    const [notes, setNotes] = useState<any[]>([]);
    const [allTags, setAllTags] = useState<any[]>([]);
    const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [sort, setSort] = useState<'date' | 'title'>('date');
    const [filterFavorites, setFilterFavorites] = useState(false);
    const [filterTagId, setFilterTagId] = useState<string | null>(null);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);

    const [showNewNoteModal, setShowNewNoteModal] = useState(false);
    const [showTagManager, setShowTagManager] = useState(false);
    const [noteTagModal, setNoteTagModal] = useState<any | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
    const [newTitle, setNewTitle] = useState('');

    // Animated editor panel
    const [editorVisible, setEditorVisible] = useState(false);
    useEffect(() => {
        if (selectedNoteId) setTimeout(() => setEditorVisible(true), 10);
        else setEditorVisible(false);
    }, [selectedNoteId]);

    const fetchNotes = useCallback(async (q = searchQuery, pg = page, fav = filterFavorites, tid = filterTagId, srt = sort) => {
        setLoading(true);
        try {
            const params = new URLSearchParams({ page: String(pg), limit: '12', sort: srt });
            if (q) params.set('q', q);
            if (fav) params.set('favorites', '1');
            if (tid) params.set('tagId', tid);
            const data = await apiFetch(`/notes?${params}`);
            setNotes(data.notes || []);
            setTotalPages(data.totalPages || 1);
        } catch (e) { console.error(e); }
        finally { setLoading(false); }
    }, [searchQuery, page, filterFavorites, filterTagId, sort]);

    useEffect(() => { fetchNotes(); }, [fetchNotes]);

    const fetchAllTags = useCallback(async () => {
        try { setAllTags(await apiFetch('/tags')); } catch (e) { console.error(e); }
    }, []);
    useEffect(() => { fetchAllTags(); }, [fetchAllTags]);

    // Keyboard shortcuts
    useEffect(() => {
        const handler = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'n') { e.preventDefault(); setShowNewNoteModal(true); }
            if ((e.ctrlKey || e.metaKey) && e.key === 'k') { e.preventDefault(); searchRef.current?.focus(); }
            if (e.key === 'Escape') { setShowNewNoteModal(false); setShowTagManager(false); setNoteTagModal(null); setDeleteTarget(null); }
        };
        window.addEventListener('keydown', handler);
        return () => window.removeEventListener('keydown', handler);
    }, []);

    const toggleFavorite = async (note: any, e: React.MouseEvent) => {
        e.stopPropagation();
        const next = !note.isFavorite;
        setNotes(prev => prev.map(n => n.id === note.id ? { ...n, isFavorite: next } : n));
        await apiFetch(`/notes/${note.id}`, { method: 'PATCH', body: JSON.stringify({ isFavorite: next }) });
    };

    const confirmDelete = async () => {
        if (!deleteTarget) return;
        await apiFetch(`/notes/${deleteTarget.id}`, { method: 'DELETE' });
        setNotes(prev => prev.filter(n => n.id !== deleteTarget.id));
        if (selectedNoteId === deleteTarget.id) setSelectedNoteId(null);
        setDeleteTarget(null);
    };

    const createNote = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newTitle.trim()) return;
        const note = await apiFetch('/notes', { method: 'POST', body: JSON.stringify({ title: newTitle.trim() }) });
        setNotes(prev => [note, ...prev]);
        setNewTitle('');
        setShowNewNoteModal(false);
        setSelectedNoteId(note.id);
    };

    const handleNoteTagsChanged = (noteId: string, tags: any[]) => {
        setNotes(prev => prev.map(n => n.id === noteId ? { ...n, tags } : n));
    };

    const handleSearch = (q: string) => {
        setSearchQuery(q);
        setPage(1);
        fetchNotes(q, 1, filterFavorites, filterTagId, sort);
    };

    const selectedNote = notes.find(n => n.id === selectedNoteId);

    return (
        <>
            <style>{`
                @keyframes fadeIn { from { opacity: 0 } to { opacity: 1 } }
                @keyframes scaleIn { from { transform: scale(0.95); opacity: 0 } to { transform: scale(1); opacity: 1 } }
                @keyframes slideInLeft { from { transform: translateX(-12px); opacity: 0 } to { transform: translateX(0); opacity: 1 } }
                @keyframes slideInRight { from { transform: translateX(12px); opacity: 0 } to { transform: translateX(0); opacity: 1 } }
                @keyframes slideUp { from { transform: translateY(6px); opacity: 0 } to { transform: translateY(0); opacity: 1 } }
                .note-card { animation: slideUp 0.2s ease both; }
                .editor-panel { transition: opacity 0.25s ease, transform 0.25s ease; }
                .editor-panel.hidden-panel { opacity: 0; transform: translateX(8px); pointer-events: none; }
                .editor-panel.visible-panel { opacity: 1; transform: translateX(0); }
            `}</style>

            {/* Modals */}
            {deleteTarget && (
                <ConfirmModal title="Delete Note" message={`Delete "${deleteTarget.title}"? This cannot be undone.`}
                    confirmLabel="Delete" onConfirm={confirmDelete} onCancel={() => setDeleteTarget(null)} />
            )}
            {showTagManager && (
                <TagManagerModal onClose={() => setShowTagManager(false)} onTagsChanged={fetchAllTags} />
            )}
            {noteTagModal && (
                <NoteTagModal note={noteTagModal} allTags={allTags} onClose={() => setNoteTagModal(null)} onTagsChanged={handleNoteTagsChanged} />
            )}
            {showNewNoteModal && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[200] flex items-center justify-center p-4"
                    style={{ animation: 'fadeIn 0.15s ease' }}>
                    <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-800 w-full max-w-md p-6"
                        style={{ animation: 'scaleIn 0.15s ease' }}>
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-5">New Note</h3>
                        <form onSubmit={createNote} className="space-y-4">
                            <input autoFocus required value={newTitle} onChange={e => setNewTitle(e.target.value)}
                                placeholder="Note title…"
                                className="w-full px-4 py-3 text-sm border-2 border-gray-200 dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-800 dark:text-white focus:border-indigo-500 focus:outline-none transition-all" />
                            <div className="flex justify-end gap-2">
                                <button type="button" onClick={() => setShowNewNoteModal(false)} className="px-4 py-2 text-sm text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-all active:scale-95">Cancel</button>
                                <button type="submit" className="px-5 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-all active:scale-95 shadow-sm">Create</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <div className="flex h-screen bg-slate-50 dark:bg-gray-950 transition-colors overflow-hidden">
                {/* ===== SIDEBAR ===== */}
                <aside className="w-72 shrink-0 flex flex-col bg-white dark:bg-gray-900 border-r border-gray-100 dark:border-gray-800 transition-colors"
                    style={{ animation: 'slideInLeft 0.25s ease' }}>

                    {/* Sidebar Header */}
                    <div className="px-4 pt-4 pb-3 border-b border-gray-100 dark:border-gray-800">
                        <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-2.5">
                                {user.avatarUrl ? (
                                    <img src={user.avatarUrl} alt="" className="w-8 h-8 rounded-full object-cover ring-2 ring-indigo-100 dark:ring-indigo-900" />
                                ) : (
                                    <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-white font-bold text-sm">
                                        {user.name?.charAt(0)?.toUpperCase()}
                                    </div>
                                )}
                                <div>
                                    <p className="text-sm font-bold text-gray-900 dark:text-white leading-tight">{user.name}</p>
                                    <p className="text-[10px] text-gray-400 leading-tight">{notes.length} notes</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-1">
                                <button onClick={toggleDarkMode} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all active:scale-90">
                                    {darkMode ? <Sun size={16} /> : <Moon size={16} />}
                                </button>
                                <button onClick={() => navigate('/settings')} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all active:scale-90">
                                    <Settings2 size={16} />
                                </button>
                                <button onClick={() => { removeToken(); navigate('/login'); }} className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all active:scale-90">
                                    <LogOut size={16} />
                                </button>
                            </div>
                        </div>

                        {/* Search */}
                        <div className="relative">
                            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                            <input ref={searchRef} type="search" placeholder="Search… (⌘K)"
                                value={searchQuery} onChange={e => handleSearch(e.target.value)}
                                className="w-full pl-8 pr-3 py-2 text-sm bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl dark:text-white focus:border-indigo-400 focus:outline-none transition-all placeholder-gray-400" />
                        </div>
                    </div>

                    {/* Filters row */}
                    <div className="px-3 py-2 border-b border-gray-100 dark:border-gray-800 flex items-center gap-1.5 flex-wrap">
                        <button onClick={() => { setFilterFavorites(f => !f); setPage(1); }}
                            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all active:scale-95 ${filterFavorites ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300' : 'text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 dark:text-gray-400'}`}>
                            <StarFilled size={11} /> Favorites
                        </button>
                        <select value={sort} onChange={e => { setSort(e.target.value as any); setPage(1); }}
                            className="text-xs font-semibold bg-transparent text-gray-500 dark:text-gray-400 outline-none cursor-pointer py-1 px-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-all">
                            <option value="date">Latest</option>
                            <option value="title">A→Z</option>
                        </select>
                        <button onClick={() => setShowTagManager(true)}
                            className="ml-auto flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 dark:text-gray-400 transition-all active:scale-95">
                            <TagIcon size={11} /> Tags
                        </button>
                    </div>

                    {/* Tag filter pills */}
                    {allTags.length > 0 && (
                        <div className="px-3 py-2 border-b border-gray-100 dark:border-gray-800 flex gap-1.5 flex-wrap"
                            style={{ animation: 'slideUp 0.2s ease' }}>
                            <button onClick={() => { setFilterTagId(null); setPage(1); }}
                                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold transition-all active:scale-95 ${!filterTagId ? 'bg-indigo-600 text-white' : 'bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'}`}>
                                All
                            </button>
                            {allTags.map(tag => (
                                <button key={tag.id} onClick={() => { setFilterTagId(tid => tid === tag.id ? null : tag.id); setPage(1); }}
                                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold transition-all active:scale-95 ${filterTagId === tag.id ? 'bg-indigo-600 text-white' : `${tagColor(tag.name)} hover:opacity-80`}`}>
                                    {tag.name}
                                </button>
                            ))}
                        </div>
                    )}

                    {/* New Note Button */}
                    <div className="px-3 py-2">
                        <button onClick={() => setShowNewNoteModal(true)}
                            className="w-full flex items-center justify-center gap-1.5 px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl transition-all active:scale-[0.97] shadow-sm hover:shadow-md">
                            <Plus size={15} /> New Note <span className="text-xs text-indigo-300 ml-1 hidden sm:inline">⌘N</span>
                        </button>
                    </div>

                    {/* Note List */}
                    <div className="flex-1 overflow-y-auto px-2 py-1 space-y-0.5">
                        {loading && (
                            <div className="space-y-2 p-2">
                                {[1, 2, 3, 4].map(i => (
                                    <div key={i} className="h-16 bg-gray-100 dark:bg-gray-800 rounded-xl animate-pulse" style={{ animationDelay: `${i * 80}ms` }} />
                                ))}
                            </div>
                        )}
                        {!loading && notes.length === 0 && (
                            <div className="flex flex-col items-center justify-center py-12 gap-3 text-gray-400" style={{ animation: 'fadeIn 0.3s ease' }}>
                                <FileText size={32} className="opacity-30" />
                                <p className="text-sm font-medium">No notes found</p>
                            </div>
                        )}
                        {!loading && notes.map((note, i) => (
                            <div key={note.id} className="note-card group relative" style={{ animationDelay: `${i * 30}ms` }}>
                                <button onClick={() => setSelectedNoteId(note.id === selectedNoteId ? null : note.id)}
                                    className={`w-full text-left px-3 py-2.5 rounded-xl transition-all duration-150 ${
                                        selectedNoteId === note.id
                                            ? 'bg-indigo-50 dark:bg-indigo-900/30 border-l-2 border-indigo-500'
                                            : 'hover:bg-gray-50 dark:hover:bg-gray-800/60'
                                    }`}>
                                    <div className="flex items-start gap-1.5">
                                        <div className="flex-1 min-w-0">
                                            <p className={`text-sm font-semibold truncate ${selectedNoteId === note.id ? 'text-indigo-800 dark:text-indigo-200' : 'text-gray-900 dark:text-gray-100'}`}>
                                                {note.title}
                                            </p>
                                            {note.snippet && <p className="text-xs text-gray-400 dark:text-gray-500 truncate mt-0.5 leading-relaxed">{note.snippet}</p>}
                                            <div className="flex flex-wrap items-center gap-1 mt-1.5">
                                                <span className="text-[10px] text-gray-300 dark:text-gray-600 flex items-center gap-0.5">
                                                    <Clock size={9} /> {new Date(note.updatedAt).toLocaleDateString()}
                                                </span>
                                                {(note.tags || []).map((tag: any) => (
                                                    <span key={tag.id} className={`px-1.5 py-0 rounded-md text-[10px] font-semibold ${tagColor(tag.name)}`}>{tag.name}</span>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                </button>

                                {/* Note action buttons */}
                                <div className="absolute right-1 top-1 flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-all duration-150">
                                    <button onClick={(e) => toggleFavorite(note, e)} title={note.isFavorite ? 'Unfavorite' : 'Favorite'}
                                        className={`p-1 rounded-lg transition-all active:scale-90 ${note.isFavorite ? 'text-amber-500' : 'text-gray-300 dark:text-gray-600 hover:text-amber-400'}`}>
                                        {note.isFavorite ? <StarFilled size={12} /> : <StarEmpty size={12} />}
                                    </button>
                                    <button onClick={(e) => { e.stopPropagation(); setNoteTagModal(note); }} title="Assign tags"
                                        className="p-1 rounded-lg text-gray-300 dark:text-gray-600 hover:text-violet-500 transition-all active:scale-90">
                                        <TagIcon size={12} />
                                    </button>
                                    <button onClick={(e) => { e.stopPropagation(); setDeleteTarget(note); }} title="Delete"
                                        className="p-1 rounded-lg text-gray-300 dark:text-gray-600 hover:text-red-500 transition-all active:scale-90">
                                        <Trash2 size={12} />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div className="px-3 py-2 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between">
                            <button disabled={page === 1} onClick={() => setPage(p => Math.max(1, p - 1))}
                                className="px-3 py-1 text-xs font-semibold text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg disabled:opacity-30 transition-all active:scale-95">← Prev</button>
                            <span className="text-xs text-gray-400">{page} / {totalPages}</span>
                            <button disabled={page === totalPages} onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                                className="px-3 py-1 text-xs font-semibold text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg disabled:opacity-30 transition-all active:scale-95">Next →</button>
                        </div>
                    )}
                </aside>

                {/* ===== EDITOR AREA ===== */}
                <main className="flex-1 overflow-hidden flex flex-col min-w-0 transition-colors">
                    {selectedNoteId ? (
                        <div className={`editor-panel flex-1 h-full overflow-hidden ${editorVisible ? 'visible-panel' : 'hidden-panel'}`}>
                            {/* Editor header */}
                            <div className="px-5 py-3 border-b border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 flex items-center gap-3 shrink-0" style={{ animation: 'slideUp 0.2s ease' }}>
                                <ChevronRight size={14} className="text-gray-400 rotate-180 cursor-pointer hover:text-indigo-500 transition-all" onClick={() => setSelectedNoteId(null)} />
                                <h2 className="font-bold text-gray-900 dark:text-white text-base truncate">{selectedNote?.title || 'Note'}</h2>
                                {(selectedNote?.tags || []).map((tag: any) => (
                                    <span key={tag.id} className={`px-2 py-0.5 rounded-md text-xs font-semibold ${tagColor(tag.name)}`}>{tag.name}</span>
                                ))}
                                <div className="ml-auto flex items-center gap-1.5">
                                    <button onClick={() => setNoteTagModal(selectedNote)}
                                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-all active:scale-95">
                                        <TagIcon size={13} /> Tags
                                    </button>
                                </div>
                            </div>
                            <div className="flex-1 overflow-hidden h-[calc(100%-52px)]">
                                <Editor noteId={selectedNoteId} />
                            </div>
                        </div>
                    ) : (
                        <div className="flex-1 flex items-center justify-center flex-col gap-4 text-gray-300 dark:text-gray-700 select-none"
                            style={{ animation: 'fadeIn 0.3s ease' }}>
                            <FileText size={64} className="opacity-20" />
                            <div className="text-center">
                                <p className="text-lg font-semibold text-gray-400 dark:text-gray-600">Select a note</p>
                                <p className="text-sm text-gray-300 dark:text-gray-700 mt-1">or press <kbd className="px-1.5 py-0.5 bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 rounded text-xs font-mono">⌘N</kbd> to create one</p>
                            </div>
                        </div>
                    )}
                </main>
            </div>
        </>
    );
}
