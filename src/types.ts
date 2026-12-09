export interface PamphletRecord {
  id: string;
  rowNumber: number;
  fullName: string;
  personnelId: string;
  pamphletTitle: string;
  borrowDate: string;
  notes?: string;
}

export type ChangeType = 'NEW_BORROW' | 'RETURNED' | 'MODIFIED' | 'UNCHANGED';

export interface ChangeEventItem {
  id: string;
  type: ChangeType;
  personnelId: string;
  fullName: string;
  pamphletTitle: string;
  borrowDate: string;
  description: string;
  timestamp: string;
  oldValue?: string;
  newValue?: string;
}

export interface AnalysisSummary {
  totalPersonnel: number;
  currentActiveLoans: number;
  totalReturnedLoans: number;
  totalHistoricalLoans: number;
  newBorrowsCount: number;
  newReturnsCount: number;
  modifiedCount: number;
}

export interface PersonnelProfile {
  id: string;
  personnelId: string;
  fullName: string;
  department: string;
  phone: string;
  email?: string;
  status: 'active' | 'inactive';
  currentPamphletLoan?: string;
  currentBookLoansCount: number;
}

export interface BookItem {
  id: string;
  code: string;
  title: string;
  author: string;
  publisher: string;
  category: string;
  totalCopies: number;
  availableCopies: number;
  shelfLocation: string;
  customValues?: Record<string, string>;
}

export interface BookLoanRecord {
  id: string;
  bookId: string;
  bookTitle: string;
  personnelId: string;
  personnelName: string;
  borrowDate: string;
  dueDate: string;
  returnDate?: string;
  status: 'ACTIVE' | 'RETURNED' | 'OVERDUE';
}

export interface PamphletMasterItem {
  id: string;
  code: string;
  title: string;
  instructorOrAuthor: string;
  category: string;
  pageCount: number;
  totalCopies: number;
  borrowedCount: number;
  customValues?: Record<string, string>;
}

export type FieldTargetEntity = 'BOOK' | 'PERSONNEL' | 'PAMPHLET';
export type FieldDataType = 'text' | 'number' | 'date' | 'select';

export interface CustomFieldDefinition {
  id: string;
  key: string;
  label: string;
  type: FieldDataType;
  targetEntity: FieldTargetEntity;
  isRequired: boolean;
  options?: string[];
  defaultValue?: string;
  isSystem?: boolean;
}

export type ColorThemeId = 'blue' | 'emerald' | 'indigo' | 'crimson' | 'amber';
export type AppearanceMode = 'light' | 'dark';

export interface AppSettings {
  brandName: string;
  organizationSubtitle: string;
  colorTheme: ColorThemeId;
  appearanceMode: AppearanceMode;
  compactMode: boolean;
  hostApiUrl: string;
  hostUpdateKey: string;
  autoSyncHost: boolean;
  hostAdminUsername: string;
  hostAdminEmail: string;
  githubRepoUrl: string;
}

export type DatabaseDriver = 'mysql' | 'sqlite';

export interface HostDatabaseConfig {
  driver: DatabaseDriver;
  host: string;
  port: string;
  database: string;
  username: string;
  password: string;
  tablePrefix: string;
}

export type AppModuleTab =
  | 'dashboard'
  | 'loans'
  | 'pamphlets_diff'
  | 'catalog'
  | 'personnel'
  | 'reports'
  | 'schema'
  | 'settings';
