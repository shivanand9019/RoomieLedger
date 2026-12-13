import { formatMoney } from '../utils/currency';

export default function BalancesPanel({ summary, onSettleClick }) {
  if (!summary) return null;

  const { currency, members, transfers, categoryBreakdown, totalSpentInPaise } = summary;

  return (
    <div className="stack-md">
      {/* Suggested Simplified Transfers */}
      <section className="card stack-sm">
        <div className="card-header">
          <h3>Who Pays Whom</h3>
          <span className="badge badge-neutral">
            {transfers.length === 0 ? 'All settled' : `${transfers.length} transfer(s)`}
          </span>
        </div>

        {transfers.length === 0 ? (
          <p className="empty-inline">Everyone in this room is settled up.</p>
        ) : (
          <div className="stack-xs">
            {transfers.map((t) => (
              <div
                key={`${t.fromMemberId}-${t.toMemberId}`}
                className="transfer-row"
              >
                <div>
                  <span className="member-strong">{t.fromName}</span>
                  <span className="muted"> pays </span>
                  <span className="member-strong">{t.toName}</span>
                  <div className="transfer-amount">
                    {formatMoney(t.amountInPaise, currency)}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-success btn-sm"
                  onClick={() => onSettleClick(t)}
                >
                  Settle Up
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Net Balance per Roommate */}
      <section className="card stack-sm">
        <h3>Net Balances</h3>
        <div className="stack-xs">
          {members.map((m) => {
            const status =
              m.netInPaise > 0 ? 'positive' : m.netInPaise < 0 ? 'negative' : 'zero';
            const label =
              m.netInPaise > 0
                ? `gets back ${formatMoney(m.netInPaise, currency)}`
                : m.netInPaise < 0
                ? `owes ${formatMoney(Math.abs(m.netInPaise), currency)}`
                : 'settled';

            return (
              <div key={m.memberId} className="balance-row">
                <div>
                  <div className="member-strong">{m.name}</div>
                  <div className="tiny-muted">
                    Paid {formatMoney(m.paidInPaise, currency)} · Share{' '}
                    {formatMoney(m.owedInPaise, currency)}
                  </div>
                </div>
                <span className={`net-pill ${status}`}>{label}</span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Category Spending Breakdown (MongoDB Aggregation) */}
      <section className="card stack-sm">
        <h3>Spending by Category</h3>
        {categoryBreakdown.length === 0 ? (
          <p className="empty-inline">No expenses recorded yet.</p>
        ) : (
          <div className="stack-xs">
            {categoryBreakdown.map((item) => {
              const pct =
                totalSpentInPaise > 0
                  ? Math.round((item.totalInPaise / totalSpentInPaise) * 100)
                  : 0;
              return (
                <div key={item.category} className="cat-row">
                  <div className="label-row">
                    <span>
                      {item.category} <span className="tiny-muted">({item.count})</span>
                    </span>
                    <strong>{formatMoney(item.totalInPaise, currency)}</strong>
                  </div>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
