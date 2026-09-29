import React, { useState, useEffect } from 'react';
import {
  Layers,
  Store,
  ShoppingBag,
  Utensils,
  Coffee,
  Car,
  Train,
  Plane,
  Fuel,
  Film,
  Tv,
  Smartphone,
  Shirt,
  BookOpen,
  HeartPulse,
  Tag,
} from 'lucide-react';

export const CATEGORY_COLORS: Record<
  string,
  { badge: string; dot: string; label: string }
> = {
  amber: {
    badge: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20',
    dot: 'bg-amber-500',
    label: '琥珀橘',
  },
  indigo: {
    badge: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/20',
    dot: 'bg-indigo-500',
    label: '靛藍色',
  },
  sky: {
    badge: 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/20',
    dot: 'bg-sky-500',
    label: '天空藍',
  },
  purple: {
    badge: 'bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/20',
    dot: 'bg-purple-500',
    label: '丁香紫',
  },
  blue: {
    badge: 'bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/20',
    dot: 'bg-blue-500',
    label: '寶石藍',
  },
  rose: {
    badge: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20',
    dot: 'bg-rose-500',
    label: '玫瑰粉',
  },
  emerald: {
    badge: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
    dot: 'bg-emerald-500',
    label: '翡翠綠',
  },
  stone: {
    badge: 'bg-stone-500/10 text-stone-700 dark:text-stone-300 border-stone-500/20',
    dot: 'bg-stone-500',
    label: '沉穩灰',
  },
};

export const getCategoryBadgeClass = (color = 'stone') => {
  return CATEGORY_COLORS[color]?.badge || CATEGORY_COLORS.stone.badge;
};

export interface BuiltinIconItem {
  id: string;
  label: string;
  category: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const BUILTIN_ICONS: BuiltinIconItem[] = [
  // 餐飲美食
  { id: 'coffee', label: '咖啡飲品', category: 'DINING', icon: Coffee },
  { id: 'utensils', label: '餐飲美食', category: 'DINING', icon: Utensils },

  // 購物百貨
  { id: 'store', label: '超商量販', category: 'SHOPPING', icon: Store },
  { id: 'shopping-bag', label: '網購百貨', category: 'SHOPPING', icon: ShoppingBag },
  { id: 'shirt', label: '服飾穿搭', category: 'SHOPPING', icon: Shirt },

  // 交通出行
  { id: 'train', label: '大眾捷運', category: 'TRANSPORT', icon: Train },
  { id: 'car', label: '計程乘車', category: 'TRANSPORT', icon: Car },
  { id: 'plane', label: '機票旅遊', category: 'TRANSPORT', icon: Plane },
  { id: 'fuel', label: '加油能源', category: 'TRANSPORT', icon: Fuel },

  // 休閒娛樂
  { id: 'film', label: '影音娛樂', category: 'ENTERTAINMENT', icon: Film },
  { id: 'tv', label: '串流訂閱', category: 'ENTERTAINMENT', icon: Tv },
  { id: 'book-open', label: '書店文教', category: 'ENTERTAINMENT', icon: BookOpen },

  // 數位生活
  { id: 'smartphone', label: '3C 電信', category: 'DIGITAL', icon: Smartphone },

  // 美妝保健
  { id: 'heart-pulse', label: '藥妝保健', category: 'HEALTH', icon: HeartPulse },

  // 日常綜合
  { id: 'tag', label: '通用標籤', category: 'GENERAL', icon: Tag },
  { id: 'layers', label: '複合通路', category: 'GENERAL', icon: Layers },
];

export const getCategoryIconComponent = (iconStr?: string) => {
  switch (iconStr) {
    case 'utensils':
    case 'coffee':
      return Utensils;
    case 'shopping-bag':
    case 'store':
    case 'shirt':
      return ShoppingBag;
    case 'train':
    case 'car':
    case 'plane':
    case 'fuel':
      return Train;
    case 'film':
    case 'tv':
    case 'book-open':
      return Film;
    case 'smartphone':
      return Smartphone;
    case 'heart-pulse':
      return HeartPulse;
    default:
      return Tag;
  }
};

export const isCustomImageIcon = (iconStr?: string | null): boolean => {
  if (!iconStr) return false;
  return (
    iconStr.startsWith('data:image/') ||
    iconStr.startsWith('http://') ||
    iconStr.startsWith('https://') ||
    iconStr.startsWith('blob:')
  );
};

export const ChannelIcon: React.FC<{
  icon?: string;
  className?: string;
  alt?: string;
}> = ({ icon, className = 'w-5 h-5', alt = 'Channel icon' }) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [icon]);

  if (isCustomImageIcon(icon) && !imgError) {
    return (
      <img
        src={icon}
        alt={alt}
        onError={() => setImgError(true)}
        className={`${className} object-contain rounded-md select-none`}
      />
    );
  }

  const found = BUILTIN_ICONS.find((item) => item.id === icon);
  const IconComp = found ? found.icon : Tag;
  return <IconComp className={className} />;
};

export const processImageFile = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    if (file.type === 'image/svg+xml') {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const maxDimension = 128;
        let width = img.width;
        let height = img.height;

        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          resolve(
            canvas.toDataURL(
              file.type === 'image/png' ? 'image/png' : 'image/jpeg',
              0.88,
            ),
          );
        } else {
          resolve(e.target?.result as string);
        }
      };
      img.onerror = () => resolve(e.target?.result as string);
      img.src = e.target?.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};
