import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useApp } from '../context/appState';
import { restaurantInfo } from '../data/initialData';
import '../pages/AdminPage.css';

export default function AdminGuard({ children }) {
  const { adminAuthenticated, setAdminAuth } = useApp();
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState('');

  if (adminAuthenticated) {
    return children;
  }

  const handlePinSubmit = (e) => {
    e.preventDefault();
    if (pin === restaurantInfo.adminPin) {
      setAdminAuth(true);
      setPin('');
      setPinError('');
    } else {
      setPinError('Incorrect PIN. Please try again.');
      setPin('');
    }
  };

  return (
    <div className="page admin-lock-page">
      <div className="admin-lock-card glass-card animate-scale-in">
        <div className="admin-lock-icon">
          <ShieldCheck size={32} />
        </div>
        <h2>Admin Access</h2>
        <p className="text-muted">Enter your admin PIN to access the management panel.</p>
        <form className="admin-pin-form" onSubmit={handlePinSubmit}>
          <input
            type="password"
            className="form-input admin-pin-input"
            placeholder="Enter PIN"
            value={pin}
            maxLength={6}
            onChange={(e) => setPin(e.target.value)}
            autoFocus
          />
          {pinError && <span className="form-error">{pinError}</span>}
          <button type="submit" className="btn btn-primary w-full">
            Access Dashboard
          </button>
        </form>
        <p className="admin-pin-hint">Default PIN: <code>1234</code></p>
      </div>
    </div>
  );
}
