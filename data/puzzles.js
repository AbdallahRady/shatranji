/* تمارين ومسائل: كل مسألة ليها حل واحد بنتحقق منه بالمحرك */
import { GEN_PUZZLES } from '../data/puzzles_gen.js';
import { LI_PUZZLES } from '../data/puzzles_li.js';

const BASE_PUZZLES = [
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
  { id: 'p13', title: 'تضحية الوزير', theme: 'كش مات في نقلتين', level: 2, fen: '8/2p5/1Q6/8/8/1K6/3r4/1k6 w - - 0 1', solution: ['Qg1+', 'Rd1', 'Qxd1#'], hint: 'ابدأ بكش على الصف الأول. الخصم عنده رد واحد بس: يسد الطريق.', explain: { 'Qg1+': 'كش على الصف الأول. الرخ هو القطعة الوحيدة اللي تقدر تسد.', 'Rd1': 'سد الطريق بالرخ، بس الوزير واقف على نفس الصف.', 'Qxd1#': 'الوزير أكل الساد وغطى كل مربعات الهروب. مات.' }, type: 'mate2' },
  { id: 'p14', title: 'سلم الرخين', theme: 'كش مات في نقلتين', level: 2, fen: '8/8/8/8/R6R/3K4/8/1k6 w - - 0 1', solution: ['Rhb4+', 'Kc1', 'Ra1#'], hint: 'رخ بيطرد الملك ورا، ورخ تاني بيقفل عليه. ملكك بيحمي الرخ الأول.', explain: { 'Rhb4+': 'كش بالرخ على عمود b. الملك لازم يبعد خطوة.', 'Kc1': 'الملك هرب ناحية الحرف.', 'Ra1#': 'الرخ التاني قفل الصف الأول. الملك مالوش مربع.' }, type: 'mate2' },
  { id: 'p15', title: 'الرخ الثاني', theme: 'كش مات في نقلتين', level: 3, fen: '4k3/8/3R1K2/8/5R2/8/8/8 w - - 0 1', solution: ['Re4+', 'Kf8', 'Rd8#'], hint: 'كش بالرخ اللي على f4. الملك هيلجأ للصف الثامن، وهناك الرخ التاني بيخلص.', explain: { 'Re4+': 'كش على عمود e. ملكك على f6 سد مربعات الهروب.', 'Kf8': 'الملك لجأ لـ f8، والمربعات التانية كلها مغطاة.', 'Rd8#': 'الرخ طلع للصف الثامن. مات.' }, type: 'mate2' },
  { id: 'p16', title: 'طرد الملك', theme: 'كش مات في نقلتين', level: 3, fen: '8/8/1R2R3/8/8/2K5/8/k7 w - - 0 1', solution: ['Ra6+', 'Kb1', 'Re1#'], hint: 'الملك في الركن. طرده بالرخ الأول، وبعدين اقفل عليه بالرخ التاني.', explain: { 'Ra6+': 'كش على عمود a. الملك ما عندهوش غير b1.', 'Kb1': 'الملك اتحرك للمربع الوحيد المتاح.', 'Re1#': 'الرخ التاني قفل الصف الأول. مات.' }, type: 'mate2' },
  { id: 'p30', title: 'التجاوز على الحرف', theme: 'قواعد', level: 2, fen: '4k3/8/8/1pP5/8/8/8/4K3 w - b6 0 1', solution: ['cxb6'], hint: 'البيدق الأسود عدى جنب بيدقك من b7 لـ b5. تقدر تاكله كأنه خطوة واحدة.', type: 'win' },
  { id: 'p31', title: 'خد النص', theme: 'افتتاحية', level: 1, fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', solution: ['e4'], hint: 'أول حاجة في الافتتاح: بيدق في نص الرقعة.', type: 'win' },
  { id: 'p32', title: 'الفيل المربوط', theme: 'تثبيت', level: 3, fen: '1k6/1b6/P7/8/8/8/8/1R4K1 w - - 0 1', solution: ['axb7'], hint: 'الفيل على عمود الملك، ومش قادر يبعد. البيدق بياخده.', type: 'win' },
  { id: 'p17', title: 'شوكة على الوزير', theme: 'شوكة', level: 2, fen: '2q1k3/8/8/8/2N5/8/8/6K1 w - - 0 1', solution: ['Nd6+'], hint: 'دور على مربع الحصان اللي بيوصل للملك والوزير في نفس الوقت.', type: 'win' },
  { id: 'p18', title: 'شوكة من الحرف', theme: 'شوكة', level: 2, fen: 'q3k3/8/8/1N6/8/8/8/6K1 w - - 0 1', solution: ['Nc7+'], hint: 'الحصان بيوصل للملك والوزير من نفس المربع، والملك مش هيقدر يدافع.', type: 'win' },
  { id: 'p19', title: 'الحصان في النص', theme: 'شوكة', level: 3, fen: 'r4r1k/8/8/4N3/8/8/8/6K1 w - - 0 1', solution: ['Ng6+'], hint: 'الملك في الركن. مربع واحد بيوصل للملك والرخ اللي جنبه.', type: 'win' },
  { id: 'p20', title: 'كش مكشوف بفايدة', theme: 'تكتيك', level: 3, fen: '1r1qk3/8/8/4N3/8/8/8/4R1K1 w - - 0 1', solution: ['Nc6'], hint: 'الحصان يبعد عن عمود الرخ، وفي نفس الوقت يهاجم حاجتين.', type: 'win' },
  { id: 'p21', title: 'الرخ بيلف على العمود', theme: 'تكتيك', level: 3, fen: '6q1/8/8/6k1/8/8/8/R6K w - - 0 1', solution: ['Rg1+'], hint: 'الملك والوزير على نفس العمود. الرخ يطلع في النص بينهم.', type: 'win' },
  { id: 'p22', title: 'الحصان اللي لوحده', theme: 'مادة', level: 2, fen: '4k3/8/5n2/3N4/8/8/8/6K1 w - - 0 1', solution: ['Nxf6'], hint: 'الحصان الأسود مش محمي، وملكه بعيد عنه. خده.', type: 'win' },
  { id: 'p23', title: 'الوزير اللي نسى نفسه', theme: 'مادة', level: 1, fen: '4k3/8/8/3q4/8/8/8/3R2K1 w - - 0 1', solution: ['Rxd5'], hint: 'الوزير واقف في نص الصف لوحده.', type: 'win' },
  { id: 'p24', title: 'ترقية بالكش', theme: 'بيدق', level: 1, fen: '5k2/2P5/8/8/8/8/8/6K1 w - - 0 1', solution: ['c8=Q+'], hint: 'البيدق على آخر خطوة. ترقى لوزير، والكش جايب معاه.', type: 'win' },
  { id: 'p25', title: 'ترقية بتشيل الرخ', theme: 'بيدق', level: 2, fen: '3k3r/1P6/8/8/8/8/8/6K1 w - - 0 1', solution: ['b8=Q+'], hint: 'الترقية بتيجي بكش. الرخ اللي في الركن عايز ياخدها، بس ملكه واقف في الطريق.', type: 'win' },
  { id: 'p26', title: 'التبييت الكبير', theme: 'قواعد', level: 1, fen: 'r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1', solution: ['O-O-O'], hint: 'الملك بيروح ناحية الوزير، والرخ بينط له جنبه.', type: 'win' },
  { id: 'p27', title: 'تطوير بالتهديد', theme: 'افتتاحية', level: 1, fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 1', solution: ['Nf3'], hint: 'طلع الحصان، وفي نفس الوقت بيضايق بيدق e5.', type: 'win' },
  { id: 'p28', title: 'البيدق بياكل المربوط', theme: 'تثبيت', level: 2, fen: 'r1bqkb1r/ppp2ppp/2n2n2/1B1Pp3/4P3/8/PPP2PPP/RNBQK1NR w kq - 0 1', solution: ['dxc6'], hint: 'الحصان المربوط قدام ملكه مش قادر يتحرك. البيدق بياخده، ولو ردّ بيدق هيبقى كسبان قطعة ببيدق.', type: 'win' },
  { id: 'p29', title: 'بيدق على المربوط', theme: 'تثبيت', level: 2, fen: 'q1bk3r/ppp2ppp/5n2/4P1B1/8/8/PPPP1PPP/RN1QK2R w KQ - 0 1', solution: ['exf6'], hint: 'الحصان مربوط على الملك ومش قادر يتحرك. البيدق بياخده، ولو ردّ بيدق هيبقى كسبان قطعة ببيدق.', type: 'win' },
];

export const PUZZLES = BASE_PUZZLES.concat(LI_PUZZLES, GEN_PUZZLES);
