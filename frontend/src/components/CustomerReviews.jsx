import './customer-reviews.css';

export default function CustomerReviews() {
  return (
    <section className="customer-reviews" aria-labelledby="customer-reviews-heading">
      <div className="customer-reviews-heading">
        <span className="eyebrow">SALT &amp; FADE / THE COMMUNITY</span>
        <h2 id="customer-reviews-heading">Words from the fam.</h2>
      </div>
      <iframe
        className="customer-reviews-widget"
        src="https://6c27122adf214b9a8fccaf585447f6bc.elf.site"
        title="Salt & Fade customer reviews"
        loading="lazy"
      />
      <p className="customer-reviews-fallback"><a href="https://6c27122adf214b9a8fccaf585447f6bc.elf.site" target="_blank" rel="noreferrer">View customer reviews</a></p>
    </section>
  );
}
