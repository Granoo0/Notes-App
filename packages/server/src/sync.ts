import * as Y from 'yjs';
import { Server, Socket } from 'socket.io';
import { prisma } from './db';

// In-memory document map
const docs: Map<string, Y.Doc> = new Map();

export const setupYjsSync = (io: Server) => {
    io.on('connection', (socket: Socket) => {

        socket.on('join_document', async (documentId: string) => {
            socket.join(documentId);

            let doc = docs.get(documentId);
            if (!doc) {
                doc = new Y.Doc();
                docs.set(documentId, doc);

                try {
                    const note = await prisma.note.findUnique({ where: { id: documentId } });
                    if (note && note.content) {
                        Y.applyUpdate(doc, new Uint8Array(note.content as Buffer));
                    }
                } catch (e) {
                    console.error("Error loading note state:", e);
                }
            }

            // Step 1: Send the FULL current document state to the newly connected client
            // This ensures the client gets the persisted content even before any updates are exchanged
            const fullState = Y.encodeStateAsUpdate(doc);
            socket.emit('sync_full_state', { documentId, update: fullState.buffer });

            // Step 2: Send state vector so client can send us anything it has that we don't
            const stateVector = Y.encodeStateVector(doc);
            socket.emit('sync_state_vector', { documentId, stateVector });
        });


        socket.on('sync_update', async ({ documentId, update }: { documentId: string, update: ArrayBuffer }) => {
            let doc = docs.get(documentId);
            if (doc) {
                const uint8Update = new Uint8Array(update);
                Y.applyUpdate(doc, uint8Update);

                // Broadcast to others in the room
                socket.to(documentId).emit('sync_update', { documentId, update });

                // Save to DB (In production, you'd want to debounce this)
                try {
                    const state = Y.encodeStateAsUpdate(doc);
                    await prisma.note.update({
                        where: { id: documentId },
                        data: { content: Buffer.from(state) }
                    });
                } catch (e) {
                    console.error("Failed to persist update", e);
                }
            }
        });

        socket.on('disconnect_document', (documentId: string) => {
            socket.leave(documentId);
            // Note: Memory management logic would normally clean up empty rooms here
        });

    });
};
