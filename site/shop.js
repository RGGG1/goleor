// What is in the store. pay.js decides if a background is open to this person: until payments are switched on, all of them are.
const Shop = {
  // name, price in dollars, pictures. "In motion" moves; "Alive" also answers to ticks or to the time of day.
  packs: [['Golden hour', '1.99', ['holland', 'venice', 'arizona', 'lighthouse']], ['In motion', '4.99', ['orbit', 'blossom', 'koi', 'jungle']], ['Alive', '24.99', ['tree', 'lanterns', 'valley']]],
  about: { tree: 'Every tick brings it into blossom', lanterns: 'Every tick sends up more lanterns', valley: 'Follows the real time of day' },
  // t: name, look: picture, rep: how often it starts fresh, kids: up to eight squares, each a name or another card,
  // ask: eight questions to fill in instead of kids
  plans: [
    { t: 'Morning routine', look: 'arizona', rep: 'day', kids: ['Make the bed', 'Glass of water', 'Ten slow breaths', 'Stretch', 'Proper breakfast', 'Three good things', 'Pick one big thing', 'Phone stays away'] },
    { t: 'Weekly gym', look: 'savanna', kids: [
      { t: 'Push day', rep: 'week', look: 'arizona', kids: ['Warm up', 'Bench press', 'Shoulder press', 'Incline dumbbells', 'Lateral raises', 'Triceps', 'Push-ups', 'Stretch'] }, { t: 'Pull day', rep: 'week', look: 'andes', kids: ['Warm up', 'Deadlift', 'Pull-ups', 'Rows', 'Face pulls', 'Biceps curls', 'Farmer’s walk', 'Stretch'] },
      { t: 'Leg day', rep: 'week', look: 'sahara', kids: ['Warm up', 'Squats', 'Lunges', 'Leg press', 'Hamstring curls', 'Calf raises', 'Plank', 'Stretch'] }, { t: 'Long walk', rep: 'week' }, { t: 'Swim or cycle', rep: 'week' }, { t: 'Rest day', rep: 'week' }, { t: 'Eight hours’ sleep', rep: 'day' }, { t: 'Drink enough water', rep: 'day' }] },
    { t: 'Groceries', look: 'cafe', rep: 'week', kids: [{ t: 'Fruit and veg', kids: ['Bananas', 'Apples', 'Lemons', 'Onions', 'Tomatoes', 'Greens', 'Potatoes', 'Herbs'] }, { t: 'Fridge', kids: ['Milk', 'Eggs', 'Butter', 'Cheese', 'Yoghurt', 'Hummus'] }, 'Bread', { t: 'Cupboard', kids: ['Rice', 'Pasta', 'Beans', 'Tinned tomatoes', 'Oats', 'Olive oil', 'Coffee', 'Tea'] }, 'Fish or meat', 'Freezer', 'Cleaning', 'A treat'] },
    { t: 'Plan my week', look: 'holland', rep: 'week', kids: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'Three things that matter'] },
    { t: 'Keep the house', look: 'lighthouse', kids: [{ t: 'Every day', rep: 'day', kids: ['Dishes', 'Wipe the counters', 'Ten-minute tidy', 'Bins'] }, { t: 'Every week', rep: 'week', kids: ['Hoover', 'Bathroom', 'Change the sheets', 'Laundry', 'Water the plants', 'Mop'] }, { t: 'Every month', rep: 'month', kids: ['Clean the oven', 'Clean the fridge', 'Windows', 'Dust up high'] }, { t: 'Every year', rep: 'year', kids: ['Service the boiler', 'Clear the gutters', 'Test the alarms', 'Sort the wardrobe'] }, 'Things to fix', 'Things to buy', 'Things to give away', 'One day'] },
    { t: 'The big trip', look: 'venice', kids: [{ t: 'Before', kids: ['Check the passport', 'Book flights', 'Book beds', 'Travel insurance', 'Tell the bank', 'Someone for the plants'] }, { t: 'Pack', kids: ['Passport', 'Chargers', 'Medicine', 'Good shoes', 'Swimwear', 'Rain jacket', 'A book', 'Snacks'] }, 'Places to see', 'Things to eat', 'Words to learn', 'Budget', 'People to meet', 'Photos to print'] },
    { t: 'Learn a language', look: 'blossom', kids: [{ t: 'Fifteen minutes', rep: 'day' }, { t: 'Ten new words', rep: 'day' }, { t: 'One film', rep: 'week' }, { t: 'One real chat', rep: 'week' }, 'Order a meal', 'Read a children’s book', 'Tell a joke', 'Go there'] },
    { t: 'Sort my money', look: 'gold', kids: [{ t: 'Look at the numbers', rep: 'month' }, { t: 'Move money to savings', rep: 'month' }, 'Cancel what I don’t use', 'Clear the card', 'Three months put by', 'Start a pension', 'Write a will', 'Something fun'] },
    { t: 'Calm the mind', look: 'koi', kids: [{ t: 'Meditate', rep: 'day' }, { t: 'Go outside', rep: 'day' }, { t: 'Write a page', rep: 'day' }, { t: 'Phone off by ten', rep: 'day' }, { t: 'See a friend', rep: 'week' }, { t: 'A slow Sunday', rep: 'week' }, 'Learn to say no', 'Ask for help'] },
    { t: 'About me', look: 'havana', ask: ['Perfect Sunday', 'I laugh at', 'I’m learning', 'Comfort food', 'Best trip', 'I’m looking for', 'Never again', 'First date idea'] },
    { t: 'Looking for', look: 'blossom', ask: ['Height', 'Eyes', 'Hair', 'Age', 'Lives to', 'Never', 'Makes me laugh', 'First date'] },
    { t: 'Perfect guy', look: 'neon', ask: ['Height', 'Salary', 'Location', 'Hair colour', 'Eye colour', 'Sense of humour', 'Weekends', 'Deal breaker'] },
    { t: 'Perfect girl', look: 'silk', ask: ['Height', 'Salary', 'Location', 'Hair colour', 'Eye colour', 'Sense of humour', 'Weekends', 'Deal breaker'] },
    { t: 'A year of firsts', look: 'orbit', kids: ['See', 'Make', 'Learn', 'Taste', 'Give', 'Try', 'Meet', 'Be'].map((t) => ({ t, kids: [] })) },
  ],
};
