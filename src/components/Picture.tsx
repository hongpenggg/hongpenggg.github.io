import manifest from '../assets/images.json';

const files = import.meta.glob<string>('../assets/{projects,portrait}/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});

interface PictureProps {
  name: keyof typeof manifest;
  alt: string;
  sizes: string;
  className?: string;
}

export function Picture({ name, alt, sizes, className }: PictureProps) {
  const { widths, width, height } = manifest[name];
  const folder = name === 'portrait' ? 'portrait' : 'projects';
  const url = (w: number) => files[`../assets/${folder}/${name}-${w}.webp`];

  return (
    <img
      className={className}
      src={url(widths[0] ?? width)}
      srcSet={widths.map((w) => `${url(w)} ${w}w`).join(', ')}
      sizes={sizes}
      width={width}
      height={height}
      alt={alt}
      loading="lazy"
      decoding="async"
    />
  );
}
