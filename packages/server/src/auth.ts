import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from './db';

export const authRouter = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret';

export const authenticateToken = (req: any, res: any, next: any) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) return res.sendStatus(401);

    jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
        if (err) return res.sendStatus(403);
        req.user = user;
        next();
    });
};

authRouter.post('/register', async (req, res) => {
    try {
        const { email, password, name } = req.body;
        if (!email || !password || !name) {
            return res.status(400).json({ error: 'Missing fields' });
        }
        const existing = await prisma.user.findUnique({ where: { email } });
        if (existing) {
            return res.status(400).json({ error: 'User already exists' });
        }
        const passwordHash = await bcrypt.hash(password, 10);
        const user = await prisma.user.create({
            data: { email, passwordHash, name }
        });

        const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '7d' });
        res.json({ token, user: { id: user.id, email: user.email, name: user.name } });
    } catch (error) {
        res.status(500).json({ error: 'Registration failed' });
    }
});

authRouter.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) return res.status(404).json({ error: 'User not found' });

        const isValid = await bcrypt.compare(password, user.passwordHash);
        if (!isValid) return res.status(401).json({ error: 'Invalid password' });

        const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '7d' });
        res.json({ token, user: { id: user.id, email: user.email, name: user.name } });
    } catch (error) {
        res.status(500).json({ error: 'Login failed' });
    }
});

authRouter.get('/me', authenticateToken, async (req: any, res: any) => {
    try {
        const user = await prisma.user.findUnique({ where: { id: req.user.userId } });
        if (!user) return res.status(404).json({ error: 'User not found' });
        res.json({ id: user.id, email: user.email, name: user.name, avatarUrl: user.avatarUrl });
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch user' });
    }
});

authRouter.put('/profile', authenticateToken, async (req: any, res: any) => {
    try {
        const { name, password, currentPassword, avatarUrl } = req.body;

        const updateData: any = {};
        if (name) updateData.name = name;
        if (avatarUrl !== undefined) updateData.avatarUrl = avatarUrl;
        if (password) {
            // Require current password verification when changing password
            if (!currentPassword) {
                return res.status(400).json({ error: 'Current password is required to set a new password.' });
            }
            const user = await prisma.user.findUnique({ where: { id: req.user.userId } });
            if (!user) return res.status(404).json({ error: 'User not found' });
            const isValid = await bcrypt.compare(currentPassword, user.passwordHash);
            if (!isValid) return res.status(401).json({ error: 'Current password is incorrect.' });
            updateData.passwordHash = await bcrypt.hash(password, 10);
        }

        const user = await prisma.user.update({
            where: { id: req.user.userId },
            data: updateData
        });

        res.json({ id: user.id, email: user.email, name: user.name, avatarUrl: user.avatarUrl });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to update profile' });
    }
});

authRouter.delete('/account', authenticateToken, async (req: any, res: any) => {
    try {
        // Delete all user data via Prisma cascade (tags, notes, notebooks, sessions)
        await prisma.user.delete({ where: { id: req.user.userId } });
        res.json({ success: true });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to delete account' });
    }
});
