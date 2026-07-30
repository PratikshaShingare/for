/**
 * Forme Studio - Modern Toast Notification Service
 */
(function(window) {
  'use strict';

  // Inject Toast CSS if not already present
  function injectToastStyles() {
    if (document.getElementById('forme-toast-styles')) return;

    const style = document.createElement('style');
    style.id = 'forme-toast-styles';
    style.textContent = `
      .forme-toast-container {
        position: fixed;
        z-index: 99999;
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
        pointer-events: none;
        max-width: 420px;
        width: calc(100% - 2rem);
      }

      /* Desktop: Top Right */
      @media (min-width: 769px) {
        .forme-toast-container {
          top: 2rem;
          right: 2rem;
        }
      }

      /* Mobile: Bottom Center */
      @media (max-width: 768px) {
        .forme-toast-container {
          bottom: 2rem;
          left: 50%;
          transform: translateX(-50%);
        }
      }

      .forme-toast {
        background: #1C1612;
        color: #F8F6F2;
        border: 1px solid rgba(141, 110, 82, 0.4);
        box-shadow: 0 12px 32px rgba(0, 0, 0, 0.35);
        border-radius: 6px;
        padding: 1rem 1.25rem;
        font-family: 'Manrope', 'Inter', system-ui, sans-serif;
        font-size: 0.85rem;
        line-height: 1.5;
        pointer-events: auto;
        opacity: 0;
        transform: translateY(12px) scale(0.96);
        transition: opacity 0.35s cubic-bezier(0.16, 1, 0.3, 1), transform 0.35s cubic-bezier(0.16, 1, 0.3, 1);
        display: flex;
        align-items: flex-start;
        gap: 0.85rem;
      }

      .forme-toast.show {
        opacity: 1;
        transform: translateY(0) scale(1);
      }

      .forme-toast-icon {
        flex-shrink: 0;
        width: 22px;
        height: 22px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: bold;
        font-size: 0.75rem;
        margin-top: 0.1rem;
      }

      .forme-toast-success .forme-toast-icon {
        background: #8D6E52;
        color: #FFFFFF;
      }

      .forme-toast-error .forme-toast-icon {
        background: #c0392b;
        color: #FFFFFF;
      }

      .forme-toast-content {
        flex: 1;
      }

      .forme-toast-title {
        font-weight: 600;
        font-size: 0.88rem;
        letter-spacing: 0.02em;
        margin-bottom: 0.2rem;
        color: #FFFFFF;
      }

      .forme-toast-message {
        font-size: 0.8rem;
        color: rgba(248, 246, 242, 0.75);
        font-weight: 300;
      }

      .forme-toast-close {
        background: none;
        border: none;
        color: rgba(248, 246, 242, 0.4);
        cursor: pointer;
        font-size: 1rem;
        padding: 0;
        line-height: 1;
        transition: color 0.2s;
      }

      .forme-toast-close:hover {
        color: #FFFFFF;
      }
    `;
    document.head.appendChild(style);
  }

  function getToastContainer() {
    let container = document.getElementById('forme-toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'forme-toast-container';
      container.className = 'forme-toast-container';
      document.body.appendChild(container);
    }
    return container;
  }

  function showToast(type, title, message, duration = 3500) {
    injectToastStyles();
    const container = getToastContainer();

    const toast = document.createElement('div');
    toast.className = `forme-toast forme-toast-${type}`;

    const iconSymbol = type === 'success' ? '✓' : '✕';

    toast.innerHTML = `
      <div class="forme-toast-icon">${iconSymbol}</div>
      <div class="forme-toast-content">
        <div class="forme-toast-title">${escapeHtml(title)}</div>
        ${message ? `<div class="forme-toast-message">${escapeHtml(message)}</div>` : ''}
      </div>
      <button class="forme-toast-close" aria-label="Close">&times;</button>
    `;

    const closeBtn = toast.querySelector('.forme-toast-close');
    closeBtn.addEventListener('click', () => removeToast(toast));

    container.appendChild(toast);

    // Trigger animation
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        toast.classList.add('show');
      });
    });

    // Auto dismiss
    const timer = setTimeout(() => {
      removeToast(toast);
    }, duration);

    toast._timer = timer;
  }

  function removeToast(toast) {
    if (!toast || toast._removed) return;
    toast._removed = true;
    if (toast._timer) clearTimeout(toast._timer);

    toast.classList.remove('show');
    toast.addEventListener('transitionend', () => {
      if (toast.parentNode) {
        toast.parentNode.removeChild(toast);
      }
    });
  }

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  window.FormeToast = {
    success: (title, message, duration) => showToast('success', title, message, duration),
    error: (title, message, duration) => showToast('error', title, message, duration)
  };

})(window);
