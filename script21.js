(function () {

    /* Mỗi nhiệm vụ: tách N củ cà rốt vào 2 giỏ */
    var TASKS = [{ green: 4, yellow: 3 }];

    var el = {
        q: document.getElementById('div-question'),
        apples: document.getElementById('apples'),
        source: document.getElementById('source'),
        btnReset: document.getElementById('btn-reset'),
        fb: document.getElementById('fb'),
        card: document.querySelector('.card-main'),
        green: { box: document.getElementById('basket-green'), count: document.getElementById('count-green'), items: document.getElementById('items-green') },
        yellow: { box: document.getElementById('basket-yellow'), count: document.getElementById('count-yellow'), items: document.getElementById('items-yellow') }
    };

    var task = 0, total = 0, selected = null, fullH = 0, wasWrong = false;
    /* mỗi quả táo: { id, where: 'source' | 'green' | 'yellow' } */
    var apples = [];

    /* dùng chung 1 AudioContext (iPad/Safari giới hạn số context được tạo) */
    var sharedAc = null;

    /* iOS Safari: AudioContext chỉ được mở trong lúc người dùng chạm (touchend/click),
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
            var notes = ok ? [523, 659, 784] : [320, 230];
            notes.forEach(function (f, i) {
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

    function count(where) {
        return apples.filter(function (a) { return a.where === where; }).length;
    }

    function makeApple(a, small) {
        var d = document.createElement('div');
        d.className = 'apple' + (small ? ' small' : '') + (selected === a.id ? ' selected' : '');
        d.innerHTML = '<img src="images/index21/carot.jpg" alt="" draggable="false">';
        var justDragged = false;

        if (a.where === 'source') {
            var sx = 0, sy = 0, down = false, dragging = false;

            d.addEventListener('pointerdown', function (e) {
                down = true; dragging = false;
                sx = e.clientX; sy = e.clientY;
                d.setPointerCapture(e.pointerId);
            });

            d.addEventListener('pointermove', function (e) {
                if (!down) return;
                var dx = e.clientX - sx, dy = e.clientY - sy;
                if (!dragging && Math.sqrt(dx * dx + dy * dy) > 6) {
                    dragging = true;
                    d.classList.add('dragging');
                }
                if (dragging) {
                    d.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(1.15)';
                    var b = basketAt(e.clientX, e.clientY);
                    el.green.box.classList.toggle('hover', b === 'green' && !isFull('green'));
                    el.yellow.box.classList.toggle('hover', b === 'yellow' && !isFull('yellow'));
                }
            });

            var end = function (e) {
                if (!down) return;
                down = false;
                el.green.box.classList.remove('hover');
                el.yellow.box.classList.remove('hover');
                if (!dragging) return;
                dragging = false;
                justDragged = true;
                setTimeout(function () { justDragged = false; }, 0);
                d.classList.remove('dragging');
                var b = basketAt(e.clientX, e.clientY);
                if (b) {
                    selected = a.id;
                    if (!put(b)) {          /* giỏ đã đầy: củ cà rốt bay về chỗ cũ */
                        selected = null;
                        d.style.transform = '';
                    }
                } else {
                    d.style.transform = '';
                    beep(false);
                }
            };
            d.addEventListener('pointerup', end);
            d.addEventListener('pointercancel', end);
        }

        d.addEventListener('click', function (e) {
            e.stopPropagation();
            if (justDragged) return;
            if (a.where === 'source') {
                selected = selected === a.id ? null : a.id;
            } else {
                a.where = 'source';      /* chạm quả trong giỏ => trả lại nhóm */
                selected = null;
            }
            draw();
        });
        return d;
    }

    function basketAt(x, y) {
        var names = ['green', 'yellow'];
        for (var i = 0; i < names.length; i++) {
            var r = el[names[i]].box.getBoundingClientRect();
            if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return names[i];
        }
        return null;
    }

    function draw() {
        el.apples.innerHTML = '';
        el.green.items.innerHTML = '';
        el.yellow.items.innerHTML = '';

        apples.forEach(function (a) {
            if (a.where === 'source') el.apples.appendChild(makeApple(a, false));
            else el[a.where].items.appendChild(makeApple(a, true));
        });

        var g = count('green'), y = count('yellow'), left = count('source');

        /* giữ nguyên kích thước ô nhóm kể cả khi đã kéo hết cà rốt */
        if (left === total) {
            el.source.style.minHeight = '';
            fullH = el.source.offsetHeight;
        } else if (fullH) {
            el.source.style.minHeight = fullH + 'px';
        }
        el.green.count.textContent = g;
        el.yellow.count.textContent = y;
        el.green.box.classList.toggle('ready', selected !== null && !isFull('green'));
        el.yellow.box.classList.toggle('ready', selected !== null && !isFull('yellow'));
        el.green.box.classList.toggle('full', isFull('green'));
        el.yellow.box.classList.toggle('full', isFull('yellow'));

        var done = left === 0;
        /* đúng khi giỏ xanh và giỏ vàng đủ số củ theo đề */
        var ok = done && g === TASKS[task].green && y === TASKS[task].yellow;
        var wrong = done && !ok;
        if (wrong && !wasWrong) beep(false);
        wasWrong = wrong;

        /* vừa tách xong => hiện popup chúc mừng (chỉ 1 lần mỗi lượt) */
        if (ok && !wasOk) {
            clearTimeout(popupTimer);
            popupTimer = setTimeout(function () { showPopup(g, y); }, 500);
        } else if (!ok) {
            clearTimeout(popupTimer);
        }
        wasOk = ok;
    }

    /* giỏ đã đủ số củ theo đề thì không nhận thêm */
    function isFull(where) {
        return count(where) >= TASKS[task][where === 'green' ? 'green' : 'yellow'];
    }

    function rejectBasket(where) {
        beep(false);
        var box = el[where].box;
        box.classList.remove('full-no');
        void box.offsetWidth;
        box.classList.add('full-no');
        setTimeout(function () { box.classList.remove('full-no'); }, 450);
    }

    /* trả về true nếu bỏ vào giỏ thành công */
    function put(where) {
        if (selected === null) return false;
        var a = apples.filter(function (x) { return x.id === selected; })[0];
        if (!a) return false;
        if (isFull(where)) { rejectBasket(where); return false; }
        a.where = where;
        selected = null;
        beep(true);
        draw();
        var last = el[where].items.lastChild;
        if (last) last.classList.add('pop');
        return true;
    }

    el.green.box.addEventListener('click', function () { put('green'); });
    el.yellow.box.addEventListener('click', function () { put('yellow'); });

    function start(i) {
        task = i;
        total = TASKS[i].green + TASKS[i].yellow;
        selected = null;
        apples = [];
        for (var k = 0; k < total; k++) apples.push({ id: k, where: 'source' });

        el.q.textContent = 'Bé hãy chia ' + TASKS[i].green + ' củ cà rốt vào giỏ xanh và ' + TASKS[i].yellow + ' củ cà rốt vào giỏ vàng';
        el.card.style.display = '';
        el.fb.innerHTML = '';
        wasOk = false;
        wasWrong = false;
        draw();
    }

    el.btnReset.addEventListener('click', function () { start(task); });

    /* POPUP CHÚC MỪNG */
    var popup = document.getElementById('popup');
    var popupText = document.getElementById('popup-text');
    var popupTimer = null, wasOk = false;

    function showPopup(g, y) {
        popupText.innerHTML =
            '<div class="pp-line pp-green">Giỏ xanh có <b>' + g + '</b> củ cà rốt</div>' +
            '<div class="pp-line pp-yellow">Giỏ vàng có <b>' + y + '</b> củ cà rốt</div>';
        popup.classList.add('show');
        beep(true);
    }

    function hidePopup() {
        clearTimeout(popupTimer);
        popup.classList.remove('show');
    }

    document.getElementById('popup-retry').addEventListener('click', function () { hidePopup(); start(task); });
    document.getElementById('popup-close').addEventListener('click', hidePopup);

    window.speakQ = function () {
        if (!('speechSynthesis' in window) || !window.SpeechSynthesisUtterance) return;
        try {
            window.speechSynthesis.cancel();
            var u = new SpeechSynthesisUtterance(el.q.textContent);
            u.lang = 'vi-VN';
            window.speechSynthesis.speak(u);
        } catch (e) { }
    };

    /* đổi kích thước cửa sổ: đo lại ô nhóm khi đang đầy */
    window.addEventListener('resize', function () {
        if (count('source') === total) draw();
    });

    start(0);
})();
