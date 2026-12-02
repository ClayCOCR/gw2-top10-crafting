(function () {
    'use strict';

    // ===== CONFIGURACIÓN =====
    const CONFIG = {
        bait: '/assets/ad-banner-test.js',
        timeout: 2000,
        key: 'gw2tc_adblock_dismissed',
        days: 7
    };

    // ===== DETECTAR IDIOMA =====
    function getLang() {
        const l = (document.documentElement.lang || 'en').toLowerCase();
        return l.startsWith('es') ? 'es' : 'en';
    }

    // ===== TEXTOS EN AMBOS IDIOMAS =====
    const STRINGS = {
        es: {
            title: 'Por favor desactiva el bloqueador de anuncios de tu navegador',
            msg: 'Tu apoyo mantiene funcionando a <strong>GW2 TOP Crafting</strong>. Por favor desactiva tu ad-blocker para mantener la herramienta en línea.',
            patreon: 'Apóyanos en Patreon',
            help: '¿Necesitas ayuda?',
            close: 'Cerrar',
            contact: 'contact-es.html'
        },
        en: {
            title: "Please disable your browser's ad blocker",
            msg: 'Your support keeps <strong>GW2 TOP Crafting</strong> running. Please disable your ad-blocker to keep the tool online.',
            patreon: 'Support us on Patreon',
            help: 'Need help?',
            close: 'Close',
            contact: 'contact.html'
        }
    };

    // ===== VERIFICAR SI EL USUARIO YA CERRÓ EL BANNER =====
    function dismissed() {
        try {
            const d = JSON.parse(localStorage.getItem(CONFIG.key));
            if (!d) return false;
            return (Date.now() - new Date(d.t).getTime()) / 86400000 < CONFIG.days;
        } catch (e) {
            return false;
        }
    }

    // ===== GUARDAR QUE EL USUARIO CERRÓ EL BANNER =====
    function saveDismissed() {
        try {
            localStorage.setItem(CONFIG.key, JSON.stringify({ t: new Date().toISOString() }));
        } catch (e) {
            // Si localStorage falla, no pasa nada
        }
    }

    // ===== CREAR Y MOSTRAR EL BANNER =====
    function build() {
        if (dismissed()) return;

        const s = STRINGS[getLang()];

        const b = document.createElement('div');
        b.className = 'gw2tc-adblock-banner';
        b.setAttribute('role', 'alert');

        b.innerHTML = `
            <div class="gw2tc-adblock-overlay"></div>
            <div class="gw2tc-adblock-content">
                <button class="gw2tc-btn gw2tc-btn-close" aria-label="${s.close}">✕</button>
                <div class="gw2tc-adblock-icon">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
                        <line x1="12" y1="9" x2="12" y2="13"/>
                        <line x1="12" y1="17" x2="12.01" y2="17"/>
                    </svg>
                </div>
                <h2 class="gw2tc-adblock-title">${s.title}</h2>
                <p class="gw2tc-adblock-message">${s.msg}</p>
                <div class="gw2tc-adblock-actions">
                    <a href="https://patreon.com/gw2top10craftingproject" target="_blank" rel="noopener" class="gw2tc-btn gw2tc-btn-patreon">${s.patreon}</a>
                    <a href="/${s.contact}" class="gw2tc-btn gw2tc-btn-help">${s.help}</a>
                </div>
            </div>
        `;

        document.body.appendChild(b);

        const close = () => {
            b.classList.add('gw2tc-adblock-banner--hidden');
            saveDismissed();
            setTimeout(() => b.remove(), 300);
        };

        b.querySelector('.gw2tc-btn-close').addEventListener('click', close);
        b.querySelector('.gw2tc-adblock-overlay').addEventListener('click', close);
    }

    // ===== MÉTODO 1: Script cebo =====
    function probeScript() {
        return new Promise(res => {
            const sc = document.createElement('script');
            sc.src = CONFIG.bait + '?t=' + Date.now();
            let resolved = false;

            sc.onload = () => {
                if (resolved) return;
                resolved = true;
                // Si el script se cargó pero NO definió la variable = adblock lo modificó
                res(typeof window.__gw2tc_ad === 'undefined');
            };

            sc.onerror = () => {
                if (resolved) return;
                resolved = true;
                res(true); // Error de carga = bloqueado
            };

            setTimeout(() => {
                if (resolved) return;
                resolved = true;
                res(typeof window.__gw2tc_ad === 'undefined');
            }, CONFIG.timeout);

            document.head.appendChild(sc);
        });
    }

    // ===== MÉTODO 2: Div señuelo =====
    function probeDom() {
        const d = document.createElement('div');
        d.className = 'adsbox ad-banner ad-placement pub_300x250';
        d.style.cssText = 'position:absolute;left:-9999px;top:-9999px;width:1px;height:1px';
        d.innerHTML = '&nbsp;';
        document.body.appendChild(d);

        const blocked = d.offsetHeight === 0 ||
                       d.clientHeight === 0 ||
                       getComputedStyle(d).display === 'none';

        document.body.removeChild(d);
        return blocked;
    }

    // ===== EJECUTAR DETECCIÓN =====
    async function run() {
        const scriptBlocked = await probeScript();
        const domBlocked = probeDom();
        if (scriptBlocked || domBlocked) build();
    }

    // Iniciar cuando el DOM esté listo
    document.readyState === 'loading'
        ? document.addEventListener('DOMContentLoaded', run)
        : run();
})();
