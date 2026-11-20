// Every word and number the story skeleton shows. Replace this file whole with your subject's, keeping the shape.
export const CONTENT = {
  hook: { number: "20°C", line: "That is how much cooler a shaded street can be than one in full sun, on the same afternoon." },
  beats: [
    { title: "The street soaks up the sun", text: "Dark asphalt absorbs most of the light that hits it and gives it back as heat, long after sunset.", value: 0.95, label: "sunlit asphalt" },
    { title: "One tree changes the ground", text: "A single canopy blocks most of that light before it lands. The pavement under it stays close to the air temperature.", value: 0.55, label: "under one tree" },
    { title: "Leaves sweat", text: "Trees pull water from the soil and let it evaporate from their leaves, which carries heat away like sweat from skin.", value: 0.4, label: "with evaporation" },
    { title: "A canopy adds up", text: "Street after street of shade lowers the air temperature of a whole neighbourhood, not just the pavement.", value: 0.3, label: "a full canopy" },
  ],
  ending: { line: "Shade is infrastructure.", note: "The coolest streets in a hot city are the ones with the oldest trees." },
};
