import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { rentalAPI, propertyAPI } from '../services/api';
import ScoreBadge from '../components/ScoreBadge';
import Modal from '../components/Modal';
import Button from '../components/Button';
import toast from 'react-hot-toast';
import { payRentOnChain, deployRentalContract, terminateContractOnChain } from '../services/blockchain';
import { CheckCircle, XCircle, CreditCard, Zap, RefreshCw, FileText, Download } from 'lucide-react';

function ApproveModal({ rental, onClose, onSuccess }) {
  const [deploying, setDeploying] = useState(false);
  const [contractAddr, setContractAddr] = useState('');
  const [tenantWallet, setTenantWallet] = useState('');
  const [approving, setApproving] = useState(false);

  const handleDeploy = async () => {
    if (!tenantWallet) return toast.error('Enter a valid tenant address');
    setDeploying(true);
    try {
      const { contractAddress } = await deployRentalContract(tenantWallet, (rental.rent / 1000).toFixed(4), rental.duration_months);
      setContractAddr(contractAddress);
      toast.success('Contract deployed!');
    } catch { toast.error('Deployment failed'); } 
    finally { setDeploying(false); }
  };

  const handleApprove = async (approve) => {
    setApproving(true);
    try {
      await rentalAPI.approve({ rental_id: rental.id, approve, contract_address: contractAddr || null });
      toast.success(approve ? 'Approved!' : 'Rejected');
      onSuccess();
      onClose();
    } catch { toast.error('Action failed'); } 
    finally { setApproving(false); }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
        <ScoreBadge score={rental.ai_score} recommendation={rental.ai_recommendation} size="md" />
        <div className="text-sm">
          <p className="text-slate-500">Income: <span className="font-bold text-slate-900">${rental.income}/mo</span></p>
          <p className="text-slate-500">Duration: <span className="font-bold text-slate-900">{rental.duration_months} mo</span></p>
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-sm font-bold text-slate-900">Optional: Deploy Smart Contract</p>
        <input type="text" placeholder="Tenant wallet (0x...)" value={tenantWallet} onChange={e => setTenantWallet(e.target.value)} className="input-field font-mono" />
        {contractAddr ? (
          <div className="p-3 bg-emerald-50 text-emerald-700 rounded-xl text-xs font-mono">Contract: {contractAddr}</div>
        ) : (
          <Button variant="secondary" onClick={handleDeploy} loading={deploying} icon={Zap} className="w-full">Deploy via MetaMask</Button>
        )}
      </div>

      <div className="flex gap-3 pt-2 border-t border-light-600">
        <Button variant="danger" onClick={() => handleApprove(false)} disabled={approving} icon={XCircle} className="flex-1">Reject</Button>
        <Button variant="primary" onClick={() => handleApprove(true)} loading={approving} icon={CheckCircle} className="flex-1">Approve</Button>
      </div>
    </div>
  );
}

