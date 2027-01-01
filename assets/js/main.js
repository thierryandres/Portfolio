(() => {
    const THEME_KEY = "portfolio-theme";
    const ACCENT_KEY = "portfolio-accent";
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.addEventListener("DOMContentLoaded", () => {
        initThemeToggle();
        initAccentToggle();
        initScrollReveal();
        initMobileNav();
        initGalleryLightbox();
        initHeaderScrollState();
        initScrollSpy();
        setFooterYear();
    });

    function initThemeToggle() {
        const root = document.documentElement;
        const toggles = document.querySelectorAll("[data-theme-toggle]");
        const readStoredTheme = () => {
            try {
                return localStorage.getItem(THEME_KEY);
            } catch {
                return null;
            }
        };
        const storeTheme = (theme) => {
            try {
                localStorage.setItem(THEME_KEY, theme);
            } catch {
                // Ignore write failures (private mode / blocked storage)
            }
        };

        const savedTheme = readStoredTheme();
        const initialTheme = savedTheme === "light" || savedTheme === "dark" ? savedTheme : root.dataset.theme || "dark";
        applyTheme(initialTheme);

        toggles.forEach((toggle) => {
            toggle.addEventListener("click", () => {
                const nextTheme = root.dataset.theme === "dark" ? "light" : "dark";
                applyTheme(nextTheme);
                storeTheme(nextTheme);
            });
        });

        function applyTheme(theme) {
            root.dataset.theme = theme;
            const pressed = theme === "light";
            toggles.forEach((toggle) => {
                toggle.setAttribute("aria-pressed", String(pressed));
                toggle.setAttribute(
                    "aria-label",
                    theme === "dark" ? "Zum hellen Modus wechseln" : "Zum dunklen Modus wechseln"
                );
                const glyph = toggle.querySelector(".theme-toggle__glyph");
                if (glyph) {
                    glyph.textContent = theme === "dark" ? "◐" : "◑";
                }
            });
        }
    }

    function initAccentToggle() {
        const root = document.documentElement;
        const toggles = document.querySelectorAll("[data-accent-toggle]");
        const accents = [
            { id: "cyan", name: "Cyan" },
            { id: "lime", name: "Lime" },
            { id: "sunset", name: "Sunset" }
        ];
        let saved = null;
        try { saved = localStorage.getItem(ACCENT_KEY); } catch { /* storage unavailable */ }
        let index = accents.findIndex((accent) => accent.id === saved);
        if (index < 0) index = Math.max(0, accents.findIndex((accent) => accent.id === root.dataset.accent));

        const apply = () => {
            const current = accents[index];
            const next = accents[(index + 1) % accents.length];
            root.dataset.accent = current.id;
            toggles.forEach((toggle) => {
                const label = `Farbstil: ${current.name}. Zu ${next.name} wechseln`;
                toggle.setAttribute("aria-label", label);
                toggle.title = label;
                toggle.hidden = false;
            });
        };

        toggles.forEach((toggle) => {
            toggle.addEventListener("click", () => {
                index = (index + 1) % accents.length;
                apply();
                try { localStorage.setItem(ACCENT_KEY, accents[index].id); } catch { /* storage unavailable */ }
            });
        });
        apply();
    }

    function initScrollReveal() {
        if (reduceMotion || !("IntersectionObserver" in window)) return;
        const sections = document.querySelectorAll("[data-scroll-reveal]");
        const show = (section) => {
            section.classList.remove("is-reveal-pending");
            observer.unobserve(section);
        };
        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) show(entry.target);
            });
        }, { rootMargin: "0px 0px -24px 0px", threshold: 0 });

        sections.forEach((section) => {
            // The portrait and everything already on screen remain immediately visible.
            if (section.getBoundingClientRect().top <= window.innerHeight) return;
            section.classList.add("scroll-reveal", "is-reveal-pending");
            section.addEventListener("focusin", () => show(section), { once: true });
            observer.observe(section);
        });
    }

    function initMobileNav() {
        const navToggle = document.querySelector("[data-nav-toggle]");
        const navPanel = document.querySelector("[data-nav-panel]");
        const navScrim = document.querySelector("[data-nav-scrim]");

        if (!(navToggle instanceof HTMLButtonElement) || !(navPanel instanceof HTMLElement)) {
            return;
        }

        const setNavOpen = (open) => {
            navPanel.classList.toggle("open", open);
            document.body.classList.toggle("nav-open", open);
            navToggle.setAttribute("aria-expanded", String(open));
            navToggle.setAttribute("aria-label", open ? "Navigation schliessen" : "Navigation öffnen");
        };

        const closeNav = () => setNavOpen(false);

        navToggle.addEventListener("click", () => {
            const open = !navPanel.classList.contains("open");
            setNavOpen(open);
        });

        navPanel.addEventListener("click", (event) => {
            if (event.target instanceof HTMLElement && event.target.closest("a")) {
                closeNav();
            }
        });

        if (navScrim instanceof HTMLElement) {
            navScrim.addEventListener("click", closeNav);
        }

        document.addEventListener("click", (event) => {
            if (!(event.target instanceof Node)) {
                return;
            }
            if (
                !navPanel.contains(event.target) &&
                !navToggle.contains(event.target) &&
                !(navScrim instanceof HTMLElement && navScrim.contains(event.target))
            ) {
                closeNav();
            }
        });

        document.addEventListener("keydown", (event) => {
            if (event.key === "Escape") {
                closeNav();
            }
        });

        window.addEventListener("resize", () => {
            if (window.innerWidth >= 980) {
                closeNav();
            }
        });
    }

    function initGalleryLightbox() {
        const grid = document.querySelector("[data-gallery-grid]");
        const lightbox = document.querySelector("[data-lightbox]");

        if (!(grid instanceof HTMLElement) || !(lightbox instanceof HTMLElement)) {
            return;
        }

        const triggers = Array.from(grid.querySelectorAll("[data-lightbox-trigger]"));
        const image = lightbox.querySelector("[data-lightbox-image]");
        const caption = lightbox.querySelector("[data-lightbox-caption]");
        const prevButton = lightbox.querySelector("[data-lightbox-prev]");
        const nextButton = lightbox.querySelector("[data-lightbox-next]");
        const closeButtons = Array.from(lightbox.querySelectorAll("[data-lightbox-close]"));
        const counter = lightbox.querySelector("[data-lightbox-counter]");

        if (!(image instanceof HTMLImageElement) || !(caption instanceof HTMLElement) || !triggers.length) {
            return;
        }

        let index = 0;
        let lastFocused = null;
        let closeTimer = 0;
        let renderToken = 0;
        let lastRandom = -1;

        const readGalleryItem = (itemIndex) => {
            const trigger = triggers[itemIndex];
            if (!(trigger instanceof HTMLElement)) {
                return null;
            }

            return {
                src: trigger.dataset.src || "",
                srcset: trigger.dataset.lightboxSrcset || "",
                alt: trigger.dataset.alt || "Galeriebild",
                label: trigger.dataset.caption || trigger.dataset.alt || "Galeriebild"
            };
        };

        const render = () => {
            const token = (renderToken += 1);
            const item = readGalleryItem(index);
            if (!item) {
                return;
            }

            const applyImage = () => {
                if (token !== renderToken) {
                    return;
                }

                image.srcset = item.srcset;
                image.sizes = "min(92vw, 980px)";
                image.src = item.src;
                image.alt = item.alt;
                caption.textContent = item.label;

                if (counter instanceof HTMLElement) {
                    counter.textContent = `${index + 1} / ${triggers.length}`;
                }
            };

            if (!lightbox.hidden && !reduceMotion && image.src) {
                image.classList.add("is-switching");
                window.setTimeout(applyImage, 120);
                return;
            }

            applyImage();
        };

        const open = (nextIndex) => {
            index = nextIndex;
            lastFocused = document.activeElement;
            window.clearTimeout(closeTimer);
            render();
            lightbox.hidden = false;
            lightbox.setAttribute("aria-hidden", "false");
            requestAnimationFrame(() => lightbox.classList.add("is-open"));
            document.body.style.overflow = "hidden";
            const closeButton = lightbox.querySelector(".lightbox__close");
            if (closeButton instanceof HTMLElement) {
                closeButton.focus();
            }
        };

        const close = () => {
            lightbox.classList.remove("is-open");
            lightbox.setAttribute("aria-hidden", "true");
            document.body.style.overflow = "";
            closeTimer = window.setTimeout(
                () => {
                    lightbox.hidden = true;
                    image.removeAttribute("src");
                    image.removeAttribute("srcset");
                    image.classList.remove("is-switching");
                },
                reduceMotion ? 0 : 180
            );
            if (lastFocused instanceof HTMLElement) {
                lastFocused.focus();
            }
        };

        const step = (direction) => {
            index = (index + direction + triggers.length) % triggers.length;
            render();
        };

        image.addEventListener("load", () => {
            image.classList.remove("is-switching");
        });

        triggers.forEach((trigger, triggerIndex) => {
            trigger.addEventListener("click", () => open(triggerIndex));
        });

        const randomButton = document.querySelector("[data-gallery-random]");
        if (randomButton instanceof HTMLButtonElement) {
            randomButton.hidden = false;
            randomButton.addEventListener("click", () => {
                let next = Math.floor(Math.random() * triggers.length);
                if (triggers.length > 1 && next === lastRandom) {
                    next = (next + 1 + Math.floor(Math.random() * (triggers.length - 1))) % triggers.length;
                }
                lastRandom = next;
                open(next);
            });
        }

        if (prevButton instanceof HTMLButtonElement) {
            prevButton.addEventListener("click", () => step(-1));
        }

        if (nextButton instanceof HTMLButtonElement) {
            nextButton.addEventListener("click", () => step(1));
        }

        closeButtons.forEach((button) => button.addEventListener("click", close));

        document.addEventListener("keydown", (event) => {
            if (lightbox.hidden) {
                return;
            }

            if (event.key === "Tab") {
                const focusables = Array.from(
                    lightbox.querySelectorAll(
                        "button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])"
                    )
                ).filter((item) => item instanceof HTMLElement && !item.hasAttribute("disabled"));

                if (focusables.length > 0) {
                    const first = focusables[0];
                    const last = focusables[focusables.length - 1];
                    const active = document.activeElement;

                    if (event.shiftKey && active === first) {
                        event.preventDefault();
                        last.focus();
                    } else if (!event.shiftKey && active === last) {
                        event.preventDefault();
                        first.focus();
                    }
                }
            }

            if (event.key === "Escape") {
                close();
            } else if (event.key === "ArrowLeft") {
                step(-1);
            } else if (event.key === "ArrowRight") {
                step(1);
            }
        });
    }

    function isHomePage() {
        return document.body?.dataset.page === "home";
    }

    function initHeaderScrollState() {
        if (!isHomePage()) {
            return;
        }

        const header = document.querySelector(".site-header");
        if (!(header instanceof HTMLElement)) {
            return;
        }

        let ticking = false;

        const syncHeaderState = () => {
            header.classList.toggle("is-scrolled", window.scrollY > 24);
            ticking = false;
        };

        const requestSync = () => {
            if (ticking) {
                return;
            }
            ticking = true;
            requestAnimationFrame(syncHeaderState);
        };

        window.addEventListener("scroll", requestSync, { passive: true });
        window.addEventListener("resize", requestSync, { passive: true });
        syncHeaderState();
    }

    function initScrollSpy() {
        if (!isHomePage()) {
            return;
        }

        const links = Array.from(document.querySelectorAll(".nav-list a[href^='index.html#']"));
        const items = links
            .map((link) => {
                if (!(link instanceof HTMLAnchorElement)) {
                    return null;
                }

                const id = link.hash.slice(1);
                const section = document.getElementById(id);
                if (!id || !(section instanceof HTMLElement)) {
                    return null;
                }

                return { id, link, section };
            })
            .filter(Boolean);

        if (!items.length) {
            return;
        }

        let activeId = "";
        let ticking = false;

        const setActive = (id) => {
            if (id === activeId) {
                return;
            }

            activeId = id;
            items.forEach((item) => {
                if (item.id === id) {
                    item.link.setAttribute("aria-current", "page");
                } else {
                    item.link.removeAttribute("aria-current");
                }
            });
        };

        const update = () => {
            const headerOffset = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-height")) || 72;
            const marker = window.scrollY + headerOffset + Math.min(window.innerHeight * 0.22, 180);
            let current = items[0];

            items.forEach((item) => {
                if (item.section.offsetTop <= marker) {
                    current = item;
                }
            });

            const nearBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
            setActive(nearBottom ? items[items.length - 1].id : current.id);
            ticking = false;
        };

        const requestUpdate = () => {
            if (ticking) {
                return;
            }
            ticking = true;
            requestAnimationFrame(update);
        };

        window.addEventListener("scroll", requestUpdate, { passive: true });
        window.addEventListener("resize", requestUpdate, { passive: true });
        window.addEventListener("hashchange", requestUpdate);
        update();
    }

    function setFooterYear() {
        const yearSlots = document.querySelectorAll("[data-year]");
        const year = new Date().getFullYear();
        yearSlots.forEach((slot) => {
            slot.textContent = String(year);
        });
    }
})();
