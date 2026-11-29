import type {
  CasualLaborLog,
  DeductibleExpense,
  FarmProfile,
  ReverseInvoice,
  TutorMessage,
} from '../types/shambabooks';

export const HERO_IMAGE_URL =
  '/src/assets/images/kenyan_highland_farm_hero_1795989771068.jpg';
export const FARMER_AVATAR_URL =
  '/src/assets/images/farmer_profile_avatar_1795989773195.jpg';
export const SAMPLE_ETIMS_RECEIPT_URL =
  '/src/assets/images/sample_etims_agrovet_receipt_1795989771273.jpg';
export const SAMPLE_NON_ETIMS_RECEIPT_URL =
  '/src/assets/images/sample_non_etims_receipt_1795989770869.jpg';

export const INITIAL_FARM_PROFILE: FarmProfile = {
  farmerName: 'Grace Wanjiku',
  county: 'Nyeri County',
  cooperative: 'Othaya Dairy & KTDA Ragati',
  kraPin: 'A009482715N',
  phone: '0722 418 902',
  ussdPinLinked: true,
};

export const INITIAL_REVERSE_INVOICES: ReverseInvoice[] = [
  {
    id: 'inv-1',
    buyerName: 'Othaya Dairy Farmers Co-op',
    buyerPin: 'P051220841W',
    commodity: 'Raw Milk Delivery (November)',
    quantityText: '290 Litres',
    unitPriceKes: 50,
    grossAmountKes: 14500,
    cuin: 'KRAMW00849120041',
    invoiceDate: '2026-11-24',
    daysLeftToConfirm: 11,
    status: 'pending',
    rawSms:
      'KRA eTIMS: Othaya Dairy Farmers Co-op (PIN P051220841W) has issued Buyer-Initiated Invoice KRAMW00849120041 for 290L Raw Milk @ KES 50 = KES 14,500.00. Confirm or dispute within 30 days via *222#.',
    farmerPromptEn:
      'Your cooperative recorded a milk delivery of KES 14,500 (290L @ KES 50) on eTIMS. Tap YES if the weight and price match, or NO to dispute before the 30-day window closes.',
    farmerPromptSw:
      'Chama chako kimeandikisha maziwa ya KES 14,500 (Lita 290 @ KES 50) kwenye eTIMS. Bonyeza NDIYO kama kipimo na bei ni sahihi, au HAPANA kupinga kabla ya siku 30 kuisha.',
    synced: true,
  },
  {
    id: 'inv-2',
    buyerName: 'KTDA Ragati Tea Factory',
    buyerPin: 'P000592104K',
    commodity: 'Green Tea Leaf (Oct–Nov)',
    quantityText: '1,840 kg',
    unitPriceKes: 25,
    grossAmountKes: 46000,
    cuin: 'KRAMW00731099210',
    invoiceDate: '2026-11-12',
    daysLeftToConfirm: 0,
    status: 'approved',
    farmerPromptEn:
      'Green leaf delivery of 1,840 kg (KES 46,000) confirmed by you.',
    farmerPromptSw:
      'Uwasilishaji wa majani ya chai kilo 1,840 (KES 46,000) umethibitishwa.',
    synced: true,
  },
  {
    id: 'inv-3',
    buyerName: 'Othaya Dairy Farmers Co-op',
    buyerPin: 'P051220841W',
    commodity: 'Raw Milk Delivery (October)',
    quantityText: '1,120 Litres',
    unitPriceKes: 50,
    grossAmountKes: 56000,
    cuin: 'KRAMW00698201144',
    invoiceDate: '2026-10-30',
    daysLeftToConfirm: 0,
    status: 'approved',
    farmerPromptEn:
      'October milk delivery of 1,120 Litres (KES 56,000) confirmed.',
    farmerPromptSw:
      'Maziwa ya Oktoba Lita 1,120 (KES 56,000) yamethibitishwa.',
    synced: true,
  },
  {
    id: 'inv-4',
    buyerName: 'Unga Millers Nyeri Depot',
    buyerPin: 'P000841220B',
    commodity: 'Dry White Maize (14 bags)',
    quantityText: '1,260 kg',
    unitPriceKes: 42.22,
    grossAmountKes: 53200,
    cuin: 'KRAMW00611028491',
    invoiceDate: '2026-10-08',
    daysLeftToConfirm: 0,
    status: 'approved',
    farmerPromptEn:
      'Dry maize sale of 14 bags (KES 53,200) confirmed on eTIMS.',
    farmerPromptSw:
      'Mauzo ya mahindi magunia 14 (KES 53,200) yamethibitishwa.',
    synced: true,
  },
];

