import { useState } from 'react';
import { roomieApi } from '../api/roomieApi';
import { formatMoney, getCurrencySymbol, toPaise } from '../utils/currency';

const CATEGORIES = ['Food', 'Utilities', 'Rent', 'Supplies', 'Other'];

export default function ExpenseForm({ group, onExpenseCreated, onCancel }) {
  const members = group.members || [];
  const symbol = getCurrencySymbol(group.currency);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Food');
  const [amountInput, setAmountInput] = useState('');
  const [paidBy, setPaidBy] = useState(members[0]?._id || '');
  const [splitType, setSplitType] = useState('EQUAL');
  const [excludedIds, setExcludedIds] = useState([]);
  const [exactShares, setExactShares] = useState({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const effectivePaidBy = members.some((m) => m._id === paidBy)
    ? paidBy
    : members[0]?._id || '';

  const selectedIds = members
    .map((m) => m._id)
    .filter((id) => !excludedIds.includes(id));

  const totalInPaise = toPaise(amountInput);

  const exactAllocatedPaise = members.reduce(
    (sum, m) => sum + toPaise(exactShares[m._id] || 0),
    0
  );
  const exactRemainingPaise = totalInPaise - exactAllocatedPaise;

  const isExactMismatch =
    splitType === 'EXACT' && (totalInPaise <= 0 || exactRemainingPaise !== 0);

  const toggleParticipant = (memberId) => {
    setExcludedIds((prev) =>
      prev.includes(memberId)
        ? prev.filter((id) => id !== memberId)
        : [...prev, memberId]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (totalInPaise <= 0) {
      setError('Enter an expense amount greater than 0.');
      return;
    }

    if (splitType === 'EQUAL' && selectedIds.length === 0) {
      setError('Select at least one roommate to split equally.');
      return;
    }

    const payload = {
      title: title.trim(),
      category,
      amountInPaise: totalInPaise,
      paidBy: effectivePaidBy,
      splitType,
    };

    if (splitType === 'EQUAL') {
      payload.participantIds = selectedIds;
    } else {
      payload.splits = members
        .map((m) => ({
          memberId: m._id,
          shareInPaise: toPaise(exactShares[m._id] || 0),
        }))
        .filter((s) => s.shareInPaise > 0);
    }

    try {
      setSubmitting(true);
      await roomieApi.createExpense(group._id, payload);
      setTitle('');
      setAmountInput('');
      setExactShares({});
      setExcludedIds([]);
      onExpenseCreated();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="card stack-md" onSubmit={handleSubmit}>
      <div className="card-header">
        <h3>Log New Expense</h3>
        {onCancel && (
          <button type="button" className="btn-ghost btn-sm" onClick={onCancel}>
            Close
          </button>
        )}
      </div>

      {error && <div className="alert-error">{error}</div>}

      <div className="grid-2">
        <label>
          Description
          <input
            type="text"
            placeholder="e.g. Monthly Wi-Fi Bill"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
        </label>

        <label>
          Amount ({symbol})
          <input
            type="number"
            min="0.01"
            step="0.01"
            placeholder="0.00"
            value={amountInput}
            onChange={(e) => setAmountInput(e.target.value)}
            required
          />
        </label>

        <label>
          Category
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </label>

        <label>
          Paid By
          <select
            value={effectivePaidBy}
            onChange={(e) => setPaidBy(e.target.value)}
            required
          >
            {members.map((m) => (
              <option key={m._id} value={m._id}>
                {m.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div>
        <div className="label-row">
          <span>Split Method</span>
          <div className="segmented">
            <button
              type="button"
              className={splitType === 'EQUAL' ? 'active' : ''}
              onClick={() => setSplitType('EQUAL')}
            >
              Equal Split
            </button>
            <button
              type="button"
              className={splitType === 'EXACT' ? 'active' : ''}
              onClick={() => setSplitType('EXACT')}
            >
              Exact Amounts
            </button>
          </div>
        </div>

        {splitType === 'EQUAL' ? (
          <div className="split-box">
            <div className="chip-grid">
              {members.map((m) => {
                const checked = selectedIds.includes(m._id);
                return (
                  <label key={m._id} className={`check-chip ${checked ? 'checked' : ''}`}>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleParticipant(m._id)}
                    />
                    <span>{m.name}</span>
                  </label>
                );
              })}
            </div>
            {totalInPaise > 0 && selectedIds.length > 0 && (
              <p className="hint-text">
                Approx.{' '}
                <strong>
                  {formatMoney(Math.round(totalInPaise / selectedIds.length), group.currency)}
                </strong>{' '}
                per person ({selectedIds.length} selected)
              </p>
            )}
          </div>
        ) : (
          <div className="split-box stack-xs">
            {members.map((m) => (
              <div key={m._id} className="exact-row">
                <span>{m.name}</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  value={exactShares[m._id] ?? ''}
                  onChange={(e) =>
                    setExactShares((prev) => ({ ...prev, [m._id]: e.target.value }))
                  }
                />
              </div>
            ))}
            <div
              className={`remaining-bar ${
                exactRemainingPaise === 0 && totalInPaise > 0 ? 'ok' : 'warn'
              }`}
            >
              <span>Remaining to allocate:</span>
              <strong>{formatMoney(exactRemainingPaise, group.currency)}</strong>
            </div>
          </div>
        )}
      </div>

      <div className="modal-actions">
        <button
          type="submit"
          className="btn-primary"
          disabled={submitting || isExactMismatch}
        >
          {submitting ? 'Saving...' : 'Save Expense'}
        </button>
      </div>
    </form>
  );
}
