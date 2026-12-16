export const CHARS = {
  meera: { name: 'Meera Iyer', role: 'Engagement Partner, Lantern & Ledger' },
  ravi: { name: 'Ravi Teja', role: 'IT Administrator' },
  priya: { name: 'Priya Raghavan', role: 'HR Business Partner' },
  rohit: { name: 'Rohit Kumar', role: 'Former Finance Analyst' },
  arjun: { name: 'Arjun Mehta', role: 'Senior Developer, Payments' },
  sneha: { name: 'Sneha Reddy', role: 'Change & Release Manager' },
  vikram: { name: 'Vikram Rao', role: 'Financial Controller' },
  farhan: { name: 'Farhan Qureshi', role: 'Accounts Payable Executive' },
  lakshmi: { name: 'Lakshmi Narayan', role: 'Infrastructure & Backup Engineer' },
  kiran: { name: 'Kiran Varma', role: 'Chief Technology Officer' },
};
export const RANKS = [
  { min: 0, name: 'Associate' }, { min: 80, name: 'Senior Associate' }, { min: 180, name: 'Manager' },
  { min: 300, name: 'Director' }, { min: 420, name: 'Partner' },
];
export const rankOf = rep => RANKS.reduce((r, x) => rep >= x.min ? x : r, RANKS[0]);
export const nextRank = rep => RANKS.find(x => x.min > rep) || null;
