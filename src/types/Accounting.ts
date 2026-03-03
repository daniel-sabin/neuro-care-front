export interface UrssafPeriod {
  id: string;
  year: number;
  period: number; // 1-4 (trimestre)
  periodType: 'quarterly';
  revenue: number; // CA encaissé en centimes
  estimatedCotisations: number; // revenue * 0.222
  status: 'pending' | 'declared' | 'paid';
  declaredAt?: string;
}

export interface MonthlyRevenue {
  year: number;
  month: number; // 1-12
  revenue: number; // en centimes
  sessionCount: number;
}
