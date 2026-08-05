import React, { useState, useEffect } from 'react';

const History = () => {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedReport, setSelectedReport] = useState(null);
  const [activeTab, setActiveTab] = useState('thesis');
  const [alert, setAlert] = useState(null);

  useEffect(() => {
    fetchHistory();
  }, []);

  const showAlert = (message, type = 'error') => {
    setAlert({ message, type });
    const timer = setTimeout(() => setAlert(null), 5000);
    return () => clearTimeout(timer);
  };

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/research/history', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to retrieve history');
      
      setReports(data);
    } catch (err) {
      showAlert(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (e, id) => {
    e.stopPropagation(); // Avoid triggering card selection
    
    if (!window.confirm("Are you sure you want to permanently delete this report?")) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/research/report/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      
      if (!res.ok) throw new Error(data.message || 'Delete operation failed');

      showAlert('Report deleted successfully.', 'success');
      
      // Update local state list
      setReports(prev => prev.filter(r => r._id !== id));
      
      // Clear selected report if it was deleted
      if (selectedReport && selectedReport._id === id) {
        setSelectedReport(null);
      }
    } catch (err) {
      showAlert(err.message);
    }
  };

  const formatDate = (isoString) => {
    const date = new Date(isoString);
    return date.toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="history-layout">
      {alert && (
        <div className={`alert-popup ${alert.type}`}>
          <span>{alert.message}</span>
          <button className="alert-close" onClick={() => setAlert(null)}>&times;</button>
        </div>
      )}

      <div className="history-header">
        <h2>Research Archives</h2>
        <button className="btn-secondary" style={{ padding: '8px 16px', fontSize: '0.85rem' }} onClick={fetchHistory}>
          Refresh List
        </button>
      </div>

      {loading ? (
        <div className="loader-overlay">
          <div className="loader-spinner"></div>
        </div>
      ) : reports.length === 0 ? (
        <div className="glass-panel history-empty">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="currentColor">
            <path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/>
          </svg>
          <p>No investment reports found in your archive.</p>
          <p style={{ fontSize: '0.85rem', marginTop: '10px' }}>
            Run an analysis from the dashboard to save reports here.
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: selectedReport ? '1fr 1fr' : '1fr', gap: '24px', transition: 'all 0.3s ease' }}>
          {/* Timeline list of reports */}
          <div className="history-list">
            {reports.map((reportItem) => {
              const isSelected = selectedReport && selectedReport._id === reportItem._id;
              const payload = reportItem.finalPayload;
              return (
                <div 
                  key={reportItem._id}
                  className="glass-panel history-card"
                  style={{
                    borderColor: isSelected ? 'var(--color-primary)' : 'var(--glass-border)',
                    background: isSelected ? 'rgba(110, 68, 255, 0.05)' : 'var(--glass-bg)'
                  }}
                  onClick={() => {
                    setSelectedReport(reportItem);
                    setActiveTab('thesis');
                  }}
                >
                  <div className="history-info">
                    <span className={`history-decision-dot ${payload.decision === 'INVEST' ? 'invest' : 'pass'}`}></span>
                    <div>
                      <h4 className="history-company">{reportItem.companyName}</h4>
                      <p className="history-date">{formatDate(reportItem.createdAt)}</p>
                    </div>
                  </div>

                  <div className="history-actions">
                    <span style={{ 
                      fontSize: '0.85rem', 
                      fontWeight: 'bold',
                      color: payload.decision === 'INVEST' ? 'var(--color-accent)' : 'var(--color-danger)',
                      padding: '4px 8px',
                      background: 'rgba(255,255,255,0.02)',
                      borderRadius: '4px'
                    }}>
                      Score: {payload.conviction_score}
                    </span>
                    <button 
                      type="button" 
                      className="btn-delete"
                      onClick={(e) => handleDelete(e, reportItem._id)}
                      title="Delete Report"
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/>
                      </svg>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Details slide-out display panel */}
          {selectedReport && (
            <div className="glass-panel" style={{ padding: '24px', animation: 'fadeIn 0.3s ease' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px', borderBottom: '1px solid var(--glass-border)', paddingBottom: '16px' }}>
                <div>
                  <h3 style={{ fontSize: '1.4rem' }}>{selectedReport.companyName}</h3>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    Analysed on {formatDate(selectedReport.createdAt)}
                  </p>
                </div>
                <button 
                  type="button"
                  style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '1.25rem', cursor: 'pointer' }}
                  onClick={() => setSelectedReport(null)}
                >
                  &times;
                </button>
              </div>

              {/* Mini Decision Board */}
              <div style={{ display: 'flex', gap: '15px', alignItems: 'center', marginBottom: '20px', background: 'rgba(0,0,0,0.2)', padding: '12px 16px', borderRadius: '8px' }}>
                <span className={selectedReport.finalPayload.decision === 'INVEST' ? 'badge-invest' : 'badge-pass'} style={{ fontSize: '1rem', padding: '4px 16px', textShadow: 'none', animation: 'none' }}>
                  {selectedReport.finalPayload.decision}
                </span>
                <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                  Conviction: <strong>{selectedReport.finalPayload.conviction_score} / 10</strong>
                </span>
              </div>

              {/* Detail Tabs */}
              <div className="report-tabs" style={{ marginBottom: '16px' }}>
                <button 
                  className={`tab-btn ${activeTab === 'thesis' ? 'active' : ''}`}
                  onClick={() => setActiveTab('thesis')}
                  style={{ fontSize: '0.9rem', padding: '8px 4px' }}
                >
                  Thesis
                </button>
                <button 
                  className={`tab-btn ${activeTab === 'risks' ? 'active' : ''}`}
                  onClick={() => setActiveTab('risks')}
                  style={{ fontSize: '0.9rem', padding: '8px 4px' }}
                >
                  Risks ({selectedReport.finalPayload.risks?.length || 0})
                </button>
                <button 
                  className={`tab-btn ${activeTab === 'metrics' ? 'active' : ''}`}
                  onClick={() => setActiveTab('metrics')}
                  style={{ fontSize: '0.9rem', padding: '8px 4px' }}
                >
                  Metrics
                </button>
              </div>

              {/* Tab Panel Content */}
              {activeTab === 'thesis' && (
                <div style={{ fontSize: '0.95rem', color: '#d1d5db', lineHeight: '1.6' }}>
                  <p>{selectedReport.finalPayload.thesis}</p>
                  
                  {/* Logs Timeline section inside thesis */}
                  <h4 style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '20px', marginBottom: '8px', textTransform: 'uppercase' }}>
                    Agent Execution Trail
                  </h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '120px', overflowY: 'auto', background: 'rgba(0,0,0,0.15)', padding: '10px', borderRadius: '6px' }}>
                    {selectedReport.graphLogs && selectedReport.graphLogs.map((log, index) => (
                      <div key={index} style={{ fontSize: '0.7rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
                        ▪ {log}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'risks' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {selectedReport.finalPayload.risks && selectedReport.finalPayload.risks.map((risk, index) => (
                    <div key={index} style={{ display: 'flex', gap: '10px', background: 'rgba(255, 77, 77, 0.02)', border: '1px solid rgba(255, 77, 77, 0.05)', padding: '10px 14px', borderRadius: '6px', fontSize: '0.88rem' }}>
                      <span style={{ color: 'var(--color-danger)', fontWeight: 'bold' }}>!</span>
                      <span>{risk}</span>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'metrics' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {selectedReport.finalPayload.metrics && selectedReport.finalPayload.metrics.map((m, index) => (
                    <div key={index} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.01)', border: '1px solid var(--glass-border)', padding: '12px 16px', borderRadius: '8px' }}>
                      <div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{m.label}</div>
                        <div style={{ fontSize: '1.15rem', fontFamily: 'var(--font-display)', fontWeight: 'bold' }}>{m.value}</div>
                      </div>
                      <span className={`metric-status-dot ${m.status}`}></span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default History;
