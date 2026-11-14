import { useEffect } from 'react';

// Observe newly loaded product cards as well as the initial editorial content.
export default function useStorefrontMotion(root) {
  useEffect(() => {
    const node = root.current;
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!node || !window.IntersectionObserver) return;
    const selector = '.home-carousel-heading, .collection-discovery-heading, .sun-product, .collection-discovery-card, .home-lifestyle-rail > a, .home-story-tiles > a, .campaign-banner-copy > *, .coastal-campaign-pair > a > div > *, .coastal-editorial > div > *, .coastal-brand-story > *, .street-collections > div > *, .street-about-copy > *, .street-promotions > a > div > *, .street-questions > div:first-child > *';
    const mediaSelector = '.coastal-campaign-pair > a, .coastal-editorial-photo, .street-collection-grid > a, .street-about-photos';
    const observer = new IntersectionObserver(entries => {
      entries.forEach(({ target, isIntersecting }) => {
        if (!isIntersecting) return;
        target.classList.add('motion-visible');
        observer.unobserve(target);
      });
    }, { threshold: 0.08 });
    const mediaObserver = new IntersectionObserver(entries => {
      entries.forEach(({ target, isIntersecting }) => {
        if (!isIntersecting) return;
        target.classList.add('motion-media-visible');
        mediaObserver.unobserve(target);
      });
    }, { threshold: 0.12 });
    const register = () => {
      if (preference.matches) return;
      node.querySelectorAll(selector).forEach(element => {
        if (element.hasAttribute('data-motion')) return;
        element.setAttribute('data-motion', '');
        const siblings = [...element.parentElement.children];
        element.style.setProperty('--motion-delay', `${Math.min(siblings.indexOf(element) % 4, 3) * 65}ms`);
        observer.observe(element);
      });
      node.querySelectorAll(mediaSelector).forEach(element => {
        if (element.hasAttribute('data-motion-media')) return;
        element.setAttribute('data-motion-media', '');
        mediaObserver.observe(element);
      });
    };
    const reset = () => {
      if (preference.matches) {
        observer.disconnect();
        mediaObserver.disconnect();
        node.querySelectorAll('[data-motion]').forEach(element => element.removeAttribute('data-motion'));
        node.querySelectorAll('[data-motion-media]').forEach(element => element.removeAttribute('data-motion-media'));
      } else register();
    };
    register();
    const mutations = new MutationObserver(register);
    mutations.observe(node, { childList: true, subtree: true });
    preference.addEventListener('change', reset);
    return () => {
      observer.disconnect();
      mediaObserver.disconnect();
      mutations.disconnect();
      preference.removeEventListener('change', reset);
      node.querySelectorAll('[data-motion]').forEach(element => element.removeAttribute('data-motion'));
      node.querySelectorAll('[data-motion-media]').forEach(element => element.removeAttribute('data-motion-media'));
    };
  }, [root]);
}
