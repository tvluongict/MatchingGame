$(document).ready(function () {
    let score = 0;
    let matches = 0;
    const totalMatches = 4;
    let correctMatches = new Set();

    // Initialize the game
    function initGame() {
        // Make draggable items draggable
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
                showFeedback('Congratulations! You completed the game!', 'success');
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

        // Auto-hide after 3 seconds
        setTimeout(() => {
            feedback.fadeOut(500, function () {
                $(this).removeClass('success error info').fadeIn(500);
            });
        }, 3000);
    }

    function resetGame() {
        // Reset variables
        score = 0;
        matches = 0;
        correctMatches.clear();

        // Reset all draggable items
        $('.draggable-item').removeClass('correct-match').draggable('enable');

        // Clear all drop zones
        $('.drop-area').empty().html('<span class="placeholder-text">Drop items here</span>');

        // Reset score display
        updateScore();

        // Clear feedback
        $('#feedback').empty().removeClass('success error info');

        // Re-enable check answers button
        $('#check-answers').prop('disabled', false);

        // Recreate all draggable items in case some were removed
        recreateDraggableItems();

        showFeedback('Game reset! Start matching the images!', 'info');
    }

    function recreateDraggableItems() {
        // Clear existing draggable items
        $('.draggable-images').empty();

        // Recreate all draggable items
        const draggableItems = [
            { match: 'cat', image: '/images/1.png', text: 'Cat' },
            { match: 'run', image: '/images/2.png', text: 'Run' },
            { match: 'big', image: '/images/3.png', text: 'Big' },
            { match: 'book', image: '/images/4.png', text: 'Book' }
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
            showFeedback(`You have ${remaining} more matches to complete!`, 'info');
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

    // Add touch support for mobile devices
    if ('ontouchstart' in window) {
        $('.draggable-item').on('touchstart', function (e) {
            e.preventDefault();
        });
    }
});
