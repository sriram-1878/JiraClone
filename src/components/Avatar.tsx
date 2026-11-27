import { useState } from 'react';

interface AvatarProps {
  src?: string;
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  xs: 'w-5 h-5 text-[10px]',
  sm: 'w-7 h-7 text-xs',
  md: 'w-8 h-8 text-xs',
  lg: 'w-11 h-11 text-sm',
};

const TONES = [
  'bg-[#635BDB]/15 text-[#4B44B8]',
  'bg-slate-200 text-slate-700',
  'bg-emerald-100 text-emerald-800',
  'bg-amber-100 text-amber-800',
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function Avatar({ src, name, size = 'md', className = '' }: AvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const sizeClass = SIZE_MAP[size];
  const toneIndex = name.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0) % TONES.length;

  if (src && !imgFailed) {
    return (
      <img
        src={src}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${sizeClass} rounded-full object-cover shrink-0 border border-[#E8EAF0] bg-[#F7F8FA] ${className}`}
      />
    );
  }

  return (
    <span
      title={name}
      className={`${sizeClass} ${TONES[toneIndex]} rounded-full inline-flex items-center justify-center font-semibold shrink-0 select-none ${className}`}
    >
      {getInitials(name)}
    </span>
  );
}
