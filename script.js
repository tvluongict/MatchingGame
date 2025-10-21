$(document).ready(function () {
    let score = 0;
    let matches = 0;
    const totalMatches = 4;
    let correctMatches = new Set();
    let selectedItem = null;

    const isTouchDevice = window.matchMedia("(pointer: coarse)").matches;

    function initGame() {
        console.log('Initializing game...');
        if (isTouchDevice) {
            console.log('Touch device detected, using tap-to-move system');
            initTapToMove();
        } else {
            console.log('Desktop device detected, using drag and drop');
            initDesktopDragDrop();
        }
        updateScore();
    }

    function initTapToMove() {
        console.log('Setting up tap-to-move system...');
        $('.draggable-item').off();
        $('.drop-area').off();

        $('.draggable-item').on('pointerdown', function (e) {
            e.preventDefault();
            const $item = $(this);

            if (selectedItem && selectedItem.is($item)) {
                selectedItem.removeClass('selected');
                selectedItem = null;
                return;
            }

            if (selectedItem) selectedItem.removeClass('selected');

            selectedItem = $item;
            $item.addClass('selected');
        });

        $('.drop-area').on('pointerdown', function (e) {
            if (!selectedItem) return;
            e.preventDefault();

            const $zone = $(this);
            const itemMatch = selectedItem.data('match');
            const zoneMatch = $zone.parent().data('match');

            if (itemMatch === zoneMatch) {
                handleCorrectMatch(selectedItem, $zone);
            } else {
                handleIncorrectMatch(selectedItem, $zone);
            }

            selectedItem.removeClass('selected');
            selectedItem = null;
        });
    }

    function initDesktopDragDrop() {
        $('.draggable-item').draggable({
            revert: 'invalid',
            helper: 'original',
            cursor: 'move',
            opacity: 0.8,
            zIndex: 1000,
            refreshPositions: true
        });

        $('.drop-area').droppable({
            accept: function (draggable) {
                return $(draggable).data('match') === $(this).parent().data('match');
            },
            drop: function (event, ui) {
                const draggedItem = ui.draggable;
                const dropZone = $(this);
                const itemMatch = draggedItem.data('match');
                const dropZoneMatch = dropZone.parent().data('match');

                if (itemMatch === dropZoneMatch) {
                    handleCorrectMatch(draggedItem, dropZone);
                } else {
                    handleIncorrectMatch(draggedItem, dropZone);
                }
            }
        });
    }

    function handleCorrectMatch(draggedItem, dropZone) {
        const itemId = draggedItem.data('match');
        correctMatches.add(itemId);

        const clonedItem = draggedItem.clone();
        clonedItem.removeClass('ui-draggable ui-draggable-dragging dragging touch-active selected');
        clonedItem.addClass('correct-match');
        clonedItem.css({ 'position': 'static', 'opacity': 0, 'transform': 'scale(0.8)' });

        dropZone.empty().append(clonedItem);

        clonedItem.animate({ 'opacity': 1 }, 300).css({ 'transform': 'scale(1)', 'transition': 'transform 0.3s ease' });

        dropZone.parent().addClass('correct-match-zone');

        score += 10;
        matches++;
        updateScore();

        draggedItem.fadeOut(400, function () { $(this).remove(); });

        if (matches === totalMatches) {
            setTimeout(() => {
                showFeedback('Xin chúc mừng! Bạn đã hoàn thành xuất sắc!', 'success');
                $('#check-answers').prop('disabled', true);
            }, 1000);
        }
    }

    function handleIncorrectMatch(draggedItem, dropZone) {
        showFeedback('Try again! That doesn\'t match this category.', 'error');
        dropZone.addClass('incorrect-match');
        setTimeout(() => dropZone.removeClass('incorrect-match'), 600);

        if (!isTouchDevice) {
            draggedItem.animate({ left: 0, top: 0 }, 400);
        }
    }

    function updateScore() {
        $('#score').text(score);
        $('#matches').text(matches);
        $('#total-matches').text(totalMatches);
    }

    function showFeedback(message, type) {
        $('#feedback').removeClass('success error info').addClass(type).text(message);
    }

    function resetGame() { window.location.reload(); }

    $('#reset-game').click(resetGame);
    $('#check-answers').click(() => {
        if (matches === totalMatches) showFeedback('All correct! Great job!', 'success');
        else showFeedback(`Bạn chưa hoàn thành!`, 'info');
    });

    $(document).keydown(function (e) {
        if ((e.key === 'r' || e.key === 'R') && e.ctrlKey) {
            e.preventDefault();
            resetGame();
        }
    });

    $(window).on('orientationchange resize', function () {
        const width = window.innerWidth;
        if (width < 600) {
            $('.drop-area, .draggable-item').css({ width: '80px', height: '80px' });
        } else {
            $('.drop-area, .draggable-item').css({ width: '120px', height: '120px' });
        }
    });

    // Prevent iOS double-tap zoom
    document.addEventListener('touchend', function (e) {
        if (e.touches && e.touches.length > 1) e.preventDefault();
    }, { passive: false });

    // Keyboard accessibility
    $('.draggable-item').attr('tabindex', 0);
    $(document).on('keydown', function (e) {
        if (e.key === 'Enter' && document.activeElement.classList.contains('draggable-item')) {
            $(document.activeElement).trigger('click');
        }
    });

    // Add passive listener for smoother scrolling
    window.addEventListener('touchstart', () => {}, { passive: true });

    initGame();
});