export const INITIAL_EXPENSES: DeductibleExpense[] = [
  {
    id: 'exp-1',
    supplierName: 'Nyeri Farmers Agrovet Ltd',
    supplierKraPin: 'P051482910K',
    cuin: 'KRAMW004829104482',
    hasValidEtims: true,
    receiptDate: '2026-11-14',
    category: 'Agro-Vet & Inputs',
    itemsSummary: 'Dairy Meal 70kg (3,400), Dewormer 1L (1,250)',
    amountKes: 4650,
    imageUrl: SAMPLE_ETIMS_RECEIPT_URL,
    complianceAdviceEn:
      'Valid eTIMS CUIN verified. This receipt protects KES 4,650 of your farm income from being taxed.',
    complianceAdviceSw:
      'Nambari ya eTIMS CUIN imethibitishwa. Risiti hii inalinda KES 4,650 dhidi ya kukatwa ushuru.',
    synced: true,
  },
  {
    id: 'exp-2',
    supplierName: 'Kenya Seed Stockist — Nyeri',
    supplierKraPin: 'P051109234R',
    cuin: 'KRAMW00338291820',
    hasValidEtims: true,
    receiptDate: '2026-10-19',
    category: 'Fertilizer & Seeds',
    itemsSummary: 'H614D Maize Seed 20kg, DAP Planting Fertilizer 100kg',
    amountKes: 18900,
    complianceAdviceEn:
      'Valid eTIMS CUIN verified and deductible under Farming Inputs.',
    complianceAdviceSw:
      'Risiti halali ya eTIMS imethibitishwa kwa pembejeo za kilimo.',
    synced: true,
  },
  {
    id: 'exp-3',
    supplierName: 'TotalEnergies Othaya Station',
    supplierKraPin: 'P000612844M',
    cuin: 'KRAMW00918273110',
    hasValidEtims: true,
    receiptDate: '2026-11-03',
    category: 'Fuel & Transport',
    itemsSummary: 'Chaff Cutter & Farm Transport Diesel (50L)',
    amountKes: 8400,
    complianceAdviceEn:
      'Valid eTIMS CUIN verified for farm machinery and milk transport fuel.',
    complianceAdviceSw:
      'Nambari ya eTIMS CUIN imethibitishwa kwa mafuta ya shamba.',
    synced: true,
  },
  {
    id: 'exp-4',
    supplierName: 'Karatina Hardware & Agrovet',
    supplierKraPin: '',
    cuin: '',
    hasValidEtims: false,
    receiptDate: '2026-11-06',
    category: 'Fertilizer & Seeds',
    itemsSummary: '200kg Fertilizer (4x50kg), Crocodile Panga',
    amountKes: 14050,
    imageUrl: SAMPLE_NON_ETIMS_RECEIPT_URL,
    complianceAdviceEn:
      'This receipt has no eTIMS number—KRA may reject this expense. Ask your agro-vet for an eTIMS receipt next time so you do not pay tax on gross sales.',
    complianceAdviceSw:
      'Risiti hii haina nambari ya eTIMS—KRA inaweza kukataa gharama hii. Mwombe muuzaji wa agro-vet risiti ya eTIMS wakati ujao ili usilipe kodi kwa mauzo ghafi.',
    synced: true,
  },
];

