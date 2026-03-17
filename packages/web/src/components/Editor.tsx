import { useEffect, useState, useCallback, useRef } from 'react';
import { apiFetch } from '../lib/api';
// Custom image node — avoids @tiptap/extension-image version conflict with @tiptap/core
import { Node, mergeAttributes } from '@tiptap/core';
import Underline from '@tiptap/extension-underline';
import Link from '@tiptap/extension-link';
import TextAlign from '@tiptap/extension-text-align';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight';
import Placeholder from '@tiptap/extension-placeholder';
import Highlight from '@tiptap/extension-highlight';
import { Color } from '@tiptap/extension-color';
import TextStyle from '@tiptap/extension-text-style';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Collaboration from '@tiptap/extension-collaboration';
import * as Y from 'yjs';
import { io } from 'socket.io-client';
import { SocketIOProvider } from '../lib/y-socket-provider';
// lowlight v2 API — import the pre-built common instance
import { lowlight } from 'lowlight/lib/common.js';

// Lightweight custom image node — no external package needed
const InlineImage = Node.create({
    name: 'image',
    group: 'block',
    inline: false,
    atom: true,
    draggable: true,
    addAttributes() {
        return {
            src: { default: null },
            alt: { default: null },
            title: { default: null },
        };
    },
    parseHTML() {
        return [{ tag: 'img[src]' }];
    },
    renderHTML({ HTMLAttributes }) {
        return ['img', mergeAttributes({ class: 'max-w-full h-auto rounded-lg my-2' }, HTMLAttributes)];
    },
    addCommands() {
        return {
            setImage: (attrs: any) => ({ commands }: any) => {
                return commands.insertContent({ type: this.name, attrs });
            },
        } as any;
    },
});

// --- SVG Icon Components ---
const Ic = ({ d, children, size = 16, className = '', viewBox = '0 0 24 24' }: any) => (
    <svg width={size} height={size} viewBox={viewBox} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
        {d ? <path d={d} /> : children}
    </svg>
);

