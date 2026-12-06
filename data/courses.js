/* كورسات: مسار كامل مرتّب من الصفر للمتقدم. كل وحدة دروس + تمارين + كويز */
import { LI_PUZZLES } from '../data/puzzles_li.js';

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
          { t: 'lesson', id: 'notation' },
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
          { t: 'lesson', id: 'draw' },
          { t: 'lesson', id: 'basicmate' },
          { t: 'lesson', id: 'ladder' },
          { t: 'lesson', id: 'castle' },
          { t: 'lesson', id: 'enpassant' },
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
        note: 'تشوف الشوكة والتثبيت قبل ما ييجوا عليك.',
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
        note: 'التثبيت، الهجوم المكشوف، والشوكة.',
        items: [
          { t: 'lesson', id: 'pin' },
          { t: 'lesson', id: 'backrank' },
          { t: 'lesson', id: 'discovered' },
          { t: 'lesson', id: 'smother' },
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
          { t: 'lesson', id: 'opposition' },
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
  {
    id: 'openings-path',
    title: 'أول عشر نقلات',
    level: 'مبتدئ',
    tag: 'لو بتلعب عشوائي في الأول',
    blurb: 'مش محتاج تحفظ افتتاحيات. تلات حاجات بس: خد المركز، طوّر القطع الصغيرة، وبيّت بدري. المسار ده بيمشيك عليهم بالترتيب.',
    minutes: 30,
    units: [
      {
        title: 'دفتر الافتتاحيات',
        note: 'المركز، التطوير، والتبييت.',
        items: [
          { t: 'book', id: 'open' },
          { t: 'link', href: '#/openings', title: 'شوف الافتتاحيات', note: 'رسومات لأشهر الافتتاحيات على الرقعة' },
        ],
      },
      {
        title: 'طبق على مسائل',
        note: 'تمارين على المركز والتطوير.',
        items: [
          { t: 'puzzle', id: 'p1' },
          { t: 'puzzle', id: 'p4' },
        ],
      },
      {
        title: 'اختبر نفسك',
        note: 'كويز الافتتاحية والقواعد.',
        items: [
          { t: 'quiz', id: 'q2' },
          { t: 'quiz', id: 'q4' },
        ],
      },
    ],
  },
  {
    id: 'qend-path',
    title: 'نهايات الوزير',
    level: 'متقدم',
    tag: 'لو بتوصل لنهاية وزير وتضيّعها',
    blurb: 'الوزير أقوى قطعة، وفي النهاية بيبقى أداة مش سحر. المسار ده بيوريك إزاي ملكك يشارك، إزاي الوزير يعمل مات من بعيد، وإزاي تتجنب التعادل.',
    minutes: 35,
    units: [
      {
        title: 'دفتر نهايات الوزير',
        note: 'الملك بيقفل، الوزير بيغطي، والتعادل بيترصد.',
        items: [
          { t: 'book', id: 'qend' },
        ],
      },
      {
        title: 'طبق على مسائل',
        note: 'مسائل مات بتحتاج ترتيب القطع.',
        items: [
          { t: 'puzzle', id: 'p10' },
          { t: 'puzzle', id: 'p11' },
        ],
      },
      {
        title: 'اختبر نفسك',
        note: 'كويز القواعد والنهايات.',
        items: [
          { t: 'quiz', id: 'q5' },
          { t: 'quiz', id: 'q6' },
        ],
      },
    ],
  },
  {
    id: 'trade-path',
    title: 'التبادل',
    level: 'متوسط',
    tag: 'لو بتبادل من غير ما تفكر',
    blurb: 'التبادل قرار مش نقلة. المسار ده بيعلمك تبادل امتى، إزاي تعدّ المهاجمين والمدافعين، وإمتى تشيل القطعة اللي بتضايقك.',
    minutes: 30,
    units: [
      {
        title: 'دفتر التبادل',
        note: 'كسبان؟ بادل. خسران؟ امسك. والحارس والدفاع.',
        items: [
          { t: 'book', id: 'trade' },
        ],
      },
      {
        title: 'طبق على مسائل',
        note: 'تمارين أكل وحساب.',
        items: [
          { t: 'puzzle', id: 'p3' },
          { t: 'puzzle', id: 'p9' },
          { t: 'puzzle', id: 'p13' },
        ],
      },
      {
        title: 'اختبر نفسك',
        note: 'كويز التبادل والقواعد.',
        items: [
          { t: 'quiz', id: 'q4' },
          { t: 'quiz', id: 'q6' },
        ],
      },
    ],
  },
  {
    id: 'rooks-path',
    title: 'الرخين',
    level: 'متوسط',
    tag: 'لو رخينك قاعدين في الأركان',
    blurb: 'الرخ أقوى قطعة بعد الوزير، وأكتر قطعة بتفضل من غير شغل. المسار ده بيفعّل رخينك: العمود المفتوح، الصف السابع، ومات السلم.',
    minutes: 30,
    units: [
      {
        title: 'دفتر الرخين',
        note: 'العمود، الصف السابع، ومات السلم.',
        items: [
          { t: 'book', id: 'rooks' },
        ],
      },
      {
        title: 'طبق على مسائل',
        note: 'تمارين مات وتبادل.',
        items: [
          { t: 'puzzle', id: 'p6' },
          { t: 'puzzle', id: 'p14' },
        ],
      },
      {
        title: 'اختبر نفسك',
        note: 'كويز القطع الثقيلة.',
        items: [
          { t: 'quiz', id: 'q3' },
          { t: 'quiz', id: 'q6' },
        ],
      },
    ],
  },
  {
    id: 'knight-path',
    title: 'الحصان',
    level: 'متوسط',
    tag: 'لو حصانك بيقف في الحرف',
    blurb: 'الحصان أغرب قطعة على الرقعة: بيقفز فوق القطع، وبيكسب مادة بالشوكة. المسار ده بيعلمك الشوكة، المربع المحمي، والمربع الغلط.',
    minutes: 30,
    units: [
      {
        title: 'دفتر الحصان',
        note: 'الشوكة، المربع المحمي، والحرف.',
        items: [
          { t: 'book', id: 'knight' },
        ],
      },
      {
        title: 'طبق على مسائل',
        note: 'مسائل شوكة وكش مزدوج.',
        items: [
          { t: 'puzzle', id: 'p2' },
          { t: 'puzzle', id: 'p8' },
          { t: 'puzzle', id: 'p15' },
        ],
      },
      {
        title: 'اختبر نفسك',
        note: 'كويز القطع والقواعد.',
        items: [
          { t: 'quiz', id: 'q1' },
          { t: 'quiz', id: 'q5' },
        ],
      },
    ],
  },
  {
    id: 'bishop-path',
    title: 'الفيل',
    level: 'متوسط',
    tag: 'لو فيلك قاعد ورا بيادقك',
    blurb: 'الفيل بيشوف من أول الرقعة لآخرها، بس على لون واحد. المسار ده بيعلمك القطر المفتوح، الربط، وإزاي تطلع من الفيل الوحش.',
    minutes: 30,
    units: [
      {
        title: 'دفتر الفيل',
        note: 'القطر، الربط، والفيل المحبوس.',
        items: [
          { t: 'book', id: 'bishop' },
        ],
      },
      {
        title: 'طبق على مسائل',
        note: 'مسائل ربط وأكل.',
        items: [
          { t: 'puzzle', id: 'p4' },
          { t: 'puzzle', id: 'p10' },
          { t: 'puzzle', id: 'p16' },
        ],
      },
      {
        title: 'اختبر نفسك',
        note: 'كويز القطع والقواعد.',
        items: [
          { t: 'quiz', id: 'q2' },
          { t: 'quiz', id: 'q4' },
        ],
      },
    ],
  },
  {
    id: 'doublecheck-path',
    title: 'الكش المزدوج',
    level: 'متقدم',
    tag: 'لما كش واحد مش كفاية',
    blurb: 'الكش المزدوج مش بيتصد: الخصم بيحرك الملك بس. المسار ده بيوريك إزاي تعمله، وإزاي تكسب بيه مادة، وإمتى يبقى مات.',
    minutes: 30,
    units: [
      {
        title: 'دفتر الكش المزدوج',
        note: 'الفكرة، المكسب، والمات.',
        items: [
          { t: 'book', id: 'doublecheck' },
        ],
      },
      {
        title: 'طبق على مسائل',
        note: 'شوكات وكش مكشوف.',
        items: [
          { t: 'puzzle', id: 'p17' },
          { t: 'puzzle', id: 'p19' },
          { t: 'puzzle', id: 'p20' },
          { t: 'puzzle', id: 'p21' },
        ],
      },
      {
        title: 'اختبر نفسك',
        note: 'كويز التكتيك والقطع.',
        items: [
          { t: 'quiz', id: 'q3' },
          { t: 'quiz', id: 'q4' },
        ],
      },
    ],
  },
  {
    id: 'holes-path',
    title: 'المربعات الضعيفة',
    level: 'متوسط',
    tag: 'فين تحط قطعك عشان متتطردش',
    blurb: 'المربع اللي مفيش بيدق بيحميه بيبقى بيت مفتوح لقطعك. المسار ده بيوريك تلاقي المربعات دي، تحط الحصان عليها، وتكسب بيه مادة.',
    minutes: 30,
    units: [
      {
        title: 'دفتر المربعات الضعيفة',
        note: 'الضعف، المربع الأمامي، والشوكة.',
        items: [
          { t: 'book', id: 'holes' },
        ],
      },
      {
        title: 'طبق على مسائل',
        note: 'شوكات وتثبيت.',
        items: [
          { t: 'puzzle', id: 'p18' },
          { t: 'puzzle', id: 'p19' },
          { t: 'puzzle', id: 'p32' },
        ],
      },
      {
        title: 'اختبر نفسك',
        note: 'كويز التكتيك والقطع.',
        items: [
          { t: 'quiz', id: 'q3' },
          { t: 'quiz', id: 'q4' },
        ],
      },
    ],
  },
  {
    id: 'passed-path',
    title: 'البيدق الحر',
    level: 'متوسط',
    tag: 'بيدق واحد بيحسم النهاية',
    blurb: 'البيدق الحر هو اللي بيكسب النهايات. المسار ده بيوريك تقدّمه، تقفل بيدق الخصم، وتحط الرخ في المكان الصح.',
    minutes: 30,
    units: [
      {
        title: 'دفتر البيدق الحر',
        note: 'التقدّم، السد، الرخ، وبيدقين حرين.',
        items: [
          { t: 'lesson', id: 'passed' },
          { t: 'book', id: 'passed' },
        ],
      },
      {
        title: 'طبق على مسائل',
        note: 'بيادق وترقية.',
        items: [
          { t: 'puzzle', id: 'p9' },
          { t: 'puzzle', id: 'p24' },
          { t: 'puzzle', id: 'p25' },
        ],
      },
      {
        title: 'اختبر نفسك',
        note: 'كويز القطع والقواعد.',
        items: [
          { t: 'quiz', id: 'q2' },
          { t: 'quiz', id: 'q4' },
        ],
      },
    ],
  },
  {
    id: 'promo-path',
    title: 'الترقية',
    level: 'مبتدئ',
    tag: 'بيدق واحد بيبقى وزير',
    blurb: 'الترقية هي اللي بتحوّل بيدق ضعيف لوزير. المسار ده بيوريك الترقية، إزاي تكسب سباق الترقية، وإزاي توقف بيدق الخصم قبل ما يرقّي.',
    minutes: 28,
    units: [
      {
        title: 'دفتر الترقية',
        note: 'الترقية، السباق، والوقف.',
        items: [
          { t: 'book', id: 'promo' },
        ],
      },
      {
        title: 'طبق على مسائل',
        note: 'بيادق وترقية.',
        items: [
          { t: 'puzzle', id: 'p12' },
          { t: 'puzzle', id: 'p27' },
          { t: 'puzzle', id: 'p9' },
        ],
      },
      {
        title: 'اختبر نفسك',
        note: 'كويز النهايات والقواعد.',
        items: [
          { t: 'quiz', id: 'q4' },
          { t: 'quiz', id: 'q2' },
        ],
      },
    ],
  },
  {
    id: 'tempo-path',
    title: 'الأوقات',
    level: 'متوسط',
    tag: 'النقلة الزيادة بتفرق',
    blurb: 'اللي بيكسب نقلة زيادة بيوصل للهجوم الأول. المسار ده بيوريك التطوير بتهديد، الكش اللي بيكسب وقت، والتثبيت اللي بيوقف قطعة الخصم.',
    minutes: 28,
    units: [
      {
        title: 'دفتر الأوقات',
        note: 'التطوير بتهديد، الكش، والتثبيت.',
        items: [
          { t: 'book', id: 'tempo' },
        ],
      },
      {
        title: 'طبق على مسائل',
        note: 'تكتيك وتهديدات.',
        items: [
          { t: 'puzzle', id: 'p4' },
          { t: 'puzzle', id: 'p15' },
          { t: 'puzzle', id: 'p22' },
        ],
      },
      {
        title: 'اختبر نفسك',
        note: 'كويز التكتيك والافتتاحيات.',
        items: [
          { t: 'quiz', id: 'q3' },
          { t: 'quiz', id: 'q5' },
        ],
      },
    ],
  },
  {
    id: 'outpost-path',
    title: 'المربع الأمامي',
    level: 'متوسط',
    tag: 'حصان مش بيتطرد',
    blurb: 'المربع الأمامي هو بيت الحصان: مربع محمي ببيدقك ومفيش بيدق للخصم يوصله. المسار ده بيوريك المربع الأمامي، ليه الحصان بيبقى مزعج عليه، وإزاي تعمله.',
    minutes: 28,
    units: [
      {
        title: 'دفتر المربع الأمامي',
        note: 'المربع، الحصان الثابت، وإزاي تعمله.',
        items: [
          { t: 'book', id: 'outpost' },
        ],
      },
      {
        title: 'طبق على مسائل',
        note: 'حصان ومساحة.',
        items: [
          { t: 'puzzle', id: 'p5' },
          { t: 'puzzle', id: 'p18' },
          { t: 'puzzle', id: 'p30' },
        ],
      },
      {
        title: 'اختبر نفسك',
        note: 'كويز القطع والخطة.',
        items: [
          { t: 'quiz', id: 'q1' },
          { t: 'quiz', id: 'q6' },
        ],
      },
    ],
  },
  {
    id: 'mistakes-path',
    title: 'الأخطاء الشائعة',
    level: 'مبتدئ',
    tag: 'بطّل الحركات اللي بتخسّرك',
    blurb: 'تلات أخطاء بتتكرر في كل مباراة مبتدئين: الوزير بدري، تحريك نفس القطعة مرتين، وملك سايب في النص. المسار ده بيشيلهم من لعبتك.',
    minutes: 26,
    units: [
      {
        title: 'دفتر الأخطاء الشائعة',
        note: 'الوزير، التكرار، والتحصين.',
        items: [
          { t: 'book', id: 'mistakes' },
        ],
      },
      {
        title: 'طبق على مسائل',
        note: 'قواعد وتكتيك بسيط.',
        items: [
          { t: 'puzzle', id: 'p2' },
          { t: 'puzzle', id: 'p7' },
          { t: 'puzzle', id: 'p20' },
        ],
      },
      {
        title: 'اختبر نفسك',
        note: 'كويز القواعد والافتتاحيات.',
        items: [
          { t: 'quiz', id: 'q1' },
          { t: 'quiz', id: 'q5' },
        ],
      },
    ],
  },
  {
    id: 'discovered-path',
    title: 'الكش المكشوف',
    level: 'متوسط',
    tag: 'قطعة تتحرك وقطعة تعمل كش',
    blurb: 'الكش المكشوف بيخليك تعمل تهديدين في نقلة واحدة. المسار ده بيوريك الفكرة، الكش المكشوف بالحصان، وإزاي تكسب قطعة بيه.',
    minutes: 26,
    units: [
      {
        title: 'دفتر الكش المكشوف',
        note: 'الفكرة، الحصان، والضربة.',
        items: [
          { t: 'book', id: 'discovered' },
        ],
      },
      {
        title: 'طبق على مسائل',
        note: 'تكتيك وكش.',
        items: [
          { t: 'puzzle', id: 'p3' },
          { t: 'puzzle', id: 'p14' },
          { t: 'puzzle', id: 'p31' },
        ],
      },
      {
        title: 'اختبر نفسك',
        note: 'كويز التكتيك.',
        items: [
          { t: 'quiz', id: 'q3' },
          { t: 'quiz', id: 'q6' },
        ],
      },
    ],
  },
  {
    id: 'fork-path',
    title: 'الشوكة',
    level: 'مبتدئ',
    tag: 'قطعة واحدة تهدد قطعتين',
    blurb: 'الشوكة أرخص طريقة تكسب بيها قطع. المسار ده بياخدك من شوكة الحصان لشوكة البيدق والوزير، وبعدها تطبق على مسائل حقيقية.',
    minutes: 24,
    units: [
      {
        title: 'دفتر الشوكة',
        note: 'الحصان، البيدق، والوزير.',
        items: [
          { t: 'book', id: 'forkbook' },
        ],
      },
      {
        title: 'طبق على مسائل',
        note: 'شوكات جاهزة على الرقعة.',
        items: [
          { t: 'puzzle', id: 'p6' },
          { t: 'puzzle', id: 'p17' },
          { t: 'puzzle', id: 'p18' },
          { t: 'puzzle', id: 'p19' },
        ],
      },
      {
        title: 'اختبر نفسك',
        note: 'كويز التكتيك وكويز القواعد.',
        items: [
          { t: 'quiz', id: 'q3' },
          { t: 'quiz', id: 'q1' },
        ],
      },
    ],
  },
  {
    id: 'active-king-path',
    title: 'الملك النشيط',
    level: 'متوسط',
    tag: 'ملكك قطعة، مش حاجة تتخبى',
    blurb: 'الملك بيوقف بيدق الخصم، وبيساعد الرخ والوزير في كش المات. المسار ده بيوريك الملك وهو شغال، مش مخبّي.',
    minutes: 22,
    units: [
      {
        title: 'دفتر الملك النشيط',
        note: 'البيدق، الرخ، والوزير.',
        items: [
          { t: 'book', id: 'activeking' },
        ],
      },
      {
        title: 'طبق على مسائل',
        note: 'مات بالوزير والرخ، وأكل مجاني بالملك.',
        items: [
          { t: 'puzzle', id: 'p2' },
          { t: 'puzzle', id: 'p12' },
          { t: 'puzzle', id: 'p7' },
        ],
      },
      {
        title: 'اختبر نفسك',
        note: 'كويز النهايات وكويز القواعد.',
        items: [
          { t: 'quiz', id: 'q2' },
          { t: 'quiz', id: 'q4' },
        ],
      },
    ],
  },
  {
    id: 'castle-attack-path',
    title: 'الهجوم على الملك المحصّن',
    level: 'متوسط',
    tag: 'الملك المستخبي ورا بيادقه',
    blurb: 'الملك بعد التبييت بتحميه بيادقه وبتحبسه في نفس الوقت. المسار ده بيوريك تلات ماتات جاهزة على الملك المحصّن: h7 و g7 والصف الثامن.',
    minutes: 22,
    units: [
      {
        title: 'دفتر الهجوم على الملك المحصّن',
        note: 'h7، g7، والصف الثامن.',
        items: [
          { t: 'book', id: 'attackcastle' },
        ],
      },
      {
        title: 'طبق على مسائل',
        note: 'ماتات جاهزة على الملك المحصّن.',
        items: [
          { t: 'puzzle', id: 'p1' },
          { t: 'puzzle', id: 'p5' },
          { t: 'puzzle', id: 'p12' },
        ],
      },
      {
        title: 'اختبر نفسك',
        note: 'كويز التكتيك وكويز الافتتاحيات.',
        items: [
          { t: 'quiz', id: 'q3' },
          { t: 'quiz', id: 'q5' },
        ],
      },
    ],
  },
  {
    id: 'knight-mates-path',
    title: 'مات الحصان',
    level: 'متوسط',
    tag: 'قطعة بتقفز فوق كل حاجة',
    blurb: 'الحصان بيعمل أشهر ماتين في الشطرنج: المخنوق والعربي، وبيكسب وزير بشوكة واحدة. المسار ده بيجمعهم مع مسائل تطبيق.',
    minutes: 22,
    units: [
      {
        title: 'دفتر الحصان',
        note: 'المات المخنوق، المات العربي، وشوكة الوزير.',
        items: [
          { t: 'book', id: 'knightbook' },
        ],
      },
      {
        title: 'طبق على مسائل',
        note: 'ماتات وشوكات بالحصان.',
        items: [
          { t: 'puzzle', id: 'p5' },
          { t: 'puzzle', id: 'p19' },
          { t: 'puzzle', id: 'p22' },
        ],
      },
      {
        title: 'اختبر نفسك',
        note: 'كويز التكتيك وكويز القواعد.',
        items: [
          { t: 'quiz', id: 'q3' },
          { t: 'quiz', id: 'q1' },
        ],
      },
    ],
  },
  {
    id: 'bishop-tricks-path',
    title: 'حيل الفيل',
    level: 'متوسط',
    tag: 'قطر واحد بيكفي',
    blurb: 'الفيل بيشتغل على قطر واحد، والقطر ده بيوصل لأماكن كتير. المسار ده بيوريك شوكة الفيل، تهديدين على نفس القطر، والفيل وهو بيحمي الوزير في المات.',
    minutes: 22,
    units: [
      {
        title: 'دفتر الفيل',
        note: 'الشوكة، التهديد المزدوج، والحماية.',
        items: [
          { t: 'book', id: 'bishopbook' },
        ],
      },
      {
        title: 'طبق على مسائل',
        note: 'تثبيت وتكتيك على الأقطار.',
        items: [
          { t: 'puzzle', id: 'p32' },
          { t: 'puzzle', id: 'p20' },
          { t: 'puzzle', id: 'p23' },
        ],
      },
      {
        title: 'اختبر نفسك',
        note: 'كويز القواعد وكويز التكتيك.',
        items: [
          { t: 'quiz', id: 'q1' },
          { t: 'quiz', id: 'q3' },
        ],
      },
    ],
  },
];

