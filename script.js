document.addEventListener('DOMContentLoaded', () => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const translations = window.SI_TRANSLATIONS || {};
  const store = {
    get(key) { try { return localStorage.getItem(key); } catch { return null; } },
    set(key, value) { try { localStorage.setItem(key, value); } catch { /* Storage may be unavailable in private or restricted browsing modes. */ } }
  };
  document.body.classList.add('js-enabled');
  const languageFromBrowser = () => {
    const browserLanguage = (navigator.language || 'fr').slice(0, 2).toLowerCase();
    return ['en', 'de'].includes(browserLanguage) ? browserLanguage : 'fr';
  };
  const savedLanguage = store.get('si-language');
  let currentLanguage = savedLanguage && translations[savedLanguage] ? savedLanguage : languageFromBrowser();
  const refreshIcons = () => {
    if (window.lucide && typeof window.lucide.createIcons === 'function') window.lucide.createIcons();
  };
  const showToast = (message) => {
    const toast = $('#siteToast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('visible');
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => toast.classList.remove('visible'), 4200);
  };
  const updateThemeControl = (theme)¶»§q«^