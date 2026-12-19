export type IngredientCategory =
  | 'Base Spirits'
  | 'Liqueurs & Modifiers'
  | 'Fortified & Aromatized Wines'
  | 'Bitters & Botanical Waters'
  | 'Fresh Produce & Juices'
  | 'Pantry & Mixers';

export type FunctionalRole =
  | 'core-spirit'
  | 'liqueur'
  | 'vermouth-aperitif'
  | 'sparkling'
  | 'bitters-accent'
  | 'citrus'
  | 'sweetener'
  | 'texture';

export type RootTemplateId =
  | 'old-fashioned'
  | 'martini'
  | 'daiquiri'
  | 'sidecar'
  | 'highball'
  | 'flip';

export interface FlavorProfile {
  strength: number; // 0-10
  sweetness: number; // 0-10
  acidity: number; // 0-10
  bitterSpice: number; // 0-10
  fruitBotanical: number; // 0-10
}

export interface Ingredient {
  id: string;
  name: string;
  shortName: string;
  category: IngredientCategory;
  subCategory: string;
  role: FunctionalRole;
  abv: number; // percentage e.g. 50 for 100 proof
  notes: string;
  tags: string[];
  flavor: FlavorProfile;
  isPantry?: boolean;
  isWishlist?: boolean;
}

export interface HomeBar {
  id: string;
  name: string;
  subtitle: string;
  location?: string;
  ingredientIds: string[];
}

export interface RootTemplate {
  id: RootTemplateId;
  name: string;
  codexNumber: string;
  tagline: string;
  formula: string;
  method: 'Stirred' | 'Shaken' | 'Built over Ice' | 'Dry & Wet Shaken';
  glassware: string;
  ice: string;
  dilutionPct: number;
  accentColor: string;
  description: string;
  codexPrinciple: string;
  defaultSlots: {
    coreOz: number;
    splitOz: number;
    modifierOz: number;
    citrusOz: number;
    sweetenerOz: number;
    topperOz: number;
    accentDashes: number;
  };
  usesCitrus: boolean;
  usesModifier: boolean;
  usesSweetener: boolean;
  usesTopper: boolean;
  usesTexture: boolean;
}

export interface RecipeIngredientLine {
  ingredientId: string;
  amount: string;
  ozEquivalent: number;
  note?: string;
  optional?: boolean;
}

export interface CodexRecipe {
  id: string;
  name: string;
  templateId: RootTemplateId;
  origin: 'Death & Co / Codex' | 'Classic Canon' | 'Stanley Manor Original' | 'House Signature';
  method: 'Stirred' | 'Shaken' | 'Built over Ice' | 'Dry & Wet Shaken';
  glassware: string;
  garnish: string;
  tagline: string;
  codexNote: string;
  imageUrl?: string;
  instructions?: string[];
  ingredients: RecipeIngredientLine[];
  labPreset: LabState;
}

export interface LabState {
  templateId: RootTemplateId;
  coreSpiritId: string;
  coreOz: number;
  useSplitBase: boolean;
  splitSpiritId: string;
  splitOz: number;
  modifierId: string;
  modifierOz: number;
  secondModifierId: string;
  secondModifierOz: number;
  citrusId: string;
  citrusOz: number;
  sweetenerId: string;
  sweetenerOz: number;
  topperId: string;
  topperOz: number;
  accentId: string;
  accentAmount: string;
  secondAccentId: string;
  secondAccentAmount: string;
  garnish: string;
  customName: string;
  tastingNotes: string;
}

export interface SavedCreation {
  id: string;
  name: string;
  barId: string;
  barName: string;
  createdAt: string;
  rating: number;
  tastingNotes: string;
  lab: LabState;
}
