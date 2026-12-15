# HydroTrack — Smart Water Usage Monitoring & Automated Billing Platform

HydroTrack is a full-stack, multi-tenant water governance and utility billing platform built for residential communities and apartment complexes. Instead of relying on manual meter logs, spreadsheets, and delayed paper bills, HydroTrack brings together **automated tiered billing**, **real-time leak & anomaly detection**, **PDF invoicing**, **document-verified admin onboarding**, and **Progressive Web App (PWA)** support into one unified system.

---

## Key Features

- **Automated Tiered Billing & Shared Tanker Allocation**
  - Calculates monthly utility bills using configurable base and excess consumption slabs, fixed infrastructure fees, and proportional bulk water tanker cost sharing across households.
  - Generates downloadable **Apache PDFBox** invoices and supports online payment workflows (**Razorpay** integration).
- **Real-Time Leak & Anomaly Detection**
  - Monitors household meter readings against community baselines to flag continuous flow leaks and high-consumption spikes early.
  - Dispatches automated alerts and water conservation recommendations to residents and facility administrators.
- **Community Admin Document Verification**
  - Enforces a structured onboarding workflow where newly registered Community Administrators submit Government ID and Property Ownership / House Bond documents for Platform Admin review, approval, or rejection with feedback.
- **Transactional Email Notifications**
  - Sends HTML-formatted utility bills, payment receipts, leak alerts, and verification status updates via configurable **SMTP** relay.
- **Progressive Web App (PWA) & Multi-Language Support**
  - Installable on desktop and mobile with **Service Worker** offline caching, plus built-in **Google Translate** integration for 100+ languages.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React, Vite, Tailwind CSS, React Router, Axios, PWA (Service Worker + Manifest) |
| **Backend** | Java 23, Spring Boot 3, Spring Security (JWT), Spring Data JPA, Apache PDFBox, JavaMail |
| **Database** | PostgreSQL 18 (Production), H2 (Local/Testing) |
| **Build & Tooling** | Maven, npm |

---

## Project Structure

```text
HydroTrack/
├── backend/
│   ├── src/main/java/com/watermng/platform/
│   │   ├── config/          # Security, CORS, and initial data configuration
│   │   ├── controller/      # REST API endpoints (Auth, Billing, Alerts, Platform Admin)
│   │   ├── dto/             # Request and response data transfer objects
│   │   ├── model/           # JPA entities (User, Apartment, Household, Bill, Alert)
│   │   ├── repository/      # Spring Data JPA repositories
│   │   ├── security/        # JWT utilities and authentication filters
│   │   └── service/         # Billing engine, leak detection, PDF & email services
│   └── src/main/resources/
│       └── application.yml  # Environment-driven Spring Boot configuration
├── frontend/
│   ├── public/              # PWA manifest, service worker, and app icons
│   └── src/
│       ├── components/      # Reusable UI, layout, chatbots, and PWA install prompt
│       ├── context/         # Auth context provider
│       ├── pages/           # Dashboards, billing, leakage, verification, and admin views
│       └── services/        # Axios API client
└── .gitignore
```

---

## Getting Started

### Prerequisites
- **Java JDK 23** & **Maven 3.9+**
- **Node.js 18+** & **npm**
- **PostgreSQL 18** (or use the built-in `local` H2 profile for quick testing)

### 1. Clone & Configure Environment
```bash
git clone https://github.com/Purna010/HydroTrack.git
cd HydroTrack
```
Set your environment variables before starting the backend:
- `SPRING_DATASOURCE_USERNAME` / `SPRING_DATASOURCE_PASSWORD` (for `postgres` profile)
- `APP_JWT_SECRET` (256-bit secret for JWT signing)
- `SPRING_MAIL_USERNAME` / `SPRING_MAIL_PASSWORD` / `APP_MAIL_FROM` (optional, for SMTP email dispatch)

### 2. Run the Backend (Spring Boot)
```bash
cd backend
mvn spring-boot:run -Dspring-boot.run.profiles=postgres
```

### 3. Run the Frontend (Vite + React)
```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser to access the application or install it as a PWA.
