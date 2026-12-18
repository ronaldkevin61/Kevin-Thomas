import React, { useState } from 'react';
import { Church } from 'lucide-react';

interface LoginProps {
  onLogin: (username: string) => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (username && password) {
      onLogin(username);
    } else {
      setError('Please fill in all fields');
    }
  };

  return (
    <div className="min-h-screen bg-velaza-50 dark:bg-black flex items-center justify-center p-4 transition-colors">
      <div className="bg-white dark:bg-neutral-900 p-8 rounded-2xl shadow-card border border-velaza-100 dark:border-neutral-800 w-full max-w-md">
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white flex items-center justify-center shadow-sm mb-4">
            <Church className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-velaza-900 dark:text-white">
            Church Fin Book
          </h1>
          <p className="text-velaza-500 dark:text-neutral-400 text-sm mt-0.5">
            Please sign in to continue
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
              Username
            </label>
            <input
              type="text"
              value={username}
              onChange={e => setUsername(e.target.value)}
              className="w-full h-11 px-3.5 bg-velaza-50/50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl text-sm text-velaza-900 dark:text-white outline-none focus:border-velaza-800 dark:focus:border-emerald-500 transition-colors"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="w-full h-11 px-3.5 bg-velaza-50/50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl text-sm text-velaza-900 dark:text-white outline-none focus:border-velaza-800 dark:focus:border-emerald-500 transition-colors"
            />
          </div>
          {error && <p className="text-red-500 text-xs font-semibold">{error}</p>}

          <button
            type="submit"
            className="w-full h-11 bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white font-semibold rounded-xl cursor-pointer shadow-xs transition-colors"
          >
            Sign In
          </button>
        </form>
      </div>
    </div>
  );
};

export default Login;
