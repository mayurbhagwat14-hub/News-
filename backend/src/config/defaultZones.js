// Default zones covering all of India (mainland + Andaman & Nicobar + Lakshadweep).
// Used by `npm run seed:zones` and added automatically when the zones list is empty.
const pts = (list) => list.map(([latitude, longitude]) => ({ latitude, longitude }));

// Approximate outlines ([lat, lng]), drawn slightly generously so border towns fall inside.
// Max 50 points each, so admins can still edit them in Zone Setup.
const ZONES = [
  {
    name: "India",
    serviceLocation: "All India (mainland)",
    coordinates: pts([
      [23.6, 68.0], [24.7, 68.7], [24.3, 71.1], [25.6, 70.3], [27.0, 69.9],
      [28.1, 71.8], [29.9, 73.2], [31.0, 74.4], [31.6, 74.6], [32.5, 74.6], [34.5, 73.3],
      [36.9, 75.3], [35.7, 77.8], [35.6, 80.4], [33.0, 79.6], [31.0, 79.2],
      [30.3, 81.1], [28.8, 80.0], [27.4, 83.3], [26.4, 86.0], [26.3, 88.1],
      [28.2, 88.8], [26.9, 89.0], [26.8, 92.0], [27.9, 91.6], [29.5, 96.2],
      [28.2, 97.5], [27.1, 97.2], [25.9, 95.3], [24.0, 94.3], [22.9, 93.5],
      [21.8, 92.7], [23.0, 91.3], [24.3, 91.2], [25.1, 92.4], [25.1, 90.0],
      [25.6, 89.8], [24.4, 88.0], [21.6, 89.2], [21.4, 87.0], [19.0, 84.9],
      [16.9, 82.5], [15.6, 80.4], [13.3, 80.5], [10.3, 79.9], [7.9, 77.5],
      [9.0, 76.3], [15.5, 73.6], [20.5, 72.7], [20.7, 70.7],
    ]),
  },
  {
    name: "Andaman & Nicobar",
    serviceLocation: "Andaman & Nicobar Islands",
    coordinates: pts([[13.8, 92.1], [13.8, 94.1], [6.6, 94.1], [6.6, 92.6]]),
  },
  {
    name: "Lakshadweep",
    serviceLocation: "Lakshadweep Islands",
    coordinates: pts([[12.5, 71.6], [12.5, 74.0], [8.1, 74.0], [8.1, 71.6]]),
  },
];

module.exports = { ZONES };
