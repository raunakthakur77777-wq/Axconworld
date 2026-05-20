import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Mail, Phone, MapPin, Send, MessageSquare, Check, Sparkles } from 'lucide-react';
import { useSiteConfig } from '../lib/useSettings';

export default function ContactPage() {
  const config = useSiteConfig();
  const [formData, setFormData] = useState({ name: '', email: '', subject: 'Feedback', message: '' });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    // Simulate API call
    setTimeout(() => {
      setLoading(false);
      setSubmitted(true);
      setFormData({ name: '', email: '', subject: 'Feedback', message: '' });
      setTimeout(() => setSubmitted(false), 5000);
    }, 1200);
  };

  return (
    <div className="bg-black min-h-screen">
      {/* Hero Banner */}
      <section className="relative h-[30vh] flex items-center justify-center overflow-hidden border-b border-white/5">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,0,0,0.08)_0%,transparent_70%)]" />
        <div className="relative z-10 text-center space-y-3 px-4">
          <motion.h1 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-6xl font-display font-bold tracking-tighter"
          >
            Contact Our Bureau
          </motion.h1>
          <p className="text-zinc-500 uppercase tracking-[0.3em] text-xs font-bold font-mono">
            Connect with our editors, reporters, and tech leaders
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-16">
          {/* Info Column */}
          <div className="lg:col-span-5 space-y-12">
            <div className="space-y-4">
              <h2 className="text-3xl font-display font-bold text-white tracking-tight">Direct Channels</h2>
              <p className="text-zinc-400 text-sm leading-relaxed">
                We maintain active desks globally for corporate relations, editorial submissions, source leaks, and technical questions. Reach out directly.
              </p>
            </div>

            <div className="space-y-8">
              <div className="flex items-start space-x-4 group">
                <div className="p-3.5 bg-zinc-900 border border-white/5 rounded-2xl text-brand-red group-hover:bg-brand-red group-hover:text-white transition-all duration-300">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-1 font-mono">Email Desks</h4>
                  <a href={`mailto:${config?.contactInfo?.email}`} className="text-white hover:text-brand-red transition-colors font-medium">
                    {config?.contactInfo?.email || 'contact@axconworld.com'}
                  </a>
                  <p className="text-xs text-zinc-500 mt-1">General & Press desk</p>
                </div>
              </div>

              <div className="flex items-start space-x-4 group">
                <div className="p-3.5 bg-zinc-900 border border-white/5 rounded-2xl text-brand-red group-hover:bg-brand-red group-hover:text-white transition-all duration-300">
                  <Phone className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-1 font-mono">Call Center</h4>
                  <a href={`tel:${config?.contactInfo?.phone}`} className="text-white hover:text-brand-red transition-colors font-medium">
                    {config?.contactInfo?.phone || '+1 (555) AXCON-WORLD'}
                  </a>
                  <p className="text-xs text-zinc-500 mt-1">24 Hour toll-free</p>
                </div>
              </div>

              <div className="flex items-start space-x-4 group">
                <div className="p-3.5 bg-zinc-900 border border-white/5 rounded-2xl text-brand-red group-hover:bg-brand-red group-hover:text-white transition-all duration-300">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-1 font-mono">Global HQ</h4>
                  <p className="text-white font-medium whitespace-pre-line leading-relaxed">
                    {config?.contactInfo?.address || 'Global Media Center\nLevel 42, News Tower'}
                  </p>
                </div>
              </div>
            </div>

            {/* Newsletter Promo Card */}
            <div className="bg-zinc-900/40 border border-white/5 p-8 rounded-3xl relative overflow-hidden">
               <div className="absolute -top-12 -right-12 w-32 h-32 bg-brand-red/10 rounded-full blur-2xl" />
               <Sparkles className="w-8 h-8 text-brand-red mb-4" />
               <h3 className="text-lg font-bold text-white mb-2">Secure Leak Portal</h3>
               <p className="text-zinc-400 text-xs leading-relaxed">
                 Are you a source inside global agencies, space networks, or quantum computing labs? We honor metadata strip safeguards.
               </p>
            </div>
          </div>

          {/* Form Column */}
          <div className="lg:col-span-7">
            <div className="bg-zinc-900/50 border border-white/5 p-8 md:p-12 rounded-3xl shadow-xl">
              <div className="flex items-center space-x-3 mb-8">
                <MessageSquare className="w-5 h-5 text-brand-red" />
                <h3 className="text-xl font-bold font-display text-white">Transmit Message</h3>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-bold font-mono text-zinc-400 uppercase tracking-wider">Your Name</label>
                    <input 
                      type="text" 
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g. John Doe"
                      className="w-full bg-zinc-950 border border-white/5 rounded-xl px-4 py-3 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-brand-red/50 transition-colors"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold font-mono text-zinc-400 uppercase tracking-wider">Email Address</label>
                    <input 
                      type="email" 
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="e.g. john@domain.com"
                      className="w-full bg-zinc-950 border border-white/5 rounded-xl px-4 py-3 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-brand-red/50 transition-colors"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold font-mono text-zinc-400 uppercase tracking-wider">Subject</label>
                  <select 
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    className="w-full bg-zinc-950 border border-white/5 rounded-xl px-4 py-3 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-brand-red/50 transition-colors"
                  >
                    <option value="Feedback">General Feedback</option>
                    <option value="Editorial">Editorial Pitching</option>
                    <option value="Press">Press Desk Inquiries</option>
                    <option value="Security">Security / Leak Leakage</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold font-mono text-zinc-400 uppercase tracking-wider">Message Description</label>
                  <textarea 
                    required
                    rows={6}
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    placeholder="Provide detailed logs or message content..."
                    className="w-full bg-zinc-950 border border-white/5 rounded-xl px-4 py-3 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-brand-red/50 transition-colors resize-none"
                  />
                </div>

                <button 
                  type="submit"
                  disabled={loading}
                  className="w-full bg-white text-black font-bold py-4 rounded-xl flex items-center justify-center space-x-2.5 transition-all hover:bg-brand-red hover:text-white disabled:opacity-50 active:scale-95 cursor-pointer"
                >
                  {loading ? (
                    <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, ease: 'linear' }} className="w-5 h-5 border-2 border-current border-t-transparent rounded-full" />
                  ) : submitted ? (
                    <>
                      <Check className="w-5 h-5 text-emerald-400" />
                      <span>Message Dispatched!</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Send Message</span>
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
