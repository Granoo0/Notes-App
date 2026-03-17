import { useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../lib/api';

const Ic = ({ children, size = 20, className = '' }: any) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>{children}</svg>
);
const ArrowLeft = (p: any) => <Ic {...p}><line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" /></Ic>;
const Save = (p: any) => <Ic {...p}><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" /><polyline points="17 21 17 13 7 13 7 21" /><polyline points="7 3 7 8 15 8" /></Ic>;
const Camera = (p: any) => <Ic {...p}><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" /><circle cx="12" cy="13" r="4" /></Ic>;
const Mail = (p: any) => <Ic {...p}><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" /><polyline points="22,6 12,13 2,6" /></Ic>;
const Shield = (p: any) => <Ic {...p}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></Ic>;
const AlertTriangle = (p: any) => <Ic {...p}><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" /></Ic>;

function ConfirmModal({ message, onConfirm, onCancel }: { message: string; onConfirm: () => void; onCancel: () => void }) {
    return (
        <div className="fixed inset-0 bg-slate-900/50 dark:bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-800 w-full max-w-sm p-6">
                <div className="flex items-center gap-3 mb-3">
                    <div className="p-2 bg-red-100 dark:bg-red-900/30 rounded-xl text-red-600 dark:text-red-400"><AlertTriangle size={20} /></div>
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white">Confirm Action</h3>
                </div>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">{message}</p>
                <div className="flex justify-end gap-2">
                    <button onClick={onCancel} className="px-4 py-2 text-sm font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-colors">Cancel</button>
                    <button onClick={onConfirm} className="px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-xl transition-colors shadow-sm">Delete Account</button>
                </div>
            </div>
        </div>
    );
}

