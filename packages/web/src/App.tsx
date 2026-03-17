import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Login } from './components/Login';
import { Dashboard } from './components/Dashboard';
import { Settings } from './components/Settings';

function App() {
    const [user, setUser] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const checkAuth = async () => {
            const token = localStorage.getItem('token');
            if (token) {
                try {
                    const { apiFetch } = await import('./lib/api');
                    const userData = await apiFetch('/auth/me');
                    setUser(userData);
                } catch (e) {
                    console.error("Failed to restore session", e);
                    localStorage.removeItem('token');
                }
            }
            setLoading(false);
        };
        checkAuth();
    }, []);

    if (loading) return <div className="h-screen w-screen flex items-center justify-center">Loading...</div>;

    return (
        <Router>
            <Routes>
                <Route path="/" element={user ? <Dashboard user={user} onLogout={() => setUser(null)} /> : <Navigate to="/login" />} />
                <Route path="/login" element={!user ? <Login onLogin={setUser} /> : <Navigate to="/" />} />
                <Route path="/settings" element={user ? <Settings user={user} onUpdateUser={setUser} /> : <Navigate to="/login" />} />
            </Routes>
        </Router>
    );
}

export default App;
