'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  APPLIS_NAV_LABEL,
  PARTICULIERS_NAV_LABEL,
  PARTICULIERS_NAV_PATH,
  BLOG_NAV_LABEL,
  DISCUSSIONS_PATH,
  ENTREPRISES_FORMER_PATH,
  ENTREPRISES_FORMER_LABEL,
} from '@/utils/siteNavigation';

type NavItem = {
  href: string;
  label: string;
  className: string;
  activeClassName: string;
  isActive: (pathname: string | null) => boolean;
};

const NAV_ITEMS: NavItem[] = [
  {
    href: '/applis',
    label: APPLIS_NAV_LABEL,
    className:
      'bg-gradient-to-r from-amber-400 to-yellow-500 text-gray-900 border-amber-300 shadow-amber-900/30 hover:from-amber-300 hover:to-yellow-400',
    activeClassName: 'ring-2 ring-white ring-offset-2 ring-offset-blue-700 scale-[1.02]',
    isActive: (pathname) =>
      !!pathname &&
      (pathname === '/applis' ||
        pathname.startsWith('/applis/') ||
        pathname === '/applications' ||
        pathname.startsWith('/applications/') ||
        pathname === '/essentiels' ||
        pathname.startsWith('/essentiels/') ||
        pathname.startsWith('/parcours/')),
  },
  {
    href: ENTREPRISES_FORMER_PATH,
    label: ENTREPRISES_FORMER_LABEL,
    className:
      'bg-gradient-to-r from-emerald-500 to-teal-600 text-white border-emerald-300 shadow-teal-900/30 hover:from-emerald-400 hover:to-teal-500',
    activeClassName: 'ring-2 ring-white ring-offset-2 ring-offset-blue-700 scale-[1.02]',
    isActive: (pathname) =>
      !!pathname &&
      (pathname === ENTREPRISES_FORMER_PATH ||
        pathname.startsWith(`${ENTREPRISES_FORMER_PATH}/`) ||
        pathname === '/formation' ||
        pathname.startsWith('/formation/')),
  },
  {
    href: PARTICULIERS_NAV_PATH,
    label: PARTICULIERS_NAV_LABEL,
    className:
      'bg-gradient-to-r from-blue-500 to-indigo-600 text-white border-blue-300 shadow-blue-900/30 hover:from-blue-400 hover:to-indigo-500',
    activeClassName: 'ring-2 ring-white ring-offset-2 ring-offset-blue-700 scale-[1.02]',
    isActive: (pathname) =>
      !!pathname &&
      (pathname === '/aide-aux-debutants' || pathname.startsWith('/aide-aux-debutants/')),
  },
  {
    href: DISCUSSIONS_PATH,
    label: BLOG_NAV_LABEL,
    className:
      'bg-gradient-to-r from-orange-500 to-amber-500 text-white border-orange-300 shadow-orange-900/30 hover:from-orange-400 hover:to-amber-400',
    activeClassName: 'ring-2 ring-white ring-offset-2 ring-offset-blue-700 scale-[1.02]',
    isActive: (pathname) => !!pathname && (pathname === '/blog' || pathname.startsWith('/blog/')),
  },
];

/**
 * Applications · Former · Particuliers · Blog.
 */
export default function HeaderQuickNav({ className = '' }: { className?: string }) {
  const pathname = usePathname();

  return (
    <nav
      className={`grid grid-cols-2 gap-2 sm:grid-cols-4 ${className}`}
      aria-label="Navigation principale"
    >
      {NAV_ITEMS.map((item) => {
        const active = item.isActive(pathname);
        return (
          <Link
            key={item.href}
            href={item.href}
            data-nav-path={item.href}
            aria-current={active ? 'page' : undefined}
            className={`flex min-h-[52px] w-full items-center justify-center rounded-xl border-2 px-2 py-2.5 text-center text-base font-extrabold leading-snug shadow-lg transition-all hover:-translate-y-0.5 sm:min-h-[48px] sm:px-2 sm:py-2.5 sm:text-base lg:px-3 lg:text-lg ${item.className} ${active ? item.activeClassName : ''}`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
