// Deliberately expose no Node.js or privileged APIs to the website.
window.addEventListener('DOMContentLoaded', () => {
  document.documentElement.classList.add('rogo-desktop');
});