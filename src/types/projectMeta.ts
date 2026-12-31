export type ProductCategory = 'kitchen' | 'grill' | 'sectional' | 'table';

export interface ProjectMeta {
  category: ProductCategory | null;
  style: string | null;
  specialistId: string | null;
  salesRepId: string | null;
  /** Times (ISO) at which a video finished uploading, oldest first. */
  uploads: string[];
  isScaleSet: boolean | null;
  completedAt: string | null;
}

export const EMPTY_META: ProjectMeta = {
  category: null,
  style: null,
  specialistId: null,
  salesRepId: null,
  uploads: [],
  isScaleSet: null,
  completedAt: null,
};
