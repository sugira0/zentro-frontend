export type View = 'inventory-overview'|'warehouses'|'superadmin'|'platform-businesses'|'platform-business-types'|'platform-subscriptions'|'platform-plans'|'platform-users'|'platform-revenue'|'platform-announcements'|'platform-support'|'platform-flags'|'platform-backups'|'platform-settings'|'dashboard'|'products'|'categories'|'movements'|'transfers'|'purchase-orders'|'suppliers'|'sales'|'sales-orders'|'invoices'|'proforma'|'returns'|'reports'|'alerts'|'settings'|'expenses'|'accounting'|'cash-bank'|'loans'|'loan-customers'|'loan-payments'|'loan-reports'|'customers'|'staff'|'roles-permissions'|'analytics'|'business-setup'|'subscription-upgrade'

export interface Product {
  id: number
  name: string
  sku: string
  description: string
  category: string
  price: number
  image: string | null
  available: number
  location: string
  stock: number
  stockStatus: 'IN_STOCK' | 'LOW' | 'OUT' | 'UNTRACKED'
}

export interface SalesSummary { revenue: number; orders: number; paid: number; average: number }
export interface SalesData { summary: SalesSummary; days: { day: string; revenue: number; orders: number }[] }
export interface BusinessAnalytics {
  generatedAt:string
  summary:{revenue:number;grossProfit:number;netProfit:number;cashBalance:number;cogs:number;expenses:number;procurement:number;refunds:number;orders:number;todayRevenue:number;todayOrders:number;revenueChange:number;orderChange:number;stockValue:number}
  trend:{date:string;revenue:number;orders:number;cogs:number;expenses:number;refunds:number;costs:number;netProfit:number}[]
  monthlyTrend:{date:string;revenue:number;orders:number;cogs:number;expenses:number;refunds:number;costs:number;netProfit:number}[]
  health:{score:number;grade:string;dimensions:{label:string;score:number;grade:string}[]}
  inventory:{total:number;low:number;out:number}
  lowStock:{id:number;name:string;sku:string;quantity:number;unit:string;reorderLevel:number;location:string}[]
  topProducts:{id:number;name:string;quantity:number;revenue:number}[]
  activities:{id:string;type:'PAYMENT'|'PURCHASE'|'TRANSFER'|'STOCK';title:string;detail:string;amount:number|null;createdAt:string}[]
}
