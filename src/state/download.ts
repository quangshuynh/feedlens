export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  // Safari starts the download after this function returns, so the address has to outlive it.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
