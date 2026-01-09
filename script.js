const dynamicTextElement = document.getElementById('dynamic-text');

const phrases = [
    "world...",
    "guys and girls..."
];

let phraseIndex = 0;
let charIndex = 0;
let isDeleting = false;
let isWaiting = false;

// Typing configuration
const typingSpeed = 250; // ms per char (Slower)
const deletingSpeed = 100; // ms per char
const pauseEnd = 2500; // pause after typing full phrase (Longer pause)
const pauseStart = 800; // pause before starting to type

function typeEffect() {
    const currentPhrase = phrases[phraseIndex];

    if (isDeleting) {
        // Deleting text
        dynamicTextElement.textContent = currentPhrase.substring(0, charIndex - 1);
        charIndex--;

        // Finished deleting?
        if (charIndex === 0) {
            isDeleting = false;
            phraseIndex = (phraseIndex + 1) % phrases.length; // Toggle phrase
            setTimeout(typeEffect, pauseStart); // Pause before retyping
        } else {
            setTimeout(typeEffect, deletingSpeed);
        }
    } else {
        // Typing text
        dynamicTextElement.textContent = currentPhrase.substring(0, charIndex + 1);
        charIndex++;

        // Finished typing?
        if (charIndex === currentPhrase.length) {
            isDeleting = true;
            setTimeout(typeEffect, pauseEnd); // Pause at end of phrase
        } else {
            // Randomize typing speed slightly for realism
            const randomTypingSpeed = typingSpeed + (Math.random() * 50 - 25);
            setTimeout(typeEffect, randomTypingSpeed);
        }
    }
}

// Start the animation
document.addEventListener('DOMContentLoaded', () => {
    // Initial state: "world..." is NOT already there, we assume we might want to type it out 
    // OR if the user wants it to start with "hello world..." already present, we can adjust.
    // The prompt says: "The cursor begins deleting the word 'world…' character by character"
    // So we need to start with "world..." fully typed.

    phraseIndex = 0; // "world..."
    charIndex = phrases[0].length;
    dynamicTextElement.textContent = phrases[0];
    isDeleting = true; // Start by deleting

    // Wait a moment before starting the delete to let user see "hello world..."
    setTimeout(typeEffect, 2000);
});
