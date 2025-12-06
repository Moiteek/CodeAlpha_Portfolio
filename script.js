/* ===========================================
   PORTFOLIO JS - MODERN REWRITE
   =========================================== */

// Configuration
const CONFIG = {
  animation: {
    revealThreshold: 0.15,
    slideThreshold: 0.1,
    staggerDelay: 100,
    scrollBehavior: 'smooth'
  },
  storage: {
    themeKey: 'portfolio-theme',
    themeExpiry: 30 // days
  },
  pwa: {
    serviceWorkerPath: '/sw.js',
    debug: false
  }
};

// State management
const STATE = {
  theme: null,
  isDarkMode: false,
  isMobile: window.innerWidth < 768,
  currentYear: new Date().getFullYear(),
  observers: new Map()
};

/* ===========================================
   DOM ELEMENTS
   =========================================== */

// Cache DOM elements
const DOM = {
  root: document.documentElement,
  // Navigation
  navToggle: document.getElementById('nav-toggle'),
  navMenu: document.getElementById('nav-menu'),
  navLinks: document.querySelectorAll('.nav-link'),
  // Theme
  themeToggle: document.getElementById('theme-toggle'),
  themeIcon: document.querySelector('.theme-icon'),
  themeLabel: document.querySelector('.theme-label'),
  // Sections
  reveals: document.querySelectorAll('.reveal'),
  slides: document.querySelectorAll('.slide'),
  projectsSection: document.getElementById('projects'),
  // Footer
  currentYear: document.getElementById('current-year'),
  // Misc
  skipLink: document.querySelector('.skip-link'),
  allAnchorLinks: document.querySelectorAll('a[href^="#"]')
};

/* ===========================================
   UTILITY FUNCTIONS
   =========================================== */

/**
 * Debounce function for performance optimization
 */
const debounce = (func, wait = 100) => {
  let timeout;
  return (...args) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func.apply(this, args), wait);
  };
};

/**
 * Throttle function for scroll/resize events
 */
