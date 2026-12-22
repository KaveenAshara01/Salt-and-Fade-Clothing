import { useEffect } from 'react';

// Native sticky panels, with scroll-linked image zoom and a covering shade.
// No wheel/touch interception: scrolling and horizontal product rails stay native.
export default function useSectionScroll(root) {
  useEffect(() => {
    const node = root.current;
    if (!node) return;
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const header = document.getElementById('storefront-header');
    let panels = [];
    let frame = 0;
    let measureNeeded = true;
    let headerHeight = 0;
    const clamp = value => Math.max(0, Math.min(1, value));
    const clear = () => {
      node.removeAttribute('data-section-scroll');
      node.style.removeProperty('--section-scroll-top');
      [...node.children].forEach(child => {
        child.removeAttribute('data-scroll-panel');
        child.removeAttribute('data-scroll-cover');
        ['--section-layer', '--section-zoom', '--section-shade'].forEach(key => child.style.removeProperty(key));
      });
    };
    const measure = () => {
      headerHeight = header?.getBoundingClientRect().height || 0;
      node.style.setProperty('--section-scroll-top', `${headerHeight}px`);
      const children = [...node.children];
      panels = [];
      children.forEach(child => child.removeAttribute('data-scroll-cover'));
      children.forEach((child, index) => {
        child.style.setProperty('--section-layer', index + 1);
        if (child.matches('.campaign-slideshow, .street-image-campaign')) {
          child.setAttribute('data-scroll-panel', '');
          const next = children[index + 1];
          if (!next) return;
          next.setAttribute('data-scroll-cover', '');
          const height = child.offsetHeight;
          const margin = parseFloat(getComputedStyle(next).marginTop) || 0;
          // The next section is in normal flow, so this stays stable while the panel sticks.
          const start = next.getBoundingClientRect().top + window.scrollY - height - margin;
          panels.push({ child, height, start });
        }
      });
      measureNeeded = false;
    };
    const render = () => {
      frame = 0;
      if (preference.matches) return;
      node.setAttribute('data-section-scroll', '');
      if (measureNeeded) measure();
      const scroll = window.scrollY;
      const zoom = window.innerWidth <= 600 ? 0.055 : 0.12;
      // Read geometry first, then write only compositor-friendly visual properties.
      const values = panels.map(panel => ({ ...panel, progress: clamp((scroll + headerHeight - panel.start) / Math.max(1, panel.height)) }));
      values.forEach(({ child, progress }) => {
        child.style.setProperty('--section-zoom', (1 + progress * zoom).toFixed(4));
        child.style.setProperty('--section-shade', (progress * 0.62).toFixed(4));
      });
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(render); };
    const resize = () => { measureNeeded = true; schedule(); };
    const reset = () => {
      clear();
      if (!preference.matches) { node.setAttribute('data-section-scroll', ''); resize(); }
    };
    const observer = new ResizeObserver(resize);
    observer.observe(node);
    if (header) observer.observe(header);
    const mutations = new MutationObserver(resize);
    mutations.observe(node, { childList: true });
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', resize, { passive: true });
    preference.addEventListener('change', reset);
    reset();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      mutations.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', resize);
      preference.removeEventListener('change', reset);
      clear();
    };
  }, [root]);
}
