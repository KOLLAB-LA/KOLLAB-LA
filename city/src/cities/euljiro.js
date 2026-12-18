// City data for EULJIRO: old print shops and small makers under a brick railway viaduct.
// Every shop and product below is SAMPLE data until real vendors are signed.

export const CITY = {
  id: 'euljiro',
  name: 'EULJIRO',
  nameKo: '을지로',
  villages: [
    { id: 'seongsu', name: 'SEONGSU', note: 'Flower boutiques by the river', open: true },
    { id: 'hongdae', name: 'HONGDAE', note: 'Busking stage on the hill', open: true },
    { id: 'cheongdam', name: 'CHEONGDAM', note: 'Pro skincare and KOLLAB Academy', open: true },
    { id: 'jeju', name: 'JEJU', note: 'Island village by the sea', open: true },
    { id: 'bukchon', name: 'BUKCHON', note: 'Hanok lanes and stays' },
    { id: 'mangwon', name: 'MANGWON', note: 'Long market alley' },
    { id: 'hannam', name: 'HANNAM', note: 'Galleries and scent' },
  ],
  // style: wall look (see hongdae/buildings.js WALLS); roof: flat | gable-dark | gable-tile; awning: stripe colour
  shops: [
    { id: 'press', name: 'KOLLAB PRESS', cat: 'Zines, posters and print drops', slot: 0, press: true,
      items: [['Risograph Poster', '$24', '#DC1F26'], ['KOLLAB Zine', '$12', '#0A0A0A'], ['Sticker Sheet', '$6', '#ffffff']] },
    { id: 'limited', name: 'LIMITED', cat: 'Limited drops', style: 'teal', roof: 'flat', floors: 2, slot: 1, sign: 'warm', awning: '#2f6f5e',
      items: [['Drop Box', '$45', '#2f6f5e'], ['Collector Pin', '$9', '#D3D3D3'], ['Mini Set', '$28', '#f7a8c0']] },
    { id: 'goods', name: 'GOODS', cat: 'Everyday goods', style: 'rose', roof: 'flat', floors: 2, slot: 2, sign: 'warm', awning: '#c2465c',
      items: [['Tote Bag', '$18', '#ffffff'], ['Mug', '$14', '#DC1F26'], ['Notebook', '$8', '#0A0A0A']] },
    { id: 'candle', name: 'CANDLE', cat: 'Hand-poured candles', style: 'redbrick', roof: 'gable-tile', floors: 2, slot: 3, sign: 'warm', awning: '#8a5a3c',
      items: [['Soy Candle', '$22', '#f3e3c8'], ['Wick Trimmer', '$12', '#D3D3D3'], ['Matches', '$5', '#0A0A0A']] },
    { id: 'print', name: 'PRINT', cat: 'Custom prints', style: 'cream', roof: 'flat', floors: 2, slot: 4, sign: 'warm', awning: '#2f6f8a', roller: true,
      items: [['Name Print', '$16', '#2f6f8a'], ['Postcards 5-pack', '$7', '#ffd34d'], ['Frame', '$20', '#0A0A0A']] },
    { id: 'books', name: 'BOOKS', cat: 'Indie books', style: 'stone', roof: 'gable-dark', floors: 2, slot: 5, sign: 'warm', awning: '#7a5a3a',
      items: [['Photo Book', '$32', '#0A0A0A'], ['Bookmark', '$4', '#DC1F26'], ['Reading Light', '$19', '#ffffff']] },
    { id: 'bakery', name: 'BAKERY', cat: 'Bread and pastries', style: 'ochre', roof: 'flat', floors: 2, slot: 5 + 1, sign: 'warm', awning: '#2f6f5e',
      items: [['Salt Bread', '$4', '#e3b26b'], ['Egg Tart', '$3', '#f3cf63'], ['Coffee', '$5', '#6b4a33']] },
    { id: 'vintage', name: 'VINTAGE', cat: 'Second-hand clothes', style: 'redbrick', roof: 'gable-dark', floors: 2, slot: 7, sign: 'warm', awning: '#2f6f5e',
      items: [['Denim Jacket', '$55', '#3d5a80'], ['Scarf', '$15', '#DC1F26'], ['Cap', '$18', '#0A0A0A']] },
    { id: 'craft', name: 'CRAFT', cat: 'Workshops and kits', style: 'stone', roof: 'flat', floors: 3, slot: 8, sign: 'warm', awning: '#2f6f8a',
      items: [['Leather Kit', '$29', '#8a5a3c'], ['Class Ticket', '$35', '#ffffff'], ['Thread Set', '$9', '#c2465c']] },
    { id: 'noodles', name: 'NOODLES', cat: 'Noodles and snacks', style: 'redbrick', roof: 'gable-tile', floors: 2, slot: 9, sign: 'warm', awning: '#c2465c',
      items: [['Cold Noodles', '$11', '#d9c39a'], ['Dumplings', '$8', '#f3e3c8'], ['Soda', '$3', '#DC1F26']] },
    { id: 'flower', name: 'FLOWER', cat: 'Bouquets', style: 'concrete3', roof: 'flat', floors: 1, slot: 10, sign: 'warm', awning: '#c2465c',
      items: [['Small Bouquet', '$25', '#f7a8c0'], ['Dried Flowers', '$18', '#e8c25a'], ['Vase', '$22', '#ffffff']] },
    { id: 'studio', name: 'STUDIO', cat: 'Photo booth and film', style: 'stone', roof: 'flat', floors: 2, slot: 11, sign: 'warm', awning: '#1d1d1f', camera: true,
      items: [['Photo Booth', '$10', '#0A0A0A'], ['Film Roll', '$14', '#ffd34d'], ['Frame Set', '$12', '#ffffff']] },
  ],
};
