import React, { useState, useEffect } from 'react';
import { db, storage, handleFirestoreError, OperationType } from '../lib/firebase';
import { doc, getDoc, setDoc, onSnapshot } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { SiteConfig, SocialLinks, ContactInfo } from '../types';
import { 
  Save, 
  Loader2, 
  Plus, 
  Trash2, 
  Globe, 
  Mail, 
  Phone, 
  MapPin, 
  Share2,
  Info,
  Upload,
  Image as ImageIcon
} from 'lucide-react';

const INITIAL_CONFIG: SiteConfig = {
  aboutText: 'Welcome to our premium news platform. We deliver high-quality, verified news across various domains including tech, business, and politics.',
  contactInfo: {
    email: 'contact@newsapp.com',
    phone: '+91 1234567890',
    address: '123 News Street, Digital City, India',
  },
  socialLinks: {
    twitter: 'https://twitter.com/newsapp',
    facebook: 'https://facebook.com/newsapp',
    instagram: 'https://instagram.com/newsapp',
    linkedin: 'https://linkedin.com/company/newsapp',
    youtube: 'https://youtube.com/newsapp',
  },
  categories: ['Politics', 'Business', 'Tech', 'Sports', 'Entertainment'],
  founder: {
    name: 'Raunak Thakur',
    role: 'Founder & CEO',
    bio: 'Visionary leader with a passion for digital media ethics.',
    imageUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=200',
  },
  editor: {
    name: 'Anjali Sharma',
    role: 'Editor-in-Chief',
    bio: 'Veteran journalist with 15 years of experience in investigative reporting.',
    imageUrl: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&q=80&w=200',
  }
};

