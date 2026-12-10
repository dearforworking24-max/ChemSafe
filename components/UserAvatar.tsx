"use client";

export interface ScienceAvatarPreset {
  id: string;
  emoji: string;
  label: string;
  bgClass: string;
}

export const SCIENCE_AVATAR_PRESETS: ScienceAvatarPreset[] = [
  {
    id: 'preset:chemist',
    emoji: '👩‍🔬',
    label: 'นักเคมี',
    bgClass: 'bg-gradient-to-tr from-emerald-600 to-teal-500 text-white',
  },
  {
    id: 'preset:flask',
    emoji: '🧪',
    label: 'หลอดทดลอง',
    bgClass: 'bg-gradient-to-tr from-cyan-600 to-blue-500 text-white',
  },
  {
    id: 'preset:microscope',
    emoji: '🔬',
    label: 'กล้องจุลทรรศน์',
    bgClass: 'bg-gradient-to-tr from-indigo-600 to-purple-500 text-white',
  },
  {
    id: 'preset:dna',
    emoji: '🧬',
    label: 'ชีวโมเลกุล',
    bgClass: 'bg-gradient-to-tr from-fuchsia-600 to-pink-500 text-white',
  },
  {
    id: 'preset:atom',
    emoji: '⚛️',
    label: 'อะตอมเคมี',
    bgClass: 'bg-gradient-to-tr from-amber-500 to-orange-500 text-white',
  },
  {
    id: 'preset:shield',
    emoji: '🛡️',
    label: 'เจ้าหน้าที่ความปลอดภัย',
    bgClass: 'bg-gradient-to-tr from-slate-700 to-slate-900 text-white',
  },
];

// Client-side square crop & compress to 160x160 JPEG (~8-15 KB) so no external Storage bucket is required
export function resizeImageFileToDataUrl(file: File, targetSize = 160): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('กรุณาเลือกไฟล์รูปภาพ (JPG, PNG, WebP) เท่านั้น'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('ไม่สามารถอ่านไฟล์รูปภาพได้'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('ไฟล์รูปภาพเสียหายหรือไม่รองรับ'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = targetSize;
        canvas.height = targetSize;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('เบราว์เซอร์ไม่รองรับการประมวลผลรูปภาพ'));
          return;
        }

        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, targetSize, targetSize);
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, targetSize, targetSize);

        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

interface UserAvatarProps {
  avatarUrl?: string;
  fullName?: string;
  email?: string;
  role?: string;
  sizeClass?: string;
  textClass?: string;
  roundedClass?: string;
}

export default function UserAvatar({
  avatarUrl,
  fullName,
  email,
  role,
  sizeClass = 'w-9 h-9',
  textClass = 'text-sm',
  roundedClass = 'rounded-xl',
}: UserAvatarProps) {
  const preset = avatarUrl?.startsWith('preset:')
    ? SCIENCE_AVATAR_PRESETS.find(p => p.id === avatarUrl)
    : null;

  if (avatarUrl && (avatarUrl.startsWith('data:image/') || avatarUrl.startsWith('http'))) {
    return (
      <div
        className={`${sizeClass} ${roundedClass} overflow-hidden border border-slate-200 dark:border-slate-700 shrink-0 bg-slate-100 dark:bg-slate-900 shadow-xs`}
      >
        <img
          src={avatarUrl}
          alt={fullName || email || 'Profile'}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  if (preset) {
    return (
      <div
        className={`${sizeClass} ${roundedClass} ${preset.bgClass} flex items-center justify-center shrink-0 shadow-xs select-none`}
      >
        <span className={textClass}>{preset.emoji}</span>
      </div>
    );
  }

  const initial = (fullName || email || 'U').trim().charAt(0).toUpperCase();
  const defaultBg =
    role === 'superadmin'
      ? 'bg-gradient-to-tr from-purple-600 to-indigo-600 text-white'
      : 'bg-gradient-to-tr from-[#149b5f] to-teal-500 text-white';

  return (
    <div
      className={`${sizeClass} ${roundedClass} ${defaultBg} flex items-center justify-center font-bold ${textClass} shrink-0 shadow-xs select-none`}
    >
      {initial}
    </div>
  );
}
