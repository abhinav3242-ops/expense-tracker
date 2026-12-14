export const samplePlan = {
  savingsGoals: [['Emergency fund',100000,60000,'2026-12-31'],['New laptop',130000,25000,'2027-03-31'],['Weekend trip',20000,20000,'2026-07-15']]
    .map(([name,target,saved,targetDate]) => ({ id: name, name, targetAmount: target * 100, targetDate,
      contributions: [{ id: name, type: 'contribution', date: '2026-06-01', amount: saved * 100, notes: 'Initial savings' }] })),
  recurringSchedules: [['Salary', 'income', 'Salary', 75000, 1], ['Apartment rent', 'expense', 'Housing', 15000, 2], ['Internet plan', 'expense', 'Utilities', 1250, 5]]
    .map(([name, type, category, amount, day]) => ({ id: name, name, category, type, amount: amount * 100,
      startDate: `2026-06-0${day}`, anchorMonth: 6, anchorDay: day, frequency: 'monthly', status: 'active', processedThrough: '2026-06-30' })),
  budgets: Object.entries({ Food: 10000, Housing: 15000, Shopping: 5500, Utilities: 5000, Transport: 7500 })
    .map(([category, limit]) => ({ id: category, month: '2026-06', category, limit: limit * 100 })),
}