const BoldIc = () => <Ic><path d="M6 4h8a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z" /><path d="M6 12h9a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z" /></Ic>;
const ItalicIc = () => <Ic><line x1="19" y1="4" x2="10" y2="4" /><line x1="14" y1="20" x2="5" y2="20" /><line x1="15" y1="4" x2="9" y2="20" /></Ic>;
const UnderlineIc = () => <Ic><path d="M6 3v7a6 6 0 0 0 6 6 6 6 0 0 0 6-6V3" /><line x1="4" y1="21" x2="20" y2="21" /></Ic>;
const StrikeIc = () => <Ic><path d="M17.3 12.3a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4" /><path d="M6.7 11.7a4 4 0 0 1 4-4H14a4 4 0 0 1 4 4" /><line x1="4" y1="12" x2="20" y2="12" /></Ic>;
const H1Ic = () => <Ic size={16} viewBox="0 0 24 24"><path d="M4 12h8" /><path d="M4 18V6" /><path d="M12 18V6" /><path d="m17 12 3-2v8" /></Ic>;
const H2Ic = () => <Ic size={16} viewBox="0 0 24 24"><path d="M4 12h8" /><path d="M4 18V6" /><path d="M12 18V6" /><path d="M21 18h-4c0-4 4-3 4-6 0-1.5-2-2.5-4-1" /></Ic>;
const H3Ic = () => <Ic size={16} viewBox="0 0 24 24"><path d="M4 12h8" /><path d="M4 18V6" /><path d="M12 18V6" /><path d="M17.5 10.5c1.7-1 3.5 0 3.5 1.5a2 2 0 0 1-2 2" /><path d="M17 17.5c2 1.5 4 .3 4-1.5a2 2 0 0 0-2-2" /></Ic>;
const BulletIc = () => <Ic><line x1="9" y1="6" x2="20" y2="6" /><line x1="9" y1="12" x2="20" y2="12" /><line x1="9" y1="18" x2="20" y2="18" /><circle cx="4" cy="6" r="1" fill="currentColor" stroke="none" /><circle cx="4" cy="12" r="1" fill="currentColor" stroke="none" /><circle cx="4" cy="18" r="1" fill="currentColor" stroke="none" /></Ic>;
const OrderedIc = () => <Ic><line x1="10" y1="6" x2="21" y2="6" /><line x1="10" y1="12" x2="21" y2="12" /><line x1="10" y1="18" x2="21" y2="18" /><path d="M4 6h1v4" /><path d="M4 10h2" /><path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1" /></Ic>;
const TaskIc = () => <Ic><path d="M9 11l3 3L22 4" /><rect x="1" y="3" width="8" height="8" rx="1" /><path d="M1 13h8v8H1z" /></Ic>;
const CodeIc = () => <Ic><polyline points="16 18 22 12 16 6" /><polyline points="8 6 2 12 8 18" /></Ic>;
const BlockquoteIc = () => <Ic><path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V20c0 1 0 1 1 1z" /><path d="M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3c0 1 0 1 1 1z" /></Ic>;
const AlignLeftIc = () => <Ic><line x1="21" y1="6" x2="3" y2="6" /><line x1="15" y1="12" x2="3" y2="12" /><line x1="17" y1="18" x2="3" y2="18" /></Ic>;
const AlignCenterIc = () => <Ic><line x1="21" y1="6" x2="3" y2="6" /><line x1="17" y1="12" x2="7" y2="12" /><line x1="19" y1="18" x2="5" y2="18" /></Ic>;
const AlignRightIc = () => <Ic><line x1="21" y1="6" x2="3" y2="6" /><line x1="21" y1="12" x2="9" y2="12" /><line x1="21" y1="18" x2="7" y2="18" /></Ic>;
const HighlightIc = () => <Ic><path d="m9 11-6 6v3h3l6-6" /><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4" /></Ic>;
const LinkIc = () => <Ic><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" /><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" /></Ic>;
const ImageIc = () => <Ic><rect x="3" y="3" width="18" height="18" rx="2" ry="2" /><circle cx="8.5" cy="8.5" r="1.5" /><polyline points="21 15 16 10 5 21" /></Ic>;
const ClockIc = () => <Ic><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></Ic>;
const HistoryIc = () => <Ic><path d="M3 3v5h5" /><path d="M3.05 13A9 9 0 1 0 6 5.3L3 8" /></Ic>;
const CheckIc = () => <Ic><polyline points="20 6 9 17 4 12" /></Ic>;
const XCircleIc = () => <Ic><circle cx="12" cy="12" r="10" /><line x1="15" y1="9" x2="9" y2="15" /><line x1="9" y1="9" x2="15" y2="15" /></Ic>;

// Toolbar button helper
const ToolBtn = ({ onClick, active = false, title, children, className = '' }: any) => (
    <button
        type="button"
        title={title}
        onClick={onClick}
        className={`flex items-center justify-center w-7 h-7 rounded-md text-sm transition-colors ${
            active
                ? 'bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300'
                : `text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700/80 ${className}`
        }`}
    >
        {children}
    </button>
);

const ToolDivider = () => <div className="w-px h-5 bg-gray-200 dark:bg-gray-700 self-center mx-0.5" />;

// --- Main Editor Wrapper ---
export function Editor({ noteId }: { noteId: string }) {
    const [doc, setDoc] = useState<Y.Doc>();

    useEffect(() => {
        const ydoc = new Y.Doc();
        const socket = io('http://127.0.0.1:3001');
        const socketProvider = new SocketIOProvider(socket, noteId, ydoc);
        setDoc(ydoc);

        return () => {
            socketProvider.destroy();
            socket.disconnect();
            ydoc.destroy();
        };
    }, [noteId]);

    if (!doc) return <div className="p-4 text-gray-500 animate-pulse">Loading Editor...</div>;
    return <TiptapEditor doc={doc} noteId={noteId} />;
}

