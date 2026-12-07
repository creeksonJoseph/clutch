// Local stand-in for '@devvit/web/client' (browser side).
export function requestExpandedMode(_event: unknown, entry: string): void {
  window.location.assign(`/${entry}.html${window.location.search}`);
}
export function navigateTo(url: string): void {
  window.open(url, '_blank');
}
export function showToast(msg: string | { text: string }): void {
  const text = typeof msg === 'string' ? msg : msg.text;
  console.info('[devvit toast]', text);
}
