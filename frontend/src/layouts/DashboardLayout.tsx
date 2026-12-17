/**
 * Responsive portal layout shared by Patient, Doctor, and Admin dashboards (ADR-017, ADR-019).
 * Provides a persistent desktop sidebar and a slide-over mobile drawer.
 */
import {
  BriefcaseMedical,
  CalendarCheck2,
  CalendarClock,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Search,
  ShieldCheck,
  Stethoscope,
  Sun,
  Tags,
  UserCircle,
  Users,
  X,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Badge, Button } from '../components/ui/Primitives';
import { useAuth } from '../context/useAuth';
import { useTheme } from '../context/useTheme';
import { type UserRole } from '../types/api';

interface NavItem {
  to: string;
  label: string;
  icon: ReactNode;
}

const ROLE_NAV_ITEMS: Record<UserRole, NavItem[]> = {
  patient: [
    { to: '/patient/appointments', label: 'My Appointments', icon: <CalendarCheck2 className="h-4 w-4" /> },
    { to: '/doctors', label: 'Find a Doctor', icon: <Search className="h-4 w-4" /> },
    { to: '/patient/profile', label: 'My Profile', icon: <UserCircle className="h-4 w-4" /> },
  ],
  doctor: [
    { to: '/doctor/dashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
    { to: '/doctor/appointments', label: 'Appointments', icon: <CalendarCheck2 className="h-4 w-4" /> },
    { to: '/doctor/slots', label: 'Availability Slots', icon: <CalendarClock className="h-4 w-4" /> },
    { to: '/doctor/services', label: 'Services & Fees', icon: <BriefcaseMedical className="h-4 w-4" /> },
    { to: '/doctor/profile', label: 'Doctor Profile', icon: <UserCircle className="h-4 w-4" /> },
  ],
  admin: [
    { to: '/admin/dashboard', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
    { to: '/admin/doctors', label: 'Doctor Verification', icon: <ShieldCheck className="h-4 w-4" /> },
    { to: '/admin/specialties', label: 'Specialties', icon: <Tags className="h-4 w-4" /> },
    { to: '/admin/users', label: 'Users', icon: <Users className="h-4 w-4" /> },
    { to: '/admin/appointments', label: 'Appointments', icon: <CalendarCheck2 className="h-4 w-4" /> },
  ],
};

export function DashboardLayout() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (!user) return null;
  const navItems = ROLE_NAV_ITEMS[user.role];

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  const renderNavLinks = (onNavigate?: () => void) => (
    <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Portal navigation">
      {navItems.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          onClick={onNavigate}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
              isActive
                ? 'bg-sidebar-primary text-sidebar-primary-foreground shadow-2xs font-semibold'
                : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
            }`
          }
        >
          {item.icon}
          <span>{item.label}</span>
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar lg:flex">
        <div className="flex h-16 items-center justify-between border-b border-sidebar-border px-5">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Stethoscope className="h-4 w-4" />
            </span>
            <span className="text-base font-bold">Dokinta</span>
          </Link>
          <Badge tone="primary">{user.role}</Badge>
        </div>

        {renderNavLinks()}

        <div className="border-t border-sidebar-border p-4">
          <div className="mb-3 truncate">
            <p className="truncate text-sm font-semibold text-foreground">{user.fullName}</p>
            <p className="truncate text-xs text-muted-foreground">{user.email}</p>
          </div>
          <Button variant="outline" size="sm" className="w-full" onClick={handleLogout}>
            <LogOut className="h-4 w-4" />
            Sign out
          </Button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 flex w-72 flex-col bg-sidebar shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-sidebar-border px-4">
              <Link
                to="/"
                onClick={() => setSidebarOpen(false)}
                className="flex items-center gap-2 font-bold"
              >
                <Stethoscope className="h-5 w-5" />
                <span>Dokinta</span>
              </Link>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close sidebar"
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-accent"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderNavLinks(() => setSidebarOpen(false))}
            <div className="border-t border-sidebar-border p-4">
              <Button variant="outline" size="sm" className="w-full" onClick={logout}>
                <LogOut className="h-4 w-4" />
                Sign out
              </Button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-background/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              className="rounded-lg border border-border p-2 text-foreground hover:bg-accent lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Link
              to="/doctors"
              className="text-xs font-medium text-muted-foreground hover:text-foreground sm:text-sm"
            >
              Browse Public Directory →
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              className="rounded-lg border border-border p-2 text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
