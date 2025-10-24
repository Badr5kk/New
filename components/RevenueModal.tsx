import React, { useState, useEffect } from 'react';
import type { Client } from '../types';

interface RevenueModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (amount: number) => void;
  client: Client | null;
}

const RevenueModal: React.FC<RevenueModalProps> = ({ isOpen, onClose, onConfirm, client }) => {
  const [amount, setAmount] = useState('');

  useEffect(() => {
    if (!isOpen) {
      setAmount('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleConfirm = () => {
    const numericAmount = parseFloat(amount);
    if (!isNaN(numericAmount) && numericAmount > 0) {
      onConfirm(numericAmount);
    }
  };

  return (
    <div 
        className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50 p-4"
        onClick={onClose}
    >
      <div 
        className="bg-zinc-900 rounded-lg shadow-2xl w-full max-w-md border border-zinc-800 transform transition-all duration-300 ease-out scale-95 opacity-0 animate-fade-in-scale"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 border-b border-zinc-800 flex justify-between items-center">
          <div>
            <h2 className="text-xl font-bold text-yellow-400">Log Revenue</h2>
            <p className="text-sm text-zinc-400">For: {client?.companyName || '...'}</p>
          </div>
          <button onClick={onClose} className="text-zinc-400 hover:text-white text-3xl leading-none">&times;</button>
        </div>

        <div className="p-6 space-y-4">
            <label htmlFor="revenueAmount" className="text-sm font-semibold text-yellow-400 block">Contract Value</label>
             <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-400">$</span>
                <input
                    type="number"
                    id="revenueAmount"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="e.g., 5000"
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-md p-3 pl-7 text-white focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 transition"
                    autoFocus
                />
            </div>
        </div>
        
        <div className="p-4 bg-zinc-900/50 border-t border-zinc-800 flex justify-end gap-3">
            <button 
                onClick={onClose}
                className="bg-zinc-700 hover:bg-zinc-600 text-white font-bold py-2 px-6 rounded-md transition-colors"
            >
                Cancel
            </button>
            <button 
                onClick={handleConfirm}
                disabled={!amount || parseFloat(amount) <= 0}
                className="bg-yellow-500 hover:bg-yellow-600 text-black font-bold py-2 px-6 rounded-md transition-all duration-300 disabled:bg-zinc-600 disabled:cursor-not-allowed"
            >
                Confirm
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

export default RevenueModal;
