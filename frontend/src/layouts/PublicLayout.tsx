/**
 * Public application shell featuring responsive navigation, theme toggle, and clean footer.
 */
import { Menu, Moon, Stethoscope, Sun, X } from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Button } from '../components/ui/Primitives';
import { useAuth } from '../context/useAuth';
import { useTheme } from '../context/useTheme';
import { getRoleHomePath } from '../utils/format';

export function PublicLayout() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium transition-colors ${
      isActive ? 'text-foreground font-semibold' : 'text-muted-foreground hover:text-foreground'
    }`;

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
              <Stethoscope className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="text-lg font-bold tracking-tight">Dokinta</span>
          </Link>

          <nav className="hidden items-center gap-7 md:flex" aria-label="Main navigation">
            <NavLink to="/doctors" className={navLinkClass}>
              Find Doctors
            </NavLink>
            <NavLink to="/services" className={navLinkClass}>
              Consultation Services
            </NavLink>
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              className="rounded-lg border border-border p-2 text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {user ? (
              <>
                <Link to={getRoleHomePath(user.role)}>
                  <Button variant="secondary" size="sm">
                    My Portal
                  </Button>
                </Link>
                <Button variant="ghost" size="sm" onClick={logout}>
                  Sign out
                </Button>
              </>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    Sign in
                  </Button>
                </Link>
                <Link to="/register">
                  <Button variant="primary" size="sm">
                    Get Started
                  </Button>
                </Link>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 md:hidden">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="rounded-lg border border-border p-2 text-muted-foreground hover:bg-accent"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="rounded-lg border border-border p-2 text-foreground hover:bg-accent"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-border bg-card px-4 py-4 md:hidden">
            <div className="flex flex-col gap-3">
              <NavLink
                to="/doctors"
                className={navLinkClass}
                onClick={() => setMobileMenuOpen(false)}
              >
                Find Doctors
              </NavLink>
              <NavLink
                to="/services"
                className={navLinkClass}
                onClick={() => setMobileMenuOpen(false)}
              >
                Consultation Services
              </NavLink>
              <div className="mt-2 flex flex-col gap-2 border-t border-border pt-3">
                {user ? (
                  <>
                    <Link
                      to={getRoleHomePath(user.role)}
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      <Button className="w-full" variant="primary" size="sm">
                        Open {user.role} portal
                      </Button>
                    </Link>
                    <Button
                      className="w-full"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        logout();
                        setMobileMenuOpen(false);
                      }}
                    >
                      Sign out
                    </Button>
                  </>
                ) : (
                  <>
                    <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                      <Button className="w-full" variant="outline" size="sm">
                        Sign in
                      </Button>
                    </Link>
                    <Link to="/register" onClick={() => setMobileMenuOpen(false)}>
                      <Button className="w-full" variant="primary" size="sm">
                        Create account
                      </Button>
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-border bg-card/60 py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-xs text-muted-foreground sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 font-medium text-foreground">
            <Stethoscope className="h-4 w-4" aria-hidden="true" />
            <span>Dokinta Consultation Booking Platform</span>
          </div>
          <p>Conflict-free doctor discovery, real-time slot scheduling, and verified medical care.</p>
        </div>
      </footer>
    </div>
  );
}
