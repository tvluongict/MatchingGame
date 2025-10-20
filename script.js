$(document).ready(function () {
    let score = 0;
    let matches = 0;
    const totalMatches = 4;
    let correctMatches = new Set();

    // Initialize the game
    function initGame() {
        console.log('Initializing game...');

        // Use tap-to-move system for touch devices
        if ('ontouchstart' in window) {
            console.log('Touch device detected, using tap-to-move system');
            initTapToMove();
        } else {
            console.log('Desktop device detected, using jQuery UI drag and drop');
            initDesktopDragDrop();
        }

        // Initialize score display
        updateScore();
    }

    // Tap-to-move system for touch devices (much more reliable)
    function initTapToMove() {
        console.log('Setting up tap-to-move system...');

        $('.draggable-item').off(); // Clear any existing handlers

        $('.draggable-item').each(function () {
            const $item = $(this);

            // Add visual feedback for touch
            $item.on('touchstart', function (e) {
                $(this).addClass('touch-active');
            });

            $item.on('touchend touchcancel', function (e) {
                $(this).removeClass('touch-active');
            });

            // Main tap handler
            $item.on('click touchend', function (e) {
                e.preventDefault();
                e.stopPropagation();

                console.log('Item tapped:', $item.data('match'));

                const itemMatch = $item.data('match');
                let moved = false;

                // Try to find a correct drop zone first
                $('.drop-area').each(function () {
                    const $zone = $(this);
                    const zoneMatch = $zone.parent().data('match');

                    if (itemMatch === zoneMatch && $zone.children('.placeholder-text').length > 0) {
                        console.log('Moving to correct zone');
                        handleCorrectMatch($item, $zone);
                        moved = true;
                        return false; // Break the loop
                    }
                });

                // If no correct zone found, try any empty zone
                if (!moved) {
                    $('.drop-area').each(function () {
                        const $zone = $(this);

                        if ($zone.children('.placeholder-text').length > 0) {
                            console.log('Moving to empty zone');
                            handleIncorrectMatch($item, $zone);
                            moved = true;
                            return false; // Break the loop
                        }
                    });
                }

                if (!moved) {
                    console.log('No empty zones available');
                    showFeedback('All drop zones are full!', 'info');
                }
            });
        });
    }

    // Desktop drag and drop using jQuery UI
    function initDesktopDragDrop() {
        $('.draggable-item').draggable({
            revert: 'invalid',
            helper: 'original',
            cursor: 'move',
            opacity: 0.8,
            zIndex: 1000,
            refreshPositions: true,
            drag: function (event, ui) {
                ui.helper.css({
                    'transform': 'rotate(2deg)',
                    'box-shadow': '0 8px 25px rgba(0, 0, 0, 0.3)'
                });
            },
            start: function (event, ui) {
                $(this).addClass('ui-draggable-dragging');
                $(this).css({
                    'transition': 'none',
                    'transform': 'scale(1.05)'
                });
            },
            stop: function (event, ui) {
                $(this).removeClass('ui-draggable-dragging');
                $(this).css({
                    'transition': 'all 0.3s ease',
                    'transform': 'scale(1)'
                });
            }
        });

        // Make drop zones droppable
        $('.drop-area').droppable({
            accept: function (draggable) {
                const itemMatch = $(draggable).data('match');
                const dropZoneMatch = $(this).parent().data('match');
                return itemMatch === dropZoneMatch;
            },
            hoverClass: 'ui-droppable-hover',
            activeClass: 'ui-droppable-active',
            tolerance: 'pointer',
            greedy: false,
            over: function (event, ui) {
                $(this).css({
                    'transform': 'scale(1.02)',
                    'transition': 'all 0.2s ease'
                });
            },
            out: function (event, ui) {
                $(this).css({
                    'transform': 'scale(1)',
                    'transition': 'all 0.2s ease'
                });
            },
            drop: function (event, ui) {
                const draggedItem = ui.draggable;
                const dropZone = $(this);
                const itemMatch = draggedItem.data('match');
                const dropZoneMatch = dropZone.parent().data('match');

                $(this).css({
                    'transform': 'scale(1)',
                    'transition': 'all 0.3s ease'
                });

                if (itemMatch === dropZoneMatch) {
                    handleCorrectMatch(draggedItem, dropZone);
                } else {
                    handleIncorrectMatch(draggedItem, dropZone);
                }
            }
        });
    }

    function handleCorrectMatch(draggedItem, dropZone) {
        // Check if this item is already correctly placed
        const itemId = draggedItem.data('match');
        if (correctMatches.has(itemId)) {
            return; // Already correctly placed
        }

        // Mark as correctly placed
        correctMatches.add(itemId);

        // Add to drop zone with smooth animation
        const clonedItem = draggedItem.clone();
        clonedItem.removeClass('ui-draggable ui-draggable-dragging dragging touch-active');
        clonedItem.addClass('correct-match');
        clonedItem.css({
            'position': 'static',
            'transform': 'none',
            'cursor': 'default',
            'opacity': '0',
            'transform': 'scale(0.8)'
        });

        dropZone.empty().append(clonedItem);

        // Smooth fade-in and scale animation
        clonedItem.animate({
            'opacity': 1
        }, 300).css({
            'transform': 'scale(1)',
            'transition': 'transform 0.3s ease'
        });

        // Keep the drop zone box visible by adding a success state
        dropZone.parent().addClass('correct-match-zone');

        // Update score
        score += 10;
        matches++;
        updateScore();

        // Show feedback
        showFeedback('Correct! Great job!', 'success');

        // Remove the original draggable item from Path 3
        draggedItem.fadeOut(500, function () {
            $(this).remove();
        });

        // Check if game is complete
        if (matches === totalMatches) {
            setTimeout(() => {
                showFeedback('Xin chúc mừng! Bạn đã hoàn thành xuất sắc!', 'success');
                $('#check-answers').prop('disabled', true);
            }, 1000);
        }
    }

    function handleIncorrectMatch(draggedItem, dropZone) {
        // Show error feedback
        showFeedback('Try again! That doesn\'t match this category.', 'error');

        // Add visual feedback
        dropZone.addClass('incorrect-match');
        setTimeout(() => {
            dropZone.removeClass('incorrect-match');
        }, 600);

        // For touch devices, just show feedback without moving the item
        if ('ontouchstart' in window) {
            return; // Don't move the item, just show feedback
        }

        // For desktop, revert the item
        draggedItem.animate({
            left: 0,
            top: 0
        }, {
            duration: 400,
            easing: 'swing',
            complete: function () {
                $(this).css({
                    'transition': 'all 0.3s ease',
                    'transform': 'scale(1)'
                });
            }
        });
    }

    function updateScore() {
        $('#score').text(score);
        $('#matches').text(matches);
        $('#total-matches').text(totalMatches);
    }

    function showFeedback(message, type) {
        const feedback = $('#feedback');
        feedback.removeClass('success error info').addClass(type).text(message);

        // Auto-hide feedback after 3 seconds
        setTimeout(() => {
            feedback.fadeOut(500, function () {
                $(this).removeClass('success error info').fadeIn(500);
            });
        }, 3000);
    }

    function resetGame() {
        window.location.reload();
    }

    function recreateDraggableItems() {
        // Clear existing draggable items
        $('.draggable-images').empty();

        // Recreate all draggable items
        const draggableItems = [
            { match: 'cat1', image: '/images/fish.jpg', text: 'Cat' },
            { match: 'cat2', image: '/images/fish.jpg', text: 'Cat' },
            { match: 'cat3', image: '/images/fish.jpg', text: 'Cat' },
            { match: 'cat4', image: '/images/fish.jpg', text: 'Cat' }
        ];

        draggableItems.forEach(item => {
            const itemElement = $(`
                <div class="draggable-item" data-match="${item.match}">
                    <img src="${item.image}" alt="${item.text}">
                    <span>${item.text}</span>
                </div>
            `);
            $('.draggable-images').append(itemElement);
        });

        // Reinitialize based on device type
        const isTouchDevice = 'ontouchstart' in window;

        if (isTouchDevice) {
            initTapToMove();
        } else {
            initDesktopDragDrop();
        }
    }

    function checkAnswers() {
        if (matches === totalMatches) {
            showFeedback('All correct! You\'ve mastered grammar categories!', 'success');
        } else {
            const remaining = totalMatches - matches;
            showFeedback(`Bạn chưa hoàn thành!`, 'info');
        }
    }

    // Event listeners
    $('#reset-game').click(resetGame);
    $('#check-answers').click(checkAnswers);

    // Initialize the game
    initGame();

    // Add some visual enhancements
    $('.draggable-item').hover(
        function () {
            if (!('ontouchstart' in window)) { // Only for desktop
                $(this).css('transform', 'translateY(-2px)');
            }
        },
        function () {
            if (!$(this).hasClass('correct-match') && !('ontouchstart' in window)) {
                $(this).css('transform', 'translateY(0)');
            }
        }
    );

    // Add keyboard accessibility
    $(document).keydown(function (e) {
        if (e.key === 'r' || e.key === 'R') {
            if (e.ctrlKey) {
                e.preventDefault();
                resetGame();
            }
        }
    });

    // Handle orientation change for mobile devices
    $(window).on('orientationchange', function () {
        setTimeout(function () {
            const isTouchDevice = 'ontouchstart' in window;
            if (isTouchDevice) {
                initTapToMove();
            }
        }, 100);
    });

    // iPad-specific optimizations
    if (navigator.userAgent.match(/iPad/i)) {
        $('.draggable-item, .drop-area').css({
            'min-height': '120px',
            'min-width': '120px'
        });

        $('body').css({
            'touch-action': 'manipulation',
            'user-select': 'none',
            '-webkit-user-select': 'none',
            '-webkit-touch-callout': 'none'
        });
    }

    // iPhone-specific optimizations
    if (navigator.userAgent.match(/iPhone/i)) {
        $('.draggable-item, .drop-area').css({
            'min-height': '100px',
            'min-width': '100px'
        });

        $('body').css({
            'touch-action': 'manipulation',
            '-webkit-touch-callout': 'none',
            '-webkit-user-select': 'none',
            'user-select': 'none'
        });

        $('.game-container').css({
            'padding': '10px',
            'margin': '10px'
        });
    }

    // General mobile optimizations
    if (window.innerWidth <= 767) {
        $('.path-section h3').css({
            'font-size': '1em',
            'padding': '8px'
        });

        $('.score-board').css({
            'flex-direction': 'column',
            'text-align': 'center'
        });
    }
});