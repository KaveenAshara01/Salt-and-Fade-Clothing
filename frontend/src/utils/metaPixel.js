import ReactPixel from 'react-facebook-pixel';

const isTestHost = () => window.location.hostname.toLowerCase() === 'salt-and-fade-clothing-cdan.onrender.com';

// Prevent every application event, including events sent before initialization,
// from reaching the production pixel on the Render test site.
const metaPixel = {
  init: (...args) => { if (!isTestHost()) ReactPixel.init(...args); },
  pageView: (...args) => { if (!isTestHost()) ReactPixel.pageView(...args); },
  track: (...args) => { if (!isTestHost()) ReactPixel.track(...args); },
};

export default metaPixel;
