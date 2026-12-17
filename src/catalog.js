// ===== مكتبة الستايلات الكبيرة =====
// الستايل = (الهدف: شخص / منتج / سيارة) × (المشهد) × (أسلوب التصوير)
// لإضافة مشهد جديد: أضف سطراً ['id', 'الاسم العربي', 'English scene description'] داخل أي قسم.
// لإضافة قسم جديد: أضف عنصراً جديداً في GROUPS.
// السيارات: أضف 'car' في subjects للقسم إذا المشهد يناسب تصوير سيارة.

const P = ['person', 'product'];
const PC = ['person', 'product', 'car'];

export const SUBJECTS = [
  { id: 'person',  label: 'أشخاص' },
  { id: 'product', label: 'منتجات' },
  { id: 'car',     label: 'سيارات' }
];

export const VARIANTS = [
  ['day',       'نهار ناعم',      'soft natural daylight'],
  ['golden',    'الساعة الذهبية', 'warm golden hour sunlight with long soft shadows'],
  ['night',     'ليلي',           'night time with warm ambient lights and soft bokeh'],
  ['sunny',     'مشمس',           'bright sunny day with crisp vivid colors'],
  ['overcast',  'غائم هادئ',      'soft diffused overcast light, calm mood'],
  ['luxury',    'فاخر',           'luxurious premium styling with rich materials and elegant details'],
  ['minimal',   'مينيمال',        'minimalist clean uncluttered composition'],
  ['cinematic', 'سينمائي',        'cinematic lighting with dramatic contrast and a film look'],
  ['vibrant',   'ألوان زاهية',    'vibrant saturated colors and energetic mood'],
  ['vintage',   'كلاسيكي دافئ',   'vintage warm tones with subtle classic film grain'],
  ['bw',        'أبيض وأسود',     'elegant black and white photography'],
  ['wide',      'لقطة واسعة',     'wide environmental shot showing more of the surroundings']
];

