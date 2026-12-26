// Which villages visitors can walk into. The first pop-up opens only Seongsu (Chloe, Dec 26 2026); the others show a short
// film with their label, so people want to come back. Used by the city (src/main.js, the ferry signpost) and by the server
// (coins and passport stamps are only for open villages).
//   open:  true = people can sail there. The village must exist in VILLAGES in src/main.js.
//   label: the words on the preview, the list and the ferry signpost, e.g. 'OPEN SOON' or 'OPENS IN MARCH'.
// KOLLAB can still walk through every village with ?review=1 in the address.
export const OPENINGS = {
  seongsu: { open: true },
  hongdae: { open: false, label: 'OPEN SOON' },
  euljiro: { open: false, label: 'OPEN SOON' },
  cheongdam: { open: false, label: 'OPEN SOON' },
  jeju: { open: false, label: 'OPEN SOON' },
};
export const isOpen = (id) => !!OPENINGS[id]?.open;
export const soonLabel = (id) => (OPENINGS[id] && !OPENINGS[id].open ? OPENINGS[id].label || 'OPEN SOON' : '');
