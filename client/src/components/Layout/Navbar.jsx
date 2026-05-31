import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { FiShield, FiMenu, FiX, FiCpu } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 20) {
        setScrolled(true);
      } else {
        setScrolled(false);
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleNavClick = (sectionId) => {
    setIsOpen(false);
    if (location.pathname !== '/') {
      navigate('/', { state: { scrollTo: sectionId } });
    } else {
      const element = document.getElementById(sectionId);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  const dashboardRoute = user?.role === 'admin' ? '/admin' : '/dashboard';

  return (
    <nav
      className={`fixed top-0 left-0 w-full z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-cyber-bg/80 backdrop-blur-md border-b border-white/5 py-4 shadow-lg'
          : 'bg-transparent py-6'
      }`}
    >
      <div className="max-w-7xl mx-auto px-6 flex items-center justify-between">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 group">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyber-purple to-cyber-blue flex items-center justify-center shadow-lg shadow-cyber-purple/20 group-hover:scale-105 transition-transform">
            <FiShield className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-xl tracking-wider bg-gradient-to-r from-white via-cyber-blue to-cyber-purple bg-clip-text text-transparent">
            CYBERTIPS AI
          </span>
        </Link>

        {/* Desktop Navigation */}
        <div className="hidden md:flex items-center gap-8">
          <button onClick={() => handleNavClick('home')} className="text-cyber-muted hover:text-cyber-blue transition-colors text-sm font-medium cursor-pointer">
            Home
          </button>
          <button onClick={() => handleNavClick('features')} className="text-cyber-muted hover:text-cyber-blue transition-colors text-sm font-medium cursor-pointer">
            Features
          </button>
          <button onClick={() => handleNavClick('about')} className="text-cyber-muted hover:text-cyber-blue transition-colors text-sm font-medium cursor-pointer">
            About
          </button>
          <button onClick={() => handleNavClick('contact')} className="text-cyber-muted hover:text-cyber-blue transition-colors text-sm font-medium cursor-pointer">
            Contact
          </button>
        </div>

        {/* CTA Buttons */}
        <div className="hidden md:flex items-center gap-4">
          {isAuthenticated ? (
            <Link
              to={dashboardRoute}
              className="px-5 py-2.5 rounded-xl bg-cyber-purple text-white text-sm font-medium hover:bg-cyber-purple/80 transition-colors shadow-lg shadow-cyber-purple/20 flex items-center gap-2"
            >
              <FiCpu className="w-4 h-4" /> Console
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="text-cyber-muted hover:text-cyber-text text-sm font-medium transition-colors"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="px-5 py-2.5 rounded-xl bg-cyber-blue hover:bg-cyber-blue/80 text-cyber-bg font-bold text-sm transition-all hover:shadow-lg hover:shadow-cyber-blue/20"
              >
                Register
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Toggle */}
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="md:hidden text-cyber-text p-1 hover:bg-white/5 rounded-lg transition-colors"
        >
          {isOpen ? <FiX className="w-6 h-6" /> : <FiMenu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Menu */}
      {isOpen && (
        <div className="md:hidden absolute top-full left-0 w-full bg-cyber-bg border-b border-white/5 px-6 py-6 flex flex-col gap-6 shadow-xl backdrop-blur-lg">
          <button onClick={() => handleNavClick('home')} className="text-left text-cyber-muted hover:text-cyber-blue transition-colors text-base font-medium">
            Home
          </button>
          <button onClick={() => handleNavClick('features')} className="text-left text-cyber-muted hover:text-cyber-blue transition-colors text-base font-medium">
            Features
          </button>
          <button onClick={() => handleNavClick('about')} className="text-left text-cyber-muted hover:text-cyber-blue transition-colors text-base font-medium">
            About
          </button>
          <button onClick={() => handleNavClick('contact')} className="text-left text-cyber-muted hover:text-cyber-blue transition-colors text-base font-medium">
            Contact
          </button>

          <hr className="border-white/5" />

          {isAuthenticated ? (
            <Link
              to={dashboardRoute}
              onClick={() => setIsOpen(false)}
              className="w-full text-center py-3 rounded-xl bg-cyber-purple text-white text-base font-medium"
            >
              Go to Console
            </Link>
          ) : (
            <div className="flex flex-col gap-4">
              <Link
                to="/login"
                onClick={() => setIsOpen(false)}
                className="w-full text-center py-3 rounded-xl border border-white/10 text-cyber-text text-base font-medium"
              >
                Login
              </Link>
              <Link
                to="/register"
                onClick={() => setIsOpen(false)}
                className="w-full text-center py-3 rounded-xl bg-cyber-blue text-cyber-bg font-bold text-base"
              >
                Register
              </Link>
            </div>
          )}
        </div>
      )}
    </nav>
  );
};

export default Navbar;
