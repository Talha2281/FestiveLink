import React, { useCallback, useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { LandingPage } from './pages/LandingPage';
import { GeneratorPage } from './pages/GeneratorPage';
import { PublicCardPage } from './pages/PublicCardPage';
import { TeamCardPage } from './pages/TeamCardPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { NotFoundPage } from './pages/NotFoundPage';

function AppRouter() {
  const { isAuthenticated } = useAuth();
  const [locationPath, setLocationPath] = useState<string>(() => {
    if (typeof window === 'undefined') return '/';
    return window.location.pathname + window.location.search;
  });

  useEffect(() => {
    const onPopState = () => {
      setLocationPath(window.location.pathname + window.location.search);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((nextPath: string) => {
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', nextPath);
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    setLocationPath(nextPath);
  }, []);

  const [pathname, search = ''] = locationPath.split('?');
  const searchParams = new URLSearchParams(search);

  // Route matching
  if (pathname === '/' || pathname === '') {
    return <LandingPage onNavigate={navigate} />;
  }

  if (pathname === '/create') {
    const initialThemeId = searchParams.get('theme') || undefined;
    const initialCategory = (searchParams.get('category') as import('./types').OccasionCategorySlug | null) || undefined;
    const initialMode = searchParams.get('mode') === 'bulk' ? 'bulk' : undefined;
    return (
      <GeneratorPage
        onNavigate={navigate}
        initialCategory={initialCategory}
        initialThemeId={initialThemeId}
        initialMode={initialMode}
      />
    );
  }

  if (pathname === '/team-card' || pathname.startsWith('/team-card/')) {
    const rawSlug =
      pathname === '/team-card'
        ? 'demo-team-birthday'
        : pathname.slice('/team-card/'.length).split('/')[0] || 'demo-team-birthday';
    const accessKey = searchParams.get('access');
    return (
      <TeamCardPage
        slugParam={rawSlug}
        accessKeyParam={accessKey}
        onNavigate={navigate}
      />
    );
  }

  if (pathname.startsWith('/card/')) {
    const slug = pathname.slice('/card/'.length).split('/')[0];
    if (!slug) {
      return <NotFoundPage onNavigate={navigate} />;
    }
    return <PublicCardPage slug={slug} onNavigate={navigate} />;
  }

  if (pathname === '/admin/login') {
    if (isAuthenticated) {
      return <AdminDashboardPage onNavigate={navigate} />;
    }
    return <AdminLoginPage onNavigate={navigate} />;
  }

  if (pathname === '/admin') {
    if (!isAuthenticated) {
      return <AdminLoginPage onNavigate={navigate} />;
    }
    return <AdminDashboardPage onNavigate={navigate} />;
  }

  return <NotFoundPage onNavigate={navigate} />;
}

export default function App() {
  return (
    <AuthProvider>
      <AppRouter />
    </AuthProvider>
  );
}