export function Settings({ user, onUpdateUser }: { user: any, onUpdateUser: (u: any) => void }) {
    const navigate = useNavigate();
    const avatarFileInputRef = useRef<HTMLInputElement>(null);

    const [name, setName] = useState(user.name || '');
    const [currentPassword, setCurrentPassword] = useState('');
    const [password, setPassword] = useState('');
    const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl || '');
    const [avatarUploading, setAvatarUploading] = useState(false);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

    // Reusable auto-save for name/avatar (not password)
    const saveProfile = useCallback(async (overrides?: { name?: string; avatarUrl?: string }) => {
        setError('');
        try {
            const body: any = {
                name: overrides?.name ?? name,
                ...(overrides?.avatarUrl !== undefined ? { avatarUrl: overrides.avatarUrl } : {}),
            };
            const updatedUser = await apiFetch('/auth/profile', { method: 'PUT', body: JSON.stringify(body) });
            onUpdateUser(updatedUser);
            setMessage('Saved ✓');
            setTimeout(() => setMessage(''), 2500);
        } catch (err: any) {
            setError(err.message || 'Failed to save');
        }
    }, [name, onUpdateUser]);

    const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setAvatarUploading(true);
        setError('');
        try {
            const formData = new FormData();
            formData.append('file', file);
            const token = localStorage.getItem('token');
            const res = await fetch('http://127.0.0.1:3001/api/upload', {
                method: 'POST',
                headers: token ? { Authorization: `Bearer ${token}` } : {},
                body: formData,
            });
            if (!res.ok) throw new Error('Upload failed');
            const data = await res.json();
            setAvatarUrl(data.url);
            // Auto-save immediately after avatar upload
            await saveProfile({ avatarUrl: data.url });
        } catch (err: any) {
            setError('Failed to upload avatar image. ' + (err.message || ''));
        } finally {
            setAvatarUploading(false);
        }
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setMessage('');
        setError('');
        try {
            const body: any = { name };
            if (avatarUrl !== user.avatarUrl) body.avatarUrl = avatarUrl;
            if (password) {
                if (!currentPassword) { setError('Please enter your current password to set a new one.'); return; }
                body.currentPassword = currentPassword;
                body.password = password;
            }
            const updatedUser = await apiFetch('/auth/profile', { method: 'PUT', body: JSON.stringify(body) });
            onUpdateUser(updatedUser);
            setMessage('Profile updated successfully!');
            setPassword('');
            setCurrentPassword('');
        } catch (err: any) {
            setError(err.message || 'Failed to update profile');
        }
    };

    const handleDeleteAccount = async () => {
        try {
            await apiFetch('/auth/account', { method: 'DELETE' });
            localStorage.removeItem('token');
            window.location.href = '/login';
        } catch (err: any) {
            setError(err.message || 'Failed to delete account');
            setShowDeleteConfirm(false);
        }
    };

    return (
        <>
            {showDeleteConfirm && (
                <ConfirmModal
                    message="This will permanently delete your account, all your notes, tags, and version history. This cannot be undone."
                    onConfirm={handleDeleteAccount}
                    onCancel={() => setShowDeleteConfirm(false)}
                />
            )}

            <div className="min-h-screen bg-slate-50 dark:bg-gray-950 text-slate-900 dark:text-gray-100 p-6 md:p-8 transition-colors">
                <div className="max-w-2xl mx-auto space-y-6">
                    <button
                        onClick={() => navigate('/')}
                        className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 font-semibold transition-colors mb-2"
                    >
                        <ArrowLeft size={18} />
                        <span>Back to Dashboard</span>
                    </button>

                    <h1 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">Profile Settings</h1>

                    <form onSubmit={handleSave} className="bg-white dark:bg-gray-900 rounded-3xl shadow-lg border border-gray-100 dark:border-gray-800 p-7 space-y-6">
                        {message && <div className="p-4 bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-400 rounded-xl font-medium text-sm">{message}</div>}
                        {error && <div className="p-4 bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-400 rounded-xl font-medium text-sm">{error}</div>}

                        {/* Avatar */}
                        <div>
                            <label className="block text-sm font-semibold text-slate-700 dark:text-gray-300 mb-3 pl-1">Profile Photo</label>
                            <div className="flex items-center gap-5">
                                <div className="relative group shrink-0">
                                    {avatarUrl ? (
                                        <img src={avatarUrl} alt="Avatar" className="w-20 h-20 rounded-full object-cover shadow-md border-2 border-gray-100 dark:border-gray-700" />
                                    ) : (
                                        <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-white font-bold text-3xl shadow-md">
                                            {name.charAt(0).toUpperCase()}
                                        </div>
                                    )}
                                    {avatarUploading && (
                                        <div className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center">
                                            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                        </div>
                                    )}
                                </div>
                                <div className="space-y-2 flex-1">
                                    <input ref={avatarFileInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarFileChange} />
                                    <button
                                        type="button"
                                        onClick={() => avatarFileInputRef.current?.click()}
                                        disabled={avatarUploading}
                                        className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-gray-700 dark:text-gray-200 bg-gray-100 dark:bg-gray-800 rounded-xl hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors disabled:opacity-60"
                                    >
                                        <Camera size={16} />
                                        {avatarUploading ? 'Uploading…' : 'Upload Photo'}
                                    </button>
                                    <p className="text-xs text-gray-400 dark:text-gray-500">Or paste a URL below</p>
                                    <input
                                        type="url"
                                        value={avatarUrl}
                                        onChange={e => setAvatarUrl(e.target.value)}
                                        onBlur={e => { if (e.target.value !== user.avatarUrl) saveProfile({ avatarUrl: e.target.value }); }}
                                        placeholder="https://example.com/photo.jpg"
                                        className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-800 focus:border-indigo-500 focus:outline-none dark:text-white transition-all"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Email (read-only) */}
                        <div>
                            <label className="block text-sm font-semibold text-slate-700 dark:text-gray-300 mb-2 pl-1">Email Address</label>
                            <div className="flex items-center gap-3 px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
                                <Mail size={16} className="text-gray-400 shrink-0" />
                                <span className="text-sm text-gray-600 dark:text-gray-300">{user.email}</span>
                                <span className="ml-auto text-xs font-medium px-2 py-0.5 rounded-lg bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400">Read-only</span>
                            </div>
                        </div>

                        {/* Full Name */}
                        <div>
                            <label className="block text-sm font-semibold text-slate-700 dark:text-gray-300 mb-2 pl-1">Full Name</label>
                            <input
                                type="text" required
                                className="w-full px-4 py-3 border-2 border-gray-200 dark:border-gray-800 rounded-xl bg-gray-50 dark:bg-gray-900 focus:bg-white dark:focus:bg-gray-800 focus:ring-0 focus:border-indigo-500 dark:text-white transition-all"
                                value={name} onChange={e => setName(e.target.value)}
                                onBlur={() => saveProfile()}
                            />
                        </div>

                        {/* Password section */}
                        <div className="pt-2 border-t border-gray-100 dark:border-gray-800 space-y-4">
                            <div className="flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-gray-300">
                                <Shield size={16} />
                                <span>Change Password</span>
                                <span className="text-xs font-normal text-gray-400">(leave blank to keep current)</span>
                            </div>
                            <div>
                                <label className="block text-sm text-slate-600 dark:text-gray-400 mb-1.5 pl-1">Current Password</label>
                                <input
                                    type="password"
                                    className="w-full px-4 py-3 border-2 border-gray-200 dark:border-gray-800 rounded-xl bg-gray-50 dark:bg-gray-900 focus:bg-white dark:focus:bg-gray-800 focus:ring-0 focus:border-indigo-500 dark:text-white transition-all placeholder-gray-400"
                                    value={currentPassword} onChange={e => setCurrentPassword(e.target.value)}
                                    placeholder="Enter current password to confirm"
                                />
                            </div>
                            <div>
                                <label className="block text-sm text-slate-600 dark:text-gray-400 mb-1.5 pl-1">New Password</label>
                                <input
                                    type="password"
                                    className="w-full px-4 py-3 border-2 border-gray-200 dark:border-gray-800 rounded-xl bg-gray-50 dark:bg-gray-900 focus:bg-white dark:focus:bg-gray-800 focus:ring-0 focus:border-indigo-500 dark:text-white transition-all placeholder-gray-400"
                                    value={password} onChange={e => setPassword(e.target.value)}
                                    placeholder="New password"
                                />
                            </div>
                        </div>

                        <div className="pt-4 border-t border-gray-100 dark:border-gray-800 flex justify-end">
                            <button type="submit" className="px-8 py-3 bg-indigo-600 text-white rounded-xl shadow-md font-semibold hover:bg-indigo-700 hover:-translate-y-0.5 transition-all flex items-center gap-2">
                                <Save size={18} />
                                <span>Save Changes</span>
                            </button>
                        </div>
                    </form>

                    {/* Danger Zone */}
                    <div className="bg-white dark:bg-gray-900 rounded-3xl shadow-lg border border-red-100 dark:border-red-900/30 p-7">
                        <div className="flex items-center gap-2 mb-4">
                            <AlertTriangle size={18} className="text-red-500" />
                            <h2 className="text-lg font-bold text-red-600 dark:text-red-400">Danger Zone</h2>
                        </div>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mb-5 leading-relaxed">
                            Permanently delete your account and all associated data, including notes, tags, and version history.
                            This action <strong>cannot be undone</strong>.
                        </p>
                        <button
                            type="button"
                            onClick={() => setShowDeleteConfirm(true)}
                            className="px-5 py-2.5 text-sm font-semibold text-red-600 dark:text-red-400 border-2 border-red-200 dark:border-red-800/50 rounded-xl hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                        >
                            Delete My Account
                        </button>
                    </div>
                </div>
            </div>
        </>
    );
}
