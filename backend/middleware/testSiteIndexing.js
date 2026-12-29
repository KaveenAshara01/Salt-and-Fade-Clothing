const TEST_HOST = 'salt-and-fade-clothing-cdan.onrender.com';

module.exports = function testSiteIndexing(req, res, next) {
  if (req.hostname.toLowerCase() === TEST_HOST) {
    res.set('X-Robots-Tag', 'noindex, nofollow');
  }
  next();
};
