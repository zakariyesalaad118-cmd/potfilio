export type ProjectCategory =
  | 'Business Websites'
  | 'Management Systems'
  | 'E-commerce'
  | 'Education Systems'
  | 'Travel Websites'
  | 'Personal Projects';

export type ProjectStatus = 'Completed' | 'In Development' | 'Maintenance' | 'Archived';

export type WebsiteStatus = 'ONLINE' | 'OFFLINE' | 'UNKNOWN';

export type ClientProjectStatus = 'Planning' | 'In Progress' | 'Review' | 'Completed' | 'On Hold';

export interface Project {
  id: string;
  title: string;
  slug: string;
  shortSummary?: string;
  description: string;
  category: ProjectCategory;
  thumbnailUrl?: string;
  screenshots?: string[];
  technologies?: string[];
  completionDate?: string;
  status: ProjectStatus;
  liveUrl?: string;
  githubUrl?: string;
  featured: boolean;
  published: boolean;
  viewCount?: number;
  isDemo?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface Skill {
  id: string;
  name: string;
  category: string;
  proficiency: number;
  color: string;
  yearsExperience?: number;
  description?: string;
  displayOrder: number;
  updatedAt?: Date;
}

export interface Website {
  id: string;
  name: string;
  url: string;
  projectId?: string;
  status: WebsiteStatus;
  responseTimeMs?: number;
  statusCode?: number;
  lastError?: string;
  checkIntervalMinutes: number;
  uptimePercent?: number;
  totalChecks: number;
  successfulChecks: number;
  isDemo?: boolean;
  lastCheckedAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface WebsiteMonitoringLog {
  id: string;
  websiteId: string;
  websiteName: string;
  url: string;
  status: WebsiteStatus;
  responseTimeMs: number;
  statusCode?: number;
  errorMessage?: string;
  isDemo: boolean;
  checkedAt: Date;
}

export interface Client {
  id: string;
  name: string;
  email: string;
  phone?: string;
  companyName?: string;
  projectAssigned?: string;
  projectStatus: ClientProjectStatus;
  startDate?: string;
  deadline?: string;
  budget: number;
  currency?: string;
  notes?: string;
  isDemo?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'unread' | 'read';
  createdAt: Date;
}

export interface PortfolioVisit {
  id: string;
  path: string;
  deviceType: 'desktop' | 'tablet' | 'mobile';
  isDemo: boolean;
  visitedAt: Date;
}

export interface ProjectView {
  id: string;
  projectId: string;
  projectTitle: string;
  category?: string;
  isDemo: boolean;
  viewedAt: Date;
}

export interface ProfileSettings {
  developerName: string;
  headline?: string;
  avatarUrl?: string;
  biography: string;
  journey?: string;
  education?: string;
  experience?: string;
  interests?: string;
  careerGoals?: string;
  email: string;
  phone?: string;
  whatsapp?: string;
  githubUrl?: string;
  linkedinUrl?: string;
  facebookUrl?: string;
  cvUrl?: string;
  updatedAt?: Date;
}

export interface WebsiteSettings {
  siteTitle: string;
  tagline: string;
  logoUrl?: string;
  metaTitle?: string;
  metaDescription?: string;
  defaultTheme: 'dark' | 'light';
  updatedAt?: Date;
}
