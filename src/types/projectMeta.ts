export type ProductCategory = 'kitchen' | 'grill' | 'sectional' | 'table';

/** What the app knows about a project that the runs API does not store. */
export interface ProjectMeta {
  category: ProductCategory | null;
  style: string | null;
  specialistId: string | null;
  salesRepId: string | null;
  /** Times (ISO) at which a video finished uploading, oldest first. */
  uploads: string[];
  /** Whether the save made at `savedAt` has a scale. The run list does not say. */
  scale: { savedAt: string | null; isSet: boolean } | null;
}

export const EMPTY_META: ProjectMeta = {
  category: null,
  style: null,
  specialistId: null,
  salesRepId: null,
  uploads: [],
  scale: null,
};
