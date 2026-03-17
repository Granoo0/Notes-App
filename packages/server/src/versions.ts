import { Router } from 'express';
import { prisma } from './db';
import { authenticateToken } from './auth';

export const versionsRouter = Router();
versionsRouter.use(authenticateToken);

// Create a new version snapshot for a note
versionsRouter.post('/:noteId', async (req: any, res) => {
    try {
        const { noteId } = req.params;

        // Verify the note belongs to the user
        const note = await prisma.note.findUnique({
            where: { id: noteId, userId: req.user.userId }
        });

        if (!note) return res.status(404).json({ error: 'Note not found' });
        if (!note.content) return res.status(400).json({ error: 'Note has no content to snapshot' });

        const version = await prisma.noteVersion.create({
            data: {
                noteId,
                snapshot: note.content
            }
        });

        res.json({ id: version.id, createdAt: version.createdAt });
    } catch (error) {
        console.error('Failed to create version:', error);
        res.status(500).json({ error: 'Failed to create version' });
    }
});

// List all versions for a note
versionsRouter.get('/:noteId', async (req: any, res) => {
    try {
        const { noteId } = req.params;

        // Verify the note belongs to the user
        const note = await prisma.note.findUnique({
            where: { id: noteId, userId: req.user.userId }
        });

        if (!note) return res.status(404).json({ error: 'Note not found' });

        const versions = await prisma.noteVersion.findMany({
            where: { noteId },
            orderBy: { createdAt: 'desc' },
            select: {
                id: true,
                createdAt: true
            }
        });

        res.json(versions);
    } catch (error) {
        console.error('Failed to fetch versions:', error);
        res.status(500).json({ error: 'Failed to fetch versions' });
    }
});

// Get a specific version's content
versionsRouter.get('/:noteId/:versionId', async (req: any, res) => {
    try {
        const { noteId, versionId } = req.params;

        // Verify the note belongs to the user
        const note = await prisma.note.findUnique({
            where: { id: noteId, userId: req.user.userId }
        });

        if (!note) return res.status(404).json({ error: 'Note not found' });

        const version = await prisma.noteVersion.findUnique({
            where: { id: versionId }
        });

        if (!version || version.noteId !== noteId) {
            return res.status(404).json({ error: 'Version not found' });
        }

        // Return the snapshot (bytes)
        // Since snapshot is a Buffer, we can return it encoded (e.g., base64 or just as json buffer object)
        // Let's return it as an array to easily reconstruct the Uint8Array on the client
        res.json({
            id: version.id,
            createdAt: version.createdAt,
            snapshot: Array.from(version.snapshot)
        });
    } catch (error) {
        console.error('Failed to fetch version content:', error);
        res.status(500).json({ error: 'Failed to fetch version content' });
    }
});