const throttle = (func, limit = 100) => {
  let inThrottle;
  return (...args) => {
    if (!inThrottle) {
      func.apply(this, args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
};

/**
 * Check if element is in viewport
 */
const isInViewport = (element) => {
  const rect = element.getBoundingClientRect();
  return (
    rect.top <= (window.innerHeight || document.documentElement.clientHeight) * 0.85 &&
    rect.bottom >= 0
  );
};

/**
 * Set localStorage with expiry
 */
const setWithExpiry = (key, value, ttlDays) => {
  const now = new Date();
  const item = {
    value: value,
    expiry: now.getTime() + (ttlDays * 24 * 60 * 60 * 1000)
  };
  localStorage.setItem(key, JSON.stringify(item));
};

/**
 * Get localStorage with expiry check
 */
const getWithExpiry = (key) => {
  const itemStr = localStorage.getItem(key);
  
  if (!itemStr) return null;
  
  try {
    const item = JSON.parse(itemStr);
    const now = new Date();
    
    if (now.getTime() > item.expiry) {
      localStorage.removeItem(key);
      return null;
    }
    
    return item.value;
  } catch (e) {
    console.warn('Error parsing localStorage item:', e);
    return null;
  }
};

/* ===========================================
   INITIALIZATION
   =========================================== */

/**
 * Initialize the application
 */
const init = () => {
  console.log('🚀 Portfolio initialized');
  
  // Set current year
  setCurrentYear();
  
  // Initialize theme
  initTheme();
  
  // Initialize navigation
  initNavigation();
  
  // Initialize smooth scroll
  initSmoothScroll();
  
  // Initialize animations
  initAnimations();
  
  // Initialize PWA
  initPWA();
  
  // Initialize event listeners
  initEventListeners();
  
  // Initialize lazy loading (if needed)
  initLazyLoading();
};

/* ===========================================
   THEME MANAGEMENT
   =========================================== */

/**
 * Initialize theme with system preference and persistence
 */
const initTheme = () => {
  // Get stored theme or detect system preference
  const storedTheme = getWithExpiry(CONFIG.storage.themeKey);
  const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  
  // Set initial theme
  STATE.theme = storedTheme || (systemPrefersDark ? 'dark' : 'light');
  STATE.isDarkMode = STATE.theme === 'dark';
  
  // Apply theme
  if (STATE.isDarkMode) {
    DOM.root.setAttribute('data-theme', 'dark');
  } else {
    DOM.root.removeAttribute('data-theme');
  }
  
  // Update toggle UI
  updateThemeToggle();
  
  // Listen for system theme changes
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
    if (!getWithExpiry(CONFIG.storage.themeKey)) {
      STATE.isDarkMode = e.matches;
      STATE.theme = e.matches ? 'dark' : 'light';
      
      if (e.matches) {
        DOM.root.setAttribute('data-theme', 'dark');
      } else {
        DOM.root.removeAttribute('data-theme');
      }
      
      updateThemeToggle();
    }
  });
};

/**
 * Update theme toggle button UI
 */
const updateThemeToggle = () => {
  if (!DOM.themeIcon || !DOM.themeLabel) return;
  
  if (STATE.isDarkMode) {
    DOM.themeIcon.textContent = '☀️';
    DOM.themeLabel.textContent = 'Light mode';
    DOM.themeToggle.setAttribute('aria-label', 'Switch to light mode');
    DOM.themeToggle.setAttribute('aria-pressed', 'true');
  } else {
    DOM.themeIcon.textContent = '🌙';
    DOM.themeLabel.textContent = 'Dark mode';
    DOM.themeToggle.setAttribute('aria-label', 'Switch to dark mode');
    DOM.themeToggle.setAttribute('aria-pressed', 'false');
  }
};

/**
 * Toggle theme between light and dark
 */
const toggleTheme = () => {
  STATE.isDarkMode = !STATE.isDarkMode;
  STATE.theme = STATE.isDarkMode ? 'dark' : 'light';
  
  if (STATE.isDarkMode) {
    DOM.root.setAttribute('data-theme', 'dark');
  } else {
    DOM.root.removeAttribute('data-theme');
  }
  
  // Store preference with expiry
  setWithExpiry(CONFIG.storage.themeKey, STATE.theme, CONFIG.storage.themeExpiry);
  
  // Update UI
  updateThemeToggle();
  
  // Dispatch custom event for other components
  document.dispatchEvent(new CustomEvent('themeChanged', { 
    detail: { theme: STATE.theme }
  }));
};

/* ===========================================
   NAVIGATION
   =========================================== */

/**
 * Initialize navigation
 */
const initNavigation = () => {
  if (!DOM.navToggle || !DOM.navMenu) return;
  
  // Set initial state
  DOM.navToggle.setAttribute('aria-expanded', 'false');
  DOM.navMenu.setAttribute('aria-hidden', 'true');
  
  // Close mobile menu when clicking outside
  document.addEventListener('click', (e) => {
    if (STATE.isMobile && 
        !DOM.navToggle.contains(e.target) && 
        !DOM.navMenu.contains(e.target) &&
        DOM.navToggle.getAttribute('aria-expanded') === 'true') {
      closeMobileMenu();
    }
  });
  
  // Close mobile menu on escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && DOM.navToggle.getAttribute('aria-expanded') === 'true') {
      closeMobileMenu();
      DOM.navToggle.focus();
    }
  });
  
  // Update mobile state on resize
  window.addEventListener('resize', debounce(() => {
    STATE.isMobile = window.innerWidth < 768;
    if (!STATE.isMobile) {
      closeMobileMenu();
    }
  }, 150));
};

/**
 * Toggle mobile navigation menu
 */
const toggleMobileMenu = () => {
  const isExpanded = DOM.navToggle.getAttribute('aria-expanded') === 'true';
  
  if (isExpanded) {
    closeMobileMenu();
  } else {
    openMobileMenu();
  }
};

/**
 * Open mobile menu
 */
const openMobileMenu = () => {
  DOM.navToggle.setAttribute('aria-expanded', 'true');
  DOM.navMenu.setAttribute('aria-hidden', 'false');
  DOM.navMenu.style.transform = 'translateY(0)';
  DOM.navMenu.style.opacity = '1';
};

/**
 * Close mobile menu
 */
const closeMobileMenu = () => {
  DOM.navToggle.setAttribute('aria-expanded', 'false');
  DOM.navMenu.setAttribute('aria-hidden', 'true');
  DOM.navMenu.style.transform = 'translateY(-100%)';
  DOM.navMenu.style.opacity = '0';
};

