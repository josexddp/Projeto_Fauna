document.addEventListener("DOMContentLoaded", () => {

    // =============================================
    // SELETORES
    // =============================================
    const cards = document.querySelectorAll(".card-expedicao");
    const modal = document.getElementById("modal-detalhes");
    const modalClose = document.getElementById("modal-close");
    const modalPrev = document.getElementById("modal-prev");
    const modalNext = document.getElementById("modal-next");
    const modalFullscreen = document.getElementById("modal-fullscreen");
    const modalThumbnails = document.getElementById("modal-thumbnails");
    const filterButtons = document.querySelectorAll(".filter-btn");
    const searchEl = document.getElementById('search-input');
    const searchMobile = document.getElementById('search-input-mobile');
    const suggestionsEl = document.getElementById('search-suggestions');
    const speciesCounter = document.getElementById('species-counter');
    const noResults = document.getElementById('no-results');
    const noResultsTerm = document.getElementById('no-results-term');
    const clearSearchBtn = document.getElementById('clear-search');
    const backToTop = document.getElementById('back-to-top');
    const themeToggle = document.getElementById('toggle-theme');

    let currentFilter = "all";
    let modalImages = [];
    let currentModalIndex = 0;
    let scrollPosition = 0;
    let currentModalCard = null;

    // =============================================
    // SKELETON LOADING + CONTADOR DE FOTOS
    // =============================================
    cards.forEach(card => {
        const img = card.querySelector('.foto-fauna');
        const wrapper = card.querySelector('.foto-wrapper');

        // Skeleton: remove animação quando a imagem carrega
        if (img) {
            img.setAttribute('loading', 'lazy');
            if (img.complete && img.naturalWidth > 0) {
                img.classList.add('loaded');
                wrapper?.classList.add('loaded');
            } else {
                img.addEventListener('load', () => {
                    img.classList.add('loaded');
                    wrapper?.classList.add('loaded');
                });
                img.addEventListener('error', () => {
                    img.classList.add('loaded');
                    wrapper?.classList.add('loaded');
                });
            }
        }

        // Contador de fotos se tiver data-images com mais de 1
        const imagesAttr = card.getAttribute('data-images');
        if (imagesAttr && wrapper) {
            const count = imagesAttr.split('|').filter(Boolean).length;
            if (count > 1) {
                const badge = document.createElement('div');
                badge.className = 'foto-count-badge';
                badge.innerHTML = `<i class="fas fa-camera"></i> ${count} fotos`;
                wrapper.appendChild(badge);
            }
        }
    });

    // Atualizar badge do total de espécies na hero
    const heroTotal = document.getElementById('hero-total');
    if (heroTotal) heroTotal.textContent = `${cards.length} espécies registradas`;

    // =============================================
    // ANIMAÇÃO DE ENTRADA DOS CARDS
    // =============================================
    function animateCards() {
        const visibleCards = [...cards].filter(c => c.style.display !== "none");
        visibleCards.forEach((card, i) => {
            setTimeout(() => card.classList.add('visible'), i * 60);
        });
    }

    // =============================================
    // FILTRO E BUSCA
    // =============================================
    function applyFilter(filter) {
        currentFilter = filter;
        const query = (searchEl?.value || searchMobile?.value || '').trim().toLowerCase();
        let visibleCount = 0;

        cards.forEach(card => {
            card.classList.remove('visible');
            const category = (card.dataset.category || '').toLowerCase();
            const name = (card.querySelector('h3')?.textContent || '').toLowerCase();
            const sci = (card.querySelector('.nome-cientifico')?.textContent || '').toLowerCase();

            const matchesCategory = filter === "all" || category === filter;
            const matchesQuery = !query || name.includes(query) || sci.includes(query);
            const visible = matchesCategory && matchesQuery;

            card.style.display = visible ? "" : "none";
            if (visible) visibleCount++;
        });

        requestAnimationFrame(animateCards);

        if (speciesCounter) {
            const label = visibleCount === 1 ? 'espécie encontrada' : 'espécies encontradas';
            speciesCounter.innerHTML = `<strong>${visibleCount}</strong> ${label}`;
        }

        if (noResults) {
            if (visibleCount === 0) {
                noResults.removeAttribute('hidden');
                if (noResultsTerm) noResultsTerm.textContent = query || filter;
            } else {
                noResults.setAttribute('hidden', '');
            }
        }
    }

    filterButtons.forEach(button => {
        button.addEventListener("click", () => {
            filterButtons.forEach(btn => btn.classList.remove("active"));
            button.classList.add("active");
            if (searchEl) searchEl.value = '';
            if (searchMobile) searchMobile.value = '';
            closeSuggestions();
            applyFilter(button.dataset.filter);
        });
    });

    applyFilter(currentFilter);

    // =============================================
    // BUSCA COM SUGESTÕES
    // =============================================
    function debounce(fn, wait = 200) {
        let t;
        return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), wait); };
    }

    function buildSuggestions(query) {
        if (!query || query.length < 2) { closeSuggestions(); return; }
        const matches = [...cards].filter(card => {
            const name = (card.querySelector('h3')?.textContent || '').toLowerCase();
            const sci = (card.querySelector('.nome-cientifico')?.textContent || '').toLowerCase();
            return name.includes(query) || sci.includes(query);
        });
        if (matches.length === 0) { closeSuggestions(); return; }

        suggestionsEl.innerHTML = '';
        matches.slice(0, 6).forEach(card => {
            const name = card.querySelector('h3')?.textContent || '';
            const sci = card.querySelector('.nome-cientifico')?.textContent || '';
            const div = document.createElement('div');
            div.className = 'suggestion-item';
            div.setAttribute('role', 'option');
            div.setAttribute('tabindex', '0');
            div.innerHTML = `<span>${name}</span><span class="sci">${sci}</span>`;
            div.addEventListener('click', () => {
                if (searchEl) searchEl.value = name;
                closeSuggestions();
                applyFilter(currentFilter);
            });
            div.addEventListener('keydown', e => { if (e.key === 'Enter') div.click(); });
            suggestionsEl.appendChild(div);
        });
        suggestionsEl.classList.add('open');
    }

    function closeSuggestions() {
        if (!suggestionsEl) return;
        suggestionsEl.innerHTML = '';
        suggestionsEl.classList.remove('open');
    }

    if (searchEl) {
        searchEl.addEventListener('input', debounce(() => {
            if (searchMobile) searchMobile.value = searchEl.value;
            buildSuggestions(searchEl.value.trim().toLowerCase());
            applyFilter(currentFilter);
        }));
        searchEl.addEventListener('keydown', e => { if (e.key === 'Escape') { closeSuggestions(); searchEl.blur(); } });
    }

    // Sincroniza busca mobile
    if (searchMobile) {
        searchMobile.addEventListener('input', debounce(() => {
            if (searchEl) searchEl.value = searchMobile.value;
            applyFilter(currentFilter);
        }));
    }

    if (document.querySelector('.header-search')) {
        document.addEventListener('click', e => {
            if (!e.target.closest('.header-search')) closeSuggestions();
        });
    }

    if (clearSearchBtn) {
        clearSearchBtn.addEventListener('click', () => {
            if (searchEl) searchEl.value = '';
            if (searchMobile) searchMobile.value = '';
            filterButtons.forEach(btn => btn.classList.remove('active'));
            document.querySelector('[data-filter="all"]')?.classList.add('active');
            applyFilter('all');
        });
    }

    // =============================================
    // MENU HAMBÚRGUER (MOBILE)
    // =============================================
    const menuToggle = document.getElementById('menu-toggle');
    const mobileMenu = document.getElementById('mobile-menu');

    menuToggle?.addEventListener('click', () => {
        const isOpen = !mobileMenu.hasAttribute('hidden');
        if (isOpen) {
            mobileMenu.setAttribute('hidden', '');
            menuToggle.classList.remove('open');
            menuToggle.setAttribute('aria-expanded', 'false');
        } else {
            mobileMenu.removeAttribute('hidden');
            menuToggle.classList.add('open');
            menuToggle.setAttribute('aria-expanded', 'true');
        }
    });

    function closeMobileMenu() {
        mobileMenu?.setAttribute('hidden', '');
        menuToggle?.classList.remove('open');
        menuToggle?.setAttribute('aria-expanded', 'false');
    }

    // Botões do menu mobile
    document.querySelectorAll('.mobile-nav-btn[data-target]').forEach(btn => {
        btn.addEventListener('click', () => {
            const targetId = btn.dataset.target;
            closeMobileMenu();
            if (targetId === 'inicio') {
                window.scrollTo({ top: 0, behavior: 'smooth' });
            } else {
                document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        });
    });

    document.getElementById('toggle-theme-mobile')?.addEventListener('click', () => {
        themeToggle?.click();
    });

    document.getElementById('toggle-stats-mobile')?.addEventListener('click', () => {
        document.getElementById('toggle-stats')?.click();
        closeMobileMenu();
    });

    // =============================================
    // PAINEL DE ESTATÍSTICAS
    // =============================================
    const statsPanel = document.getElementById('stats-panel');
    const toggleStatsBtn = document.getElementById('toggle-stats');
    const statsClose = document.getElementById('stats-close');

    const CATEGORY_INFO = {
        'ave':               { icon: '🐦', label: 'Aves' },
        'inseto':            { icon: '🦋', label: 'Insetos' },
        'anfigio':           { icon: '🐸', label: 'Anfíbios' },
        'aracnideo':         { icon: '🕷️', label: 'Aracnídeos' },
        'arvore-frutfera':   { icon: '🌳', label: 'Frutíferas' },
        'planta-ornamental': { icon: '🌿', label: 'Ornamentais' },
        'fungi':             { icon: '🍄', label: 'Fungi' },
    };

    function renderStats() {
        const grid = document.getElementById('stats-grid');
        if (!grid) return;
        const counts = {};
        cards.forEach(card => {
            const cat = (card.dataset.category || '').toLowerCase();
            counts[cat] = (counts[cat] || 0) + 1;
        });

        let html = `<div class="stat-card">
            <div class="stat-icon">🔬</div>
            <div class="stat-count">${cards.length}</div>
            <div class="stat-label">Total de Registros</div>
        </div>`;

        Object.entries(CATEGORY_INFO).forEach(([key, info]) => {
            const count = counts[key] || 0;
            if (count > 0) {
                html += `<div class="stat-card">
                    <div class="stat-icon">${info.icon}</div>
                    <div class="stat-count">${count}</div>
                    <div class="stat-label">${info.label}</div>
                </div>`;
            }
        });

        grid.innerHTML = html;
    }

    function openStatsPanel() { renderStats(); statsPanel?.removeAttribute('hidden'); toggleStatsBtn?.setAttribute('aria-expanded', 'true'); }
    function closeStatsPanel() { statsPanel?.setAttribute('hidden', ''); toggleStatsBtn?.setAttribute('aria-expanded', 'false'); }

    toggleStatsBtn?.addEventListener('click', () => {
        statsPanel?.hasAttribute('hidden') ? openStatsPanel() : closeStatsPanel();
    });
    statsClose?.addEventListener('click', closeStatsPanel);

    // =============================================
    // MODAL DE DETALHES
    // =============================================
    function getCardImages(card) {
        const attr = card.getAttribute("data-images");
        if (attr) return attr.split("|").map(s => s.trim()).filter(Boolean);
        return [card.querySelector(".foto-fauna").src];
    }

    function updateModalGallery() {
        const modalImg = document.getElementById("modal-img");
        modalImg.src = modalImages[currentModalIndex];
        modalImg.alt = `Imagem da espécie ${currentModalIndex + 1}`;
        modalPrev.disabled = modalImages.length <= 1;
        modalNext.disabled = modalImages.length <= 1;

        modalThumbnails.innerHTML = "";
        if (modalImages.length > 1) {
            modalImages.forEach((src, index) => {
                const btn = document.createElement("button");
                btn.type = "button";
                btn.className = `thumbnail-btn${index === currentModalIndex ? " active" : ""}`;
                btn.setAttribute('aria-label', `Ver foto ${index + 1}`);
                btn.addEventListener("click", () => { currentModalIndex = index; updateModalGallery(); });
                const thumb = document.createElement("img");
                thumb.src = src; thumb.alt = `Foto ${index + 1}`; thumb.className = "thumbnail-img";
                btn.appendChild(thumb);
                modalThumbnails.appendChild(btn);
            });
        }
    }

    function abrirModal(card) {
        currentModalCard = card;
        const tag = card.querySelector(".tag-categoria")?.textContent || '';
        const cientifico = card.querySelector(".nome-cientifico")?.textContent || '';
        const nome = card.querySelector("h3")?.textContent || '';
        const localizacao = card.querySelector(".meta-dados")?.innerHTML || '';
        const descricao = card.querySelector(".descricao")?.textContent || '';
        const curiosidade = card.querySelector(".curiosidade-box p")?.textContent || '';

        modalImages = getCardImages(card);
        currentModalIndex = 0;

        document.getElementById("modal-tag").textContent = tag;
        document.getElementById("modal-cientifico").textContent = cientifico;
        document.getElementById("modal-nome").textContent = nome;
        document.getElementById("modal-meta").innerHTML = localizacao;
        document.getElementById("modal-descricao").textContent = descricao;
        document.getElementById("modal-curiosidade").textContent = curiosidade;

        updateModalGallery();

        scrollPosition = window.scrollY;
        modal.classList.add("active");
        modal?.removeAttribute('aria-hidden');
        document.body.style.overflow = "hidden";
        setTimeout(() => modalClose?.focus(), 50);
    }

    function fecharModal() {
        modal.classList.remove("active");
        modal?.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = "auto";
        window.scrollTo(0, scrollPosition);
        currentModalCard = null;
    }

    cards.forEach(card => {
        card.addEventListener("click", e => {
            if (e.target.tagName.toLowerCase() === 'button' || e.target.closest('button') || e.target.closest('a')) return;
            abrirModal(card);
        });
    });

    modalPrev.addEventListener("click", () => {
        if (modalImages.length > 1) { currentModalIndex = (currentModalIndex - 1 + modalImages.length) % modalImages.length; updateModalGallery(); }
    });
    modalNext.addEventListener("click", () => {
        if (modalImages.length > 1) { currentModalIndex = (currentModalIndex + 1) % modalImages.length; updateModalGallery(); }
    });

    function isFullscreenActive() { return document.fullscreenElement || document.webkitFullscreenElement; }
    function toggleFullscreen() {
        const gallery = document.querySelector(".modal-gallery");
        if (!isFullscreenActive()) {
            (gallery.requestFullscreen || gallery.webkitRequestFullscreen || (() => window.open(document.getElementById("modal-img").src, "_blank"))).call(gallery);
        } else {
            (document.exitFullscreen || document.webkitExitFullscreen).call(document);
        }
    }

    modalFullscreen.addEventListener("click", e => { e.stopPropagation(); toggleFullscreen(); });
    document.getElementById("modal-img").addEventListener("click", e => { e.stopPropagation(); toggleFullscreen(); });

    function updateFullscreenButton() {
        const active = isFullscreenActive();
        modalFullscreen.textContent = active ? "⤡" : "⤢";
        modalFullscreen.title = active ? "Sair da tela cheia" : "Abrir em tela cheia";
    }
    document.addEventListener("fullscreenchange", updateFullscreenButton);
    document.addEventListener("webkitfullscreenchange", updateFullscreenButton);

    modalClose.addEventListener("click", fecharModal);
    modal.addEventListener("click", e => { if (e.target === modal) fecharModal(); });

    // =============================================
    // DARK MODE
    // =============================================
    if (themeToggle) {
        const isDark = localStorage.getItem('darkMode') === 'true';
        if (isDark) document.documentElement.classList.add('dark-mode');
        themeToggle.setAttribute('aria-pressed', isDark);

        themeToggle.addEventListener('click', () => {
            const nowDark = document.documentElement.classList.toggle('dark-mode');
            localStorage.setItem('darkMode', nowDark);
            themeToggle.setAttribute('aria-pressed', nowDark);
            // Sincroniza ícone mobile
            const mobileThemeBtn = document.getElementById('toggle-theme-mobile');
            if (mobileThemeBtn) {
                mobileThemeBtn.innerHTML = nowDark
                    ? '<i class="fas fa-sun"></i> Tema Claro'
                    : '<i class="fas fa-moon"></i> Alternar Tema';
            }
        });
    }

    // =============================================
    // BOTÃO VOLTAR AO TOPO
    // =============================================
    window.addEventListener('scroll', () => {
        backToTop?.[window.scrollY > 400 ? 'removeAttribute' : 'setAttribute']('hidden', '');
    }, { passive: true });

    backToTop?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

    // =============================================
    // BOTÕES DO HEADER COM data-target
    // =============================================
    document.querySelectorAll('button[data-target]').forEach(button => {
        button.addEventListener('click', () => {
            const rawTargetId = button.dataset.target || '';
            const targetId = rawTargetId.replace(/^#/, '');
            if (targetId === 'inicio') {
                if (searchEl) searchEl.value = '';
                filterButtons.forEach(btn => btn.classList.remove('active'));
                document.querySelector('[data-filter="all"]')?.classList.add('active');
                applyFilter('all');
                window.scrollTo({ top: 0, behavior: 'smooth' });
            } else {
                document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        });
    });

    // =============================================
    // ATALHOS DE TECLADO
    // =============================================
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape') {
            if (modal.classList.contains('active')) { fecharModal(); return; }
            if (!statsPanel?.hasAttribute('hidden')) { closeStatsPanel(); return; }
            if (!mobileMenu?.hasAttribute('hidden')) { closeMobileMenu(); return; }
            closeSuggestions();
        }
        if (modal.classList.contains('active')) {
            if (e.key === 'ArrowLeft') modalPrev.click();
            if (e.key === 'ArrowRight') modalNext.click();
        }
        if (e.altKey || e.ctrlKey) {
            if (e.key.toLowerCase() === 't') { e.preventDefault(); themeToggle?.click(); }
            if (e.key.toLowerCase() === 's') { e.preventDefault(); toggleStatsBtn?.click(); }
        }
    });

    console.log("✅ Fauna & Flora SESI CE399 — Carregado!");
});
