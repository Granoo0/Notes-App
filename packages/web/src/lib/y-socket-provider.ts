import * as Y from 'yjs';
import { Socket } from 'socket.io-client';

export class SocketIOProvider {
    public doc: Y.Doc;
    public socket: Socket;
    public documentId: string;

    // Handle full document state sent by server on join (persisted content)
    private onSyncFullState = ({ documentId: id, update }: any) => {
        if (id !== this.documentId) return;
        Y.applyUpdate(this.doc, new Uint8Array(update), this);
    };

    // Handle state vector — respond with anything we have that server doesn't
    private onSyncStateVector = ({ documentId: id, stateVector }: any) => {
        if (id !== this.documentId) return;
        const update = Y.encodeStateAsUpdate(this.doc, new Uint8Array(stateVector));
        // Only send if we have something newer (update won't be empty if we have content server lacks)
        if (update.length > 2) {
            this.socket.emit('sync_update', { documentId: this.documentId, update: update.buffer });
        }
    };

    // Handle incremental updates broadcast from other clients
    private onSyncUpdate = ({ documentId: id, update }: any) => {
        if (id !== this.documentId) return;
        Y.applyUpdate(this.doc, new Uint8Array(update), this);
    };

    // Send local changes to server
    private onDocUpdate = (update: Uint8Array, origin: any) => {
        if (origin !== this) {
            this.socket.emit('sync_update', { documentId: this.documentId, update: update.buffer });
        }
    };

    constructor(socket: Socket, documentId: string, doc: Y.Doc) {
        this.doc = doc;
        this.socket = socket;
        this.documentId = documentId;

        socket.on('sync_full_state', this.onSyncFullState);
        socket.on('sync_state_vector', this.onSyncStateVector);
        socket.on('sync_update', this.onSyncUpdate);
        this.doc.on('update', this.onDocUpdate);

        socket.emit('join_document', documentId);
    }

    destroy() {
        this.socket.emit('disconnect_document', this.documentId);
        this.socket.off('sync_full_state', this.onSyncFullState);
        this.socket.off('sync_state_vector', this.onSyncStateVector);
        this.socket.off('sync_update', this.onSyncUpdate);
        this.doc.off('update', this.onDocUpdate);
    }
}
