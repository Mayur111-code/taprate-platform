const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const env = require('../config/env');
const { connectDB, disconnectDB } = require('../config/db');
const {
  User,
  Business,
  Plan,
  Subscription,
  QrCode,
  Feedback,
  AnalyticsEvent,
  Service,
  SupportTicket,
  Notification,
} = require('../models');

const INITIAL_PLANS = [
  {
    name: 'Free',
    slug: 'free',
    description: 'Get your local business online with a digital profile and smart QR code.',
    priceMonthly: 0,
    priceAnnual: 0,
    trialDays: 0,
    isPopular: false,
    isEnabled: true,
    sortOrder: 1,
    features: [
      '1 digital business profile',
      '1 smart QR code',
      'Basic profile customization',
      'Customer feedback inbox',
      'Independent Google Review link',
      '7-day basic analytics',
    ],
    limits: {
      maxBusinesses: 1,
      maxQrCodes: 1,
      analyticsRetentionDays: 7,
      advancedCustomization: false,
      premiumCustomization: false,
      removeBranding: false,
      completeFeedbackTools: false,
      prioritySupport: false,
    },
  },
  {
    name: 'Starter',
    slug: 'starter',
    description: 'Built for growing clinics, cafes, and salons that want branded QR touchpoints.',
    priceMonthly: 199,
    priceAnnual: 1999,
    trialDays: 7,
    isPopular: true,
    isEnabled: true,
    sortOrder: 2,
    features: [
      '1 digital business profile',
      '3 smart QR codes (e.g., Desk, Counter, Waiting)',
      'Advanced brand & button customization',
      'Full feedback dashboard with status & notes',
      '30-day engagement analytics',
      'Remove TAPRATE platform branding',
    ],
    limits: {
      maxBusinesses: 1,
      maxQrCodes: 3,
      analyticsRetentionDays: 30,
      advancedCustomization: true,
      premiumCustomization: false,
      removeBranding: true,
      completeFeedbackTools: true,
      prioritySupport: false,
    },
  },
  {
    name: 'Growth',
    slug: 'growth',
    description: 'Full multi-location QR power, deep analytics, and priority support.',
    priceMonthly: 399,
    priceAnnual: 3999,
    trialDays: 14,
    isPopular: false,
    isEnabled: true,
    sortOrder: 3,
    features: [
      '1 digital business profile',
      'Unlimited QR codes (fair-use up to 100)',
      'Premium customization & theme variants',
      '90-day advanced analytics & exports',
      'Complete feedback tools & internal workflow',
      'Remove TAPRATE platform branding',
      'Priority support response',
    ],
    limits: {
      maxBusinesses: 1,
      maxQrCodes: -1,
      analyticsRetentionDays: 90,
      advancedCustomization: true,
      premiumCustomization: true,
      removeBranding: true,
      completeFeedbackTools: true,
      prioritySupport: true,
    },
  },
];

async function seedPlansAndAdmin({ quiet = false } = {}) {
  for (const planData of INITIAL_PLANS) {
    await Plan.findOneAndUpdate(
      { slug: planData.slug },
      { $setOnInsert: planData },
      { upsert: true, new: true }
    );
  }

  let admin = await User.findOne({ email: env.SEED_ADMIN_EMAIL.toLowerCase() });
  if (!admin) {
    const hash = await bcrypt.hash(env.SEED_ADMIN_PASSWORD, 12);
    admin = await User.create({
      name: env.SEED_ADMIN_NAME,
      email: env.SEED_ADMIN_EMAIL.toLowerCase(),
      passwordHash: hash,
      role: 'super_admin',
      emailVerified: true,
      isActive: true,
      isDemo: false,
    });
    if (!quiet) console.log(`[SEED] Created Super Admin: ${admin.email}`);
  } else if (!quiet) {
    console.log(`[SEED] Super Admin already exists: ${admin.email}`);
  }

  if (!quiet) console.log('[SEED] Plans verified (Free, Starter, Growth).');
}

