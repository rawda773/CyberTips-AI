import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiShield, FiCpu, FiBookOpen, FiActivity, FiGlobe, FiSend, FiArrowRight, FiInfo, FiTerminal, FiAward, FiBookmark } from 'react-icons/fi';
import Navbar from '../../components/Layout/Navbar';
import Footer from '../../components/Layout/Footer';
import contactService from '../../services/contact';
import { useNotification } from '../../context/NotificationContext';

const LandingPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { addNotification } = useNotification();
  const [activeTab, setActiveTab] = useState('password');
  const [contactForm, setContactForm] = useState({ name: '', email: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [particles, setParticles] = useState([]);

  // Tip slider details
  const featureTips = {
    password: {
      title: 'Password Hardening Protocol',
      details: 'Enforce a minimum length of 16 characters including digits, symbols, upper/lowercase variables. Never recycle access tokens across databases.',
      impact: 'Reduces brute force success rate by 99.9%'
    },
    phishing: {
      title: 'Spear-Phishing Detection',
      details: 'Inspect headers, check reverse IP maps, look for micro-typos in domain extensions, and never click links triggering urgent calls to action.',
      impact: 'Mitigates edge infiltration vector risks'
    },
    device: {
      title: 'Firmware Perimeter Audits',
      details: 'Keep hardware router, local switches, and firewall boundaries updated with patch levels to avoid command injection compromises.',
      impact: 'Locks local network interface vulnerabilities'
    }
  };

  const handleContactSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const response = await contactService.submitInquiry(contactForm);
      if (response.success) {
        addNotification('Signal Broadcasted', 'Your inquiry has been queued for admin review.', 'success');
        setContactForm({ name: '', email: '', message: '' });
      } else {
        addNotification('Broadcast Failed', response.message || 'Unable to send your inquiry.', 'danger');
      }
    } catch (error) {
      console.error('Contact submit error:', error);
      addNotification('Broadcast Failed', 'Unable to send your inquiry at this time.', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  // Particle density & speed tuning
  const PARTICLE_COUNT = 22; // adjust this number to increase/decrease particles

  useEffect(() => {
    const generated = Array.from({ length: PARTICLE_COUNT }).map((_, i) => {
      const cls = `${Math.random() > 0.6 ? 'purple' : 'blue'} ${i % 3 === 0 ? 'big' : i % 2 === 0 ? 'med' : 'small'} ${Math.random() > 0.5 ? 'float-fast' : 'float-slow'}`;
      return {
        cls,
        left: `${Math.random() * 100}%`,
        top: `${Math.random() * 100}%`,
        opacity: 0.3 + Math.random() * 0.6
      };
    });
    const t = setTimeout(() => setParticles(generated), 0);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!location.state?.scrollTo) return;
    const sectionId = location.state.scrollTo;
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [location.state]);

  return (
    <div className="landing-animated bg-cyber-bg text-cyber-text min-h-screen relative font-sans">
      <Navbar />

      {/* Hero Section */}
      <section id="home" className="pt-32 pb-20 px-6 relative overflow-hidden flex flex-col items-center">
        {/* Glow Spheres */}
        <div className="absolute top-1/3 left-1/4 -translate-x-1/2 w-[600px] h-[600px] rounded-full bg-cyber-purple/5 blur-[150px] pointer-events-none" />
        <div className="absolute top-1/3 right-1/4 translate-x-1/2 w-[600px] h-[600px] rounded-full bg-cyber-blue/5 blur-[150px] pointer-events-none" />
        
        {/* Tech Grid Background Lines */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:4rem_4rem] pointer-events-none" />

        {/* Landing-only animated overlays (orbs, particles, scanline) */}
        <div className="landing-orbs pointer-events-none">
          <div className="landing-orb blue slow" />
          <div className="landing-orb purple slow" />
        </div>
        <div className="landing-particles" aria-hidden="true">
          {/* Particles generated once on mount to keep render pure */}
          {particles.map((p, i) => (
            <span
              key={i}
              className={`particle ${p.cls}`}
              style={{ left: p.left, top: p.top, opacity: p.opacity }}
            />
          ))}
        </div>
        <div className="landing-scan" aria-hidden="true" />

        <div className="max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-2 gap-12 items-center relative z-10">
          
          {/* Hero Left Content */}
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
            className="flex flex-col gap-6"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-cyber-purple/10 border border-cyber-purple/20 text-xs font-semibold tracking-wider text-cyber-purple uppercase self-start animate-pulse-slow">
              <FiShield className="w-3.5 h-3.5" /> Next-Generation Threat Defense
            </div>
            
            <h1 className="text-4xl md:text-6xl font-bold leading-tight tracking-tight text-white m-0 text-left">
              AI-Powered <br />
              <span className="bg-gradient-to-r from-cyber-blue via-cyber-purple to-cyber-danger bg-clip-text text-transparent">
                Cybersecurity Operations
              </span>
            </h1>
            
            <p className="text-base md:text-lg text-cyber-muted leading-relaxed text-left max-w-xl">
              Equip your enterprise perimeter with real-time AI security recommendation services, comprehensive threat telemetry logs, and dynamic cybersecurity educational tips databases.
            </p>

            {/* CTAs */}
            <div className="flex flex-wrap items-center gap-4 mt-2">
              <Link
                to="/register"
                className="px-6 py-3.5 rounded-xl bg-cyber-blue hover:bg-cyber-blue/80 text-cyber-bg font-bold text-sm tracking-wider uppercase transition-all hover:shadow-lg hover:shadow-cyber-blue/20 flex items-center gap-2"
              >
                <span>Initialize Console</span>
                <FiArrowRight className="w-4.5 h-4.5" />
              </Link>
              <Link
                to="/login"
                className="px-6 py-3.5 rounded-xl bg-cyber-card border border-white/10 hover:border-cyber-purple hover:bg-cyber-purple/5 text-cyber-text text-sm font-semibold tracking-wider uppercase transition-all"
              >
                Launch AI Assistant
              </Link>
            </div>
          </motion.div>

          {/* Hero Right Content: 3D Shield Illustration */}
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8 }}
            className="flex justify-center items-center relative py-10"
          >
            {/* Holographic Glowing rings */}
            <div className="absolute w-80 h-80 rounded-full border border-cyber-blue/20 animate-spin [animation-duration:12s] pointer-events-none" />
            <div className="absolute w-96 h-96 rounded-full border border-dashed border-cyber-purple/20 animate-spin [animation-duration:24s] reverse pointer-events-none" />
            <div className="absolute w-64 h-64 rounded-full bg-cyber-purple/5 blur-2xl pointer-events-none" />

            {/* Core Shield graphic */}
            <motion.div
              animate={{ y: [0, -12, 0] }}
              transition={{ repeat: Infinity, duration: 5, ease: "easeInOut" }}
              className="relative w-72 h-72 rounded-3xl bg-gradient-to-tr from-cyber-purple/20 via-cyber-blue/15 to-transparent border border-white/10 flex items-center justify-center shadow-2xl backdrop-blur-md"
            >
              {/* Dynamic shield graphic lines */}
              <svg className="w-48 h-48 text-cyber-blue glow-text-blue" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <path d="M12 8v8" strokeDasharray="3 3" />
                <path d="M9 11l3-3 3 3" />
              </svg>

              {/* Data streams floating tags */}
              <div className="absolute top-8 -right-8 glass-panel rounded-xl p-2.5 border-cyber-purple/30 shadow flex items-center gap-2">
                <FiCpu className="text-cyber-purple w-4.5 h-4.5" />
                <span className="text-[10px] font-mono tracking-widest text-cyber-text uppercase">LLM Core Active</span>
              </div>
              <div className="absolute bottom-10 -left-12 glass-panel rounded-xl p-2.5 border-cyber-blue/30 shadow flex items-center gap-2">
                <FiActivity className="text-cyber-blue w-4.5 h-4.5 animate-pulse" />
                <span className="text-[10px] font-mono tracking-widest text-cyber-text uppercase">Risk Index: 0.04</span>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 px-6 bg-cyber-sec relative">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-16 flex flex-col gap-3">
            <span className="text-cyber-blue font-bold text-xs uppercase tracking-widest">Capabilities Suite</span>
            <h2 className="text-3xl md:text-4xl font-bold text-white m-0">Zero-Trust Operational Controls</h2>
            <p className="text-sm text-cyber-muted leading-relaxed">
              Explore custom integrated features tailored to protect digital assets, isolate threat indicators, and train employees.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Feature 1 */}
            <div className="glass-panel border-white/5 p-8 rounded-2xl flex flex-col gap-4 hover:border-cyber-purple/20 transition-colors duration-300">
              <div className="w-12 h-12 rounded-xl bg-cyber-purple/10 border border-cyber-purple/20 flex items-center justify-center">
                <FiCpu className="w-6 h-6 text-cyber-purple" />
              </div>
              <h3 className="text-lg font-bold text-white m-0">AI Security Copilot</h3>
              <p className="text-sm text-cyber-muted leading-relaxed">
                Connect with our virtual chatbot using natural language queries to draft firewall security policies, analyze logs, and design network segments.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="glass-panel border-white/5 p-8 rounded-2xl flex flex-col gap-4 hover:border-cyber-blue/20 transition-colors duration-300">
              <div className="w-12 h-12 rounded-xl bg-cyber-blue/10 border border-cyber-blue/20 flex items-center justify-center">
                <FiBookOpen className="w-6 h-6 text-cyber-blue" />
              </div>
              <h3 className="text-lg font-bold text-white m-0">Dynamic Tips Matrix</h3>
              <p className="text-sm text-cyber-muted leading-relaxed">
                Generate dynamic, context-specific security training tips for personnel. Bookmark priority rules to review them instantly.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="glass-panel border-white/5 p-8 rounded-2xl flex flex-col gap-4 hover:border-cyber-purple/20 transition-colors duration-300">
              <div className="w-12 h-12 rounded-xl bg-cyber-purple/10 border border-cyber-purple/20 flex items-center justify-center">
                <FiGlobe className="w-6 h-6 text-cyber-purple" />
              </div>
              <h3 className="text-lg font-bold text-white m-0">HN Cybersecurity Ticker</h3>
              <p className="text-sm text-cyber-muted leading-relaxed">
                Track global threat advisories, post-mortems, and security releases synced automatically from Hacker News feeds.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* AI Chat Preview Section */}
      <section className="py-20 px-6 relative">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="flex flex-col gap-5">
            <span className="text-cyber-purple font-bold text-xs uppercase tracking-widest">Interactive Demonstration</span>
            <h2 className="text-3xl md:text-4xl font-bold text-white m-0 text-left">Query the Security Copilot</h2>
            <p className="text-sm text-cyber-muted leading-relaxed text-left">
              Type your security queries directly into our chat agent interface to generate mitigation workflows, isolate suspicious processes, and configure rules.
            </p>
            <div className="flex flex-col gap-3 text-sm text-cyber-muted mt-2 text-left">
              <div className="flex items-center gap-3"><FiTerminal className="text-cyber-purple" /> Simulated SSH firewall configurations</div>
              <div className="flex items-center gap-3"><FiShield className="text-cyber-blue" /> Secure credential rotation scripts</div>
            </div>
            <Link
              to="/login"
              className="px-5 py-3 rounded-xl bg-cyber-purple hover:bg-cyber-purple/80 text-white font-bold text-sm tracking-wider uppercase transition-colors self-start mt-2 cursor-pointer"
            >
              Test Chat Interface
            </Link>
          </div>

          {/* Chat Mock */}
          <div className="glass-panel border-white/5 rounded-2xl p-4 shadow-2xl relative">
            <div className="h-10 flex items-center justify-between border-b border-white/5 pb-2 mb-4">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-cyber-purple animate-pulse" />
                <span className="text-xs font-semibold text-cyber-text tracking-wider uppercase font-mono">CyberTips AI terminal v1.0</span>
              </div>
              <span className="text-[10px] text-cyber-muted font-mono">ENCRYPTED SOCKET ACTIVE</span>
            </div>
            
            <div className="flex flex-col gap-4 text-xs font-sans text-left max-h-72 overflow-y-auto no-scrollbar">
              <div className="p-3 bg-cyber-card border border-white/5 rounded-xl self-end max-w-[80%] text-cyber-text">
                How do I verify if our web app is vulnerable to credentials brute forcing?
              </div>
              <div className="p-3 bg-white/5 border border-white/5 rounded-xl self-start max-w-[80%] text-cyber-muted leading-relaxed">
                <span className="text-cyber-purple font-semibold block mb-1">CyberTips AI Copilot:</span>
                Evaluate the endpoint using three verification steps: <br />
                1. Check if the login routes enforce strict rate limiting.<br />
                2. Audit authentication logs for high volumes of failures from single IP blocks.<br />
                3. Verify if MFA is required on credentials mismatches.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Cybersecurity Tips Preview Section */}
      <section className="py-20 px-6 bg-cyber-sec relative">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-12 flex flex-col gap-3">
            <span className="text-cyber-blue font-bold text-xs uppercase tracking-widest">Interactive Tips Widget</span>
            <h2 className="text-3xl md:text-4xl font-bold text-white m-0">Security Guidelines Generator</h2>
            <p className="text-sm text-cyber-muted leading-relaxed">
              Toggle categories below to preview critical actionable protocols for securing user accounts and equipment.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-stretch">
            {/* Category tabs */}
            <div className="flex flex-col gap-3">
              {Object.keys(featureTips).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`p-4 rounded-xl text-left font-bold text-sm tracking-wider uppercase transition-all flex items-center justify-between border cursor-pointer ${
                    activeTab === tab
                      ? 'bg-cyber-blue/15 text-cyber-blue border-cyber-blue/30 shadow shadow-cyber-blue/5'
                      : 'bg-cyber-bg/40 text-cyber-muted border-transparent hover:bg-white/5 hover:text-cyber-text'
                  }`}
                >
                  <span>{tab} Defense</span>
                  <FiArrowRight />
                </button>
              ))}
            </div>

            {/* Tip Display Card */}
            <div className="lg:col-span-2 glass-panel border-white/5 rounded-2xl p-8 flex flex-col justify-between shadow-2xl relative min-h-[220px]">
              <div className="absolute top-0 left-0 w-full h-[2px] bg-cyber-blue/30" />
              
              <div className="flex flex-col gap-4 text-left">
                <span className="text-xs text-cyber-blue uppercase font-mono tracking-widest">PROTOCOL ADVISORY</span>
                <h3 className="text-xl font-bold text-white m-0">{featureTips[activeTab].title}</h3>
                <p className="text-sm text-cyber-muted leading-relaxed">{featureTips[activeTab].details}</p>
              </div>

              <div className="flex items-center justify-between border-t border-white/5 pt-4 mt-6 text-xs font-mono">
                <span className="text-cyber-success font-semibold">{featureTips[activeTab].impact}</span>
                <span className="text-cyber-muted">Status: Vetted</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Cybersecurity News Preview Section */}
      <section className="py-20 px-6 relative">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-16 flex flex-col gap-3">
            <span className="text-cyber-purple font-bold text-xs uppercase tracking-widest">Global Intelligence Feed</span>
            <h2 className="text-3xl md:text-4xl font-bold text-white m-0">Recent Threat Bulletins</h2>
            <p className="text-sm text-cyber-muted leading-relaxed">
              Latest security leaks and updates pulled directly from Hacker News feeds.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-left">
            <div className="glass-panel border-white/5 p-6 rounded-2xl flex flex-col justify-between hover:border-cyber-purple/20 transition-all">
              <div className="flex flex-col gap-3">
                <span className="text-[10px] text-cyber-purple font-mono uppercase tracking-widest">Hacker News Ticker</span>
                <h4 className="text-base font-bold text-white leading-snug m-0">
                  Critical Zero-Day Vulnerability Found in Linux Kernel OpenSSH Implementations
                </h4>
                <p className="text-xs text-cyber-muted leading-relaxed">
                  Security researchers report remote unauthenticated code execution threat on server deployments.
                </p>
              </div>
              <div className="flex items-center justify-between mt-6 text-[10px] text-cyber-muted">
                <span>Score: 342 points</span>
                <span>2 hours ago</span>
              </div>
            </div>

            <div className="glass-panel border-white/5 p-6 rounded-2xl flex flex-col justify-between hover:border-cyber-blue/20 transition-all">
              <div className="flex flex-col gap-3">
                <span className="text-[10px] text-cyber-blue font-mono uppercase tracking-widest">Hacker News Ticker</span>
                <h4 className="text-base font-bold text-white leading-snug m-0">
                  Ransomware Gang Claims Attack on Global Infrastructure Managed Services Provider
                </h4>
                <p className="text-xs text-cyber-muted leading-relaxed">
                  Attackers claim extraction of credentials data. Systems isolated for audit procedures.
                </p>
              </div>
              <div className="flex items-center justify-between mt-6 text-[10px] text-cyber-muted">
                <span>Score: 189 points</span>
                <span>8 hours ago</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="py-20 px-6 bg-cyber-sec relative">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="relative flex justify-center py-10"
          >
            <div className="absolute w-72 h-72 rounded-full bg-cyber-purple/10 blur-[80px] pointer-events-none" />

            <div className="glass-panel border-white/5 rounded-2xl p-6 shadow-2xl text-left max-w-sm border-cyber-purple/20">
              <h4 className="text-xs font-bold text-cyber-purple uppercase tracking-widest mb-3 flex items-center gap-2">
                ABOUT CYBERTIPS AI
              </h4>
              <h3 className="text-lg font-bold text-white">Empowering Smarter Cybersecurity Decisions</h3>
              <p className="text-sm text-cyber-muted mt-3 leading-relaxed">
                CyberTips AI is an intelligent cybersecurity platform designed to help users stay informed, protected, and prepared against evolving digital threats.
              </p>

              <p className="text-sm text-cyber-muted mt-3 leading-relaxed">
                By combining AI-powered guidance, real-time security news, practical cybersecurity tips, and interactive threat analysis, CyberTips AI transforms complex security information into clear, actionable insights.
              </p>
            </div>
          </motion.div>

          <div className="flex flex-col gap-6 text-left">
            <p className="text-sm text-cyber-muted leading-relaxed">
              Whether users are learning security best practices, monitoring emerging threats, researching vulnerabilities, or seeking expert cybersecurity recommendations, CyberTips AI provides a centralized and intelligent security experience.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="glass-panel border-white/5 p-5 rounded-2xl shadow-md">
                <h4 className="text-xs font-bold text-cyber-blue uppercase tracking-widest mb-3">Feature Highlights</h4>
                <ul className="text-sm text-cyber-muted flex flex-col gap-2 list-inside">
                  <li className="flex items-center gap-3"><FiAward className="w-4 h-4 text-cyber-purple" /> AI-Powered Cybersecurity Assistant</li>
                  <li className="flex items-center gap-3"><FiGlobe className="w-4 h-4 text-cyber-blue" /> Real-Time Threat Intelligence & News</li>
                  <li className="flex items-center gap-3"><FiBookOpen className="w-4 h-4 text-cyber-blue" /> Practical Security Tips & Awareness</li>
                  <li className="flex items-center gap-3"><FiShield className="w-4 h-4 text-cyber-purple" /> Vulnerability & Risk Insights</li>
                </ul>
              </div>

              <div className="glass-panel border-white/5 p-5 rounded-2xl shadow-md">
                <h4 className="text-xs font-bold text-cyber-blue uppercase tracking-widest mb-3">More Capabilities</h4>
                <ul className="text-sm text-cyber-muted flex flex-col gap-2 list-inside">
                  <li className="flex items-center gap-3"><FiBookmark className="w-4 h-4 text-cyber-purple" /> Bookmark & Knowledge Management</li>
                  <li className="flex items-center gap-3"><FiCpu className="w-4 h-4 text-cyber-blue" /> Secure User Experience</li>
                </ul>
              </div>
            </div>

            <p className="text-xs text-cyber-muted mt-2">The design remains modern, professional, and consistent with the CyberTips dark cybersecurity theme.</p>
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="py-20 px-6 relative">
        <div className="max-w-xl mx-auto text-center">
          <span className="text-cyber-purple font-bold text-xs uppercase tracking-widest mb-3 block">Communications Channel</span>
          <h2 className="text-3xl font-bold text-white mb-6 mt-0">Contact Security Advisors</h2>
          <p className="text-sm text-cyber-muted mb-10 leading-relaxed">
            Have questions regarding operational features or enterprise licensing? Broadcast your message securely.
          </p>

          <form onSubmit={handleContactSubmit} className="glass-panel border-white/5 rounded-2xl p-8 flex flex-col gap-4 text-left shadow-2xl relative">
            <div className="absolute top-0 left-0 w-full h-[2px] bg-cyber-purple/30" />

            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-cyber-muted uppercase tracking-wider">Identity Name</label>
              <input
                type="text"
                required
                value={contactForm.name}
                onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                placeholder="Name"
                className="w-full px-4 py-2.5 rounded-xl bg-cyber-bg border border-white/10 text-cyber-text text-sm focus:outline-none focus:border-cyber-purple transition-all"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-cyber-muted uppercase tracking-wider">Secure Email</label>
              <input
                type="email"
                required
                value={contactForm.email}
                onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                placeholder="name@company.com"
                className="w-full px-4 py-2.5 rounded-xl bg-cyber-bg border border-white/10 text-cyber-text text-sm focus:outline-none focus:border-cyber-purple transition-all"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-cyber-muted uppercase tracking-wider">Inquiry Message</label>
              <textarea
                required
                rows={4}
                value={contactForm.message}
                onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                placeholder="Enter details..."
                className="w-full px-4 py-2.5 rounded-xl bg-cyber-bg border border-white/10 text-cyber-text text-sm focus:outline-none focus:border-cyber-purple transition-all"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 mt-4 rounded-xl bg-cyber-purple hover:bg-cyber-purple/80 text-white font-bold text-sm tracking-wider uppercase transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <FiSend className="w-4 h-4" />
              <span>{submitting ? 'Broadcasting...' : 'Broadcast Message'}</span>
            </button>
          </form>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default LandingPage;
