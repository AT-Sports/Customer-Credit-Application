/**
 * Make a string safe to use as a Dropbox folder or file name:
 * trim, collapse whitespace, drop characters Dropbox rejects, strip trailing
 * periods/spaces, and cap the length.
 */
export function sanitizeName(input: string, maxLength = 100): string {
  let s = input
    .normalize("NFC")
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .replace(/[/\\<>:"|?*]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (s.length > maxLength) s = s.slice(0, maxLength);
  s = s.replace(/[.\s]+$/, "");
  return s || "Unnamed";
}