export const GROUPS = [
  { id: 'offices', label: 'مكاتب وشركات', subjects: P, scenes: [
    ['open_office', 'مكتب مفتوح حديث', 'a bright modern open-plan office with desks and plants'],
    ['ceo_office', 'مكتب المدير', 'a luxurious CEO office with a large wooden desk and city view windows'],
    ['meeting_room', 'قاعة اجتماعات', 'a modern glass meeting room with a long table'],
    ['coworking', 'مساحة عمل مشتركة', 'a trendy coworking space with industrial design'],
    ['startup', 'شركة ناشئة', 'a colorful creative startup office'],
    ['reception', 'استقبال شركة', 'an elegant corporate reception lobby with a marble desk'],
    ['skyscraper', 'برج إداري', 'a high-rise office with floor-to-ceiling windows over the skyline'],
    ['home_office', 'مكتب منزلي', 'a cozy stylish home office with bookshelves'],
    ['bank', 'فرع بنك', 'a modern bank branch interior'],
    ['law_firm', 'مكتب محاماة', 'a classic law firm office with a library of books'],
    ['architect', 'مكتب هندسي', 'an architecture studio with blueprints and models'],
    ['call_center', 'مركز خدمة عملاء', 'a modern customer service center'],
    ['conference', 'مؤتمر ومنصة', 'a large business conference stage with screens'],
    ['boardroom', 'قاعة مجلس إدارة', 'a premium boardroom with leather chairs']
  ]},
  { id: 'kitchens', label: 'مطابخ', subjects: P, scenes: [
    ['white_kitchen', 'مطبخ أبيض حديث', 'a modern white kitchen with clean countertops'],
    ['marble_kitchen', 'مطبخ رخام فاخر', 'a luxury kitchen with marble island and gold fixtures'],
    ['wood_kitchen', 'مطبخ خشبي ريفي', 'a rustic wooden farmhouse kitchen'],
    ['industrial_kitchen', 'مطبخ صناعي', 'an industrial kitchen with concrete and black metal'],
    ['arabic_kitchen', 'مطبخ عربي تقليدي', 'a traditional Arabic kitchen with copper pots and patterned tiles'],
    ['chef_kitchen', 'مطبخ مطعم احترافي', 'a professional stainless steel restaurant kitchen'],
    ['island_kitchen', 'مطبخ بجزيرة وسطية', 'a spacious kitchen with a large central island and pendant lights'],
    ['black_kitchen', 'مطبخ أسود مينيمال', 'a minimalist matte black kitchen'],
    ['scandi_kitchen', 'مطبخ إسكندنافي', 'a Scandinavian kitchen with light wood and white tones'],
    ['outdoor_kitchen', 'مطبخ خارجي وشواء', 'an outdoor garden kitchen with a barbecue grill'],
    ['green_kitchen', 'مطبخ أخضر عصري', 'a modern kitchen with sage green cabinets'],
    ['small_kitchen', 'مطبخ شقة صغير', 'a compact stylish apartment kitchen']
  ]},
  { id: 'facades', label: 'واجهات تجارية', subjects: P, scenes: [
    ['street_shop', 'واجهة محل بالشارع', 'in front of a stylish shop storefront on a city street'],
    ['mall_front', 'واجهة محل في مول', 'in front of a modern shopping mall storefront'],
    ['restaurant_front', 'واجهة مطعم', 'in front of an inviting restaurant facade'],
    ['cafe_terrace', 'تراس كافيه', 'at a charming cafe terrace facade with outdoor seating'],
    ['boutique_front', 'واجهة بوتيك فاخر', 'in front of a luxury fashion boutique facade'],
    ['supermarket_front', 'مدخل سوبرماركت', 'at a bright supermarket entrance'],
    ['hotel_entrance', 'مدخل فندق', 'at a grand five-star hotel entrance'],
    ['tower_entrance', 'مدخل برج تجاري', 'at the glass entrance of a commercial tower'],
    ['neon_shop', 'محل بأضواء نيون', 'in front of a shop with glowing neon signs'],
    ['souq_front', 'دكان في سوق شعبي', 'in front of a traditional souq shop'],
    ['showroom_front', 'واجهة معرض', 'in front of a large glass showroom facade'],
    ['popup_store', 'متجر مؤقت', 'at a trendy pop-up store booth']
  ]},
  { id: 'cities', label: 'مدن', subjects: PC, scenes: [
    ['dubai', 'دبي', 'Dubai with the modern skyline in the background'],
    ['riyadh', 'الرياض', 'Riyadh with its modern towers in the background'],
    ['doha', 'الدوحة', 'the Doha corniche with the West Bay skyline'],
    ['kuwait', 'الكويت', 'Kuwait City waterfront'],
    ['baghdad', 'بغداد', 'Baghdad by the Tigris river with city lights'],
    ['erbil', 'أربيل', 'Erbil with its historic citadel in the background'],
    ['cairo', 'القاهرة', 'Cairo along the Nile river'],
    ['amman', 'عمّان', 'Amman with its hills and stone buildings'],
    ['beirut', 'بيروت', 'the Beirut seaside corniche'],
    ['muscat', 'مسقط', 'Muscat with mountains and the sea'],
    ['manama', 'المنامة', 'Manama modern waterfront'],
    ['marrakech', 'مراكش', 'Marrakech old city with warm red walls'],
    ['istanbul', 'إسطنبول', 'Istanbul by the Bosphorus'],
    ['paris', 'باريس', 'a classic Paris street with Haussmann buildings'],
    ['london', 'لندن', 'a classic London street'],
    ['new_york', 'نيويورك', 'a busy New York City street'],
    ['tokyo', 'طوكيو', 'a vibrant Tokyo street'],
    ['singapore', 'سنغافورة', 'Singapore Marina Bay waterfront'],
    ['rome', 'روما', 'an old Rome street with classic architecture'],
    ['old_town', 'مدينة قديمة أوروبية', 'a cobblestone old European town street']
  ]},
  { id: 'weather', label: 'الطقس والفصول', subjects: PC, scenes: [
    ['snow', 'ثلج وشتاء', 'a snowy winter landscape with falling snowflakes'],
    ['rain_street', 'شارع ممطر', 'a rainy city street with reflections on wet ground'],
    ['autumn', 'خريف وأوراق ملونة', 'an autumn park with orange and red leaves'],
    ['spring', 'ربيع وأزهار', 'a spring garden full of blossoming flowers'],
    ['summer', 'صيف مشمس', 'a bright summer day with blue sky'],
    ['fog', 'ضباب صباحي', 'a misty foggy morning'],
    ['desert_haze', 'غبار صحراوي ذهبي', 'a desert with soft golden dusty haze'],
    ['storm_sky', 'سماء عاصفة', 'under a dramatic stormy sky'],
    ['rainbow', 'قوس قزح', 'a landscape with a rainbow after the rain'],
    ['starry', 'ليلة نجوم', 'under a clear starry night sky'],
    ['sunset_sky', 'غروب ملوّن', 'under a colorful sunset sky'],
    ['winter_cabin', 'شتاء دافئ', 'a cozy winter scene with warm lights']
  ]},
  { id: 'nature', label: 'طبيعة', subjects: PC, scenes: [
    ['forest', 'غابة خضراء', 'a lush green forest'],
    ['mountain', 'جبال', 'a majestic mountain landscape'],
    ['waterfall', 'شلال', 'beside a beautiful waterfall'],
    ['dunes', 'كثبان رملية', 'golden desert sand dunes'],
    ['oasis', 'واحة نخيل', 'a desert oasis with palm trees'],
    ['flower_field', 'حقل زهور', 'a colorful flower field'],
    ['lake', 'بحيرة', 'a calm lake with mirror reflections'],
    ['canyon', 'وادي صخري', 'a dramatic rocky canyon'],
    ['wheat', 'حقل قمح', 'a golden wheat field'],
    ['bamboo', 'غابة خيزران', 'a bamboo forest'],
    ['cherry', 'أشجار الكرز', 'a park with cherry blossom trees'],
    ['green_hills', 'تلال خضراء', 'rolling green hills'],
    ['river', 'نهر', 'beside a flowing river'],
    ['cave', 'كهف', 'inside a scenic cave with light rays']
  ]},
  { id: 'sea', label: 'بحر وشواطئ', subjects: PC, scenes: [
    ['beach', 'شاطئ رملي', 'a sandy tropical beach with turquoise water'],
    ['yacht', 'يخت', 'on the deck of a luxury yacht'],
    ['marina', 'مارينا', 'a marina with boats'],
    ['pier', 'رصيف بحري', 'on a wooden sea pier'],
    ['cliff_sea', 'منحدر على البحر', 'on a cliff overlooking the sea'],
    ['beach_cafe', 'كافيه شاطئ', 'at a relaxed beach cafe'],
    ['lighthouse', 'منارة', 'near a coastal lighthouse'],
    ['infinity_pool', 'مسبح لا نهائي', 'by an infinity pool overlooking the ocean'],
    ['island', 'جزيرة استوائية', 'a tropical island with palm trees'],
    ['corniche', 'كورنيش', 'on a seaside corniche promenade']
  ]},
  { id: 'interiors', label: 'ديكور داخلي', subjects: P, scenes: [
    ['living_modern', 'صالة حديثة', 'a modern living room'],
    ['majlis', 'مجلس عربي فاخر', 'a luxurious Arabic majlis with floor cushions and ornate details'],
    ['bedroom', 'غرفة نوم', 'an elegant bedroom'],
    ['minimal_apt', 'شقة مينيمال', 'a minimalist apartment'],
    ['palace_hall', 'قاعة قصر كلاسيكية', 'a classic palace hall with columns and chandeliers'],
    ['scandi_living', 'صالة إسكندنافية', 'a Scandinavian living room'],
    ['boho', 'غرفة بوهيمية', 'a boho style room with plants and rattan'],
    ['home_library', 'مكتبة منزلية', 'a home library with tall bookshelves'],
    ['dining', 'غرفة طعام', 'an elegant dining room'],
    ['cinema_room', 'سينما منزلية', 'a home cinema room'],
    ['balcony', 'بلكونة بإطلالة', 'a balcony with a city view'],
    ['staircase', 'درج فيلا', 'a grand villa staircase'],
    ['bathroom', 'حمام فاخر', 'a luxury spa-like bathroom'],
    ['kids_room', 'غرفة أطفال', 'a cheerful kids room'],
    ['japandi', 'ديكور جابندي', 'a calm Japandi style interior'],
    ['loft', 'لوفت صناعي', 'an industrial loft with brick walls']
  ]},
  { id: 'cars', label: 'سيارات', subjects: ['car', 'person', 'product'], scenes: [
    ['car_showroom', 'معرض سيارات فاخر', 'a luxury car showroom with polished floors'],
    ['mountain_road', 'طريق جبلي', 'a winding mountain road'],
    ['desert_road', 'طريق صحراوي', 'a straight desert highway'],
    ['city_night', 'شارع مدينة ليلاً', 'a city street at night with light trails'],
    ['coastal_road', 'طريق ساحلي', 'a coastal highway by the sea'],
    ['studio_car', 'استوديو سيارات', 'a dark professional car photo studio with softbox lights'],
    ['wet_street', 'شارع مبلل', 'a wet reflective street after rain'],
    ['racetrack', 'حلبة سباق', 'a racing circuit track'],
    ['rooftop_parking', 'موقف على سطح', 'a rooftop parking with skyline view'],
    ['offroad', 'طرق وعرة', 'an off-road desert trail'],
    ['forest_road', 'طريق غابة', 'a road through a forest'],
    ['garage', 'كراج فاخر', 'a luxury private garage'],
    ['tunnel', 'نفق مضاء', 'a modern illuminated tunnel'],
    ['bridge', 'جسر', 'on a modern bridge']
  ]},
  { id: 'shops', label: 'محلات ومتاجر', subjects: P, scenes: [
    ['clothing_store', 'محل ملابس', 'inside a stylish clothing boutique'],
    ['perfume_store', 'محل عطور', 'inside an elegant perfume shop'],
    ['jewelry_store', 'محل مجوهرات', 'inside a luxury jewelry store'],
    ['electronics_store', 'محل إلكترونيات', 'inside a modern electronics store'],
    ['bakery', 'مخبز', 'inside a warm artisan bakery'],
    ['flower_shop', 'محل ورد', 'inside a flower shop'],
    ['bookstore', 'مكتبة كتب', 'inside a cozy bookstore'],
    ['barbershop', 'صالون حلاقة', 'inside a modern barbershop'],
    ['beauty_salon', 'صالون تجميل', 'inside a chic beauty salon'],
    ['supermarket', 'سوبرماركت', 'in a bright supermarket aisle'],
    ['phone_shop', 'محل موبايلات', 'inside a mobile phone shop'],
    ['furniture_store', 'معرض أثاث', 'inside a furniture showroom'],
    ['gift_shop', 'محل هدايا', 'inside a gift shop'],
    ['abaya_store', 'محل عبايات', 'inside an elegant abaya boutique'],
    ['shoe_store', 'محل أحذية', 'inside a modern shoe store'],
    ['optical', 'محل نظارات', 'inside an optical eyewear store'],
    ['sweets_shop', 'محل حلويات', 'inside an oriental sweets shop'],
    ['toy_store', 'محل ألعاب', 'inside a colorful toy store']
  ]},
  { id: 'food', label: 'مطاعم وكافيهات', subjects: P, scenes: [
    ['cozy_cafe', 'كافيه دافئ', 'inside a cozy cafe'],
    ['coffee_bar', 'بار قهوة مختصة', 'at a specialty coffee bar with espresso machine'],
    ['fine_dining', 'مطعم راقٍ', 'inside a fine dining restaurant'],
    ['fast_food', 'مطعم وجبات سريعة', 'inside a modern fast food restaurant'],
    ['rooftop_rest', 'مطعم على السطح', 'at a rooftop restaurant with skyline view'],
    ['arabic_rest', 'مطعم عربي', 'inside a traditional Arabic restaurant'],
    ['dessert_shop', 'محل حلى', 'inside a pastel dessert shop'],
    ['juice_bar', 'محل عصائر', 'at a fresh juice bar with fruits'],
    ['food_truck', 'عربة أكل', 'next to a trendy food truck'],
    ['buffet', 'بوفيه فندق', 'at a hotel buffet'],
    ['sushi_bar', 'مطعم آسيوي', 'inside an Asian restaurant'],
    ['pizzeria', 'مطعم بيتزا', 'inside a pizzeria with a wood-fired oven'],
    ['tea_house', 'مقهى شاي تقليدي', 'inside a traditional tea house']
  ]},
  { id: 'travel', label: 'فنادق وسفر', subjects: PC, scenes: [
    ['hotel_lobby', 'لوبي فندق فاخر', 'in a luxury hotel lobby'],
    ['hotel_suite', 'جناح فندقي', 'in a luxury hotel suite'],
    ['resort_pool', 'منتجع ومسبح', 'at a resort pool with palm trees'],
    ['desert_camp', 'مخيم صحراوي', 'at a luxury desert camp at dusk'],
    ['mountain_lodge', 'شاليه جبلي', 'at a cozy mountain lodge'],
    ['airport', 'مطار', 'in a modern airport terminal'],
    ['private_jet', 'طائرة خاصة', 'inside a private jet cabin'],
    ['train_station', 'محطة قطار', 'at a grand train station'],
    ['cruise', 'سفينة سياحية', 'on a cruise ship deck'],
    ['old_hotel', 'فندق تراثي', 'in a heritage boutique hotel courtyard']
  ]},
  { id: 'heritage', label: 'تراث عربي', subjects: PC, scenes: [
    ['old_souq', 'سوق قديم', 'in an old traditional Arabian souq'],
    ['courtyard', 'بيت تراثي بفناء', 'in a traditional courtyard house'],
    ['mosque_arch', 'عمارة إسلامية', 'with elegant Islamic architecture and arches in the background'],
    ['calligraphy', 'جدار خط عربي', 'in front of a wall with Arabic calligraphy art'],
    ['palm_farm', 'مزرعة نخيل', 'in a date palm farm'],
    ['falcon_desert', 'صحراء وصقور', 'in the desert with a falcon perched nearby'],
    ['camels', 'جمال في الصحراء', 'in the desert with camels in the background'],
    ['heritage_village', 'قرية تراثية', 'in a heritage mud-brick village'],
    ['andalusian', 'أقواس أندلسية', 'with Andalusian arches and patterned tiles'],
    ['bedouin_tent', 'خيمة بدوية', 'inside a traditional Bedouin tent'],
    ['dhow', 'قارب خشبي (داو)', 'beside a traditional wooden dhow boat'],
    ['mashrabiya', 'مشربيات', 'near wooden mashrabiya windows with patterned light']
  ]},
  { id: 'occasions', label: 'مناسبات وطقوس', subjects: P, scenes: [
    ['ramadan_night', 'ليالي رمضان', 'in a Ramadan night setting with glowing lanterns'],
    ['iftar', 'مائدة إفطار', 'at a beautifully set iftar table'],
    ['eid', 'العيد', 'at a joyful Eid celebration with festive decorations'],
    ['wedding_hall', 'قاعة أعراس', 'in an elegant wedding hall with flowers'],
    ['engagement', 'حفلة خطوبة', 'at an engagement party with floral decor'],
    ['graduation_cer', 'حفل تخرج', 'at a graduation ceremony'],
    ['birthday', 'عيد ميلاد', 'at a birthday party with balloons'],
    ['national_day', 'اليوم الوطني', 'at a national day celebration with flags and fireworks'],
    ['new_year', 'رأس السنة', 'at a new year celebration with fireworks'],
    ['henna', 'ليلة حنة', 'at a traditional henna night with colorful decor'],
    ['family_majlis', 'تجمع عائلي', 'at a warm family gathering in a majlis'],
    ['baby_shower', 'استقبال مولود', 'at a baby celebration with pastel decorations'],
    ['mothers_day', 'عيد الأم', 'in a soft floral Mother\'s Day setting'],
    ['hajj_season', 'موسم الحج والعمرة', 'in a respectful serene spiritual travel setting with white tones']
  ]},
  { id: 'sports', label: 'رياضة ولياقة', subjects: P, scenes: [
    ['gym', 'نادي رياضي', 'in a modern gym'],
    ['stadium', 'ملعب كرة قدم', 'in a football stadium'],
    ['running', 'مضمار جري', 'on a running track'],
    ['yoga', 'استوديو يوغا', 'in a calm yoga studio'],
    ['tennis', 'ملعب تنس', 'on a tennis court'],
    ['boxing', 'حلبة ملاكمة', 'in a boxing gym ring'],
    ['swimming', 'مسبح أولمبي', 'by an olympic swimming pool'],
    ['cycling', 'ركوب دراجات', 'on a scenic cycling road'],
    ['golf', 'ملعب غولف', 'on a green golf course'],
    ['padel', 'ملعب بادل', 'on a padel court'],
    ['basketball', 'ملعب كرة سلة', 'on a basketball court'],
    ['horse_riding', 'فروسية', 'at an equestrian stable with horses']
  ]},
  { id: 'education', label: 'تعليم', subjects: P, scenes: [
    ['campus', 'حرم جامعي', 'on a university campus'],
    ['classroom', 'صف دراسي', 'in a modern classroom'],
    ['library', 'مكتبة عامة', 'in a grand library'],
    ['science_lab', 'مختبر علوم', 'in a science laboratory'],
    ['lecture_hall', 'قاعة محاضرات', 'in a lecture hall'],
    ['kindergarten', 'روضة أطفال', 'in a colorful kindergarten classroom'],
    ['training_room', 'قاعة تدريب', 'in a corporate training room'],
    ['study_desk', 'مكتب دراسة', 'at a tidy study desk']
  ]},
  { id: 'health', label: 'طب وصحة', subjects: P, scenes: [
    ['clinic', 'عيادة', 'in a modern medical clinic'],
    ['hospital', 'مستشفى', 'in a bright hospital corridor'],
    ['dental', 'عيادة أسنان', 'in a modern dental clinic'],
    ['pharmacy', 'صيدلية', 'inside a modern pharmacy'],
    ['medical_lab', 'مختبر طبي', 'in a medical laboratory'],
    ['spa', 'سبا واسترخاء', 'in a calm wellness spa'],
    ['physio', 'مركز علاج طبيعي', 'in a physiotherapy center'],
    ['vet', 'عيادة بيطرية', 'in a friendly veterinary clinic']
  ]},
  { id: 'industry', label: 'صناعة وعمل ميداني', subjects: PC, scenes: [
    ['factory', 'مصنع', 'on a modern factory floor'],
    ['warehouse', 'مستودع', 'in a large warehouse with shelves'],
    ['construction', 'موقع بناء', 'at a construction site'],
    ['oil_field', 'حقل نفط', 'at an oil field'],
    ['workshop', 'ورشة', 'in a workshop with tools'],
    ['solar_farm', 'مزرعة طاقة شمسية', 'at a solar panel farm'],
    ['port', 'ميناء حاويات', 'at a shipping container port'],
    ['farm', 'مزرعة', 'on a green farm'],
    ['greenhouse', 'بيت زراعي', 'inside a greenhouse'],
    ['car_service', 'مركز صيانة سيارات', 'in a clean car service center']
  ]},
  { id: 'tech', label: 'تقنية ومستقبل', subjects: PC, scenes: [
    ['tech_lab', 'مختبر تقني', 'in a futuristic technology lab'],
    ['server_room', 'غرفة سيرفرات', 'in a server room with blue lights'],
    ['cyberpunk', 'شارع سايبربنك', 'in a neon cyberpunk city street'],
    ['led_studio', 'استوديو شاشات', 'in a studio with large LED screens'],
    ['vr', 'عالم افتراضي', 'in an abstract virtual reality space'],
    ['robotics', 'مختبر روبوتات', 'in a robotics lab'],
    ['hologram', 'خلفية هولوغرام', 'in front of a glowing holographic background'],
    ['space', 'فضاء', 'in a futuristic space station with Earth in view']
  ]},
  { id: 'studio', label: 'استوديو تصوير', subjects: PC, scenes: [
    ['st_white', 'استوديو أبيض', 'a pure white seamless photo studio'],
    ['st_black', 'استوديو أسود', 'a black studio with dramatic spotlight'],
    ['st_grey', 'استوديو رمادي', 'a neutral grey studio backdrop'],
    ['st_beige', 'استوديو بيج', 'a warm beige studio backdrop'],
    ['st_pink', 'خلفية وردية', 'a soft pink studio backdrop'],
    ['st_blue', 'خلفية زرقاء', 'a deep blue studio backdrop'],
    ['st_green', 'خلفية خضراء', 'a sage green studio backdrop'],
    ['st_yellow', 'خلفية صفراء', 'a sunny yellow studio backdrop'],
    ['st_orange', 'خلفية برتقالية', 'a warm orange studio backdrop'],
    ['st_purple', 'خلفية بنفسجية', 'a rich purple studio backdrop'],
    ['st_red', 'خلفية حمراء', 'a bold red studio backdrop'],
    ['st_gradient', 'خلفية متدرجة', 'a smooth color gradient studio backdrop'],
    ['st_canvas', 'خلفية قماش فني', 'a hand-painted textured canvas backdrop'],
    ['st_highkey', 'إضاءة ساطعة', 'a bright high-key studio'],
    ['st_lowkey', 'إضاءة خافتة', 'a moody low-key studio'],
    ['st_window', 'ضوء نافذة', 'a studio with soft window light']
  ]},
  { id: 'art', label: 'فن وإبداع', subjects: P, scenes: [
    ['gallery', 'معرض فني', 'in a modern art gallery'],
    ['painting_studio', 'مرسم', 'in a painter\'s studio'],
    ['music_studio', 'استوديو موسيقى', 'in a recording studio'],
    ['theatre', 'مسرح', 'on a theatre stage with spotlights'],
    ['museum', 'متحف', 'in a grand museum hall'],
    ['graffiti', 'جدار غرافيتي', 'in front of a colorful graffiti wall'],
    ['pottery', 'ورشة فخار', 'in a pottery workshop'],
    ['podcast', 'استوديو بودكاست', 'in a podcast studio with microphones'],
    ['photo_set', 'كواليس تصوير', 'on a professional photo shoot set'],
    ['tv_studio', 'استوديو تلفزيون', 'in a television news studio']
  ]},
  { id: 'transport', label: 'مواصلات', subjects: P, scenes: [
    ['metro', 'مترو', 'in a modern metro station'],
    ['plane_cabin', 'داخل طائرة', 'inside an airplane cabin by the window'],
    ['train_inside', 'داخل قطار', 'inside a modern train'],
    ['bus_stop', 'موقف باص', 'at a modern bus stop'],
    ['taxi_street', 'شارع وتاكسي', 'on a city street with taxis'],
    ['harbor_ferry', 'عبّارة', 'on a ferry crossing the water']
  ]},
  { id: 'realestate', label: 'عقارات', subjects: PC, scenes: [
    ['villa', 'فيلا حديثة', 'in front of a modern luxury villa'],
    ['apartment_bldg', 'عمارة سكنية', 'in front of a modern apartment building'],
    ['penthouse', 'بنتهاوس', 'on a penthouse terrace with skyline view'],
    ['garden', 'حديقة منزل', 'in a beautiful home garden'],
    ['pool_villa', 'فيلا بمسبح', 'by a villa swimming pool'],
    ['compound', 'مجمع سكني', 'in a green residential compound street'],
    ['farmhouse', 'استراحة ريفية', 'at a countryside farmhouse'],
    ['chalet', 'شاليه', 'at a seaside chalet']
  ]},
  { id: 'public', label: 'حدائق وأماكن عامة', subjects: PC, scenes: [
    ['city_park', 'حديقة عامة', 'in a city park'],
    ['botanical', 'حديقة نباتية', 'in a botanical garden'],
    ['rooftop_garden', 'حديقة سطح', 'in a rooftop garden'],
    ['fountain', 'ساحة نافورة', 'in a plaza with a fountain'],
    ['boulevard', 'ممشى', 'on a lively boulevard promenade'],
    ['mall_inside', 'داخل مول', 'inside a modern shopping mall'],
    ['old_street', 'شارع تاريخي', 'on a historic street'],
    ['market', 'سوق خضار', 'at a colorful fresh market']
  ]},
  { id: 'luxury', label: 'فخامة', subjects: PC, scenes: [
    ['gold_hall', 'قاعة ذهب ورخام', 'in a hall of gold and marble'],
    ['ballroom', 'قاعة ثريات', 'in a ballroom with crystal chandeliers'],
    ['velvet_lounge', 'صالة مخملية', 'in a velvet lounge'],
    ['yacht_interior', 'داخل يخت', 'inside a luxury yacht'],
    ['supercar_garage', 'كراج سيارات خارقة', 'in a supercar garage'],
    ['penthouse_night', 'بنتهاوس ليلاً', 'in a penthouse with night city view'],
    ['royal_majlis', 'مجلس ملكي', 'in a royal majlis with ornate gold details'],
    ['private_club', 'نادٍ خاص', 'in an exclusive private members club']
  ]},
  { id: 'surfaces', label: 'خلفيات وأسطح', subjects: P, scenes: [
    ['marble_surface', 'رخام', 'on a white marble surface'],
    ['wood_surface', 'خشب', 'on a warm wooden surface'],
    ['concrete', 'خرسانة', 'against a raw concrete wall'],
    ['brick', 'طوب', 'against a red brick wall'],
    ['terrazzo', 'تيرازو', 'on a terrazzo surface'],
    ['tiles', 'بلاط مزخرف', 'on patterned decorative tiles'],
    ['plants_wall', 'جدار نباتات', 'against a lush green plant wall'],
    ['mirror_arch', 'قوس مرآة', 'in front of an arched mirror'],
    ['pastel_shapes', 'أشكال باستيل', 'with soft pastel geometric shapes'],
    ['water_surface', 'سطح ماء', 'on a reflective water surface with ripples'],
    ['sand_surface', 'رمل وأحجار', 'on sand with smooth stones'],
    ['fabric', 'قماش حريري', 'on flowing silk fabric'],
    ['podium', 'منصة عرض', 'on an elegant display podium'],
    ['ice', 'ثلج وجليد', 'on ice with frosty details']
  ]},
  { id: 'night', label: 'ليل وأضواء', subjects: PC, scenes: [
    ['city_bokeh', 'أضواء المدينة', 'with blurred city lights bokeh'],
    ['neon', 'أضواء نيون', 'with colorful neon lights'],
    ['lantern_alley', 'زقاق فوانيس', 'in an alley with hanging lanterns'],
    ['fairy_lights', 'أضواء زينة', 'with warm fairy lights'],
    ['candles', 'شموع', 'with soft candlelight'],
    ['fireworks', 'ألعاب نارية', 'with fireworks in the night sky'],
    ['moonlight', 'ضوء القمر', 'under bright moonlight'],
    ['night_market', 'سوق ليلي', 'at a lively night market']
  ]}
];