// --- Link Dialog Modal ---
function LinkDialog({ onConfirm, onCancel, initialUrl = '' }: { onConfirm: (url: string) => void; onCancel: () => void; initialUrl?: string }) {
    const [url, setUrl] = useState(initialUrl);
    return (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
            <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-800 w-full max-w-md p-6">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Insert Link</h3>
                <input
                    autoFocus
                    type="url"
                    value={url}
                    onChange={e => setUrl(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') onConfirm(url); if (e.key === 'Escape') onCancel(); }}
                    placeholder="https://example.com"
                    className="w-full px-4 py-2.5 border-2 border-gray-200 dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-800 dark:text-white focus:border-indigo-500 focus:outline-none mb-4 text-sm"
                />
                <div className="flex justify-end gap-2">
                    <button onClick={onCancel} className="px-4 py-2 text-sm font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-colors">Cancel</button>
                    {initialUrl && (
                        <button onClick={() => onConfirm('')} className="px-4 py-2 text-sm font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl transition-colors">Remove Link</button>
                    )}
                    <button onClick={() => onConfirm(url)} className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors">Apply</button>
                </div>
            </div>
        </div>
    );
}

// --- Main TipTap Editor Component ---
function TiptapEditor({ doc, noteId }: { doc: Y.Doc, noteId: string }) {
    const [showVersions, setShowVersions] = useState(false);
    const [versions, setVersions] = useState<any[]>([]);
    const [margin, setMargin] = useState<'normal' | 'narrow' | 'wide'>('normal');
    const [showLinkDialog, setShowLinkDialog] = useState(false);
    const [wordCount, setWordCount] = useState(0);
    const [charCount, setCharCount] = useState(0);
    const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
    const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const editor = useEditor({
        extensions: [
            StarterKit.configure({ history: false, codeBlock: false }),
            Collaboration.configure({ document: doc }),
            InlineImage,
            Underline,
            Link.configure({ openOnClick: false, HTMLAttributes: { class: 'text-indigo-600 dark:text-indigo-400 underline cursor-pointer' } }),
            TextAlign.configure({ types: ['heading', 'paragraph'] }),
            TaskList,
            TaskItem.configure({ nested: true }),
            // @ts-ignore (lowlight v2 type compat)
            CodeBlockLowlight.configure({ lowlight }),
            Placeholder.configure({ placeholder: 'Start writing your note here…' }),
            Highlight.configure({ multicolor: false }),
            TextStyle,
            Color,
        ],
        editorProps: {
            attributes: {
                class: 'prose prose-slate dark:prose-invert prose-sm sm:prose lg:prose-lg mx-auto focus:outline-none min-h-[800px]',
            },
        },
        onUpdate: ({ editor }) => {
            const json = editor.getJSON();
            const text = editor.getText();
            const words = text.trim() ? text.trim().split(/\s+/).length : 0;
            setWordCount(words);
            setCharCount(text.length);

            // Debounced auto-save — fires 1.5s after the last keystroke
            if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
            setSaveStatus('saving');
            saveTimerRef.current = setTimeout(async () => {
                try {
                    // Use first node text as the title
                    const firstNode = json.content?.[0];
                    const title = firstNode?.content?.[0]?.text?.trim() || 'Untitled';
                    // Snippet: body text after the first line, up to 200 chars
                    const bodyText = text.split('\n').slice(1).join(' ').trim();
                    const snippet = bodyText.slice(0, 200);

                    await apiFetch(`/notes/${noteId}`, {
                        method: 'PATCH',
                        body: JSON.stringify({ title, snippet, wordCount: words }),
                    });
                    setSaveStatus('saved');
                    setTimeout(() => setSaveStatus('idle'), 2000);
                } catch (e) {
                    console.error('Auto-save failed', e);
                    setSaveStatus('error');
                    setTimeout(() => setSaveStatus('idle'), 3000);
                }
            }, 1500);
        },
    });

    const getMarginClass = () => {
        switch (margin) {
            case 'narrow': return 'px-10 py-12';
            case 'wide': return 'px-32 py-20';
            case 'normal': default: return 'px-20 py-16';
        }
    };

    const saveVersion = useCallback(async () => {
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`http://127.0.0.1:3001/api/versions/${noteId}`, {
                method: 'POST',
                headers: token ? { Authorization: `Bearer ${token}` } : {}
            });
            if (!res.ok) throw new Error('Failed to save version');
            const btn = document.getElementById('save-snapshot-btn');
            if (btn) { btn.textContent = '✓ Saved!'; setTimeout(() => { if (btn) btn.textContent = 'Save Snapshot'; }, 2000); }
        } catch (e) { console.error(e); }
    }, [noteId]);

    const fetchVersions = async () => {
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`http://127.0.0.1:3001/api/versions/${noteId}`, {
                headers: token ? { Authorization: `Bearer ${token}` } : {}
            });
            if (!res.ok) throw new Error('Failed to fetch versions');
            const data = await res.json();
            setVersions(data);
            setShowVersions(true);
        } catch (e) { console.error(e); }
    };

    const viewVersion = async (versionId: string) => {
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`http://127.0.0.1:3001/api/versions/${noteId}/${versionId}`, {
                headers: token ? { Authorization: `Bearer ${token}` } : {}
            });
            if (!res.ok) throw new Error('Failed to fetch version content');
            const data = await res.json();
            if (confirm('Applying this version will overwrite the current note for everyone. Proceed?')) {
                const uint8Array = new Uint8Array(data.snapshot);
                Y.applyUpdate(doc, uint8Array);
                setShowVersions(false);
            }
        } catch (e) { console.error(e); }
    };

    const addImage = () => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.onchange = async (e: any) => {
            const file = e.target.files?.[0];
            if (!file) return;
            const formData = new FormData();
            formData.append('file', file);
            try {
                const token = localStorage.getItem('token');
                const res = await fetch('http://127.0.0.1:3001/api/upload', {
                    method: 'POST',
                    headers: token ? { Authorization: `Bearer ${token}` } : {},
                    body: formData
                });
                if (!res.ok) throw new Error('Upload failed');
                const data = await res.json();
                (editor as any)?.chain().focus().setImage({ src: data.url }).run();
            } catch (err) {
                console.error('Upload error', err);
                alert('Failed to upload image.');
            }
        };
        input.click();
    };

    const openLinkDialog = () => setShowLinkDialog(true);

    const handleLinkConfirm = (url: string) => {
        setShowLinkDialog(false);
        if (!editor) return;
        if (!url) { editor.chain().focus().unsetLink().run(); return; }
        const href = url.startsWith('http') ? url : `https://${url}`;
        editor.chain().focus().setLink({ href }).run();
    };

    if (!editor) return <div className="p-4 text-gray-500 animate-pulse">Initializing Editor...</div>;

    return (
        <>
            {showLinkDialog && (
                <LinkDialog
                    initialUrl={editor.getAttributes('link').href || ''}
                    onConfirm={handleLinkConfirm}
                    onCancel={() => setShowLinkDialog(false)}
                />
            )}

            <div className="flex flex-col h-full overflow-hidden transition-colors bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm">

                {/* ===== TOOLBAR ===== */}
                <div className="border-b border-gray-100 dark:border-gray-800 p-1.5 flex gap-0.5 bg-gray-50/80 dark:bg-gray-800/60 backdrop-blur-sm flex-wrap items-center shrink-0">
                    {/* Headings */}
                    <ToolBtn onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} active={editor.isActive('heading', { level: 1 })} title="Heading 1"><H1Ic /></ToolBtn>
                    <ToolBtn onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} active={editor.isActive('heading', { level: 2 })} title="Heading 2"><H2Ic /></ToolBtn>
                    <ToolBtn onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} active={editor.isActive('heading', { level: 3 })} title="Heading 3"><H3Ic /></ToolBtn>
                    <ToolDivider />
                    {/* Text format */}
                    <ToolBtn onClick={() => editor.chain().focus().toggleBold().run()} active={editor.isActive('bold')} title="Bold (Ctrl+B)"><BoldIc /></ToolBtn>
                    <ToolBtn onClick={() => editor.chain().focus().toggleItalic().run()} active={editor.isActive('italic')} title="Italic (Ctrl+I)"><ItalicIc /></ToolBtn>
                    <ToolBtn onClick={() => editor.chain().focus().toggleUnderline().run()} active={editor.isActive('underline')} title="Underline (Ctrl+U)"><UnderlineIc /></ToolBtn>
                    <ToolBtn onClick={() => editor.chain().focus().toggleStrike().run()} active={editor.isActive('strike')} title="Strikethrough"><StrikeIc /></ToolBtn>
                    <ToolBtn onClick={() => editor.chain().focus().toggleHighlight().run()} active={editor.isActive('highlight')} title="Highlight"><HighlightIc /></ToolBtn>
                    <ToolBtn onClick={() => editor.chain().focus().toggleCode().run()} active={editor.isActive('code')} title="Inline Code"><CodeIc /></ToolBtn>
                    <ToolDivider />
                    {/* Align */}
                    <ToolBtn onClick={() => editor.chain().focus().setTextAlign('left').run()} active={editor.isActive({ textAlign: 'left' })} title="Align Left"><AlignLeftIc /></ToolBtn>
                    <ToolBtn onClick={() => editor.chain().focus().setTextAlign('center').run()} active={editor.isActive({ textAlign: 'center' })} title="Align Center"><AlignCenterIc /></ToolBtn>
                    <ToolBtn onClick={() => editor.chain().focus().setTextAlign('right').run()} active={editor.isActive({ textAlign: 'right' })} title="Align Right"><AlignRightIc /></ToolBtn>
                    <ToolDivider />
                    {/* Lists */}
                    <ToolBtn onClick={() => editor.chain().focus().toggleBulletList().run()} active={editor.isActive('bulletList')} title="Bullet List"><BulletIc /></ToolBtn>
                    <ToolBtn onClick={() => editor.chain().focus().toggleOrderedList().run()} active={editor.isActive('orderedList')} title="Numbered List"><OrderedIc /></ToolBtn>
                    <ToolBtn onClick={() => editor.chain().focus().toggleTaskList().run()} active={editor.isActive('taskList')} title="Task Checklist"><TaskIc /></ToolBtn>
                    <ToolDivider />
                    {/* Blocks */}
                    <ToolBtn onClick={() => editor.chain().focus().toggleCodeBlock().run()} active={editor.isActive('codeBlock')} title="Code Block"><CodeIc /></ToolBtn>
                    <ToolBtn onClick={() => editor.chain().focus().toggleBlockquote().run()} active={editor.isActive('blockquote')} title="Blockquote"><BlockquoteIc /></ToolBtn>
                    <ToolBtn onClick={openLinkDialog} active={editor.isActive('link')} title="Insert Link"><LinkIc /></ToolBtn>
                    <ToolBtn onClick={addImage} title="Insert Image"><ImageIc /></ToolBtn>
                    <ToolDivider />
                    {/* Version actions */}
                    <button id="save-snapshot-btn" type="button" onClick={saveVersion}
                        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 transition-colors"
                        title="Save a version snapshot">
                        <CheckIc /><span className="hidden sm:inline">Save Snapshot</span>
                    </button>
                    <button type="button" onClick={fetchVersions}
                        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold text-sky-700 dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-500/10 transition-colors"
                        title="View version history">
                        <HistoryIc /><span className="hidden sm:inline">History</span>
                    </button>
                    {/* Margins */}
                    <div className="ml-auto flex items-center gap-1.5">
                        <span className="text-[10px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider hidden md:inline">Margins</span>
                        <select value={margin} onChange={e => setMargin(e.target.value as any)}
                            className="px-2 py-1 rounded-lg text-xs font-semibold bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 cursor-pointer shadow-sm outline-none focus:ring-2 focus:ring-indigo-500/50">
                            <option value="narrow">Narrow</option>
                            <option value="normal">Normal</option>
                            <option value="wide">Wide</option>
                        </select>
                    </div>
                </div>

                {/* ===== VERSION HISTORY PANEL ===== */}
                {showVersions && (
                    <div className="bg-sky-50 dark:bg-gray-800/80 p-3 border-b border-sky-100 dark:border-gray-700 shrink-0">
                        <div className="flex justify-between items-center mb-2">
                            <h4 className="font-bold text-sm text-gray-800 dark:text-gray-200 flex items-center gap-1.5">
                                <ClockIc />Version History <span className="text-gray-400 font-normal text-xs">(click to restore)</span>
                            </h4>
                            <button onClick={() => setShowVersions(false)} className="p-1 text-gray-400 hover:text-red-500 dark:hover:text-red-400 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
                                <XCircleIc />
                            </button>
                        </div>
                        {versions.length === 0 ? (
                            <p className="text-xs text-gray-500 dark:text-gray-400 bg-white dark:bg-gray-900 p-2 rounded-lg border border-gray-100 dark:border-gray-800">No snapshots saved yet.</p>
                        ) : (
                            <ul className="space-y-1 max-h-28 overflow-y-auto">
                                {versions.map((v: any) => (
                                    <li key={v.id}>
                                        <button onClick={() => viewVersion(v.id)}
                                            className="w-full text-xs text-sky-700 dark:text-sky-400 hover:text-sky-800 hover:bg-white dark:hover:bg-sky-900/20 px-3 py-2 rounded-lg text-left transition-colors font-medium border border-transparent hover:border-sky-200 dark:hover:border-sky-800 flex items-center gap-2">
                                            <ClockIc />
                                            {new Date(v.createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                )}

                {/* ===== EDITOR CONTENT (A4 PAGE VIEW) ===== */}
                <div className="flex-1 overflow-y-auto bg-slate-100 dark:bg-gray-950 flex justify-center p-6 md:p-10" style={{ scrollbarWidth: 'thin' }}>
                    <div className={`w-full max-w-[816px] bg-white dark:bg-gray-900 min-h-[1056px] shadow-md border border-gray-200 dark:border-gray-800 ${getMarginClass()} transition-all duration-300 ease-in-out`}>
                        <EditorContent editor={editor} className="h-full min-h-full" />
                    </div>
                </div>

                {/* ===== STATUS BAR ===== */}
                <div className="shrink-0 flex items-center justify-between px-4 py-2 border-t border-gray-100 dark:border-gray-800 bg-gray-50/80 dark:bg-gray-800/40 text-xs text-gray-400 dark:text-gray-500 font-medium">
                    <span>{wordCount} words · {charCount} characters</span>
                    <span className={`transition-all duration-300 ${
                        saveStatus === 'saving' ? 'text-amber-500 dark:text-amber-400' :
                        saveStatus === 'saved'  ? 'text-emerald-500 dark:text-emerald-400' :
                        saveStatus === 'error'  ? 'text-red-500' : 'opacity-40'
                    }`}>
                        {saveStatus === 'saving' && '● Saving…'}
                        {saveStatus === 'saved'  && '✓ Saved'}
                        {saveStatus === 'error'  && '✕ Save failed'}
                        {saveStatus === 'idle'   && 'A4 Document View'}
                    </span>
                </div>
            </div>
        </>
    );
}
