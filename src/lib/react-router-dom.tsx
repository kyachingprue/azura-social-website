'use client';

import NextLink from 'next/link';
import {
  useParams as useNextParams,
  usePathname,
  useRouter,
  useSearchParams,
} from 'next/navigation';
import {
  type AnchorHTMLAttributes,
  type ReactNode,
  useEffect,
} from 'react';

type LinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & {
  to: string;
};

export function Link({to, children, ...props}: LinkProps) {
  return (
    <NextLink href={to} {...props}>
      {children}
    </NextLink>
  );
}

export function NavLink({
  to,
  end,
  className,
  children,
  ...props
}: Omit<LinkProps, 'className' | 'children'> & {
  end?: boolean;
  className?: string | ((state: {isActive: boolean}) => string);
  children?:
    | ReactNode
    | ((state: {isActive: boolean}) => ReactNode);
}) {
  const pathname = usePathname();
  const isActive = end ? pathname === to : pathname.startsWith(to);
  const resolvedClassName =
    typeof className === 'function' ? className({isActive}) : className;

  return (
    <NextLink
      href={to}
      className={resolvedClassName}
      aria-current={isActive ? 'page' : undefined}
      {...props}
    >
      {typeof children === 'function' ? children({isActive}) : children}
    </NextLink>
  );
}

export function useNavigate() {
  const router = useRouter();
  return (to: string | number, options?: {replace?: boolean}) => {
    if (typeof to === 'number') {
      window.history.back();
      return;
    }
    if (options?.replace) {
      router.replace(to);
      return;
    }
    router.push(to);
  };
}

export function useLocation() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams.toString();
  return {
    pathname,
    search: search ? `?${search}` : '',
    hash: '',
    state: undefined,
  };
}

export function useParams<T extends Record<string, string>>() {
  return useNextParams() as T;
}

export function BrowserRouter({children}: {children: ReactNode}) {
  return children;
}

export function Routes({children}: {children: ReactNode}) {
  return children;
}

export function Route({element}: {path?: string; element?: ReactNode}) {
  return element ?? null;
}

export function Navigate({to, replace}: {to: string; replace?: boolean}) {
  const router = useRouter();
  useEffect(() => {
    if (replace) {
      router.replace(to);
    } else {
      router.push(to);
    }
  }, [replace, router, to]);
  return null;
}
