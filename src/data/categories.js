import { ShoppingBag, CarFront, Utensils, House, Zap, Shapes, BriefcaseBusiness, Laptop, Store, TrendingUp, Gift, Wallet } from 'lucide-react'

export const categories = {
  Housing: { icon: House, color: 'var(--emerald-500)' },
  Food: { icon: Utensils, color: 'var(--gold)' },
  Shopping: { icon: ShoppingBag, color: 'var(--violet)' },
  Transport: { icon: CarFront, color: 'var(--blue)' },
  Utilities: { icon: Zap, color: 'var(--coral)' },
  Other: { icon: Shapes, color: 'var(--aqua)' },
  Salary: { icon: BriefcaseBusiness, color: 'var(--brand)' },
  Freelance: { icon: Laptop, color: 'var(--blue)' },
  Business: { icon: Store, color: 'var(--emerald-500)' },
  Investment: { icon: TrendingUp, color: 'var(--violet)' },
  Gift: { icon: Gift, color: 'var(--coral)' },
  'Other income': { icon: Wallet, color: 'var(--aqua)' },
}

export const categoryNames = {
  expense: ['Housing', 'Food', 'Shopping', 'Transport', 'Utilities', 'Other'],
  income: ['Salary', 'Freelance', 'Business', 'Investment', 'Gift', 'Other income'],
}