export default function AdminSettings() {
  const [config, setConfig] = useState<SiteConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [newCategory, setNewCategory] = useState('');
  const [uploading, setUploading] = useState<string | null>(null);
  const [status, setStatus] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showStatus = (message: string, type: 'success' | 'error' = 'success') => {
    setStatus({ message, type });
  };

  useEffect(() => {
    if (status) {
      const timer = setTimeout(() => setStatus(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [status]);

  useEffect(() => {
    const docRef = doc(db, 'configs', 'main');
    const unsubscribe = onSnapshot(docRef, (snapshot) => {
      if (snapshot.exists()) {
        setConfig(snapshot.data() as SiteConfig);
      } else {
        setConfig(INITIAL_CONFIG);
      }
      setLoading(false);
    }, (error) => {
      console.error('Permission denied or other error fetching config:', error);
      setConfig(INITIAL_CONFIG); // Fallback to default config on error
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const handleImageUpload = async (type: 'founder' | 'editor', file: File) => {
    if (!config) {
      showStatus('Configuration not loaded yet. Please wait.', 'error');
      return;
    }
    
    if (file.size > 5 * 1024 * 1024) {
      showStatus('File is too large. Please select an image under 5MB.', 'error');
      return;
    }

    setUploading(type);
    console.log(`[ADMIN] Starting upload for ${type}:`, { name: file.name, type: file.type, size: file.size });

    try {
      // 1. Upload to Storage
      const storagePath = `site-config/${type}-${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.]/g, '_')}`;
      const storageRef = ref(storage, storagePath);
      
      const snapshot = await uploadBytes(storageRef, file);
      console.log('[ADMIN] Upload successful:', snapshot.metadata.fullPath);
      
      // 2. Get Download URL
      const url = await getDownloadURL(snapshot.ref);
      console.log('[ADMIN] Download URL obtained:', url);
      
      // 3. Update local state and Firestore
      setConfig(prev => {
        if (!prev) return prev;
        const updatedConfig = {
          ...prev,
          [type]: { 
            ...(prev[type] || { name: '', role: '', bio: '', imageUrl: '' }), 
            imageUrl: url 
          }
        };
        
        // Push to Firestore immediately to ensure persistence
        setDoc(doc(db, 'configs', 'main'), updatedConfig).then(() => {
          console.log(`[ADMIN] Successfully saved ${type} image to Firestore`);
        }).catch(err => {
          console.error(`[ADMIN] Failed to save config to Firestore after upload`, err);
        });

        return updatedConfig;
      });
      
      showStatus(`Image for ${type} uploaded successfully!`, 'success');
    } catch (error: any) {
      console.error(`[ADMIN] Error uploading ${type} image:`, error);
      let msg = error.message || 'Unknown error';
      if (error.code === 'storage/unauthorized') {
        msg = 'Permission denied. Please ensure Firebase Storage is enabled and rules allow uploads.';
      } else if (error.code === 'storage/canceled') {
        msg = 'Upload was canceled.';
      }
      showStatus(`Upload failed: ${msg} (Code: ${error.code || 'N/A'})`, 'error');
    } finally {
      setUploading(null);
    }
  };

  const handleSave = async () => {
    if (!config) return;
    setSaving(true);
    try {
      await setDoc(doc(db, 'configs', 'main'), config);
      showStatus('Settings saved successfully!', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'configs/main');
    } finally {
      setSaving(false);
    }
  };

  const handleAddCategory = () => {
    if (!newCategory.trim() || !config) return;
    if (config.categories.includes(newCategory.trim())) return;
    setConfig({
      ...config,
      categories: [...config.categories, newCategory.trim()]
    });
    setNewCategory('');
  };

  const handleRemoveCategory = (cat: string) => {
    if (!config) return;
    setConfig({
      ...config,
      categories: config.categories.filter(c => c !== cat)
    });
  };

  const updateContact = (field: keyof ContactInfo, value: string) => {
    if (!config) return;
    setConfig({
      ...config,
      contactInfo: { ...config.contactInfo, [field]: value }
    });
  };

  const updateSocial = (field: keyof SocialLinks, value: string) => {
    if (!config) return;
    setConfig({
      ...config,
      socialLinks: { ...config.socialLinks, [field]: value }
    });
  };

  const updateTeamMember = (type: 'founder' | 'editor', field: string, value: string) => {
    if (!config) return;
    const member = config[type] || { name: '', role: '', bio: '', imageUrl: '' };
    setConfig({
      ...config,
      [type]: { ...member, [field]: value }
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 text-brand-red animate-spin" />
      </div>
    );
  }

  if (!config) return null;

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-display font-bold">Site Settings</h1>
        <button 
          onClick={handleSave}
          disabled={saving}
          className="bg-brand-red text-white px-6 py-2 rounded-lg text-sm font-bold flex items-center space-x-2 hover:brightness-110 transition-all disabled:opacity-50"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          <span>{saving ? 'Saving...' : 'Save Changes'}</span>
        </button>
      </div>

      {status && (
        <div className={`border px-4 py-3 rounded-lg text-xs font-bold uppercase tracking-wider flex justify-between items-center transition-all animate-fade-in ${
          status.type === 'success' 
            ? 'bg-green-500/10 border-green-500 text-green-400' 
            : 'bg-brand-red/10 border-brand-red text-brand-red'
        }`}>
          <span>{status.message}</span>
          <button type="button" onClick={() => setStatus(null)} className="p-1 rounded-full hover:bg-white/10">✕</button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* About Section */}
        <div className="space-y-6">
          <div className="bg-zinc-900 border border-white/5 p-6 rounded-2xl space-y-4">
            <div className="flex items-center space-x-2 text-zinc-400 mb-2">
              <Info className="w-4 h-4" />
              <h3 className="text-xs font-bold uppercase tracking-widest">About Section</h3>
            </div>
            <textarea 
              rows={6}
              className="w-full bg-black border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-1 focus:ring-brand-red text-sm"
              value={config.aboutText}
              onChange={(e) => setConfig({ ...config, aboutText: e.target.value })}
              placeholder="Tell readers about your platform..."
            />
          </div>

          <div className="bg-zinc-900 border border-white/5 p-6 rounded-2xl space-y-4">
            <div className="flex items-center space-x-2 text-zinc-400 mb-2">
              <Share2 className="w-4 h-4" />
              <h3 className="text-xs font-bold uppercase tracking-widest">Social Media Handles</h3>
            </div>
            <div className="space-y-4">
              {(Object.keys(config.socialLinks) as Array<keyof SocialLinks>).map((key) => (
                <div key={key} className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 capitalize">{key}</label>
                  <div className="relative">
                    <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600" />
                    <input 
                      className="w-full bg-black border border-white/10 rounded-lg px-10 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-brand-red"
                      value={config.socialLinks[key]}
                      onChange={(e) => updateSocial(key, e.target.value)}
                      placeholder={`https://${key}.com/username`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Team Section */}
          <div className="bg-zinc-900 border border-white/5 p-6 rounded-2xl space-y-6">
            <div className="flex items-center space-x-2 text-zinc-400">
              <Info className="w-4 h-4" />
              <h3 className="text-xs font-bold uppercase tracking-widest">Leadership Team</h3>
            </div>
            
            {/* Founder */}
            <div className="space-y-4 border-b border-white/5 pb-6">
              <h4 className="text-sm font-bold text-white">Founder Details</h4>
              <div className="space-y-3">
                <div className="flex items-center space-x-4 mb-4">
                  <div className="w-20 h-20 bg-black border border-white/10 rounded-2xl overflow-hidden flex items-center justify-center relative group">
                    {config.founder?.imageUrl ? (
                      <img 
                        src={config.founder.imageUrl} 
                        alt="Founder" 
                        className="w-full h-full object-cover" 
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <ImageIcon className="w-8 h-8 text-zinc-700" />
                    )}
                    {uploading === 'founder' && (
                      <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                        <Loader2 className="w-5 h-5 text-brand-red animate-spin" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 space-y-2">
                    <label className="block text-xs font-bold text-zinc-500 uppercase tracking-widest">Profile Image</label>
                    <div className="flex items-center space-x-2">
                      <label className="cursor-pointer bg-zinc-800 hover:bg-zinc-700 px-3 py-2 rounded-lg text-xs font-bold flex items-center space-x-2 transition-colors">
                        <Upload className="w-3 h-3" />
                        <span>{uploading === 'founder' ? 'Uploading...' : 'Upload Image'}</span>
                        <input 
                          type="file" 
                          hidden 
                          accept="image/*"
                          onChange={(e) => e.target.files?.[0] && handleImageUpload('founder', e.target.files[0])}
                          disabled={!!uploading}
                        />
                      </label>
                      <input 
                        className="flex-1 bg-black border border-white/10 rounded-lg px-4 py-2 text-xs text-white focus:outline-none focus:ring-1 focus:ring-brand-red"
                        placeholder="Or paste URL..."
                        value={config.founder?.imageUrl || ''}
                        onChange={(e) => updateTeamMember('founder', 'imageUrl', e.target.value)}
                      />
                    </div>
                  </div>
                </div>
                <input 
                  className="w-full bg-black border border-white/10 rounded-lg px-4 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-brand-red"
                  placeholder="Founder Name"
                  value={config.founder?.name || ''}
                  onChange={(e) => updateTeamMember('founder', 'name', e.target.value)}
                />
                <input 
                  className="w-full bg-black border border-white/10 rounded-lg px-4 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-brand-red"
                  placeholder="Role (e.g. Founder & CEO)"
                  value={config.founder?.role || ''}
                  onChange={(e) => updateTeamMember('founder', 'role', e.target.value)}
                />
                <textarea 
                  rows={3}
                  className="w-full bg-black border border-white/10 rounded-lg px-4 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-brand-red"
                  placeholder="Short Bio"
                  value={config.founder?.bio || ''}
                  onChange={(e) => updateTeamMember('founder', 'bio', e.target.value)}
                />
              </div>
            </div>

            {/* Editor */}
            <div className="space-y-4">
              <h4 className="text-sm font-bold text-white">Editor Details</h4>
              <div className="space-y-3">
                <div className="flex items-center space-x-4 mb-4">
                  <div className="w-20 h-20 bg-black border border-white/10 rounded-2xl overflow-hidden flex items-center justify-center relative group">
                    {config.editor?.imageUrl ? (
                      <img 
                        src={config.editor.imageUrl} 
                        alt="Editor" 
                        className="w-full h-full object-cover" 
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <ImageIcon className="w-8 h-8 text-zinc-700" />
                    )}
                    {uploading === 'editor' && (
                      <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                        <Loader2 className="w-5 h-5 text-brand-red animate-spin" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 space-y-2">
                    <label className="block text-xs font-bold text-zinc-500 uppercase tracking-widest">Profile Image</label>
                    <div className="flex items-center space-x-2">
                      <label className="cursor-pointer bg-zinc-800 hover:bg-zinc-700 px-3 py-2 rounded-lg text-xs font-bold flex items-center space-x-2 transition-colors">
                        <Upload className="w-3 h-3" />
                        <span>{uploading === 'editor' ? 'Uploading...' : 'Upload Image'}</span>
                        <input 
                          type="file" 
                          hidden 
                          accept="image/*"
                          onChange={(e) => e.target.files?.[0] && handleImageUpload('editor', e.target.files[0])}
                          disabled={!!uploading}
                        />
                      </label>
                      <input 
                        className="flex-1 bg-black border border-white/10 rounded-lg px-4 py-2 text-xs text-white focus:outline-none focus:ring-1 focus:ring-brand-red"
                        placeholder="Or paste URL..."
                        value={config.editor?.imageUrl || ''}
                        onChange={(e) => updateTeamMember('editor', 'imageUrl', e.target.value)}
                      />
                    </div>
                  </div>
                </div>
                <input 
                  className="w-full bg-black border border-white/10 rounded-lg px-4 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-brand-red"
                  placeholder="Editor Name"
                  value={config.editor?.name || ''}
                  onChange={(e) => updateTeamMember('editor', 'name', e.target.value)}
                />
                <input 
                  className="w-full bg-black border border-white/10 rounded-lg px-4 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-brand-red"
                  placeholder="Role (e.g. Editor-in-Chief)"
                  value={config.editor?.role || ''}
                  onChange={(e) => updateTeamMember('editor', 'role', e.target.value)}
                />
                <textarea 
                  rows={3}
                  className="w-full bg-black border border-white/10 rounded-lg px-4 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-brand-red"
                  placeholder="Short Bio"
                  value={config.editor?.bio || ''}
                  onChange={(e) => updateTeamMember('editor', 'bio', e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Contact & Categories */}
        <div className="space-y-6">
          <div className="bg-zinc-900 border border-white/5 p-6 rounded-2xl space-y-4">
            <div className="flex items-center space-x-2 text-zinc-400 mb-2">
              <Mail className="w-4 h-4" />
              <h3 className="text-xs font-bold uppercase tracking-widest">Contact Information</h3>
            </div>
            <div className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600" />
                  <input 
                    className="w-full bg-black border border-white/10 rounded-lg px-10 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-brand-red"
                    value={config.contactInfo.email}
                    onChange={(e) => updateContact('email', e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Phone Number</label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600" />
                  <input 
                    className="w-full bg-black border border-white/10 rounded-lg px-10 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-brand-red"
                    value={config.contactInfo.phone}
                    onChange={(e) => updateContact('phone', e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Physical Address</label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-3 w-4 h-4 text-zinc-600" />
                  <textarea 
                    rows={2}
                    className="w-full bg-black border border-white/10 rounded-lg px-10 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-brand-red"
                    value={config.contactInfo.address}
                    onChange={(e) => updateContact('address', e.target.value)}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="bg-zinc-900 border border-white/5 p-6 rounded-2xl space-y-4">
            <div className="flex items-center space-x-2 text-zinc-400 mb-2">
              <Plus className="w-4 h-4" />
              <h3 className="text-xs font-bold uppercase tracking-widest">News Categories</h3>
            </div>
            <div className="flex space-x-2">
              <input 
                className="flex-1 bg-black border border-white/10 rounded-lg px-4 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-brand-red"
                placeholder="New category name..."
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddCategory()}
              />
              <button 
                onClick={handleAddCategory}
                className="bg-brand-red text-white p-2 rounded-lg hover:brightness-110 transition-all font-bold"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>
            <div className="flex flex-wrap gap-2 pt-2">
              {config.categories.map((cat) => (
                <div 
                  key={cat}
                  className="flex items-center space-x-2 bg-black border border-white/5 px-3 py-1.5 rounded-full text-xs font-medium"
                >
                  <span>{cat}</span>
                  <button 
                    onClick={() => handleRemoveCategory(cat)}
                    className="text-zinc-500 hover:text-brand-red transition-colors"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
