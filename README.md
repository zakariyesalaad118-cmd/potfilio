# MY DIGITAL HUB

> One Place. All My Digital Projects.

A full-stack 3D developer portfolio and private website control center built with React, TypeScript, Tailwind CSS, Three.js, Express, Recharts, and Firebase (Authentication & Cloud Firestore).

## Features

- **Public 3D Portfolio**:
  - **Home**: Interactive Three.js 3D hero, developer profile, stats strip, featured 3D tilt project cards, and skills overview.
  - **About**: Rotating 3D developer core, journey, education, experience, career goals, and CV download.
  - **Projects**: Category filters (`Business Websites`, `Management Systems`, `E-commerce`, `Education Systems`, `Travel Websites`, `Personal Projects`), real-time search, and dedicated project detail view with screenshot gallery lightbox.
  - **Skills**: Interactive 3D orbital showcase and proficiency progress indicators.
  - **Contact**: 3D telemetry globe and validated contact form saved directly to Firestore.
- **Private Admin Control Center**:
  - Verified Google administrator login (`zakariyesalaad118@gmail.com`).
  - Full CRUD for **Projects**, **Skills**, **Clients** (with detailed client profiles), **Messages** inbox, **Profile Settings**, and **Website Settings**.
  - **Website Monitoring**: Live HTTP/HTTPS availability checks (`ONLINE`, `OFFLINE`, `UNKNOWN`), response times, error capture, uptime tracking, and background scheduler checks.
  - **Analytics**: Interactive Recharts dashboards backed by real portfolio visit, project view, message, and uptime log records.

## Running Locally

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm start
```
