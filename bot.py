#!/usr/bin/env python3
"""
LabPoint - Ashurix Telegram Bot
نظام اقتصادي طلابي قائم على عملة Ashurix الرقمية
"""

import os
import json
import logging
import asyncio
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Any

from telegram import Update, InlineKeyboardButton, InlineKeyboardMarkup, WebAppInfo
from telegram.ext import Application, CommandHandler, CallbackQueryHandler, MessageHandler, filters, ContextTypes
from telegram.constants import ParseMode

# Configure logging
logging.basicConfig(
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    level=logging.INFO
)
logger = logging.getLogger(__name__)

# Bot configuration
BOT_TOKEN = os.getenv('BOT_TOKEN', '8460449046:AAF5ks7b75ZFzeG2aQiN8H7NyEOE05cfJCk')
WEB_APP_URL = os.getenv('WEB_APP_URL', 'https://labpoint-ashurix.web.app')
ADMIN_USER_ID = int(os.getenv('ADMIN_USER_ID','840844292'))

# Database simulation (in production, use a real database)
USERS_DB = {}
TASKS_DB = {}
TRANSACTIONS_DB = {}

class LabPointBot:
    def __init__(self):
        self.app = Application.builder().token(BOT_TOKEN).build()
        self.setup_handlers()
    
    async def accept_task_command(self, update: Update, context: ContextTypes.DEFAULT_TYPE):
        """Handle task acceptance"""
        user_id = update.effective_user.id
        
        if not context.args or len(context.args) < 1:
            await update.message.reply_text("❌ يرجى تحديد معرف المهمة للقبول.")
            return
        
        task_id = context.args[0]
        
        if task_id not in TASKS_DB:
            await update.message.reply_text("❌ المهمة غير موجودة.")
            return
        
        task = TASKS_DB[task_id]
        
        if task['status'] != 'open':
            await update.message.reply_text("❌ هذه المهمة غير متاحة للقبول.")
            return
        
        if task['publisher_id'] == user_id:
            await update.message.reply_text("❌ لا يمكنك قبول مهمتك الخاصة.")
            return
        
        # Update task status
        task['status'] = 'in_progress'
        task['assignee_id'] = user_id
        task['assigned_at'] = datetime.now().isoformat()
        
        # Notify publisher
        publisher = USERS_DB.get(task['publisher_id'])
        if publisher:
            await context.bot.send_message(
                chat_id=task['publisher_id'],
                text=f"✅ تم قبول مهمتك '{task['title']}' بواسطة {update.effective_user.first_name}"
            )
        
        await update.message.reply_text(
            f"✅ تم قبول المهمة: {task['title']}\n"
            f"المكافأة: {task['reward']} ARI\n"
            "يرجى التواصل مع الناشر للتفاصيل."
        )
    
    async def complete_task_command(self, update: Update, context: ContextTypes.DEFAULT_TYPE):
        """Handle task completion"""
        user_id = update.effective_user.id
        
        if not context.args or len(context.args) < 1:
            await update.message.reply_text("❌ يرجى تحديد معرف المهمة للإكمال.")
            return
        
        task_id = context.args[0]
        
        if task_id not in TASKS_DB:
            await update.message.reply_text("❌ المهمة غير موجودة.")
            return
        
        task = TASKS_DB[task_id]
        
        if task['status'] != 'in_progress' or task['assignee_id'] != user_id:
            await update.message.reply_text("❌ ليس لديك صلاحية إكمال هذه المهمة.")
            return
        
        # Update task status
        task['status'] = 'completed'
        task['completed_at'] = datetime.now().isoformat()
        
        # Transfer reward
        publisher = USERS_DB.get(task['publisher_id'])
        assignee = USERS_DB.get(user_id)
        
        if publisher and assignee:
            # Add transaction
            transaction_id = len(TRANSACTIONS_DB) + 1
            TRANSACTIONS_DB[transaction_id] = {
                'id': transaction_id,
                'user_id': user_id,
                'type': 'task_reward',
                'amount': task['reward'],
                'from': task['publisher_id'],
                'to': user_id,
                'description': f'مكافأة مهمة: {task["title"]}',
                'date': datetime.now().isoformat(),
                'status': 'completed'
            }
            
            # Update user balances
            publisher['balance'] -= task['reward']
            publisher['total_spent'] += task['reward']
            assignee['balance'] += task['reward']
            assignee['total_earned'] += task['reward']
            assignee['completed_tasks'] += 1
            
            # Notify publisher
            await context.bot.send_message(
                chat_id=task['publisher_id'],
                text=f"✅ تم إكمال مهمتك '{task['title']}' بواسطة {assignee['first_name']}"
            )
        
        await update.message.reply_text(
            f"🎉 تهانينا! لقد أكملت المهمة: {task['title']}\n"
            f"تم إضافة {task['reward']} ARI إلى رصيدك."
        )
    
    async def cancel_task_command(self, update: Update, context: ContextTypes.DEFAULT_TYPE):
        """Handle task cancellation"""
        user_id = update.effective_user.id
        
        if not context.args or len(context.args) < 1:
            await update.message.reply_text("❌ يرجى تحديد معرف المهمة للإلغاء.")
            return
        
        task_id = context.args[0]
        
        if task_id not in TASKS_DB:
            await update.message.reply_text("❌ المهمة غير موجودة.")
            return
        
        task = TASKS_DB[task_id]
        
        if task['publisher_id'] != user_id and task['assignee_id'] != user_id:
            await update.message.reply_text("❌ ليس لديك صلاحية إلغاء هذه المهمة.")
            return
        
        # Update task status
        task['status'] = 'cancelled'
        task['cancelled_at'] = datetime.now().isoformat()
        
        # Refund publisher if task was in progress
        if task['status'] == 'in_progress' and task['assignee_id']:
            publisher = USERS_DB.get(task['publisher_id'])
            if publisher:
                # Refund half the reward
                refund_amount = task['reward'] // 2
                publisher['balance'] += refund_amount
                
                # Add transaction
                transaction_id = len(TRANSACTIONS_DB) + 1
                TRANSACTIONS_DB[transaction_id] = {
                    'id': transaction_id,
                    'user_id': task['publisher_id'],
                    'type': 'task_refund',
                    'amount': refund_amount,
                    'from': 'System',
                    'to': task['publisher_id'],
                    'description': f'استرداد جزئي لمهمة: {task["title"]}',
                    'date': datetime.now().isoformat(),
                    'status': 'completed'
                }
        
        await update.message.reply_text(
            f"❌ تم إلغاء المهمة: {task['title']}"
        )
    
    def setup_handlers(self):
        """Setup bot command handlers"""
        # Start command
        self.app.add_handler(CommandHandler("start", self.start_command))
        
        # Help command
        self.app.add_handler(CommandHandler("help", self.help_command))
        
        # Profile command
        self.app.add_handler(CommandHandler("profile", self.profile_command))
        
        # Wallet command
        self.app.add_handler(CommandHandler("wallet", self.wallet_command))
        
        # Tasks command
        self.app.add_handler(CommandHandler("tasks", self.tasks_command))
        
        # Create task command
        self.app.add_handler(CommandHandler("create", self.create_task_command))
        
        # Admin commands
        self.app.add_handler(CommandHandler("admin", self.admin_command))
        
        # New task management handlers
        self.app.add_handler(CommandHandler("accept", self.accept_task_command))
        self.app.add_handler(CommandHandler("complete", self.complete_task_command))
        self.app.add_handler(CommandHandler("cancel", self.cancel_task_command))
        
        # Leaderboard command
        self.app.add_handler(CommandHandler("leaderboard", self.leaderboard_command))
        
        # Callback query handler
        self.app.add_handler(CallbackQueryHandler(self.button_callback))
        
        # Message handler for text messages
        self.app.add_handler(MessageHandler(filters.TEXT & ~filters.COMMAND, self.handle_message))
    
    async def start_command(self, update: Update, context: ContextTypes.DEFAULT_TYPE):
        """Handle /start command"""
        user = update.effective_user
        user_id = user.id
        
        # Initialize user if not exists
        if user_id not in USERS_DB:
            USERS_DB[user_id] = {
                'id': user_id,
                'first_name': user.first_name or 'مستخدم',
                'username': user.username or '',
                'balance': 100,  # Welcome bonus
                'total_earned': 100,
                'total_spent': 0,
                'reputation': 100,
                'completed_tasks': 0,
                'university': '',
                'major': '',
                'year': 1,
                'skills': [],
                'created_at': datetime.now().isoformat(),
                'last_active': datetime.now().isoformat()
            }
            
            # Add welcome transaction
            transaction_id = len(TRANSACTIONS_DB) + 1
            TRANSACTIONS_DB[transaction_id] = {
                'id': transaction_id,
                'user_id': user_id,
                'type': 'airdrop',
                'amount': 100,
                'from': 'System',
                'to': user.first_name or 'مستخدم',
                'description': 'رصيد ترحيبي للعضو الجديد',
                'date': datetime.now().isoformat(),
                'status': 'completed'
            }
        
        # Update last active
        USERS_DB[user_id]['last_active'] = datetime.now().isoformat()
        
        # Create welcome message with Web App button
        keyboard = [
            [InlineKeyboardButton("🚀 فتح التطبيق", web_app=WebAppInfo(url=WEB_APP_URL))],
            [InlineKeyboardButton("👤 الملف الشخصي", callback_data="profile"),
             InlineKeyboardButton("💳 المحفظة", callback_data="wallet")],
            [InlineKeyboardButton("📋 المهام", callback_data="tasks"),
             InlineKeyboardButton("➕ نشر مهمة", callback_data="create_task")],
            [InlineKeyboardButton("❓ المساعدة", callback_data="help")]
        ]
        reply_markup = InlineKeyboardMarkup(keyboard)
        
        welcome_text = f"""
🎉 **مرحباً بك في LabPoint - Ashurix!**

مرحباً {user.first_name}! 👋

أنت الآن عضو في النظام الاقتصادي الطلابي الجديد. 

**رصيدك الحالي:** {USERS_DB[user_id]['balance']} ARI 💰

**ما يمكنك فعله:**
• تبادل الخدمات الأكاديمية مع زملائك
• كسب عملة Ashurix (ARI) مقابل مساعدتك
• نشر مهام تحتاج مساعدة فيها
• بناء سمعة أكاديمية قوية

اضغط على "فتح التطبيق" للبدء! 🚀
        """
        
        await update.message.reply_text(
            welcome_text,
            reply_markup=reply_markup,
            parse_mode=ParseMode.MARKDOWN
        )
    
    async def help_command(self, update: Update, context: ContextTypes.DEFAULT_TYPE):
        """Handle /help command"""
        help_text = """
📚 **دليل استخدام LabPoint - Ashurix**

**الأوامر الأساسية:**
/start - بدء استخدام البوت
/profile - عرض الملف الشخصي
/wallet - عرض رصيد المحفظة
/tasks - عرض المهام المتاحة
/create - نشر مهمة جديدة
/help - عرض هذه المساعدة

**كيف يعمل النظام:**
• 1 ARI = 1.5 دقيقة من الجهد الدراسي المركز
• يمكنك كسب ARI من خلال إنجاز المهام
• يمكنك إنفاق ARI على المهام التي تحتاجها
• رسوم نشر المهمة: 2 ARI

**نصائح للنجاح:**
• اكتب وصفاً واضحاً ومفصلاً للمهام
• استخدم الذكاء الاصطناعي لتحسين الوصف
• كن صادقاً في تقدير الوقت المطلوب
• ساعد الآخرين لبناء سمعة جيدة

**للتواصل والدعم:**
@labpoint_support
        """
        
        await update.message.reply_text(help_text, parse_mode=ParseMode.MARKDOWN)
    
    async def profile_command(self, update: Update, context: ContextTypes.DEFAULT_TYPE):
        """Handle /profile command"""
        user_id = update.effective_user.id
        
        if user_id not in USERS_DB:
            await update.message.reply_text("❌ لم يتم العثور على ملفك الشخصي. استخدم /start للبدء.")
            return
        
        user = USERS_DB[user_id]
        
        profile_text = f"""
👤 **الملف الشخصي**

**الاسم:** {user['first_name']}
**المعرف:** @{user['username'] if user['username'] else 'غير محدد'}
**الرصيد:** {user['balance']} ARI
**السمعة:** {user['reputation']} ⭐
**المهام المكتملة:** {user['completed_tasks']}
**إجمالي الأرباح:** {user['total_earned']} ARI
**إجمالي المصروفات:** {user['total_spent']} ARI

**المعلومات الأكاديمية:**
• الجامعة: {user['university'] or 'غير محدد'}
• التخصص: {user['major'] or 'غير محدد'}
• السنة: {user['year']}

**المهارات:** {', '.join(user['skills']) if user['skills'] else 'لم يتم تحديد المهارات بعد'}
        """
        
        keyboard = [
            [InlineKeyboardButton("✏️ تعديل الملف", callback_data="edit_profile")],
            [InlineKeyboardButton("🚀 فتح التطبيق", web_app=WebAppInfo(url=WEB_APP_URL))]
        ]
        reply_markup = InlineKeyboardMarkup(keyboard)
        
        await update.message.reply_text(
            profile_text,
            reply_markup=reply_markup,
            parse_mode=ParseMode.MARKDOWN
        )
    
    async def wallet_command(self, update: Update, context: ContextTypes.DEFAULT_TYPE):
        """Handle /wallet command"""
        user_id = update.effective_user.id
        
        if user_id not in USERS_DB:
            await update.message.reply_text("❌ لم يتم العثور على ملفك الشخصي. استخدم /start للبدء.")
            return
        
        user = USERS_DB[user_id]
        
        # Get recent transactions
        user_transactions = [
            tx for tx in TRANSACTIONS_DB.values() 
            if tx['user_id'] == user_id
        ]
        user_transactions.sort(key=lambda x: x['date'], reverse=True)
        
        wallet_text = f"""
💳 **محفظة Ashurix**

**الرصيد الحالي:** {user['balance']} ARI
**إجمالي الأرباح:** {user['total_earned']} ARI
**إجمالي المصروفات:** {user['total_spent']} ARI

**المعاملات الأخيرة:**
        """
        
        for tx in user_transactions[:5]:  # Show last 5 transactions
            amount_text = f"+{tx['amount']}" if tx['amount'] > 0 else str(tx['amount'])
            wallet_text += f"\n• {amount_text} ARI - {tx['description']}"
        
        if not user_transactions:
            wallet_text += "\n• لا توجد معاملات بعد"
        
        keyboard = [
            [InlineKeyboardButton("📤 إرسال ARI", callback_data="send_ari")],
            [InlineKeyboardButton("📋 سجل المعاملات", callback_data="transaction_history")],
            [InlineKeyboardButton("🚀 فتح التطبيق", web_app=WebAppInfo(url=WEB_APP_URL))]
        ]
        reply_markup = InlineKeyboardMarkup(keyboard)
        
        await update.message.reply_text(
            wallet_text,
            reply_markup=reply_markup,
            parse_mode=ParseMode.MARKDOWN
        )
    
    async def tasks_command(self, update: Update, context: ContextTypes.DEFAULT_TYPE):
        """Handle /tasks command"""
        user_id = update.effective_user.id
        
        # Get available tasks
        available_tasks = [
            task for task in TASKS_DB.values() 
            if task['status'] == 'open' and task['publisher_id'] != user_id
        ]
        
        if not available_tasks:
            await update.message.reply_text(
                "📋 لا توجد مهام متاحة حالياً.\n\nاستخدم /create لنشر مهمة جديدة!",
                parse_mode=ParseMode.MARKDOWN
            )
            return
        
        tasks_text = f"📋 **المهام المتاحة ({len(available_tasks)})**\n\n"
        
        for i, task in enumerate(available_tasks[:5], 1):  # Show first 5 tasks
            tasks_text += f"""
**{i}. {task['title']}**
💰 المكافأة: {task['reward']} ARI
👤 الناشر: {task['publisher_name']}
📝 الوصف: {task['description'][:100]}...
            """
        
        if len(available_tasks) > 5:
            tasks_text += f"\n... و {len(available_tasks) - 5} مهام أخرى"
        
        keyboard = [
            [InlineKeyboardButton("🚀 فتح التطبيق لعرض جميع المهام", web_app=WebAppInfo(url=WEB_APP_URL))],
            [InlineKeyboardButton("➕ نشر مهمة جديدة", callback_data="create_task")]
        ]
        reply_markup = InlineKeyboardMarkup(keyboard)
        
        await update.message.reply_text(
            tasks_text,
            reply_markup=reply_markup,
            parse_mode=ParseMode.MARKDOWN
        )
    
    async def create_task_command(self, update: Update, context: ContextTypes.DEFAULT_TYPE):
        """Handle /create command"""
        user_id = update.effective_user.id
        
        if user_id not in USERS_DB:
            await update.message.reply_text("❌ لم يتم العثور على ملفك الشخصي. استخدم /start للبدء.")
            return
        
        user = USERS_DB[user_id]
        
        create_text = f"""
➕ **نشر مهمة جديدة**

**رصيدك الحالي:** {user['balance']} ARI
**رسوم النشر:** 2 ARI

**لنشر مهمة جديدة:**
1. اضغط على "فتح التطبيق"
2. اذهب إلى "نشر مهمة جديدة"
3. املأ تفاصيل المهمة
4. حدد المكافأة (1-1000 ARI)
5. انشر المهمة

**نصائح:**
• اكتب عنواناً واضحاً ومحدداً
• اشرح المهمة بالتفصيل
• استخدم الذكاء الاصطناعي لتحسين الوصف
• قدّر المكافأة بناءً على الوقت المطلوب
        """
        
        keyboard = [
            [InlineKeyboardButton("🚀 فتح التطبيق لنشر مهمة", web_app=WebAppInfo(url=WEB_APP_URL))],
            [InlineKeyboardButton("❓ المساعدة", callback_data="help")]
        ]
        reply_markup = InlineKeyboardMarkup(keyboard)
        
        await update.message.reply_text(
            create_text,
            reply_markup=reply_markup,
            parse_mode=ParseMode.MARKDOWN
        )
    
    async def admin_command(self, update: Update, context: ContextTypes.DEFAULT_TYPE):
        """Handle /admin command"""
        user_id = update.effective_user.id
        
        if user_id != ADMIN_USER_ID:
            await update.message.reply_text("❌ ليس لديك صلاحية للوصول إلى هذا الأمر.")
            return
        
        admin_text = f"""
🔧 **لوحة الإدارة**

**إحصائيات النظام:**
• إجمالي المستخدمين: {len(USERS_DB)}
• إجمالي المهام: {len(TASKS_DB)}
• إجمالي المعاملات: {len(TRANSACTIONS_DB)}

**المستخدمون النشطون اليوم:** {len([u for u in USERS_DB.values() if datetime.fromisoformat(u['last_active']) > datetime.now() - timedelta(days=1)])}

**الأوامر المتاحة:**
• /admin_stats - إحصائيات مفصلة
• /admin_users - قائمة المستخدمين
• /admin_tasks - إدارة المهام
        """
        
        await update.message.reply_text(admin_text, parse_mode=ParseMode.MARKDOWN)
    
    async def leaderboard_command(self, update: Update, context: ContextTypes.DEFAULT_TYPE):
        """Show top users by reputation and completed tasks"""
        # Sort users by reputation and completed tasks
        sorted_users = sorted(
            USERS_DB.values(), 
            key=lambda u: (u['reputation'], u['completed_tasks']), 
            reverse=True
        )
        
        leaderboard_text = "🏆 **لوحة الشرف**\n\n"
        
        for i, user in enumerate(sorted_users[:10], 1):
            leaderboard_text += (
                f"{i}. {user['first_name']} (@{user['username'] or 'غير محدد'})\n"
                f"   السمعة: {user['reputation']} ⭐\n"
                f"   المهام المكتملة: {user['completed_tasks']}\n\n"
            )
        
        await update.message.reply_text(leaderboard_text, parse_mode=ParseMode.MARKDOWN)
    
    async def button_callback(self, update: Update, context: ContextTypes.DEFAULT_TYPE):
        """Handle button callbacks"""
        query = update.callback_query
        await query.answer()
        
        data = query.data
        user_id = query.from_user.id
        
        if data == "profile":
            await self.profile_command(update, context)
        elif data == "wallet":
            await self.wallet_command(update, context)
        elif data == "tasks":
            await self.tasks_command(update, context)
        elif data == "create_task":
            await self.create_task_command(update, context)
        elif data == "help":
            await self.help_command(update, context)
        elif data == "send_ari":
            await query.edit_message_text(
                "📤 **إرسال ARI**\n\nلإرسال ARI، استخدم التطبيق:\n\nاضغط على الزر أدناه لفتح التطبيق وإرسال ARI.",
                reply_markup=InlineKeyboardMarkup([[
                    InlineKeyboardButton("🚀 فتح التطبيق", web_app=WebAppInfo(url=WEB_APP_URL))
                ]]),
                parse_mode=ParseMode.MARKDOWN
            )
        elif data == "transaction_history":
            await query.edit_message_text(
                "📋 **سجل المعاملات**\n\nلعرض سجل المعاملات الكامل، استخدم التطبيق:",
                reply_markup=InlineKeyboardMarkup([[
                    InlineKeyboardButton("🚀 فتح التطبيق", web_app=WebAppInfo(url=WEB_APP_URL))
                ]]),
                parse_mode=ParseMode.MARKDOWN
            )
        elif data == "edit_profile":
            await query.edit_message_text(
                "✏️ **تعديل الملف الشخصي**\n\nلتعديل ملفك الشخصي، استخدم التطبيق:",
                reply_markup=InlineKeyboardMarkup([[
                    InlineKeyboardButton("🚀 فتح التطبيق", web_app=WebAppInfo(url=WEB_APP_URL))
                ]]),
                parse_mode=ParseMode.MARKDOWN
            )
    
    async def handle_message(self, update: Update, context: ContextTypes.DEFAULT_TYPE):
        """Handle text messages"""
        user_id = update.effective_user.id
        message_text = update.message.text
        
        # Simple keyword responses
        if any(keyword in message_text.lower() for keyword in ['مرحبا', 'السلام', 'هلا', 'أهلا']):
            await update.message.reply_text(
                f"مرحباً {update.effective_user.first_name}! 👋\n\nكيف يمكنني مساعدتك اليوم؟\n\nاستخدم /help لعرض الأوامر المتاحة."
            )
        elif any(keyword in message_text.lower() for keyword in ['شكرا', 'مشكور', 'تسلم']):
            await update.message.reply_text(
                "العفو! 😊\n\nهل تحتاج مساعدة أخرى؟\n\nاستخدم /help لعرض الأوامر المتاحة."
            )
        else:
            await update.message.reply_text(
                "لم أفهم رسالتك. 🤔\n\nاستخدم /help لعرض الأوامر المتاحة أو اضغط على الزر أدناه لفتح التطبيق:",
                reply_markup=InlineKeyboardMarkup([[
                    InlineKeyboardButton("🚀 فتح التطبيق", web_app=WebAppInfo(url=WEB_APP_URL))
                ]])
            )
    
    def run(self):
        """Run the bot"""
        logger.info("Starting LabPoint - Ashurix Bot...")
        self.app.run_polling(allowed_updates=Update.ALL_TYPES)

def main():
    """Main function"""
    if BOT_TOKEN == 'YOUR_BOT_TOKEN_HERE':
        logger.error("Please set BOT_TOKEN environment variable")
        return
    
    bot = LabPointBot()
    bot.run()

if __name__ == '__main__':
    main()
