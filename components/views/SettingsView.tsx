import React, { useState } from 'react';

const languages = [
    { code: 'en', name: 'English' },
    { code: 'es', name: 'Spanish' },
    { code: 'fr', name: 'French' },
    { code: 'de', name: 'German' },
    { code: 'it', name: 'Italian' },
    { code: 'pt', name: 'Portuguese' },
];

const SettingsView = () => {
    const [language, setLanguage] = useState('en');
    const [notifications, setNotifications] = useState(true);

    return (
        <div className="max-w-2xl mx-auto">
             <div className="bg-zinc-900 p-8 rounded-xl shadow-xl border border-zinc-800">
                <h2 className="text-2xl font-bold text-white mb-2">Settings</h2>
                <p className="text-zinc-400 mb-8">Customize your Finder Pro experience.</p>
                
                <div className="space-y-8">
                    <div>
                        <h3 className="text-lg font-bold text-yellow-400">Language & Region</h3>
                        <p className="text-sm text-zinc-400 mt-1 mb-4">Select the primary language for your client search and AI-generated outreach.</p>
                        
                        <label htmlFor="language" className="text-sm font-semibold text-zinc-300 block mb-1">Prospecting Language</label>
                        <select 
                            id="language"
                            value={language}
                            onChange={(e) => setLanguage(e.target.value)}
                            className="w-full bg-zinc-800 border border-zinc-700 rounded-md p-3 text-white focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 transition"
                        >
                            {languages.map(lang => (
                                <option key={lang.code} value={lang.code}>{lang.name}</option>
                            ))}
                        </select>
                    </div>
                    
                    <div className="opacity-50">
                        <h3 className="text-lg font-bold text-yellow-400">Notifications (Coming Soon)</h3>
                         <p className="text-sm text-zinc-400 mt-1 mb-4">Manage how you receive alerts.</p>
                         <label className="flex items-center cursor-pointer">
                            <div className="relative">
                            <input type="checkbox" className="sr-only" checked={notifications} onChange={e => setNotifications(e.target.checked)} />
                            <div className={`block w-10 h-6 rounded-full transition bg-zinc-600`}></div>
                            <div className={`dot absolute left-1 top-1 bg-black w-4 h-4 rounded-full transition-transform`}></div>
                            </div>
                            <div className="ml-3 text-sm text-zinc-300">Enable Email Notifications</div>
                        </label>
                    </div>
                </div>

                <div className="mt-8 pt-6 border-t border-zinc-800 flex justify-end">
                    <button className="bg-yellow-500 hover:bg-yellow-600 text-black font-bold py-2 px-6 rounded-md transition-colors">
                        Save Settings
                    </button>
                </div>
            </div>
        </div>
    );
};

export default SettingsView;
