import type { ReferenceId } from '@/types/measurement';
import type { ProductCategory } from '@/types/projectMeta';

/** The product catalogue: categories, their cover styles and the objects a scale can be set from. */
export const CATEGORIES: readonly { id: ProductCategory; label: string; plural: string }[] = [
  { id: 'kitchen', label: 'Kitchen island', plural: 'Kitchen islands' },
  { id: 'grill', label: 'Grill', plural: 'Grills' },
  { id: 'sectional', label: 'Sectional sofa', plural: 'Sectional sofas' },
  { id: 'table', label: 'Table', plural: 'Tables' },
];

export const STYLE_NOT_SET = 'Style not set';

export function categoryLabel(id: ProductCategory | null): string | null {
  const category = CATEGORIES.find((c) => c.id === id);
  return category ? `${category.label} covers` : null;
}

export const COVER_STYLES: Record<ProductCategory, readonly string[]> = {
  kitchen: [
    'Outdoor Covers',
    'Outdoor Bar',
    'Outdoor Brick Bar',
    'L-Shaped – Left',
    'L-Shaped – Right',
    'L-Shape Bar 1',
    'L-Shape Bar 2',
    'U-Shape Bar',
    'Curved Bar',
    'Built-in Grill and Kamado',
  ],
  grill: [
    'Custom Grill',
    'Built-in Grill',
    'Kettle Grill',
    'Square / Rectangular Kettle',
    'Kamado Grill',
    'Kamado Dome',
    'Kamado Cart',
    'Kamado Dome Cart',
    'Big Green Egg',
    'Propane Griddle',
    'Griddle Table',
    'Griddle with Folding Legs',
    'Santa Maria Grill',
    'Argentinean Grill',
  ],
  sectional: [
    'Full Sectional Set',
    'Circular Sofa',
    'L-Shape, 5 Seater',
    'L-Shape, Rounded Arms',
    'L-Shape, Double Chaise',
    'L-Shape, Right Chaise',
    'L-Shape, Left Arm Facing',
    'L-Shape with Side Table',
    'L-Shape, Design 3',
    'L-Shape, Design 8',
    'L-Shape, Curved',
    'L-Shape Slipcover',
    'U-Shape',
    'U-Shape with Chaise',
    'U-Shape with Armrest',
  ],
  table: [
    'Rectangle Table',
    'Round Table',
    'Round Patio Table',
    'Oval Table',
    'High-Top Square Table',
    'Pedestal Square Bar Table',
    'Square Accent Table',
    'Rectangular Table Top',
    'Round Table Top',
    'Square Table Top',
    'Picnic Table',
    'Round Picnic Table',
    'Dining Table',
    'Dining Table Set',
    'Square Bar Dining Table',
    'Bar Height Dining Set',
    'Square / Rectangle Table and Chairs',
    'Round Table and Chairs',
  ],
};

/** Everyday objects with a known height in inches, used to set the scale from something in the scan. */
export const REFERENCES: Record<ReferenceId, { name: string; inches: number }> = {
  door: { name: 'Interior door', inches: 80 },
  counter: { name: 'Kitchen counter', inches: 36 },
  bar: { name: 'Bar counter', inches: 42 },
  stool: { name: 'Bar stool seat', inches: 30 },
  table: { name: 'Table top', inches: 30 },
  seat: { name: 'Sofa seat', inches: 18 },
  handle: { name: 'Door handle', inches: 36 },
};

const REFERENCE_SETS: Record<ProductCategory, readonly ReferenceId[]> = {
  kitchen: ['door', 'counter', 'bar', 'stool'],
  grill: ['door', 'counter', 'bar', 'stool'],
  sectional: ['seat', 'table', 'handle', 'door'],
  table: ['seat', 'table', 'handle', 'door'],
};
const GENERAL_REFERENCES: readonly ReferenceId[] = ['door', 'counter', 'table', 'seat'];

/** The four objects offered for a category. One that is already in use is always among them. */
export function referencesFor(category: ProductCategory | null, inUse: ReferenceId | null = null): readonly ReferenceId[] {
  const set = category ? REFERENCE_SETS[category] : GENERAL_REFERENCES;
  return inUse && !set.includes(inUse) ? [...set.slice(0, 3), inUse] : set;
}

/** Outlines on a 64 x 48 grid: the product seen from above (grills from the front). */
export const SHAPES = {
  rect: 'M12 13H52V35H12Z',
  left: 'M12 8H26V24H52V37H12Z',
  right: 'M52 8H38V24H12V37H52Z',
  u: 'M12 8H24V25H40V8H52V37H12Z',
  curve: 'M10 35A22 22 0 0 1 54 35H43A11 11 0 0 0 21 35Z',
  round: 'M32 7a15 15 0 1 1 0 30a15 15 0 1 1 0-30Z',
  oval: 'M32 11a20 11 0 1 1 0 22a20 11 0 1 1 0-22Z',
  grill: 'M18 21V17A14 10 0 0 1 46 17V21M10 21H54V25H10ZM16 25H48V37H16Z',
} as const;

export const CATEGORY_SHAPES: Record<ProductCategory, string> = {
  kitchen: SHAPES.left,
  grill: SHAPES.grill,
  sectional: SHAPES.u,
  table: SHAPES.round,
};

export function shapeFor(category: ProductCategory | null, style: string | null): string {
  const name = style ?? '';
  if (category === 'grill') {
    return /Kettle|Kamado Dome$|Egg/.test(name) && !/Square/.test(name) ? SHAPES.round : SHAPES.grill;
  }
  if (/Circular|Curved/.test(name)) return SHAPES.curve;
  if (/^U-/.test(name)) return SHAPES.u;
  if (/^L-/.test(name)) return /Right|Bar 2/.test(name) ? SHAPES.right : SHAPES.left;
  if (/Oval/.test(name)) return SHAPES.oval;
  return /Round/.test(name) ? SHAPES.round : SHAPES.rect;
}
