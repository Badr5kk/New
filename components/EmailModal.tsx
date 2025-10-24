import React, { useState, useEffect } from 'react';
import type { Client, GeneratedMessage, GeneratedSequence } from '../types';
import { generateOutreachMessage, generateEmailSequence } from '../services/geminiService';
import LoadingSpinner from './LoadingSpinner';
import CopyIcon from './icons/CopyIcon';
import CheckIcon from './icons/CheckIcon';
import EmailIcon from './icons/EmailIcon';
import WhatsAppIcon from './icons/WhatsAppIcon';
import InstagramIcon from './icons/InstagramIcon';
import LinkedInIcon from './icons/LinkedInIcon';

type Platform = 'Email' | 'WhatsApp' | 'Instagram' | 'LinkedIn';

interface OutreachModalProps {
  isOpen: boolean;
  onClose: () => void;
  client: Client | null;
}

const CopyButton: React.FC<{ textToCopy: string }> = ({ textToCopy }) => {
    const [copied, setCopied] = useState(false);
    const handleCopy = () => {
        navigator.clipboard.writeText(textToCopy);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };
    return (
        <button onClick={handleCopy} className="text-zinc-400 hover:text-white transition-colors duration-200">
            {copied ? <CheckIcon className="w-5 h-5 text-green-400" /> : <CopyIcon className="w-5 h-5" />}
        </button>
    );
};

const PlatformButton: React.FC<{label: Platform, selected: boolean, onClick: () => void, icon: React.ReactNode}> = ({label, selected, onClick, icon}) => (
    <button
        onClick={onClick}
        className={`flex-1 p-3 rounded-md transition-all duration-200 flex flex-col items-center gap-2 border-2 ${selected ? 'bg-yellow-400/10 border-yellow-400 text-yellow-400' : 'bg-zinc-700/50 border-zinc-600 hover:bg-zinc-700 text-zinc-300'}`}
    >
        {icon}
        <span className="text-xs font-semibold">{label}</span>
    </button>
);