/* ===========================================
   SMOOTH SCROLL
   =========================================== */

/**
 * Initialize smooth scroll behavior
 */
const initSmoothScroll = () => {
  // Close mobile menu when clicking a nav link
  DOM.navLinks?.forEach(link => {
    link.addEventListener('click', () => {
      if (STATE.isMobile) {
        closeMobileMenu();
      }
    });
  });
  
  // Handle all anchor links
  DOM.allAnchorLinks?.forEach(anchor => {
    anchor.addEventListener('click', function(e) {
      const href = this.getAttribute('href');
      
      // Skip if it's just "#" or external link
      if (href === '#' || href.startsWith('http')) return;
      
      const target = document.querySelector(href);
      if (!target) return;
      
      e.preventDefault();
      
      // Calculate header height for offset
      const headerHeight = document.querySelector('.header')?.offsetHeight || 0;
      const targetPosition = target.getBoundingClientRect().top + window.pageYOffset;
      const offsetPosition = targetPosition - headerHeight - 20;
      
      window.scrollTo({
        top: offsetPosition,
        behavior: CONFIG.animation.scrollBehavior
      });
      
      // Update URL hash without scrolling
      history.pushState(null, null, href);
    });
  });
  
  // Handle skip link
  DOM.skipLink?.addEventListener('click', (e) => {
    const target = document.querySelector('#main-content');
    if (!target) return;
    
    e.preventDefault();
    target.setAttribute('tabindex', '-1');
    target.focus();
    setTimeout(() => target.removeAttribute('tabindex'), 1000);
  });
};

/* ===========================================
   ANIMATIONS
   =========================================== */

/**
 * Initialize scroll animations
 */
const initAnimations = () => {
  // Initialize Intersection Observers
  initRevealObserver();
  initSlideObserver();
  initStaggerObserver();
  
  // Initial check for elements already in viewport
  checkInitialView();
};

/**
 * Create observer for reveal animations
 */
const initRevealObserver = () => {
  if (!DOM.reveals.length) return;
  
  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    },
    {
      threshold: CONFIG.animation.revealThreshold,
      rootMargin: '50px'
    }
  );
  
  DOM.reveals.forEach(element => {
    revealObserver.observe(element);
  });
  
  STATE.observers.set('reveal', revealObserver);
};

/**
 * Create observer for slide animations
 */
const initSlideObserver = () => {
  if (!DOM.slides.length) return;
  
  const slideObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.style.opacity = '1';
          entry.target.style.transform = 'translateY(0)';
          observer.unobserve(entry.target);
        }
      });
    },
    {
      threshold: CONFIG.animation.slideThreshold,
      rootMargin: '100px'
    }
  );
  
  DOM.slides.forEach(element => {
    slideObserver.observe(element);
  });
  
  STATE.observers.set('slide', slideObserver);
};

/**
 * Create observer for staggered animations
 */
const initStaggerObserver = () => {
  if (!DOM.projectsSection) return;
  
  const staggerObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const cards = entry.target.querySelectorAll('.project-card');
          
          cards.forEach((card, index) => {
            setTimeout(() => {
              card.style.animation = `fadeInUp 0.6s ease ${index * 0.1}s forwards`;
            }, index * CONFIG.animation.staggerDelay);
          });
          
          observer.unobserve(entry.target);
        }
      });
    },
    {
      threshold: CONFIG.animation.revealThreshold
    }
  );
  
  staggerObserver.observe(DOM.projectsSection);
  STATE.observers.set('stagger', staggerObserver);
};

/**
 * Check elements already in viewport on load
 */
const checkInitialView = () => {
  DOM.reveals?.forEach(element => {
    if (isInViewport(element)) {
      element.classList.add('visible');
    }
  });
  
  DOM.slides?.forEach(element => {
    if (isInViewport(element)) {
      element.style.opacity = '1';
      element.style.transform = 'translateY(0)';
    }
  });
};

/* ===========================================
   PWA / SERVICE WORKER
   =========================================== */

/**
 * Initialize Progressive Web App features
 */
