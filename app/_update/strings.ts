import type { AppLang } from "@/app/_lang/appLang";

// Every word of the update bar, in the three interface languages (the types require every key in every language).
// The Arabic and French are to be read by the user before launch.

const EN = {
  ready: "Nerdy {version} is ready.",
  requiredTitle: "Required update: Nerdy {version}",
  backTitle: "Nerdy goes back to version {version}",
  details: "Details",
  required: "This update is required: your exams still open and print, editing waits until it is installed.",
  back: "Version {current} had a problem. Nerdy goes back to version {version}; your exams are kept.",
  whatsNew: "What's new",
  hideNotes: "Hide",
  updateNow: "Update now",
  later: "Later",
  saving: "Saving your exam…",
  downloading: "Downloading… {pct}%",
  downloadingPlain: "Downloading…",
  installing: "Installing… Nerdy will open again.",
  failed: "The update could not be installed. Check your connection and try again.",
  tryAgain: "Try again",
  notSaved: "Your latest changes could not be saved. Update anyway and lose them?",
  updateAnyway: "Update anyway",
  cancel: "Cancel",
};

export type UpdateStrings = typeof EN;

const FR: UpdateStrings = {
  ready: "Nerdy {version} est prêt.",
  requiredTitle: "Mise à jour obligatoire : Nerdy {version}",
  backTitle: "Nerdy revient à la version {version}",
  details: "Détails",
  required: "Cette mise à jour est obligatoire : vos examens s'ouvrent et s'impriment toujours, la modification attend son installation.",
  back: "La version {current} avait un problème. Nerdy revient à la version {version} ; vos examens sont conservés.",
  whatsNew: "Nouveautés",
  hideNotes: "Masquer",
  updateNow: "Mettre à jour",
  later: "Plus tard",
  saving: "Enregistrement de votre examen…",
  downloading: "Téléchargement… {pct} %",
  downloadingPlain: "Téléchargement…",
  installing: "Installation… Nerdy va se rouvrir.",
  failed: "La mise à jour n'a pas pu être installée. Vérifiez votre connexion et réessayez.",
  tryAgain: "Réessayer",
  notSaved: "Vos dernières modifications n'ont pas pu être enregistrées. Mettre à jour quand même et les perdre ?",
  updateAnyway: "Mettre à jour quand même",
  cancel: "Annuler",
};

const AR: UpdateStrings = {
  ready: "الإصدار {version} من Nerdy جاهز.",
  requiredTitle: "تحديث إلزامي: Nerdy {version}",
  backTitle: "سيعود Nerdy إلى الإصدار {version}",
  details: "التفاصيل",
  required: "هذا التحديث إلزامي: امتحاناتك تُفتح وتُطبع كالمعتاد، أما التعديل فينتظر تثبيته.",
  back: "ظهرت مشكلة في الإصدار {current}. سيعود Nerdy إلى الإصدار {version}، وامتحاناتك محفوظة.",
  whatsNew: "الجديد",
  hideNotes: "إخفاء",
  updateNow: "حدّث الآن",
  later: "لاحقًا",
  saving: "جارٍ حفظ امتحانك…",
  downloading: "جارٍ التنزيل… {pct}%",
  downloadingPlain: "جارٍ التنزيل…",
  installing: "جارٍ التثبيت… سيُفتح Nerdy من جديد.",
  failed: "تعذّر تثبيت التحديث. تحقّق من اتصالك وأعد المحاولة.",
  tryAgain: "أعد المحاولة",
  notSaved: "تعذّر حفظ آخر تعديلاتك. هل تريد التحديث رغم ذلك وفقدانها؟",
  updateAnyway: "حدّث رغم ذلك",
  cancel: "إلغاء",
};

export const UPDATE_STRINGS: Record<AppLang, UpdateStrings> = { en: EN, fr: FR, ar: AR };
