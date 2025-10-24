import React from 'react';

const campaigns = [
  {
    name: 'Q3 Cafe Outreach',
    status: 'Active',
    recipients: 45,
    sent: 45,
    opened: 31,
    replied: 4,
    color: 'border-l-4 border-green-400',
  },
  {
    name: 'New Boutiques Initiative',
    status: 'Active',
    recipients: 25,
    sent: 10,
    opened: 7,
    replied: 1,
    color: 'border-l-4 border-green-400',
  },
  {
    name: 'Gyms & Fitness Studios',
    status: 'Completed',
    recipients: 60,
    sent: 60,
    opened: 40,
    replied: 9,
    color: 'border-l-4 border-yellow-400',
  },
   {
    name: 'End of Year Legal Promo',
    status: 'Paused',
    recipients: 100,
    sent: 20,
    opened: 5,
    replied: 0,
    color: 'border-l-4 border-zinc-500',
  },
];

const CampaignCard: React.FC<{ campaign: typeof campaigns[0] }> = ({ campaign }) => (
    <div className={`bg-zinc-900 rounded-lg p-5 border border-zinc-800 ${campaign.color}`}>
        <div className="flex justify-between items-start">
            <div>
                <h3 className="text-lg font-bold text-white">{campaign.name}</h3>
                <p className={`text-sm font-semibold ${
                    campaign.status === 'Active' ? 'text-green-400' :
                    campaign.status === 'Completed' ? 'text-yellow-400' : 'text-zinc-500'
                }`}>
                    {campaign.status}
                </p>
            </div>
            <button className="text-sm bg-zinc-800 hover:bg-zinc-700 text-white font-bold py-2 px-4 rounded-md transition-colors">
                View Details
            </button>
        </div>
        <div className="mt-4 pt-4 border-t border-zinc-800 grid grid-cols-4 gap-4 text-center">
            <div>
                <p className="text-xs text-zinc-400">Recipients</p>
                <p className="text-xl font-bold">{campaign.recipients}</p>
            </div>
            <div>
                <p className="text-xs text-zinc-400">Sent</p>
                <p className="text-xl font-bold">{campaign.sent}</p>
            </div>
            <div>
                <p className="text-xs text-zinc-400">Opened</p>
                <p className="text-xl font-bold">{campaign.opened} <span className="text-sm text-zinc-500">({Math.round((campaign.opened / campaign.sent) * 100)}%)</span></p>
            </div>
            <div>
                <p className="text-xs text-zinc-400">Replied</p>
                <p className="text-xl font-bold">{campaign.replied} <span className="text-sm text-zinc-500">({Math.round((campaign.replied / campaign.opened) * 100)}%)</span></p>
            </div>
        </div>
    </div>
);


const CampaignsView = () => {
    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <p className="text-zinc-400">Manage and track your outreach campaigns.</p>
                <button className="bg-yellow-500 hover:bg-yellow-600 text-black font-bold py-2 px-4 rounded-md transition-colors">
                    Create New Campaign
                </button>
            </div>
            <div className="space-y-6">
                {campaigns.map(campaign => (
                    <CampaignCard key={campaign.name} campaign={campaign} />
                ))}
            </div>
        </div>
    );
};

export default CampaignsView;
