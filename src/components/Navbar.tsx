import { LogIn, LogOut, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { LOGO_PATH } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

export type PortalTab = 'tests' | 'notes' | 'jobs' | 'syllabus' | 'admin';

interface NavbarProps {
  activeTab: PortalTab;
  onSelectTab: (tab: PortalTab) => void;
  userEmail: string | null;
  userName: string | null;
  isAdmin: boolean;
  onLogin: () => void;
  onLogout: () => void;
}

export function Navbar({
  activeTab,
  onSelectTab,
  userEmail,
  userName,
  isAdmin,
  onLogin,
  onLogout,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: { id: PortalTab; label: string }[] = [
    { id: 'tests', label: 'Mock Tests' },
    { id: 'notes', label: 'Notes & Books' },
    { id: 'jobs', label: 'Jobs' },
    { id: 'syllabus', label: 'Syllabus' },
    { id: 'admin', label: isAdmin ? 'Admin Panel' : 'Teacher Login' },
  ];

  const handleNavClick = (tab: PortalTab) => {
    onSelectTab(tab);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Lockup */}
        <button
          type="button"
          onClick={() => handleNavClick('tests')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#2E7D20] rounded-md"
        >
          <img
            src={LOGO_PATH}
            alt="Agri Lakshya Logo"
            referrerPolicy="no-referrer"
            className="h-9 w-9 rounded object-cover border border-slate-200 bg-white"
          />
          <span className="text-lg font-bold tracking-tight text-[#1A2327] whitespace-nowrap shrink-0">
            Agri <span className="text-[#2E7D20]">Lakshya</span>
          </span>
        </button>

        {/* Zone 2: Clean Single-Line Text Navigation */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`py-5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'border-[#2E7D20] text-[#1A2327] font-semibold'
                    : 'border-transparent text-slate-600 hover:text-[#1A2327] hover:border-slate-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          {userEmail ? (
            <button
              type="button"
              onClick={onLogout}
              title={`Signed in as ${userEmail}`}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#1A2327] bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <span className="max-w-[130px] truncate">{userName || userEmail}</span>
              <LogOut className="w-3.5 h-3.5 text-slate-600" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onLogin}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#1A2327] hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle Menu"
            className="md:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium ${
                activeTab === item.id
                  ? 'bg-[#EEF7EC] text-[#2E7D20] font-semibold'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              {item.label}
            </button>
          ))}
          <div className="pt-2 border-t border-slate-100 space-y-2">
            {userEmail ? (
              <button
                type="button"
                onClick={() => {
                  onLogout();
                  setMobileMenuOpen(false);
                }}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 bg-slate-100"
              >
                <span className="truncate">{userName || userEmail}</span>
                <span className="text-xs text-slate-500">Sign Out</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onLogin();
                  setMobileMenuOpen(false);
                }}
                className="w-full py-2.5 px-4 rounded-lg text-sm font-semibold text-white bg-[#1A2327]"
              >
                Sign In with Google
              </button>
            )}
            <PWAInstallButton compact />
          </div>
        </div>
      )}
    </header>
  );
}
