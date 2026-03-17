import { useState } from 'react';
import { apiFetch, setToken } from '../lib/api';

export function Login({ onLogin }: { onLogin: (user: any) => void }) {
    const [isRegister, setIsRegister] = useState(false);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [name, setName] = useState('');
    const [error, setError] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        try {
            const endpoint = isRegister ? '/auth/register' : '/auth/login';
            const body = isRegister ? { email, password, name } : { email, password };

            const data = await apiFetch(endpoint, {
                method: 'POST',
                body: JSON.stringify(body)
            });

            setToken(data.token);
            onLogin(data.user);
        } catch (err: any) {
            setError(err.message);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center p-4">
            <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8">
                <h1 className="text-2xl font-bold mb-6 text-gray-900">
                    {isRegister ? 'Create an Account' : 'Sign in to Notes'}
                </h1>

                {error && <div className="mb-4 text-red-600 bg-red-50 p-3 rounded-md">{error}</div>}

                <form onSubmit={handleSubmit} className="space-y-4">
                    {isRegister && (
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Name</label>
                            <input
                                type="text" required
                                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm p-2 border"
                                value={name} onChange={e => setName(e.target.value)}
                            />
                        </div>
                    )}
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Email</label>
                        <input
                            type="email" required
                            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm p-2 border"
                            value={email} onChange={e => setEmail(e.target.value)}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Password</label>
                        <input
                            type="password" required
                            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm p-2 border"
                            value={password} onChange={e => setPassword(e.target.value)}
                        />
                    </div>
                    <button type="submit" className="w-full bg-indigo-600 text-white rounded-md p-2 font-medium hover:bg-indigo-700">
                        {isRegister ? 'Sign up' : 'Sign in'}
                    </button>
                </form>

                <button
                    onClick={() => setIsRegister(!isRegister)}
                    className="mt-4 w-full text-sm text-indigo-600 hover:text-indigo-800"
                >
                    {isRegister ? 'Already have an account? Sign in' : "Don't have an account? Sign up"}
                </button>
            </div>
        </div>
    );
}
