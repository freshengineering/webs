document.addEventListener('DOMContentLoaded', () => {

    // Mobile Menu Toggle
    const mobileBtn = document.querySelector('.mobile-menu-btn');
    const navLinks = document.querySelector('.nav-links');

    if (mobileBtn) {
        mobileBtn.addEventListener('click', () => {
            navLinks.classList.toggle('active');
            mobileBtn.classList.toggle('active');
            mobileBtn.setAttribute('aria-expanded', mobileBtn.classList.contains('active'));
            // Animate hamburger to X
            const spans = mobileBtn.querySelectorAll('span');
            spans.forEach(span => span.classList.toggle('active'));
            // Move keyboard focus into the menu when it opens
            if (navLinks.classList.contains('active')) {
                const first = navLinks.querySelector('a, button');
                if (first) first.focus({ preventScroll: true });
            }
        });
    }

    const closeMobileMenu = () => {
        if (navLinks && navLinks.classList.contains('active')) {
            navLinks.classList.remove('active');
            if (mobileBtn) {
                mobileBtn.classList.remove('active');
                mobileBtn.setAttribute('aria-expanded', 'false');
                mobileBtn.querySelectorAll('span').forEach(span => span.classList.remove('active'));
            }
        }
    };

    // Services dropdown (desktop panel, mobile accordion)
    const navGroup = document.querySelector('.nav-group');
    const navGroupBtn = navGroup ? navGroup.querySelector('.nav-group-btn') : null;
    const setNavGroup = (open) => {
        if (!navGroup) return;
        navGroup.classList.toggle('is-open', open);
        navGroupBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    if (navGroupBtn) {
        navGroupBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            setNavGroup(!navGroup.classList.contains('is-open'));
        });
        navGroup.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && navGroup.classList.contains('is-open')) {
                e.stopPropagation();
                setNavGroup(false);
                navGroupBtn.focus();
            }
        });
        navGroup.addEventListener('focusout', (e) => {
            if (e.relatedTarget && !navGroup.contains(e.relatedTarget)) setNavGroup(false);
        });
        document.addEventListener('click', (e) => {
            if (!navGroup.contains(e.target)) setNavGroup(false);
        });
    }

    // Close mobile menu when a nav link is clicked (CSS handles smooth scrolling)
    document.querySelectorAll('.nav-links a').forEach(link => {
        link.addEventListener('click', closeMobileMenu);
    });

    // Close mobile menu on Escape or click outside the nav
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && navLinks && navLinks.classList.contains('active')) {
            closeMobileMenu();
            if (mobileBtn) mobileBtn.focus();
        }
    });
    // Close the menu when keyboard focus moves out of the header
    const header = document.querySelector('header');
    if (header) {
        header.addEventListener('focusout', (e) => {
            if (e.relatedTarget && !header.contains(e.relatedTarget)) closeMobileMenu();
        });
    }
    document.addEventListener('click', (e) => {
        if (navLinks && navLinks.classList.contains('active') &&
            !navLinks.contains(e.target) && mobileBtn && !mobileBtn.contains(e.target)) {
            closeMobileMenu();
        }
    });

    // Analytics: count enquiries (form sends, phone taps, email taps) in GA4
    const track = (name, params) => {
        if (typeof window.gtag === 'function') window.gtag('event', name, params);
    };
    const linkPlace = (el) => {
        if (el.closest('.mobile-cta')) return 'mobile_bar';
        if (el.closest('.service-aside')) return 'side_card';
        if (el.closest('.cta-band')) return 'mid_page';
        if (el.closest('header')) return 'header';
        if (el.closest('.hero, .page-hero')) return 'hero';
        if (el.closest('#contact')) return 'contact';
        if (el.closest('footer')) return 'footer';
        return 'page';
    };
    document.addEventListener('click', (e) => {
        const quote = e.target.closest('a[href="#contact"], a[href="/#contact"]');
        if (quote) {
            track('click_quote', { link_location: linkPlace(quote), page_path: location.pathname });
            return;
        }
        const link = e.target.closest('a[href^="tel:"], a[href^="mailto:"]');
        if (!link) return;
        const isPhone = link.getAttribute('href').startsWith('tel:');
        track(isPhone ? 'click_to_call' : 'click_email', {
            link_location: linkPlace(link),
            page_path: location.pathname
        });
    });

    // Phones: hide the Call / Get a quote bar while the hero buttons, contact form or footer are on screen
    const bar = document.querySelector('.mobile-cta');
    const contactEls = [document.querySelector('.hero, .page-hero'), document.getElementById('contact'), document.querySelector('footer')].filter(Boolean);
    if (bar && contactEls.length && 'IntersectionObserver' in window) {
        const visible = new Set();
        const barObserver = new IntersectionObserver((entries) => {
            entries.forEach(en => en.isIntersecting ? visible.add(en.target) : visible.delete(en.target));
            bar.classList.toggle('is-hidden', visible.size > 0);
        });
        contactEls.forEach(el => barObserver.observe(el));
    }

    // Simple Form Submission Handler (Prevent default reload)
    const form = document.querySelector('.contact-form');
    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();

            const submitBtn = form.querySelector('button[type="submit"]');
            const originalBtnText = submitBtn.innerText;
            const status = form.querySelector('.form-status');
            const setStatus = (msg, ok) => {
                if (!status) return;
                status.textContent = msg;
                status.classList.remove('is-success', 'is-error');
                status.classList.add(ok ? 'is-success' : 'is-error');
                // Errors interrupt screen readers; bring the message into view either way
                status.setAttribute('role', ok ? 'status' : 'alert');
                status.setAttribute('tabindex', '-1');
                status.focus({ preventScroll: true });
                status.scrollIntoView({ block: 'center' });
            };

            // Disable button and show loading state
            submitBtn.disabled = true;
            submitBtn.innerText = 'Sending...';

            // Get form data
            const formData = new FormData(form);

            try {
                const response = await fetch(form.action, {
                    method: 'POST',
                    body: formData,
                    headers: {
                        'Accept': 'application/json'
                    }
                });

                if (response.ok) {
                    setStatus('Thanks, your message has been sent. We’ll get back to you within 2 business days.', true);
                    const field = (n) => {
                        const el = form.querySelector('[name="' + n + '"]');
                        return el && el.value ? el.value : undefined;
                    };
                    track('generate_lead', {
                        lead_source: 'contact_form',
                        form_subject: field('subject') || 'General enquiry',
                        service: field('service'),
                        audit_stage: field('audit_stage'),
                        road_authority: field('road_authority'),
                        council_rfi: (form.querySelector('[name="council_rfi"]') || {}).checked ? 'yes' : 'no',
                        page_path: location.pathname
                    });
                    form.reset();
                } else {
                    let data = null;
                    try { data = await response.json(); } catch (err) { data = null; }
                    const msg = (data && data.errors)
                        ? data.errors.map(error => error.message).join(', ')
                        : 'Something went wrong. Please email info@freshengineering.com.au or call 0492 930 492.';
                    setStatus(msg, false);
                }
            } catch (error) {
                setStatus('Network error. Please email info@freshengineering.com.au or call 0492 930 492.', false);
            } finally {
                // Reset button state
                submitBtn.disabled = false;
                submitBtn.innerText = originalBtnText;
            }
        });
    }
});
