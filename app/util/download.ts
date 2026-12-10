/**
 * Generic utility for downloading content as a file in the browser. The file
 * gets `mimeType` even when `content` is a Blob of another (or no) type, as
 * an uploaded File often is.
 */
export function downloadFile(
  content: string | Blob,
  filename: string,
  mimeType: string,
): void {
  const blob =
    content instanceof Blob && content.type === mimeType
      ? content
      : new Blob([content], { type: mimeType });
  const link = document.createElement("a");

  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.style.display = "none";

  document.body.append(link);
  link.click();
  link.remove();

  // Clean up the URL object
  URL.revokeObjectURL(link.href);
}