const DEMO_BUSINESSES = [
  {
    owner: { name: 'Rohan Deshmukh', email: 'royal@demo.taprate.in', phone: '+91 98230 11223' },
    planSlug: 'growth',
    billingCycle: 'annual',
    business: {
      name: 'Royal Salon',
      slug: 'royal-salon',
      category: 'Salon & Beauty Parlour',
      tagline: 'Precision haircuts, skin rituals & bridal styling in Koregaon Park',
      description:
        'A calm, contemporary unisex salon in Pune offering signature haircuts, keratin treatments, organic facials, and bridal makeovers by senior stylists.',
      phone: '+919823011223',
      email: 'hello@royalsalon.example',
      location: {
        address: 'Shop 4, Lane 6, Koregaon Park',
        city: 'Pune',
        state: 'Maharashtra',
        pincode: '411001',
        googleMapsUrl: 'https://maps.google.com/?q=Koregaon+Park+Pune',
      },
      socialLinks: {
        whatsapp: '919823011223',
        instagram: 'https://instagram.com/royalsalon.pune',
        facebook: 'https://facebook.com/royalsalonpune',
        website: 'https://royalsalon.example',
      },
      branding: {
        logo: { url: '', fileId: '' },
        coverImage: { url: '', fileId: '' },
        primaryColor: '#4F46E5',
        accentColor: '#18181B',
        buttonStyle: 'rounded',
        themeVariant: 'clean',
        hidePlatformBranding: true,
      },
      googleBusiness: {
        profileUrl: 'https://g.page/r/royal-salon-pune',
        reviewUrl: 'https://g.page/r/royal-salon-pune/review',
      },
      openingHours: [
        { day: 'Monday', open: '10:00', close: '21:00', closed: false },
        { day: 'Tuesday', open: '10:00', close: '21:00', closed: false },
        { day: 'Wednesday', open: '10:00', close: '21:00', closed: false },
        { day: 'Thursday', open: '10:00', close: '21:00', closed: false },
        { day: 'Friday', open: '10:00', close: '21:30', closed: false },
        { day: 'Saturday', open: '09:30', close: '21:30', closed: false },
        { day: 'Sunday', open: '10:00', close: '20:00', closed: false },
      ],
    },
    qrs: [
      { name: 'Reception Desk', locationLabel: 'Main Entry', code: 'royalrec', fgColor: '#18181B', weight: 0.5 },
      { name: 'Billing Counter', locationLabel: 'Checkout Desk', code: 'royalbil', fgColor: '#4F46E5', weight: 0.35 },
      { name: 'Waiting Area', locationLabel: 'Lounge Table', code: 'royalwai', fgColor: '#18181B', weight: 0.15 },
    ],
    services: [
      { name: 'Signature Haircut & Styling', category: 'Hair', price: 650, priceType: 'fixed', durationMinutes: 45, isFeatured: true, description: 'Consultation, wash, precision cut, and blow-dry finish.' },
      { name: 'Keratin Smooth Therapy', category: 'Hair', price: 3999, priceType: 'starting', durationMinutes: 150, isFeatured: true, description: 'Frizz-control protein infusion tailored for Indian humidity.' },
      { name: 'Hydra Glow Facial', category: 'Skin', price: 1800, priceType: 'fixed', durationMinutes: 60, isFeatured: true, description: 'Deep cleansing exfoliation with botanical hydration mask.' },
      { name: 'Classic Beard Sculpt', category: 'Grooming', price: 350, priceType: 'fixed', durationMinutes: 25, isFeatured: false, description: 'Hot towel prep, razor lining, and beard oil finish.' },
      { name: 'Bridal Makeup Trial', category: 'Bridal', price: 2500, priceType: 'fixed', durationMinutes: 90, isFeatured: false, description: 'One-on-one HD look consultation with senior bridal artist.' },
      { name: 'Manicure & Pedicure Spa', category: 'Nails', price: 1200, priceType: 'starting', durationMinutes: 60, isFeatured: false, description: 'Cuticle care, sea-salt soak, massage, and gel polish option.' },
    ],
    feedbackSamples: [
      { rating: 5, message: 'Booked my haircut last minute and Vikram nailed the fade. Super clean ambience and zero wait time.', customerName: 'Aditya Joshi', customerContact: '+91 98220 44510', status: 'resolved', note: 'Shared appreciation with stylist Vikram during morning huddle.' },
      { rating: 5, message: 'Loved the Hydra Glow facial. Staff explained every product clearly without pushing extras.', customerName: 'Meera Kulkarni', customerContact: 'meera.k@example.com', status: 'reviewed' },
      { rating: 4, message: 'Great styling and coffee! Weekend waiting was around 15 minutes even with a slot.', customerName: 'Siddharth Rao', customerContact: '', status: 'new' },
      { rating: 3, message: 'Hair wash area could be slightly warmer. Haircut itself was very neat.', customerName: '', customerContact: '', status: 'reviewed', note: 'Adjusted geyser thermostat and notified reception.' },
      { rating: 2, message: 'Had to wait 25 mins past my appointment time on Saturday evening. Please manage slot buffers better.', customerName: 'Neha Patil', customerContact: '+91 98500 77821', status: 'resolved', note: 'Called Neha, apologized, and offered priority slot for next booking.' },
      { rating: 5, message: 'My go-to salon in KP for keratin care. Always consistent.', customerName: 'Priyanka Nair', customerContact: '', status: 'new' },
    ],
    dailyVolume: 22,
  },
  {
    owner: { name: 'Dr. Ananya Mehta', email: 'smile@demo.taprate.in', phone: '+91 98201 33445' },
    planSlug: 'growth',
    billingCycle: 'monthly',
    business: {
      name: 'Smile Dental Clinic',
      slug: 'smile-dental-clinic',
      category: 'Dental & Skin Clinic',
      tagline: 'Gentle, transparent dental care for families in Bandra West',
      description:
        'Modern multi-specialty dental and aesthetic clinic focused on painless dentistry, digital X-rays, aligners, implants, and preventive family checkups.',
      phone: '+919820133445',
      email: 'care@smiledental.example',
      location: {
        address: '202, Crest Chambers, Linking Road, Bandra West',
        city: 'Mumbai',
        state: 'Maharashtra',
        pincode: '400050',
        googleMapsUrl: 'https://maps.google.com/?q=Linking+Road+Bandra+West+Mumbai',
      },
      socialLinks: {
        whatsapp: '919820133445',
        instagram: 'https://instagram.com/smiledental.bandra',
        facebook: '',
        website: 'https://smiledental.example',
      },
      branding: {
        logo: { url: '', fileId: '' },
        coverImage: { url: '', fileId: '' },
        primaryColor: '#0F766E',
        accentColor: '#09090B',
        buttonStyle: 'rounded',
        themeVariant: 'clean',
        hidePlatformBranding: true,
      },
      googleBusiness: {
        profileUrl: 'https://g.page/r/smile-dental-bandra',
        reviewUrl: 'https://g.page/r/smile-dental-bandra/review',
      },
    },
    qrs: [
      { name: 'Reception Desk', locationLabel: 'Check-in Counter', code: 'smilerec', fgColor: '#0F766E', weight: 0.55 },
      { name: 'Consultation Room 1', locationLabel: 'Dr. Mehta Desk', code: 'smilec01', fgColor: '#18181B', weight: 0.3 },
      { name: 'Pharmacy Counter', locationLabel: 'Exit Desk', code: 'smilepha', fgColor: '#0F766E', weight: 0.15 },
    ],
    services: [
      { name: 'Dental Consultation & Digital X-Ray', category: 'General', price: 500, priceType: 'fixed', durationMinutes: 30, isFeatured: true, description: 'Full oral examination with RVG imaging and transparent treatment plan.' },
      { name: 'Ultrasonic Scaling & Polishing', category: 'Preventive', price: 1500, priceType: 'fixed', durationMinutes: 40, isFeatured: true, description: 'Gentle plaque removal and stain polishing.' },
      { name: 'Clear Aligners Consultation', category: 'Orthodontics', price: 0, priceType: 'free', durationMinutes: 30, isFeatured: true, description: '3D scan preview and timeline estimate.' },
      { name: 'Teeth Whitening (In-Clinic)', category: 'Cosmetic', price: 8500, priceType: 'fixed', durationMinutes: 60, isFeatured: false, description: 'Sensitivity-safe whitening up to 4 shades brighter.' },
      { name: 'Root Canal Treatment', category: 'Endodontics', price: 4500, priceType: 'starting', durationMinutes: 60, isFeatured: false, description: 'Single-sitting rotary RCT under local anaesthesia.' },
    ],
    feedbackSamples: [
      { rating: 5, message: 'Dr. Mehta made my root canal genuinely painless. Explained each step calmly.', customerName: 'Karan Malhotra', customerContact: '+91 98200 11902', status: 'resolved', note: 'Thanked patient on WhatsApp.' },
      { rating: 5, message: 'Spotless clinic, zero rushed consultations, very fair pricing.', customerName: 'Sneha Verma', customerContact: '', status: 'reviewed' },
      { rating: 4, message: 'Doctors are wonderful. Parking nearby is tricky on weekdays.', customerName: 'Rajesh Iyer', customerContact: '', status: 'new' },
      { rating: 3, message: 'Billing invoice took a few extra minutes to arrive on email.', customerName: 'Tanya Kapoor', customerContact: 'tanya@example.com', status: 'new' },
    ],
    dailyVolume: 16,
  },
  {
    owner: { name: 'Arjun Nair', email: 'urban@demo.taprate.in', phone: '+91 99001 77889' },
    planSlug: 'starter',
    billingCycle: 'monthly',
    business: {
      name: 'Urban Cafe',
      slug: 'urban-cafe',
      category: 'Cafe & Restaurant',
      tagline: 'Single-origin Chikmagalur pours & sourdough bakes in Indiranagar',
      description:
        'A warm neighbourhood coffee roastery and all-day kitchen in Bengaluru serving pour-overs, cold brews, sourdough tartines, and small-batch desserts.',
      phone: '+919900177889',
      email: 'hi@urbancafe.example',
      location: {
        address: '12th Main Road, HAL 2nd Stage, Indiranagar',
        city: 'Bengaluru',
        state: 'Karnataka',
        pincode: '560038',
        googleMapsUrl: 'https://maps.google.com/?q=12th+Main+Indiranagar+Bengaluru',
      },
      socialLinks: {
        whatsapp: '919900177889',
        instagram: 'https://instagram.com/urbancafe.blr',
        facebook: 'https://facebook.com/urbancafeblr',
        website: 'https://urbancafe.example',
      },
      branding: {
        logo: { url: '', fileId: '' },
        coverImage: { url: '', fileId: '' },
        primaryColor: '#B45309',
        accentColor: '#18181B',
        buttonStyle: 'pill',
        themeVariant: 'tinted',
        hidePlatformBranding: true,
      },
      googleBusiness: {
        profileUrl: 'https://g.page/r/urban-cafe-indiranagar',
        reviewUrl: 'https://g.page/r/urban-cafe-indiranagar/review',
      },
    },
    qrs: [
      { name: 'Table Tent', locationLabel: 'Indoor Seating', code: 'urbantbl', fgColor: '#18181B', weight: 0.5 },
      { name: 'Takeaway Counter', locationLabel: 'Barista Pickup', code: 'urbantak', fgColor: '#B45309', weight: 0.35 },
      { name: 'Entrance Stand', locationLabel: 'Outdoor Patio', code: 'urbanent', fgColor: '#18181B', weight: 0.15 },
    ],
    services: [
      { name: 'Chikmagalur Pour-Over', category: 'Coffee', price: 240, priceType: 'fixed', isFeatured: true, description: 'Light-roast washed estate beans brewed to order.' },
      { name: 'Vietnamese Iced Coffee', category: 'Coffee', price: 260, priceType: 'fixed', isFeatured: true, description: 'Bold espresso balanced with chilled condensed milk.' },
      { name: 'Avocado Sourdough Tartine', category: 'Kitchen', price: 420, priceType: 'fixed', isFeatured: true, description: 'House-baked country loaf, poached egg, chilli oil.' },
      { name: 'Burnt Basque Cheesecake', category: 'Bakery', price: 340, priceType: 'fixed', isFeatured: false, description: 'Creamy caramelised slice served lightly chilled.' },
    ],
    feedbackSamples: [
      { rating: 5, message: 'Best iced pour-over in Indiranagar. Wi-Fi is fast enough for work calls too!', customerName: 'Divya Menon', customerContact: '', status: 'new' },
      { rating: 4, message: 'Cheesecake was delicious. Music volume was slightly loud around 6 PM.', customerName: 'Nikhil Rao', customerContact: '', status: 'reviewed', note: 'Lowered evening playlist level by 15%.' },
      { rating: 5, message: 'Lovely barista team and sourdough is genuinely fresh.', customerName: 'Aisha Khan', customerContact: '+91 98450 22319', status: 'new' },
      { rating: 2, message: 'My takeaway cold brew missed the oat milk substitution I requested.', customerName: 'Varun Sharma', customerContact: '+91 98451 88770', status: 'resolved', note: 'Refunded difference & added extra drink voucher.' },
    ],
    dailyVolume: 26,
  },
  {
    owner: { name: 'Vikram Pawar', email: 'fitness@demo.taprate.in', phone: '+91 94220 55667' },
    planSlug: 'starter',
    billingCycle: 'annual',
    business: {
      name: 'Fitness Zone Gym',
      slug: 'fitness-zone-gym',
      category: 'Gym & Fitness Centre',
      tagline: 'Strength training, functional turf & certified coaching in Nashik',
      description:
        'A 6,500 sq ft strength and conditioning studio on College Road offering Olympic lifting racks, group HIIT sessions, body composition tracking, and personal training.',
      phone: '+919422055667',
      email: 'join@fitnesszone.example',
      location: {
        address: '3rd Floor, Horizon Arcade, College Road',
        city: 'Nashik',
        state: 'Maharashtra',
        pincode: '422005',
        googleMapsUrl: 'https://maps.google.com/?q=College+Road+Nashik',
      },
      socialLinks: {
        whatsapp: '919422055667',
        instagram: 'https://instagram.com/fitnesszone.nashik',
        facebook: '',
        website: 'https://fitnesszone.example',
      },
      branding: {
        logo: { url: '', fileId: '' },
        coverImage: { url: '', fileId: '' },
        primaryColor: '#18181B',
        accentColor: '#4F46E5',
        buttonStyle: 'sharp',
        themeVariant: 'minimal',
        hidePlatformBranding: false,
      },
      googleBusiness: {
        profileUrl: 'https://g.page/r/fitness-zone-nashik',
        reviewUrl: 'https://g.page/r/fitness-zone-nashik/review',
      },
    },
    qrs: [
      { name: 'Front Desk Check-in', locationLabel: 'Turnstile Entry', code: 'fitdesk1', fgColor: '#09090B', weight: 0.7 },
      { name: 'Nutrition Bar', locationLabel: 'Recovery Zone', code: 'fitbar02', fgColor: '#4F46E5', weight: 0.3 },
    ],
    services: [
      { name: 'Monthly All-Access Membership', category: 'Membership', price: 1800, priceType: 'fixed', isFeatured: true, description: 'Full gym floor, cardio deck, and locker access.' },
      { name: 'Quarterly Transformation Plan', category: 'Membership', price: 4500, priceType: 'fixed', isFeatured: true, description: 'Includes InBody scan and custom nutrition blueprint.' },
      { name: '1-on-1 Personal Training (12 sessions)', category: 'Coaching', price: 7500, priceType: 'starting', isFeatured: false, description: 'Dedicated certified strength coach.' },
    ],
    feedbackSamples: [
      { rating: 5, message: 'Equipment is well maintained and trainers actually watch your form!', customerName: 'Omkar Bhosale', customerContact: '', status: 'reviewed' },
      { rating: 4, message: 'Great morning crowd. Would love one more cable crossover station.', customerName: 'Rutuja Shinde', customerContact: '', status: 'new' },
      { rating: 5, message: 'Best gym on College Road by far.', customerName: 'Pranav Kale', customerContact: '+91 98234 99012', status: 'new' },
    ],
    dailyVolume: 12,
  },
  {
    owner: { name: 'Sunita Agarwal', email: 'bright@demo.taprate.in', phone: '+91 98290 66778' },
    planSlug: 'free',
    billingCycle: 'lifetime',
    business: {
      name: 'Bright Future Academy',
      slug: 'bright-future-academy',
      category: 'Coaching Institute',
      tagline: 'Focused JEE, NEET & foundation coaching in Vaishali Nagar',
      description:
        'Small-batch academic mentoring in Jaipur with weekly diagnostic tests, doubt-solving clinics, and transparent parent progress meetings.',
      phone: '+919829066778',
      email: 'admissions@brightfuture.example',
      location: {
        address: 'Plot 14, Amrapali Marg, Vaishali Nagar',
        city: 'Jaipur',
        state: 'Rajasthan',
        pincode: '302021',
        googleMapsUrl: 'https://maps.google.com/?q=Vaishali+Nagar+Jaipur',
      },
      socialLinks: {
        whatsapp: '919829066778',
        instagram: '',
        facebook: 'https://facebook.com/brightfuturejaipur',
        website: 'https://brightfuture.example',
      },
      branding: {
        logo: { url: '', fileId: '' },
        coverImage: { url: '', fileId: '' },
        primaryColor: '#2563EB',
        accentColor: '#09090B',
        buttonStyle: 'rounded',
        themeVariant: 'clean',
        hidePlatformBranding: false,
      },
      googleBusiness: {
        profileUrl: 'https://g.page/r/bright-future-jaipur',
        reviewUrl: 'https://g.page/r/bright-future-jaipur/review',
      },
    },
    qrs: [
      { name: 'Counselling Desk', locationLabel: 'Admissions Office', code: 'bfadesk1', fgColor: '#2563EB', weight: 1 },
    ],
    services: [
      { name: 'Foundation Batch (Class 9 & 10)', category: 'Courses', price: 28000, priceType: 'starting', isFeatured: true, description: 'Maths, Science & Olympiad prep in batches of 25.' },
      { name: 'JEE / NEET Intensive (2 Year)', category: 'Courses', price: 68000, priceType: 'starting', isFeatured: true, description: 'Daily DPPs, mock exams, and mentor reviews.' },
      { name: 'Free Career Counselling Session', category: 'Admissions', price: 0, priceType: 'free', durationMinutes: 30, isFeatured: false, description: '1-on-1 stream selection discussion for parents & students.' },
    ],
    feedbackSamples: [
      { rating: 5, message: 'Weekly parent reports give us real clarity on our son’s preparation.', customerName: 'Ramesh Gupta', customerContact: '+91 98290 12304', status: 'reviewed' },
      { rating: 4, message: 'Teachers are approachable and doubt sessions are very helpful.', customerName: 'Kavita Soni', customerContact: '', status: 'new' },
    ],
    dailyVolume: 8,
  },
];

