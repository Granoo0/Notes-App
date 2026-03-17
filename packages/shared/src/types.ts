export interface User {
    id: string;
    email: string;
    name: string;
    avatarUrl?: string;
}

export interface Notebook {
    id: string;
    userId: string;
    name: string;
    parentId: string | null;
    createdAt: Date;
    updatedAt: Date;
}

export interface Note {
    id: string;
    userId: string;
    notebookId: string | null;
    title: string;
    snippet: string;
    wordCount: number;
    isFavorite: boolean;
    trashedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
}
