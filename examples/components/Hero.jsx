export function Hero({ caption }) {
  return (
    <section className="hero">
      <img src="/hero.jpg" />
      <h1 style={{ color: '#aaaaaa', backgroundColor: '#ffffff' }}>
        Build something everyone can use
      </h1>
      <button className="icon-btn" onClick={() => console.log('play')}>
        <svg viewBox="0 0 24 24" aria-hidden="true" />
      </button>
      <p>{caption}</p>
    </section>
  );
}
