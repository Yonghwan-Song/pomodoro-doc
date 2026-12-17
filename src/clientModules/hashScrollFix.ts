/**
 * Client-side hash anchor scroll stabilizer for Docusaurus pages.
 *
 * Role:
 * - Prevents asynchronous layout shifts (Mermaid SVG rendering, delayed external images/GIFs)
 *   from pushing target hash headings off-screen after direct deep-link navigation.
 *
 * Call Flow:
 * - Docusaurus onRouteDidUpdate(location) → scheduleHashScrollStabilization(hash)
 *   → ResizeObserver on <main> → target.scrollIntoView() until settled or user interacts.
 */

interface RouteUpdateArgs {
  location: {
    hash: string;
  };
}

const STABILIZATION_WINDOW_MS = 4000;
const SCROLL_CANCEL_KEYS: ReadonlySet<string> = new Set<string>([
  "ArrowUp",
  "ArrowDown",
  "PageUp",
  "PageDown",
  "Home",
  "End",
  " ",
]);

let activeCleanup: (() => void) | null = null;

export function onRouteDidUpdate({ location }: RouteUpdateArgs): void {
  if (typeof window === "undefined") {
    return;
  }

  scheduleHashScrollStabilization(location.hash);
}

/**
 * Keeps the target hash heading aligned to the top while async content above it
 * finishes rendering, cancelling immediately on any user scroll/input or timeout.
 */
function scheduleHashScrollStabilization(hash: string): void {
  if (activeCleanup !== null) {
    activeCleanup();
    activeCleanup = null;
  }

  if (!hash || hash.length <= 1) {
    return;
  }

  const targetId: string = decodeHashSafely(hash.slice(1));
  const targetElement: HTMLElement | null = document.getElementById(targetId);
  if (targetElement === null) {
    return;
  }

  let stopped = false;

  const scrollToTarget = (): void => {
    if (stopped) {
      return;
    }
    targetElement.scrollIntoView({ behavior: "auto", block: "start" });
  };

  const handleKeyDown = (event: KeyboardEvent): void => {
    if (SCROLL_CANCEL_KEYS.has(event.key)) {
      cleanup();
    }
  };

  const cleanup = (): void => {
    if (stopped) {
      return;
    }
    stopped = true;
    resizeObserver.disconnect();
    window.clearTimeout(timeoutId);
    window.removeEventListener("wheel", cleanup);
    window.removeEventListener("touchstart", cleanup);
    window.removeEventListener("pointerdown", cleanup);
    window.removeEventListener("keydown", handleKeyDown);
    if (activeCleanup === cleanup) {
      activeCleanup = null;
    }
  };

  const observeRoot: Element = document.querySelector("main") ?? document.body;
  const resizeObserver = new ResizeObserver((): void => {
    scrollToTarget();
  });
  resizeObserver.observe(observeRoot);

  window.addEventListener("wheel", cleanup, { passive: true });
  window.addEventListener("touchstart", cleanup, { passive: true });
  window.addEventListener("pointerdown", cleanup, { passive: true });
  window.addEventListener("keydown", handleKeyDown);

  const timeoutId: number = window.setTimeout(cleanup, STABILIZATION_WINDOW_MS);
  activeCleanup = cleanup;

  window.requestAnimationFrame(scrollToTarget);
}

/** Decodes percent-encoded Korean/Unicode hash IDs without throwing on malformed input. */
function decodeHashSafely(rawId: string): string {
  try {
    return decodeURIComponent(rawId);
  } catch {
    return rawId;
  }
}
