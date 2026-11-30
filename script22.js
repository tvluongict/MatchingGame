(function () {
    var TARGET = 7;
    /* thứ tự theo bố cục ảnh mẫu: hàng 1 (cà chua, khế, cà tím), hàng 2 (cam, xoài, thanh long) */
    var GROUPS = [
        { img: 'tomato.jpg', n: 6 },
        { img: 'star-fruit.jpg', n: 1 },
        { img: 'ca-tim.jpg', n: 3 },
        { img: 'orange.jpg', n: 5 },
        { img: 'mango.jpg', n: 2 },
        { img: 'dragon-fruit.jpg', n: 4 }
    ];
    var NEED = 3; /* số cặp cần nối */

    var board = document.getElementById('board');
    var groupsEl = document.getElementById('groups');
    var svg = document.getElementById('lines');
    var qEl = document.getElementById('div-question');
    var popup = document.getElementById('popup');
    var popupText = document.getElementById('popup-text');

    var cells = [];        /* phần tử DOM của từng nhóm */
    var links = [];        /* [{a, b}] */
    var selected = null, popupTimer = null, sharedAc = null;

    /* iOS Safari: AudioContext chỉ được mở trong lúc người dùng chạm,
       và công tắc im lặng chặn Web Audio => phát 1 thẻ <audio> câm để chuyển sang kênh "playback" */
    function getAc() {
        if (!sharedAc) {
            var AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return null;
            sharedAc = new AC();
        }
        return sharedAc;
    }

    /* WAV im lặng dài 0,5s (8kHz, 8-bit, mono). KHÔNG dùng WAV có data=0 byte với loop=true:
       trình duyệt lặp vô hạn đoạn dài 0s => treo luồng chính và RAM tăng liên tục */
    function silentWav() {
        var n = 4000, s = '', i;
        function u32(v) { return String.fromCharCode(v & 255, (v >> 8) & 255, (v >> 16) & 255, (v >> 24) & 255); }
        function u16(v) { return String.fromCharCode(v & 255, (v >> 8) & 255); }
        s += 'RIFF' + u32(36 + n) + 'WAVEfmt ' + u32(16) + u16(1) + u16(1) + u32(8000) + u32(8000) + u16(1) + u16(8) + 'data' + u32(n);
        for (i = 0; i < n; i++) s += String.fromCharCode(128);
        return 'data:audio/wav;base64,' + btoa(s);
    }

    function unlockAudio() {
        try {
            var ac = getAc();
            if (ac) {
                if (ac.state !== 'running') ac.resume();
                var b = ac.createBuffer(1, 1, 22050), s = ac.createBufferSource();
                s.buffer = b; s.connect(ac.destination);
                if (s.start) s.start(0); else s.noteOn(0);
            }
            if (!unlockAudio.el) {
                var a = document.createElement('audio');
                a.setAttribute('playsinline', '');
                a.src = silentWav();
                a.loop = true;
                unlockAudio.el = a;
                var p = a.play();
                if (p && p.catch) p.catch(function () { unlockAudio.el = null; });
            }
        } catch (e) { }
    }
    ['touchstart', 'touchend', 'pointerdown', 'pointerup', 'click', 'keydown'].forEach(function (t) {
        document.addEventListener(t, unlockAudio, { passive: true });
    });

    /* Màn hình "Bấm để bắt đầu": cú bấm đầu tiên là thao tác hợp lệ để trình duyệt cho phép phát âm thanh */
    (function () {
        var st = document.createElement('style');
        st.textContent = '.start-ov{position:fixed;top:0;left:0;right:0;bottom:0;z-index:30000;display:flex;align-items:center;justify-content:center;background:rgba(0,30,70,.55)}' +
            '.start-ov button{font:800 clamp(26px,7vw,44px) "Baloo 2","Comic Sans MS",Arial,sans-serif;padding:18px 44px;border-radius:999px;background:#2fbf5b;color:#fff;border:5px solid #1f9e46;box-shadow:0 8px 0 #1f9e46;cursor:pointer}' +
            '.start-ov button:active{transform:translateY(4px);box-shadow:0 3px 0 #1f9e46}';
        document.head.appendChild(st);
        var ov = document.createElement('div');
        ov.className = 'start-ov';
        ov.innerHTML = '<button type="button">▶ Bắt đầu</button>';
        ov.querySelector('button').addEventListener('click', function () {
            unlockAudio();
            beep(true);
            ov.parentNode.removeChild(ov);
        });
        document.body.appendChild(ov);
    })();

    function beep(ok) {
        try {
            var ac = getAc();
            if (!ac) return;
            if (ac.state !== 'running') ac.resume();
            (ok ? [523, 659, 784] : [320, 230]).forEach(function (f, i) {
                var o = ac.createOscillator(), g = ac.createGain();
                o.connect(g); g.connect(ac.destination);
                o.frequency.value = f; o.type = ok ? 'sine' : 'sawtooth';
                var t = ac.currentTime + i * 0.12;
                g.gain.setValueAtTime(0.2, t);
                g.gain.linearRampToValueAtTime(0, t + 0.18);
                o.start(t); o.stop(t + 0.2);
            });
        } catch (e) { }
    }

    function linkOf(i) {
        for (var k = 0; k < links.length; k++) if (links[k].a === i || links[k].b === i) return k;
        return -1;
    }

    function center(i) {
        var r = cells[i].getBoundingClientRect(), b = board.getBoundingClientRect();
        return { x: r.left - b.left + r.width / 2, y: r.top - b.top + r.height / 2 };
    }

    function ns(tag) { return document.createElementNS('http://www.w3.org/2000/svg', tag); }

    function drawLines(tempFrom, tempTo) {
        svg.innerHTML = '';
        links.forEach(function (l) {
            var p = center(l.a), q = center(l.b);
            var ln = ns('line');
            ln.setAttribute('x1', p.x); ln.setAttribute('y1', p.y);
            ln.setAttribute('x2', q.x); ln.setAttribute('y2', q.y);
            svg.appendChild(ln);
            [p, q].forEach(function (c) {
                var d = ns('circle');
                d.setAttribute('cx', c.x); d.setAttribute('cy', c.y); d.setAttribute('r', 8);
                svg.appendChild(d);
            });
        });
        if (tempFrom !== undefined && tempFrom !== null && tempTo) {
            var s = center(tempFrom), t = ns('line');
            t.setAttribute('class', 'temp');
            t.setAttribute('x1', s.x); t.setAttribute('y1', s.y);
            t.setAttribute('x2', tempTo.x); t.setAttribute('y2', tempTo.y);
            svg.appendChild(t);
        }
        cells.forEach(function (c, i) {
            c.classList.toggle('linked', linkOf(i) >= 0);
            c.classList.toggle('selected', selected === i);
        });
    }

    function shake(i) {
        var c = cells[i];
        c.classList.remove('no'); void c.offsetWidth; c.classList.add('no');
        setTimeout(function () { c.classList.remove('no'); }, 450);
    }

    function tryLink(a, b) {
        if (a === b) return;
        if (GROUPS[a].n + GROUPS[b].n !== TARGET) { beep(false); shake(a); shake(b); return; }
        /* nối lại thì bỏ nối cũ của hai nhóm */
        links = links.filter(function (l) { return l.a !== a && l.b !== a && l.a !== b && l.b !== b; });
        links.push({ a: a, b: b });
        beep(true);
        drawLines();
        if (links.length === NEED) {
            clearTimeout(popupTimer);
            popupTimer = setTimeout(showPopup, 600);
        }
    }

    function groupAt(x, y) {
        var e = document.elementFromPoint(x, y);
        var g = e && e.closest ? e.closest('.grp') : null;
        return g ? cells.indexOf(g) : -1;
    }

    function build() {
        groupsEl.innerHTML = '';
        cells = GROUPS.map(function (g, i) {
            var d = document.createElement('div');
            d.className = 'grp';
            for (var k = 0; k < g.n; k++) {
                var im = document.createElement('img');
                im.src = 'images/index22/' + g.img; im.alt = ''; im.draggable = false;
                d.appendChild(im);
            }
            attach(d, i);
            groupsEl.appendChild(d);
            return d;
        });
    }

    function attach(d, i) {
        var down = false, moved = false, sx = 0, sy = 0;
        d.addEventListener('pointerdown', function (e) {
            down = true; moved = false; sx = e.clientX; sy = e.clientY;
            d.setPointerCapture(e.pointerId);
        });
        d.addEventListener('pointermove', function (e) {
            if (!down) return;
            if (!moved && Math.hypot(e.clientX - sx, e.clientY - sy) > 8) { moved = true; selected = null; }
            if (moved) {
                var b = board.getBoundingClientRect();
                drawLines(i, { x: e.clientX - b.left, y: e.clientY - b.top });
                var t = groupAt(e.clientX, e.clientY);
                cells.forEach(function (c, k) { c.classList.toggle('target', k === t && k !== i); });
            }
        });
        function end(e) {
            if (!down) return;
            down = false;
            cells.forEach(function (c) { c.classList.remove('target'); });
            if (moved) {
                var t = groupAt(e.clientX, e.clientY);
                drawLines();
                if (t >= 0) tryLink(i, t);
                return;
            }
            /* chạm: chọn nhóm / chạm nhóm thứ hai để nối / chạm nhóm đã nối để gỡ */
            if (selected === null) {
                var k = linkOf(i);
                if (k >= 0) { links.splice(k, 1); drawLines(); return; }
                selected = i; drawLines();
            } else if (selected === i) {
                selected = null; drawLines();
            } else {
                var s = selected; selected = null; drawLines(); tryLink(s, i);
            }
        }
        d.addEventListener('pointerup', end);
        d.addEventListener('pointercancel', function () { down = false; moved = false; drawLines(); });
    }

    function showPopup() {
        popupText.innerHTML = '';
        popup.classList.add('show');
        beep(true);
    }
    function hidePopup() { clearTimeout(popupTimer); popup.classList.remove('show'); }

    function start() {
        hidePopup();
        links = []; selected = null;
        qEl.innerHTML = 'Bé nối hai nhóm để được số lượng <b>' + TARGET + '</b>.';
        build();
        drawLines();
    }

    document.getElementById('btn-reset').addEventListener('click', start);
    document.getElementById('popup-retry').addEventListener('click', start);
    document.getElementById('popup-close').addEventListener('click', hidePopup);
    window.addEventListener('resize', function () { drawLines(); });
    window.addEventListener('load', function () { drawLines(); });

    window.speakQ = function () {
        if (!('speechSynthesis' in window) || !window.SpeechSynthesisUtterance) return;
        try {
            window.speechSynthesis.cancel();
            var u = new SpeechSynthesisUtterance(qEl.textContent);
            u.lang = 'vi-VN';
            window.speechSynthesis.speak(u);
        } catch (e) { }
    };

    start();
})();
