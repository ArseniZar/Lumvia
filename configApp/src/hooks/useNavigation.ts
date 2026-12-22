import { useEffect, useRef, useState } from "preact/hooks";

export type Screen =
  | { name: "menu" }
  | { name: "network" }
  | { name: "wifi" }
  | { name: "join"; ssid?: string; secured: boolean }
  | { name: "led" }
  | { name: "firmware" }
  | { name: "ap" }
  | { name: "mdns" }
  | { name: "telegram" };

export function useNavigation() {
  const [stack, setStack] = useState<Screen[]>([{ name: "menu" }]);
  const scroll = useRef<number[]>([]);
  const top = useRef(0);
  top.current = stack.length - 1;

  useEffect(() => {
    const onPop = () => {
      const depth: number = history.state ?? 0;
      if (depth > top.current) return history.go(top.current - depth);
      setStack((s) => s.slice(0, depth + 1));
      requestAnimationFrame(() => scrollTo(0, scroll.current[depth] ?? 0));
    };
    history.scrollRestoration = "manual";
    history.replaceState(0, "");
    addEventListener("popstate", onPop);
    return () => removeEventListener("popstate", onPop);
  }, []);

  return {
    screen: stack[stack.length - 1],
    push(screen: Screen) {
      scroll.current[stack.length - 1] = scrollY;
      history.pushState(stack.length, "");
      setStack([...stack, screen]);
      scrollTo(0, 0);
    },
    back: () => history.back(),
    toMenu: () => history.go(1 - stack.length),
  };
}
