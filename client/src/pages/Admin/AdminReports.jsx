import { useState } from 'react';
import { FiFileText, FiDownload, FiCheckCircle, FiShield, FiAlertOctagon } from 'react-icons/fi';
import Spinner from '../../components/Common/Spinner';
import { useNotification } from '../../context/NotificationContext';

const AdminReports = () => {
  const { addNotification } = useNotification();
  
  const [reportType, setReportType] = useState('security');
  const [dateRange, setDateRange] = useState('30days');
  const [format, setFormat] = useState('pdf');
  const [compiling, setCompiling] = useState(false);
  const [compiledReport, setCompiledReport] = useState(null);

  const handleGenerate = (e) => {
    e.preventDefault();
    setCompiling(true);
    setCompiledReport(null);

    setTimeout(() => {
      const mockReportId = 'REP_' + Math.floor(100000 + Math.random() * 900000);
      setCompiledReport({
        id: mockReportId,
        type: reportType,
        range: dateRange,
        format: format,
        timestamp: new Date().toISOString(),
        fileName: `cybertips_${reportType}_report_${dateRange}.${format}`
      });
      setCompiling(false);
      addNotification('Report Compiled', `System compiled report ${mockReportId} successfully. Ready for download.`, 'success');
    }, 2000);
  };

  const handleDownload = () => {
    if (!compiledReport) return;
    
    // Create a real browser download simulation using memory data
    const content = `CYBERTIPS AI SECURITY AUDIT REPORT\n` +
                    `=================================\n` +
                    `Report Serial: ${compiledReport.id}\n` +
                    `Compiled On: ${new Date(compiledReport.timestamp).toLocaleString()}\n` +
                    `Operational Scope: ${compiledReport.type.toUpperCase()} - ${compiledReport.range}\n\n` +
                    `This file simulates a secure encrypted PDF/JSON data stream compiled for administrative review.\n` +
                    `All platform perimeter status parameters are currently evaluated as operational. Zero critical vulnerabilities detected.`;
    
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = compiledReport.fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    addNotification('File Dispatched', `File ${compiledReport.fileName} dispatched to local downloads folder.`, 'success');
  };

  return (
    <div className="flex flex-col gap-6 text-left font-sans">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/5 pb-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-white tracking-wide m-0">Reports Compiler</h1>
          <p className="text-sm text-cyber-muted mt-1">Generate comprehensive system security profiles and exports database logs.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        
        {/* Compiler Form */}
        <div className="lg:col-span-2 glass-panel border-white/5 p-6 rounded-2xl shadow-xl relative">
          <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-cyber-purple/30 to-transparent" />
          
          <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-5 flex items-center gap-2 border-b border-white/5 pb-3">
            <FiShield className="text-cyber-blue" /> Configure Report Metrics
          </h3>

          <form onSubmit={handleGenerate} className="flex flex-col gap-5 text-xs font-sans">
            
            {/* Report Category */}
            <div className="flex flex-col gap-1.5">
              <label className="text-cyber-muted font-semibold uppercase tracking-wider">Audit Scope Category</label>
              <select
                value={reportType}
                onChange={(e) => setReportType(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-cyber-bg border border-white/10 text-cyber-text focus:outline-none focus:border-cyber-purple"
              >
                <option value="security">Security Incident Audit logs</option>
                <option value="ai-tokens">AI Copilot token usage & latency reports</option>
                <option value="user-sessions">User logins & session registries</option>
                <option value="threats">Threat alerts blocked stats logs</option>
              </select>
            </div>

            {/* Date Range and Format row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              
              <div className="flex flex-col gap-1.5">
                <label className="text-cyber-muted font-semibold uppercase tracking-wider">Date Timeline Range</label>
                <select
                  value={dateRange}
                  onChange={(e) => setDateRange(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-cyber-bg border border-white/10 text-cyber-text focus:outline-none focus:border-cyber-purple"
                >
                  <option value="24h">Past 24 Hours</option>
                  <option value="7days">Past 7 Days</option>
                  <option value="30days">Past 30 Days</option>
                  <option value="quarter">Past Quarter (90 Days)</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-cyber-muted font-semibold uppercase tracking-wider">Output File Format</label>
                <select
                  value={format}
                  onChange={(e) => setFormat(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-cyber-bg border border-white/10 text-cyber-text focus:outline-none focus:border-cyber-purple"
                >
                  <option value="pdf">Adobe PDF Format (.pdf)</option>
                  <option value="json">Raw JSON Packet Stream (.json)</option>
                  <option value="csv">Table comma values (.csv)</option>
                </select>
              </div>

            </div>

            <button
              type="submit"
              disabled={compiling}
              className="self-start px-6 py-3 rounded-xl bg-cyber-purple hover:bg-cyber-purple/80 text-white font-bold text-xs tracking-wider uppercase transition-colors shadow-lg shadow-cyber-purple/20 flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {compiling ? (
                <>
                  <Spinner size="sm" />
                  <span>Compiling report files...</span>
                </>
              ) : (
                <span>Compile system report</span>
              )}
            </button>
          </form>
        </div>

        {/* Compiler Outputs display */}
        <div className="glass-panel border-white/5 p-6 rounded-2xl shadow-xl flex flex-col gap-4">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider border-b border-white/5 pb-3 m-0">
            Export Center
          </h3>

          {compiling ? (
            <div className="py-16 flex flex-col items-center justify-center gap-3">
              <Spinner size="lg" color="purple" />
              <span className="text-[10px] text-cyber-muted uppercase tracking-widest font-mono animate-pulse">Running audits logs...</span>
            </div>
          ) : compiledReport ? (
            <div className="flex flex-col gap-4 font-sans text-xs">
              <div className="p-4 rounded-xl bg-cyber-purple/10 border border-cyber-purple/20 flex flex-col gap-2">
                <span className="text-[9px] font-mono text-cyber-purple font-bold tracking-widest uppercase flex items-center gap-1">
                  <FiCheckCircle /> COMPILE COMPLETE
                </span>
                <span className="font-bold text-white">ID: {compiledReport.id}</span>
                <span className="text-[10px] text-cyber-muted truncate font-mono">File: {compiledReport.fileName}</span>
              </div>
              
              <button
                onClick={handleDownload}
                className="w-full py-3 rounded-xl bg-cyber-blue hover:bg-cyber-blue/80 text-cyber-bg font-bold tracking-wider uppercase transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <FiDownload className="w-4.5 h-4.5" />
                <span>Save to Local Drive</span>
              </button>
            </div>
          ) : (
            <div className="py-16 text-center text-cyber-muted flex flex-col items-center gap-2">
              <FiFileText className="w-10 h-10 opacity-30" />
              <span className="text-[10px] uppercase font-mono tracking-wider">No active compiled report streams.</span>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

export default AdminReports;
