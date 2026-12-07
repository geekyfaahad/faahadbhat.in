'use client';

import { useEffect } from 'react';

const ZOOM_KEY_CODES = new Set([
  'Equal',
  'Minus',
  'Digit0',
  'NumpadAdd',
  'NumpadSubtract',
  'Numpad0',
]);

const ZOOM_KEYS = new Set(['+', '=', '-', '_', '0']);

function isPointInsideImage(x, y) {
  const images = document.querySelectorAll('img');
  for (const img of images) {
    const rect = img.getBoundingClientRect();
    if (
      rect.width > 0 &&
      rect.height > 0 &&
      x >= rect.left &&
      x <= rect.right &&
      y >= rect.top &&
      y <= rect.bottom
    ) {
      return true;
    }
  }
  return false;
}

export const SiteProtection = () => {
  useEffect(() => {
    const preventWheelZoom = (e) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
      }
    };

    const preventKeyboardShortcuts = (e) => {
      if (!(e.ctrlKey || e.metaKey)) return;

      if (ZOOM_KEYS.has(e.key) || ZOOM_KEY_CODES.has(e.code)) {
        e.preventDefault();
        return;
      }

      // Prevent browser "Save Page As" (Ctrl/Cmd + S)
      if (e.key.toLowerCase() === 's') {
        e.preventDefault();
      }
    };

    const preventPinchTouch = (e) => {
      if (e.touches && e.touches.length > 1) {
        e.preventDefault();
      }
    };

    const preventGesture = (e) => {
      e.preventDefault();
    };

    const preventImageContextMenu = (e) => {
      const target = e.target instanceof Element ? e.target : null;
      if (
        target?.closest('img, picture') ||
        isPointInsideImage(e.clientX, e.clientY)
      ) {
        e.preventDefault();
      }
    };

    const preventImageDrag = (e) => {
      const target = e.target instanceof Element ? e.target : null;
      if (target?.closest('img, picture, svg')) {
        e.preventDefault();
      }
    };

    window.addEventListener('wheel', preventWheelZoom, { passive: false });
    window.addEventListener('keydown', preventKeyboardShortcuts);
    document.addEventListener('touchstart', preventPinchTouch, { passive: false });
    document.addEventListener('touchmove', preventPinchTouch, { passive: false });
    document.addEventListener('gesturestart', preventGesture, { passive: false });
    document.addEventListener('gesturechange', preventGesture, { passive: false });
    document.addEventListener('gestureend', preventGesture, { passive: false });
    document.addEventListener('contextmenu', preventImageContextMenu);
    document.addEventListener('dragstart', preventImageDrag);

    return () => {
      window.removeEventListener('wheel', preventWheelZoom);
      window.removeEventListener('keydown', preventKeyboardShortcuts);
      document.removeEventListener('touchstart', preventPinchTouch);
      document.removeEventListener('touchmove', preventPinchTouch);
      document.removeEventListener('gesturestart', preventGesture);
      document.removeEventListener('gesturechange', preventGesture);
      document.removeEventListener('gestureend', preventGesture);
      document.removeEventListener('contextmenu', preventImageContextMenu);
      document.removeEventListener('dragstart', preventImageDrag);
    };
  }, []);

  return null;
};
