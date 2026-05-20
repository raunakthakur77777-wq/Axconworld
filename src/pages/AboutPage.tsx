import React from 'react';
import { motion } from 'motion/react';
import { useSiteConfig } from '../lib/useSettings';
import { Loader2, Mail, MapPin, Phone, Twitter, Instagram, Facebook, Linkedin, Youtube } from 'lucide-react';

export default function AboutPage() {
  const config = useSiteConfig();

  if (!config) {
    return (
      <div className="h-[60vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-brand-red animate-spin" />
      </div>
    );
  }

  return (
    <div className="bg-black min-h-screen">
      {/* Hero Section */}
      <section className="relative h-[40vh] flex items-center justify-center overflow-hidden border-b border-white/5">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,0,0,0.1)_0%,transparent_70%)]" />
        <div className="relative z-10 text-center space-y-4">
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-5xl md:text-7xl font-display font-bold tracking-tighter"
          >
            Behind Axcon World
          </motion.h1>
          <p className="text-zinc-500 uppercase tracking-[0.3em] text-xs font-bold font-mono">Real stories. Real people. Real impact.</p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 py-24 space-y-32">
        {/* Mission Section */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <div className="space-y-8">
            <h2 className="text-3xl md:text-5xl font-display font-bold tracking-tight">Our Mission</h2>
            <div className="prose prose-invert max-w-none">
              <p className="text-zinc-300 text-lg md:text-xl leading-relaxed whitespace-pre-line">
                {config.aboutText}
              </p>
            </div>
          </div>
          <div className="relative aspect-square bg-zinc-900 rounded-3xl overflow-hidden border border-white/5 group">
             <img 
               src="https://images.unsplash.com/photo-1495020689067-958852a7765e?auto=format&fit=crop&q=80&w=1000" 
               alt="News Mission" 
               className="w-full h-full object-cover opacity-60 grayscale group-hover:scale-105 transition-transform duration-700"
             />
             <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent" />
          </div>
        </section>

        {/* Leadership Team */}
        <section className="space-y-16">
          <div className="text-center space-y-4">
            <h2 className="text-3xl md:text-5xl font-display font-bold tracking-tight">Leadership Team</h2>
            <p className="text-zinc-500 max-w-2xl mx-auto">The visionaries and storytellers behind our platform's commitment to journalistic excellence.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Founder */}
            {config.founder && (
              <motion.div 
                whileHover={{ y: -10 }}
                className="bg-zinc-900 pb-12 rounded-3xl overflow-hidden border border-white/5 space-y-6 text-center"
              >
                <div className="aspect-[4/3] overflow-hidden">
                  <img 
                    src={config.founder.imageUrl || 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=400'} 
                    alt={config.founder.name}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="px-8 space-y-2">
                  <h3 className="text-2xl font-bold">{config.founder.name}</h3>
                  <p className="text-brand-red font-bold text-xs uppercase tracking-widest">{config.founder.role}</p>
                  <p className="text-zinc-400 text-sm">{config.founder.bio}</p>
                </div>
              </motion.div>
            )}

            {/* Editor */}
            {config.editor && (
              <motion.div 
                whileHover={{ y: -10 }}
                className="bg-zinc-900 pb-12 rounded-3xl overflow-hidden border border-white/5 space-y-6 text-center"
              >
                <div className="aspect-[4/3] overflow-hidden">
                  <img 
                    src={config.editor.imageUrl || 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&q=80&w=400'} 
                    alt={config.editor.name}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="px-8 space-y-2">
                  <h3 className="text-2xl font-bold">{config.editor.name}</h3>
                  <p className="text-brand-red font-bold text-xs uppercase tracking-widest">{config.editor.role}</p>
                  <p className="text-zinc-400 text-sm">{config.editor.bio}</p>
                </div>
              </motion.div>
            )}
          </div>
        </section>

        {/* Contact Strip */}
        <section className="bg-zinc-900 border border-white/5 rounded-3xl p-8 md:p-16 text-center space-y-8">
           <h2 className="text-3xl font-display font-bold">Get In Touch</h2>
           <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="flex flex-col items-center space-y-2">
                 <div className="w-12 h-12 bg-white/5 rounded-full flex items-center justify-center">
                    <Mail className="w-5 h-5 text-brand-red" />
                 </div>
                 <span className="text-sm font-medium text-zinc-300">{config.contactInfo.email}</span>
              </div>
              <div className="flex flex-col items-center space-y-2">
                 <div className="w-12 h-12 bg-white/5 rounded-full flex items-center justify-center">
                    <Phone className="w-5 h-5 text-brand-red" />
                 </div>
                 <span className="text-sm font-medium text-zinc-300">{config.contactInfo.phone}</span>
              </div>
              <div className="flex flex-col items-center space-y-2">
                 <div className="w-12 h-12 bg-white/5 rounded-full flex items-center justify-center">
                    <MapPin className="w-5 h-5 text-brand-red" />
                 </div>
                 <span className="text-sm font-medium text-zinc-300">{config.contactInfo.address}</span>
              </div>
           </div>
           
           <div className="flex justify-center space-x-6 pt-4">
               {config.socialLinks.twitter && <a href={config.socialLinks.twitter} className="text-zinc-500 hover:text-white transition-colors"><Twitter className="w-6 h-6" /></a>}
               {config.socialLinks.instagram && <a href={config.socialLinks.instagram} className="text-zinc-500 hover:text-white transition-colors"><Instagram className="w-6 h-6" /></a>}
               {config.socialLinks.facebook && <a href={config.socialLinks.facebook} className="text-zinc-500 hover:text-white transition-colors"><Facebook className="w-6 h-6" /></a>}
               {config.socialLinks.linkedin && <a href={config.socialLinks.linkedin} className="text-zinc-500 hover:text-white transition-colors"><Linkedin className="w-6 h-6" /></a>}
               {config.socialLinks.youtube && <a href={config.socialLinks.youtube} className="text-zinc-500 hover:text-white transition-colors"><Youtube className="w-6 h-6" /></a>}
           </div>
        </section>
      </div>
    </div>
  );
}
