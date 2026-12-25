// Stationing and early-game entries. These are deliberately kept outside the
// eight-skill combat ranking data and have no invented legendary medal costs.
const development = {
  'Green Thumb': 'Food',
  'Guild Master': 'Trade & supplies',
  Peasant: 'Gathering',
  'Ake the Scavenger': 'Gathering & ale',
  Taskmaster: 'Lumber',
  'Mason Apprentice': 'Marble',
  Alchemist: 'Iron',
  'Fur Trader': 'Gold',
  Gardener: 'Food',
  Accountant: 'Gold',
  'Larry the Merchant': 'Gold',
  'Castle Builder': 'Construction',
  Craftsman: 'Construction',
  'Plague Doctor': 'Healing',
  Medic: 'Healing',
  'Sister Maria': 'Healing',
  Organiser: 'Trading house',
  'Drill Master': 'Troop training',
};
const early = {
  'Sheriff · Eason': 'Rare · EXP bonus',
  'Apprentice · Daryl': 'Rare · EXP bonus',
  'The Pirate': 'Common · EXP bonus',
  'The Beggar': 'Common · EXP bonus',
  Blizzard: 'Epic combat',
  'Wind Fury': 'Epic combat',
  'The Hawk': 'Epic combat',
};
export const support = [...Object.entries(development), ...Object.entries(early)].map(([name, role]) => ({
  name,
  role,
  id: 'extra-' + name.toLowerCase().replace(/[^a-z]+/g, '-'),
  season: 'S00',
  troops: [],
  kind: Object.hasOwn(development, name) ? 'Development' : 'Early combat',
}));
