import React, { useState } from 'react';
import type { Client, GroundingChunk } from './types';

// New component imports for views
import ClientFinderView from './components/views/ClientFinderView';
import AnalyticsView from './components/views/AnalyticsView';
import CampaignsView from './components/views/CampaignsView';
import IntegrationsView from './components/views/IntegrationsView';
import SettingsView from './components/views/SettingsView';
import RevenueModal from './components/RevenueModal';

// Icons
import DashboardIcon from './components/icons/DashboardIcon';
import ClientFinderIcon from './components/icons/ClientFinderIcon';
import CampaignsIcon from './components/icons/CampaignsIcon';
import AnalyticsIcon from './components/icons/AnalyticsIcon';
import IntegrationsIcon from './components/icons/IntegrationsIcon';
import SettingsIcon from './components/icons/SettingsIcon';

// --- Types ---
export interface ProspectingResult {
    clients: Client[];
    groundingChunks: GroundingChunk[];
}

// --- Sidebar ---
const navItems = [
    { id: 'Dashboard', label: 'Dashboard', icon: DashboardIcon },
    { id: 'ClientFinder', label: 'Client Finder', icon: ClientFinderIcon },
    { id: 'Campaigns', label: 'Campaigns', icon: CampaignsIcon },
    { id: 'Analytics', label: 'Analytics', icon: AnalyticsIcon },
    { id: 'Integrations', label: 'Integrations', icon: IntegrationsIcon },
    { id: 'Settings', label: 'Settings', icon: SettingsIcon },
] as const;

type View = typeof navItems[number]['id'];

const Sidebar: React.FC<{ activeView: View; onNavigate: (view: View) => void }> = ({ activeView, onNavigate }) => (
    <div className="w-64 bg-zinc-900 h-screen flex flex-col p-5 border-r border-zinc-800 fixed">
        <div className="flex items-center gap-3 mb-10">
            <div className="w-8 h-8 bg-yellow-400 flex items-center justify-center rounded-md text-black font-bold text-lg">A</div>
            <h1 className="text-xl font-bold text-white">Finder Pro</h1>
        </div>
        <nav className="flex flex-col gap-2">
            {navItems.map(item => (
                <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`flex items-center gap-3 p-3 rounded-md transition-colors text-left w-full ${activeView === item.id ? 'bg-zinc-800 text-white font-semibold' : 'text-zinc-400 hover:bg-zinc-800 hover:text-white'}`}
                >
                    <item.icon className="w-5 h-5" />
                    {item.label}
                </button>
            ))}
        </nav>
        <div className="mt-auto">
             <div className="p-4 border border-zinc-800 rounded-lg text-center">
                <p className="text-sm font-semibold text-white">AI Assistant</p>
                <p className="text-xs text-zinc-400 mb-3">Ask me anything</p>
                <button className="text-sm text-yellow-400 font-bold">Ask AI</button>
             </div>
        </div>
    </div>
);

// --- Header ---
const Header: React.FC<{leadsFound: number; revenueToday: number; viewTitle: string}> = ({leadsFound, revenueToday, viewTitle}) => (
    <header className="flex justify-between items-center py-4 border-b border-zinc-800 mb-8">
        <div>
            <h1 className="text-3xl font-bold text-white">{viewTitle}</h1>
        </div>
        <div className="flex items-center gap-8">
            <div className="text-right">
                <p className="text-sm text-zinc-400">Leads found today</p>
                <p className="text-lg font-bold text-white">{leadsFound.toLocaleString()}</p>
            </div>
             <div className="text-right">
                <p className="text-sm text-zinc-400">Revenue today</p>
                <p className="text-lg font-bold text-white">${revenueToday.toLocaleString()}</p>
            </div>
             <div className="text-right">
                <p className="text-sm text-zinc-400">Conversion rate</p>
                <p className="text-lg font-bold text-white">12%</p>
            </div>
            <div className="flex items-center gap-4 pl-4 border-l border-zinc-800">
                <button className="text-zinc-400 hover:text-white">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
                </button>
                <div className="w-10 h-10 bg-zinc-700 rounded-full"></div>
            </div>
        </div>
    </header>
);


// --- App ---
function App() {
  const [activeView, setActiveView] = useState<View>('ClientFinder');
  const [prospectingResult, setProspectingResult] = useState<ProspectingResult | null>(null);
  const [revenueToday, setRevenueToday] = useState(0);
  
  const [isRevenueModalOpen, setIsRevenueModalOpen] = useState(false);
  const [selectedClientForRevenue, setSelectedClientForRevenue] = useState<Client | null>(null);

  const handleProspectsFound = (result: ProspectingResult) => {
    setProspectingResult(result);
  };

  const handleOpenRevenueModal = (client: Client) => {
    setSelectedClientForRevenue(client);
    setIsRevenueModalOpen(true);
  };

  const handleCloseRevenueModal = () => {
    setIsRevenueModalOpen(false);
    setSelectedClientForRevenue(null);
  };
  
  const handleConfirmRevenue = (amount: number) => {
    setRevenueToday(prev => prev + amount);
    handleCloseRevenueModal();
  };
  
  const currentView = navItems.find(item => item.id === activeView);
  const leadsFound = activeView === 'ClientFinder' || activeView === 'Analytics' ? (prospectingResult?.clients.length || 0) : 0;

  const renderView = () => {
    switch (activeView) {
      case 'ClientFinder':
        return <ClientFinderView onResults={handleProspectsFound} initialResults={prospectingResult} onMarkAsWon={handleOpenRevenueModal} />;
      case 'Dashboard':
        return <AnalyticsView clients={prospectingResult?.clients ?? []} />; // Dashboard can serve as Analytics for now
      case 'Analytics':
        return <AnalyticsView clients={prospectingResult?.clients ?? []} />;
      case 'Campaigns':
        return <CampaignsView />;
      case 'Integrations':
        return <IntegrationsView />;
      case 'Settings':
        return <SettingsView />;
      default:
        return <ClientFinderView onResults={handleProspectsFound} initialResults={prospectingResult} onMarkAsWon={handleOpenRevenueModal} />;
    }
  };

  return (
    <div className="bg-black text-white min-h-screen font-sans flex">
        <Sidebar activeView={activeView} onNavigate={setActiveView} />
        <div className="ml-64 flex-1">
            <div className="p-8">
                 <Header leadsFound={leadsFound} revenueToday={revenueToday} viewTitle={currentView?.label || 'Finder Pro'} />
                 <main>
                    {renderView()}
                 </main>
            </div>
      </div>
      <RevenueModal
        isOpen={isRevenueModalOpen}
        onClose={handleCloseRevenueModal}
        onConfirm={handleConfirmRevenue}
        client={selectedClientForRevenue}
      />
    </div>
  );
}

export default App;
