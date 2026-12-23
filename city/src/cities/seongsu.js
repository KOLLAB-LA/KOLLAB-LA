// City data for SEONGSU, the first KOLLAB City village.
// Change names, colours, categories and sample products here; the scene reads everything from this file.
// De:MAF, RAUME and COSRX are brand shops you can walk into (src/shops3d); the others are SAMPLE shops until vendors are signed.

export const CITY = {
  id: 'seongsu',
  name: 'SEONGSU',
  nameKo: '성수',
  // Where other villages are; the ferry signpost lists these. None are open yet.
  villages: [
    { id: 'hongdae', name: 'HONGDAE', note: 'Busking stage on the hill', open: true },
    { id: 'euljiro', name: 'EULJIRO', note: 'Print shops under the old railway', open: true },
    { id: 'cheongdam', name: 'CHEONGDAM', note: 'Pro skincare and KOLLAB Academy', open: true },
    { id: 'jeju', name: 'JEJU', note: 'Island village by the sea', open: true },
    { id: 'bukchon', name: 'BUKCHON', note: 'Hanok lanes and stays' },
    { id: 'mangwon', name: 'MANGWON', note: 'Long market alley' },
    { id: 'hannam', name: 'HANNAM', note: 'Galleries and scent' },
  ],
  // 12 boutiques, one small building each. slot = position in the layout (see seongsu-scene.js).
  shops: [
    { id: 'demaf', name: 'De:MAF', cat: 'Serums, ampoules, cleansers', color: '#ffd84d', trim: '#fff4cf', floors: 2, slot: 0, items: [] },
    { id: 'makeup', name: 'MAKEUP', cat: 'Lips, cheeks, eyes', color: '#d9c8f0', trim: '#ffffff', floors: 2, slot: 1,
      items: [['Velvet Tint', '$18', '#DC1F26'], ['Blush Duo', '$24', '#f5a3b5'], ['Brow Pencil', '$12', '#6b4a3a']] },
    { id: 'raume', name: 'RAUME', cat: 'Cerafit Time skincare', color: '#f4d6ce', trim: '#9fb39c', floors: 2, slot: 2, items: [] },
    // The three Blue Peptide products Chloe picked. The KOLLAB store does not sell them online yet, so until it does the shop
    // shows these cards (names and prices from her screenshot, Dec 23) as "coming soon". Once they are published in
    // Shopify, worker/shop.js finds them and the real price and the bag button replace the cards by themselves.
    { id: 'cosrx', name: 'COSRX', cat: 'The Blue Peptide line', color: '#1c49f0', trim: '#ffffff', floors: 2, slot: 3, items: [],
      soon: [
        { model: 'cosrx-serum', handle: 'soon-serum', brand: 'COSRX', name: 'The Blue Peptide Bakuchiol Plump Glow Serum', short: 'Plump Glow Serum', price: 27, image: '/brands/cosrx-serum.jpg', soon: true },
        { model: 'cosrx-cream', handle: 'soon-cream', brand: 'COSRX', name: 'The Blue Peptide Bakuchiol Plump Bounce Cream', short: 'Plump Bounce Cream', price: 28, image: '/brands/cosrx-cream.jpg', soon: true },
        { model: 'cosrx-mist', handle: 'soon-mist', brand: 'COSRX', name: 'The Blue Peptide Bakuchiol Hydra Plump Boosting Mist', short: 'Hydra Plump Boosting Mist', price: 24, from: true, image: '/brands/cosrx-mist.jpg', soon: true },
      ] },
    { id: 'body', name: 'BODY', cat: 'Lotions, washes, scrubs', color: '#c9def4', trim: '#ffffff', floors: 1, slot: 4,
      items: [['Body Lotion', '$19', '#cfe1f5'], ['Salt Scrub', '$17', '#f1e7dc'], ['Hand Cream Trio', '$20', '#f6c9cf']] },
    { id: 'wellness', name: 'WELLNESS', cat: 'Teas, supplements, rituals', color: '#fbd3bd', trim: '#ffffff', floors: 2, slot: 5,
      items: [['Barley Tea', '$12', '#d9b37a'], ['Collagen Jelly', '$29', '#f6a7a0'], ['Sleep Patch', '$14', '#c8c2ec']] },
    { id: 'cafe', name: 'CAFE', cat: 'K-Food and drinks', color: '#ffffff', trim: '#DC1F26', floors: 2, slot: 6,
      items: [['Strawberry Latte', '$7', '#f5b5c4'], ['Honey Butter Chips', '$5', '#f3cf63'], ['Tteokbokki Kit', '$11', '#DC1F26']] },
    { id: 'popup', name: 'POP-UP', brand: 'hince', cat: 'This month\u2019s pop-up', color: '#f9d9e4', trim: '#DC1F26', floors: 1, slot: 7, popup: true,
      items: [['Pop-up Box', '$45', '#DC1F26'], ['Tote Bag', '$16', '#0A0A0A'], ['Sticker Pack', '$6', '#f9d9e4']] },
    { id: 'creator', name: 'CREATOR', cat: 'Creator picks', color: '#e2d6f5', trim: '#ffffff', floors: 2, slot: 8,
      items: [['Creator Kit', '$39', '#b9a3e6'], ['Ring Light Mini', '$25', '#f5f5f5'], ['Phone Stand', '$13', '#0A0A0A']] },
    { id: 'gifts', name: 'GIFTS', cat: 'Gift sets and wrapping', color: '#d4ecd3', trim: '#ffffff', floors: 1, slot: 9,
      items: [['Mini Gift Set', '$32', '#f6c9cf'], ['Bojagi Wrap', '$8', '#DC1F26'], ['Card Set', '$7', '#f7e3a8']] },
    { id: 'vendors', name: 'VENDORS', cat: 'New brands every week', color: '#fde5c8', trim: '#ffffff', floors: 2, slot: 10,
      items: [['New Brand Pick', '$20', '#f39fb0'], ['Sample Box', '$10', '#c9def4'], ['Weekly Drop', '$25', '#d9c8f0']] },
    { id: 'sound', name: 'SOUND', cat: 'Music room and K-pop', color: '#c8d8f2', trim: '#0A0A0A', floors: 1, slot: 11,
      items: [['Lightstick', '$45', '#f5f5f5'], ['Album Sampler', '$18', '#c8d8f2'], ['Earbud Case', '$12', '#f6c9cf']] },
  ],
};
