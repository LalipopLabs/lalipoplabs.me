let toastTimer = 0;
const copiedTimers = new WeakMap<HTMLElement, number>();

export function showToast(message: string): void {
  const toast = document.querySelector<HTMLElement>('[data-toast]');
  const label = document.querySelector<HTMLElement>('[data-toast-label]');
  if (!toast || !label) return;

  label.textContent = message;
  toast.dataset.open = 'true';
  toast.setAttribute('aria-hidden', 'false');

  if (toastTimer) {
    window.clearTimeout(toastTimer);
  }
  toastTimer = window.setTimeout(() => {
    toast.dataset.open = 'false';
    toast.setAttribute('aria-hidden', 'true');
    toastTimer = 0;
  }, 2200);
}

export async function copyText(text: string, label?: string): Promise<boolean> {
  let copied = false;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      copied = true;
    }
  } catch {
    copied = false;
  }

  if (!copied) {
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      const doc = document as Document & {
        execCommand?: (commandId: string) => boolean;
      };
      copied = Boolean(doc.execCommand?.('copy'));
      document.body.removeChild(area);
    } catch {
      copied = false;
    }
  }

  showToast(copied ? label ?? `Copied ${text}` : 'Unable to copy to clipboard');
  return copied;
}

export function initClipboard(): () => void {
  const onClick = (event: MouseEvent) => {
    const target = event.target as HTMLElement | null;
    const trigger = target?.closest<HTMLElement>('[data-copy]');
    if (!trigger) return;

    const value = trigger.dataset.copy;
    if (!value) return;

    event.preventDefault();
    const label = trigger.dataset.copyLabel;
    void copyText(value, label).then((copied) => {
      if (!copied || !trigger.isConnected) return;
      trigger.dataset.copied = 'true';
      const prev = copiedTimers.get(trigger);
      if (prev) window.clearTimeout(prev);
      const timer = window.setTimeout(() => {
        trigger.dataset.copied = 'false';
        copiedTimers.delete(trigger);
      }, 2000);
      copiedTimers.set(trigger, timer);
    });
  };

  document.addEventListener('click', onClick);
  return () => {
    document.removeEventListener('click', onClick);
    if (toastTimer) {
      window.clearTimeout(toastTimer);
      toastTimer = 0;
    }
  };
}
