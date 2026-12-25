import { SOURCE_URL } from '../content/site';

export function Footer() {
  return (
    <footer className="footer wrap">
      <p>
        &copy; {new Date().getFullYear()} Hongpeng Wei.{' '}
        <a href={SOURCE_URL} target="_blank" rel="noreferrer">
          Source for this site
        </a>
      </p>
    </footer>
  );
}
