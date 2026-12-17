import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { FileTextIcon } from './Icons';

interface LayoutProps {
  variant?: 'wide' | 'editor' | 'read';
  children: ReactNode;
}

export function Layout({ variant = 'wide', children }: LayoutProps) {
  const mainClass =
    variant === 'editor' ? 'main main--editor' : variant === 'read' ? 'main main--read' : 'main';

  return (
    <div className="shell">
      <header className="topbar">
        <div className="topbar-inner">
          <Link to="/" className="brand" aria-label="Post Article — All Posts">
            <span className="brand-icon" aria-hidden="true">
              <FileTextIcon />
            </span>
            <span>Post Article</span>
          </Link>

          <nav className="nav" aria-label="Primary">
            <NavLink to="/" end className={({ isActive }) => (isActive ? 'nav-link is-active' : 'nav-link')}>
              All Posts
            </NavLink>
            <NavLink to="/new" className={({ isActive }) => (isActive ? 'nav-link is-active' : 'nav-link')}>
              Add New
            </NavLink>
            <NavLink to="/preview" className={({ isActive }) => (isActive ? 'nav-link is-active' : 'nav-link')}>
              Preview
            </NavLink>
          </nav>
        </div>
      </header>

      <main className={mainClass}>{children}</main>
    </div>
  );
}
