import React, { useState, useEffect, useRef } from 'react';

const Dashboard = () => {
  const [query, setQuery] = useState('');
  const [activeNode, setActiveNode] = useState(null);
  const [logs, setLogs] = useState([]);
  const [statusMessage, setStatusMessage] = useState('');
  const [processing, setProcessing] = useState(false);
  const [report, setReport] = useState(null);
  const [activeTab, setActiveTab] = useState('thesis');
  const [alert, setAlert] = useState(null);

  const consoleEndRef = useRef(null);

  useEffect(() => {
    // Scroll terminal log console to bottom on update
    if (consoleEndRef.current) {
      consoleEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs, statusMessage]);

  const showAlert = (message, type = 'error') => {
    setAlert({ message, type });
    const timer = setTimeout(() => setAlert(null), 5000);
    return () => clearTimeout(timer);
  };

  const handleResearch = (e) => {
    e.preventDefault();
    if (!query.trim()) return;

    const companyName = query.trim();
    const token = localStorage.getItem('token');

    // Reset Workspace States
    setProcessing(true);
    setReport(null);
    setLogs([]);
    setActiveNode(null);
    setStatusMessage('Connecting to AI agent nodes...');
    setActiveTab('thesis');

    // Establish Server-Sent Events connection
    const eventSource = new EventSource(
      `/api/research/run?companyName=${encodeURIComponent(companyName)}&token=${token}`
    );

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        if (data.type === 'status') {
          setStatusMessage(data.message);
        } else if (data.type === 'node_start') {
          setActiveNode(data.node);
          setStatusMessage(data.message);
          if (data.logs) {
            setLogs(data.logs);
          }
        } else if (data.type === 'complete') {
          setReport(data.report.finalPayload);
          setLogs(data.report.graphLogs);
          setProcessing(false);
          setActiveNode(null);
          setStatusMessage('Research completed successfully.');
          eventSource.close();
        } else if (data.type === 'error') {
          showAlert(data.message);
          setProcessing(false);
          setActiveNode(null);
          setStatusMessage('Execution halted due to error.');
          eventSource.close();
        }
      } catch (err) {
        console.error('Error parsing SSE event:', err);
        eventSource.close();
        setProcessing(false);
      }
    };

    eventSource.onerror = (err) => {
      console.error('SSE Connection error:', err);
      showAlert('Connection to execution server interrupted.');
      setProcessing(false);
      eventSource.close();
    };
  };

  return (
    <div className="dashboard-grid">
      {alert && (
        <div className={`alert-popup ${alert.type}`}>
          <span>{alert.message}</span>
          <button className="alert-close" onClick={() => setAlert(null)}>&times;</button>
        </div>
      )}

      {/* Corporate Query Section */}
      <div className="search-container">
        <h2 className="search-title">AI Investment Research Console</h2>
        <p className="search-subtitle">
          Query corporate entities to deploy a 4-agent stateful evaluation graph
        </p>

        <form onSubmit={handleResearch} className="search-bar-wrap">
          <input
            type="text"
            className="search-input"
            placeholder="Enter corporate entity, e.g. Apple, Tesla, Microsoft..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            disabled={processing}
            required
          />
          <button 
            type="submit" 
            className="btn-primary btn-search" 
            disabled={processing || !query.trim()}
          >
            {processing ? 'Processing...' : 'Analyze'}
          </button>
        </form>
      </div>

      {/* Live Graph Node Status Tracker */}
      {processing && (
        <div className="progress-panel">
          <div className="progress-header">
            <h3>
              <span className="progress-spinner"></span>
              {statusMessage || 'Graph engine active...'}
            </h3>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Active Node: <strong style={{ color: '#00f5a0' }}>{activeNode || 'Controller'}</strong>
            </span>
          </div>

          <div className="progress-bar-container">
            <div className="progress-bar-fill"></div>
          </div>

          {/* Node workflow state indicator grids */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
            gap: '12px',
            marginBottom: '20px'
          }}>
            {[
              { id: 'fetchMarketData', label: '1. Market Data Fetcher' },
              { id: 'analyzeFinance', label: '2. Financial Analyst' },
              { id: 'auditRisk', label: '3. Risk Auditor' },
              { id: 'investmentCommittee', label: '4. Investment Committee' }
            ].map((node) => {
              const isActive = activeNode === node.id;
              const isPast = logs.some(log => log.includes(node.id) || (node.id === 'fetchMarketData' && logs.length > 0));
              return (
                <div 
                  key={node.id} 
                  style={{
                    background: isActive 
                      ? 'rgba(110, 68, 255, 0.15)' 
                      : 'rgba(255, 255, 255, 0.02)',
                    border: isActive 
                      ? '1px solid var(--color-primary)' 
                      : isPast 
                      ? '1px solid rgba(0, 245, 160, 0.3)' 
                      : '1px solid var(--glass-border)',
                    borderRadius: '8px',
                    padding: '12px',
                    textAlign: 'center',
                    transition: 'all 0.3s ease',
                  }}
                >
                  <p style={{ 
                    fontSize: '0.8rem', 
                    fontWeight: '600',
                    color: isActive ? '#ffffff' : isPast ? '#00f5a0' : 'var(--text-dark)'
                  }}>
                    {node.label}
                  </p>
                  <span style={{ 
                    fontSize: '0.65rem', 
                    textTransform: 'uppercase', 
                    color: isActive ? 'var(--color-accent)' : isPast ? 'rgba(0, 245, 160, 0.7)' : 'var(--text-dark)'
                  }}>
                    {isActive ? 'Processing...' : isPast ? 'Completed' : 'Queued'}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Terminal Console Logs */}
          <div className="console-logs">
            <div className="console-line status">> Initializing engine...</div>
            {logs.map((log, idx) => (
              <div key={idx} className="console-line">> {log}</div>
            ))}
            <div className="console-line cursor">> {statusMessage}</div>
            <div ref={consoleEndRef} />
          </div>
        </div>
      )}

      {/* Deep-Dive Analytical Report View */}
      {report && !processing && (
        <div className="report-layout">
          {/* Sidebar decision card */}
          <div className="report-sidebar">
            <div className="glass-panel decision-card">
              <h4 style={{ textTransform: 'uppercase', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                Graph Resolution Vote
              </h4>
              <div className={report.decision === 'INVEST' ? 'badge-invest' : 'badge-pass'}>
                {report.decision}
              </div>

              <div className="conviction-title">Conviction Rating</div>
              <div className="score-number">{report.conviction_score} <span style={{ fontSize: '1rem', color: 'var(--text-muted)' }}>/ 10</span></div>

              <div className="score-meter-wrap">
                <div 
                  className={`score-meter-fill ${report.decision === 'INVEST' ? 'invest' : 'pass'}`}
                  style={{ width: `${report.conviction_score * 10}%` }}
                ></div>
              </div>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Rubric standard weighted against strict compliance limits.
              </p>
            </div>
            
            {/* Quick terminal details card */}
            <div className="glass-panel" style={{ padding: '20px' }}>
              <h4 style={{ fontSize: '0.9rem', marginBottom: '12px', borderBottom: '1px solid var(--glass-border)', paddingBottom: '8px' }}>
                State Node History
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '180px', overflowY: 'auto' }}>
                {logs.map((log, idx) => (
                  <div key={idx} style={{ display: 'flex', gap: '8px', fontSize: '0.75rem', fontFamily: 'var(--font-mono)' }}>
                    <span style={{ color: 'var(--color-primary)' }}>➔</span>
                    <span style={{ color: 'var(--text-muted)' }}>{log}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Main detailed output card */}
          <div className="glass-panel report-content-card">
            <div className="report-tabs">
              <button 
                type="button"
                className={`tab-btn ${activeTab === 'thesis' ? 'active' : ''}`}
                onClick={() => setActiveTab('thesis')}
              >
                Investment Thesis
              </button>
              <button 
                type="button"
                className={`tab-btn ${activeTab === 'risks' ? 'active' : ''}`}
                onClick={() => setActiveTab('risks')}
              >
                Risk Assessment ({report.risks?.length || 0})
              </button>
              <button 
                type="button"
                className={`tab-btn ${activeTab === 'metrics' ? 'active' : ''}`}
                onClick={() => setActiveTab('metrics')}
              >
                Financial Metrics
              </button>
            </div>

            {/* Tab Panels */}
            {activeTab === 'thesis' && (
              <div className="thesis-body" style={{ animation: 'fadeIn 0.3s ease' }}>
                <h3 style={{ fontSize: '1.25rem', marginBottom: '15px' }}>Analytical Core Thesis</h3>
                <p>{report.thesis}</p>
              </div>
            )}

            {activeTab === 'risks' && (
              <div className="risk-list" style={{ animation: 'fadeIn 0.3s ease' }}>
                <h3 style={{ fontSize: '1.25rem', marginBottom: '10px' }}>Flagged Risk Parameters</h3>
                {report.risks && report.risks.map((risk, index) => (
                  <div key={index} className="risk-item">
                    <svg className="risk-icon" width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/>
                    </svg>
                    <div className="risk-text">{risk}</div>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'metrics' && (
              <div className="metrics-grid" style={{ animation: 'fadeIn 0.3s ease' }}>
                {report.metrics && report.metrics.map((metric, index) => (
                  <div key={index} className="metric-tile">
                    <div className="metric-meta">
                      <span className="metric-label">{metric.label}</span>
                      <span className="metric-value">{metric.value}</span>
                    </div>
                    <span 
                      className={`metric-status-dot ${metric.status}`} 
                      title={`Status: ${metric.status}`}
                    ></span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
