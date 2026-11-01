(function () {

    /* SUN RAYS */
    var raysEl = document.getElementById('rays');
    for (var i = 0; i < 12; i++) { var r = document.createElement('div'); r.className = 'ray'; r.style.transform = 'rotate(' + (i * 30) + 'deg)'; raysEl.appendChild(r); }

    /* CLOUDS */
    var cl = document.getElementById('clouds-layer');
    var cdefs = [
        { top: '7%', left: '0%', w: 120, h: 38, anim: 'cl1', op: 0.88 },
        { top: '22%', left: '18%', w: 80, h: 26, anim: 'cl2', op: 0.78 },
        { top: '4%', left: '36%', w: 140, h: 44, anim: 'cl3', op: 0.90 },
        { top: '20%', left: '58%', w: 90, h: 30, anim: 'cl4', op: 0.82 },
        { top: '9%', left: '76%', w: 110, h: 36, anim: 'cl1', op: 0.86 },
        { top: '6%', left: '105%', w: 125, h: 40, anim: 'cl3', op: 0.87 },
        { top: '21%', left: '130%', w: 85, h: 28, anim: 'cl4', op: 0.80 },
        { top: '10%', left: '158%', w: 100, h: 33, anim: 'cl2', op: 0.83 },
    ];
    var animDurs = { 'cl1': '28s', 'cl2': '38s', 'cl3': '22s', 'cl4': '32s' };
    cdefs.forEach(function (d) {
        var wrap = document.createElement('div');
        wrap.style.cssText = 'position:absolute;top:' + d.top + ';left:' + d.left + ';';
        wrap.style.animation = 'cloudmoveX ' + animDurs[d.anim] + ' linear infinite';
        var body = document.createElement('div');
        body.style.cssText = 'background:rgba(255,255,255,' + d.op + ');border-radius:50px;position:relative;width:' + d.w + 'px;height:' + d.h + 'px;';
        var b1 = document.createElement('div');
        b1.style.cssText = 'position:absolute;background:rgba(255,255,255,' + d.op + ');border-radius:50%;width:' + (d.w * 0.5) + 'px;height:' + (d.w * 0.5) + 'px;top:' + (-(d.w * 0.22)) + 'px;left:' + (d.w * 0.08) + 'px;';
        var b2 = document.createElement('div');
        b2.style.cssText = 'position:absolute;background:rgba(255,255,255,' + d.op + ');border-radius:50%;width:' + (d.w * 0.38) + 'px;height:' + (d.w * 0.38) + 'px;top:' + (-(d.w * 0.15)) + 'px;left:' + (d.w * 0.46) + 'px;';
        body.appendChild(b1); body.appendChild(b2); wrap.appendChild(body); cl.appendChild(wrap);
    });

    var style = document.createElement('style');
    style.textContent = '@keyframes cloudmoveX{from{transform:translateX(0)}to{transform:translateX(-50%)}}';
    document.head.appendChild(style);

    /* BUBBLES */
    var bb = document.getElementById('bubbles');
    for (var j = 0; j < 18; j++) {
        var b = document.createElement('div'); b.className = 'bbl';
        var sz = 3 + Math.random() * 9;
        b.style.cssText = 'width:' + sz + 'px;height:' + sz + 'px;left:' + (Math.random() * 95) + '%;animation-duration:' + (2 + Math.random() * 3.5) + 's;animation-delay:' + (Math.random() * 5) + 's;';
        bb.appendChild(b);
    }

    /* FISH on canvas */
    var cvs = document.getElementById('fish-canvas');

    function resizeCanvas() {
        var sea = cvs.parentElement;
        cvs.width = sea.offsetWidth;
        cvs.height = sea.offsetHeight;
    }
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    var fishColors = [
        { body: '#FF6F00', belly: '#FFE0B2', fin: '#E65100' },
        { body: '#E91E63', belly: '#FCE4EC', fin: '#880E4F' },
        { body: '#FFD600', belly: '#FFFDE7', fin: '#F57F17' },
        { body: '#00BCD4', belly: '#E0F7FA', fin: '#006064' },
        { body: '#8BC34A', belly: '#F1F8E9', fin: '#33691E' },
        { body: '#AB47BC', belly: '#F3E5F5', fin: '#6A1B9A' },
        { body: '#FF7043', belly: '#FBE9E7', fin: '#BF360C' },
    ];

    var fishes = [];
    for (var f = 0; f < 9; f++) {
        fishes.push({
            x: Math.random() * 800,
            speed: (0.4 + Math.random() * 0.7) * (Math.random() < 0.5 ? 1 : -1),
            size: 18 + Math.random() * 22,
            col: fishColors[f % fishColors.length],
            tail: 0,
            tailSpeed: 0.08 + Math.random() * 0.06,
            wobble: Math.random() * Math.PI * 2,
            wobbleSpeed: 0.03 + Math.random() * 0.03,
            depth: 0.2 + Math.random() * 0.75,
        });
    }

    function drawFish(ctx, fish, ch) {
        var y = fish.depth * ch * 0.85 + 10;
        var s = fish.size;
        var dir = fish.speed > 0 ? 1 : -1;
        var tail = Math.sin(fish.tail) * 0.38;
        var alpha = 0.55 + fish.depth * 0.4;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(fish.x, y + Math.sin(fish.wobble) * 3);
        if (dir < 0) ctx.scale(-1, 1);

        ctx.beginPath();
        ctx.ellipse(0, 0, s, s * 0.48, 0, 0, Math.PI * 2);
        ctx.fillStyle = fish.col.body;
        ctx.fill();

        ctx.beginPath();
        ctx.ellipse(s * 0.05, s * 0.08, s * 0.72, s * 0.28, 0, 0, Math.PI * 2);
        ctx.fillStyle = fish.col.belly;
        ctx.globalAlpha = alpha * 0.7;
        ctx.fill();
        ctx.globalAlpha = alpha;

        ctx.save();
        ctx.translate(-s * 0.9, 0);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-s * 0.55, -s * 0.42 + tail * s * 0.5);
        ctx.lineTo(-s * 0.55, s * 0.42 + tail * s * 0.5);
        ctx.closePath();
        ctx.fillStyle = fish.col.fin;
        ctx.fill();
        ctx.restore();

        ctx.beginPath();
        ctx.moveTo(-s * 0.2, -s * 0.48);
        ctx.quadraticCurveTo(s * 0.1, -s * 0.85, s * 0.4, -s * 0.48);
        ctx.fillStyle = fish.col.fin;
        ctx.fill();

        ctx.beginPath();
        ctx.ellipse(s * 0.1, s * 0.22, s * 0.28, s * 0.16, 0.4, 0, Math.PI * 2);
        ctx.fillStyle = fish.col.fin;
        ctx.globalAlpha = alpha * 0.8;
        ctx.fill();
        ctx.globalAlpha = alpha;

        ctx.beginPath();
        ctx.arc(s * 0.55, -s * 0.1, s * 0.14, 0, Math.PI * 2);
        ctx.fillStyle = '#fff';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(s * 0.57, -s * 0.1, s * 0.07, 0, Math.PI * 2);
        ctx.fillStyle = '#111';
        ctx.fill();

        ctx.restore();
    }

    var lastT = 0;
    function animate(ts) {
        var dt = Math.min(ts - lastT, 50);
        lastT = ts;
        var cw = cvs.width, ch = cvs.height;
        var ctx = cvs.getContext('2d');
        ctx.clearRect(0, 0, cw, ch);

        fishes.forEach(function (fish) {
            fish.x += fish.speed * (dt / 16);
            fish.wobble += fish.wobbleSpeed;
            fish.tail += fish.tailSpeed * dt / 16;

            if (fish.speed > 0 && fish.x > cw + fish.size * 2) fish.x = -fish.size * 2;
            if (fish.speed < 0 && fish.x < -fish.size * 2) fish.x = cw + fish.size * 2;

            drawFish(ctx, fish, ch);
        });
        requestAnimationFrame(animate);
    }
    requestAnimationFrame(animate);

    /* ================= GAME ================= */

    /* "cá heo" không chứa U/Ư nên không đưa vào trò chơi */
    var ITEMS = [
        { text: 'con ngựa', pic: 'images/index20/horse.jpg', letter: 'Ư' },
        { text: 'sư tử', pic: 'images/index20/lion.jpg', letter: 'Ư' },
        { text: 'hươu cao cổ', pic: 'images/index20/giraffe.jpg', letter: 'Ư' },
        { text: 'bạch tuộc', pic: 'images/index20/octopus.jpg', letter: 'U' },
        { text: 'chuột túi', pic: 'images/index20/kangaroo.jpg', letter: 'U' },
        { text: 'gấu trúc', pic: 'images/index20/panda.jpg', letter: 'U' },
        { text: 'con sứa', pic: 'images/index20/jellyfish.jpg', letter: 'Ư' },
        { text: 'cá sấu', pic: 'images/index20/crocodile.jpg', letter: 'U' },
        { text: 'con rùa', pic: 'images/index20/turtle.jpg', letter: 'U' },
        { text: 'con cua', pic: 'images/index20/crab.jpg', letter: 'U' },
        { text: 'chim cút', pic: 'images/index20/bird.jpg', letter: 'U' },
        { text: 'con cú', pic: 'images/index20/owl.jpg', letter: 'U' },
    ];

    var pool = document.getElementById('pool');
    var fb = document.getElementById('fb');
    var zones = Array.prototype.slice.call(document.querySelectorAll('.zone'));
    var placedCount = 0;

    function beep(ok) {
        try {
            var ac = new (window.AudioContext || window.webkitAudioContext)();
            var notes = ok ? [523, 659, 784, 1047] : [320, 230];
            notes.forEach(function (f, i) {
                var o = ac.createOscillator(), g = ac.createGain();
                o.connect(g); g.connect(ac.destination);
                o.frequency.value = f; o.type = ok ? 'sine' : 'sawtooth';
                var t = ac.currentTime + i * (ok ? 0.13 : 0.24);
                g.gain.setValueAtTime(ok ? 0 : 0.2, t);
                if (ok) g.gain.linearRampToValueAtTime(0.22, t + 0.05);
                g.gain.linearRampToValueAtTime(0, t + (ok ? 0.19 : 0.22));
                o.start(t); o.stop(t + (ok ? 0.22 : 0.25));
            });
        } catch (e) { }
    }

    function render() {
        pool.innerHTML = '';
        zones.forEach(function (z) { z.querySelector('.zone-items').innerHTML = ''; });
        fb.className = 'fb';
        fb.innerHTML = '';
        placedCount = 0;

        ITEMS.forEach(function (it) {
            var card = document.createElement('div');
            card.className = 'card';
            card.dataset.letter = it.letter;
            card.innerHTML = '<span class="pic"><img src="' + it.pic + '" alt=""></span><span class="lbl">' + it.text + '</span>';
            attachDrag(card);
            pool.appendChild(card);
        });
    }

    function zoneAt(x, y) {
        for (var i = 0; i < zones.length; i++) {
            var r = zones[i].getBoundingClientRect();
            if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return zones[i];
        }
        return null;
    }

    function attachDrag(card) {
        var sx, sy, active = false;

        card.addEventListener('pointerdown', function (e) {
            if (card.classList.contains('placed')) return;
            active = true;
            sx = e.clientX; sy = e.clientY;
            card.setPointerCapture(e.pointerId);
            card.classList.remove('back', 'wrong');
            card.classList.add('dragging');
            e.preventDefault();
        });

        card.addEventListener('pointermove', function (e) {
            if (!active) return;
            card.style.transform = 'translate(' + (e.clientX - sx) + 'px,' + (e.clientY - sy) + 'px) scale(1.06)';
            var z = zoneAt(e.clientX, e.clientY);
            zones.forEach(function (zz) { zz.classList.toggle('hover', zz === z); });
        });

        function end(e) {
            if (!active) return;
            active = false;
            zones.forEach(function (zz) { zz.classList.remove('hover'); });
            card.classList.remove('dragging');

            var z = zoneAt(e.clientX, e.clientY);
            if (!z) { snapBack(); return; }

            if (z.dataset.letter === card.dataset.letter) {
                card.style.transform = '';
                card.classList.add('placed');
                z.querySelector('.zone-items').appendChild(card);
                beep(true);
                placedCount++;
                if (placedCount === ITEMS.length) win();
            } else {
                beep(false);
                card.classList.add('wrong');
                snapBack();
                fb.className = 'fb no';
                fb.innerHTML = '<div class="result-message no">❌ Sai mất rồi, hãy thử lại nhé!</div>';
                clearTimeout(end.t);
                end.t = setTimeout(function () { if (placedCount < ITEMS.length) { fb.className = 'fb'; fb.innerHTML = ''; } }, 1800);
            }
        }

        function snapBack() {
            card.classList.add('back');
            card.style.transform = '';
        }

        card.addEventListener('pointerup', end);
        card.addEventListener('pointercancel', end);
    }

    function win() {
        fb.className = 'fb ok';
        fb.innerHTML = '<div class="result-message">🎉 Giỏi lắm! Con đã phân loại đúng hết!<span class="stars">⭐⭐⭐</span></div><br>' +
            '<button class="btn-retry btn-next" onclick="back()" style="margin-right: 15px">◀️</button>' +
            '<button class="btn-retry" onclick="retry()">🔄</button>' +
            '<button class="btn-retry btn-next" onclick="next()">▶️</button>';
    }

    window.next = function () { window.location.href = 'index3.html'; };
    window.back = function () { window.location.href = 'index1.html'; };
    window.retry = render;

    window.speakQ = function () {
        var audio = document.getElementById('myAudio');
        audio.play().catch(function (err) { console.log('Play failed:', err); });
    };

    render();
})();
