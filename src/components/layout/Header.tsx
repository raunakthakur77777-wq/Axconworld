import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Menu, X, User } from 'lucide-react';
import { useAuth } from '../AuthProvider';
import { signInWithPopup, GoogleAuthProvider, signOut } from 'firebase/auth';
import { auth } from '../../lib/firebase';
import { cn } from '../../lib/utils';

export default function Header() {
  const { user, profile, isAdmin } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  const handleLogin = async () => {
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error('Login failed:', error);
    }
  };

  const handleLogout = () => signOut(auth);

  const navLinks = [
    { name: 'Home', path: '/' },
    { name: 'Latest', path: '/latest' },
    { name: 'Categories', path: '/categories' },
    { name: 'About', path: '/about' },
    { name: 'Contact', path: '/contact' },
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b border-white/10 bg-zinc-950/80 backdrop-blur-md">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link to="/" className="flex items-center space-x-2 group">
          <div className="w-8 h-8 bg-brand-red rounded-sm flex items-center justify-center font-display font-bold text-white transition-transform group-hover:scale-110">
            A
          </div>
          <span className="font-display font-bold text-xl tracking-tighter">
            <span className="text-white">AXCON</span>
            <span className="text-brand-red"> WORLD</span>
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center space-x-8">
          {navLinks.map((link) => (
            <Link
              key={link.name}
              to={link.path}
              className="text-sm font-medium text-zinc-400 hover:text-white transition-colors"
            >
              {link.name}
            </Link>
          ))}
        </nav>

        {/* Search & Auth */}
        <div className="hidden md:flex items-center space-x-4">
          <div className="relative group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 group-focus-within:text-brand-red transition-colors" />
            <input
              type="text"
              placeholder="Search news..."
              className="bg-zinc-900 border border-white/5 rounded-full pl-10 pr-4 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-brand-red/50 focus:border-brand-red/50 w-48 transition-all focus:w-64"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {user ? (
            <div className="flex items-center space-x-4">
              {(isAdmin || profile?.role === 'admin' || profile?.role === 'editor') ? (
                <Link
                  to="/admin"
                  className="text-xs font-bold uppercase tracking-widest text-brand-red hover:text-white transition-colors"
                >
                  Dashboard
                </Link>
              ) : null}
              <button
                onClick={handleLogout}
                className="flex items-center space-x-2 hover:opacity-80 transition-opacity"
              >
                <img
                  src={user.photoURL || ''}
                  className="w-8 h-8 rounded-full border border-white/10"
                  alt={user.displayName || 'User'}
                />
              </button>
            </div>
          ) : (
            <button
              onClick={handleLogin}
              className="bg-white text-black px-4 py-1.5 rounded-full text-sm font-bold hover:bg-brand-red hover:text-white transition-all shadow-lg active:scale-95"
            >
              Sign In
            </button>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          className="md:hidden p-2 text-zinc-400 hover:text-white"
          onClick={() => setIsMenuOpen(!isMenuOpen)}
        >
          {isMenuOpen ? <X /> : <Menu />}
        </button>
      </div>

      {/* Mobile Nav */}
      <div
        className={cn(
          "md:hidden absolute top-16 left-0 w-full bg-zinc-950 border-b border-white/10 transition-all duration-300 overflow-hidden",
          isMenuOpen ? "max-h-96 opacity-100" : "max-h-0 opacity-0"
        )}
      >
        <div className="p-4 space-y-4">
          {navLinks.map((link) => (
            <Link
              key={link.name}
              to={link.path}
              className="block text-lg font-medium text-zinc-400 hover:text-white"
              onClick={() => setIsMenuOpen(false)}
            >
              {link.name}
            </Link>
          ))}
          <div className="pt-4 border-t border-white/5 space-y-4">
             {user ? (
               <div className="space-y-4">
                 <div className="flex items-center space-x-3 px-2">
                   <img
                     src={user.photoURL || ''}
                     className="w-10 h-10 rounded-full border border-white/10"
                     alt={user.displayName || 'User'}
                   />
                   <div>
                     <p className="text-white font-bold text-sm">{user.displayName}</p>
                     <p className="text-zinc-500 text-xs">{user.email}</p>
                   </div>
                 </div>
                 {(isAdmin || profile?.role === 'admin' || profile?.role === 'editor') && (
                   <Link
                     to="/admin"
                     className="block text-brand-red font-bold uppercase tracking-widest text-sm"
                     onClick={() => setIsMenuOpen(false)}
                   >
                     Admin Dashboard
                   </Link>
                 )}
                 <button 
                   onClick={() => { handleLogout(); setIsMenuOpen(false); }} 
                   className="block text-zinc-400 hover:text-white text-sm font-medium"
                 >
                   Logout
                 </button>
               </div>
             ) : (
               <button onClick={handleLogin} className="text-white font-bold">Sign In</button>
             )}
          </div>
        </div>
      </div>
    </header>
  );
}
