import { useEffect, useRef } from "preact/hooks";

/**
 * Gives a sub-screen its own history entry (same URL), so Android back / Safari swipe
 * return to the previous screen instead of closing the captive portal.
 * Restores the scroll position of the screen underneath.
 */
export function useHistoryStep(onBack: () => void) {
  const pushed = useRef(false);
  const savedScroll = useRef(0);
  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;

  function goBack() {
    pushed.current = false;
    onBackRef.current();
    requestAnimationFrame(() => scrollTo(0, savedScroll.current));
  }

  useEffect(() => {
    history.scrollRestoration = "manual";
    addEventListener("popstate", goBack);
    return () => removeEventListener("popstate", goBack);
  }, []);

  return {
    push() {
      savedScroll.current = scrollY;
      history.pushState(null, "");
      pushed.current = true;
      scrollTo(0, 0);
    },
    back() {
      if (pushed.current) history.back();
      else goBack();
    },
  };
}
