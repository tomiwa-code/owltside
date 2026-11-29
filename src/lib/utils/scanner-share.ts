/** Keep the staff credential in the share message, not in URLs, history or request logs. */
export function scannerShareText(url: string, pin: string): string {
	return pin ? `${url}\nPIN: ${pin}` : url;
}

/** Accept a six-digit PIN or the labeled PIN in a scanner share, never digits from the URL. */
export function parseScannerPin(text: string): string | null {
	const value = text.trim().replace(/^(?:https?:\/\/\S+\s+)?PIN:\s*/i, '');
	return /^\d(?:[ -]?\d){5}$/.test(value) ? value.replace(/[ -]/g, '') : null;
}
