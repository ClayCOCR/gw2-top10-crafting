(function () {
    'use strict';

    // ===== CONFIGURACIÓN =====
    const CONFIG = {
        bait: '/assets/ad-banner-test.js',  // URL del archivo "cebo"
        timeout: 2000,                       // Tiempo máximo de espera (ms)
        key: 'gw2tc_adblock_dismissed',      // Nombre en localStorage
        days: 7                              // Días antes de volver a mostrar
    };

    // ===== DETECTAR IDIOMA =====
    // Lee el atributo lang del <html> de cada página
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
        // Si ya lo cerró recientemente, no mostrar
        if (dismissed()) return;

        // Obtener textos según idioma
        const s = STRINGS[getLang()];

        // Crear el elemento HTML del banner
        const b = document.createElement('div');
        b.className = 'gw2tc-adblock-banner';
        b.setAttribute('role', 'alert');

        b.innerHTML = `
          <div class="gw2tc-adblock-overlay"></div>
          <div class="gw2tc-adblock-content">
            <div class="gw2tc-adblock-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                <circle cx="12" cy="12" r="10"/>
                <line x1="12" y1="8" x2="12" y2="12"/>
                <line x1="12" y1="16" x2="12.01" y2="16"/>
              </svg>
            </div>
            <h2 class="gw2tc-adblock-title">${s.title}</h2>
            <p class="gw2tc-adblock-message">${s.msg}</p>
            <div class="gw2tc-adblock-actions">
              <a href="https://patreon.com/gw2top10craftingproject" target="_blank" rel="noopener" class="gw2tc-btn gw2tc-btn-patreon">${s.patreon}</a>
              <a href="/${s.contact}" class="gw2tc-btn gw2tc-btn-help">${s.help}</a>
              <button type="button" class="gw2tc-btn gw2tc-btn-close" aria-label="${s.close}">✕</button>
            </div>
          </div>`;

        // Agregar el banner al final del body
        document.body.appendChild(b);

        // Función para cerrar el banner
        const close = () => {
            b.classList.add('gw2tc-adblock-banner--hidden');
            saveDismissed();
            setTimeout(() => b.remove(), 300);
        };

        // Cerrar al hacer clic en el botón X
        b.querySelector('.gw2tc-btn-close').addEventListener('click', close);

        // Cerrar al hacer clic en el fondo oscuro
        b.querySelector('.gw2tc-adblock-overlay').addEventListener('click', close);
    }

    // ===== MÉTODO 1 DE DETECCIÓN: Script cebo =====
    // Los adblockers bloquean archivos con nombres como "ad", "banner", etc.
    function probeScript() {
        return new Promise(res => {
            const sc = document.createElement('script');
            sc.src = CONFIG.bait + '?t=' + Date.now();
            let done = false;

            sc.onload = () => {
                // Si el script se cargó pero la variable no existe, hay adblock
                if (!window.__gw2tc_ad) { done = true; }
                res(done);
            };

            sc.onerror = () => res(true); // Si falla la carga, hay adblock

            // Timeout de seguridad
            setTimeout(() => res(!window.__gw2tc_ad ? true : done), CONFIG.timeout);

            document.head.appendChild(sc);
        });
    }

    // ===== MÉTODO 2 DE DETECCIÓN: Div señuelo =====
    // Los adblockers ocultan elementos con clases típicas de anuncios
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
        const a = await probeScript();
        if (a || probeDom()) build();
    }

    // Iniciar cuando el DOM esté listo
    document.readyState === 'loading'
        ? document.addEventListener('DOMContentLoaded', run)
        : run();
})();
