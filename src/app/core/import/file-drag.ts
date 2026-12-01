/**
 * The drag carries files (from the Finder, the Explorer) – not selected text or a link, which
 * the text field handles by itself.
 */
export function carriesFiles(event: DragEvent): boolean {
  return Array.from(event.dataTransfer?.types ?? []).includes('Files');
}

/**
 * For a window that takes no files. Without this the webview would open a dropped file in
 * place of the app (the drop handler of Tauri is off, see `tauri.conf.json`).
 */
export function refuseFiles(event: DragEvent): void {
  if (!carriesFiles(event)) {
    return;
  }
  event.preventDefault();
  if (event.dataTransfer) {
    event.dataTransfer.dropEffect = 'none';
  }
}
