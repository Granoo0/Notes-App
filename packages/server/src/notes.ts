import { Router } from 'express';
import { prisma } from './db';
import { authenticateToken } from './auth';

export const notesRouter = Router();
notesRouter.use(authenticateToken);

// Create Note
notesRouter.post('/', async (req: any, res) => {
    try {
        const { title, snippet, notebookId } = req.body;
        const note = await prisma.note.create({
            data: {
                title: title || 'Untitled Note',
                snippet: snippet || '',
                userId: req.user.userId,
                notebookId: notebookId || null
            }
        });
        res.json(note);
    } catch (error) {
        res.status(500).json({ error: 'Failed to create note' });
    }
});

// Delete Note
notesRouter.delete('/:id', async (req: any, res) => {
    try {
        await prisma.note.delete({
            where: { id: req.params.id, userId: req.user.userId }
        });
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete note' });
    }
});

// List / Search Notes
notesRouter.get('/', async (req: any, res) => {
    try {
        const { q, favorites, sort, tagId } = req.query;
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 12;
        const skip = (page - 1) * limit;

        const whereClause: any = { userId: req.user.userId, trashedAt: null };
        if (q && typeof q === 'string' && q.trim() !== '') {
            whereClause.OR = [
                { title: { contains: q, mode: 'insensitive' } },
                { snippet: { contains: q, mode: 'insensitive' } },
            ];
        }
        if (favorites === '1') {
            whereClause.isFavorite = true;
        }
        if (tagId && typeof tagId === 'string') {
            whereClause.tags = { some: { id: tagId } };
        }

        const orderBy: any = sort === 'title' ? { title: 'asc' } : { updatedAt: 'desc' };

        const notes = await prisma.note.findMany({
            where: whereClause,
            orderBy,
            skip,
            take: limit,
            select: {
                id: true, title: true, snippet: true, wordCount: true,
                isFavorite: true, updatedAt: true, createdAt: true,
                tags: { select: { id: true, name: true } }
            }
        });

        const totalCount = await prisma.note.count({ where: whereClause });

        res.json({ notes, totalCount, totalPages: Math.ceil(totalCount / limit) || 1 });
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch notes' });
    }
});

// Get Single Note
notesRouter.get('/:id', async (req: any, res) => {
    try {
        const note = await prisma.note.findUnique({
            where: { id: req.params.id, userId: req.user.userId }
        });
        if (!note) return res.status(404).json({ error: 'Note not found' });
        res.json(note);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch note' });
    }
});

// Update Note (metadata)
notesRouter.patch('/:id', async (req: any, res) => {
    try {
        const { title, isFavorite, trashedAt, snippet, wordCount } = req.body;
        const note = await prisma.note.update({
            where: { id: req.params.id, userId: req.user.userId },
            data: { title, isFavorite, trashedAt, snippet, wordCount }
        });
        res.json(note);
    } catch (error) {
        res.status(500).json({ error: 'Failed to update note' });
    }
});
