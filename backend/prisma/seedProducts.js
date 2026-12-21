require('dotenv').config();
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const CATALOG = {
  Electronics: [
    ['Mechanical Wireless Keyboard', 'Hot-swappable tactile switches with RGB backlight and USB-C.', 499900, 18],
    ['Noise Cancelling Headphones', 'Over-ear ANC headphones with 40-hour battery life.', 899900, 12],
    ['4K USB-C Hub Adapter', '7-in-1 aluminum hub with HDMI, SD card, and 100W PD.', 249900, 30],
    ['Ergonomic Vertical Mouse', 'Wireless rechargeable mouse designed for wrist comfort.', 199900, 25],
    ['Portable Bluetooth Speaker', 'Waterproof IPX7 compact speaker with deep bass.', 349900, 22],
    ['Smart Desk Lamp Pro', 'LED lamp with stepless dimming and wireless phone charger.', 279900, 15],
    ['1080p Autofocus Webcam', 'Dual-mic HD webcam for crisp video calls and streaming.', 329900, 20],
    ['Fast GaN 65W Charger', 'Compact 3-port USB-C GaN wall charger for laptop and phone.', 229900, 35],
    ['Aluminum Laptop Stand', 'Foldable height-adjustable stand for 11-17 inch laptops.', 149900, 40],
    ['True Wireless Earbuds', 'Low-latency Bluetooth 5.3 earbuds with charging case.', 299900, 28],
    ['Smart Fitness Band', 'AMOLED tracker with heart rate, SpO2, and 14-day battery.', 249900, 19],
    ['USB Condenser Microphone', 'Plug-and-play studio mic with pop filter and tripod.', 399900, 14],
    ['1TB Portable NVMe SSD', 'Pocket-sized 1050MB/s external solid state drive.', 749900, 9],
    ['Mini Projector HD', 'Portable home cinema projector with Wi-Fi screen cast.', 1199900, 7],
    ['Mechanical Numpad', 'Wireless programmable numeric keypad for creators.', 189900, 16],
    ['Smart Wi-Fi Plug (2-Pack)', 'Voice-controlled smart plugs with energy monitoring.', 129900, 45],
  ],
  Home: [
    ['Ceramic Pour-Over Coffee Set', 'Handcrafted stoneware dripper and carafe for morning brews.', 249900, 20],
    ['Linen Throw Blanket', 'Breathable stonewashed pure linen throw for sofa or bed.', 329900, 14],
    ['Bamboo Desk Organizer', 'Multi-compartment eco-friendly desk caddy with drawer.', 159900, 26],
    ['Soy Wax Scented Candle', 'Hand-poured cedarwood and vanilla aromatherapy candle.', 89900, 50],
    ['Matte Black French Press', 'Double-wall insulated stainless steel coffee press 800ml.', 219900, 18],
    ['Terracotta Planter Trio', 'Set of 3 minimalist indoor pots with drainage trays.', 139900, 30],
    ['Cotton Waffle Bath Towels', 'Ultra-soft quick-dry waffle weave towel set of 2.', 179900, 24],
    ['Glass Storage Jars (Set of 4)', 'Airtight borosilicate kitchen canisters with bamboo lids.', 169900, 32],
    ['Essential Oil Diffuser', 'Ultrasonic cool mist ceramic diffuser with ambient light.', 199900, 17],
    ['Acacia Wood Serving Board', 'Hand-finished charcuterie and cheese serving platter.', 149900, 22],
    ['Minimalist Wall Clock', 'Silent sweep non-ticking 12-inch Scandinavian wall clock.', 189900, 15],
    ['Cast Iron Skillet 10-Inch', 'Pre-seasoned heavy-duty skillet for stovetop and oven.', 269900, 11],
    ['Velvet Cushion Covers (Set of 2)', 'Soft textured throw pillow covers 16x16 inches.', 99900, 38],
    ['Copper Water Bottle 1L', 'Leak-proof hammered pure copper Ayurvedic bottle.', 119900, 29],
    ['Foldable Laundry Hamper', 'Breathable canvas laundry basket with sturdy handles.', 129900, 21],
    ['Matcha Whisk & Bowl Set', 'Traditional ceramic chawan bowl with bamboo whisk.', 239900, 13],
  ],
  Fashion: [
    ['Oversized Heavyweight Tee', '100% combed organic cotton 240GSM boxy t-shirt.', 99900, 40],
    ['Relaxed Linen Shirt', 'Breathable summer button-down in earthy sand tone.', 199900, 22],
    ['Classic Indigo Denim Jacket', 'Structured mid-weight denim jacket with brass buttons.', 349900, 15],
    ['Slim Tapered Chinos', 'Stretch cotton twill chinos for office and weekend.', 219900, 28],
    ['Merino Wool Crewneck', 'Lightweight fine-knit sweater for effortless layering.', 329900, 12],
    ['Fleece Zip Hoodie', 'Brushed interior cozy everyday zip-up sweatshirt.', 249900, 25],
    ['Pleated Midi Skirt', 'Flowy high-waisted pleated skirt in terracotta.', 189900, 18],
    ['Cotton Poplin Kurta', 'Tailored mandarin-collar casual cotton kurta.', 169900, 30],
    ['Cargo Utility Joggers', 'Relaxed-fit ripstop joggers with 6 functional pockets.', 209900, 24],
    ['Classic Polo Shirt', 'Breathable pique knit polo with ribbed collar.', 129900, 35],
    ['Quilted Puffer Vest', 'Lightweight water-resistant sleeveless winter vest.', 279900, 14],
    ['Organic Cotton Sweatpants', 'Soft loopback French terry lounge pants.', 159900, 32],
    ['Striped Breton Longsleeve', 'Classic nautical striped heavyweight cotton tee.', 139900, 20],
    ['Tailored Blazer Coat', 'Unstructured smart-casual blazer for versatile styling.', 499900, 9],
    ['Summer Resort Shorts', 'Drawstring linen-blend shorts with side pockets.', 119900, 27],
    ['Handloom Cotton Scarf', 'Soft breathable woven stole with fringed edges.', 89900, 34],
  ],
  Accessories: [
    ['Full-Grain Leather Wallet', 'Slim RFID-blocking bifold wallet with 6 card slots.', 149900, 30],
    ['Canvas Roll-Top Backpack', 'Water-resistant 22L commuter pack with 16-inch laptop sleeve.', 349900, 16],
    ['Polarized Aviator Sunglasses', 'UV400 metal frame sunglasses with hard case.', 179900, 25],
    ['Minimalist Quartz Watch', '40mm brushed steel case with Italian leather strap.', 449900, 11],
    ['Braided Leather Belt', 'Hand-woven genuine leather belt with matte buckle.', 129900, 28],
    ['Insulated Steel Flask 750ml', 'Double-wall vacuum bottle keeps drinks cold for 24h.', 119900, 40],
    ['Cotton Baseball Cap', 'Washed twill 6-panel dad cap with adjustable strap.', 69900, 45],
    ['Crossbody Sling Bag', 'Compact everyday organizer bag with YKK zippers.', 189900, 22],
    ['Vegan Leather Laptop Sleeve', 'Padded 14-inch sleeve with magnetic closure.', 139900, 26],
    ['Stainless Steel Keychain', 'Minimalist carabiner key organizer with bottle opener.', 49900, 60],
    ['Ribbed Knit Beanie', 'Warm soft acrylic fisherman beanie for cold days.', 59900, 38],
    ['Travel Toiletry Pouch', 'Waterproof hanging dopp kit with mesh pockets.', 129900, 24],
    ['Blue Light Blocking Glasses', 'Lightweight acetate frame for long screen sessions.', 159900, 30],
    ['Weekender Duffel Bag', 'Spacious cabin-sized canvas travel bag with shoe pocket.', 399900, 12],
    ['Magnetic Phone Card Holder', 'Slim snap-on wallet for up to 3 everyday cards.', 79900, 35],
    ['Foldable Tote Bag', 'Heavyweight organic canvas shopper tote.', 59900, 50],
  ],
  Books: [
    ['Clean Architecture Guide', 'Practical software design principles for scalable systems.', 69900, 30],
    ['Atomic Habits Paperback', 'Proven framework for building good habits every day.', 49900, 45],
    ['The Design of Everyday Things', 'Essential guide to human-centered product design.', 59900, 25],
    ['Deep Work Hardcover', 'Rules for focused success in a distracted world.', 54900, 28],
    ['Pragmatic Programmer 20th Ed', 'Timeless craft of modern software engineering.', 79900, 20],
    ['Zero to One', 'Notes on startups and how to build the future.', 44900, 35],
    ['System Design Interview Vol 1', 'An insider guide to distributed systems interviews.', 89900, 22],
    ['The Psychology of Money', 'Timeless lessons on wealth, greed, and happiness.', 39900, 50],
    ['Refactoring Improving Code', 'Techniques for improving existing codebases safely.', 99900, 15],
    ['Show Your Work!', '10 ways to share your creativity and get discovered.', 34900, 40],
    ['Eloquent JavaScript 4th Ed', 'Modern introduction to programming and JS.', 74900, 18],
    ['Hooked: Habit-Forming Products', 'How companies build products users love daily.', 49900, 26],
    ['Make Time', 'How to focus on what matters every day.', 44900, 32],
    ['Designing Data-Intensive Apps', 'Big ideas behind reliable, scalable, maintainable systems.', 129900, 14],
    ['The Alchemist Collector Ed', 'Classic fable about following your personal legend.', 39900, 42],
    ['Steal Like an Artist', '10 things nobody told you about being creative.', 34900, 38],
  ],
};

