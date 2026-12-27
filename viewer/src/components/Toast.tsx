import {createSignal, type JSX, onMount} from 'solid-js';
import {TOAST_ICONS} from '../icons';
import {TOAST_PALETTES, type ToastColor} from './toastPalettes';

export {TOAST_ICONS};

interface ToastProps {
  color: ToastColor;
  /** One of TOAST_ICONS components. */
  icon: (typeof TOAST_ICONS)[keyof typeof TOAST_ICONS];
  /** Fade out after this many milliseconds; omit to stay visible. */
  fadeAfterMs?: number;
  children: JSX.Element;
}

/**
 * Generic top-of-page toast: fixed and centered, translucent colored panel
 * with a leading icon and a single line of content.
 */
export const Toast = (props: ToastProps) => {
  const [visible, setVisible] = createSignal(true);

  onMount(() => {
    if (props.fadeAfterMs === undefined) {
      return;
    }
    const fadeTimer = setTimeout(() => setVisible(false), props.fadeAfterMs);
    return () => clearTimeout(fadeTimer);
  });

  const palette = () => TOAST_PALETTES[props.color];

  return (
    <div
      role="alert"
      class="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-full max-w-sm transition-opacity duration-700"
      style={{
        opacity: visible() ? '1' : '0',
        'pointer-events': visible() ? 'auto' : 'none',
      }}
    >
      <div
        class={`backdrop-blur border rounded-xl shadow-xl px-4 py-3 flex items-start gap-3 ${palette().panel}`}
      >
        <props.icon class={`w-4 h-4 mt-0.5 shrink-0 ${palette().icon}`} />
        <p class={`text-sm leading-relaxed ${palette().text}`}>
          {props.children}
        </p>
      </div>
    </div>
  );
};
