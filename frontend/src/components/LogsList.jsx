import React, { useEffect, useState } from 'react';
import { Search, RefreshCw, Calendar, ClipboardList, Users, UserMinus } from 'lucide-react';

export default function LogsList() {
  const [activeSubTab, setActiveSubTab] = useState('logs'); // 'logs' | 'users'
  const [logs, setLogs] = useState([]);
  const [users, setUsers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      if (activeSubTab === 'logs') {
        const res = await fetch('http://localhost:8000/attendance/logs');
        if (res.ok) {
          const data = await res.json();
          setLogs(data);
        }
      } else {
        const res = await fetch('http://localhost:8000/users');
        if (res.ok) {
          const data = await res.json();
          setUsers(data);
        }
      }
    } catch (err) {
      console.error("Error fetching data:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [activeSubTab]);

  const handleDeleteUser = async (userId, userName) => {
    if (!window.confirm(`Are you sure you want to delete employee "${userName}"? This will also remove their facial data and all attendance records.`)) {
      return;
    }
    try {
      const res = await fetch(`http://localhost:8000/users?user_id=${userId}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        setUsers(users.filter(u => u.id !== userId));
        alert(`Deleted ${userName} successfully.`);
      } else {
        const data = await res.json();
        alert(`Failed to delete user: ${data.detail || 'Unknown error'}`);
      }
    } catch (err) {
      console.error(err);
      alert('Network error while deleting user.');
    }
  };

  const filteredLogs = logs.filter(log =>
    log.user_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredUsers = users.filter(user =>
    user.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Format date string
  const formatDate = (isoString) => {
    if (!isoString) return 'N/A';
    const date = new Date(isoString);
    return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  };

  // Format time string
  const formatTime = (isoString) => {
    if (!isoString) return 'N/A';
    const date = new Date(isoString);
    return date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  return (
    <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Sub tabs and actions */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div style={{ display: 'flex', background: 'rgba(15, 23, 42, 0.4)', padding: '4px', borderRadius: '12px', border: '1px solid var(--glass-border)' }}>
          <button
            onClick={() => { setActiveSubTab('logs'); setSearchQuery(''); }}
            style={{
              padding: '10px 20px',
              border: 'none',
              background: activeSubTab === 'logs' ? 'rgba(255,255,255,0.05)' : 'transparent',
              color: activeSubTab === 'logs' ? 'var(--text-primary)' : 'var(--text-secondary)',
              borderRadius: '8px',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '14px',
              transition: 'all 0.2s'
            }}
          >
            <ClipboardList size={16} /> Attendance Logs
          </button>
          <button
            onClick={() => { setActiveSubTab('users'); setSearchQuery(''); }}
            style={{
              padding: '10px 20px',
              border: 'none',
              background: activeSubTab === 'users' ? 'rgba(255,255,255,0.05)' : 'transparent',
              color: activeSubTab === 'users' ? 'var(--text-primary)' : 'var(--text-secondary)',
              borderRadius: '8px',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '14px',
              transition: 'all 0.2s'
            }}
          >
            <Users size={16} /> Enrolled Employees
          </button>
        </div>

        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          {/* Search Box */}
          <div style={{ position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="text"
              placeholder="Search by name..."
              className="text-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ paddingLeft: '40px', width: '220px', paddingTop: '10px', paddingBottom: '10px', fontSize: '14px' }}
            />
          </div>

          <button className="btn btn-outline" onClick={fetchData} disabled={isLoading} style={{ padding: '10px 16px' }}>
            <RefreshCw size={16} className={isLoading ? 'loader' : ''} />
          </button>
        </div>
      </div>

      {/* Table Section */}
      <div className="table-container">
        {isLoading ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '60px 0', gap: '16px', color: 'var(--text-muted)' }}>
            <RefreshCw className="loader" size={32} />
            <p>Loading database records...</p>
          </div>
        ) : activeSubTab === 'logs' ? (
          filteredLogs.length > 0 ? (
            <table className="modern-table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Employee ID</th>
                  <th>Date</th>
                  <th>Check-in Time</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.map((log) => (
                  <tr key={log.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div className="user-avatar">
                          {log.user_name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()}
                        </div>
                        <span style={{ fontWeight: 600 }}>{log.user_name}</span>
                      </div>
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>EMP-{log.user_id}</td>
                    <td style={{ color: 'var(--text-secondary)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Calendar size={14} />
                        {formatDate(log.checked_in_at)}
                      </div>
                    </td>
                    <td style={{ fontWeight: 500, color: 'var(--text-primary)' }}>
                      {formatTime(log.checked_in_at)}
                    </td>
                    <td>
                      <span className="status-indicator success">
                        Verified Face
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-muted)' }}>
              <ClipboardList size={40} style={{ strokeWidth: 1.5, marginBottom: '12px' }} />
              <p>No check-in logs found.</p>
            </div>
          )
        ) : (
          filteredUsers.length > 0 ? (
            <table className="modern-table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Employee ID</th>
                  <th>Registration Date</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((user) => (
                  <tr key={user.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div className="user-avatar" style={{ background: 'rgba(168, 85, 247, 0.15)', border: '1px solid rgba(168, 85, 247, 0.3)', color: '#d8b4fe' }}>
                          {user.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()}
                        </div>
                        <span style={{ fontWeight: 600 }}>{user.name}</span>
                      </div>
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>EMP-{user.id}</td>
                    <td style={{ color: 'var(--text-secondary)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Calendar size={14} />
                        {formatDate(user.created_at)}
                      </div>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        onClick={() => handleDeleteUser(user.id, user.name)}
                        style={{
                          background: 'rgba(239, 68, 68, 0.1)',
                          border: '1px solid rgba(239, 68, 68, 0.2)',
                          color: '#f87171',
                          padding: '6px 12px',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          fontSize: '13px',
                          transition: 'all 0.2s'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = 'rgba(239, 68, 68, 0.25)';
                          e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.4)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)';
                          e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.2)';
                        }}
                      >
                        <UserMinus size={14} /> Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-muted)' }}>
              <Users size={40} style={{ strokeWidth: 1.5, marginBottom: '12px' }} />
              <p>No registered employees found.</p>
            </div>
          )
        )}
      </div>
    </div>
  );
}