function toSlug(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

// Product-specific image source. Keep this on a normal image endpoint rather
// than an AI generation endpoint so the storefront never shows a quota poster.
function imageUrlFor(name, category) {
  const key = name.toLowerCase();
  const images = [
    [/keyboard|numpad/, 'photo-1587829741301-dc798b83add3'],
    [/headphone|earbud/, 'photo-1505740420928-5e560c06d30e'],
    [/mouse/, 'photo-1527814050087-3793815479db'],
    [/lamp/, 'photo-1507473885765-e6ed057f782c'],
    [/laptop|computer|webcam|microphone|ssd|projector/, 'photo-1496181133206-80ce9b88a853'],
    [/charger|hub|plug|adapter/, 'photo-1583863788434-e58a36330cf0'],
    [/speaker/, 'photo-1608043152269-423dbba4e7e1'],
    [/coffee|french press|matcha/, 'photo-1495474472287-4d71bcdd2085'],
    [/blanket|towel|cushion|shirt|tee|jacket|chinos|wool|hoodie|skirt|kurta|jogger|polo|vest|sweatpant|breton|blazer|shorts|scarf/, 'photo-1445205170230-053b83016050'],
    [/wallet|backpack|bag|sleeve|tote|pouch|belt|cap|beanie|sunglass|watch|flask|keychain|glasses/, 'photo-1553062407-98eeb64c6a62'],
    [/book|architecture|habits|design|work|programmer|zero to one|system|psychology|refactoring|show your|javascript|hooked|make time|data-intensive|alchemist|artist/, 'photo-1544947950-fa07a98d237f'],
    [/planter|jar|diffuser|board|clock|skillet|bottle|hamper|candle|organizer/, 'photo-1618220179428-22790b461013'],
  ];
  const match = images.find(([pattern]) => pattern.test(key));
  const photoId = match ? match[1] : 'photo-1494438639946-1ebd1d20bf85';
  return `https://images.unsplash.com/${photoId}?auto=format&fit=crop&w=600&h=450&q=85`;
}

async function main() {
  const existingProducts = await prisma.product.findMany({
    select: { name: true },
  });
  const existingNames = new Set(existingProducts.map((p) => p.name.toLowerCase()));

  const toCreate = [];
  for (const [category, items] of Object.entries(CATALOG)) {
    for (const [name, description, price, stock] of items) {
      if (existingNames.has(name.toLowerCase())) continue;
      const slug = toSlug(name);
      const imageUrl = imageUrlFor(name, category);
      toCreate.push({
        name,
        description,
        price,
        stock,
        category,
        imageUrl,
        isActive: true,
      });
    }
  }

  // Repair existing catalog rows too, but preserve any image that was manually
  // uploaded through Admin Studio.
  for (const [category, items] of Object.entries(CATALOG)) {
    for (const [name] of items) {
      await prisma.product.updateMany({
        where: {
          name: { equals: name, mode: 'insensitive' },
          OR: [
            { imageUrl: null },
            { imageUrl: { contains: 'picsum.photos' } },
            { imageUrl: { contains: 'image.pollinations.ai' } },
            { imageUrl: { contains: 'loremflickr.com' } },
          ],
        },
        data: { imageUrl: imageUrlFor(name, category) },
      });
    }
  }

  if (toCreate.length === 0) {
    console.log('Catalog already exists; repaired random/missing product images.');
    return;
  }

  const result = await prisma.product.createMany({
    data: toCreate,
  });

  console.log(`Seeded ${result.count} products across ${Object.keys(CATALOG).length} categories.`);
}

main()
  .catch((err) => {
    console.error('Product seed error:', err.message);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
