import { useState, type FormEvent } from 'react';
import { EMAIL, FORM_ENDPOINT, SOCIAL_LINKS } from '../content/site';

type Status = 'idle' | 'sending' | 'sent' | 'failed';

export function Contact() {
  const [status, setStatus] = useState<Status>('idle');

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const name = String(data.get('name'));
    setStatus('sending');
    try {
      const response = await fetch(FORM_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email: String(data.get('email')),
          message: String(data.get('message')),
          _subject: `Portfolio Contact: Message from ${name}`,
        }),
      });
      if (!response.ok) throw new Error(`Formspree responded ${response.status}`);
      form.reset();
      setStatus('sent');
    } catch {
      setStatus('failed');
    }
  };

  return (
    <section id="contact" className="contact wrap" aria-labelledby="contact-title">
      <div>
        <h2 id="contact-title">Say hello</h2>
        <p className="contact-lead">I&rsquo;m open to projects and collaborations.</p>
        <ul className="contact-links">
          <li>
            <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
          </li>
          {SOCIAL_LINKS.map((link) => (
            <li key={link.label}>
              <a href={link.url} target="_blank" rel="noreferrer">
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
      <form onSubmit={(event) => void submit(event)}>
        <label htmlFor="name">Name</label>
        <input id="name" name="name" autoComplete="name" required />
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required />
        <label htmlFor="message">Message</label>
        <textarea id="message" name="message" rows={5} required />
        <button type="submit" disabled={status === 'sending'}>
          {status === 'sending' ? 'Sending message' : 'Send message'}
        </button>
        <p role="status" className="form-note">
          {status === 'sent' && 'Message sent. I’ll get back to you soon.'}
        </p>
        <p role="alert" className="form-note form-error">
          {status === 'failed' && (
            <>
              Your message wasn&rsquo;t sent. Check your connection and try again, or email{' '}
              <a href={`mailto:${EMAIL}`}>{EMAIL}</a>.
            </>
          )}
        </p>
      </form>
    </section>
  );
}