// ===== بناء الوصف النهائي =====
const KEEP_FACE = 'Keep the exact same person, same face, same identity and facial features. Photorealistic, high detail, natural skin texture.';
const KEEP_PRODUCT = 'Keep the exact same product: same shape, colors, logo, label and text. Do not add or change any text or features on the product. Photorealistic.';
const KEEP_CAR = 'Keep the exact same car: same make, model, color, body shape, wheels and details. Do not add readable license plate text. Photorealistic.';

const TEMPLATE = {
  person: (scene, v) => `Place this exact person ${scene}. ${cap(v)}. The person wears tasteful modest attire suitable for the setting; if the person wears a hijab, keep it fully. Natural pose, realistic lighting and perspective matching the scene, professional photo. ${KEEP_FACE}`,
  product: (scene, v) => `Place this exact product ${scene}, as the clear hero of the image. ${cap(v)}. Professional advertising photo with realistic shadows, reflections and scale. ${KEEP_PRODUCT}`,
  car: (scene, v) => `Place this exact car ${scene}. ${cap(v)}. Professional automotive photography with realistic reflections, shadows and ground contact. ${KEEP_CAR}`
};
const cap = s => s[0].toUpperCase() + s.slice(1);
// الوصف الإنجليزي يبدأ بـ "a ..." أو "in ..." أو "on ..." ، نضيف "in" إذا لزم
const where = en => /^(in|on|at|by|beside|near|under|inside|with|against|in front of|next to)\b/.test(en) ? en : `in ${en}`;

