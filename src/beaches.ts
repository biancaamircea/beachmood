export interface Beach {
  id: string;
  name: string;
  locality: string;
  latitude: number;
  longitude: number;
  beachType: string;
  description: string;
  tags: string[];
}
export const options = [
  "Amenajată",
  "Parțial amenajată",
  "Sălbatică",
  "Cu muzică",
  "Fără muzică",
  "Bar",
  "Restaurant",
  "Șezlonguri",
  "Umbrele",
  "Dușuri",
  "Toalete",
  "Salvamar",
  "Sporturi",
];
export const demo: Beach[] = [
  [
    "Mamaia",
    "Mamaia",
    44.239,
    28.624,
    0,
    "O zi cu muzică și sporturi pe apă.",
    [3, 5, 6, 7, 8, 9, 10, 11, 12],
  ],
  [
    "Modern",
    "Constanța",
    44.178,
    28.658,
    0,
    "Plajă urbană aproape de centrul vechi.",
    [4, 5, 7, 8, 10, 11],
  ],
  [
    "Belona",
    "Eforie Nord",
    44.059,
    28.642,
    0,
    "O pauză la mare între lac și faleză.",
    [3, 5, 6, 7, 8, 9, 10, 11],
  ],
  [
    "Tuzla",
    "Tuzla",
    43.987,
    28.666,
    2,
    "O porțiune de coastă pentru cei care caută liniște.",
    [4],
  ],
  [
    "Plaja centrală",
    "Costinești",
    43.951,
    28.639,
    0,
    "Muzică și activități în zona Obeliscului.",
    [3, 5, 7, 8, 11, 12],
  ],
  [
    "Vama Veche",
    "Vama Veche",
    43.754,
    28.575,
    1,
    "Baruri pe nisip și muzică până seara.",
    [3, 5, 6, 10],
  ],
].map((row, index) => {
  const [name, locality, latitude, longitude, type, description, ids] = row as [
    string,
    string,
    number,
    number,
    number,
    string,
    number[],
  ];
  return {
    id: String(index + 1),
    name,
    locality,
    latitude,
    longitude,
    beachType: options[type],
    description,
    tags: ids.map((i) => options[i]),
  };
});
const normalize = (s: string) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
export function matches(b: Beach, q: string, filters: string[]) {
  return (
    normalize(b.name + " " + b.locality).includes(normalize(q)) &&
    filters.every((f) => b.beachType === f || b.tags.includes(f))
  );
}
