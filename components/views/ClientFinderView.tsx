import React, { useState, useMemo, useEffect } from 'react';
import { prospectClients } from '../../services/geminiService';
import type { ProspectingOptions } from '../../services/geminiService';
import { scoreLead } from '../../services/leadScoring';
import type { Client } from '../../types';
import ClientCard from '../ClientCard';
import LoadingSpinner from '../LoadingSpinner';
import DownloadIcon from '../icons/DownloadIcon';
import OutreachModal from '../EmailModal';
import SearchIcon from '../icons/SearchIcon';
import type { ProspectingResult } from '../../App';

const businessSectors = {
  "Retail": ["Fashion", "Shoes", "Jewelry", "Cosmetics", "Electronics", "Specialty Foods", "Vintage/Thrift"],
  "Food & Beverage": ["Cafés", "Bakeries", "Pizzerias", "Food Trucks", "Fine Dining", "Bars"],
  "Personal Services": ["Hair Salons", "Barbers", "Nail Spas", "Beauty Clinics", "Tailors", "Dry Cleaners"],
  "Health & Wellness": ["Dentists", "Physiotherapists", "Chiropractors", "Gyms", "Yoga Studios"],
  "Home Services": ["Plumbers", "Electricians", "HVAC", "Locksmiths", "Cleaning", "Landscaping"],
  "Hospitality & Tourism": ["Boutique Hotels", "B&Bs", "Hostels", "Tour Operators"],
  "Professional Services": ["Accountants", "Lawyers", "Notaries", "Architects", "Real Estate Agencies"],
  "Auto": ["Garages", "Car Washes", "Detailers", "Dealerships (independent)"],
  "Education": ["Language Schools", "Tutoring Centers", "Music Schools"],
  "Pets": ["Groomers", "Vets", "Pet Stores", "Trainers"],
};

const Toggle: React.FC<{ label: string; checked: boolean; onChange: (checked: boolean) => void }> = ({ label, checked, onChange }) => (
  <label className="flex items-center cursor-pointer">
    <div className="relative">
      <input type="checkbox" className="sr-only" checked={checked} onChange={e => onChange(e.target.checked)} />
      <div className={`block w-10 h-6 rounded-full transition ${checked ? 'bg-yellow-400' : 'bg-zinc-600'}`}></div>
      <div className={`dot absolute left-1 top-1 bg-black w-4 h-4 rounded-full transition-transform ${checked ? 'translate-x-4' : ''}`}></div>
    </div>
    <div className="ml-3 text-sm text-zinc-300">{label}</div>
  </label>
);

interface ClientFinderViewProps {
  onResults: (result: ProspectingResult) => void;
  initialResults: ProspectingResult | null;
  onMarkAsWon: (client: Client) => void;
}

