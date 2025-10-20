$(document).ready(function () {
    let score = 0;
    let matches = 0;
    const totalMatches = 4;
    let correctMatches = new Set();

    // Initialize the game
    function initGame() {
        // Make draggable items draggable with iPad support
        $('.draggable-item').draggable({
            revert: 'invalid',
            helper: 'original',
            cursor: 'move',
            opacity: 0.8,
            zIndex: 1000,
            refreshPositions: true,
            distance: 10, // Minimum distance before drag starts (helps with touch)
            delay: 0, // No delay for touch devices
            drag: function (event, ui) {
                // Smooth dragging with better visual feedback
                ui.helper.css({
                    'transform': 'rotate(2deg)',
                    'box-shadow': '0 8px 25px rgba(0, 0, 0, 0.3)'
                });

                // Prevent scrolling on iPad during drag
                if (event.originalEvent && event.originalEvent.touches) {
                    event.originalEvent.preventDefault();
                }
            },
            start: function (event, ui) {
                $(this).addClass('ui-draggable-dragging');
                $(this).css({
                    'transition': 'none',
                    'transform': 'scale(1.05)'
                });

                // Prevent scrolling on iPad during drag
                if (event.originalEvent && event.originalEvent.touches) {
                    event.originalEvent.preventDefault();
                }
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
                // Smooth hover effect
                $(this).css({
                    'transform': 'scale(1.02)',
                    'transition': 'all 0.2s ease'
                });
            },
            out: function (event, ui) {
                // Smooth out effect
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

                // Reset drop zone transform
                $(this).css({
                    'transform': 'scale(1)',
                    'transition': 'all 0.3s ease'
                });

                // Check if the match is correct
                if (itemMatch === dropZoneMatch) {
                    handleCorrectMatch(draggedItem, dropZone);
                } else {
                    handleIncorrectMatch(draggedItem, dropZone);
                }
            }
        });

        // Initialize score display
        updateScore();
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
        clonedItem.removeClass('ui-draggable ui-draggable-dragging');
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

        // Smooth revert animation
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
    }

    function resetGame() {
        // Reset variables
        score = 0;
        matches = 0;
        correctMatches.clear();

        // Reset all draggable items
        $('.draggable-item').removeClass('correct-match').draggable('enable');

        // Clear all drop zones and reset their state
        $('.drop-area').empty().html('<span class="placeholder-text">Drop items here</span>');
        $('.drop-zone').removeClass('correct-match-zone');

        // Reset score display
        updateScore();

        // Clear feedback
        $('#feedback').empty().removeClass('success error info');

        // Re-enable check answers button
        $('#check-answers').prop('disabled', false);

        // Recreate all draggable items in case some were removed
        recreateDraggableItems();

        // showFeedback('Game reset! Start matching the images!', 'info');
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

        // Reinitialize draggable functionality
        $('.draggable-item').draggable({
            revert: 'invalid',
            helper: 'original',
            cursor: 'move',
            opacity: 0.8,
            zIndex: 1000,
            refreshPositions: true,
            drag: function (event, ui) {
                // Smooth dragging with better visual feedback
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
            $(this).css('transform', 'translateY(-2px)');
        },
        function () {
            if (!$(this).hasClass('correct-match')) {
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

    // Add comprehensive touch support for iPad and iPhone
    if ('ontouchstart' in window) {
        // Prevent default touch behaviors that interfere with drag and drop
        $('.draggable-item').on('touchstart touchmove touchend', function (e) {
            // Only prevent default for touch events during drag operations
            if ($(this).hasClass('ui-draggable-dragging')) {
                e.preventDefault();
            }
        });

        // Improve touch responsiveness
        $('.draggable-item').on('touchstart', function (e) {
            // Add visual feedback immediately on touch start
            $(this).addClass('touch-active');

            // Prevent iOS Safari zoom on double tap
            e.preventDefault();
        });

        $('.draggable-item').on('touchend touchcancel', function (e) {
            // Remove visual feedback when touch ends
            $(this).removeClass('touch-active');
        });

        // Prevent iOS zoom on double tap for all touch elements
        $('.draggable-item, .drop-area').on('touchend', function (e) {
            e.preventDefault();
        });

        // Handle orientation change for mobile devices
        $(window).on('orientationchange', function () {
            setTimeout(function () {
                // Refresh draggable positions after orientation change
                $('.draggable-item').draggable('refreshPositions');
            }, 100);
        });
    }

    // iPad-specific optimizations
    if (navigator.userAgent.match(/iPad/i)) {
        // Increase touch target sizes for better iPad interaction
        $('.draggable-item, .drop-area').css({
            'min-height': '120px',
            'min-width': '120px'
        });

        // Optimize for iPad viewport
        $('body').css({
            'touch-action': 'none', // Prevent default touch behaviors
            'user-select': 'none', // Prevent text selection
            '-webkit-user-select': 'none',
            '-webkit-touch-callout': 'none'
        });
    }

    // iPhone-specific optimizations
    if (navigator.userAgent.match(/iPhone/i)) {
        // Optimize touch targets for iPhone
        $('.draggable-item, .drop-area').css({
            'min-height': '100px',
            'min-width': '100px'
        });

        // Prevent iOS Safari zoom on double tap
        $('body').css({
            'touch-action': 'manipulation',
            '-webkit-touch-callout': 'none',
            '-webkit-user-select': 'none',
            'user-select': 'none'
        });

        // Optimize for iPhone viewport
        $('.game-container').css({
            'padding': '10px',
            'margin': '10px'
        });
    }

    // General mobile optimizations
    if (window.innerWidth <= 767) {
        // Adjust layout for small screens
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
