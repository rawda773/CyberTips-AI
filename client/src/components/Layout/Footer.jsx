import { Link } from 'react-router-dom';
import { FiShield, FiMail, FiGithub, FiTwitter, FiLinkedin } from 'react-icons/fi';

const Footer = () => {
  const handleNewsletterSubmit = (e) => {
    e.preventDefault();
    alert('Thank you for subscribing to CyberTips AI newsletters! (Simulated)');
    e.target.reset();
  };

  return (
    <footer className="bg-cyber-sec border-t border-white/5 pt-16 pb-8">
      <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-4 gap-10 mb-12">
        {/* Brand column */}
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyber-purple to-cyber-blue flex items-center justify-center">
              <FiShield className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-lg tracking-wider text-white">CYBERTIPS AI</span>
          </div>
          <p className="text-sm text-cyber-muted leading-relaxed">
            Enterprise-grade, AI-driven threat mitigation recommendations and cybersecurity education in one premium SaaS dashboard.
          </p>
          <div className="flex items-center gap-4 mt-2">
            <a href="#" className="text-cyber-muted hover:text-cyber-blue transition-colors"><FiTwitter className="w-5 h-5" /></a>
            <a href="#" className="text-cyber-muted hover:text-cyber-purple transition-colors"><FiLinkedin className="w-5 h-5" /></a>
            <a href="#" className="text-cyber-muted hover:text-cyber-text transition-colors"><FiGithub className="w-5 h-5" /></a>
          </div>
        </div>

        {/* Links Column 1 */}
        <div className="flex flex-col gap-4">
          <h4 className="text-white font-semibold text-sm tracking-wider uppercase">Platform</h4>
          <ul className="flex flex-col gap-2.5 text-sm">
            <li><Link to="/login" className="text-cyber-muted hover:text-cyber-blue transition-colors">AI Threat Chatbot</Link></li>
            <li><Link to="/login" className="text-cyber-muted hover:text-cyber-blue transition-colors">Tips Database</Link></li>
            <li><Link to="/login" className="text-cyber-muted hover:text-cyber-blue transition-colors">Hacker News Ticker</Link></li>
            <li><Link to="/login" className="text-cyber-muted hover:text-cyber-blue transition-colors">SaaS Admin Panel</Link></li>
          </ul>
        </div>

        {/* Links Column 2 */}
        <div className="flex flex-col gap-4">
          <h4 className="text-white font-semibold text-sm tracking-wider uppercase">Company</h4>
          <ul className="flex flex-col gap-2.5 text-sm">
            <li><a href="#about" className="text-cyber-muted hover:text-cyber-blue transition-colors">About Our AI</a></li>
            <li><a href="#features" className="text-cyber-muted hover:text-cyber-blue transition-colors">Security Controls</a></li>
            <li><a href="#" className="text-cyber-muted hover:text-cyber-blue transition-colors">Privacy Policy</a></li>
            <li><a href="#" className="text-cyber-muted hover:text-cyber-blue transition-colors">Terms of Service</a></li>
          </ul>
        </div>

        {/* Newsletter Column */}
        <div className="flex flex-col gap-4">
          <h4 className="text-white font-semibold text-sm tracking-wider uppercase">Stay Updated</h4>
          <p className="text-sm text-cyber-muted leading-relaxed">
            Get the latest threat alerts and vulnerability reports straight to your inbox weekly.
          </p>
          <form onSubmit={handleNewsletterSubmit} className="flex gap-2">
            <div className="relative flex-1">
              <FiMail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-cyber-muted w-4 h-4" />
              <input
                type="email"
                required
                placeholder="Enter work email"
                className="w-full pl-10 pr-3 py-2 rounded-xl bg-cyber-bg border border-white/10 text-cyber-text text-sm focus:outline-none focus:border-cyber-purple transition-colors"
              />
            </div>
            <button
              type="submit"
              className="px-4 rounded-xl bg-cyber-purple hover:bg-cyber-purple/80 text-white text-sm font-medium transition-colors cursor-pointer"
            >
              Subscribe
            </button>
          </form>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 border-t border-white/5 pt-8 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-cyber-muted">
        <span>© {new Date().getFullYear()} CyberTips AI. All operations protected by AES-256 standard encryption.</span>
        <div className="flex items-center gap-6">
          <a href="#" className="hover:text-cyber-text transition-colors">Trust Center</a>
          <a href="#" className="hover:text-cyber-text transition-colors">GDPR Compliance</a>
          <a href="#" className="hover:text-cyber-text transition-colors">SOC2 Status</a>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
