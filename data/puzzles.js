/* تمارين ومسائل: كل مسألة ليها حل واحد بنتحقق منه بالمحرك */
export const PUZZLES = [
  { id: 'p1', title: 'الحاجز الأخير', theme: 'كش مات', level: 1, fen: '6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', solution: ['Ra8#'], hint: 'ملك الخصم محبوس ورا بيادقه. الرخ عايز الصف الأخير.', type: 'mate1' },
  { id: 'p2', title: 'الوزير والملك', theme: 'كش مات', level: 1, fen: '6k1/8/6K1/8/8/8/8/3Q4 w - - 0 1', solution: ['Qd8#'], hint: 'ملكك بيغطي مربعات الهروب. الوزير يخلص على الصف الثامن.', type: 'mate1' },
  { id: 'p3', title: 'رخ على الحرف', theme: 'كش مات', level: 1, fen: '7k/5K2/8/8/8/8/8/R7 w - - 0 1', solution: ['Rh1#'], hint: 'ملكك على f7 سد كل مربعات الهروب. الرخ يخلص على عمود h.', type: 'mate1' },
  { id: 'p4', title: 'سلم الرخين', theme: 'كش مات', level: 2, fen: '7k/R7/8/8/8/8/8/1R4K1 w - - 0 1', solution: ['Rb8#'], hint: 'الرخ الأول بيغطي الصف السابع. التاني يطلع للثامن.', type: 'mate1' },
  { id: 'p5', title: 'الحصان الخانق', theme: 'كش مات', level: 2, fen: '6rk/6pp/7N/8/8/8/8/6K1 w - - 0 1', solution: ['Nf7#'], hint: 'ملك الخصم محبوس بقطعه. الحصان هو اللي بيوصل.', type: 'mate1' },
  { id: 'p6', title: 'شوكة الحصان', theme: 'شوكة', level: 1, fen: 'r3k3/8/8/3N4/8/8/8/4K3 w - - 0 1', solution: ['Nc7+'], hint: 'مربع واحد بيوصل للملك والرخ.', type: 'win' },
  { id: 'p7', title: 'أكل مجاني', theme: 'مادة', level: 1, fen: '4k3/8/8/8/8/8/4r3/4K3 w - - 0 1', solution: ['Kxe2'], hint: 'الرخ مش محمي.', type: 'win' },
  { id: 'p8', title: 'كش مكشوف', theme: 'تكتيك', level: 2, fen: '6k1/5ppp/8/8/8/8/8/1R4K1 w - - 0 1', solution: ['Rb8#'], hint: 'الصف الثامن فاضي.', type: 'mate1' },
  { id: 'p9', title: 'ترقية قاتلة', theme: 'بيدق', level: 1, fen: '8/P6k/8/8/8/8/8/4K3 w - - 0 1', solution: ['a8=Q'], hint: 'آخر صف يعني قطعة جديدة.', type: 'win' },
  { id: 'p10', title: 'التجاوز', theme: 'قواعد', level: 2, fen: '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1', solution: ['exd6'], hint: 'البيدق الأسود عدى جنبك. تقدر تاكله كأنه خطوة واحدة.', type: 'win' },
  { id: 'p11', title: 'التبييت في الوقت الصح', theme: 'افتتاحية', level: 1, fen: 'r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1', solution: ['O-O'], hint: 'الملك في النص هدف. الأمان أولوية.', type: 'win' },
  { id: 'p12', title: 'كش مات بالرخ', theme: 'كش مات', level: 2, fen: '7k/8/6K1/8/8/8/8/R7 w - - 0 1', solution: ['Ra8#'], hint: 'الصف الثامن. ملكك على g1 بيحمي الرخ.', type: 'mate1' },
];
