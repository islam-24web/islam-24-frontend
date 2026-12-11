// Images are resized by Cloudinary, not by this server: the built-in next/image
// optimizer held about 1 GB of RAM on Railway.
const CLOUDINARY_UPLOAD = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.+)$/;

type LoaderProps = { src: string; width: number; quality?: number };

export default function imageLoader({ src, width, quality }: LoaderProps): string {
  const match = src.match(CLOUDINARY_UPLOAD);
  if (match && !match[2].endsWith(".svg")) {
    return `${match[1]}f_auto,q_${quality ?? "auto"},c_limit,w_${width}/${match[2]}`;
  }
  // Files in /public are served as they are; other hosts are left untouched.
  return src.startsWith("/") ? `${src}?w=${width}` : src;
}
