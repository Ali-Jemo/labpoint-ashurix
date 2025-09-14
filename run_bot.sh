#!/bin/bash

# LabPoint - Ashurix Bot Runner
echo "🚀 بدء تشغيل LabPoint - Ashurix Bot..."

# تحقق من وجود ملف التكوين
if [ ! -f "config.env" ]; then
    echo "❌ ملف config.env غير موجود!"
    echo "يرجى إنشاء ملف config.env وإضافة رمز البوت"
    exit 1
fi

# تحقق من وجود رمز البوت
if grep -q "YOUR_BOT_TOKEN_HERE" config.env; then
    echo "❌ لم يتم تعيين رمز البوت!"
    echo "يرجى تعديل ملف config.env وإضافة رمز البوت من BotFather"
    exit 1
fi

# تشغيل البوت
echo "✅ بدء تشغيل البوت..."
python bot.py
