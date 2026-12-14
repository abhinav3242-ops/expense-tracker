// Illustrative rupees converted to integer paise at the data boundary.
export const openingBalance = 12000 * 100
const history = [
  [58000, 42000], [64000, 49000], [54000, 40500], [68500, 59000], [72000, 46000],
]
const june = [
  [1, 'Salary', 'Income', 75000], [2, 'Apartment rent', 'Housing', 15000],
  [5, 'Internet plan', 'Utilities', 1250], [7, 'Weekly groceries', 'Food', 3500],
  [8, 'Fuel', 'Transport', 3000], [11, 'Pharmacy', 'Other', 2300],
  [14, 'Clothing', 'Shopping', 4200], [17, 'Water bill', 'Utilities', 1400],
  [19, 'Dinner', 'Food', 2600], [21, 'Metro card', 'Transport', 1000],
  [23, 'Movie tickets', 'Other', 1200], [24, 'Electricity bill', 'Utilities', 1850],
  [26, 'Groceries', 'Food', 2400], [28, 'Cab ride', 'Transport', 1000],
  [30, 'Running shoes', 'Shopping', 1800],
]

export const records = [
  ...history.flatMap(([income, expenses], index) => [
    { date: `2026-0${index + 1}-01`, name: 'Salary', category: 'Income', amount: income * 100 },
    { date: `2026-0${index + 1}-28`, name: 'Monthly spending', category: 'Other', amount: expenses * 100 },
  ]),
  ...june.map(([day, name, category, amount]) => ({
    date: `2026-06-${String(day).padStart(2, '0')}`, name, category, amount: amount * 100,
  })),
].map((row, index) => ({
  ...row, id: `sample-${index}`, notes: '',
  type: row.category === 'Income' ? 'income' : 'expense',
  category: row.category === 'Income' ? 'Salary' : row.category,
}))
