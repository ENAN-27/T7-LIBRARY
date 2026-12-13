import { useState } from 'react';
import { BookOpen } from 'lucide-react';

function sizedCover(source: string, width: number) {
  return source.replace(
    /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(?=v\d+\/)/,
    `$1f_auto,q_auto,c_limit,w_${width}/`
  );
}

export const BookCover = ({ source, title, width, eager = false }: {
  source?: string; title: string; width: number; eager?: boolean;
}) => {
  const [failedUrl, setFailedUrl] = useState('');
  const [failedOriginal, setFailedOriginal] = useState('');
  const original = source?.trim() || '';
  const sized = sizedCover(original, width);
  const url = failedUrl === sized ? original : sized;

  return url && failedOriginal !== original ? (
    <img src={url} alt={`${title} cover`} loading={eager ? 'eager' : 'lazy'} decoding="async"
      onError={() => url === original ? setFailedOriginal(original) : setFailedUrl(sized)}
      className="w-full h-full object-cover" />
  ) : (
    <div className="w-full h-full flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-400" aria-hidden="true">
      <BookOpen className="w-1/4 min-w-4 max-w-16 h-auto" />
    </div>
  );
};
