# 🅿️ SmartPark — Intelligent Parking Management System

![Dashboard Preview](https://img.shields.io/badge/UI-Glassmorphism-blueviolet)
![Static Deployment](https://img.shields.io/badge/Deployment-GitHub--Pages-green)
![Tech Stack](https://img.shields.io/badge/Stack-HTML--CSS--JS-blue)

**SmartPark** is a premium, real-time parking management web application designed with a high-fidelity glassmorphic UI. It features animated vehicle simulations, live slot tracking, automated billing, and a comprehensive analytics dashboard.

---

## 🌟 Key Features

### 1. **Live Animated Parking Map**
- Real-time visualization of 40 parking slots across two floors (Ground & Floor 1).
- Smooth vehicle entrance/exit animations with pathfinding.
- Interactive slot details for manual entry, reservation, or release.

### 2. **Analytics Dashboard**
- Visual representation of total revenue and occupancy rates.
- Hourly traffic trend charts.
- Quick view of recent entry/exit activities.

### 3. **Session Records**
- A searchable database of all historical parking sessions.
- Detailed logs including vehicle plate, duration, billing amount, and timestamps.

### 4. **Smart Pricing & Settings**
- Configurable base rates and peak-hour multipliers (1.5x).
- Automated billing calculation with tax and reservation fee support.
- Fully persistent settings using browser storage.

---

## 📁 Project Structure

```text
/
├── index.html          # Main live parking view
├── dashboard.html      # Analytics and stats
├── records.html        # Historical session logs
├── settings.html       # System configuration
└── assets/
    ├── css/
    │   └── style.css   # Unified design system
    └── js/
        ├── app.js        # Home view controller
        ├── dashboard.js  # Analytics engine
        ├── records.js    # history manager
        ├── settings.js   # Config handler
        ├── storage.js    # Shared LocalStorage service
        └── navigation.js # Dynamic sidebar injector
```

---

## 🚀 Getting Started

### **Deployment (GitHub Pages)**
This project is **100% Static**, making it perfectly suited for GitHub Pages.
1.  Upload all files to a new GitHub repository.
2.  Go to **Settings > Pages**.
3.  Select the `main` branch as the source.
4.  Your site is live!

### **Local Development**
Simply open `index.html` in any modern web browser. No server-side setup or dependencies are required.

---

## 🛠️ Technology Stack
- **Frontend**: Semantic HTML5, Vanilla JavaScript (ES6+).
- **Styling**: Pure CSS3 with Custom Properties (CSS variables) and Glassmorphism techniques.
- **Persistence**: Web Storage API (LocalStorage) for cross-page data synchronization.
- **Iconography**: Emoji-based high-density iconography for zero-latency loading.

---

## ⚖️ License
Created for educational and professional portfolio purposes. © 2026 SmartPark Inc.
