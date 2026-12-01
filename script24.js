(function () {
    var DIR = 'images/index24/';
    /* id = vị trí đúng (0..3) */
    var STEPS = [
        { id: 0, file: 'đưa-nước-biển-vào-ruộng-muối.jpg', cap: 'Đưa nước biển vào ruộng muối' },
        { id: 1, file: 'dàn-nước-biển-trên-ruộng.jpg', cap: 'Dàn nước biển trên ruộng' },
        { id: 2, file: 'phơi-nắng-tạo-thành-hạt-muối.jpg', cap: 'Phơi nắng tạo thành hạt muối' },
        { id: 3, file: 'thu-hoạch-muối.jpg', cap: 'Thu hoạch muối' }
    ];

    var el = {
        pool: document.getElementById('pool'),
        slots: document.getElementById('slots'),
        msg: document.getElementById('msg'),
        msgText: document.getElementById('msg-text'),
        popup: document.getElementById('popup'),
        q: document.getElementById('div-question')
    };

    var cells = [];      /* 0-3: khay, 4-7: ô đáp án (4 + thứ tự) */
    var pieces = [];     /* pieces[id] = phần tử thẻ */
    var where = [];      /* where[id] = chỉ số ô đang chứa */
    var locked = false, timer = null;

    /* ===== ÂM THANH (giữ cách làm của bài 23) ===== */
    var sharedAc = null, beeps = null;
    function getAc() {
        if (!sharedAc) {
            var AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return null;
            sharedAc = new AC();
        }
        return sharedAc;
    }
    function silentWav() {
        var n = 4000, s = '', i;
        function u32(v) { return String.fromCharCode(v & 255, (v >> 8) & 255, (v >> 16) & 255, (v >> 24) & 255); }
        function u16(v) { return String.fromCharCode(v & 255, (v >> 8) & 255); }
        s += 'RIFF' + u32(36 + n) + 'WAVEfmt ' + u32(16) + u16(1) + u16(1) + u32(8000) + u32(8000) + u16(1) + u16(8) + 'data' + u32(n);
        for (i = 0; i < n; i++) s += String.fromCharCode(128);
        return 'data:audio/wav;base64,' + btoa(s);
    }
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

    /* Màn hình "Bấm để bắt đầu" */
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

    /* ===== TIỆN ÍCH ===== */
    function shuffle(a) {
        for (var i = a.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
        }
        return a;
    }
    function say(text, cls) {
        el.msgText.textContent = text;
        el.msg.className = 'msg' + (cls ? ' ' + cls : '');
    }
    function cellOf(i) { return cells[i]; }
    function place(id, ci) {
        where[id] = ci;
        cells[ci].appendChild(pieces[id]);
    }
    function emptyCell(from, to) {
        for (var i = from; i <= to; i++) if (!occupant(i)) return i;
        return -1;
    }
    function occupant(ci) {
        for (var id = 0; id < where.length; id++) if (where[id] === ci) return id;
        return -1;
    }
    function clearMarks() {
        for (var i = 4; i < 8; i++) cells[i].classList.remove('good', 'bad', 'over');
        for (i = 0; i < 4; i++) cells[i].classList.remove('over');
    }

    /* ===== DỰNG BÀN CHƠI ===== */
    function build() {
        el.pool.innerHTML = ''; el.slots.innerHTML = '';
        cells = []; pieces = []; where = [];
        var i, c;
        for (i = 0; i < 4; i++) {
            c = document.createElement('div');
            c.className = 'cell';
            el.pool.appendChild(c); cells.push(c);
        }
        for (i = 0; i < 4; i++) {
            c = document.createElement('div');
            c.className = 'cell slot';
            c.innerHTML = '<div class="badge b' + (i + 1) + '">' + (i + 1) + '</div>';
            el.slots.appendChild(c); cells.push(c);
        }
        STEPS.forEach(function (s) {
            var p = document.createElement('div');
            p.className = 'piece';
            var img = document.createElement('img');
            img.src = DIR + encodeURI(s.file); img.alt = s.cap; img.draggable = false;
            var cap = document.createElement('div');
            cap.className = 'cap'; cap.textContent = s.cap;
            p.appendChild(img); p.appendChild(cap);
            pieces[s.id] = p;
            attach(p, s.id);
        });
    }

    function start() {
        clearTimeout(timer);
        locked = false;
        el.popup.classList.remove('show');
        build();
        shuffle([0, 1, 2, 3]).forEach(function (id, k) { place(id, k); });
        say('Cố lên bé nhé! ❤');
    }

    /* ===== KÉO THẢ ===== */
    function cellAt(x, y) {
        var i, r;
        for (i = 0; i < 8; i++) {
            r = cells[i].getBoundingClientRect();
            if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return i;
        }
        /* chấp nhận lệch một chút quanh ô đáp án */
        var best = -1, bd = 1e9, cx, cy, d;
        for (i = 0; i < 8; i++) {
            r = cells[i].getBoundingClientRect();
            cx = (r.left + r.right) / 2; cy = (r.top + r.bottom) / 2;
            d = Math.hypot(x - cx, y - cy);
            if (d < bd && d < Math.min(r.width, r.height) * 0.6) { bd = d; best = i; }
        }
        return best;
    }

    function drop(id, target) {
        var from = where[id];
        if (target < 0 || target === from) return;
        var other = occupant(target);
        if (other >= 0) place(other, from);
        place(id, target);
        clearMarks();
        say('Cố lên bé nhé! ❤');
    }

    function attach(p, id) {
        var down = false, moved = false, sx = 0, sy = 0;
        p.addEventListener('pointerdown', function (e) {
            if (locked) return;
            down = true; moved = false; sx = e.clientX; sy = e.clientY;
            p.setPointerCapture(e.pointerId);
        });
        p.addEventListener('pointermove', function (e) {
            if (!down) return;
            var dx = e.clientX - sx, dy = e.clientY - sy;
            if (!moved && Math.sqrt(dx * dx + dy * dy) > 8) { moved = true; p.classList.add('drag'); }
            if (moved) {
                p.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(1.06)';
                var t = cellAt(e.clientX, e.clientY);
                for (var i = 0; i < 8; i++) cells[i].classList.toggle('over', i === t && t !== where[id]);
            }
        });
        function end(e) {
            if (!down) return;
            down = false;
            p.classList.remove('drag');
            p.style.transform = '';
            clearMarks();
            if (!moved) {                       /* chạm: tự bay sang ô trống */
                var from = where[id], to = from < 4 ? emptyCell(4, 7) : emptyCell(0, 3);
                if (to >= 0) drop(id, to);
                return;
            }
            drop(id, cellAt(e.clientX, e.clientY));
        }
        p.addEventListener('pointerup', end);
        p.addEventListener('pointercancel', function () {
            down = false; p.classList.remove('drag'); p.style.transform = ''; clearMarks();
        });
    }

    /* ===== POPUP SAI ===== */
    var wrongEl = document.getElementById('popup-wrong'), onWrongClose = null, wrongTimer = null;
    function showWrong(emoji, title, text, cb) {
        document.getElementById('wrong-emoji').textContent = emoji;
        document.getElementById('wrong-title').textContent = title;
        document.getElementById('wrong-text').textContent = text;
        onWrongClose = cb || null;
        wrongEl.classList.add('show');
        clearTimeout(wrongTimer);
        wrongTimer = setTimeout(closeWrong, 3500);
        try {                                   /* đọc to cho bé nghe */
            if ('speechSynthesis' in window && window.SpeechSynthesisUtterance) {
                window.speechSynthesis.cancel();
                var u = new SpeechSynthesisUtterance(title + ' ' + text);
                u.lang = 'vi-VN';
                window.speechSynthesis.speak(u);
            }
        } catch (e) { }
    }
    function closeWrong() {
        clearTimeout(wrongTimer);
        if (!wrongEl.classList.contains('show')) return;
        wrongEl.classList.remove('show');
        var cb = onWrongClose; onWrongClose = null;
        if (cb) cb();
    }
    document.getElementById('wrong-close').addEventListener('click', function () {   /* "Thử lại" = "Chơi lại" */
        clearTimeout(wrongTimer);
        onWrongClose = null;
        wrongEl.classList.remove('show');
        try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) { }
        start();
    });
    wrongEl.addEventListener('click', function (e) { if (e.target === wrongEl) closeWrong(); });

    /* ===== KIỂM TRA ===== */
    function check() {
        if (locked) return;
        clearMarks();
        var i, id, filled = 0, right = 0, wrong = [];
        for (i = 4; i < 8; i++) {
            id = occupant(i);
            if (id < 0) continue;
            filled++;
            if (id === i - 4) { right++; cells[i].classList.add('good'); }
            else { wrong.push(id); cells[i].classList.add('bad'); }
        }
        if (filled < 4) {
            beep(false);
            say('Bé hãy xếp đủ 4 hình nhé!', 'no');
            showWrong('🙂', 'Chưa đủ rồi!', 'Bé hãy xếp đủ 4 hình nhé!');
            return;
        }
        if (right === 4) {
            locked = true;
            beep(true);
            say('Giỏi quá! Con xếp đúng rồi!', 'ok');
            pieces.forEach(function (p) { p.classList.add('lock'); });
            timer = setTimeout(function () { el.popup.classList.add('show'); beep(true); }, 900);
        } else {
            beep(false);
            say('Chưa đúng rồi, bé thử lại nhé!', 'no');
            locked = true;
            showWrong('🤔', 'Chưa đúng rồi!', 'Bé thử xếp lại nhé!', function () {   /* thẻ sai trả về khay */
                wrong.forEach(function (w) {
                    var to = emptyCell(0, 3);
                    if (to >= 0) place(w, to);
                });
                clearMarks();
                locked = false;
            });
        }
    }

    document.getElementById('btn-check').addEventListener('click', check);
    document.getElementById('btn-reset').addEventListener('click', start);
    document.getElementById('popup-retry').addEventListener('click', start);
    document.getElementById('popup-close').addEventListener('click', function () { el.popup.classList.remove('show'); });

    window.speakQ = function () {
        if (!('speechSynthesis' in window) || !window.SpeechSynthesisUtterance) return;
        try {
            window.speechSynthesis.cancel();
            var u = new SpeechSynthesisUtterance('Bé sắp xếp quy trình làm muối. ' + el.q.textContent);
            u.lang = 'vi-VN';
            window.speechSynthesis.speak(u);
        } catch (e) { }
    };

    start();
})();