const sceneIndex = new Map();
for (const g of GROUPS) for (const [id, ar, en] of g.scenes) {
  if (sceneIndex.has(id)) throw new Error(`Duplicate scene id: ${id}`);
  sceneIndex.set(id, { id, ar, en, group: g });
}
const variantIndex = new Map(VARIANTS.map(([id, ar, en]) => [id, { id, ar, en }]));

// id بصيغة g:subject:scene:variant
export function buildStyle(id) {
  const [g, subject, sceneId, variantId] = String(id).split(':');
  if (g !== 'g') return null;
  const scene = sceneIndex.get(sceneId), v = variantIndex.get(variantId);
  if (!scene || !v || !TEMPLATE[subject] || !scene.group.subjects.includes(subject)) return null;
  return { id, subject, label: `${scene.ar} · ${v.ar}`, prompt: TEMPLATE[subject](where(scene.en), v.en) };
}

// نسخة مختصرة ترسل للواجهة (بدون الأوصاف الإنجليزية)
export const publicCatalog = {
  subjects: SUBJECTS,
  variants: VARIANTS.map(([id, ar]) => [id, ar]),
  groups: GROUPS.map(g => ({ id: g.id, label: g.label, subjects: g.subjects, scenes: g.scenes.map(([id, ar]) => [id, ar]) }))
};

export function stats() {
  let categories = 0;
  for (const g of GROUPS) categories += g.scenes.length * g.subjects.length;
  return { groups: GROUPS.length, scenes: sceneIndex.size, categories, styles: categories * VARIANTS.length };
}
