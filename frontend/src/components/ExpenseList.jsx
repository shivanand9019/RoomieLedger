import { formatDate, formatMoney } from '../utils/currency';

const CATEGORIES = ['', 'Food', 'Utilities', 'Rent', 'Supplies', 'Other'];

export default function ExpenseList({
  expenses,
  membersById,
  currency,
  categoryFilter,
  searchQuery,
  onCategoryChange,
  onSearchChange,
  onDeleteExpense,
}) {
  return (
    <div className="stack-md">
      <div className="filter-bar">
        <input
          type="search"
          placeholder="Search expenses (e.g. Wi-Fi, groceries)..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
        />
        <select
          value={categoryFilter}
          onChange={(e) => onCategoryChange(e.target.value)}
          aria-label="Filter by category"
        >
          {CATEGORIES.map((cat) => (
            <option key={cat || 'all'} value={cat}>
              {cat || 'All Categories'}
            </option>
          ))}
        </select>
      </div>

      {expenses.length === 0 ? (
        <div className="empty-box">
          No expenses match your filter yet. Click <strong>+ Log Expense</strong> to add one.
        </div>
      ) : (
        <div className="stack-xs">
          {expenses.map((exp) => {
            const payerName = membersById.get(String(exp.paidBy)) || 'Unknown';
            return (
              <article key={exp._id} className="item-card">
                <div className="item-main">
                  <div className="item-title-row">
                    <h4>{exp.title}</h4>
                    <span className="badge">{exp.category}</span>
                    <span className="badge badge-neutral">{exp.splitType}</span>
                  </div>
                  <p className="tiny-muted">
                    Paid by <strong>{payerName}</strong> · Split among{' '}
                    {exp.splits?.length || 0} · {formatDate(exp.date)}
                  </p>
                </div>

                <div className="item-right">
                  <strong className="item-amount">
                    {formatMoney(exp.amountInPaise, currency)}
                  </strong>
                  <button
                    type="button"
                    className="btn-danger-text"
                    onClick={() => onDeleteExpense(exp._id)}
                  >
                    Delete
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
