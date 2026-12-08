/**
 * Copy text with a graceful fallback.
 *
 * `navigator.clipboard` is only available in secure contexts and can still be denied by a browser
 * policy (or by an automation harness). In that case we fall back to a hidden textarea +
 * `execCommand('copy')`, which still works inside the original click handler. The caller only
 * shows a success message when this returns true.
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to the legacy path */
  }

  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '-1000px';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    area.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}
