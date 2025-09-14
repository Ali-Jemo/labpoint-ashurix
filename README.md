# LabPoint - Ashurix

نظام اقتصادي طلابي قائم على عملة Ashurix الرقمية (ARI) مع تكامل تيليجرام كامل.

## المميزات

### 🤖 بوت تيليجرام
- بوابة بسيطة للوصول إلى التطبيق
- زر واحد: "فتح LabPoint"
- ربط مباشر بحساب التيليجرام
- لا أوامر معقدة

### 🌐 تطبيق ويب
- واجهة مستخدم حديثة ومتجاوبة
- تكامل كامل مع تيليجرام WebApp
- نظام إشعارات
- لوحة شرف تفاعلية

### 🔗 API Server
- واجهة برمجة تطبيقات RESTful
- تكامل مع بوت تيليجرام
- إدارة البيانات والمعاملات

## التثبيت والإعداد

### 1. متطلبات النظام
```bash
Python 3.8+
Node.js 16+ (للتطوير)
```

### 2. تثبيت المتطلبات
```bash
# تثبيت متطلبات Python
pip install -r requirements.txt

# أو استخدام البيئة الافتراضية
python -m venv venv
source venv/bin/activate  # Linux/Mac
# أو
venv\Scripts\activate     # Windows
pip install -r requirements.txt
```

### 3. إعداد متغيرات البيئة
```bash
# نسخ ملف البيئة
cp .env.example .env

# تعديل ملف .env
BOT_TOKEN=your_telegram_bot_token_here
WEB_APP_URL=https://your-domain.com
ADMIN_USER_ID=your_telegram_user_id
GEMINI_API_KEY=your_gemini_api_key_here
```

### 4. إنشاء بوت تيليجرام
1. افتح تيليجرام وابحث عن @BotFather
2. أرسل `/newbot`
3. اتبع التعليمات لإنشاء بوت جديد
4. احفظ رمز البوت (Bot Token)
5. أرسل `/setmenubutton` واختر البوت
6. أضف رابط التطبيق: `https://your-domain.com`

### 5. تشغيل الخوادم

#### تشغيل بوت تيليجرام
```bash
python bot.py
```

#### تشغيل API Server
```bash
python api_server.py
```

#### نشر التطبيق على Firebase
```bash
# تثبيت Firebase CLI
npm install -g firebase-tools

# تسجيل الدخول
firebase login

# نشر التطبيق
firebase deploy
```

## الاستخدام

### أوامر البوت
- `/start` - بدء استخدام البوت (يفتح التطبيق)
- `/help` - عرض المساعدة

**ملاحظة**: البوت يعمل كبوابة للوصول إلى التطبيق فقط. كل شيء يحدث داخل التطبيق!

### استخدام التطبيق
1. افتح البوت في تيليجرام
2. اضغط على "فتح التطبيق"
3. استخدم الواجهة التفاعلية لإدارة المهام والمعاملات

## هيكل المشروع

```
LabPoint-Ashurix/
├── bot.py                 # بوت تيليجرام الرئيسي
├── api_server.py          # خادم API
├── requirements.txt       # متطلبات Python
├── .env                   # متغيرات البيئة
├── firebase.json          # إعدادات Firebase
├── public/                # ملفات التطبيق
│   ├── index.html         # الصفحة الرئيسية
│   ├── js/
│   │   ├── app.js         # التطبيق الرئيسي
│   │   ├── features.js    # الميزات المتقدمة
│   │   └── telegram-api.js # تكامل تيليجرام
│   ├── css/
│   │   └── styles.css     # التنسيقات
│   └── manifest.json      # PWA Manifest
└── README.md              # هذا الملف
```

## التطوير

### إضافة ميزات جديدة
1. أضف الوظائف في `bot.py` للبوت
2. أضف endpoints في `api_server.py` للAPI
3. أضف الواجهة في `public/js/` للتطبيق
4. اختبر التكامل بين جميع المكونات

### قاعدة البيانات
حاليًا يستخدم المشروع قواعد بيانات محاكاة. للإنتاج:
1. أضف قاعدة بيانات حقيقية (PostgreSQL, MongoDB)
2. استخدم ORM مثل SQLAlchemy
3. أضف نظام مصادقة متقدم

## الأمان

- استخدم HTTPS في الإنتاج
- احمِ رموز API
- تحقق من صحة البيانات
- استخدم rate limiting
- سجل جميع المعاملات

## الدعم

للحصول على المساعدة:
- افتح issue في GitHub
- تواصل عبر تيليجرام: @labpoint_support

## الترخيص

هذا المشروع مرخص تحت رخصة MIT.

---

**ملاحظة**: هذا مشروع تعليمي. للإنتاج، تأكد من إضافة المزيد من الأمان والتحقق من البيانات.
