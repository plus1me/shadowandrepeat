import type { Article, Word } from './scheduler';

const tipUng = 'Nouns ending in -ung are always feminine.';
const tipChen = '-chen and -lein make any noun neuter — even das Mädchen.';
const tipLing = 'Nouns ending in -ling are masculine — der Frühling, der Lehrling.';
const tipE = 'Most nouns ending in -e are feminine.';
const tipHeit = '-heit and -keit are always feminine.';
const tipNone = 'Adjectives and adverbs never take der, die or das on their own.';

type Entry = [Article, string, string, string, string, string, string, string?, string?];
// [article, german, plural, english, example, translation, topic, tip?, level?]

const entries: Entry[] = [
  // Im Café
  ['der', 'Kaffee', 'die Kaffees', 'coffee', 'Ich trinke meinen Kaffee schwarz.', 'I drink my coffee black.', 'Im Café'],
  ['der', 'Tee', 'die Tees', 'tea', 'Möchtest du einen Tee?', 'Would you like a tea?', 'Im Café'],
  ['die', 'Tasse', 'die Tassen', 'cup', 'Die Tasse ist noch heiß.', 'The cup is still hot.', 'Im Café', tipE],
  ['das', 'Glas', 'die Gläser', 'glass', 'Ein Glas Wasser, bitte.', 'A glass of water, please.', 'Im Café'],
  ['der', 'Kuchen', 'die Kuchen', 'cake', 'Der Kuchen schmeckt sehr gut.', 'The cake tastes very good.', 'Im Café'],
  ['die', 'Rechnung', 'die Rechnungen', 'bill', 'Die Rechnung, bitte!', 'The bill, please!', 'Im Café', tipUng],
  ['das', 'Brötchen', 'die Brötchen', 'bread roll', 'Ich nehme zwei Brötchen.', "I'll take two bread rolls.", 'Im Café', tipChen],
  ['die', 'Milch', '', 'milk', 'Mit Milch und Zucker?', 'With milk and sugar?', 'Im Café'],
  ['der', 'Zucker', '', 'sugar', 'Ohne Zucker, bitte.', 'Without sugar, please.', 'Im Café'],
  ['die', 'Speisekarte', 'die Speisekarten', 'menu', 'Kann ich die Speisekarte sehen?', 'Can I see the menu?', 'Im Café', tipE],
  // Tiere
  ['der', 'Schmetterling', 'die Schmetterlinge', 'butterfly', 'Ein Schmetterling sitzt auf der Blume.', 'A butterfly is sitting on the flower.', 'Tiere', tipLing],
  ['der', 'Hund', 'die Hunde', 'dog', 'Der Hund schläft im Garten.', 'The dog is sleeping in the garden.', 'Tiere'],
  ['die', 'Katze', 'die Katzen', 'cat', 'Die Katze trinkt Milch.', 'The cat is drinking milk.', 'Tiere', tipE],
  ['das', 'Pferd', 'die Pferde', 'horse', 'Das Pferd läuft schnell.', 'The horse runs fast.', 'Tiere'],
  ['der', 'Vogel', 'die Vögel', 'bird', 'Der Vogel singt am Morgen.', 'The bird sings in the morning.', 'Tiere'],
  ['die', 'Maus', 'die Mäuse', 'mouse', 'Die Maus ist sehr klein.', 'The mouse is very small.', 'Tiere'],
  ['das', 'Kaninchen', 'die Kaninchen', 'rabbit', 'Das Kaninchen frisst eine Karotte.', 'The rabbit is eating a carrot.', 'Tiere', tipChen],
  ['der', 'Fisch', 'die Fische', 'fish', 'Der Fisch schwimmt im See.', 'The fish swims in the lake.', 'Tiere'],
  // Alltag
  ['die', 'Wohnung', 'die Wohnungen', 'apartment', 'Meine Wohnung ist im dritten Stock.', 'My apartment is on the third floor.', 'Alltag', tipUng],
  ['der', 'Schlüssel', 'die Schlüssel', 'key', 'Wo ist mein Schlüssel?', 'Where is my key?', 'Alltag'],
  ['das', 'Fenster', 'die Fenster', 'window', 'Kannst du das Fenster öffnen?', 'Can you open the window?', 'Alltag'],
  ['die', 'Tür', 'die Türen', 'door', 'Die Tür ist zu.', 'The door is closed.', 'Alltag'],
  ['der', 'Bahnhof', 'die Bahnhöfe', 'train station', 'Wie komme ich zum Bahnhof?', 'How do I get to the train station?', 'Alltag'],
  ['das', 'Handy', 'die Handys', 'mobile phone', 'Mein Handy ist leer.', "My phone's battery is dead.", 'Alltag'],
  ['die', 'Zeitung', 'die Zeitungen', 'newspaper', 'Er liest jeden Morgen die Zeitung.', 'He reads the newspaper every morning.', 'Alltag', tipUng],
  ['der', 'Termin', 'die Termine', 'appointment', 'Ich habe morgen einen Termin.', 'I have an appointment tomorrow.', 'Alltag'],
  ['das', 'Mädchen', 'die Mädchen', 'girl', 'Das Mädchen spielt im Park.', 'The girl is playing in the park.', 'Alltag', tipChen],
  ['die', 'Freiheit', 'die Freiheiten', 'freedom', 'Freiheit ist wichtig.', 'Freedom is important.', 'Alltag', tipHeit, 'A2'],
  // Adjektive & Adverbien (no article)
  ['none', 'schnell', '', 'fast', 'Der Zug fährt sehr schnell.', 'The train goes very fast.', 'Adjektive & Adverbien', tipNone],
  ['none', 'müde', '', 'tired', 'Ich bin heute sehr müde.', 'I am very tired today.', 'Adjektive & Adverbien', tipNone],
  ['none', 'schön', '', 'beautiful', 'Berlin ist im Sommer schön.', 'Berlin is beautiful in summer.', 'Adjektive & Adverbien', tipNone],
  ['none', 'heute', '', 'today', 'Heute habe ich keine Zeit.', "I don't have time today.", 'Adjektive & Adverbien', tipNone],
  ['none', 'gern', '', 'gladly / like to', 'Ich trinke gern Tee.', 'I like drinking tea.', 'Adjektive & Adverbien', tipNone],
  ['none', 'oft', '', 'often', 'Wir gehen oft ins Kino.', 'We often go to the cinema.', 'Adjektive & Adverbien', tipNone],
];

export function seedWords(): Word[] {
  return entries.map(([article, german, plural, english, example, exampleTranslation, topic, tip, level], order) => ({
    id: `${article}-${german}`,
    german,
    article,
    plural,
    english,
    example,
    exampleTranslation,
    topic,
    level: level ?? 'A1',
    tip,
    order,
    queued: false,
    stage: 0,
    stability: 0,
    reviewCount: 0,
    lapses: 0,
    reviewDates: [],
    reviewStabilities: [],
  }));
}
