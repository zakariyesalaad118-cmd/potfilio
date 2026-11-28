import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  limit,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType, toDateSafe } from '../lib/firebase';
import { useAuth } from './AuthContext';
import {
  Client,
  ContactMessage,
  PortfolioVisit,
  ProfileSettings,
  Project,
  ProjectView,
  Skill,
  Website,
  WebsiteMonitoringLog,
  WebsiteSettings,
} from '../types/hub';
import {
  DEFAULT_PROFILE_SETTINGS,
  DEFAULT_WEBSITE_SETTINGS,
  SEED_CLIENTS,
  SEED_DEMO_LOGS,
  SEED_PROJECTS,
  SEED_SKILLS,
  SEED_WEBSITES,
} from '../data/seedData';
import {
  fetchSchedulerResults,
  runLiveWebsiteCheck,
  syncMonitorTargets,
} from '../services/api';

function makeId(prefix = 'rec'): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${rand}`;
}

function detectDeviceType(): 'desktop' | 'tablet' | 'mobile' {
  if (typeof window === 'undefined') return 'desktop';
  const w = window.innerWidth;
  if (w < 640) return 'mobile';
  if (w < 1024) return 'tablet';
  return 'desktop';
}

interface DataContextValue {
  projects: Project[];
  allProjects: Project[];
  skills: Skill[];
  websites: Website[];
  monitoringLogs: WebsiteMonitoringLog[];
  clients: Client[];
  messages: ContactMessage[];
  visits: PortfolioVisit[];
  projectViews: ProjectView[];
  profileSettings: ProfileSettings;
  websiteSettings: WebsiteSettings;
  loadingPublic: boolean;
  loadingAdmin: boolean;
  usingDemoFallback: boolean;
  // Actions
  seedWorkspace: () => Promise<void>;
  saveProject: (project: Omit<Project, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<string>;
  removeProject: (id: string) => Promise<void>;
  saveSkill: (skill: Omit<Skill, 'id' | 'updatedAt'> & { id?: string }) => Promise<void>;
  removeSkill: (id: string) => Promise<void>;
  saveWebsite: (site: Omit<Website, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<string>;
  removeWebsite: (id: string) => Promise<void>;
  checkWebsiteNow: (website: Website) => Promise<void>;
  checkAllWebsitesNow: () => Promise<void>;
  saveClient: (client: Omit<Client, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<string>;
  removeClient: (id: string) => Promise<void>;
  submitContactMessage: (payload: { name: string; email: string; subject: string; message: string }) => Promise<void>;
  toggleMessageStatus: (msg: ContactMessage) => Promise<void>;
  removeMessage: (id: string) => Promise<void>;
  saveProfileSettings: (settings: ProfileSettings) => Promise<void>;
  saveWebsiteSettings: (settings: WebsiteSettings) => Promise<void>;
  recordPortfolioVisit: (path: string) => Promise<void>;
  recordProjectView: (project: Project) => Promise<void>;
}

const DataContext = createContext<DataContextValue | undefined>(undefined);

export function DataProvider({ children }: { children: React.ReactNode }) {
  const { isAdmin, getIdToken } = useAuth();

  const [publishedProjects, setPublishedProjects] = useState<Project[]>([]);
  const [adminProjects, setAdminProjects] = useState<Project[]>([]);
  const [firestoreSkills, setFirestoreSkills] = useState<Skill[]>([]);
  const [websites, setWebsites] = useState<Website[]>([]);
  const [monitoringLogs, setMonitoringLogs] = useState<WebsiteMonitoringLog[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [visits, setVisits] = useState<PortfolioVisit[]>([]);
  const [projectViews, setProjectViews] = useState<ProjectView[]>([]);
  const [profileSettings, setProfileSettings] = useState<ProfileSettings>(DEFAULT_PROFILE_SETTINGS);
  const [websiteSettings, setWebsiteSettings] = useState<WebsiteSettings>(DEFAULT_WEBSITE_SETTINGS);

  const [loadingPublic, setLoadingPublic] = useState(true);
  const [loadingAdmin, setLoadingAdmin] = useState(false);
  const [hasSeededOnce, setHasSeededOnce] = useState(false);

  // Public listeners
  useEffect(() => {
    const qProjects = query(
      collection(db, 'projects'),
      where('published', '==', true)
    );
    const unsubProjects = onSnapshot(
      qProjects,
      (snap) => {
        const list: Project[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            title: data.title,
            slug: data.slug,
            shortSummary: data.shortSummary || '',
            description: data.description,
            category: data.category,
            thumbnailUrl: data.thumbnailUrl || '',
            screenshots: Array.isArray(data.screenshots) ? data.screenshots : [],
            technologies: Array.isArray(data.technologies) ? data.technologies : [],
            completionDate: data.completionDate || '',
            status: data.status,
            liveUrl: data.liveUrl || '',
            githubUrl: data.githubUrl || '',
            featured: Boolean(data.featured),
            published: Boolean(data.published),
            viewCount: Number(data.viewCount || 0),
            isDemo: Boolean(data.isDemo),
            createdAt: toDateSafe(data.createdAt),
            updatedAt: toDateSafe(data.updatedAt),
          };
        });
        list.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));
        setPublishedProjects(list);
        setLoadingPublic(false);
      },
      (err) => {
        console.warn('Public projects listener warning:', err.message);
        setLoadingPublic(false);
      }
    );

    const qSkills = query(collection(db, 'skills'), orderBy('displayOrder', 'asc'));
    const unsubSkills = onSnapshot(
      qSkills,
      (snap) => {
        const list: Skill[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: data.name,
            category: data.category,
            proficiency: Number(data.proficiency || 0),
            color: data.color || '#3B82F6',
            yearsExperience: Number(data.yearsExperience || 0),
            description: data.description || '',
            displayOrder: Number(data.displayOrder || 0),
            updatedAt: toDateSafe(data.updatedAt),
          };
        });
        setFirestoreSkills(list);
      },
      (err) => {
        console.warn('Skills listener warning:', err.message);
      }
    );

    const unsubProfile = onSnapshot(
      doc(db, 'settings', 'profile'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setProfileSettings({
            ...DEFAULT_PROFILE_SETTINGS,
            ...data,
            updatedAt: toDateSafe(data.updatedAt),
          } as ProfileSettings);
        }
      },
      (err) => console.warn('Profile settings listener warning:', err.message)
    );

    const unsubWebsite = onSnapshot(
      doc(db, 'settings', 'website'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setWebsiteSettings({
            ...DEFAULT_WEBSITE_SETTINGS,
            ...data,
            updatedAt: toDateSafe(data.updatedAt),
          } as WebsiteSettings);
        }
      },
      (err) => console.warn('Website settings listener warning:', err.message)
    );

    return () => {
      unsubProjects();
      unsubSkills();
      unsubProfile();
      unsubWebsite();
    };
  }, []);

  // Seed initial demo data cleanly when admin signs in and DB is empty
  const seedWorkspace = useCallback(async () => {
    try {
      for (const proj of SEED_PROJECTS) {
        const { id, createdAt: _c, updatedAt: _u, ...rest } = proj;
        await setDoc(doc(db, 'projects', id), {
          ...rest,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const sk of SEED_SKILLS) {
        const { id, updatedAt: _u, ...rest } = sk;
        await setDoc(doc(db, 'skills', id), {
          ...rest,
          updatedAt: serverTimestamp(),
        });
      }
      for (const site of SEED_WEBSITES) {
        const { id, createdAt: _c, updatedAt: _u, lastCheckedAt: _l, ...rest } = site;
        await setDoc(doc(db, 'websites', id), {
          ...rest,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const log of SEED_DEMO_LOGS) {
        const { id, checkedAt: _c, ...rest } = log;
        await setDoc(doc(db, 'website_monitoring_logs', id), {
          ...rest,
          checkedAt: serverTimestamp(),
        });
      }
      for (const client of SEED_CLIENTS) {
        const { id, createdAt: _c, updatedAt: _u, ...rest } = client;
        await setDoc(doc(db, 'clients', id), {
          ...rest,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await setDoc(doc(db, 'settings', 'profile'), {
        ...DEFAULT_PROFILE_SETTINGS,
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'settings', 'website'), {
        ...DEFAULT_WEBSITE_SETTINGS,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'seedWorkspace');
    }
  }, []);

  // Admin listeners
  useEffect(() => {
    if (!isAdmin) {
      setAdminProjects([]);
      setWebsites([]);
      setMonitoringLogs([]);
      setClients([]);
      setMessages([]);
      setVisits([]);
      setProjectViews([]);
      return;
    }

    setLoadingAdmin(true);

    // Check if DB needs initial seed once when admin signs in
    if (!hasSeededOnce) {
      setHasSeededOnce(true);
      getDocs(query(collection(db, 'projects'), limit(1)))
        .then((snap) => {
          if (snap.empty) {
            return seedWorkspace();
          }
        })
        .catch((err) => console.warn('Seed check error:', err));
    }

    const unsubAllProjects = onSnapshot(
      query(collection(db, 'projects'), orderBy('updatedAt', 'desc')),
      (snap) => {
        setAdminProjects(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              ...(data as Omit<Project, 'id'>),
              createdAt: toDateSafe(data.createdAt),
              updatedAt: toDateSafe(data.updatedAt),
            };
          })
        );
        setLoadingAdmin(false);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'projects')
    );

    const unsubWebsites = onSnapshot(
      query(collection(db, 'websites'), orderBy('createdAt', 'desc')),
      (snap) => {
        setWebsites(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              ...(data as Omit<Website, 'id'>),
              lastCheckedAt: data.lastCheckedAt ? toDateSafe(data.lastCheckedAt) : undefined,
              createdAt: toDateSafe(data.createdAt),
              updatedAt: toDateSafe(data.updatedAt),
            };
          })
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'websites')
    );

    const unsubLogs = onSnapshot(
      query(collection(db, 'website_monitoring_logs'), orderBy('checkedAt', 'desc'), limit(100)),
      (snap) => {
        setMonitoringLogs(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              ...(data as Omit<WebsiteMonitoringLog, 'id'>),
              checkedAt: toDateSafe(data.checkedAt),
            };
          })
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'website_monitoring_logs')
    );

    const unsubClients = onSnapshot(
      query(collection(db, 'clients'), orderBy('createdAt', 'desc')),
      (snap) => {
        setClients(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              ...(data as Omit<Client, 'id'>),
              createdAt: toDateSafe(data.createdAt),
              updatedAt: toDateSafe(data.updatedAt),
            };
          })
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'clients')
    );

    const unsubMessages = onSnapshot(
      query(collection(db, 'messages'), orderBy('createdAt', 'desc')),
      (snap) => {
        setMessages(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              ...(data as Omit<ContactMessage, 'id'>),
              createdAt: toDateSafe(data.createdAt),
            };
          })
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'messages')
    );

    const unsubVisits = onSnapshot(
      query(collection(db, 'portfolio_visits'), orderBy('visitedAt', 'desc'), limit(300)),
      (snap) => {
        setVisits(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              ...(data as Omit<PortfolioVisit, 'id'>),
              visitedAt: toDateSafe(data.visitedAt),
            };
          })
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'portfolio_visits')
    );

    const unsubViews = onSnapshot(
      query(collection(db, 'project_views'), orderBy('viewedAt', 'desc'), limit(300)),
      (snap) => {
        setProjectViews(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              ...(data as Omit<ProjectView, 'id'>),
              viewedAt: toDateSafe(data.viewedAt),
            };
          })
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'project_views')
    );

    return () => {
      unsubAllProjects();
      unsubWebsites();
      unsubLogs();
      unsubClients();
      unsubMessages();
      unsubVisits();
      unsubViews();
    };
  }, [isAdmin, hasSeededOnce, seedWorkspace]);

  // Sync websites with backend scheduler and poll pending scheduled results
  useEffect(() => {
    if (!isAdmin || websites.length === 0) return;
    let active = true;

    const pushTargets = async () => {
      try {
        const token = await getIdToken();
        if (!token || !active) return;
        await syncMonitorTargets(
          websites.map((w) => ({
            websiteId: w.id,
            name: w.name,
            url: w.url,
            intervalMinutes: w.checkIntervalMinutes || 5,
          })),
          token
        );
      } catch (err) {
        console.warn('Scheduler sync skipped:', err);
      }
    };
    pushTargets();

    const interval = window.setInterval(async () => {
      try {
        const token = await getIdToken();
        if (!token || !active) return;
        const { results } = await fetchSchedulerResults(token);
        for (const res of results) {
          const site = websites.find((w) => w.id === res.websiteId);
          if (!site) continue;
          const totalChecks = (site.totalChecks || 0) + 1;
          const successfulChecks =
            (site.successfulChecks || 0) + (res.status === 'ONLINE' ? 1 : 0);
          const uptimePercent = Math.round((successfulChecks / totalChecks) * 1000) / 10;

          await setDoc(doc(db, 'website_monitoring_logs', makeId('log')), {
            websiteId: site.id,
            websiteName: site.name,
            url: site.url,
            status: res.status,
            responseTimeMs: res.responseTimeMs,
            statusCode: res.statusCode,
            errorMessage: res.errorMessage,
            isDemo: false,
            checkedAt: serverTimestamp(),
          });

          await updateDoc(doc(db, 'websites', site.id), {
            status: res.status,
            responseTimeMs: res.responseTimeMs,
            statusCode: res.statusCode,
            lastError: res.errorMessage,
            totalChecks,
            successfulChecks,
            uptimePercent,
            isDemo: false,
            lastCheckedAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch {
        // Silent background poll
      }
    }, 30000);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [isAdmin, websites, getIdToken]);

  const usingDemoFallback = !loadingPublic && publishedProjects.length === 0;
  const projects = usingDemoFallback ? SEED_PROJECTS : publishedProjects;
  const skills = firestoreSkills.length > 0 ? firestoreSkills : SEED_SKILLS;
  const allProjects = adminProjects.length > 0 ? adminProjects : [];

  // CRUD methods
  const saveProject: DataContextValue['saveProject'] = async (proj) => {
    const id = proj.id || makeId('proj');
    const cleanSlug = (proj.slug || proj.title)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || id;

    const payload = {
      title: proj.title.trim().slice(0, 120),
      slug: cleanSlug.slice(0, 120),
      shortSummary: (proj.shortSummary || '').trim().slice(0, 300),
      description: proj.description.trim().slice(0, 5000),
      category: proj.category,
      thumbnailUrl: (proj.thumbnailUrl || '').trim().slice(0, 1000),
      screenshots: (proj.screenshots || []).slice(0, 10),
      technologies: (proj.technologies || []).slice(0, 15),
      completionDate: (proj.completionDate || '').slice(0, 32),
      status: proj.status,
      liveUrl: (proj.liveUrl || '').trim().slice(0, 500),
      githubUrl: (proj.githubUrl || '').trim().slice(0, 500),
      featured: Boolean(proj.featured),
      published: Boolean(proj.published),
      viewCount: Number(proj.viewCount || 0),
      isDemo: Boolean(proj.isDemo ?? false),
      updatedAt: serverTimestamp(),
    };

    try {
      if (proj.id) {
        await updateDoc(doc(db, 'projects', id), payload);
      } else {
        await setDoc(doc(db, 'projects', id), {
          ...payload,
          createdAt: serverTimestamp(),
        });
      }
      return id;
    } catch (err) {
      handleFirestoreError(err, proj.id ? OperationType.UPDATE : OperationType.CREATE, `projects/${id}`);
    }
  };

  const removeProject = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'projects', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `projects/${id}`);
    }
  };

  const saveSkill: DataContextValue['saveSkill'] = async (skill) => {
    const id = skill.id || makeId('skill');
    const payload = {
      name: skill.name.trim().slice(0, 60),
      category: skill.category.trim().slice(0, 60),
      proficiency: Math.min(100, Math.max(0, Number(skill.proficiency))),
      color: skill.color || '#3B82F6',
      yearsExperience: Number(skill.yearsExperience || 1),
      description: (skill.description || '').trim().slice(0, 300),
      displayOrder: Number(skill.displayOrder || 1),
      updatedAt: serverTimestamp(),
    };
    try {
      if (skill.id) {
        await updateDoc(doc(db, 'skills', id), payload);
      } else {
        await setDoc(doc(db, 'skills', id), payload);
      }
    } catch (err) {
      handleFirestoreError(err, skill.id ? OperationType.UPDATE : OperationType.CREATE, `skills/${id}`);
    }
  };

  const removeSkill = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'skills', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `skills/${id}`);
    }
  };

  const saveWebsite: DataContextValue['saveWebsite'] = async (site) => {
    const id = site.id || makeId('site');
    const payload = {
      name: site.name.trim().slice(0, 120),
      url: site.url.trim().slice(0, 500),
      projectId: (site.projectId || '').slice(0, 128),
      status: site.status || 'UNKNOWN',
      responseTimeMs: Number(site.responseTimeMs || 0),
      statusCode: Number(site.statusCode || 0),
      lastError: (site.lastError || '').slice(0, 500),
      checkIntervalMinutes: Math.max(1, Number(site.checkIntervalMinutes || 5)),
      uptimePercent: Number(site.uptimePercent ?? 100),
      totalChecks: Number(site.totalChecks || 0),
      successfulChecks: Number(site.successfulChecks || 0),
      isDemo: Boolean(site.isDemo ?? false),
      updatedAt: serverTimestamp(),
    };
    try {
      if (site.id) {
        await updateDoc(doc(db, 'websites', id), payload);
      } else {
        await setDoc(doc(db, 'websites', id), {
          ...payload,
          createdAt: serverTimestamp(),
        });
      }
      return id;
    } catch (err) {
      handleFirestoreError(err, site.id ? OperationType.UPDATE : OperationType.CREATE, `websites/${id}`);
    }
  };

  const removeWebsite = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'websites', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `websites/${id}`);
    }
  };

  const checkWebsiteNow = async (website: Website) => {
    const token = await getIdToken();
    if (!token) throw new Error('Authentication token unavailable');
    const res = await runLiveWebsiteCheck(website.url, token);

    const totalChecks = (website.isDemo ? 0 : website.totalChecks || 0) + 1;
    const successfulChecks =
      (website.isDemo ? 0 : website.successfulChecks || 0) +
      (res.status === 'ONLINE' ? 1 : 0);
    const uptimePercent = Math.round((successfulChecks / totalChecks) * 1000) / 10;

    try {
      await setDoc(doc(db, 'website_monitoring_logs', makeId('log')), {
        websiteId: website.id,
        websiteName: website.name,
        url: website.url,
        status: res.status,
        responseTimeMs: res.responseTimeMs,
        statusCode: res.statusCode,
        errorMessage: res.errorMessage,
        isDemo: false,
        checkedAt: serverTimestamp(),
      });

      await updateDoc(doc(db, 'websites', website.id), {
        status: res.status,
        responseTimeMs: res.responseTimeMs,
        statusCode: res.statusCode,
        lastError: res.errorMessage,
        totalChecks,
        successfulChecks,
        uptimePercent,
        isDemo: false,
        lastCheckedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `websites/${website.id}`);
    }
  };

  const checkAllWebsitesNow = async () => {
    for (const site of websites) {
      await checkWebsiteNow(site);
    }
  };

  const saveClient: DataContextValue['saveClient'] = async (client) => {
    const id = client.id || makeId('client');
    const payload = {
      name: client.name.trim().slice(0, 120),
      email: client.email.trim().slice(0, 200),
      phone: (client.phone || '').trim().slice(0, 50),
      companyName: (client.companyName || '').trim().slice(0, 120),
      projectAssigned: (client.projectAssigned || '').trim().slice(0, 150),
      projectStatus: client.projectStatus,
      startDate: (client.startDate || '').slice(0, 32),
      deadline: (client.deadline || '').slice(0, 32),
      budget: Math.max(0, Number(client.budget || 0)),
      currency: (client.currency || 'USD').slice(0, 10),
      notes: (client.notes || '').trim().slice(0, 3000),
      isDemo: Boolean(client.isDemo ?? false),
      updatedAt: serverTimestamp(),
    };
    try {
      if (client.id) {
        await updateDoc(doc(db, 'clients', id), payload);
      } else {
        await setDoc(doc(db, 'clients', id), {
          ...payload,
          createdAt: serverTimestamp(),
        });
      }
      return id;
    } catch (err) {
      handleFirestoreError(err, client.id ? OperationType.UPDATE : OperationType.CREATE, `clients/${id}`);
    }
  };

  const removeClient = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'clients', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `clients/${id}`);
    }
  };

  const submitContactMessage: DataContextValue['submitContactMessage'] = async (payload) => {
    const id = makeId('msg');
    try {
      await setDoc(doc(db, 'messages', id), {
        name: payload.name.trim().slice(0, 120),
        email: payload.email.trim().slice(0, 200),
        subject: payload.subject.trim().slice(0, 200),
        message: payload.message.trim().slice(0, 4000),
        status: 'unread',
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `messages/${id}`);
    }
  };

  const toggleMessageStatus = async (msg: ContactMessage) => {
    try {
      await updateDoc(doc(db, 'messages', msg.id), {
        status: msg.status === 'unread' ? 'read' : 'unread',
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `messages/${msg.id}`);
    }
  };

  const removeMessage = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'messages', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `messages/${id}`);
    }
  };

  const saveProfileSettings = async (settings: ProfileSettings) => {
    try {
      await setDoc(doc(db, 'settings', 'profile'), {
        developerName: settings.developerName.trim().slice(0, 120),
        headline: (settings.headline || '').trim().slice(0, 200),
        avatarUrl: (settings.avatarUrl || '').trim().slice(0, 1000),
        biography: settings.biography.trim().slice(0, 3000),
        journey: (settings.journey || '').trim().slice(0, 3000),
        education: (settings.education || '').trim().slice(0, 1500),
        experience: (settings.experience || '').trim().slice(0, 2000),
        interests: (settings.interests || '').trim().slice(0, 1000),
        careerGoals: (settings.careerGoals || '').trim().slice(0, 1500),
        email: settings.email.trim().slice(0, 200),
        phone: (settings.phone || '').trim().slice(0, 50),
        whatsapp: (settings.whatsapp || '').trim().slice(0, 50),
        githubUrl: (settings.githubUrl || '').trim().slice(0, 500),
        linkedinUrl: (settings.linkedinUrl || '').trim().slice(0, 500),
        facebookUrl: (settings.facebookUrl || '').trim().slice(0, 500),
        cvUrl: (settings.cvUrl || '').trim().slice(0, 1000),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'settings/profile');
    }
  };

  const saveWebsiteSettings = async (settings: WebsiteSettings) => {
    try {
      await setDoc(doc(db, 'settings', 'website'), {
        siteTitle: settings.siteTitle.trim().slice(0, 120),
        tagline: settings.tagline.trim().slice(0, 200),
        logoUrl: (settings.logoUrl || '').trim().slice(0, 1000),
        metaTitle: (settings.metaTitle || '').trim().slice(0, 160),
        metaDescription: (settings.metaDescription || '').trim().slice(0, 500),
        defaultTheme: settings.defaultTheme,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'settings/website');
    }
  };

  const recordPortfolioVisit = useCallback(async (visitPath: string) => {
    try {
      const id = makeId('visit');
      await setDoc(doc(db, 'portfolio_visits', id), {
        path: visitPath.slice(0, 200),
        deviceType: detectDeviceType(),
        isDemo: false,
        visitedAt: serverTimestamp(),
      });
    } catch {
      // Non-blocking analytics write
    }
  }, []);

  const recordProjectView = useCallback(async (project: Project) => {
    try {
      const id = makeId('view');
      await setDoc(doc(db, 'project_views', id), {
        projectId: project.id.slice(0, 128),
        projectTitle: project.title.slice(0, 120),
        category: (project.category || '').slice(0, 60),
        isDemo: false,
        viewedAt: serverTimestamp(),
      });
    } catch {
      // Non-blocking analytics write
    }
  }, []);

  return (
    <DataContext.Provider
      value={{
        projects,
        allProjects,
        skills,
        websites,
        monitoringLogs,
        clients,
        messages,
        visits,
        projectViews,
        profileSettings,
        websiteSettings,
        loadingPublic,
        loadingAdmin,
        usingDemoFallback,
        seedWorkspace,
        saveProject,
        removeProject,
        saveSkill,
        removeSkill,
        saveWebsite,
        removeWebsite,
        checkWebsiteNow,
        checkAllWebsitesNow,
        saveClient,
        removeClient,
        submitContactMessage,
        toggleMessageStatus,
        removeMessage,
        saveProfileSettings,
        saveWebsiteSettings,
        recordPortfolioVisit,
        recordProjectView,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used inside DataProvider');
  return ctx;
}