const initPWA = () => {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register(CONFIG.pwa.serviceWorkerPath)
        .then(registration => {
          if (CONFIG.pwa.debug) {
            console.log('✅ Service Worker registered:', registration);
          }
          
          // Check for updates
          registration.addEventListener('updatefound', () => {
            const newWorker = registration.installing;
            if (newWorker) {
              newWorker.addEventListener('statechange', () => {
                if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                  // New update available
                  showUpdateNotification();
                }
              });
            }
          });
        })
        .catch(error => {
          if (CONFIG.pwa.debug) {
            console.warn('❌ Service Worker registration failed:', error);
          }
        });
    });
    
    // Handle controller change (page refresh after update)
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (CONFIG.pwa.debug) {
        console.log('🔄 Service Worker controller changed');
      }
    });
  }
  
  // Add install prompt handling (optional)
  initInstallPrompt();
};

/**
 * Show update notification to user
 */
const showUpdateNotification = () => {
  // You can implement a UI notification here
  if (CONFIG.pwa.debug) {
    console.log('🔄 New version available! Refresh to update.');
  }
};

/**
 * Handle PWA install prompt
 */
let deferredPrompt;
const initInstallPrompt = () => {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    
    // Show install button (you can implement this in your UI)
    // showInstallButton();
  });
  
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    if (CONFIG.pwa.debug) {
      console.log('📱 PWA installed successfully');
    }
  });
};

/* ===========================================
   LAZY LOADING
   =========================================== */

/**
 * Initialize lazy loading for images
 */
const initLazyLoading = () => {
  if ('IntersectionObserver' in window) {
    const lazyImages = document.querySelectorAll('img[data-src]');
    
    const imageObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const img = entry.target;
          img.src = img.dataset.src;
          img.removeAttribute('data-src');
          imageObserver.unobserve(img);
        }
      });
    });
    
    lazyImages.forEach(img => imageObserver.observe(img));
  }
};

/* ===========================================
   MISC FUNCTIONS
   =========================================== */

/**
 * Set current year in footer
 */
const setCurrentYear = () => {
  if (DOM.currentYear) {
    DOM.currentYear.textContent = STATE.currentYear;
  }
};

/**
 * Initialize all event listeners
 */
const initEventListeners = () => {
  // Theme toggle
  DOM.themeToggle?.addEventListener('click', toggleTheme);
  
  // Mobile navigation toggle
  DOM.navToggle?.addEventListener('click', toggleMobileMenu);
  
  // Keyboard navigation
  document.addEventListener('keydown', (e) => {
    // Tab key - add focus styles
    if (e.key === 'Tab') {
      document.body.classList.add('using-keyboard');
    }
  });
  
  document.addEventListener('mousedown', () => {
    document.body.classList.remove('using-keyboard');
  });
  
  // Add CSS for focus-visible polyfill
  if (!CSS.supports('selector(:focus-visible)')) {
    document.body.classList.add('focus-visible-polyfill');
  }
};

/* ===========================================
   PERFORMANCE OPTIMIZATIONS
   =========================================== */

/**
 * Preload critical resources
 */
const preloadResources = () => {
  const preloadLinks = [
    { href: 'style.css', as: 'style' },
    { href: 'script.js', as: 'script' }
  ];
  
  preloadLinks.forEach(link => {
    const preload = document.createElement('link');
    preload.rel = 'preload';
    preload.href = link.href;
    preload.as = link.as;
    document.head.appendChild(preload);
  });
};

/* ===========================================
   ERROR HANDLING
   =========================================== */

/**
 * Global error handler
 */
const initErrorHandling = () => {
  // Handle unhandled promise rejections
  window.addEventListener('unhandledrejection', (event) => {
    console.error('Unhandled promise rejection:', event.reason);
  });
  
  // Handle runtime errors
  window.addEventListener('error', (event) => {
    console.error('Runtime error:', event.error);
  });
};

/* ===========================================
   INITIALIZE APP
   =========================================== */

// Wait for DOM to be fully loaded
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    initErrorHandling();
    preloadResources();
    init();
  });
} else {
  initErrorHandling();
  preloadResources();
  init();
}

// Export for testing/development (optional)
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    CONFIG,
    STATE,
    DOM,
    init,
    toggleTheme,
    toggleMobileMenu
  };
}