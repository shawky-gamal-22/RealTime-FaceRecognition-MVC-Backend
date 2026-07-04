import React, { useState } from 'react';
import { LayoutDashboard, UserPlus, ScanFace, ClipboardList } from 'lucide-react';
import Overview from './components/Overview';
import RegisterUser from './components/RegisterUser';
import TakeAttendance from './components/TakeAttendance';
import LogsList from './components/LogsList';

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Overview setActiveTab={setActiveTab} />;
      case 'register':
        return <RegisterUser />;
      case 'attendance':
        return <TakeAttendance />;
      case 'logs':
        return <LogsList />;
      default:
        return <Overview setActiveTab={setActiveTab} />;
    }
  };

  const getPageInfo = () => {
    switch (activeTab) {
      case 'dashboard':
        return {
          title: 'System Dashboard',
          subtitle: 'Welcome! Access live face recognition monitoring, stats, and configurations here.'
        };
      case 'register':
        return {
          title: 'Employee Onboarding',
          subtitle: 'Register a new profile and compute face embeddings using high-precision FaceNet.'
        };
      case 'attendance':
        return {
          title: 'Smart Scanner check-in',
          subtitle: 'Position face in front of camera to automatically log attendance into database.'
        };
      case 'logs':
        return {
          title: 'Records & Audits',
          subtitle: 'View check-in logs history and manage enrolled employee details.'
        };
      default:
        return { title: 'Dashboard', subtitle: '' };
    }
  };

  const { title, subtitle } = getPageInfo();

  return (
    <div className="app-container">
      {/* Sidebar Navigation */}
      <aside className="sidebar">
        <div>
          <div className="logo-section">
            <div className="logo-icon">FR</div>
            <span className="logo-text">FaceNet attendance</span>
          </div>

          <nav>
            <ul className="nav-links">
              <li className={`nav-item ${activeTab === 'dashboard' ? 'active' : ''}`}>
                <button onClick={() => setActiveTab('dashboard')}>
                  <LayoutDashboard size={20} />
                  <span>Dashboard</span>
                </button>
              </li>
              <li className={`nav-item ${activeTab === 'register' ? 'active' : ''}`}>
                <button onClick={() => setActiveTab('register')}>
                  <UserPlus size={20} />
                  <span>Register Employee</span>
                </button>
              </li>
              <li className={`nav-item ${activeTab === 'attendance' ? 'active' : ''}`}>
                <button onClick={() => setActiveTab('attendance')}>
                  <ScanFace size={20} />
                  <span>Take Attendance</span>
                </button>
              </li>
              <li className={`nav-item ${activeTab === 'logs' ? 'active' : ''}`}>
                <button onClick={() => setActiveTab('logs')}>
                  <ClipboardList size={20} />
                  <span>View Attendees</span>
                </button>
              </li>
            </ul>
          </nav>
        </div>

        <div className="sidebar-footer">
          <p>FaceNet System v1.1.0</p>
          <p style={{ marginTop: '4px', fontSize: '10px' }}>Powered by FastAPI & PyTorch</p>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="main-content">
        <div className="top-bar">
          <div className="page-title">
            <h1>{title}</h1>
            <p>{subtitle}</p>
          </div>
          
          <div className="system-badge">
            <div className="badge-dot" />
            <span>LIVE SERVER</span>
          </div>
        </div>

        {/* Dynamic Panel */}
        <div style={{ flexGrow: 1 }}>
          {renderContent()}
        </div>
      </main>
    </div>
  );
}

export default App;