/* كل كورس بيتضاف له قسم مسائل من مباريات حقيقية على قد موضوعه، من الأسهل للأصعب */
const REAL = {
  start: { themes: ['كش مات'], maxLevel: 1 },
  'fork-path': { themes: ['شوكة'] },
  'discovered-path': { themes: ['هجوم مكشوف'] },
  'tactics-path': { themes: ['تثبيت', 'سيخ', 'تشتيت', 'تضحية'] },
  'endgame-path': { themes: ['نهاية'] },
  'promo-path': { themes: ['ترقية'] },
  'passed-path': { themes: ['ترقية', 'نهاية'] },
  'attack-path': { themes: ['كش مات', 'كش مات في نقلتين'] },
  'castle-attack-path': { themes: ['كش مات', 'تضحية'] },
  'calc-path': { themes: ['كش مات في ٣ نقلات', 'كش مات في نقلتين'] },
  'mistakes-path': { themes: ['مادة'] },
};
for (const [cid, cfg] of Object.entries(REAL)) {
  const c = COURSES.find((x) => x.id === cid);
  if (!c) continue;
  const pool = LI_PUZZLES.filter((p) => cfg.themes.includes(p.theme) && p.level <= (cfg.maxLevel || 3))
    .sort((a, b) => a.level - b.level);
  const n = Math.min(6, pool.length);
  if (!n) continue;
  const picks = [];
  for (let i = 0; i < n; i++) picks.push(pool[Math.floor((i * pool.length) / n)]);
  c.units.push({
    title: 'مسائل من مباريات حقيقية',
    note: 'نفس الفكرة بس في وضعيات طلعت في مباريات فعلية، من الأسهل للأصعب.',
    items: picks.map((p) => ({ t: 'puzzle', id: p.id })),
  });
  c.minutes += n * 2;
}

export const courseById = (id) => COURSES.find((c) => c.id === id) || COURSES[0];