function rand(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

async function seedDemoData({ quiet = false } = {}) {
  await seedPlansAndAdmin({ quiet });

  const demoPasswordHash = await bcrypt.hash('Demo@12345', 12);
  const plans = await Plan.find();
  const planMap = new Map(plans.map((p) => [p.slug, p]));

  for (const item of DEMO_BUSINESSES) {
    const existingBiz = await Business.findOne({ slug: item.business.slug });
    if (existingBiz) {
      if (!quiet) console.log(`[SEED] Demo business "${item.business.name}" already exists, skipping.`);
      continue;
    }

    const user = await User.create({
      name: item.owner.name,
      email: item.owner.email,
      phone: item.owner.phone,
      passwordHash: demoPasswordHash,
      role: 'business_owner',
      emailVerified: true,
      isActive: true,
      isDemo: true,
    });

    const business = await Business.create({
      ...item.business,
      ownerId: user._id,
      openingHours: item.business.openingHours || Business.DEFAULT_HOURS,
      onboarding: { completed: true, currentStep: 6 },
      isPublished: true,
      isActive: true,
      isDemo: true,
    });

    user.businessId = business._id;
    await user.save();

    const plan = planMap.get(item.planSlug) || planMap.get('free');
    const amount = item.billingCycle === 'annual' ? plan.priceAnnual : item.billingCycle === 'monthly' ? plan.priceMonthly : 0;
    const periodEnd =
      item.billingCycle === 'lifetime'
        ? null
        : new Date(Date.now() + (item.billingCycle === 'annual' ? 310 : 22) * 86400000);

    await Subscription.create({
      businessId: business._id,
      planId: plan._id,
      status: 'active',
      billingCycle: item.billingCycle,
      amount,
      currency: 'INR',
      paymentProvider: plan.slug === 'free' ? 'free' : 'test_mode',
      currentPeriodStart: new Date(Date.now() - 10 * 86400000),
      currentPeriodEnd: periodEnd,
      paymentHistory:
        amount > 0
          ? [
              {
                amount,
                currency: 'INR',
                billingCycle: item.billingCycle,
                status: 'paid',
                provider: 'test_mode',
                orderId: `order_DEMO_${business.slug.slice(0, 6)}`,
                paymentId: `pay_DEMO_${crypto.randomBytes(4).toString('hex')}`,
                notes: 'Demo seed subscription record',
                paidAt: new Date(Date.now() - 10 * 86400000),
              },
            ]
          : [],
      isDemo: true,
    });

    // Services
    await Service.insertMany(
      item.services.map((s, idx) => ({
        ...s,
        businessId: business._id,
        sortOrder: idx,
        isAvailable: true,
        isDemo: true,
      }))
    );

    // QR Codes
    const createdQrs = [];
    for (const q of item.qrs) {
      const qr = await QrCode.create({
        businessId: business._id,
        name: q.name,
        locationLabel: q.locationLabel,
        code: q.code,
        status: 'active',
        style: {
          fgColor: q.fgColor,
          bgColor: '#FFFFFF',
          includeLogo: false,
          standTitle: 'Scan to connect & share feedback',
          standSubtitle: `View ${business.name} menu, contact us, or rate your visit`,
        },
        createdBy: user._id,
        isDemo: true,
      });
      createdQrs.push({ qr, weight: q.weight });
    }

    const pickQr = () => {
      const r = Math.random();
      let acc = 0;
      for (const c of createdQrs) {
        acc += c.weight;
        if (r <= acc) return c.qr;
      }
      return createdQrs[0].qr;
    };

    // 45 days of analytics events
    const eventsToInsert = [];
    const qrScanTotals = new Map();
    const devices = ['mobile', 'mobile', 'mobile', 'mobile', 'desktop', 'tablet'];

    for (let d = 44; d >= 0; d -= 1) {
      const dayBase = new Date();
      dayBase.setDate(dayBase.getDate() - d);
      const isWeekend = dayBase.getDay() === 0 || dayBase.getDay() === 6;
      const growthFactor = 0.75 + ((44 - d) / 44) * 0.45;
      const scansToday = Math.max(2, Math.round(item.dailyVolume * growthFactor * (isWeekend ? 1.25 : 0.95) * (0.7 + Math.random() * 0.6)));

      for (let i = 0; i < scansToday; i += 1) {
        const qr = pickQr();
        const ts = new Date(dayBase);
        ts.setHours(rand(9, 21), rand(0, 59), rand(0, 59));
        const sessionHash = crypto.createHash('sha256').update(`${business._id}-${d}-${i}`).digest('hex').slice(0, 32);
        const deviceType = devices[rand(0, devices.length - 1)];

        eventsToInsert.push({
          businessId: business._id,
          qrCodeId: qr._id,
          eventType: 'qr_scan',
          sessionHash,
          deviceType,
          source: 'qr',
          isDemo: true,
          occurredAt: ts,
        });
        qrScanTotals.set(String(qr._id), (qrScanTotals.get(String(qr._id)) || 0) + 1);

        if (Math.random() < 0.72) {
          eventsToInsert.push({
            businessId: business._id,
            qrCodeId: qr._id,
            eventType: 'profile_view',
            sessionHash,
            deviceType,
            source: 'qr',
            isDemo: true,
            occurredAt: new Date(ts.getTime() + 4000),
          });
        }
        if (Math.random() < 0.24) {
          eventsToInsert.push({
            businessId: business._id,
            qrCodeId: qr._id,
            eventType: 'whatsapp_click',
            sessionHash,
            deviceType,
            source: 'qr',
            isDemo: true,
            occurredAt: new Date(ts.getTime() + 18000),
          });
        }
        if (Math.random() < 0.14) {
          eventsToInsert.push({
            businessId: business._id,
            qrCodeId: qr._id,
            eventType: 'phone_click',
            sessionHash,
            deviceType,
            source: 'qr',
            isDemo: true,
            occurredAt: new Date(ts.getTime() + 14000),
          });
        }
        if (Math.random() < 0.18) {
          eventsToInsert.push({
            businessId: business._id,
            qrCodeId: qr._id,
            eventType: 'google_review_click',
            sessionHash,
            deviceType,
            source: 'qr',
            isDemo: true,
            occurredAt: new Date(ts.getTime() + 30000),
          });
        }
        if (Math.random() < 0.11) {
          eventsToInsert.push({
            businessId: business._id,
            qrCodeId: qr._id,
            eventType: 'instagram_click',
            sessionHash,
            deviceType,
            source: 'profile',
            isDemo: true,
            occurredAt: new Date(ts.getTime() + 22000),
          });
        }
        if (Math.random() < 0.08) {
          eventsToInsert.push({
            businessId: business._id,
            qrCodeId: qr._id,
            eventType: 'maps_click',
            sessionHash,
            deviceType,
            source: 'profile',
            isDemo: true,
            occurredAt: new Date(ts.getTime() + 26000),
          });
        }
      }
    }

    await AnalyticsEvent.insertMany(eventsToInsert);

    for (const { qr } of createdQrs) {
      await QrCode.findByIdAndUpdate(qr._id, {
        $set: {
          scanCount: qrScanTotals.get(String(qr._id)) || 0,
          lastScannedAt: new Date(Date.now() - rand(15, 240) * 60000),
        },
      });
    }

    // Feedback
    for (let i = 0; i < item.feedbackSamples.length; i += 1) {
      const f = item.feedbackSamples[i];
      const qr = createdQrs[i % createdQrs.length].qr;
      const createdAt = new Date(Date.now() - (i * 2 + 1) * 86400000 - rand(1, 10) * 3600000);
      await Feedback.create({
        businessId: business._id,
        qrCodeId: qr._id,
        rating: f.rating,
        message: f.message,
        customerName: f.customerName,
        customerContact: f.customerContact,
        source: 'qr',
        status: f.status,
        resolvedAt: f.status === 'resolved' ? new Date(createdAt.getTime() + 4 * 3600000) : null,
        internalNotes: f.note
          ? [{ authorId: user._id, authorName: user.name, text: f.note, createdAt: new Date(createdAt.getTime() + 3600000) }]
          : [],
        isDemo: true,
        createdAt,
        updatedAt: createdAt,
      });

      await AnalyticsEvent.create({
        businessId: business._id,
        qrCodeId: qr._id,
        eventType: 'feedback_submit',
        sessionHash: crypto.createHash('sha256').update(`fb-${business._id}-${i}`).digest('hex').slice(0, 32),
        deviceType: 'mobile',
        source: 'qr',
        metadata: { rating: f.rating },
        isDemo: true,
        occurredAt: createdAt,
      });
    }

    // Sample notifications
    await Notification.create({
      userId: user._id,
      businessId: business._id,
      type: 'qr_milestone',
      title: `Demo Workspace Ready`,
      message: `${business.name} is populated with clearly labelled demo analytics, QR codes, and feedback.`,
      link: '/dashboard',
      isDemo: true,
    });

    if (!quiet) console.log(`[SEED] Seeded demo business: ${business.name} (/b/${business.slug}) — Owner: ${user.email}`);
  }

  // Sample support ticket
  const royal = await Business.findOne({ slug: 'royal-salon' });
  const royalUser = royal ? await User.findById(royal.ownerId) : null;
  if (royal && royalUser && !(await SupportTicket.exists({ ticketCode: 'VST-DEMO01' }))) {
    await SupportTicket.create({
      ticketCode: 'VST-DEMO01',
      businessId: royal._id,
      userId: royalUser._id,
      contactName: royalUser.name,
      contactEmail: royalUser.email,
      source: 'dashboard',
      subject: 'Best size for acrylic Reception QR stand?',
      category: 'QR Codes',
      priority: 'low',
      status: 'open',
      message: 'Hi team, we are printing stands for our Koregaon Park branch. Do you recommend A5 or A6 portrait stands?',
      isDemo: true,
    });
  }
}

async function runCli() {
  const args = process.argv.slice(2);
  const plansOnly = args.includes('--plans-only');
  const includeDemo = args.includes('--demo');

  try {
    await connectDB();
    if (plansOnly && !includeDemo) {
      await seedPlansAndAdmin();
    } else if (includeDemo) {
      if (env.isProd && !args.includes('--force-prod-demo')) {
        throw new Error('Refusing to seed demo data in production without --force-prod-demo.');
      }
      await seedDemoData();
    } else {
      await seedPlansAndAdmin();
    }
    await disconnectDB();
    process.exit(0);
  } catch (err) {
    console.error('[SEED ERROR]', err);
    await disconnectDB();
    process.exit(1);
  }
}

if (require.main === module) {
  runCli();
}

module.exports = { seedPlansAndAdmin, seedDemoData, INITIAL_PLANS };
