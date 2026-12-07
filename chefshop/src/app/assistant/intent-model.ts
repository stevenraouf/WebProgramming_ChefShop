import KNN from 'ml-knn';

export type Intent = 'browse' | 'price' | 'related' | 'allergens' | 'details' | 'fulfillment' | 'fees';

// Labelled examples train a small TF-IDF nearest-neighbour text classifier in the browser.
const examples: Record<Intent, string[]> = {
  browse: ['recommend meals for lunch', 'show me greek meals under a budget', 'what is on the menu',
    'find italian pasta and pizza', 'show egyptian sandwiches', 'what spices can I buy',
    'find kitchen tools', 'show student essentials', 'list affordable meals', 'browse the store'],
  price: ['how much does it cost', 'what is the price', 'show me the prices and options',
    'how much for a large serving', 'what sizes are available', 'what does it cost', 'price please', 'how much'],
  related: ['what tools are used to make it', 'which spices are used', 'help me recreate it at home',
    'what equipment do I need', 'shop ingredients for that dish', 'which utensils go with it'],
  allergens: ['which allergens are listed', 'does it contain milk or wheat', 'tell me about allergies',
    'does it have nuts', 'is there gluten or sesame', 'does it contain dairy'],
  details: ['describe the dish', 'ingredients in this dish', 'tell me its description', 'what are the ingredients', 'what is in it',
    'what does it come with', 'give product details'],
  fulfillment: ['how does campus pickup work', 'how much is delivery', 'where do I collect my order',
    'how do I arrange delivery', 'what are the pickup times', 'where do I pick up my meal'],
  fees: ['how do I pay a module invoice', 'where are my tuition fees', 'view a module fee receipt',
    'how do I find my student fee history', 'how can I pay my student invoice'],
};

const ignore = new Set('a an about and are as at available can do does for have how i in is it me my of on or please show tell that the there this to up what which with'.split(' '));

function words(text: string): string[] {
  const normalized = text.toLowerCase().replace(/\bwhat(?:'s| is) in\b/g, 'ingredients');
  return (normalized.match(/[a-z0-9]+/g) || [])
    .filter((word) => !ignore.has(word))
    .map((word) => word.length > 4 && word.endsWith('s') ? word.slice(0, -1) : word);
}

const samples = Object.entries(examples).flatMap(([intent, sentences]) =>
  sentences.map(sentence => ({ intent: intent as Intent, terms: words(sentence) })),
);
const frequencies = new Map<string, number>();
for (const sample of samples) {
  for (const term of new Set(sample.terms)) frequencies.set(term, (frequencies.get(term) || 0) + 1);
}

const vocabulary = Array.from(frequencies.keys());
function vector(terms: string[]): number[] {
  const counts = new Map<string, number>();
  for (const term of terms) {
    counts.set(term, (counts.get(term) || 0) + 1);
  }
  const weights = vocabulary.map(term => (counts.get(term) || 0) *
    (1 + Math.log((samples.length + 1) / (frequencies.get(term)! + 1))));
  const length = Math.hypot(...weights);
  return length ? weights.map(weight => weight / length) : weights;
}

// Euclidean distance between unit vectors ranks neighbours by cosine similarity.
const model = new KNN<Intent>(samples.map(sample => vector(sample.terms)), samples.map(sample => sample.intent), { k: 1 });

export function classify(text: string): Intent | undefined {
  const query = vector(words(text));
  return query.some(value => value > 0) ? model.predict(query) : undefined;
}
