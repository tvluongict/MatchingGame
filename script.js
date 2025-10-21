$(document).ready(function () {
    let score = 0;
    let matches = 0;
    const totalMatches = 4;
    let correctMatches = new Set();
    let selectedItem = null;
    let isDragging = false;
    let dragElement = null;
    let dragOffset = { x: 0, y: 0 };
    let touchStartPos = { x: 0, y: 0 };

    const isTouchDevice = window.matchMedia("(pointer: coarse)").matches;
    const isMobile = window.innerWidth <= 768;
    const isTablet = window.innerWidth > 768 && window.innerWidth <= 1024;

    function initGame() {
        console.log('Initializing game...');
        if (isTouchDevice) {
            console.log('Touch device detected, using enhanced touch drag and drop');
            initTouchDragDrop();
        } else {
            console.log('Desktop device detected, using drag and drop');
            initDesktopDragDrop();
        }
        updateScore();
        setupResponsiveHandlers();
    }

    function initTouchDragDrop() {
        console.log('Setting up enhanced touch drag and drop system...');
        $('.draggable-item').off();
        $('.drop-area').off();

        // Touch start event
        $('.draggable-item').on('touchstart', function (e) {
            e.preventDefault();
            const touch = e.originalEvent.touches[0];
            const $item = $(this);

            if ($item.hasClass('correct-match') || $item.parent().hasClass('drop-area')) {
                return; // Don't drag already matched items
            }

            touchStartPos = { x: touch.clientX, y: touch.clientY };
            dragElement = $item;
            isDragging = false;

            // Add visual feedback
            $item.addClass('touch-active');

            // Calculate offset from touch point to element center
            const rect = $item[0].getBoundingClientRect();
            dragOffset = {
                x: touch.clientX - rect.left - rect.width / 2,
                y: touch.clientY - rect.top - rect.height / 2
            };
        });

        // Touch move event
        $(document).on('touchmove', function (e) {
            if (!dragElement || dragElement.hasClass('correct-match')) return;

            e.preventDefault();
            const touch = e.originalEvent.touches[0];

            // Calculate distance moved to determine if we're dragging
            const deltaX = Math.abs(touch.clientX - touchStartPos.x);
            const deltaY = Math.abs(touch.clientY - touchStartPos.y);

            if (deltaX > 10 || deltaY > 10) {
                if (!isDragging && dragElement) {
                    isDragging = true;
                    dragElement.addClass('touch-dragging');
                    dragElement.css({
                        'position': 'fixed',
                        'z-index': '1000',
                        'pointer-events': 'none',
                        'transform': 'scale(1.1)',
                        'box-shadow': '0 8px 25px rgba(0, 0, 0, 0.3)'
                    });
                }

                // Update position
                const newX = touch.clientX - dragOffset.x;
                const newY = touch.clientY - dragOffset.y;

                dragElement.css({
                    'left': newX + 'px',
                    'top': newY + 'px'
                });

                // Check for drop zones under the touch point
                const elementUnderTouch = document.elementFromPoint(touch.clientX, touch.clientY);
                const dropZone = $(elementUnderTouch).closest('.drop-area');

                // Remove previous hover effects
                $('.drop-area').removeClass('hover');

                if (dropZone.length > 0) {
                    dropZone.addClass('hover');
                }
            }
        });

        // Touch end event
        $(document).on('touchend', function (e) {
            if (!dragElement) return;

            e.preventDefault();
            const touch = e.originalEvent.changedTouches[0];

            if (isDragging) {
                // Find drop zone under the touch point
                const elementUnderTouch = document.elementFromPoint(touch.clientX, touch.clientY);
                const dropZone = $(elementUnderTouch).closest('.drop-area');

                if (dropZone.length > 0) {
                    const itemMatch = dragElement.data('match');
                    const zoneMatch = dropZone.parent().data('match');

                    if (itemMatch === zoneMatch) {
                        handleCorrectMatch(dragElement, dropZone);
                    } else {
                        handleIncorrectMatch(dragElement, dropZone);
                    }
                } else {
                    // Return to original position
                    dragElement.animate({
                        'left': 0,
                        'top': 0
                    }, 300, function () {
                        dragElement.css({
                            'position': 'static',
                            'transform': 'scale(1)',
                            'box-shadow': 'none',
                            'z-index': 'auto',
                            'pointer-events': 'auto'
                        });
                    });
                }
            } else {
                // Simple tap - use tap-to-move system
                if (selectedItem && selectedItem.is(dragElement)) {
                    selectedItem.removeClass('selected');
                    selectedItem = null;
                } else {
                    if (selectedItem) selectedItem.removeClass('selected');
                    selectedItem = dragElement;
                    dragElement.addClass('selected');
                }
            }

            // Clean up
            dragElement.removeClass('touch-active touch-dragging');
            dragElement.css({
                'position': 'static',
                'left': 'auto',
                'top': 'auto',
                'transform': 'scale(1)',
                'box-shadow': 'none',
                'z-index': 'auto',
                'pointer-events': 'auto'
            });

            $('.drop-area').removeClass('hover');
            dragElement = null;
            isDragging = false;
        });

        // Handle drop zone taps for tap-to-move
        $('.drop-area').on('touchstart', function (e) {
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

    function setupResponsiveHandlers() {
        // Handle orientation changes and window resize
        $(window).on('orientationchange resize', function () {
            setTimeout(() => {
                adjustLayoutForDevice();
            }, 100);
        });

        // Initial layout adjustment
        adjustLayoutForDevice();
    }

    function adjustLayoutForDevice() {
        const width = window.innerWidth;
        const height = window.innerHeight;

        if (width <= 480) {
            // Mobile portrait
            $('.drop-area, .draggable-item').css({
                'min-width': '80px',
                'min-height': '80px',
                'padding': '8px'
            });
            $('.draggable-item img, .reference-item img').css({
                'width': '60px',
                'height': '60px'
            });
        } else if (width <= 768) {
            // Mobile landscape or small tablet
            $('.drop-area, .draggable-item').css({
                'min-width': '100px',
                'min-height': '100px',
                'padding': '10px'
            });
            $('.draggable-item img, .reference-item img').css({
                'width': '80px',
                'height': '80px'
            });
        } else if (width <= 1024) {
            // Tablet
            $('.drop-area, .draggable-item').css({
                'min-width': '120px',
                'min-height': '120px',
                'padding': '12px'
            });
            $('.draggable-item img, .reference-item img').css({
                'width': '100px',
                'height': '100px'
            });
        } else {
            // Desktop
            $('.drop-area, .draggable-item').css({
                'min-width': '120px',
                'min-height': '120px',
                'padding': '15px'
            });
            $('.draggable-item img, .reference-item img').css({
                'width': '100px',
                'height': '100px'
            });
        }
    }

    function handleCorrectMatch(draggedItem, dropZone) {
        const itemId = draggedItem.data('match');
        correctMatches.add(itemId);

        const clonedItem = draggedItem.clone();
        clonedItem.removeClass('ui-draggable ui-draggable-dragging dragging touch-active touch-dragging selected');
        clonedItem.addClass('correct-match');
        clonedItem.css({
            'position': 'static',
            'opacity': 0,
            'transform': 'scale(0.8)',
            'left': 'auto',
            'top': 'auto',
            'z-index': 'auto',
            'pointer-events': 'auto',
            'box-shadow': 'none'
        });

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

        if (isTouchDevice && isDragging) {
            // For touch devices, animate back to original position
            draggedItem.animate({
                'left': 0,
                'top': 0
            }, 400, function () {
                draggedItem.css({
                    'position': 'static',
                    'left': 'auto',
                    'top': 'auto',
                    'transform': 'scale(1)',
                    'box-shadow': 'none',
                    'z-index': 'auto',
                    'pointer-events': 'auto'
                });
            });
        } else if (!isTouchDevice) {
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

    // Prevent iOS double-tap zoom and improve touch handling
    document.addEventListener('touchend', function (e) {
        if (e.touches && e.touches.length > 1) e.preventDefault();
    }, { passive: false });

    // Prevent context menu on long press
    document.addEventListener('contextmenu', function (e) {
        if (isTouchDevice) {
            e.preventDefault();
        }
    });

    // Improve touch scrolling performance
    document.addEventListener('touchmove', function (e) {
        // Allow scrolling on the body but prevent it on draggable elements during drag
        if (dragElement && dragElement.length > 0) {
            e.preventDefault();
        }
    }, { passive: false });

    // Keyboard accessibility
    $('.draggable-item').attr('tabindex', 0);
    $(document).on('keydown', function (e) {
        if (e.key === 'Enter' && document.activeElement.classList.contains('draggable-item')) {
            $(document.activeElement).trigger('click');
        }
    });

    // Add passive listener for smoother scrolling
    window.addEventListener('touchstart', () => { }, { passive: true });

    // Prevent zoom on double tap for touch devices
    if (isTouchDevice) {
        let lastTouchEnd = 0;
        document.addEventListener('touchend', function (event) {
            const now = (new Date()).getTime();
            if (now - lastTouchEnd <= 300) {
                event.preventDefault();
            }
            lastTouchEnd = now;
        }, false);
    }

    initGame();
});
