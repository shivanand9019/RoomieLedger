import { useState } from 'react';
import { roomieApi } from '../api/roomieApi';
import { getCurrencySymbol, toPaise } from '../utils/currency';

export default function SettleModal({ group, transfer, onClose, onSettled }) {
  const [amountInput, setAmountInput] = useState(
    ((transfer.amountInPaise || 0) / 100).toFixed(2)
  );
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const symbol = getCurrencySymbol(group.currency);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const amountInPaise = toPaise(amountInput);

    if (amountInPaise <= 0) {
      setError('Settlement amount must be greater than 0.');
      return;
    }

    try {
      setSubmitting(true);
      await roomieApi.createSettlement(group._id, {
        fromMemberId: transfer.fromMemberId,
        toMemberId: transfer.toMemberId,
        amountInPaise,
        note: note.trim(),
      });
      onSettled();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card modal-sm" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Record Settlement</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="stack-md">
          {error && <div className="alert-error">{error}</div>}

          <div className="settle-banner">
            <strong>{transfer.fromName}</strong> → <strong>{transfer.toName}</strong>
          </div>

          <label>
            Amount ({symbol})
            <input
              type="number"
              min="0.01"
              step="0.01"
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              required
            />
          </label>

          <label>
            Note (optional)
            <input
              type="text"
              placeholder="e.g. Paid via UPI"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={140}
            />
          </label>

          <div className="modal-actions">
            <button type="button" className="btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-success" disabled={submitting}>
              {submitting ? 'Recording...' : 'Confirm Payment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
