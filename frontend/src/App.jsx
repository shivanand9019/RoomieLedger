import { useCallback, useEffect, useMemo, useState } from 'react';
import { roomieApi } from './api/roomieApi';
import BalancesPanel from './components/BalancesPanel';
import CreateGroupModal from './components/CreateGroupModal';
import ExpenseForm from './components/ExpenseForm';
import ExpenseList from './components/ExpenseList';
import SettleModal from './components/SettleModal';
import SettlementList from './components/SettlementList';
import { formatMoney } from './utils/currency';

export default function App() {
  const [groups, setGroups] = useState([]);
  const [activeGroupId, setActiveGroupId] = useState('');
  const [activeGroup, setActiveGroup] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [summary, setSummary] = useState(null);
  const [settlements, setSettlements] = useState([]);

  const [categoryFilter, setCategoryFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('expenses');

  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [showExpenseForm, setShowExpenseForm] = useState(false);
  const [settleTarget, setSettleTarget] = useState(null);

  const [newMemberName, setNewMemberName] = useState('');
  const [memberError, setMemberError] = useState('');
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState('');

  const loadGroups = useCallback(async (preferredId = '') => {
    try {
      setPageError('');
      const list = await roomieApi.listGroups();
      setGroups(list);
      if (preferredId && list.some((g) => g._id === preferredId)) {
        setActiveGroupId(preferredId);
      } else if (list.length > 0) {
        setActiveGroupId((prev) =>
          prev && list.some((g) => g._id === prev) ? prev : list[0]._id
        );
      } else {
        setActiveGroupId('');
        setActiveGroup(null);
      }
    } catch (err) {
      setPageError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadGroupDetails = useCallback(async (groupId, category, search) => {
    if (!groupId) return;
    try {
      setPageError('');
      const [groupData, expenseData, balanceData, settlementData] = await Promise.all([
        roomieApi.getGroup(groupId),
        roomieApi.listExpenses(groupId, { category, search }),
        roomieApi.getBalances(groupId),
        roomieApi.listSettlements(groupId),
      ]);
      setActiveGroup(groupData);
      setExpenses(expenseData);
      setSummary(balanceData);
      setSettlements(settlementData);
    } catch (err) {
      setPageError(err.message);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const list = await roomieApi.listGroups();
        if (cancelled) return;
        setPageError('');
        setGroups(list);
        if (list.length > 0) {
          setActiveGroupId((prev) =>
            prev && list.some((g) => g._id === prev) ? prev : list[0]._id
          );
        }
      } catch (err) {
        if (!cancelled) setPageError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!activeGroupId) return undefined;
    let cancelled = false;

    (async () => {
      try {
        const [groupData, expenseData, balanceData, settlementData] = await Promise.all([
          roomieApi.getGroup(activeGroupId),
          roomieApi.listExpenses(activeGroupId, {
            category: categoryFilter,
            search: searchQuery,
          }),
          roomieApi.getBalances(activeGroupId),
          roomieApi.listSettlements(activeGroupId),
        ]);
        if (cancelled) return;
        setPageError('');
        setActiveGroup(groupData);
        setExpenses(expenseData);
        setSummary(balanceData);
        setSettlements(settlementData);
      } catch (err) {
        if (!cancelled) setPageError(err.message);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [activeGroupId, categoryFilter, searchQuery]);

  const membersById = useMemo(() => {
    const map = new Map();
    for (const member of activeGroup?.members || []) {
      map.set(String(member._id), member.name);
    }
    return map;
  }, [activeGroup]);

  const refreshActiveGroup = () => {
    loadGroupDetails(activeGroupId, categoryFilter, searchQuery);
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    setMemberError('');
    const trimmed = newMemberName.trim();
    if (!trimmed) return;

    try {
      await roomieApi.addMember(activeGroupId, trimmed);
      setNewMemberName('');
      refreshActiveGroup();
    } catch (err) {
      setMemberError(err.message);
    }
  };

  const handleDeleteExpense = async (expenseId) => {
    try {
      setPageError('');
      await roomieApi.deleteExpense(activeGroupId, expenseId);
      refreshActiveGroup();
    } catch (err) {
      setPageError(err.message);
    }
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <span className="brand-mark">₹</span>
            <div>
              <h1>RoomieLedger</h1>
              <p>Hostel &amp; Roommate Expense Splitter</p>
            </div>
          </div>

          <div className="topbar-controls">
            {groups.length > 0 && (
              <select
                className="room-select"
                value={activeGroupId}
                onChange={(e) => {
                  setActiveGroupId(e.target.value);
                  setCategoryFilter('');
                  setSearchQuery('');
                  setShowExpenseForm(false);
                }}
                aria-label="Select room"
              >
                {groups.map((g) => (
                  <option key={g._id} value={g._id}>
                    {g.name} ({g.members.length} roommates)
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              className="btn-primary"
              onClick={() => setShowCreateGroup(true)}
            >
              + New Room
            </button>
          </div>
        </div>
      </header>

      <main className="container">
        {pageError && <div className="alert-error">{pageError}</div>}

        {loading ? (
          <div className="empty-box">Loading rooms...</div>
        ) : !activeGroup ? (
          <div className="welcome-card">
            <h2>No rooms yet</h2>
            <p>
              Create your hostel room or shared flat, add your roommates, and let RoomieLedger
              simplify who owes whom.
            </p>
            <button
              type="button"
              className="btn-primary"
              onClick={() => setShowCreateGroup(true)}
            >
              Create Your First Room
            </button>
          </div>
        ) : (
          <div className="stack-lg">
            {/* Summary Strip */}
            <section className="kpi-grid">
              <div className="kpi-card">
                <span className="kpi-label">Total Room Spending</span>
                <strong className="kpi-value">
                  {formatMoney(summary?.totalSpentInPaise || 0, activeGroup.currency)}
                </strong>
              </div>

              <div className="kpi-card">
                <span className="kpi-label">Roommates ({activeGroup.members.length})</span>
                <div className="member-pills">
                  {activeGroup.members.map((m) => (
                    <span key={m._id} className="member-pill">
                      {m.name}
                    </span>
                  ))}
                </div>
                <form className="add-member-form" onSubmit={handleAddMember}>
                  <input
                    type="text"
                    placeholder="Add roommate..."
                    value={newMemberName}
                    onChange={(e) => setNewMemberName(e.target.value)}
                  />
                  <button type="submit" className="btn-ghost btn-sm">
                    Add
                  </button>
                </form>
                {memberError && <span className="tiny-error">{memberError}</span>}
              </div>

              <div className="kpi-card kpi-action">
                <div>
                  <span className="kpi-label">Transfers Needed</span>
                  <strong className="kpi-value">
                    {summary?.transfers?.length || 0}
                  </strong>
                </div>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => setShowExpenseForm((prev) => !prev)}
                >
                  {showExpenseForm ? 'Hide Form' : '+ Log Expense'}
                </button>
              </div>
            </section>

            {/* Main 2-column Workspace */}
            <div className="dashboard-grid">
              <div className="stack-md">
                {showExpenseForm && (
                  <ExpenseForm
                    key={activeGroup._id}
                    group={activeGroup}
                    onCancel={() => setShowExpenseForm(false)}
                    onExpenseCreated={() => {
                      setShowExpenseForm(false);
                      refreshActiveGroup();
                    }}
                  />
                )}

                <section className="card stack-md">
                  <div className="tabs-header">
                    <div className="tabs">
                      <button
                        type="button"
                        className={activeTab === 'expenses' ? 'tab active' : 'tab'}
                        onClick={() => setActiveTab('expenses')}
                      >
                        Expenses ({expenses.length})
                      </button>
                      <button
                        type="button"
                        className={activeTab === 'settlements' ? 'tab active' : 'tab'}
                        onClick={() => setActiveTab('settlements')}
                      >
                        Settlement History ({settlements.length})
                      </button>
                    </div>
                  </div>

                  {activeTab === 'expenses' ? (
                    <ExpenseList
                      expenses={expenses}
                      membersById={membersById}
                      currency={activeGroup.currency}
                      categoryFilter={categoryFilter}
                      searchQuery={searchQuery}
                      onCategoryChange={setCategoryFilter}
                      onSearchChange={setSearchQuery}
                      onDeleteExpense={handleDeleteExpense}
                    />
                  ) : (
                    <SettlementList
                      settlements={settlements}
                      membersById={membersById}
                      currency={activeGroup.currency}
                    />
                  )}
                </section>
              </div>

              <aside>
                <BalancesPanel
                  summary={summary}
                  onSettleClick={(transfer) => setSettleTarget(transfer)}
                />
              </aside>
            </div>
          </div>
        )}
      </main>

      {showCreateGroup && (
        <CreateGroupModal
          onClose={() => setShowCreateGroup(false)}
          onCreated={(created) => {
            setShowCreateGroup(false);
            loadGroups(created._id);
          }}
        />
      )}

      {settleTarget && activeGroup && (
        <SettleModal
          group={activeGroup}
          transfer={settleTarget}
          onClose={() => setSettleTarget(null)}
          onSettled={() => {
            setSettleTarget(null);
            refreshActiveGroup();
          }}
        />
      )}
    </div>
  );
}
