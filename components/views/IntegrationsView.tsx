import React, { useState } from 'react';
import CopyIcon from '../icons/CopyIcon';
import CheckIcon from '../icons/CheckIcon';

const IntegrationsView = () => {
    const [apiKey, setApiKey] = useState('');
    const [savedKey, setSavedKey] = useState('sk-******************-AbC1');
    const [copied, setCopied] = useState(false);

    const handleCopy = () => {
        navigator.clipboard.writeText(savedKey);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    }

    return (
        <div className="max-w-2xl mx-auto">
            <div className="bg-zinc-900 p-8 rounded-xl shadow-xl border border-zinc-800">
                <h2 className="text-2xl font-bold text-white mb-2">Integrations</h2>
                <p className="text-zinc-400 mb-8">Connect your favorite tools and services.</p>

                <div className="space-y-6">
                    <div>
                        <h3 className="text-lg font-bold text-yellow-400">Google Gemini API</h3>
                        <p className="text-sm text-zinc-400 mt-1 mb-4">Your API key is used for all AI-powered features in this application.</p>
                        
                        <div className="flex items-center gap-2 mb-4 bg-zinc-800 p-3 rounded-md border border-zinc-700">
                            <span className="text-zinc-300 font-mono flex-grow">{savedKey}</span>
                            <button onClick={handleCopy} className="text-zinc-400 hover:text-white transition-colors duration-200 flex-shrink-0">
                                {copied ? <CheckIcon className="w-5 h-5 text-green-400" /> : <CopyIcon className="w-5 h-5" />}
                            </button>
                        </div>

                        <div>
                             <label htmlFor="apiKey" className="text-sm font-semibold text-zinc-300 block mb-1">Update your API Key</label>
                             <div className="flex gap-2">
                                <input 
                                    type="password"
                                    id="apiKey"
                                    value={apiKey}
                                    onChange={(e) => setApiKey(e.target.value)}
                                    placeholder="Enter new API key"
                                    className="w-full bg-zinc-800 border border-zinc-700 rounded-md p-3 text-white focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 transition"
                                />
                                <button className="bg-yellow-500 hover:bg-yellow-600 text-black font-bold py-2 px-6 rounded-md transition-colors whitespace-nowrap">
                                    Save Key
                                </button>
                             </div>
                        </div>
                    </div>

                    {/* Placeholder for other integrations */}
                    <div className="opacity-50">
                        <h3 className="text-lg font-bold text-yellow-400">CRM Integration (Coming Soon)</h3>
                         <p className="text-sm text-zinc-400 mt-1">Automatically sync found prospects with your CRM.</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default IntegrationsView;
