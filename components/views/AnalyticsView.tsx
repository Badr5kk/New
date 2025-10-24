import React from 'react';
import type { Client } from '../../types';
import { useMemo } from 'react';

interface AnalyticsViewProps {
  clients: Client[];
}

const StatCard: React.FC<{ label: string; value: string | number; }> = ({ label, value }) => (
    <div className="bg-zinc-900 p-4 rounded-xl border border-zinc-800">
        <p className="text-sm text-zinc-400">{label}</p>
        <p className="text-2xl font-bold text-white">{value}</p>
    </div>
);

const ChartContainer: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
    <div className="bg-zinc-900 p-6 rounded-xl border border-zinc-800">
        <h3 className="text-lg font-bold text-yellow-400 mb-4">{title}</h3>
        {children}
    </div>
);

const Bar: React.FC<{ label: string; value: number; maxValue: number; color: string }> = ({ label, value, maxValue, color }) => (
    <div className="flex items-center gap-4 mb-2">
        <span className="text-sm text-zinc-300 w-28 truncate">{label}</span>
        <div className="flex-1 bg-zinc-800 rounded-full h-6">
            <div
                className={`${color} h-6 rounded-full flex items-center justify-end pr-2 text-black text-xs font-bold`}
                style={{ width: maxValue > 0 ? `${(value / maxValue) * 100}%` : '0%' }}
            >
                {value}
            </div>
        </div>
    </div>
);

const AnalyticsView: React.FC<AnalyticsViewProps> = ({ clients }) => {

    const stats = useMemo(() => {
        if (!clients || clients.length === 0) {
            return {
                totalProspects: 0,
                avgLeadScore: 0,
                hotLeads: 0,
                warmLeads: 0,
                coolLeads: 0,
                withEmail: 0,
                withPhone: 0,
                withWebsite: 0,
                // Fix: Explicitly type sectorCounts to avoid type inference issues.
                sectorCounts: {} as Record<string, number>,
            };
        }

        const totalProspects = clients.length;
        const totalScore = clients.reduce((sum, c) => sum + (c._leadScore?.score ?? 0), 0);
        const avgLeadScore = totalProspects > 0 ? Math.round(totalScore / totalProspects) : 0;
        
        const hotLeads = clients.filter(c => (c._leadScore?.score ?? 0) >= 80).length;
        const warmLeads = clients.filter(c => (c._leadScore?.score ?? 0) >= 50 && (c._leadScore?.score ?? 0) < 80).length;
        const coolLeads = clients.filter(c => (c._leadScore?.score ?? 0) < 50).length;

        const withEmail = clients.filter(c => !!c.contact?.email).length;
        const withPhone = clients.filter(c => !!c.contact?.phone).length;
        const withWebsite = clients.filter(c => !!c.website).length;
        
        const sectorCounts = clients.reduce((acc, c) => {
            const sector = c.sector?.category || 'Uncategorized';
            acc[sector] = (acc[sector] || 0) + 1;
            return acc;
        }, {} as Record<string, number>);

        return { totalProspects, avgLeadScore, hotLeads, warmLeads, coolLeads, withEmail, withPhone, withWebsite, sectorCounts };
    }, [clients]);
    
    if (clients.length === 0) {
        return (
             <div className="bg-zinc-900 p-8 rounded-xl shadow-xl border border-zinc-800 text-center">
                <h2 className="text-2xl font-bold text-white mb-2">No Data Available</h2>
                <p className="text-zinc-400">Please find some clients in the "Client Finder" tab to see your analytics.</p>
            </div>
        );
    }
    
    const sortedSectors = Object.entries(stats.sectorCounts).sort(([, a], [, b]) => b - a);

    return (
        <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <StatCard label="Total Prospects" value={stats.totalProspects} />
                <StatCard label="Average Lead Score" value={`${stats.avgLeadScore}`} />
                <StatCard label="Hot Leads (80+)" value={stats.hotLeads} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <ChartContainer title="Lead Score Distribution">
                    <div className="space-y-3">
                        <Bar label="Hot (≥80)" value={stats.hotLeads} maxValue={stats.totalProspects} color="bg-red-500" />
                        <Bar label="Warm (50-79)" value={stats.warmLeads} maxValue={stats.totalProspects} color="bg-yellow-500" />
                        <Bar label="Cool (<50)" value={stats.coolLeads} maxValue={stats.totalProspects} color="bg-zinc-500" />
                    </div>
                </ChartContainer>

                <ChartContainer title="Data Completeness">
                     <div className="space-y-3">
                        <Bar label="Has Email" value={stats.withEmail} maxValue={stats.totalProspects} color="bg-yellow-400" />
                        <Bar label="Has Phone" value={stats.withPhone} maxValue={stats.totalProspects} color="bg-yellow-400" />
                        <Bar label="Has Website" value={stats.withWebsite} maxValue={stats.totalProspects} color="bg-yellow-400" />
                    </div>
                </ChartContainer>
            </div>
             <ChartContainer title="Sector Breakdown">
                 <div className="space-y-3">
                    {sortedSectors.map(([sector, count]) => (
                        <Bar key={sector} label={sector} value={count} maxValue={sortedSectors.length > 0 ? sortedSectors[0][1] : 0} color="bg-yellow-400"/>
                    ))}
                 </div>
             </ChartContainer>
        </div>
    );
};

export default AnalyticsView;