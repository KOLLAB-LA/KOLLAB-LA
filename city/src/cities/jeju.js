// City data for JEJU: an island village by the sea with a lighthouse, basalt walls and tangerine trees.
// Every shop and product below is SAMPLE data until real vendors are signed.

export const CITY = {
  id: 'jeju',
  name: 'JEJU',
  nameKo: '제주',
  villages: [
    { id: 'seongsu', name: 'SEONGSU', note: 'Flower boutiques by the river', open: true },
    { id: 'hongdae', name: 'HONGDAE', note: 'Busking stage on the hill', open: true },
    { id: 'euljiro', name: 'EULJIRO', note: 'Print shops under the old railway', open: true },
    { id: 'cheongdam', name: 'CHEONGDAM', note: 'Pro skincare and KOLLAB Academy', open: true },
    { id: 'bukchon', name: 'BUKCHON', note: 'Hanok lanes and stays' },
    { id: 'mangwon', name: 'MANGWON', note: 'Long market alley' },
    { id: 'hannam', name: 'HANNAM', note: 'Galleries and scent' },
  ],
  // kind: tile | dark | tea | basalt | glass (house shape)
  shops: [
    { id: 'yoga', name: 'YOGA', cat: 'Seaside yoga and wellness', slot: 0, kind: 'dark', awning: '#2f6f5e',
      items: [['Yoga Mat', '$48', '#9fd3c7'], ['Class Pass', '$25', '#ffffff'], ['Water Bottle', '$18', '#0A0A0A']] },
    { id: 'camellia', name: 'CAMELLIA', cat: 'Camellia oil skincare', slot: 1, kind: 'tile', awning: '#DC1F26',
      items: [['Camellia Oil', '$32', '#e8c25a'], ['Hand Cream', '$14', '#f4f4f4'], ['Lip Balm', '$9', '#DC1F26']] },
    { id: 'greentea', name: 'GREEN TEA', cat: 'Jeju green tea care', slot: 2, kind: 'tea', awning: '#4f8a45',
      items: [['Green Tea Serum', '$29', '#7fb069'], ['Tea Cleanser', '$19', '#ffffff'], ['Loose Leaf Tea', '$15', '#4f8a45']] },
    { id: 'volcanic', name: 'VOLCANIC', cat: 'Volcanic clay masks', slot: 3, kind: 'basalt', awning: '#1d1d1f',
      items: [['Clay Mask', '$24', '#3a3b3e'], ['Pore Scrub', '$18', '#6b6e73'], ['Mask Brush', '$7', '#ffffff']] },
    { id: 'suncare', name: 'SUNCARE', cat: 'Sunscreens and after-sun', slot: 4, kind: 'tile', awning: '#f3c623',
      items: [['Sun Cream SPF50', '$22', '#ffffff'], ['Sun Stick', '$16', '#f3c623'], ['After-sun Gel', '$14', '#9fd3c7']] },
    { id: 'spa', name: 'SPA', cat: 'Greenhouse spa', slot: 5, kind: 'glass', awning: '#2f6f5e',
      items: [['Spa Booking', '$90', '#ffffff'], ['Bath Salt', '$16', '#cfe6ee'], ['Robe', '$45', '#f4f4f4']] },
  ],
};
