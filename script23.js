(function () {
    var TARGET = 7;

    var el = {
        q: document.getElementById('div-question'),
        slot1: document.getElementById('slot1'),
        slot2: document.getElementById('slot2'),
        bug: document.getElementById('bug'),
        tray: document.getElementById('tray'),
        score: document.getElementById('score'),
        turn: document.getElementById('turn'),
        turns: document.getElementById('turns'),
        popup: document.getElementById('popup'),
        popupText: document.getElementById('popup-text')
    };

    var order = [], round = 0, score = 0, wrongThisRound = false, locked = false, timer = null, sharedAc = null;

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

    /* WAV im lặng dài 0,5s (8kHz, 8-bit, mono). Bản cũ có data=0 byte => iOS coi như kết thúc ngay, không đổi kênh âm thanh */
    function silentWav() {
        var n = 4000, s = '', i;
        function u32(v) { return String.fromCharCode(v & 255, (v >> 8) & 255, (v >> 16) & 255, (v >> 24) & 255); }
        function u16(v) { return String.fromCharCode(v & 255, (v >> 8) & 255); }
        s += 'RIFF' + u32(36 + n) + 'WAVEfmt ' + u32(16) + u16(1) + u16(1) + u32(8000) + u32(8000) + u16(1) + u16(8) + 'data' + u32(n);
        for (i = 0; i < n; i++) s += String.fromCharCode(128);
        return 'data:audio/wav;base64,' + btoa(s);
    }

    /* Tiếng beep bằng thẻ <audio>: iOS vẫn phát khi công tắc im lặng bật (Web Audio thì bị tắt) */
    var beeps = null;
    function toneWav(freqs, saw) {
        var rate = 22050, n = Math.floor(((freqs.length - 1) * 0.12 + 0.2) * rate), d = [], i, s = '';
        for (i = 0; i < n; i++) d.push(0);
        freqs.forEach(function (f, k) {
            var st = Math.floor(k * 0.12 * rate), len = Math.floor(0.2 * rate), j, t, ph, w;
            for (j = 0; j < len && st + j < n; j++) {
                t = j / rate; ph = (f * t) % 1;
                w = saw ? (2 * ph - 1) : Math.sin(2 * Math.PI * f * t);
                d[st + j] += w * Math.max(0, 1 - t / 0.18) * 0.5;
            }
        });
        function u32(v) { return String.fromCharCode(v & 255, (v >> 8) & 255, (v >> 16) & 255, (v >> 24) & 255); }
        function u16(v) { return String.fromCharCode(v & 255, (v >> 8) & 255); }
        s += 'RIFF' + u32(36 + n * 2) + 'WAVEfmt ' + u32(16) + u16(1) + u16(1) + u32(rate) + u32(rate * 2) + u16(2) + u16(16) + 'data' + u32(n * 2);
        for (i = 0; i < n; i++) s += u16(Math.round(Math.max(-1, Math.min(1, d[i])) * 32767) & 65535);
        return 'data:audio/wav;base64,' + btoa(s);
    }
    function getBeeps() {
        if (!beeps) {
            var mk = function (src) {
                var a = document.createElement('audio');
                a.setAttribute('playsinline', ''); a.preload = 'auto'; a.src = src;
                return a;
            };
            beeps = { ok: mk(toneWav([523, 659, 784], false)), bad: mk(toneWav([320, 230], true)), unlocked: false };
        }
        return beeps;
    }
    function unlockBeeps() {
        try {
            var b = getBeeps();
            if (b.unlocked) return;
            b.unlocked = true;
            [b.ok, b.bad].forEach(function (a) {
                a.muted = true;
                var p = a.play();
                if (p && p.then) p.then(function () { a.pause(); a.currentTime = 0; a.muted = false; })
                    .catch(function () { b.unlocked = false; a.muted = false; });
            });
        } catch (e) { }
    }
    function beep(ok) {
        try {
            var b = getBeeps(), a = ok ? b.ok : b.bad;
            a.muted = false; a.currentTime = 0;
            var p = a.play();
            if (p && p.catch) p.catch(function () { beepWA(ok); });
        } catch (e) { beepWA(ok); }
    }

    function unlockAudio() {
        unlockBeeps();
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

    function beepWA(ok) {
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

    /* Vẽ cánh bọ rùa có n chấm (SVG) */
    function wingSVG(n) {
        var dots = '', i, x, y, per = n === 6 ? 5 : n;
        for (i = 0; i < per; i++) {
            x = 50 + (i - (per - 1) / 2) * 16;
            y = n === 6 ? 46 : 60;
            dots += '<circle cx="' + x + '" cy="' + y + '" r="6.5" fill="#2b2b2b"/>';
        }
        if (n === 6) dots += '<circle cx="50" cy="80" r="6.5" fill="#2b2b2b"/>';
        return '<svg class="wing" viewBox="0 0 100 112" aria-hidden="true">' +
            '<defs><linearGradient id="g' + n + '" x1="0" y1="0" x2="1" y2="1">' +
            '<stop offset="0" stop-color="#ff7a7f"/><stop offset="1" stop-color="#e63946"/></linearGradient></defs>' +
            '<path d="M10 62 C10 22 34 4 50 4 C66 4 90 22 90 62 C90 96 72 108 50 108 C28 108 10 96 10 62Z" ' +
            'fill="url(#g' + n + ')" stroke="#c92a37" stroke-width="3"/>' +
            '<line x1="50" y1="12" x2="50" y2="98" stroke="#b01f2b" stroke-width="2" stroke-dasharray="6 6"/>' +
            dots + '</svg>';
    }

    function shuffle(a) {
        for (var i = a.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
        }
        return a;
    }

    function buildTray() {
        el.tray.innerHTML = '';
        for (var n = 1; n <= 6; n++) {
            var d = document.createElement('div');
            d.className = 'tw';
            d.innerHTML = wingSVG(n) + '<div class="lbl">' + n + ' chấm</div>';
            attach(d, n);
            el.tray.appendChild(d);
        }
    }

    function attach(d, n) {
        var down = false, moved = false, sx = 0, sy = 0;
        d.addEventListener('pointerdown', function (e) {
            if (locked) return;
            down = true; moved = false; sx = e.clientX; sy = e.clientY;
            d.setPointerCapture(e.pointerId);
        });
        d.addEventListener('pointermove', function (e) {
            if (!down) return;
            var dx = e.clientX - sx, dy = e.clientY - sy;
            if (!moved && Math.sqrt(dx * dx + dy * dy) > 8) { moved = true; d.classList.add('drag'); }
            if (moved) {
                d.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(1.15)';
                el.slot2.classList.toggle('over', overSlot(e.clientX, e.clientY));
            }
        });
        function end(e) {
            if (!down) return;
            down = false;
            el.slot2.classList.remove('over');
            d.classList.remove('drag');
            d.style.transform = '';
            if (!moved) { submit(n, d); return; }          /* chạm = chọn luôn */
            if (overSlot(e.clientX, e.clientY)) submit(n, d);
        }
        d.addEventListener('pointerup', end);
        d.addEventListener('pointercancel', function () {
            down = false; d.classList.remove('drag'); d.style.transform = '';
            el.slot2.classList.remove('over');
        });
    }

    function overSlot(x, y) {
        var r = el.slot2.getBoundingClientRect(), pad = 30;
        return x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad;
    }

    function submit(n, node) {
        if (locked) return;
        var a = order[round];
        el.slot2.className = 'slot filled';
        el.slot2.innerHTML = wingSVG(n);

        if (a + n === TARGET) {
            locked = true;
            if (!wrongThisRound) { score++; el.score.textContent = score; }
            beep(true);
            el.bug.classList.remove('hop'); void el.bug.offsetWidth; el.bug.classList.add('hop');
            Array.prototype.forEach.call(el.tray.children, function (c) { c.classList.add('lock'); });
            timer = setTimeout(next, 1800);
        } else {
            wrongThisRound = true;
            beep(false);
            node.classList.remove('shake'); void node.offsetWidth; node.classList.add('shake');
            el.slot2.classList.add('no');
            setTimeout(function () {
                if (locked) return;
                el.slot2.className = 'slot';
                el.slot2.innerHTML = '<span class="q">?</span>';
                node.classList.remove('shake');
            }, 900);
        }
    }

    function showRound() {
        var a = order[round];
        locked = false; wrongThisRound = false;
        el.turn.textContent = round + 1;
        el.slot1.innerHTML = wingSVG(a);
        el.slot2.className = 'slot';
        el.slot2.innerHTML = '<span class="q">?</span>';
        el.bug.classList.remove('hop');
        buildTray();
    }

    function next() {
        round++;
        if (round >= order.length) { showPopup(); return; }
        showRound();
    }

    function showPopup() {
        el.popupText.innerHTML = '';
        el.popup.classList.add('show');
        beep(true);
    }
    function hidePopup() { el.popup.classList.remove('show'); }

    function start() {
        clearTimeout(timer);
        hidePopup();
        order = shuffle([1, 2, 3, 4, 5, 6]);
        round = 0; score = 0;
        el.score.textContent = 0;
        el.turns.textContent = order.length;
        el.q.innerHTML = 'Ghép hai cánh lại có đủ <b>' + TARGET + '</b> chấm!';
        showRound();
    }

    document.getElementById('btn-reset').addEventListener('click', start);
    document.getElementById('popup-retry').addEventListener('click', start);
    document.getElementById('popup-close').addEventListener('click', hidePopup);

    window.speakQ = function () {
        if (!('speechSynthesis' in window) || !window.SpeechSynthesisUtterance) return;
        try {
            window.speechSynthesis.cancel();
            var u = new SpeechSynthesisUtterance(el.q.textContent + ' Cánh thứ nhất có ' + order[round] + ' chấm.');
            u.lang = 'vi-VN';
            window.speechSynthesis.speak(u);
        } catch (e) { }
    };

    start();
})();
