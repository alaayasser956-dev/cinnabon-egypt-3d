// English lives in index.html; only what the script writes is repeated here.
export const en = {
  classicD: 'Makara® cinnamon inside, cream cheese frosting on top.',
  chocoD: 'Chocolate inside, cream cheese frosting and chocolate syrup on top.',
  caramelD: 'Makara® cinnamon inside, caramel frosting on top.',
  pecanD: 'Makara® cinnamon inside, caramel frosting and pecans on top.',
  chocopecanD: 'Chocolate inside, cream cheese frosting, chocolate syrup and pecans on top.',
  save: (a, b) => `${a} less than ${b} for the rolls one by one`,
  money: (n) => `${n} EGP`, num: (n) => String(n),
};
const arNum = new Intl.NumberFormat('ar-EG', { useGrouping: false });
export const ar = {
  title: 'لفّ السينابون بإيدك | سينابون مصر، تصوّر ثلاثي الأبعاد',
  skip: 'روح للنكهات', brand: 'سينابون', concept: 'تصوّر غير رسمي', home: 'سينابون مصر، ارجع لأول الصفحة', nav: 'الأقسام', makeLabel: 'إزاي السينابون بيتعمل', flavLabel: 'النكهة',
  navFlavours: 'النكهات', navDrinks: 'المشروبات', navBox: 'العلب',
  h1: 'لفّ السينابون بإيدك', lede: 'انزل بالصفحة تلفّ العجينة وتخبزها وتصبّ الكريمة.', start: 'يلا نلفّ', order: 'اطلب من المتجر',
  s0h: 'البداية شريط عجين', s0p: 'عجينة دافية مفرودة شريط واحد طويل. كل طبقة هتاكلها موجودة فيه.',
  s1h: 'مكارا من الطرف للطرف', s1p: 'مكارا® هي قرفة سينابون الخاصة، وبتغطّي الشريط كله قبل اللفّ.',
  s2h: 'دلوقتي لفّها إنت', s2p: 'انزل تلفّها، واطلع ترجّعها زي ما كانت.',
  s3h: 'على الفرن', s3p: 'العجينة بتنفش، والطبقات بتلزق في بعض، والوش بيبقى دهبي.',
  s4h: 'صبّ وهي سخنة', s4p: 'كريمة الجبنة المميزة بتدخل بين اللفّات وتنزل على الجوانب.',
  n0: 'العجين', n1: 'مكارا', n2: 'اللفّ', n3: 'الخبز', n4: 'الكريمة',
  flavH: 'خمس طرق تكمّلها', classic: 'سينابون', choco: 'شوكوبون', caramel: 'كراميل', pecan: 'كراميل بيكان بون', chocopecan: 'شوكو بيكان بون',
  classicD: 'قرفة مكارا® من جوّه، وكريمة الجبنة على الوش.', chocoD: 'شوكولاتة من جوّه، وكريمة الجبنة وصوص الشوكولاتة على الوش.', caramelD: 'قرفة مكارا® من جوّه، وكريمة الكراميل على الوش.', pecanD: 'قرفة مكارا® من جوّه، وكريمة الكراميل والبيكان على الوش.', chocopecanD: 'شوكولاتة من جوّه، وكريمة الجبنة وصوص الشوكولاتة والبيكان على الوش.',
  sizeH: 'لقمة ولا لفّة كاملة', size0: 'اللفّة الكاملة', minibon: 'ميني بون', size1: 'لفّة أصغر', bonbites: 'بون بايتس', size2: 'أربع قطع صغيرة',
  drinkH: 'صبّ حاجة جنبها', hot: 'سخن', cold: 'ساقع', makara: 'مكارا لاتيه', hotchoc: 'هوت شوكليت سيجنتشر', rolllatte: 'سينامون رول لاتيه', mocha: 'موكا', americano: 'أمريكانو', chcaramel: 'تشيلاتا كراميل', chstraw: 'تشيلاتا فراولة', chcapp: 'تشيلاتا كابتشينو', chcookies: 'تشيلاتا كوكيز آند كريم', icedchoc: 'آيس شوكليت سيجنتشر',
  boxH: 'املا علبة للّمة', howMany: 'كام قطعة', which: 'أنهي نكهة', mixed: 'مشكّل بالبيكان', orderBox: 'اطلب من cinnabon.store',
  footH: 'جعان دلوقتي؟', hours: 'الطلبات كل يوم من ١٠ الصبح لحد نص الليل.', call: 'اتصل بـ ١٦٧٢٠', stores: 'أقرب فرع', delivery: 'التوصيل',
  legal: 'ده تصوّر تصميمي غير رسمي، مش من إنتاج سينابون ولا معتمد منها، ومفيش طلبات بتتاخد هنا. الأسماء والأسعار من موقع cinnabon.store بتاريخ ٢٤ ديسمبر ٢٠٢٦ وممكن تكون اتغيّرت.',
  save: (a, b) => `أوفر ${a} من سعر القطع لوحدها (${b})`,
  money: (n) => `${arNum.format(n)} جنيه`, num: (n) => arNum.format(n),
};
