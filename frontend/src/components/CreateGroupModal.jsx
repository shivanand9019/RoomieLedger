import { useState } from 'react';
import { roomieApi } from '../api/roomieApi';

export default function CreateGroupModal({ onClose, onCreated }) {
  const [name, setName] = useState('');
  const [currency, setCurrency] = useState('INR');
  const [memberInput, setMemberInput] = useState('');
  const [members, setMembers] = useState(['', '']);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleMemberChange = (index, value) => {
    setMembers((prev) => prev.map((m, i) => (i === index ? value : m)));
  };

  const handleAddField = () => {
    setMembers((prev) => [...prev, '']);
  };

  const handleQuickAdd = () => {
    const trimmed = memberInput.trim();
    if (!trimmed) return;
    setMembers((prev) => [...prev.filter((m) => m.trim() !== ''), trimmed]);
    setMemberInput('');
  };

  const handleRemoveField = (index) => {
    if (members.length <= 2) return;
    setMembers((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const cleanedMembers = members.map((m) => m.trim()).filter(Boolean);
    if (cleanedMembers.length < 2) {
      setError('Please enter at least 2 roommates.');
      return;
    }

    try {
      setSubmitting(true);
      const created = await roomieApi.createGroup({
        name: name.trim(),
        currency,
        members: cleanedMembers,
      });
      onCreated(created);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Create New Room</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="stack-md">
          {error && <div className="alert-error">{error}</div>}

          <div className="form-row">
            <label>
              Room / Group Name
              <input
                type="text"
                placeholder="e.g. Hostel Room 304"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </label>

            <label className="currency-select">
              Currency
              <select value={currency} onChange={(e) => setCurrency(e.target.value)}>
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
              </select>
            </label>
          </div>

          <div>
            <div className="label-row">
              <span>Roommates (min 2)</span>
              <button type="button" className="link-btn" onClick={handleAddField}>
                + Add another
              </button>
            </div>

            <div className="stack-xs">
              {members.map((member, index) => (
                <div key={index} className="inline-row">
                  <input
                    type="text"
                    placeholder={`Roommate ${index + 1} name`}
                    value={member}
                    onChange={(e) => handleMemberChange(index, e.target.value)}
                    required={index < 2}
                  />
                  {members.length > 2 && (
                    <button
                      type="button"
                      className="btn-ghost btn-sm"
                      onClick={() => handleRemoveField(index)}
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {memberInput && (
            <button type="button" className="btn-ghost btn-sm" onClick={handleQuickAdd}>
              Add {memberInput}
            </button>
          )}

          <div className="modal-actions">
            <button type="button" className="btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? 'Creating...' : 'Create Room'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
