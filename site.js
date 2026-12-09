(function ($) {
    'use strict';
    var root = document.documentElement;
    var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* Theme */
    function storedTheme() { try { return localStorage.getItem('theme'); } catch (e) { return null; } }
    function currentTheme() {
        return root.getAttribute('data-theme') ||
            (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    }
    function applyTheme(theme) {
        root.setAttribute('data-theme', theme);
        root.setAttribute('data-bs-theme', theme);
    }
    var saved = storedTheme();
    if (saved) { applyTheme(saved); } else { root.setAttribute('data-bs-theme', currentTheme()); }
    $('#themeToggle').on('click', function () {
        var next = currentTheme() === 'dark' ? 'light' : 'dark';
        applyTheme(next);
        try { localStorage.setItem('theme', next); } catch (e) { /* storage is optional */ }
    });

    /* Smooth scrolling and mobile menu */
    $(document).on('click', 'a[href^="#"]', function (e) {
        var target = document.getElementById(this.getAttribute('href').slice(1));
        if (!target) { return; }
        e.preventDefault();
        var menu = document.getElementById('menu');
        if (menu.classList.contains('show') && window.bootstrap) {
            window.bootstrap.Collapse.getOrCreateInstance(menu).hide();
        }
        target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
    });

    /* Current section in the menu, and back-to-top */
    function onScroll() {
        var current = '';
        $('main section[id]').each(function () {
            if (this.getBoundingClientRect().top <= 120) { current = this.id; }
        });
        $('.nav-link').each(function () {
            $(this).toggleClass('current', this.getAttribute('href') === '#' + current);
        });
        document.getElementById('toTop').hidden = window.scrollY < 500;
    }
    $(window).on('scroll', onScroll);
    onScroll();
    $('#toTop').on('click', function () { window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' }); });
    $('#year').text(new Date().getFullYear());

    /* Reveal cards as they scroll into view */
    if ('IntersectionObserver' in window) {
        var observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) { entry.target.classList.add('in'); observer.unobserve(entry.target); }
            });
        }, { threshold: 0.1 });
        $('.reveal').each(function () {
            if (this.getBoundingClientRect().top > window.innerHeight) { observer.observe(this); }
        });
    }

    /* Project filter */
    $('.filter').on('click', function () {
        var key = $(this).data('filter');
        $('.filter').removeClass('active').attr('aria-pressed', 'false');
        $(this).addClass('active').attr('aria-pressed', 'true');
        $('.project').each(function () {
            this.hidden = key !== 'all' && String($(this).data('tech')).split(' ').indexOf(key) === -1;
        });
        $('#filterStatus').text($('.project:not([hidden])').length + ' projects shown');
    });

    /* Contact form */
    var $form = $('#contactForm');
    var rules = {
        FullName: { label: 'your full name', min: 2, max: 100 },
        Email: { label: 'your email address', min: 5, max: 150 },
        Subject: { label: 'a subject', min: 3, max: 150 },
        Message: { label: 'a message', min: 10, max: 2000 }
    };
    function setError(name, text) {
        $form.find('[name="' + name + '"]').toggleClass('is-invalid', !!text).attr('aria-invalid', !!text);
        $form.find('[data-for="' + name + '"]').text(text || '');
    }
    function validateField(name) {
        var rule = rules[name];
        var value = $.trim($form.find('[name="' + name + '"]').val());
        var error = '';
        if (!value) { error = 'Please enter ' + rule.label + '.'; }
        else if (name === 'Email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) { error = 'Enter an email like name@example.com.'; }
        else if (value.length < rule.min) { error = 'Use at least ' + rule.min + ' characters.'; }
        else if (value.length > rule.max) { error = 'Use no more than ' + rule.max + ' characters.'; }
        setError(name, error);
        return !error;
    }
    function status(text, kind) { $('#formStatus').text(text).attr('class', kind || ''); }

    $form.on('input', '.is-invalid', function () { validateField(this.name); });
    $form.on('submit', function (e) {
        e.preventDefault();
        status('');
        var invalid = Object.keys(rules).filter(function (name) { return !validateField(name); });
        if (invalid.length) { $form.find('[name="' + invalid[0] + '"]').trigger('focus'); return; }
        if ($form.data('preview')) { status('Preview only: your details are valid, but nothing was sent.', 'ok'); return; }

        var $button = $form.find('[type="submit"]').prop('disabled', true).text('Sending…');
        $.ajax({ url: $form.attr('action'), method: 'POST', data: $form.serialize(), timeout: 20000 })
            .done(function (res) { $form[0].reset(); status(res.message, 'ok'); })
            .fail(function (xhr) {
                var res = xhr.responseJSON || {};
                $.each(res.errors || {}, setError);
                status(res.message || (xhr.status === 429
                    ? 'Too many messages. Please try again in a few minutes.'
                    : 'Your message was not sent. Please try again.'), 'error');
            })
            .always(function () { $button.prop('disabled', false).text('Send Message'); });
    });

    /* Animated network behind the hero */
    var canvas = document.getElementById('techCanvas');
    if (canvas) {
        var ctx = canvas.getContext('2d'), nodes = [], width = 0, height = 0, visible = true;
        var resize = function () {
            width = canvas.width = canvas.offsetWidth;
            height = canvas.height = canvas.offsetHeight;
            nodes = [];
            for (var i = 0; i < Math.min(70, Math.floor(width / 18)); i++) {
                nodes.push({ x: Math.random() * width, y: Math.random() * height, dx: (Math.random() - 0.5) * 0.35, dy: (Math.random() - 0.5) * 0.35 });
            }
        };
        var draw = function () {
            ctx.clearRect(0, 0, width, height);
            nodes.forEach(function (a, i) {
                a.x += a.dx; a.y += a.dy;
                if (a.x < 0 || a.x > width) { a.dx *= -1; }
                if (a.y < 0 || a.y > height) { a.dy *= -1; }
                ctx.fillStyle = 'rgba(130,170,255,.65)';
                ctx.fillRect(a.x - 1.5, a.y - 1.5, 3, 3);
                for (var j = i + 1; j < nodes.length; j++) {
                    var b = nodes[j], d = Math.hypot(a.x - b.x, a.y - b.y);
                    if (d < 120) {
                        ctx.strokeStyle = 'rgba(130,140,255,' + (0.28 * (1 - d / 120)) + ')';
                        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
                    }
                }
            });
        };
        var loop = function () { if (visible) { draw(); } window.requestAnimationFrame(loop); };
        resize();
        $(window).on('resize', function () { if (canvas.offsetWidth !== width) { resize(); draw(); } });
        if ('IntersectionObserver' in window) {
            new IntersectionObserver(function (entries) { visible = entries[0].isIntersecting; }).observe(canvas);
        }
        if (reducedMotion) { draw(); } else { loop(); }
    }
}(window.jQuery));
