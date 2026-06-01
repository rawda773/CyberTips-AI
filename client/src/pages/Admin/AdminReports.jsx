import { useState } from 'react';
import { FiFileText, FiDownload, FiCheckCircle, FiShield, FiAlertOctagon } from 'react-icons/fi';
import Spinner from '../../components/Common/Spinner';
import { useNotification } from '../../context/NotificationContext';

const escapePdfText = (text) => {
  return text.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
};

const buildSimplePdf = (text) => {
  const lines = text.split('\n');
  const linesContent = lines
    .map((line, index) => `BT /F1 12 Tf 50 ${760 - index * 16} Td (${escapePdfText(line)}) Tj ET`)
    .join('\n');

  const encoder = new TextEncoder();
  const object1 = '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n';
  const object2 = '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n';
  const object3 = '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n';
  const object4Header = `4 0 obj\n<< /Length ${encoder.encode(linesContent).length} >>\nstream\n`;
  const object4Footer = '\nendstream\nendobj\n';
  const object5 = '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n';
  const body = object1 + object2 + object3 + object4Header + linesContent + object4Footer + object5;

  let offset = 0;
  const positions = [
    offset,
    offset += encoder.encode(object1).length,
    offset += encoder.encode(object2).length,
    offset += encoder.encode(object3).length,
    offset += encoder.encode(object4Header).length,
  ];
  offset += encoder.encode(linesContent + object4Footer).length;
  positions.push(offset);
  offset += encoder.encode(object5).length;
  const xrefStart = offset;

  const xref = [
    'xref\n0 6\n',
    '0000000000 65535 f \n',
    ...positions.map((pos) => String(pos).padStart(10, '0') + ' 00000 n \n'),
  ].join('');

  const trailer = `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;
  return body + xref + trailer;
};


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

    const reportData = {
      id: compiledReport.id,
      type: compiledReport.type,
      range: compiledReport.range,
      timestamp: compiledReport.timestamp,
      fileName: compiledReport.fileName,
    };

    let blob;
    if (compiledReport.format === 'pdf') {
      const content = `CYBERTIPS AI SECURITY AUDIT REPORT\n` +
                      `Report Serial: ${reportData.id}\n` +
                      `Compiled On: ${new Date(reportData.timestamp).toLocaleString()}\n` +
                      `Operational Scope: ${reportData.type.toUpperCase()} - ${reportData.range}\n\n` +
                      `This report contains a secure audit summary for administrative review.`;
      blob = new Blob([buildSimplePdf(content)], { type: 'application/pdf' });
    } else if (compiledReport.format === 'json') {
      const jsonText = JSON.stringify({
        reportId: reportData.id,
        reportType: reportData.type,
        dateRange: reportData.range,
        generatedOn: reportData.timestamp,
        summary: 'Simulated export payload for CyberTips report engine.',
      }, null, 2);
      blob = new Blob([jsonText], { type: 'application/json' });
    } else {
      const csvText = `Report ID,Report Type,Date Range,Generated On,Summary\n"${reportData.id}","${reportData.type}","${reportData.range}","${new Date(reportData.timestamp).toLocaleString()}","Simulated export payload for CyberTips report engine."`;
      blob = new Blob([csvText], { type: 'text/csv' });
    }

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
            <div className="py-16 text-center text-cyber-muted flex flex-col items-center gap-4">
              <FiFileText className="w-10 h-10 opacity-30" />
              <span className="text-[10px] uppercase font-mono tracking-wider">No active compiled report streams.</span>
              <p className="max-w-xs text-[11px] text-cyber-muted">Generate a new export report using the compiler pane to the left, then download it here.</p>
              <button
                type="button"
                onClick={handleGenerate}
                className="px-5 py-2 rounded-xl bg-cyber-purple text-white text-xs font-semibold uppercase tracking-wider hover:bg-cyber-purple/80 transition-colors"
              >
                Start Compile
              </button>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

export default AdminReports;
