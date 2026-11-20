// Every word and number the explainer skeleton shows. Replace this file whole with your subject's, keeping the shape.
export const CONTENT = {
  title: "How a heat pump moves heat",
  intro: "It doesn't make heat. It carries heat from the cold air outside to the warm room inside, round one loop of fluid.",
  stages: [
    { name: "Evaporate", text: "Cold fluid passes through the outdoor coil. Even winter air is warmer, so the fluid boils and soaks up heat.", temp: -8 },
    { name: "Compress", text: "The compressor squeezes the gas. Squeezing packs the heat closer together and the gas gets hot.", temp: 70 },
    { name: "Condense", text: "The hot gas runs through the indoor coil, gives its heat to the room and turns back into liquid.", temp: 35 },
    { name: "Expand", text: "A valve lets the pressure drop. The liquid becomes very cold again, ready to pick up more heat outside.", temp: -12 },
  ],
  readout: { label: "Fluid temperature", unit: "°C" },
};
