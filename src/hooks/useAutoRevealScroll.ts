import {useCallback, useEffect, useRef, useState} from 'react';

/**
 * Keeps vertical scrollbar hidden while idle and reveals it smoothly when scrolling starts.
 */
export function useAutoRevealScroll(hideDelayMs = 900) {
  const [isScrolling, setIsScrolling] = useState(false);
  const timerRef = useRef<number | null>(null);

  const onScroll = useCallback(() => {
    setIsScrolling(true);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setIsScrolling(false);
    }, hideDelayMs);
  }, [hideDelayMs]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  return {isScrolling, onScroll};
}
