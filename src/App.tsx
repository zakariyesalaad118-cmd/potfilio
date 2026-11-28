/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Component, ErrorInfo, ReactNode, useEffect, useRef, useState } from 'react';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DataProvider, useData } from './context/DataContext';
import { Navbar, PublicRoute } from './components/public/Navbar';
import { Footer } from './components/public/Footer';
import { HomePage } from './pages/public/HomePage';
import { AboutPage } from './pages/public/AboutPage';
import { ProjectsPage } from './pages/public/ProjectsPage';
import { ProjectDetailPage } from './pages/public/ProjectDetailPage';
import { SkillsPage } from './pages/public/SkillsPage';
import { ContactPage } from './pages/public/ContactPage';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminLayout, AdminSection } from './components/admin/AdminLayout';
import { AdminOverviewPage } from './pages/admin/AdminOverviewPage';
import { AdminProjectsPage } from './pages/admin/AdminProjectsPage';
import { AdminMonitoringPage } from './pages/admin/AdminMonitoringPage';
import { AdminClientsPage } from './pages/admin/AdminClientsPage';
import { AdminMessagesPage } from './pages/admin/AdminMessagesPage';
import { AdminAnalyticsPage } from './pages/admin/AdminAnalyticsPage';
import { AdminSkillsPage } from './pages/admin/AdminSkillsPage';
import { AdminProfileSettingsPage } from './pages/admin/AdminProfileSettingsPage';
import { AdminWebsiteSettingsPage } from './pages/admin/AdminWebsiteSettingsPage';
import { Project } from './types/hub';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class ErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected application error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application error boundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#030712] px-4">
          <div className="max-w-md w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#091124] p-8 text-center shadow-xl">
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Something went wrong
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 px-5 py-2.5 text-sm font-semibold rounded-xl bg-blue-600 text-white hover:bg-blue-500 transition-colors cursor-pointer"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function AppShell() {
  const { isAdmin, loading: authLoading } = useAuth();
  const { websiteSettings, recordPortfolioVisit, projects } = useData();

  const [mode, setMode] = useState<'public' | 'admin'>(() =>
    typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')
      ? 'admin'
      : 'public'
  );
  const [publicRoute, setPublicRoute] = useState<PublicRoute>('home');
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [adminSection, setAdminSection] = useState<AdminSection>('dashboard');
  const visitedPathsRef = useRef<Set<string>>(new Set());

  // Sync document title & meta description with Website Settings
  useEffect(() => {
    const title =
      websiteSettings.metaTitle?.trim() ||
      `${websiteSettings.siteTitle || 'MY DIGITAL HUB'} — ${websiteSettings.tagline || 'One Place. All My Digital Projects.'}`;
    document.title = title;

    if (websiteSettings.metaDescription) {
      const metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc) {
        metaDesc.setAttribute('content', websiteSettings.metaDescription);
      }
    }
  }, [websiteSettings]);

  // Keep selectedProject synced if updated in Firestore
  useEffect(() => {
    if (!selectedProject) return;
    const fresh = projects.find((p) => p.id === selectedProject.id);
    if (fresh && fresh !== selectedProject) {
      setSelectedProject(fresh);
    }
  }, [projects, selectedProject]);

  // Record real public portfolio visits (deduped per path per session)
  useEffect(() => {
    if (mode !== 'public') return;
    const visitKey =
      publicRoute === 'project-detail' && selectedProject
        ? `/projects/${selectedProject.slug}`
        : publicRoute === 'home'
        ? '/'
        : `/${publicRoute}`;

    if (!visitedPathsRef.current.has(visitKey)) {
      visitedPathsRef.current.add(visitKey);
      recordPortfolioVisit(visitKey);
    }
  }, [mode, publicRoute, selectedProject, recordPortfolioVisit]);

  const navigatePublic = (route: PublicRoute) => {
    setPublicRoute(route);
    if (route !== 'project-detail') {
      setSelectedProject(null);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectProject = (project: Project) => {
    setSelectedProject(project);
    setPublicRoute('project-detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openAdmin = () => {
    setMode('admin');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const exitToPortfolio = () => {
    setMode('public');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  if (mode === 'admin') {
    if (authLoading) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#030712]">
          <div className="text-center">
            <div className="w-10 h-10 rounded-full border-2 border-cyan-500 border-t-transparent animate-spin mx-auto" />
            <p className="mt-4 text-sm font-medium text-slate-600 dark:text-slate-400">
              Verifying administrator session...
            </p>
          </div>
        </div>
      );
    }

    if (!isAdmin) {
      return <AdminLoginPage onBackToPortfolio={exitToPortfolio} />;
    }

    return (
      <AdminLayout
        activeSection={adminSection}
        onSelectSection={(sec) => {
          setAdminSection(sec);
          window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
        }}
        onExitToPortfolio={exitToPortfolio}
      >
        {adminSection === 'dashboard' && (
          <AdminOverviewPage onNavigateSection={setAdminSection} />
        )}
        {adminSection === 'projects' && <AdminProjectsPage />}
        {adminSection === 'monitoring' && <AdminMonitoringPage />}
        {adminSection === 'clients' && <AdminClientsPage />}
        {adminSection === 'messages' && <AdminMessagesPage />}
        {adminSection === 'analytics' && <AdminAnalyticsPage />}
        {adminSection === 'skills' && <AdminSkillsPage />}
        {adminSection === 'profile' && <AdminProfileSettingsPage />}
        {adminSection === 'settings' && <AdminWebsiteSettingsPage />}
      </AdminLayout>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#030712] text-slate-900 dark:text-slate-100">
      <Navbar
        currentRoute={publicRoute}
        onNavigate={navigatePublic}
        onOpenAdmin={openAdmin}
        isAdminSignedIn={isAdmin}
      />

      <main className="flex-1">
        {publicRoute === 'home' && (
          <HomePage
            onNavigate={navigatePublic}
            onSelectProject={handleSelectProject}
          />
        )}
        {publicRoute === 'about' && <AboutPage onNavigate={navigatePublic} />}
        {publicRoute === 'projects' && (
          <ProjectsPage onSelectProject={handleSelectProject} />
        )}
        {publicRoute === 'project-detail' && selectedProject && (
          <ProjectDetailPage
            project={selectedProject}
            onBack={() => navigatePublic('projects')}
          />
        )}
        {publicRoute === 'skills' && <SkillsPage />}
        {publicRoute === 'contact' && <ContactPage />}
      </main>

      <Footer onNavigate={navigatePublic} onOpenAdmin={openAdmin} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <DataProvider>
              <AppShell />
            </DataProvider>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
