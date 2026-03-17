import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { createClient } from '@supabase/supabase-js';
import { authenticateToken } from './auth';
import { v4 as uuidv4 } from 'uuid';

export const uploadRouter = Router();
uploadRouter.use(authenticateToken);

const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseKey = process.env.SUPABASE_KEY || '';

// Detect if Supabase is properly configured.
// Accepts both the new sb_secret_... format (Supabase 2024+) and old eyJ... JWT format.
const supabaseConfigured =
    supabaseUrl.startsWith('https://') &&
    supabaseKey.length > 20 &&
    (supabaseKey.startsWith('eyJ') || supabaseKey.startsWith('sb_secret_') || supabaseKey.startsWith('sb_publishable_'));


const supabase = supabaseConfigured ? createClient(supabaseUrl, supabaseKey) : null;

if (!supabaseConfigured) {
    console.warn('[Upload] Supabase not configured or key is invalid — falling back to local disk storage.');
}

// --- Local storage setup ---
const UPLOADS_DIR = path.join(__dirname, '..', '..', 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Use memory storage (works for both Supabase and local disk paths)
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
});


uploadRouter.post('/', upload.single('file'), async (req: any, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }

        const file = req.file;
        const fileExt = (file.originalname.split('.').pop() || 'jpg').toLowerCase();
        const uniqueName = `${req.user.userId}-${uuidv4()}.${fileExt}`;

        // --- Try Supabase first ---
        if (supabase) {
            const supabasePath = uniqueName;
            const { error } = await supabase
                .storage
                .from('attachments')
                .upload(supabasePath, file.buffer, {
                    contentType: file.mimetype,
                    upsert: false
                });

            if (!error) {
                const { data: { publicUrl } } = supabase.storage.from('attachments').getPublicUrl(supabasePath);
                console.log('[Upload] Uploaded to Supabase:', publicUrl);
                return res.json({ url: publicUrl });
            }

            console.error('[Upload] Supabase error, falling back to local disk:', error.message);
        }

        // --- Local disk fallback ---
        const localFilePath = path.join(UPLOADS_DIR, uniqueName);
        fs.writeFileSync(localFilePath, file.buffer);

        // Return a URL pointing to our server's static file endpoint
        const serverPort = process.env.PORT || 3001;
        const publicUrl = `http://127.0.0.1:${serverPort}/uploads/${uniqueName}`;
        console.log('[Upload] Saved locally:', publicUrl);
        return res.json({ url: publicUrl });

    } catch (error: any) {
        console.error('[Upload] Route error:', error);
        res.status(500).json({ error: error.message || 'Internal server error during upload' });
    }
});
