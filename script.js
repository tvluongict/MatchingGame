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
            helper: 'clone',
            cursor: 'move',
            start: function (event, ui) {
                $(this).addClass('ui-draggable-dragging');
            },
            stop: function (event, ui) {
                $(this).removeClass('ui-draggable-dragging');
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
            drop: function (event, ui) {
                const draggedItem = ui.draggable;
                const dropZone = $(this);
                const itemMatch = draggedItem.data('match');
                const dropZoneMatch = dropZone.parent().data('match');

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

        // Add to drop zone
        const clonedItem = draggedItem.clone();
        clonedItem.removeClass('ui-draggable ui-draggable-dragging');
        clonedItem.addClass('correct-match');
        clonedItem.css({
            'position': 'static',
            'transform': 'none',
            'cursor': 'default'
        });

        dropZone.empty().append(clonedItem);

        // Update score
        score += 10;
        matches++;
        updateScore();

        // Show feedback
        showFeedback('Correct! Great job!', 'success');

        // Disable the original draggable item
        draggedItem.addClass('correct-match').draggable('disable');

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

        // Revert the item
        draggedItem.animate({
            left: 0,
            top: 0
        }, 300);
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
        window.location.reload();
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
