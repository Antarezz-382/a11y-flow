interface CardProps {
  title: string;
  onSubscribe: (email: string) => void;
}

export function Card({ title, onSubscribe }: CardProps) {
  return (
    <article className="card">
      <h2>{title}</h2>
      <img src="/team.jpg" alt="The team working together" />
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSubscribe('user@example.com');
        }}
      >
        <input type="email" placeholder="Email address" />
        <button type="submit">Subscribe</button>
      </form>
      <a href="/docs" aria-label="Read the documentation">
        <svg viewBox="0 0 24 24" aria-hidden="true" />
      </a>
    </article>
  );
}
