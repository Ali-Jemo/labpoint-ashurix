# تفعيل Firestore API 🔥

## المشكلة الحالية:
```
Error: Cloud Firestore API has not been used in project labpoint-ashurix before or it is disabled.
```

## الحل:

### 1. تفعيل Firestore API
1. اذهب إلى: https://console.developers.google.com/apis/api/firestore.googleapis.com/overview?project=labpoint-ashurix
2. اضغط "Enable"
3. انتظر دقيقتين

### 2. إنشاء قاعدة البيانات
1. اذهب إلى: https://console.firebase.google.com/project/labpoint-ashurix/firestore
2. اضغط "Create database"
3. اختر "Start in test mode"
4. اختر المنطقة

### 3. نشر القواعد
```bash
firebase deploy --only firestore
```

### 4. تفعيل Anonymous Auth
1. اذهب إلى: https://console.firebase.google.com/project/labpoint-ashurix/authentication
2. اضغط "Sign-in method"
3. فعّل "Anonymous"

---

✅ **بعدها شغل:** `firebase deploy`