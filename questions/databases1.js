// قواعد البيانات 1
// mcq: [السؤال، الإجابة الصحيحة، خطأ، خطأ، خطأ]  — يتم خلط مواضع الخيارات تلقائياً
// tf : [العبارة، true أو false]
window.QUESTIONS = window.QUESTIONS || {};

const databases1_mcq = [
  ["أمر SQL لاسترجاع البيانات", "SELECT", "GET", "FETCH ALL", "SHOW DATA"],
  ["أمر إضافة صف جديد", "INSERT INTO", "ADD ROW", "CREATE ROW", "UPDATE"],
  ["أمر تعديل البيانات الموجودة", "UPDATE", "ALTER", "MODIFY ROW", "CHANGE"],
  ["أمر حذف الجدول بهيكله وبياناته", "DROP TABLE", "DELETE FROM", "TRUNCATE ROW", "REMOVE"],
  ["أمر تعديل هيكل الجدول", "ALTER TABLE", "UPDATE TABLE", "SET TABLE", "CHANGE DATA"],
  ["شرط تصفية الصفوف قبل التجميع", "WHERE", "HAVING", "ORDER BY", "GROUP BY"],
  ["شرط تصفية المجموعات", "HAVING", "WHERE", "DISTINCT", "LIMIT"],
  ["لإزالة التكرار من النتائج نستخدم", "DISTINCT", "UNIQUE ROW", "SINGLE", "NOREPEAT"],
  ["لترتيب النتائج تنازلياً", "ORDER BY col DESC", "SORT col DOWN", "ORDER BY col ASC", "GROUP BY col DESC"],
  ["من أوامر DDL", "CREATE", "SELECT", "INSERT", "UPDATE"],
  ["من أوامر DCL", "GRANT", "COMMIT", "CREATE", "DELETE"],
  ["دالة حساب عدد الصفوف", "COUNT", "SUM", "TOTAL", "NUMBER"],
  ["للبحث عن نمط نصي نستخدم", "LIKE", "MATCHES", "IN ONLY", "BETWEEN"],
  ["الربط الذي يعيد الصفوف المتطابقة فقط", "INNER JOIN", "LEFT JOIN", "FULL OUTER JOIN", "CROSS JOIN"],
  ["الصيغة النمطية الأولى 1NF تشترط", "أن تكون القيم ذرية", "إزالة الاعتماد الجزئي", "إزالة الاعتماد المتعدي", "وجود مفتاحين"],
  ["الصيغة النمطية الثانية 2NF تزيل", "الاعتماد الجزئي", "الاعتماد المتعدي", "القيم المركبة", "المفاتيح"],
  ["الصيغة النمطية الثالثة 3NF تزيل", "الاعتماد المتعدي", "الاعتماد الجزئي فقط", "القيم غير الذرية فقط", "كل المفاتيح الأجنبية"],
  ["عملية اختيار الصفوف في الجبر العلائقي رمزها", "σ", "π", "⋈", "ρ"],
];

const databases1_tf = [
  ["الرمز * في SELECT يعني جميع الأعمدة.", true],
  ["أمر DELETE بدون WHERE يحذف كل صفوف الجدول.", true],
  ["تُستخدم المقارنة = NULL لاختبار القيم الفارغة.", false],
  ["COMMIT يثبت تغييرات المعاملة.", true],
  ["ROLLBACK يتراجع عن التغييرات غير المثبتة.", true],
  ["دالة AVG تحسب المتوسط الحسابي.", true],
  ["LEFT JOIN يعيد كل صفوف الجدول الأيمن دائماً.", false],
  ["العملية π في الجبر العلائقي هي الإسقاط (اختيار الأعمدة).", true],
  ["يمكن استخدام دوال التجميع مباشرة داخل WHERE.", false],
  ["قيد UNIQUE يمنع تكرار القيم.", true],
  ["أمر TRUNCATE يحذف هيكل الجدول.", false],
  ["BETWEEN 1 AND 5 تشمل الطرفين 1 و 5.", true],
];

window.QUESTIONS.databases1 = { mcq: databases1_mcq, tf: databases1_tf };
