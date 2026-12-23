import poloField from "./polo-field.webp";
import fishingBoat from "./fishing-boat.webp";
import { CONTROLLED_TAXONOMY } from "../../../constants/taxonomy";

const entries = [
  ["beside-the-polo-field", "An afternoon beside the polo field", "Places", "Mina Ali", poloField,
    "The best spot to watch the match turned out to be beside the tea stall.",
    "I went looking for a seat and ended up holding two paper cups for a stranger. Each time the horses turned, he drew the next pass in the dust with his shoe. By the second half I could almost follow the game without asking."],
  ["the-net-maker", "Before the first net hits the water", "People & Data", "Leo Chen", fishingBoat,
    "A morning on the water starts with the quiet work of checking each knot.",
    "We pushed off while the shore was still in shadow. From my seat the net looked ready, but the fisher found three knots that needed tying again. Only then did we move into the light."],
  ["recipe-in-the-margin", "The recipe in the margin", "Food & Cuisine", "Sana Malik", null,
    "A pencilled note in an old cookbook brings Sunday lunch back to the table.",
    "The printed recipe called for two onions. My aunt had crossed that out and written four. I cooked her version slowly, until the onions caught at the edge of the pan and the kitchen smelled like her flat again."],
  ["last-stop", "One more stop on the old bus route", "History & Timeline", "Sam Reed", null,
    "Two neighbours remember a stop that disappeared from the timetable.",
    "There is a bench outside the old cinema where the bus used to turn. On Saturday I sat there with two former passengers. Between them they remembered the conductor, the fare and exactly which window never shut."],
  ["reading-the-river", "Reading the river at daybreak", "Places", "Ada Lin", fishingBoat,
    "From the bank, a familiar stretch of water looks different every morning.",
    "I used to walk past the landing without stopping. Today I watched a boat cross the pale reflection of the sky, and for a moment the ripples made it look as if the clouds were moving upstream."],
  ["words-at-home", "The words we keep at home", "Languages", "Iman Shah", null,
    "A family collects the everyday expressions that rarely make it into a dictionary.",
    "We began with the word my grandmother uses for the last bit of tea. Before long everyone at the table had an example. I left my phone recording while the cups were passed around again."],
  ["mending-day", "Saturday is mending day", "Culture & Traditions", "Rosa Vega", null,
    "At a neighbourhood repair table, a torn sleeve is reason enough to pull up a chair.",
    "I brought a blue shirt and no thread. The woman opposite me offered a yellow spool. By noon the sleeve had a line of bright stitches and I had promised to bring the biscuits next week."],
  ["bread-for-two", "Bread for the house next door", "Food & Cuisine", "Noor Aziz", null,
    "One extra loaf turns a weekly bake into a small neighbourhood ritual.",
    "My neighbour returned the empty bread tin with two pears inside. The following week I put a handwritten recipe under the lid. Now we leave the tin on the step and knock twice."],
];

export const previewBlogs = entries.map(([slug, title, category, author, image, summary, paragraph], index) => ({
  _id: "preview-" + slug,
  title, image, summary, category,
  topic: CONTROLLED_TAXONOMY.find(item => item.name === category)?.slug,
  author: { name: author },
  createdAt: new Date(Date.UTC(2025, 9, 18 - index)).toISOString(),
  content: "<p>" + summary + "</p><p>" + paragraph + "</p>",
  tags: [category]
}));
