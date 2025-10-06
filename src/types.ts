// Keyboard shortcut data models
export interface Shortcut {
  keys: string;
  description: string;
}

export interface Category {
  name: string;
  shortcuts: Shortcut[];
}

export interface ShortcutData {
  os: string;
  desktop: string | null;
  application: string | null;
  file: string;
  categories: Category[];
}

// MCP tool parameters
export interface GetShortcutsParams {
  os: string;
  query: string;
  desktop?: string;
  application?: string;
}

// Data loader types
export interface DataStore {
  shortcuts: ShortcutData[];
  getByFilters(filters: {
    os: string;
    desktop?: string;
    application?: string;
  }): ShortcutData[];
}
