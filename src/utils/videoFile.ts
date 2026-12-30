export const VIDEO_ACCEPT = '.mp4,.mov,.avi,.wmv,.mpg,.mpeg';
export const VIDEO_TOO_LARGE = 'Video too large (max 5 GB).';

const MAX_VIDEO_BYTES = 5 * 1024 * 1024 * 1024;
const EXTENSIONS = new Set(VIDEO_ACCEPT.split(','));

/** Why a file cannot be uploaded as a video, or null when it can. */
export function videoFileError(file: { name: string; size: number }): string | null {
  const dot = file.name.lastIndexOf('.');
  const extension = dot < 0 ? '' : file.name.slice(dot).toLowerCase();
  if (!EXTENSIONS.has(extension)) return 'Choose a video file (.mp4, .mov, .avi, .wmv, .mpg or .mpeg).';
  return file.size > MAX_VIDEO_BYTES ? VIDEO_TOO_LARGE : null;
}
