import React from 'react';
import { Twitter, Instagram, Facebook, Linkedin, Mail, MapPin, Phone, Youtube } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSiteConfig, useCategories } from '../../lib/useSettings';

export default function Footer() {
  const config = useSiteConfig();
  const categories = useCategories();

  return (
    <footer className="bg-brand-black border-t border-white/10 py-16">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12">
          {/* Logo & About */}
          <div className="space-y-6">
            <Link to="/" className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-brand-red rounded-sm flex items-center justify-center font-display font-bold text-white">
                A
              </div>
              <span className="font-display font-bold text-xl tracking-tighter">
                <span className="text-white">AXCON</span>
                <span className="text-brand-red"> WORLD</span>
              </span>
            </Link>
            <p className="text-zinc-400 text-sm leading-relaxed">
              {config?.aboutText || "Axcon World is a modern news platform bringing you high-impact stories from across the globe in a revolutionary reel-style format."}
            </p>
            <div className="flex space-x-4">
              {config?.socialLinks?.twitter && (
                <a href={config.socialLinks.twitter} target="_blank" rel="noreferrer" className="text-zinc-500 hover:text-brand-red transition-colors">
                  <Twitter className="w-5 h-5" />
                </a>
              )}
              {config?.socialLinks?.instagram && (
                <a href={config.socialLinks.instagram} target="_blank" rel="noreferrer" className="text-zinc-500 hover:text-brand-red transition-colors">
                  <Instagram className="w-5 h-5" />
                </a>
              )}
              {config?.socialLinks?.facebook && (
                <a href={config.socialLinks.facebook} target="_blank" rel="noreferrer" className="text-zinc-500 hover:text-brand-red transition-colors">
                  <Facebook className="w-5 h-5" />
                </a>
              )}
              {config?.socialLinks?.linkedin && (
                <a href={config.socialLinks.linkedin} target="_blank" rel="noreferrer" className="text-zinc-500 hover:text-brand-red transition-colors">
                  <Linkedin className="w-5 h-5" />
                </a>
              )}
              {config?.socialLinks?.youtube && (
                <a href={config.socialLinks.youtube} target="_blank" rel="noreferrer" className="text-zinc-500 hover:text-brand-red transition-colors">
                  <Youtube className="w-5 h-5" />
                </a>
              )}
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-white font-bold mb-6 text-sm uppercase tracking-widest">Categories</h4>
            <ul className="space-y-4">
              {categories.map((cat) => (
                <li key={cat}>
                  <Link to={`/category/${cat.toLowerCase()}`} className="text-zinc-400 hover:text-white transition-colors text-sm">
                    {cat}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-white font-bold mb-6 text-sm uppercase tracking-widest">Contact Us</h4>
            <ul className="space-y-4">
              <li className="flex items-start space-x-3 text-zinc-400 text-sm">
                <MapPin className="w-4 h-4 text-brand-red shrink-0" />
                <span className="whitespace-pre-line">{config?.contactInfo?.address || "Global Media Center\nLevel 42, News Tower"}</span>
              </li>
              <li className="flex items-center space-x-3 text-zinc-400 text-sm">
                <Phone className="w-4 h-4 text-brand-red shrink-0" />
                <span>{config?.contactInfo?.phone || "+1 (555) AXCON-WORLD"}</span>
              </li>
              <li className="flex items-center space-x-3 text-zinc-400 text-sm">
                <Mail className="w-4 h-4 text-brand-red shrink-0" />
                <span>{config?.contactInfo?.email || "contact@axconworld.com"}</span>
              </li>
            </ul>
          </div>

          {/* Founder */}
          {config?.founder ? (
            <Link to="/about" className="bg-zinc-900/50 p-6 rounded-2xl border border-white/5 space-y-4 hover:border-brand-red/30 transition-colors group">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-zinc-800 rounded-full border border-white/10 overflow-hidden">
                  <img 
                    src={config.founder.imageUrl || "https://api.dicebear.com/7.x/avataaars/svg?seed=Raunak"} 
                    alt={config.founder.name} 
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div>
                  <h5 className="font-bold text-sm text-white group-hover:text-brand-red transition-colors">{config.founder.name}</h5>
                  <p className="text-zinc-500 text-xs">{config.founder.role}</p>
                </div>
              </div>
              <p className="text-zinc-400 text-xs italic line-clamp-2">
                "{config.founder.bio}"
              </p>
            </Link>
          ) : (
            <div className="bg-zinc-900/50 p-6 rounded-2xl border border-white/5 space-y-4">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-zinc-800 rounded-full border border-white/10 overflow-hidden">
                  <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Raunak" alt="Founder" />
                </div>
                <div>
                  <h5 className="font-bold text-sm text-white">Raunak Thakur</h5>
                  <p className="text-zinc-500 text-xs">Founder & Editor-in-Chief</p>
                </div>
              </div>
              <p className="text-zinc-400 text-xs italic">
                "Redefining how the world consumes news in an era of rapid information flow."
              </p>
            </div>
          )}
        </div>

        <div className="mt-16 pt-8 border-t border-white/5 flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
          <p className="text-zinc-500 text-xs">
            © {new Date().getFullYear()} Axcon World News. All rights reserved. Registered Trademark.
          </p>
          <div className="flex space-x-6">
            <Link to="/about" className="text-zinc-500 hover:text-white text-xs transition-colors">About Us</Link>
            <Link to="/privacy" className="text-zinc-500 hover:text-white text-xs transition-colors">Privacy Policy</Link>
            <Link to="/terms" className="text-zinc-500 hover:text-white text-xs transition-colors">Terms of Service</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
