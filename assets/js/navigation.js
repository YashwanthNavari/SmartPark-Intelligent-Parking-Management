/**
 * SmartPark Navigation Component
 * Optimized for Sidebar + Main Content layout.
 */

const Navigation = {
    init() {
        this.restructureDOM();
        this.injectStyles();
        this.render();
        this.setActive();
    },

    restructureDOM() {
        // Collect all existing body elements (bg orbs, header, layout)
        const bodyChildren = Array.from(document.body.children);
        
        // Create a wrapper for everything EXCEPT the new sidebar
        const masterContent = document.createElement('main');
        masterContent.className = 'master-content';
        
        // Move existing children into the wrapper
        bodyChildren.forEach(child => {
            if (child.tagName !== 'SCRIPT') {
                masterContent.appendChild(child);
            }
        });
        
        document.body.prepend(masterContent);
    },

    injectStyles() {
        const style = document.createElement('style');
        style.textContent = `
            body { 
                display: flex !important; 
                flex-direction: row !important; 
                margin: 0; 
                height: 100vh;
                width: 100vw;
                overflow: hidden;
                background: #0a0a0a;
            }

            .sidebar-nav {
                width: 260px;
                min-width: 260px;
                height: 100vh;
                background: rgba(13, 17, 23, 0.95);
                backdrop-filter: blur(20px);
                border-right: 1px solid rgba(255, 255, 255, 0.05);
                display: flex;
                flex-direction: column;
                padding: 30px 20px;
                z-index: 1000;
            }

            .master-content {
                flex: 1;
                height: 100vh;
                overflow: hidden;
                display: flex;
                flex-direction: column;
                position: relative;
            }

            /* Hide original header branding as it's now in the sidebar */
            .header-brand {
                display: none !important;
            }

            /* Adjust app-layout to fit the master-content */
            .app-layout {
                flex: 1;
                display: flex !important;
                flex-direction: row !important;
                height: auto !important; /* Let children decide */
                overflow: hidden;
            }

            .nav-brand {
                display: flex;
                align-items: center;
                gap: 12px;
                margin-bottom: 50px;
            }

            .nav-icon { font-size: 24px; }
            .nav-brand-text { font-weight: 800; font-size: 20px; color: #fff; }

            .nav-links { display: flex; flex-direction: column; gap: 8px; }
            .nav-link {
                display: flex; align-items: center; gap: 15px;
                padding: 12px 16px; color: rgba(255,255,255,0.5);
                text-decoration: none; border-radius: 12px;
                font-weight: 600; transition: 0.2s;
            }
            .nav-link:hover { background: rgba(255,255,255,0.05); color: #fff; }
            .nav-link.active { 
                background: linear-gradient(135deg, rgba(99, 102, 241, 0.15), rgba(168, 85, 247, 0.15));
                color: #fff; border: 1px solid rgba(99, 102, 241, 0.3);
            }
        `;
        document.head.appendChild(style);
    },

    render() {
        const sidebar = document.createElement('aside');
        sidebar.className = 'sidebar-nav';
        sidebar.innerHTML = `
            <div class="nav-brand">
                <div class="nav-icon">🅿️</div>
                <div class="nav-brand-text">SmartPark</div>
            </div>
            <div class="nav-links">
                <a href="index.html" class="nav-link" data-page="index">🚗 Live Slots</a>
                <a href="dashboard.html" class="nav-link" data-page="dashboard">📊 Dashboard</a>
                <a href="records.html" class="nav-link" data-page="records">📜 Records</a>
                <a href="settings.html" class="nav-link" data-page="settings">⚙️ Settings</a>
            </div>
            <div style="margin-top: auto; font-size: 11px; opacity: 0.3; text-align: center;">v2.0 Static</div>
        `;
        document.body.prepend(sidebar);
    },

    setActive() {
        const page = window.location.pathname.split('/').pop().replace('.html', '') || 'index';
        document.querySelectorAll('.nav-link').forEach(link => {
            if (link.dataset.page === page) link.classList.add('active');
        });
    }
};

Navigation.init();