const OutreachModal: React.FC<OutreachModalProps> = ({ isOpen, onClose, client }) => {
  const [aboutUs, setAboutUs] = useState('');
  const [platform, setPlatform] = useState<Platform>('Email');
  const [generatedMessage, setGeneratedMessage] = useState<GeneratedMessage | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [sequences, setSequences] = useState<GeneratedSequence[] | null>(null);
  const [isGeneratingSequence, setIsGeneratingSequence] = useState(false);
  const [sequenceError, setSequenceError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState(0);

  useEffect(() => {
    if (!isOpen) {
        setTimeout(() => {
            setGeneratedMessage(null);
            setIsLoading(false);
            setError(null);
            setSequences(null);
            setSequenceError(null);
            setPlatform('Email');
            setActiveTab(0);
        }, 300);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleGenerateMessage = async () => {
    if (!client || !aboutUs) {
        setError("Please provide your 'About Us' blurb.");
        return;
    }
    setIsLoading(true);
    setError(null);
    setGeneratedMessage(null);
    try {
        const result = await generateOutreachMessage(client, aboutUs, platform);
        setGeneratedMessage(result);
    } catch(err) {
        setError(err instanceof Error ? err.message : 'An unknown error occurred.');
    } finally {
        setIsLoading(false);
    }
  };
  
  const handleGenerateSequence = async () => {
    if (!client) return;
    setIsGeneratingSequence(true);
    setSequenceError(null);
    setSequences(null);
    try {
        const result = await generateEmailSequence(client, aboutUs);
        setSequences(result.sequences);
        setActiveTab(0);
    } catch(err) {
        setSequenceError(err instanceof Error ? err.message : 'An unknown error occurred.');
    } finally {
        setIsGeneratingSequence(false);
    }
  };

  const currentMessage = sequences ? sequences[activeTab] : generatedMessage;

  const renderContent = () => {
    if(isLoading) {
        return (
            <div className="flex flex-col items-center justify-center h-full min-h-[400px]">
                <LoadingSpinner />
                <p className="mt-4 text-zinc-300">Generating personalized message for {platform}...</p>
            </div>
        );
    }

    if(error) {
         return (
             <div className="flex flex-col items-center justify-center h-full min-h-[400px] bg-red-900/30 rounded-md p-4">
                <p className="font-bold text-red-400 mb-2">Generation Failed</p>
                <p className="text-red-300 text-center text-sm">{error}</p>
                <button onClick={() => {setError(null); setIsLoading(false);}} className="mt-4 bg-zinc-600 hover:bg-zinc-500 text-white font-bold py-2 px-4 rounded-md">Try Again</button>
            </div>
        );
    }
    
    if(currentMessage) {
        return (
            <div className="space-y-4 text-zinc-200">
              {sequences && (
                 <div className="flex border-b border-zinc-700 mb-4">
                    {sequences.map((_, index) => (
                        <button key={index} onClick={() => setActiveTab(index)}
                        className={`py-2 px-4 text-sm font-medium transition-colors ${activeTab === index ? 'border-b-2 border-yellow-400 text-white' : 'text-zinc-400 hover:text-white'}`}>
                            Email {index + 1}
                        </button>
                    ))}
                 </div>
              )}
               {currentMessage.subject && (
                 <div>
                    <label className="text-sm font-semibold text-yellow-400 block mb-1">Subject</label>
                    <div className="flex items-center gap-2 w-full bg-black/50 border border-zinc-700 rounded-md p-3">
                        <span className="flex-grow">{currentMessage.subject}</span>
                        <CopyButton textToCopy={currentMessage.subject} />
                    </div>
                </div>
               )}
              <div>
                <label className="text-sm font-semibold text-yellow-400 block mb-1">Message</label>
                <div className="relative">
                    <textarea
                        readOnly
                        value={currentMessage.body}
                        className="w-full h-48 bg-black/50 border border-zinc-700 rounded-md p-3 resize-none font-mono text-sm leading-relaxed"
                    />
                     <div className="absolute top-2 right-2">
                        <CopyButton textToCopy={currentMessage.body} />
                    </div>
                </div>
              </div>
            </div>
        )
    }

    return (
        <div className="space-y-4">
            <div>
                <label htmlFor="aboutUs" className="text-sm font-semibold text-yellow-400 block mb-1">Your "About Us" / Value Prop</label>
                <textarea
                    id="aboutUs"
                    value={aboutUs}
                    onChange={(e) => setAboutUs(e.target.value)}
                    placeholder="Briefly describe what your company does (e.g., We help local restaurants increase online orders by 30%...)"
                    className="w-full h-24 bg-zinc-900 border border-zinc-700 rounded-md p-3 text-sm resize-y focus:ring-2 focus:ring-yellow-400"
                />
            </div>
            <div>
                <label className="text-sm font-semibold text-yellow-400 block mb-1">Choose Channel</label>
                <div className="grid grid-cols-4 gap-2">
                    <PlatformButton label="Email" selected={platform === 'Email'} onClick={() => setPlatform('Email')} icon={<EmailIcon className="w-6 h-6"/>}/>
                    <PlatformButton label="WhatsApp" selected={platform === 'WhatsApp'} onClick={() => setPlatform('WhatsApp')} icon={<WhatsAppIcon className="w-6 h-6"/>}/>
                    <PlatformButton label="Instagram" selected={platform === 'Instagram'} onClick={() => setPlatform('Instagram')} icon={<InstagramIcon className="w-6 h-6"/>}/>
                    <PlatformButton label="LinkedIn" selected={platform === 'LinkedIn'} onClick={() => setPlatform('LinkedIn')} icon={<LinkedInIcon className="w-6 h-6"/>}/>
                </div>
            </div>
            <div className="pt-4">
                 <button 
                    onClick={handleGenerateMessage}
                    disabled={!aboutUs}
                    className="w-full bg-yellow-500 hover:bg-yellow-600 text-black font-bold py-3 px-4 rounded-md transition-all duration-300 disabled:bg-zinc-600 disabled:cursor-not-allowed disabled:text-zinc-400"
                >
                    Generate Message
                </button>
            </div>
        </div>
    );
  }

  return (
    <div 
        className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50 p-4"
        onClick={onClose}
    >
      <div 
        className="bg-zinc-900 rounded-lg shadow-2xl w-full max-w-2xl border border-zinc-800 transform transition-all duration-300 ease-out scale-95 opacity-0 animate-fade-in-scale"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 border-b border-zinc-800 flex justify-between items-center">
          <div>
            <h2 className="text-xl font-bold text-yellow-400">Generate Outreach</h2>
            <p className="text-sm text-zinc-400">For: {client?.companyName || '...'}</p>
          </div>
          <button onClick={onClose} className="text-zinc-400 hover:text-white text-3xl leading-none">&times;</button>
        </div>

        <div className="p-6">
          {renderContent()}
        </div>
        
        <div className="p-4 bg-zinc-900/50 border-t border-zinc-800 flex justify-between items-center">
            <div>
            {generatedMessage && !sequences && platform === 'Email' && (
                <button 
                    onClick={handleGenerateSequence}
                    disabled={isGeneratingSequence}
                    className="bg-zinc-700 hover:bg-zinc-600 text-white font-bold py-2 px-4 rounded-md transition-colors text-sm disabled:bg-zinc-800"
                >
                    {isGeneratingSequence ? 'Generating...' : 'Generate 3-Touch Sequence'}
                </button>
            )}
            {sequenceError && <p className="text-sm text-red-400">{sequenceError}</p>}
             {generatedMessage && 
                <button onClick={() => { setGeneratedMessage(null); setSequences(null); }} className="text-sm text-zinc-400 hover:text-white ml-2">
                    &larr; Start Over
                </button>
             }
            </div>
            <button 
                onClick={onClose}
                className="bg-zinc-700 hover:bg-zinc-600 text-white font-bold py-2 px-6 rounded-md transition-colors"
            >
                Close
            </button>
        </div>
        <style>{`
            @keyframes fadeInScale {
                from { opacity: 0; transform: scale(0.95); }
                to { opacity: 1; transform: scale(1); }
            }
            .animate-fade-in-scale {
                animation: fadeInScale 0.3s ease-out forwards;
            }
        `}</style>
      </div>
    </div>
  );
};

export default OutreachModal;