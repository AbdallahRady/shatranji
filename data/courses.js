/* كورسات: مسار كامل مرتّب من الصفر للمتقدم. كل وحدة دروس + تمارين + كويز */
export const COURSES = [
  {
    id: 'start',
    title: 'من الصفر للعب',
    level: 'مبتدئ',
    tag: 'ابدأ هنا',
    blurb: 'لو عمرك ما حرّكت قطعة، المسار ده بيوصلك تلعب مباراة كاملة من غير ما حد يساعدك.',
    minutes: 55,
    units: [
      {
        title: 'الرقعة والقطع',
        note: 'تعرف اسم كل مربع وحركة كل قطعة.',
        items: [
          { t: 'lesson', id: 'board' },
          { t: 'lesson', id: 'pawn' },
          { t: 'lesson', id: 'knight' },
          { t: 'lesson', id: 'bishop' },
          { t: 'lesson', id: 'queen' },
          { t: 'quiz', id: 'q1' },
        ],
      },
      {
        title: 'قواعد المباراة',
        note: 'الأكل، الكش، المات، التبييت، والترقية.',
        items: [
          { t: 'lesson', id: 'capture' },
          { t: 'lesson', id: 'check' },
          { t: 'lesson', id: 'mate' },
          { t: 'lesson', id: 'castle' },
          { t: 'lesson', id: 'promotion' },
          { t: 'quiz', id: 'q2' },
        ],
      },
      {
        title: 'أول تكتيكات',
        note: 'تكسب قطع من غير ما تخسر حاجة.',
        items: [
          { t: 'lesson', id: 'fork' },
          { t: 'puzzle', id: 'p1' },
          { t: 'puzzle', id: 'p2' },
          { t: 'puzzle', id: 'p6' },
          { t: 'puzzle', id: 'p7' },
          { t: 'quiz', id: 'q3' },
        ],
      },
    ],
  },
  {
    id: 'plan',
    title: 'خطط ومتوسط',
    level: 'متوسط',
    tag: 'الخطوة الجاية',
    blurb: 'بتعرف تحرك القطع، بس مش عارف تلعب إيه بعد النقلة العاشرة. المسار ده بيعلّمك الخطة.',
    minutes: 70,
    units: [
      {
        title: 'الافتتاحية بمنطق',
        note: 'مبادئ بتحفظها مرة وتستخدمها كل مباراة.',
        items: [
          { t: 'lesson', id: 'opening' },
          { t: 'puzzle', id: 'p11' },
          { t: 'book', id: 'fundamentals' },
          { t: 'quiz', id: 'q4' },
        ],
      },
      {
        title: 'حساب التكتيك',
        note: 'تشوف الشوكة والقرص قبل ما ييجوا عليك.',
        items: [
          { t: 'puzzle', id: 'p8' },
          { t: 'puzzle', id: 'p9' },
          { t: 'puzzle', id: 'p10' },
          { t: 'puzzle', id: 'p12' },
          { t: 'quiz', id: 'q5' },
        ],
      },
      {
        title: 'راجع مبارياتك',
        note: 'المراجعة هي أسرع طريقة تتقدم.',
        items: [
          { t: 'book', id: 'strategy' },
          { t: 'link', href: '#/analyze', title: 'حلّل مباراة لعبتها', note: 'الصق PGN وشوف الغلطات' },
        ],
      },
    ],
  },
  {
    id: 'adv',
    title: 'المستوى المتقدم',
    level: 'متقدم',
    tag: 'لما تحس إنك واقف',
    blurb: 'كش مات في نقلتين، نهايات، وقرارات تحت ضغط. الحاجات اللي بتفرق في التقييم.',
    minutes: 85,
    units: [
      {
        title: 'كش مات في نقلتين',
        note: 'حساب خطوتين قدام بالظبط.',
        items: [
          { t: 'puzzle', id: 'p13' },
          { t: 'puzzle', id: 'p14' },
          { t: 'puzzle', id: 'p15' },
          { t: 'puzzle', id: 'p16' },
          { t: 'quiz', id: 'q6' },
        ],
      },
      {
        title: 'النهايات',
        note: 'الملك بيبقى قطعة قوية. ازاي تستخدمه.',
        items: [
          { t: 'book', id: 'mate3' },
          { t: 'link', href: '#/engine', title: 'جرّب نهاية على المحرك', note: 'اختار وضع واختبر نفسك' },
        ],
      },
      {
        title: 'قرارات تحت ضغط',
        note: 'تلعب مباراة كاملة وتخرج منها بدرس.',
        items: [
          { t: 'book', id: 'code' },
          { t: 'link', href: '#/coaches', title: 'العب مع مدرب', note: 'بوتات بتشرح نقلاتها' },
        ],
      },
    ],
  },
  {
    id: 'tactics-path',
    title: 'التكتيك بيمشي ورا أنماط',
    level: 'متوسط',
    tag: 'لما تحس إنك بتغلط في التكتيك',
    blurb: 'التكتيك مش حفظ مسائل. تلات أنماط بس بتغطي أغلب المباريات، والمسار ده بيدرّبك عليهم بالترتيب.',
    minutes: 45,
    units: [
      {
        title: 'الأنماط التلاتة',
        note: 'القرص، الهجوم المكشوف، والشوكة.',
        items: [
          { t: 'book', id: 'tactics' },
          { t: 'puzzle', id: 'p6' },
          { t: 'quiz', id: 'q3' },
        ],
      },
      {
        title: 'طبق على مسائل',
        note: 'نفس الأنماط في أوضاع مختلفة.',
        items: [
          { t: 'puzzle', id: 'p8' },
          { t: 'puzzle', id: 'p9' },
          { t: 'puzzle', id: 'p12' },
        ],
      },
    ],
  },
  {
    id: 'endgame-path',
    title: 'النهايات اللي بتحسم',
    level: 'متوسط',
    tag: 'لما توصل لنهاية ومتعرفش تكسبها',
    blurb: 'أغلب النقاط اللي بتضيع ببتضيع بعد النقلة الأربعين، مش في الافتتاحية. المسار ده بيخليك تعرف تقفل المباراة.',
    minutes: 50,
    units: [
      {
        title: 'البيدق بيمشي إمتى',
        note: 'الترقية والتجاوز، ومتى البيدق بيبقى خطر حقيقي.',
        items: [
          { t: 'lesson', id: 'promotion' },
          { t: 'puzzle', id: 'p9' },
          { t: 'puzzle', id: 'p10' },
        ],
      },
      {
        title: 'دفتر النهايات',
        note: 'المربع، الملك قدام البيدق، والرخ اللي بيقص الطريق.',
        items: [
          { t: 'book', id: 'endgames' },
          { t: 'link', href: '#/engine', title: 'جرّب نهاية على المحرك', note: 'حط وضع نهاية واختبر نفسك' },
        ],
      },
      {
        title: 'اقفل المباراة',
        note: 'تمارين مات ونهايات تحت ضغط.',
        items: [
          { t: 'puzzle', id: 'p3' },
          { t: 'puzzle', id: 'p12' },
          { t: 'puzzle', id: 'p16' },
          { t: 'quiz', id: 'q6' },
        ],
      },
    ],
  },
  {
    id: 'pawn-path',
    title: 'البيادق بترسم الرقعة',
    level: 'متوسط',
    tag: 'لما تلعب وتلاقي نفسك مش عارف تلعب فين',
    blurb: 'شكل البيادق هو اللي بيقولك خطة كل ناحية. المسار ده بيوريك تلات حالات بتقابلك في أغلب المباريات.',
    minutes: 45,
    units: [
      {
        title: 'دفتر البيادق',
        note: 'بيدق معزول، بيادق مزدوجة، وبيدق حر.',
        items: [
          { t: 'book', id: 'pawns' },
          { t: 'link', href: '#/engine', title: 'جرّب وضع بيدق على المحرك', note: 'شوف البيدق بيعمل إيه لوحده' },
        ],
      },
      {
        title: 'طبق على مسائل',
        note: 'تمارين بتكسب فيها بيدق أو بتوقفه.',
        items: [
          { t: 'puzzle', id: 'p9' },
          { t: 'puzzle', id: 'p10' },
          { t: 'puzzle', id: 'p7' },
        ],
      },
      {
        title: 'البنية في وسط المباراة',
        note: 'الخطة بتبدأ من شكل البيادق.',
        items: [
          { t: 'lesson', id: 'opening' },
          { t: 'quiz', id: 'q4' },
        ],
      },
    ],
  },
  {
    id: 'calc-path',
    title: 'الحساب بترتيب',
    level: 'متقدم',
    tag: 'لما تتوه في الحساب',
    blurb: 'الحساب مش موهبة، الحساب ترتيب: ابدأ بالإجباري، اختار مرشحين قليلين، وبعدين قارن. المسار ده بيدربك على التلات خطوات.',
    minutes: 45,
    units: [
      {
        title: 'دفتر الحساب',
        note: 'كش وأكل وتهديد، مرشحين، ومقارنة.',
        items: [
          { t: 'book', id: 'calc' },
          { t: 'link', href: '#/analyze', title: 'حلّل مباراة وشوف حسابك', note: 'الصق PGN وشوف فين الحساب وقف' },
        ],
      },
      {
        title: 'طبق على مسائل',
        note: 'مسائل محتاجة حساب مش عين بس.',
        items: [
          { t: 'puzzle', id: 'p13' },
          { t: 'puzzle', id: 'p15' },
          { t: 'puzzle', id: 'p8' },
        ],
      },
      {
        title: 'اختبر نفسك',
        note: 'كويز المستوى المتقدم.',
        items: [
          { t: 'quiz', id: 'q6' },
          { t: 'quiz', id: 'q5' },
        ],
      },
    ],
  },
  {
    id: 'attack-path',
    title: 'الهجوم على الملك',
    level: 'متوسط',
    tag: 'لما تحس إنك بتلعب من غير خطة',
    blurb: 'الهجوم مش عشوائية: نقطة ضعف، قطع بتتجمع عليها، وملك بيتخنق. المسار ده بيديك التلات أنماط اللي بتكسب بيها أغلب المباريات.',
    minutes: 40,
    units: [
      {
        title: 'دفتر الهجوم',
        note: 'f7، الصف الأخير، والوزير اللي بيسدّ.',
        items: [
          { t: 'book', id: 'attack' },
          { t: 'link', href: '#/openings', title: 'اختار افتتاحية بتهاجم', note: 'شوف الافتتاحيات اللي بتفتح خطوط الهجوم' },
        ],
      },
      {
        title: 'طبق على مسائل مات',
        note: 'أنماط المات اللي بتتكرر.',
        items: [
          { t: 'puzzle', id: 'p2' },
          { t: 'puzzle', id: 'p12' },
          { t: 'puzzle', id: 'p3' },
        ],
      },
      {
        title: 'اختبر نفسك',
        note: 'كويز المات والقواعد.',
        items: [
          { t: 'quiz', id: 'q2' },
          { t: 'quiz', id: 'q3' },
        ],
      },
    ],
  },
  {
    id: 'defence-path',
    title: 'الدفاع',
    level: 'متوسط',
    tag: 'لما الخصم يهاجم وما تلاقيش حل',
    blurb: 'الدفاع مش هروب، الدفاع ترتيب. المسار ده بيوريك تلات إجابات للكش، إزاي تعمل مربع هروب لملكك قبل ما تحتاجه، وإمتى تاخد القطعة اللي بتوجع.',
    minutes: 35,
    units: [
      {
        title: 'دفتر الدفاع',
        note: 'الكش، الصف الأخير، وخد المهاجم.',
        items: [
          { t: 'book', id: 'def' },
        ],
      },
      {
        title: 'طبق على مسائل',
        note: 'مسائل بتتطلب إنك تلاقي الحل الصح قبل الخسارة.',
        items: [
          { t: 'puzzle', id: 'p5' },
          { t: 'puzzle', id: 'p7' },
          { t: 'puzzle', id: 'p16' },
        ],
      },
      {
        title: 'اختبر نفسك',
        note: 'كويز القواعد والكش.',
        items: [
          { t: 'quiz', id: 'q1' },
          { t: 'quiz', id: 'q3' },
        ],
      },
    ],
  },
];

export const courseById = (id) => COURSES.find((c) => c.id === id) || COURSES[0];
