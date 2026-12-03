import React, { useState, useEffect } from 'react';
import { 
  DollarSign, TrendingUp, CreditCard, ArrowUpRight, 
  ArrowDownLeft, Clock, CheckCircle2, Check, Download, Building2, AlertCircle,
  Truck, MapPin, Calendar, RefreshCw
} from 'lucide-react';
import { Modal, Button, Input } from '../../components/ui';
import { driverService } from '../../services/driverService';

export default function EarningsWallet() {
  const [wallet, setWallet] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [completedTrips, setCompletedTrips] = useState([]);
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawMethod, setWithdrawMethod] = useState('FNB Account');
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [withdrawState, setWithdrawState] = useState('idle'); // idle, processing, success
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all'); // all, trips, withdrawals
  
  // Bank Details State
  const [bankDetailsOpen, setBankDetailsOpen] = useState(false);
  const [bankDetails, setBankDetails] = useState({
    bankName: 'First National Bank (FNB)',
    accountHolder: 'Sipho Zuma',
    accountNumber: '6284 9812 345',
    branchCode: '250655'
  });

  useEffect(() => {
    fetchWallet();
  }, []);

  const fetchWallet = async () => {
    try {
      setLoading(true);
      const [walletRes, historyRes] = await Promise.all([
        driverService.getWallet(),
        driverService.getDriverHistory().catch(() => ({ success: false, data: [] }))
      ]);

      if (walletRes?.success) {
        setWallet(walletRes.data);
        setTransactions(walletRes.data.transactions || []);
        if (walletRes.data.user) {
          setBankDetails(prev => ({
            ...prev,
            accountHolder: `${walletRes.data.user.first_name || ''} ${walletRes.data.user.last_name || ''}`.trim() || 'Driver'
          }));
        }
      }

      if (historyRes?.success && Array.isArray(historyRes.data)) {
        setCompletedTrips(historyRes.data);
      }
    } catch (err) {
      console.error("Failed to load wallet data", err);
    } finally {
      setLoading(false);
    }
  };

  const tripsEarningsTotal = completedTrips.reduce((sum, t) => sum + (Number(t.earnings) || 0), 0);
  const txEarningsTotal = transactions.filter(tx => tx.type === 'CREDIT').reduce((sum, tx) => sum + Number(tx.amount), 0);
  const totalEarnings = Math.max(txEarningsTotal, tripsEarningsTotal);

  const totalWithdrawals = transactions
    .filter(tx => tx.type === 'DEBIT')
    .reduce((sum, tx) => sum + Number(tx.amount), 0);

  const withdrawableBalance = Math.max(Number(wallet?.balance || 0), totalEarnings - totalWithdrawals);
  const pendingBalance = Number(wallet?.pending_balance || 0);

  const handleWithdrawSubmit = async (e) => {
    e.preventDefault();
    if (!withdrawAmount || Number(withdrawAmount) <= 0 || Number(withdrawAmount) > withdrawableBalance) {
      alert('Invalid withdrawal amount. Must be less than or equal to withdrawable balance.');
      return;
    }

    setWithdrawState('processing');

    try {
      const res = await driverService.withdrawEarnings(Number(withdrawAmount));
      if(res.success) {
        setWithdrawState('success');
        setWithdrawAmount('');
        setTimeout(() => {
          setWithdrawState('idle');
          setWithdrawOpen(false);
          fetchWallet();
        }, 2000);
      }
    } catch (err) {
      alert("Withdrawal failed: " + (err.response?.data?.message || err.message));
      setWithdrawState('idle');
    }
  };

  const handleSaveBankDetails = async (e) => {
    e.preventDefault();
    try {
      const res = await driverService.saveBankDetails(bankDetails);
      if (res.success) {
        alert('Bank details saved securely for direct payouts.');
        setBankDetailsOpen(false);
      } else {
        alert(res.message || 'Failed to save bank details');
      }
    } catch (err) {
      alert('Error saving bank details');
    }
  };

  if (loading && !wallet) {
    return (
      <div className="p-16 text-center text-slate-400 font-bold text-xs flex flex-col items-center gap-3">
        <RefreshCw className="h-6 w-6 animate-spin text-amber-500" />
        <span>Loading your wallet & trip payouts...</span>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fadeIn text-left max-w-6xl mx-auto pb-12">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <DollarSign className="w-6 h-6 text-emerald-600" /> Earnings & Driver Wallet
          </h2>
          <p className="text-xs text-slate-400 font-semibold mt-0.5">
            Real-time track your completed trip payouts and manage direct bank withdrawals.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setBankDetailsOpen(true)} className="gap-2 text-xs font-bold">
            <Building2 className="h-4 w-4 text-slate-600" /> Bank Details
          </Button>
          <Button onClick={fetchWallet} className="bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 gap-2 text-xs font-bold">
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </Button>
        </div>
      </div>

      {/* Cards stats grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        
        {/* Card 1: Withdrawable Balance */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="space-y-1">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Withdrawable Balance</span>
            <p className="text-3xl font-black text-slate-900">
              R {withdrawableBalance.toLocaleString('en-ZA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
          </div>
          <button 
            onClick={() => setWithdrawOpen(true)}
            disabled={withdrawableBalance <= 0}
            className={`mt-6 w-full py-2.5 font-black rounded-xl text-xs transition-all shadow-md cursor-pointer ${
              withdrawableBalance > 0 
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-500/20' 
                : 'bg-slate-100 text-slate-400 cursor-not-allowed'
            }`}
          >
            Withdraw Funds
          </button>
        </div>

        {/* Card 2: Total Earnings */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Total Lifetime Earnings</span>
              <p className="text-3xl font-black text-emerald-600">
                R {totalEarnings.toLocaleString('en-ZA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>
            <div className="bg-emerald-50 p-2.5 rounded-xl text-emerald-600 shrink-0">
              <TrendingUp className="h-5 w-5" />
            </div>
          </div>
          <p className="text-[10px] text-slate-400 font-semibold mt-4">
            Earned from {completedTrips.length} completed freight deliveries.
          </p>
        </div>

        {/* Card 3: Total Withdrawals */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Total Withdrawn</span>
              <p className="text-3xl font-black text-slate-800">
                R {totalWithdrawals.toLocaleString('en-ZA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>
            <div className="bg-slate-100 p-2.5 rounded-xl text-slate-600 shrink-0">
              <CreditCard className="h-5 w-5" />
            </div>
          </div>
          <p className="text-[10px] text-slate-400 font-semibold mt-4">Transferred payouts to verified bank.</p>
        </div>

        {/* Card 4: Completed Trips */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Completed Deliveries</span>
              <p className="text-3xl font-black text-blue-600">{completedTrips.length} Trips</p>
            </div>
            <div className="bg-blue-50 p-2.5 rounded-xl text-blue-600 shrink-0">
              <Truck className="h-5 w-5" />
            </div>
          </div>
          <p className="text-[10px] text-slate-400 font-semibold mt-4">All successfully delivered loads.</p>
        </div>

      </div>

      {/* Trip Payouts and Transactions Section */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-black text-slate-900">Earnings & Payout Ledger</h3>
            <p className="text-xs text-slate-400 font-semibold mt-0.5">
              Verified payouts for each completed trip credited to your account.
            </p>
          </div>
        </div>

        {/* Trip Payout Rows */}
        <div className="divide-y divide-slate-100">
          {completedTrips.length === 0 && transactions.length === 0 ? (
            <div className="py-12 text-center text-slate-400 font-semibold text-xs space-y-2">
              <DollarSign className="w-8 h-8 text-slate-300 mx-auto" />
              <p>No trip earnings or payouts recorded yet.</p>
            </div>
          ) : (
            completedTrips.map((trip) => (
              <div key={trip.id} className="py-4.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 first:pt-0">
                <div className="flex items-start gap-3.5 text-left">
                  <div className="p-2.5 rounded-2xl bg-emerald-50 text-emerald-600 shrink-0 mt-0.5">
                    <ArrowDownLeft className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-slate-500">{trip.trackingNumber}</span>
                      <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 text-[9px] font-black uppercase rounded-full border border-emerald-200">
                        Settled / Credited
                      </span>
                    </div>
                    <h4 className="text-sm font-black text-slate-900 mt-0.5">{trip.cargoName}</h4>
                    <p className="text-xs text-slate-500 font-medium">
                      {trip.distanceKm} km · {trip.weightDisplay || 'Standard load'} · {trip.completedAt ? new Date(trip.completedAt).toLocaleDateString() : 'Recent'}
                    </p>
                  </div>
                </div>

                <div className="text-left sm:text-right shrink-0">
                  <span className="text-base font-black text-emerald-600">
                    +R {Number(trip.earnings).toLocaleString('en-ZA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                  <span className="block text-[10px] text-slate-400 font-bold uppercase mt-0.5">
                    Driver Trip Share (Paid)
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Withdrawal Modal */}
      <Modal isOpen={withdrawOpen} onClose={() => setWithdrawOpen(false)} title="Withdraw Earnings">
        <form onSubmit={handleWithdrawSubmit} className="space-y-5 text-left">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Available Balance</label>
            <div className="p-3.5 bg-emerald-50/50 border border-emerald-100 rounded-xl text-emerald-700 font-mono font-black text-lg">
              R {withdrawableBalance.toFixed(2)}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Withdrawal Amount (ZAR)</label>
            <Input 
              type="number" 
              placeholder="e.g. 500" 
              value={withdrawAmount}
              onChange={(e) => setWithdrawAmount(e.target.value)}
              min="1"
              max={withdrawableBalance}
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Payout Method</label>
            <select 
              value={withdrawMethod}
              onChange={(e) => setWithdrawMethod(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-700 focus:outline-none"
            >
              <option value="FNB Account">{bankDetails.bankName} (Ending {bankDetails.accountNumber.slice(-4)})</option>
              <option value="Standard Bank Instant">Standard Bank Instant EFT</option>
            </select>
          </div>

          <div className="pt-2">
            <Button 
              type="submit" 
              disabled={withdrawState === 'processing' || withdrawableBalance <= 0}
              className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 text-xs"
            >
              {withdrawState === 'processing' ? 'Processing Transfer...' : withdrawState === 'success' ? 'Withdrawal Submitted!' : 'Confirm Bank Withdrawal'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Bank Details Modal */}
      <Modal isOpen={bankDetailsOpen} onClose={() => setBankDetailsOpen(false)} title="Banking Details for Direct Payouts">
        <form onSubmit={handleSaveBankDetails} className="space-y-4 text-left">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Bank Name</label>
            <Input 
              value={bankDetails.bankName} 
              onChange={e => setBankDetails({...bankDetails, bankName: e.target.value})}
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Account Holder Name</label>
            <Input 
              value={bankDetails.accountHolder} 
              onChange={e => setBankDetails({...bankDetails, accountHolder: e.target.value})}
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Account Number</label>
            <Input 
              value={bankDetails.accountNumber} 
              onChange={e => setBankDetails({...bankDetails, accountNumber: e.target.value})}
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Branch Code</label>
            <Input 
              value={bankDetails.branchCode} 
              onChange={e => setBankDetails({...bankDetails, branchCode: e.target.value})}
              required
            />
          </div>
          <div className="pt-2">
            <Button type="submit" className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-2.5 text-xs">
              Save Banking Details
            </Button>
          </div>
        </form>
      </Modal>

    </div>
  );
}
