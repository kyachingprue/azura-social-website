import {useEffect} from 'react';
import {ROUTE_METADATA, SITE_METADATA} from '@/src/app/metadata';

export function useDocumentMeta(title?: string, description?: string) {
  useEffect(() => {
    const pathname = typeof window !== 'undefined' ? window.location.pathname : '/';
    const routeMeta = ROUTE_METADATA[pathname];
    const resolvedTitle = title || routeMeta?.title;
    const resolvedDesc =
      description || routeMeta?.description || SITE_METADATA.defaultDescription;

    const fullTitle = resolvedTitle
      ? `${resolvedTitle} · ${SITE_METADATA.brandName}`
      : SITE_METADATA.defaultTitle;

    document.title = fullTitle;

    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', resolvedDesc);

    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute('content', fullTitle);

    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) ogDesc.setAttribute('content', resolvedDesc);

    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = window.location.origin + pathname;
  }, [title, description]);
}