const ClientFinderView: React.FC<ClientFinderViewProps> = ({ onResults, initialResults, onMarkAsWon }) => {
  const [businessSector, setBusinessSector] = useState('');
  const [otherBusinessSector, setOtherBusinessSector] = useState('');
  const [location, setLocation] = useState('');
  const [count, setCount] = useState(12);
  const [isBoutique, setIsBoutique] = useState(false);
  const [isNew, setIsNew] = useState(false);
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | undefined>(undefined);
  
  const [prospectingResult, setProspectingResult] = useState<ProspectingResult | null>(initialResults);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState('score');

  const [isOutreachModalOpen, setIsOutreachModalOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  
  const sortedClients = useMemo(() => {
    if (!prospectingResult?.clients) return [];
    const clientsCopy = [...prospectingResult.clients];
    if (sortBy === 'score') {
      clientsCopy.sort((a, b) => (b._leadScore?.score ?? 0) - (a._leadScore?.score ?? 0));
    }
    return clientsCopy;
  }, [prospectingResult, sortBy]);

  const resultsCount = sortedClients.length;
  
  const handleProspect = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalBusinessSector = businessSector === 'Other' ? otherBusinessSector : businessSector;

    if (!finalBusinessSector || !location) {
      setError('Please provide both a business sector and a location.');
      return;
    }
    setLoading(true);
    setError(null);
    setProspectingResult(null);

    try {
      const options: ProspectingOptions = { businessSector: finalBusinessSector, location, count, isBoutique, isNew, userCoords: coords };
      const result = await prospectClients(options);
      
      const scoredClients = result.clients.map(client => ({
          ...client,
          _leadScore: scoreLead(client)
      }));
      
      const finalResult = { ...result, clients: scoredClients };
      setProspectingResult(finalResult);
      onResults(finalResult);

    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred.');
    } finally {
      setLoading(false);
    }
  };
  
  const handleOpenOutreachModal = (client: Client) => {
    setSelectedClient(client);
    setIsOutreachModalOpen(true);
  };

  const handleCloseOutreachModal = () => {
    setIsOutreachModalOpen(false);
    setSelectedClient(null);
  };

  const downloadClientsAsCSV = () => {
    if (!prospectingResult || prospectingResult.clients.length === 0) return;
    
    const finalBusinessSector = businessSector === 'Other' ? otherBusinessSector : businessSector;

    const headers = [
      'company_name', 'owner_name', 'lead_score', 'sector_category', 'sector_subcategory', 'email', 'phone', 'whatsapp_number', 'website_url',
      'linkedin_url', 'facebook_url', 'instagram_url', 'twitter_url', 'address_street',
      'address_city', 'address_postal', 'address_country', 'maps_url', 'activity_summary',
      'tech_signals', 'size_bucket', 'year_founded',
      'hook_why_contact_now', 'hook_quick_win_1', 'hook_quick_win_2', 'hook_icebreaker', 'notes_for_outreach'
    ];

    const sanitize = (str: string | undefined | null) => {
      if (str === null || str === undefined) return '';
      return `"${String(str).replace(/"/g, '""')}"`;
    };
    
    const rows = sortedClients.map(client => [
      sanitize(client.companyName),
      sanitize(client.owner?.name),
      client._leadScore?.score ?? '',
      sanitize(client.sector?.category),
      sanitize(client.sector?.subcategory),
      sanitize(client.contact?.email),
      sanitize(client.contact?.phone),
      sanitize(client.contact?.whatsapp),
      sanitize(client.website),
      sanitize(client.social_profiles?.linkedin),
      sanitize(client.social_profiles?.facebook),
      sanitize(client.social_profiles?.instagram),
      sanitize(client.social_profiles?.x_twitter),
      sanitize(client.address?.street),
      sanitize(client.address?.city),
      sanitize(client.address?.postalCode),
      sanitize(client.address?.country),
      sanitize(client.address?.mapsUrl),
      sanitize(client.activity),
      sanitize(client.tech_signals?.join('|')),
      sanitize(client.size_bucket),
      sanitize(client.year_founded),
      sanitize(client.attentionHooks?.whyContactNow),
      sanitize(client.attentionHooks?.quickWinIdeas?.[0]),
      sanitize(client.attentionHooks?.quickWinIdeas?.[1]),
      sanitize(client.attentionHooks?.icebreaker),
      sanitize(client.notesForOutreach),
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `prospects_${finalBusinessSector.replace(/\s+/g, '_')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <>
      <div className="bg-zinc-900 p-6 rounded-xl shadow-xl border border-zinc-800">
          <h2 className="text-xl font-bold text-yellow-400 mb-5">AI Client Finder</h2>
          <form onSubmit={handleProspect}>
              <div className="flex items-center gap-4 mb-4">
                 <select
                  id="businessSector"
                  value={businessSector}
                  onChange={(e) => setBusinessSector(e.target.value)}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-md p-3 text-white focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 transition"
                  required
                  >
                  <option value="" disabled>Select Sector...</option>
                  {Object.entries(businessSectors).map(([category, subcategories]) => (
                      <optgroup label={category} key={category}>
                      {subcategories.map(sub => <option key={sub} value={sub}>{sub}</option>)}
                      </optgroup>
                  ))}
                  <option value="Other">Other...</option>
                  </select>
                  
                  <input id="location" type="text" value={location}
                      onChange={(e) => {
                      setLocation(e.target.value);
                      if (e.target.value !== 'My current location') setCoords(undefined);
                      }}
                      placeholder="Location"
                      className="w-full bg-zinc-800 border border-zinc-700 rounded-md p-3 text-white focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 transition"
                      required
                  />

                  <input
                  id="count"
                  type="number"
                  value={count}
                  onChange={(e) => setCount(parseInt(e.target.value, 10))}
                  min="1" max="100"
                  placeholder="Count"
                  className="w-48 bg-zinc-800 border border-zinc-700 rounded-md p-3 text-white focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 transition"
                  required
                  />

                  <button type="submit" disabled={loading} className="bg-zinc-800 hover:bg-zinc-700 text-white font-bold py-3 px-6 rounded-md transition-all duration-300 disabled:bg-zinc-700 disabled:cursor-not-allowed flex justify-center items-center gap-2 text-md whitespace-nowrap">
                      <SearchIcon className="w-5 h-5"/>
                      {loading ? 'Searching...' : 'Find Prospects'}
                  </button>
              </div>
              
              {businessSector === 'Other' && (
                  <div className="mb-4">
                      <input
                      id="otherBusinessSector"
                      type="text"
                      value={otherBusinessSector}
                      onChange={(e) => setOtherBusinessSector(e.target.value)}
                      placeholder="Specify other business sector (e.g., AI Consulting)"
                      className="w-full bg-zinc-800 border border-zinc-700 rounded-md p-3 text-white focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 transition"
                      required
                      />
                  </div>
              )}

               <div className="flex items-center gap-6 pt-2">
                  <Toggle label="Small Boutiques Only" checked={isBoutique} onChange={setIsBoutique} />
                  <Toggle label="New Businesses (≤12m)" checked={isNew} onChange={setIsNew} />
                </div>
          </form>
      </div>

      {loading && (
          <div className="mt-10">
          <LoadingSpinner />
          <p className="text-center text-zinc-400 mt-4">Searching for clients, this may take a moment...</p>
          </div>
      )}

      {error && (
          <div className="mt-10 max-w-2xl mx-auto bg-red-900/50 border border-red-700 text-red-300 p-4 rounded-lg">
          <p className="font-bold">Error</p>
          <p>{error}</p>
          </div>
      )}

      {prospectingResult && (
          <div className="mt-10">
               <div className="mb-6 bg-zinc-900 p-4 rounded-xl border border-zinc-800">
                  <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
                      <h2 className="text-xl font-bold text-yellow-400">
                          Prospect Results <span className="text-lg text-zinc-400">({resultsCount} found)</span>
                      </h2>
                      <div className="flex items-center gap-4">
                          <div className="flex items-center gap-2">
                          <label htmlFor="sort" className="text-sm text-zinc-300">Sort by:</label>
                          <select id="sort" value={sortBy} onChange={e => setSortBy(e.target.value)}
                              className="bg-zinc-800 border border-zinc-700 rounded-md p-2 text-white text-sm focus:ring-2 focus:ring-yellow-400">
                              <option value="score">Lead Score</option>
                          </select>
                          </div>
                          {resultsCount > 0 && (
                          <button onClick={downloadClientsAsCSV} className="bg-zinc-800 hover:bg-zinc-700 text-white font-bold py-2 px-4 rounded-md transition-all duration-300 flex items-center gap-2 self-start md:self-center">
                              <DownloadIcon className="w-5 h-5"/>
                              Download CSV
                          </button>
                          )}
                      </div>
                  </div>
              </div>
          
              {resultsCount > 0 ? (
                  <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                  {sortedClients.map((client, index) => (
                      <ClientCard key={`${client.companyName}-${index}`} client={client} onGenerateOutreach={handleOpenOutreachModal} onMarkAsWon={onMarkAsWon} />
                  ))}
                  </div>
              ) : (
                  <div className="text-center py-10 bg-zinc-900 rounded-xl border border-zinc-800">
                      <p className="text-zinc-400 mt-2">No clients found for the specified criteria.</p>
                  </div>
              )}

              {prospectingResult.groundingChunks.length > 0 && (
                  <div className="mt-10 max-w-2xl mx-auto bg-zinc-900 p-4 rounded-lg border border-zinc-800">
                  <h4 className="text-lg font-semibold text-zinc-300 mb-2">Sources</h4>
                  <ul className="list-disc list-inside space-y-1 text-sm">
                      {prospectingResult.groundingChunks.map((chunk, index) => {
                      const source = chunk.maps || chunk.web;
                      if (!source) return null;
                      return (
                          <li key={index}>
                          <a href={source.uri} target="_blank" rel="noopener noreferrer" className="text-yellow-400 hover:underline">
                              {source.title || source.uri}
                          </a>
                          </li>
                      );
                      })}
                  </ul>
                  </div>
              )}
          </div>
      )}
      
      <OutreachModal 
        isOpen={isOutreachModalOpen}
        onClose={handleCloseOutreachModal}
        client={selectedClient}
      />
    </>
  );
};

export default ClientFinderView;
