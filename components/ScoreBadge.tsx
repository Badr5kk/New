import React from 'react';

interface ScoreBadgeProps {
  score: number;
}

const ScoreBadge: React.FC<ScoreBadgeProps> = ({ score }) => {
  const getScoreInfo = () => {
    if (score >= 80) {
      return { label: 'Hot', color: 'bg-red-500/20 border-red-500', textColor: 'text-red-300' };
    }
    if (score >= 50) {
      return { label: 'Warm', color: 'bg-yellow-500/20 border-yellow-500', textColor: 'text-yellow-300' };
    }
    return { label: 'Cool', color: 'bg-zinc-500/20 border-zinc-500', textColor: 'text-zinc-300' };
  };

  const { label, color, textColor } = getScoreInfo();

  return (
    <div className={`flex items-center gap-2 px-2 py-1 rounded-full text-xs font-bold ${color} border ${textColor}`}>
      <span>{label}</span>
      <span className="bg-black/20 rounded-full px-2">{score}</span>
    </div>
  );
};

export default ScoreBadge;