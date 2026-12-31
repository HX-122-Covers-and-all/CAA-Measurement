const EXTENSIONS = ['.mp4', '.mov', '.avi', '.wmv', '.mpg'];
const MAX_GB = 10;

/** The `accept` value of a file input for videos. */
export const VIDEO_ACCEPT = EXTENSIONS.join(',');
export const VIDEO_HINT = `MP4, MOV, AVI, WMV or MPG · max ${MAX_GB} GB`;

/** Why the backend would refuse this file, or null. */
export function videoFileError(file: File): string | null {
  const name = file.name.toLowerCase();
  if (!EXTENSIONS.some((extension) => name.endsWith(extension))) {
    return 'Choose a video file (.mp4, .mov, .avi, .wmv or .mpg).';
  }
  if (file.size === 0) return 'This file is empty.';
  if (file.size > MAX_GB * 1024 ** 3) return `Video too large (max ${MAX_GB} GB).`;
  return null;
}
