import React, { useState } from 'react';
import type { Client } from '../types';
import CopyIcon from './icons/CopyIcon';
import CheckIcon from './icons/CheckIcon';
import LinkIcon from './icons/LinkIcon';
import LinkedInIcon from './icons/LinkedInIcon';
import FacebookIcon from './icons/FacebookIcon';
import InstagramIcon from './icons/InstagramIcon';
import TwitterIcon from './icons/TwitterIcon';
import EmailIcon from './icons/EmailIcon';
import ScoreBadge from './ScoreBadge';
import WhatsAppIcon from './icons/WhatsAppIcon';
import DollarSignIcon from './icons/DollarSignIcon';

const InfoField: React.FC<{ label: string; value?: string | null; children?: React.ReactNode }> = ({ label, value, children }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (value) {
      navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (!value && !children) return null;

  return (
    <div className="flex justify-between items-start text-sm">
      <span className="font-semibold text-yellow-400/80 mr-2 whitespace-nowrap">{label}:</span>
      <div className="flex items-center gap-2 text-zinc-300 text-right break-words min-w-0">
        <div className="flex-1 text-right break-all">{value || children}</div>
        {value && (
          <button onClick={handleCopy} className="text-zinc-400 hover:text-white transition-colors duration-200 flex-shrink-0">
            {copied ? <CheckIcon className="w-4 h-4 text-green-400" /> : <CopyIcon className="w-4 h-4" />}
          </button>
        )}
      </div>
    </div>
  );
};

const SocialLink: React.FC<{ url?: string; icon: React.ReactNode }> = ({ url, icon }) => {
  if (!url) return null;
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="text-zinc-400 hover:text-yellow-400 transition-colors">
      {icon}
    </a>
  );
};

