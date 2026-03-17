import { Router } from 'express';
import { prisma } from './db';
import { authenticateToken } from './auth';

export const tagsRouter = Router();
tagsRouter.use(authenticateToken);

// List all tags for the user
tagsRouter.get('/', async (req: any, res) => {
    try {
        const tags = await prisma.tag.findMany({
            where: { userId: req.user.userId },
            orderBy: { name: 'asc' },
            select: { id: true, name: true }
        });
        res.json(tags);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch tags' });
    }
});

// Create a tag
tagsRouter.post('/', async (req: any, res) => {
    try {
        const { name } = req.body;
        if (!name || typeof name !== 'string' || !name.trim()) {
            return res.status(400).json({ error: 'Tag name is required' });
        }
        const tag = await prisma.tag.create({
            data: { name: name.trim(), userId: req.user.userId }
        });
        res.status(201).json(tag);
    } catch (error) {
        res.status(500).json({ error: 'Failed to create tag' });
    }
});

// Delete a tag
tagsRouter.delete('/:id', async (req: any, res) => {
    try {
        await prisma.tag.delete({
            where: { id: req.params.id, userId: req.user.userId }
        });
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete tag' });
    }
});

// Add a tag to a note
tagsRouter.post('/notes/:noteId/:tagId', async (req: any, res) => {
    try {
        const { noteId, tagId } = req.params;
        const note = await prisma.note.update({
            where: { id: noteId, userId: req.user.userId },
            data: { tags: { connect: { id: tagId } } }
        });
        res.json(note);
    } catch (error) {
        res.status(500).json({ error: 'Failed to add tag to note' });
    }
});

// Remove a tag from a note
tagsRouter.delete('/notes/:noteId/:tagId', async (req: any, res) => {
    try {
        const { noteId, tagId } = req.params;
        const note = await prisma.note.update({
            where: { id: noteId, userId: req.user.userId },
            data: { tags: { disconnect: { id: tagId } } }
        });
        res.json(note);
    } catch (error) {
        res.status(500).json({ error: 'Failed to remove tag from note' });
    }
});
