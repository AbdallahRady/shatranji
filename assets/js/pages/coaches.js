/* المدربون: شخصيات + الكتب اللي بيشرحوها */
import { icon, em } from '../icons.js';
import { COACHES } from '../../../data/coaches.js';
import { BOOKS } from '../../../data/library.js';

export function render(root, ctx) {
  root.innerHTML = `
    <h1>المدربون</h1>
    <p class="sh-muted">كل مدرب على الموقع له أسلوب ومجال. كل واحد بيشرح كتاب أو مسار كامل بالعربي، وبيرافقك في الدروس.</p>
    <div class="sh-grid sh-grid-2">
      ${COACHES.map((c) => {
        const books = BOOKS.filter((b) => c.books.includes(b.id));
        return `<div class="sh-coach-card">
          <div class="big">${em(c.emoji)}</div>
          <h3 style="margin:.3rem 0 0">${c.name}</h3>
          <div class="sh-chip brand" style="margin-top:.3rem">${c.title}</div>
          <p class="sh-small sh-muted" style="margin:.6rem 0 0">${c.bio}</p>
          <blockquote>${c.quote}</blockquote>
          <div class="sh-small sh-muted">المستوى: ${c.level}</div>
          <div class="sh-row" style="margin-top:.6rem;justify-content:center">
            ${books.map((b) => `<a class="sh-btn sh-btn-sm sh-btn-ghost" href="#/book/${b.id}">${em(b.icon)} ${b.title}</a>`).join('')}
          </div>
        </div>`;
      }).join('')}
    </div>

    <div class="sh-card" style="margin-top:1.2rem">
      <b>إزاي المدربين بيشتغلوا؟</b>
      <ul class="sh-small sh-muted" style="margin:.4rem 0 0">
        <li>كل مدرب بيشرح فصول الكتاب بأسلوبه، مع تمرين على كل فصل.</li>
        <li>في صفحة اللعب، مدرب الأساسيات بيعلّق على كل نقلة تلعبها.</li>
        <li>في التمارين، مدرب التكتيك هو اللي بيدربك على الأنماط التكتيكية.</li>
        <li>مدرب البرمجة بيشرح الكود اللي بيشغل الموقع في صفحة المحرك.</li>
      </ul>
    </div>`;
  return null;
}