const ClientCard: React.FC<ClientCardProps> = ({ client, onGenerateOutreach, onMarkAsWon }) => {
  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl shadow-lg p-5 transition-all duration-300 flex flex-col h-full text-sm hover:border-yellow-400/50">
      <div className="flex justify-between items-start mb-4">
        <div className="flex-grow min-w-0">
            <h3 className="text-lg font-bold text-white truncate pr-2" title={client.companyName}>{client.companyName || 'N/A'}</h3>
            {client.owner?.name && (
                <p className="text-xs text-zinc-400 truncate" title={client.owner.name}>
                    Owner: {client.owner.name} {client.owner.isGuessed && <span className="italic">(Guessed)</span>}
                </p>
            )}
            <p className="text-xs text-zinc-400">
                {client.sector?.category} {client.sector?.subcategory && `> ${client.sector.subcategory}`}
            </p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <button onClick={() => onMarkAsWon(client)} className="p-1.5 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white transition-colors" title="Mark as Won">
            <DollarSignIcon className="w-4 h-4" />
          </button>
          {client._leadScore && <ScoreBadge score={client._leadScore.score} />}
        </div>
      </div>
      
      <div className="space-y-3 flex-grow">
        
        <details className="bg-zinc-800 p-3 rounded-md space-y-2 group" open>
            <summary className="text-base font-semibold text-zinc-200 cursor-pointer list-none flex justify-between items-center">
              Contact & Web
              <span className="text-zinc-400 group-open:rotate-90 transition-transform duration-200">&#9656;</span>
            </summary>
            <div className="border-t border-zinc-700 pt-2 mt-2 space-y-1">
              <InfoField label="Email">
                {client.contact?.email ? (
                    <div className="flex items-center gap-1.5 justify-end">
                        <span className="break-all">{client.contact.email}</span>
                        {client.contact.emailVerified && <CheckIcon className="w-4 h-4 text-green-400 flex-shrink-0" title="Email Verified"/>}
                    </div>
                ) : null}
              </InfoField>
              <InfoField label="Phone" value={client.contact?.phone} />
              <InfoField label="WhatsApp" value={client.contact?.whatsapp} />

              {client.website && (
                 <div className="flex justify-between items-start">
                   <span className="font-semibold text-yellow-400/80 mr-2">Website:</span>
                   <a 
                     href={client.website.startsWith('http') ? client.website : `https://${client.website}`} 
                     target="_blank" rel="noopener noreferrer"
                     className="flex items-center gap-2 text-zinc-300 hover:text-yellow-400 transition-colors duration-200 min-w-0"
                   >
                     <span className="truncate flex-1 text-right">{client.website.replace(/^(https?:\/\/)?(www\.)?/, '')}</span>
                     <LinkIcon className="w-4 h-4 flex-shrink-0"/>
                   </a>
                 </div>
              )}
              <div className="flex justify-end items-center gap-3 pt-2">
                  <SocialLink url={client.social_profiles?.linkedin} icon={<LinkedInIcon className="w-5 h-5" />} />
                  <SocialLink url={client.social_profiles?.facebook} icon={<FacebookIcon className="w-5 h-5" />} />
                  <SocialLink url={client.social_profiles?.instagram} icon={<InstagramIcon className="w-5 h-5" />} />
                  <SocialLink url={client.social_profiles?.x_twitter} icon={<TwitterIcon className="w-5 h-5" />} />
              </div>
            </div>
        </details>

        <details className="bg-zinc-800 p-3 rounded-md space-y-2 group">
             <summary className="text-base font-semibold text-zinc-200 cursor-pointer list-none flex justify-between items-center">
                Business & Tech Insights
                <span className="text-zinc-400 group-open:rotate-90 transition-transform duration-200">&#9656;</span>
             </summary>
             <div className="border-t border-zinc-700 pt-2 mt-2 space-y-2">
                <p className="text-zinc-300"><span className="font-semibold text-yellow-400/80">Activity:</span> {client.activity || 'N/A'}</p>
                {client.address && (
                    <div className="text-zinc-300">
                        <span className="font-semibold text-yellow-400/80">Address:</span> 
                        <a href={client.address.mapsUrl} target="_blank" rel="noopener noreferrer" className="hover:underline">
                            {` ${client.address.street || ''}, ${client.address.city || ''}, ${client.address.postalCode || ''}`}
                        </a>
                    </div>
                )}
                {client.size_bucket && <p className="text-zinc-300"><span className="font-semibold text-yellow-400/80">Size:</span> {client.size_bucket}</p>}
                {client.year_founded && <p className="text-zinc-300"><span className="font-semibold text-yellow-400/80">Founded:</span> {client.year_founded}</p>}
                {client.tech_signals && client.tech_signals.length > 0 && (
                    <div className="text-zinc-300"><span className="font-semibold text-yellow-400/80">Tech Stack:</span> {client.tech_signals.join(', ')}</div>
                )}
             </div>
        </details>

        <details className="bg-zinc-800 p-3 rounded-md space-y-2 group" open>
            <summary className="text-base font-semibold text-zinc-200 cursor-pointer list-none flex justify-between items-center">
              Outreach Strategy
              <span className="text-zinc-400 group-open:rotate-90 transition-transform duration-200">&#9656;</span>
            </summary>
            <div className="border-t border-zinc-700 pt-2 mt-2 space-y-3 text-zinc-300">
              <div>
                <h5 className="font-bold text-yellow-400/70 text-xs uppercase">Why Contact Now?</h5>
                <p className="italic leading-relaxed">"{client.attentionHooks?.whyContactNow || 'N/A'}"</p>
              </div>
               <div>
                <h5 className="font-bold text-yellow-400/70 text-xs uppercase">Icebreaker</h5>
                <p className="italic leading-relaxed">"{client.attentionHooks?.icebreaker || 'N/A'}"</p>
              </div>
              <div>
                <h5 className="font-bold text-yellow-400/70 text-xs uppercase">Quick Wins</h5>
                <ul className="list-disc list-inside space-y-1 pl-1">
                  {client.attentionHooks?.quickWinIdeas?.map((idea, i) => <li key={i}>{idea}</li>)}
                </ul>
              </div>
               <div>
                <h5 className="font-bold text-yellow-400/70 text-xs uppercase">Outreach Angle</h5>
                <p className="leading-relaxed">{client.notesForOutreach || 'N/A'}</p>
              </div>
              <div className="pt-2">
                <button
                  onClick={() => onGenerateOutreach(client)}
                  className="w-full bg-zinc-700 hover:bg-zinc-600 text-white font-bold py-2 px-4 rounded-md transition-all duration-300 flex justify-center items-center gap-2 text-sm border border-zinc-600 hover:border-zinc-500"
                >
                  <EmailIcon className="w-5 h-5" />
                  Generate Outreach
                </button>
              </div>
            </div>
        </details>

      </div>
    </div>
  );
};

export default ClientCard;

interface ClientCardProps {
  client: Client;
  onGenerateOutreach: (client: Client) => void;
  onMarkAsWon: (client: Client) => void;
}