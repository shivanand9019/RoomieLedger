import { formatDate, formatMoney } from '../utils/currency';

export default function SettlementList({ settlements, membersById, currency }) {
  if (settlements.length === 0) {
    return (
      <div className="empty-box">
        No settlements recorded yet. Use <strong>Settle Up</strong> under Who Pays Whom when a
        roommate pays someone back.
      </div>
    );
  }

  return (
    <div className="stack-xs">
      {settlements.map((s) => {
        const fromName = membersById.get(String(s.fromMemberId)) || 'Unknown';
        const toName = membersById.get(String(s.toMemberId)) || 'Unknown';
        return (
          <div key={s._id} className="item-card">
            <div>
              <div className="item-title-row">
                <strong>{fromName}</strong>
                <span className="muted">paid</span>
                <strong>{toName}</strong>
              </div>
              <p className="tiny-muted">
                {formatDate(s.settledAt)}
                {s.note ? ` · "${s.note}"` : ''}
              </p>
            </div>
            <strong className="item-amount settle-amount">
              {formatMoney(s.amountInPaise, currency)}
            </strong>
          </div>
        );
      })}
    </div>
  );
}
