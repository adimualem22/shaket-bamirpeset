// כפתור "חזור" של הטלפון: סוגר את מה שפתוח למעלה במקום לצאת מהאפליקציה.
// כרום מדלג על רשומות היסטוריה שנוספו בלי נגיעה, לכן כל נגיעה מוסיפה רשומה אחת עד תקרה,
// וכל לחיצה על "חזור" צורכת אחת.
const MAX = 8;
let idx = 0;
let quiet = false;

export function initBack(onBack) {
  idx = Number(window.history.state?.g) || 0;
  window.addEventListener('click', () => {
    if (idx >= MAX) return;
    idx += 1;
    try { window.history.pushState({ g: idx }, ''); } catch { idx -= 1; }
  }, true);
  window.addEventListener('popstate', (e) => {
    const n = Number(e.state?.g) || 0;
    const back = n < idx;
    idx = n;
    if (quiet) { quiet = false; return; }
    if (back) onBack();
  });
}

// יורדים לתחתית: הלחיצה הבאה על "חזור" תצא מהאפליקציה כרגיל
export function armExit() {
  if (idx <= 0) return;
  quiet = true;
  window.history.go(-idx);
}
