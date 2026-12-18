// City data for CHEONGDAM: pro skincare clinics and devices around the round glass KOLLAB ACADEMY.
// Every shop and product below is SAMPLE data until real vendors are signed.

export const CITY = {
  id: 'cheongdam',
  name: 'CHEONGDAM',
  nameKo: '청담',
  villages: [
    { id: 'seongsu', name: 'SEONGSU', note: 'Flower boutiques by the river', open: true },
    { id: 'hongdae', name: 'HONGDAE', note: 'Busking stage on the hill', open: true },
    { id: 'euljiro', name: 'EULJIRO', note: 'Print shops under the old railway', open: true },
    { id: 'jeju', name: 'JEJU', note: 'Island village by the sea', open: true },
    { id: 'bukchon', name: 'BUKCHON', note: 'Hanok lanes and stays' },
    { id: 'mangwon', name: 'MANGWON', note: 'Long market alley' },
    { id: 'hannam', name: 'HANNAM', note: 'Galleries and scent' },
  ],
  shops: [
    { id: 'academy', name: 'KOLLAB ACADEMY', cat: 'Classes with skin experts', slot: 0,
      items: [['Skin Class Ticket', '$35', '#DC1F26'], ['Starter Kit', '$48', '#ffffff'], ['Certificate Course', '$120', '#0A0A0A']] },
    { id: 'derma', name: 'DERMA', cat: 'Dermatologist-made skincare', slot: 1,
      items: [['Barrier Cream', '$38', '#ffffff'], ['Calming Toner', '$26', '#cfe6ee'], ['Spot Patch', '$12', '#f4f4f4']] },
    { id: 'device', name: 'DEVICE', cat: 'Home beauty devices', slot: 2,
      items: [['LED Mask', '$189', '#ffffff'], ['Micro Roller', '$42', '#D3D3D3'], ['Facial Wand', '$95', '#0A0A0A']] },
    { id: 'proskin', name: 'PRO SKIN', cat: 'Clinic-grade treatments', slot: 3,
      items: [['Peel Pads', '$32', '#ffffff'], ['Ampoule Set', '$58', '#e9eef2'], ['Sheet Masks 10', '$25', '#d6e7f0']] },
    { id: 'esthetic', name: 'ESTHETIC', cat: 'Spa and facial care', slot: 4,
      items: [['Facial Booking', '$80', '#ffffff'], ['Massage Oil', '$29', '#e3c27a'], ['Gua Sha', '$22', '#9fd3c7']] },
    { id: 'serum', name: 'SERUM', cat: 'Serums and ampoules', slot: 5,
      items: [['Vitamin C Serum', '$36', '#f3cf63'], ['Retinol Serum', '$44', '#ffffff'], ['Peptide Ampoule', '$52', '#cfe6ee']] },
    { id: 'lab', name: 'LAB', cat: 'Skin test and custom formulas', slot: 6,
      items: [['Skin Test', '$20', '#ffffff'], ['Custom Cream', '$65', '#e9eef2'], ['Travel Kit', '$18', '#0A0A0A']] },
  ],
};