function PayRentModal({ rental, onClose, onSuccess }) {
  const [paying, setPaying] = useState(false);
  const [method, setMethod] = useState('crypto'); // crypto, card, upi, netbanking
  const [paymentDetails, setPaymentDetails] = useState({
    cardNumber: '', expDate: '', cvc: '', cardName: '',
    upiId: '', bank: ''
  });
  
  const handleCryptoPay = async () => {
    setPaying(true);
    try {
      const txHash = await payRentOnChain(rental.contract_address, (rental.rent / 1000).toFixed(4));
      await rentalAPI.payRent({ rental_id: rental.id, tx_hash: txHash });
      toast.success('Rent paid successfully on-chain!');
      onSuccess();
      onClose();
    } catch (err) { 
      toast.error(err.message || 'Payment failed'); 
    } 
    finally { setPaying(false); }
  };

  const handleFiatPay = async (e) => {
    e.preventDefault();
    setPaying(true);
    // Simulate Fiat Payment Gateway processing time
    await new Promise(resolve => setTimeout(resolve, 2000));
    try {
      const mockTxHash = `fiat_${method}_${Math.random().toString(36).substr(2, 9)}`;
      await rentalAPI.payRent({ rental_id: rental.id, tx_hash: mockTxHash });
      toast.success(`Rent paid successfully via ${method.toUpperCase()}!`);
      onSuccess();
      onClose();
    } catch (err) {
      toast.error('Payment failed. Please try again.');
    } finally {
      setPaying(false);
    }
  };

  const renderCrypto = () => (
    <div className="space-y-4 animate-fade-in p-4 bg-slate-50 rounded-xl border border-slate-100">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-full bg-primary-100 text-primary-600 flex items-center justify-center">
          <Zap size={20} />
        </div>
        <div>
          <p className="font-bold text-slate-900">Web3 Payment</p>
          <p className="text-xs text-slate-500">Secure, trustless transaction</p>
        </div>
      </div>
      {rental.contract_address && (
        <div className="p-3 bg-white border border-primary-200 rounded-lg shadow-sm">
          <p className="text-xs font-semibold text-slate-500 mb-1">Contract Address</p>
          <p className="text-xs font-mono text-primary-600 break-all">{rental.contract_address}</p>
        </div>
      )}
      <Button variant="primary" onClick={handleCryptoPay} loading={paying} icon={Zap} className="w-full h-12 shadow-md hover:shadow-lg transition-shadow">
        Pay {(rental.rent / 1000).toFixed(4)} ETH via MetaMask
      </Button>
    </div>
  );

  const renderCard = () => (
    <form onSubmit={handleFiatPay} className="space-y-4 animate-fade-in p-4 bg-slate-50 rounded-xl border border-slate-100">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center">
          <CreditCard size={20} />
        </div>
        <div>
          <p className="font-bold text-slate-900">Credit / Debit Card</p>
          <p className="text-xs text-slate-500">Processed securely via Stripe</p>
        </div>
      </div>
      
      <div className="space-y-3">
        <div>
          <label className="text-xs font-semibold text-slate-600 mb-1 block">Name on Card</label>
          <input required type="text" placeholder="John Doe" className="input-field bg-white border-slate-200" value={paymentDetails.cardName} onChange={e => setPaymentDetails({...paymentDetails, cardName: e.target.value})} />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-600 mb-1 block">Card Number</label>
          <div className="relative">
            <input required type="text" placeholder="0000 0000 0000 0000" maxLength="19" className="input-field bg-white border-slate-200 pl-10" value={paymentDetails.cardNumber} onChange={e => setPaymentDetails({...paymentDetails, cardNumber: e.target.value.replace(/\W/gi, '').replace(/(.{4})/g, '$1 ')} )} />
            <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-slate-600 mb-1 block">Expiry</label>
            <input required type="text" placeholder="MM/YY" maxLength="5" className="input-field bg-white border-slate-200" value={paymentDetails.expDate} onChange={e => setPaymentDetails({...paymentDetails, expDate: e.target.value})} />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 mb-1 block">CVC</label>
            <input required type="password" placeholder="***" maxLength="4" className="input-field bg-white border-slate-200" value={paymentDetails.cvc} onChange={e => setPaymentDetails({...paymentDetails, cvc: e.target.value})} />
          </div>
        </div>
      </div>
      
      <Button type="submit" variant="success" loading={paying} className="w-full h-12 shadow-md hover:shadow-lg transition-shadow">
        Securely Pay ${rental.rent}
      </Button>
    </form>
  );

  const renderUPI = () => (
    <form onSubmit={handleFiatPay} className="space-y-4 animate-fade-in p-4 bg-slate-50 rounded-xl border border-slate-100">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
          <Zap size={20} />
        </div>
        <div>
          <p className="font-bold text-slate-900">UPI Payment</p>
          <p className="text-xs text-slate-500">Instant transfer via any UPI app</p>
        </div>
      </div>

      <div className="p-6 border-2 border-dashed border-slate-200 rounded-xl text-center bg-white mb-4">
        <div className="w-32 h-32 mx-auto bg-slate-100 rounded-lg mb-3 flex items-center justify-center border border-slate-200">
          <span className="text-xs text-slate-400 font-mono">QR CODE<br/>PLACEHOLDER</span>
        </div>
        <p className="text-xs text-slate-500">Scan QR using GPay, PhonePe, Paytm</p>
      </div>

      <div className="flex items-center gap-3 mb-2">
        <div className="h-px bg-slate-200 flex-1"></div>
        <span className="text-xs font-bold text-slate-400">OR</span>
        <div className="h-px bg-slate-200 flex-1"></div>
      </div>

      <div>
        <label className="text-xs font-semibold text-slate-600 mb-1 block">Enter UPI ID</label>
        <input required type="text" placeholder="username@upi" className="input-field bg-white border-slate-200" value={paymentDetails.upiId} onChange={e => setPaymentDetails({...paymentDetails, upiId: e.target.value})} />
      </div>
      <Button type="submit" variant="success" loading={paying} className="w-full h-12 shadow-md hover:shadow-lg transition-shadow">
        Verify & Pay ${rental.rent}
      </Button>
    </form>
  );

  const renderNetBanking = () => (
    <form onSubmit={handleFiatPay} className="space-y-4 animate-fade-in p-4 bg-slate-50 rounded-xl border border-slate-100">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center">
          <CheckCircle size={20} />
        </div>
        <div>
          <p className="font-bold text-slate-900">NetBanking</p>
          <p className="text-xs text-slate-500">Redirects to your bank's portal</p>
        </div>
      </div>

      <div>
        <label className="text-xs font-semibold text-slate-600 mb-2 block">Select your Bank</label>
        <div className="grid grid-cols-2 gap-2 mb-4">
          {['SBI', 'HDFC', 'ICICI', 'Axis'].map(b => (
            <div 
              key={b}
              onClick={() => setPaymentDetails({...paymentDetails, bank: b})}
              className={`p-3 border rounded-lg text-center cursor-pointer transition-colors ${paymentDetails.bank === b ? 'border-primary-500 bg-primary-50 text-primary-700 font-bold' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'}`}
            >
              {b} Bank
            </div>
          ))}
        </div>
        <select 
          className="input-field bg-white border-slate-200" 
          required={!paymentDetails.bank}
          value={paymentDetails.bank}
          onChange={e => setPaymentDetails({...paymentDetails, bank: e.target.value})}
        >
          <option value="">Or choose another bank...</option>
          <option value="Kotak">Kotak Mahindra Bank</option>
          <option value="PNB">Punjab National Bank</option>
          <option value="BOB">Bank of Baroda</option>
          <option value="Union">Union Bank</option>
        </select>
      </div>
      <Button type="submit" variant="success" loading={paying} className="w-full h-12 shadow-md hover:shadow-lg transition-shadow">
        Proceed to NetBanking
      </Button>
    </form>
  );

  const handleGenerateInvoice = () => generateInvoice(rental);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center p-5 bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl shadow-inner text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/3"></div>
        <div className="relative z-10">
          <p className="text-xs font-semibold text-slate-300 mb-1">Total Amount Due</p>
          <p className="text-3xl font-extrabold tracking-tight">${rental.rent}</p>
        </div>
        <div className="text-right relative z-10 flex flex-col items-end">
          <button 
            onClick={handleGenerateInvoice}
            className="flex items-center gap-1.5 text-xs bg-white/10 hover:bg-white/20 transition-colors px-3 py-1.5 rounded-lg border border-white/20 mb-2 font-medium"
          >
            <Download size={14} /> Invoice
          </button>
          <p className="text-xs text-slate-300">Property #{rental.property_id}</p>
        </div>
      </div>

      <div className="flex bg-slate-100 p-1.5 rounded-xl">
        {['crypto', 'card', 'upi', 'netbanking'].map(m => (
          <button 
            key={m}
            onClick={() => setMethod(m)} 
            className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all duration-200 capitalize ${method === m ? 'bg-white text-slate-900 shadow-sm scale-100' : 'text-slate-500 hover:text-slate-700 scale-95'}`}
          >
            {m}
          </button>
        ))}
      </div>

      <div className="min-h-[250px]">
        {method === 'crypto' && renderCrypto()}
        {method === 'card' && renderCard()}
        {method === 'upi' && renderUPI()}
        {method === 'netbanking' && renderNetBanking()}
      </div>
    </div>
  );
}

export const generateInvoice = (rental) => {
  const invoiceHTML = `
    <html>
      <head>
        <title>Invoice - Property #${rental.property_id}</title>
        <style>
          body { font-family: 'Inter', sans-serif; padding: 40px; color: #333; }
          .header { border-bottom: 2px solid #eee; padding-bottom: 20px; margin-bottom: 30px; }
          .header h1 { margin: 0; color: #0f172a; }
          .details { margin-bottom: 40px; }
          table { w-full; border-collapse: collapse; margin-top: 20px; width: 100%; }
          th, td { padding: 12px; text-align: left; border-bottom: 1px solid #eee; }
          th { background: #f8fafc; font-weight: 600; color: #64748b; }
          .total { font-size: 24px; font-weight: bold; text-align: right; margin-top: 20px; color: #0f172a; }
          .footer { margin-top: 50px; font-size: 12px; color: #94a3b8; text-align: center; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>ResiRent Invoice</h1>
          <p>Date: ${new Date().toLocaleDateString()}</p>
        </div>
        <div class="details">
          <strong>Billed To:</strong><br>
          Tenant #${rental.tenant_id}
        </div>
        <table>
          <thead>
            <tr>
              <th>Description</th>
              <th>Duration</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Monthly Rent for Property #${rental.property_id}</td>
              <td>1 Month</td>
              <td>$${rental.rent ? rental.rent.toFixed(2) : '0.00'}</td>
            </tr>
          </tbody>
        </table>
        <div class="total">Total Due: $${rental.rent ? rental.rent.toFixed(2) : '0.00'}</div>
        <div class="footer">Thank you for using ResiRent!</div>
      </body>
    </html>
  `;
  const win = window.open('', '_blank');
  win.document.write(invoiceHTML);
  win.document.close();
  setTimeout(() => {
    win.print();
  }, 500);
};

export default function RentalRequests() {
  const { isLandlord } = useAuth();
  const [rentals, setRentals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRental, setSelectedRental] = useState(null);
  const [modalType, setModalType] = useState(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = isLandlord ? await rentalAPI.incomingRequests() : await rentalAPI.myApplications();
      setRentals(res.data);
    } finally { setLoading(false); }
  }, [isLandlord]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleTerminate = async (id) => {
    if (!window.confirm('Terminate agreement?')) return;
    try { await rentalAPI.terminate(id); toast.success('Terminated'); fetchData(); } 
    catch { toast.error('Termination failed'); }
  };

  return (
    <div className="max-w-7xl mx-auto page-enter space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="page-title">{isLandlord ? 'Rental Requests' : 'My Applications'}</h1>
        <Button variant="ghost" size="xs" icon={RefreshCw} loading={loading} onClick={fetchData}>Refresh</Button>
      </div>

      {loading ? <div className="flex justify-center py-20"><div className="spinner" /></div> : rentals.length === 0 ? (
        <div className="text-center py-20 text-slate-500">
          <FileText size={48} className="mx-auto mb-4 opacity-20" />
          <p className="text-lg font-bold text-slate-900">No rentals found</p>
        </div>
      ) : (
        <div className="space-y-4">
          {rentals.map((r, i) => (
            <div key={r.id} className={`glass-card bg-white/90 p-5 flex flex-col sm:flex-row items-start sm:items-center gap-5 animate-stagger-${(i % 4) + 1}`}>
              <ScoreBadge score={r.ai_score} recommendation={r.ai_recommendation} size="md" />
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <p className="font-bold text-slate-900">Property #{r.property_id}</p>
                  <span className={`badge badge-${r.status}`}>{r.status}</span>
                  {r.rent_paid && <span className="badge bg-emerald-50 text-emerald-600 border-emerald-200">Paid</span>}
                </div>
                <div className="text-xs text-slate-500 flex gap-3 mt-1">
                  <span>{r.duration_months}mo lease</span>
                  {r.contract_address && <span className="font-mono text-primary-600 truncate max-w-[150px]">📋 {r.contract_address}</span>}
                </div>
              </div>

              <div className="flex gap-2">
                {isLandlord && r.status === 'pending' && <Button variant="primary" size="xs" onClick={() => { setSelectedRental(r); setModalType('approve'); }}>Review</Button>}
                {isLandlord && r.status === 'active' && <Button variant="danger" size="xs" onClick={() => handleTerminate(r.id)}>Terminate</Button>}
                {!isLandlord && r.status === 'approved' && !r.rent_paid && <Button variant="success" size="xs" icon={CreditCard} onClick={() => { setSelectedRental(r); setModalType('pay'); }}>Pay Rent</Button>}
                {r.rent_paid && <Button variant="secondary" size="xs" icon={Download} onClick={() => generateInvoice(r)}>Invoice</Button>}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalType === 'approve'} onClose={() => { setSelectedRental(null); setModalType(null); }} title="Review Application">
        {selectedRental && <ApproveModal rental={selectedRental} onClose={() => { setSelectedRental(null); setModalType(null); }} onSuccess={fetchData} />}
      </Modal>

      <Modal open={modalType === 'pay'} onClose={() => { setSelectedRental(null); setModalType(null); }} title="Pay Monthly Rent">
        {selectedRental && <PayRentModal rental={selectedRental} onClose={() => { setSelectedRental(null); setModalType(null); }} onSuccess={fetchData} />}
      </Modal>
    </div>
  );
}
