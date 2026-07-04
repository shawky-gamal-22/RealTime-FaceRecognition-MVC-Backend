import React, { useEffect, useState } from 'react';
import { Users, ClipboardList, Activity, ArrowRight, UserPlus, ScanEye } from 'lucide-react';

export default function Overview({ setActiveTab }) {
  const [stats, setStats] = useState({
    usersCount: 0,
    todayLogsCount: 0,
    systemStatus: 'Connecting...',
    isLoading: true,
  });

  const fetchStats = async () => {
    try {
      // Fetch users
      const usersRes = await fetch('http://localhost:8000/users');
      const users = await usersRes.ok ? await usersRes.json() : [];
      
      // Fetch logs
      const logsRes = await fetch('http://localhost:8000/attendance/logs');
      const logs = await logsRes.ok ? await logsRes.json() : [];
      
      // Filter logs for today
      const todayStr = new Date().toISOString().split('T')[0];
      const todayLogs = logs.filter(log => log.checked_in_at && log.checked_in_at.startsWith(todayStr));

      setStats({
        usersCount: users.length,
        todayLogsCount: todayLogs.length,
        systemStatus: 'Operational',
        isLoading: false,
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
      setStats(prev => ({
        ...prev,
        systemStatus: 'Offline',
        isLoading: false,
      }));
    }
  };

  useEffect(() => {
    fetchStats();
    // Poll stats every 10 seconds
    const interval = setInterval(fetchStats, 10000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      {/* Stats Row */}
      <div className="stats-grid">
        <div className="glass-panel stat-card">
          <div className="stat-icon primary">
            <Users size={28} />
          </div>
          <div className="stat-info">
            <span className="stat-val">{stats.isLoading ? '...' : stats.usersCount}</span>
            <span className="stat-label">Registered Employees</span>
          </div>
        </div>

        <div className="glass-panel stat-card">
          <div className="stat-icon secondary">
            <ClipboardList size={28} />
          </div>
          <div className="stat-info">
            <span className="stat-val">{stats.isLoading ? '...' : stats.todayLogsCount}</span>
            <span className="stat-label">Check-ins Today</span>
          </div>
        </div>

        <div className="glass-panel stat-card">
          <div className="stat-icon success">
            <Activity size={28} />
          </div>
          <div className="stat-info">
            <span className="stat-val" style={{ color: stats.systemStatus === 'Offline' ? '#ef4444' : '#10b981', fontSize: '20px', fontWeight: 600 }}>
              {stats.systemStatus}
            </span>
            <span className="stat-label">Core CV Pipeline</span>
          </div>
        </div>
      </div>

      {/* Action Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '24px' }}>
        <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '16px', justifyContent: 'space-between' }}>
          <div>
            <h3 style={{ fontSize: '20px', fontWeight: 600, marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <UserPlus style={{ color: '#6366f1' }} /> Employee Onboarding
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '15px' }}>
              Enroll a new team member into the facial recognition database. Captures high-definition face embeddings directly via webcam.
            </p>
          </div>
          <button className="btn btn-primary" onClick={() => setActiveTab('register')} style={{ alignSelf: 'flex-start' }}>
            Register New User <ArrowRight size={16} />
          </button>
        </div>

        <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '16px', justifyContent: 'space-between' }}>
          <div>
            <h3 style={{ fontSize: '20px', fontWeight: 600, marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ScanEye style={{ color: '#a855f7' }} /> Smart Scanner
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '15px' }}>
              Launch the live attendance scanner. Automatically detects faces, extracts embeddings, matches against database records, and logs check-ins in real-time.
            </p>
          </div>
          <button className="btn btn-primary" onClick={() => setActiveTab('attendance')} style={{ alignSelf: 'flex-start', background: 'linear-gradient(135deg, #a855f7, #6366f1)' }}>
            Start Attendance Scan <ArrowRight size={16} />
          </button>
        </div>
      </div>

      {/* System info */}
      <div className="glass-panel" style={{ padding: '24px' }}>
        <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '16px' }}>System Architecture Overview</h3>
        <div style={{ color: 'var(--text-secondary)', fontSize: '14px', lineHeight: '1.6', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <p>• <strong>Backend:</strong> Powered by FastAPI & SQLAlchemy. Operates with a local PostgreSQL instance leveraging the <code>pgvector</code> extension for high-performance L2/Cosine similarity search.</p>
          <p>• <strong>Deep Learning:</strong> Employs FaceNet (InceptionResnetV1 pretrained on VGGFace2) for robust 512-dimensional face embedding extraction, paired with an OpenCV Caffe DNN face detector.</p>
          <p>• <strong>Frontend Interface:</strong> Vite + React with custom glassmorphism components. Captures webcam frames in real-time, executing background inference through the API seamlessly.</p>
        </div>
      </div>
    </div>
  );
}
