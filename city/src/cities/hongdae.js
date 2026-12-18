// City data for HONGDAE, the second KOLLAB City village: music, busking and street style on a hill.
// Every shop and product below is SAMPLE data until real vendors are signed.

export const CITY = {
  id: 'hongdae',
  name: 'HONGDAE',
  nameKo: '홍대',
  villages: [
    { id: 'seongsu', name: 'SEONGSU', note: 'Flower boutiques by the river', open: true },
    { id: 'euljiro', name: 'EULJIRO', note: 'Print shops under the old railway', open: true },
    { id: 'cheongdam', name: 'CHEONGDAM', note: 'Pro skincare and KOLLAB Academy', open: true },
    { id: 'jeju', name: 'JEJU', note: 'Island village by the sea', open: true },
    { id: 'bukchon', name: 'BUKCHON', note: 'Hanok lanes and stays' },
    { id: 'mangwon', name: 'MANGWON', note: 'Long market alley' },
    { id: 'hannam', name: 'HANNAM', note: 'Galleries and scent' },
  ],
  // style: wall look; roof: flat | gable-dark | gable-tile; neon: sign colour
  shops: [
    { id: 'liveclub', name: 'LIVE CLUB', cat: 'Gig tickets and band merch', style: 'concrete', roof: 'gable-dark', neon: '#ff3d7f', floors: 2, slot: 0,
      items: [['Gig Ticket', '$25', '#ff3d7f'], ['Band Tee', '$30', '#0A0A0A'], ['Light Stick', '$18', '#ffffff']] },
    { id: 'vinyl', name: 'VINYL', cat: 'Records and turntables', style: 'cream', roof: 'flat', neon: '#ff5a5a', floors: 2, slot: 1,
      items: [['K-indie LP', '$32', '#DC1F26'], ['Slipmat', '$12', '#0A0A0A'], ['Record Tote', '$16', '#d3d3d3']] },
    { id: 'karaoke', name: 'KARAOKE', cat: 'Singing rooms', style: 'brick', roof: 'flat', neon: '#3ee0ff', floors: 3, slot: 2,
      items: [['1 Hour Room', '$15', '#3ee0ff'], ['Mic Keyring', '$8', '#d3d3d3'], ['Snack Set', '$9', '#f7c948']] },
    { id: 'makeupwear', name: 'MAKEUPWEAR', cat: 'Stage makeup', style: 'pink', roof: 'flat', neon: '#ff6ad5', floors: 2, slot: 3,
      items: [['Glitter Palette', '$26', '#ff6ad5'], ['Setting Spray', '$19', '#ffffff'], ['Lash Kit', '$14', '#0A0A0A']] },
    { id: 'streetwear', name: 'STREETWEAR', cat: 'Clothes and caps', style: 'pink2', roof: 'flat', neon: '#4fe3c1', floors: 2, slot: 4,
      items: [['Hoodie', '$48', '#0A0A0A'], ['Bucket Hat', '$22', '#DC1F26'], ['Socks 3-pack', '$12', '#ffffff']] },
    { id: 'records', name: 'RECORDS', cat: 'Albums and photocards', style: 'yellow', roof: 'gable-tile', neon: '#ffd34d', floors: 2, slot: 5,
      items: [['Album', '$22', '#ffd34d'], ['Photocard Pack', '$6', '#f7a8c0'], ['Poster', '$10', '#ffffff']] },
    { id: 'nail', name: 'MAKEUP NAIL', cat: 'Nails and press-ons', style: 'concrete2', roof: 'flat', neon: '#c86bff', floors: 2, slot: 6,
      items: [['Press-on Set', '$16', '#c86bff'], ['Nail Gems', '$9', '#ffffff'], ['Cuticle Oil', '$11', '#f7c6d4']] },
    { id: 'coffee', name: 'COFFEE', cat: 'Coffee and snacks', style: 'concrete3', roof: 'flat', neon: '#ffb347', floors: 2, slot: 7, wood: true,
      items: [['Iced Latte', '$6', '#c98a52'], ['Croffle', '$7', '#f3cf63'], ['Dalgona Kit', '$9', '#e8b46b']] },
    { id: 'guitar', name: 'GUITAR', cat: 'Guitars and lessons', style: 'terracotta', roof: 'flat', neon: '#ff5bd2', floors: 2, slot: 8,
      items: [['Ukulele', '$59', '#c98a52'], ['Picks Tin', '$7', '#DC1F26'], ['Strap', '$18', '#0A0A0A']] },
  ],
};
