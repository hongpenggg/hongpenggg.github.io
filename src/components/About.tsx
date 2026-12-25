import { Picture } from './Picture';

export function About() {
  return (
    <section id="about" className="about wrap" aria-labelledby="about-title">
      <Picture
        className="about-photo"
        name="portrait"
        alt="Hongpeng sitting on a rock beside a stream"
        sizes="(min-width: 54rem) 40vw, 92vw"
      />
      <div className="about-text">
        <h2 id="about-title">About</h2>
        <p>
          I&rsquo;m Hongpeng. I started making websites with Wix and Webflow, moved on to
          hand-written HTML and CSS, and found that building things that way is a lot of fun.
        </p>
        <p>
          I studied computing in school, and these days I&rsquo;m getting better at React while
          building accessible tools for real problems. I&rsquo;m interested in data science and
          machine learning, and I want to use them on problems at scale, especially in transport and
          aviation. I have a soft spot for interface design too.
        </p>
        <p>
          Away from code I follow football (I&rsquo;m a Man City fan), read novels, and look for new
          ways to beat the old guard in Suzerain, or Hugo in the Rizia expansion.
        </p>
        <p className="about-tools">
          I work with Python, JavaScript, TypeScript, React, SQL, Flask, HTML, CSS, Tailwind CSS,
          pandas and scikit-learn.
        </p>
      </div>
    </section>
  );
}