export const INITIAL_LABOR_LOGS: CasualLaborLog[] = [
  {
    id: 'lab-1',
    workDate: '2026-11-18',
    task: 'Weeding maize plot (Kupalilia mahindi)',
    workerCount: 3,
    totalAmountKes: 1500,
    paymentMethod: 'M-Pesa',
    originalNote: 'Nimelipa vibarua watatu 1,500 leo kupalilia mahindi',
    auditReady: true,
    synced: true,
    workers: [
      {
        id: 'w-1',
        fullName: 'John Kamau Njoroge',
        nationalId: '28491032',
        phoneOrSignOff: 'M-Pesa SK84PL219M',
        amountKes: 500,
      },
      {
        id: 'w-2',
        fullName: 'Mary Muthoni Kariuki',
        nationalId: '31904418',
        phoneOrSignOff: 'M-Pesa SK84PL220Q',
        amountKes: 500,
      },
      {
        id: 'w-3',
        fullName: 'Peter Mwangi Githinji',
        nationalId: '34029188',
        phoneOrSignOff: 'M-Pesa SK84PL221R',
        amountKes: 500,
      },
    ],
  },
  {
    id: 'lab-2',
    workDate: '2026-11-09',
    task: 'Tea plucking & Napier grass cutting',
    workerCount: 4,
    totalAmountKes: 4800,
    paymentMethod: 'M-Pesa',
    originalNote: 'Paid 4 casual workers 4,800 for tea plucking and Napier grass',
    auditReady: true,
    synced: true,
    workers: [
      {
        id: 'w-4',
        fullName: 'Samuel Wachira',
        nationalId: '27119044',
        phoneOrSignOff: 'M-Pesa SK79MN102A',
        amountKes: 1200,
      },
      {
        id: 'w-5',
        fullName: 'Esther Wangari',
        nationalId: '30291105',
        phoneOrSignOff: 'M-Pesa SK79MN103B',
        amountKes: 1200,
      },
      {
        id: 'w-6',
        fullName: 'Joseph Maina',
        nationalId: '29584012',
        phoneOrSignOff: 'M-Pesa SK79MN104C',
        amountKes: 1200,
      },
      {
        id: 'w-7',
        fullName: 'Lucy Nyambura',
        nationalId: '33812049',
        phoneOrSignOff: 'M-Pesa SK79MN105D',
        amountKes: 1200,
      },
    ],
  },
];

export const INITIAL_TUTOR_MESSAGES: TutorMessage[] = [
  {
    id: 'msg-1',
    role: 'model',
    text: 'Habari Grace! I am your ShambaBooks Tax Advisor. Ask me anything in Kiswahili, English, or Sheng—for example, why your cooperative asked for your KRA PIN, how *222# works, or how to keep vibarua wages safe for KRA.',
    timestamp: '09:00',
  },
];

export const SAMPLE_SMS_PRESETS = [
  {
    id: 'sms-dairy',
    labelEn: 'Dairy Co-op Reverse Invoice',
    labelSw: 'SMS ya Chama cha Maziwa',
    text: 'KRA eTIMS: Kangema Dairy Co-op Society (PIN P051309822L) recorded Buyer-Initiated Invoice KRAMW0092014451 for 340 Litres Raw Milk @ KES 52/L = KES 17,680.00 on 2026-11-28. Dial *222# within 30 days to accept or reject.',
  },
  {
    id: 'sms-tea',
    labelEn: 'KTDA Tea Leaf Delivery',
    labelSw: 'SMS ya Majani ya Chai (KTDA)',
    text: 'KTDA Ragati Factory (PIN P000592104K): Your green leaf delivery 620 kg @ KES 25.00 = KES 15,500.00 has been posted on eTIMS Reverse Invoice KRAMW0092041189. Confirm within 30 days.',
  },
  {
    id: 'sms-mpesa-maize',
    labelEn: 'M-Pesa Miller Payout',
    labelSw: 'Malipo ya M-Pesa (Mahindi)',
    text: 'SK92KL881Z Confirmed. You have received Ksh24,000.00 from NYERI MILLERS LTD 0711223344 on 28/11/26 at 2:15 PM for 6 bags dry maize (540 kg). eTIMS Ref: KRAMW0091882201.',
  },
];

export const SAMPLE_LABOR_PRESETS = [
  'Nimelipa vibarua watatu 1,500 leo kupalilia mahindi kwa M-Pesa',
  'Paid Mama Njeri and Kamau 1,800 cash for spraying coffee trees today',
  'Nimewalipa vijana wanne 2,400 kupakia mbolea na kukata nyasi za ng’ombe',
];

export const TUTOR_QUICK_QUESTIONS = {
  en: [
    'Why did the tea factory ask for my KRA PIN?',
    'Will KRA take my money if I register on eTIMS?',
    'How do I check my invoices on *222#?',
    'What if my agro-vet refuses to give an eTIMS receipt?',
  ],
  sw: [
    'Kwa nini kiwanda cha chai kiliomba KRA PIN yangu?',
    'Je, KRA itachukua pesa zangu nikijiandikisha eTIMS?',
    'Nawezaje kuangalia ankara zangu kwenye *222#?',
    'Je, nikikosa risiti ya eTIMS kwa agro-vet nifanyeje?',
  ],
};
