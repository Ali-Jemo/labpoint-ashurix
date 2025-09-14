#!/usr/bin/env python3
"""
LabPoint - Ashurix Telegram Bot
نظام اقتصادي طلابي قائم على عملة Ashurix الرقمية
البوت يعمل كبوابة للوصول إلى التطبيق فقط
"""

import os
import json
import logging
import asyncio
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Any
from dotenv import load_dotenv

from telegram import Update, InlineKeyboardButton, InlineKeyboardMarkup, WebAppInfo
from telegram.ext import Application, CommandHandler, CallbackQueryHandler, MessageHandler, filters, ContextTypes
from telegram.constants import ParseMode

# Load environment variables
load_dotenv('config.env')

# Configure logging
logging.basicConfig(
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    level=logging.INFO
)
logger = logging.getLogger(__name__)

# Bot configuration - Read directly from config.env file
def load_config():
    """Load configuration from config.env file"""
    config = {}
    try:
        with open('config.env', 'r', encoding='utf-8') as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith('#') and '=' in line:
                    key, value = line.split('=', 1)
                    config[key.strip()] = value.strip()
        return config
    except FileNotFoundError:
        logger.error("config.env file not found")
        return {}

config = load_config()
BOT_TOKEN = config.get('BOT_TOKEN')
WEB_APP_URL = config.get('WEB_APP_URL', 'https://labpoint-ashurix.web.app')
ADMIN_USER_ID = int(config.get('ADMIN_USER_ID', '840844292'))

# Debug: Print the token (first 10 characters only for security)
if BOT_TOKEN:
    logger.info(f"BOT_TOKEN loaded: {BOT_TOKEN[:10]}...")
else:
    logger.error("BOT_TOKEN not found in config.env file")

# Check if BOT_TOKEN is set
if not BOT_TOKEN or BOT_TOKEN == 'YOUR_BOT_TOKEN_HERE':
    logger.error("Please set BOT_TOKEN in config.env file")
    exit(1)

# Database simulation (in production, use a real database)
USERS_DB = {}
TASKS_DB = {}
TRANSACTIONS_DB = {}

class LabPointBot:
    def __init__(self):
        self.app = Application.builder().token(BOT_TOKEN).build()
        self.setup_handlers()
    
    def setup_handlers(self):
        """Setup bot command handlers"""
        # Start command - main entry point
        self.app.add_handler(CommandHandler("start", self.start_command))
        
        # Help command - simple help
        self.app.add_handler(CommandHandler("help", self.help_command))
        
        # Callback query handler for buttons
        self.app.add_handler(CallbackQueryHandler(self.button_callback))
        
        # Message handler for text messages
        self.app.add_handler(MessageHandler(filters.TEXT & ~filters.COMMAND, self.handle_message))
    
    async def start_command(self, update: Update, context: ContextTypes.DEFAULT_TYPE):
        """Handle /start command - Main entry point to the app"""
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
                'last_active': datetime.now().isoformat(),
                'telegram_id': user_id,
                'telegram_username': user.username,
                'telegram_first_name': user.first_name,
                'telegram_last_name': user.last_name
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
        
        # Web App button - like BotFather and GATGI AI
        keyboard = [
            [InlineKeyboardButton("Open", web_app=WebAppInfo(url=WEB_APP_URL))]
        ]
        reply_markup = InlineKeyboardMarkup(keyboard)
        
        welcome_text = f"""
🎉 **مرحباً بك في LabPoint - Ashurix!**

مرحباً {user.first_name}! 👋

**النظام الاقتصادي الطلابي الجديد**
• تبادل الخدمات الأكاديمية
• كسب عملة Ashurix (ARI)
• بناء مجتمع تعاوني

**رصيدك الحالي:** {USERS_DB[user_id]['balance']} ARI 💰

اضغط على "Open" للبدء! 🚀
        """
        
        await update.message.reply_text(
            welcome_text,
            reply_markup=reply_markup,
            parse_mode=ParseMode.MARKDOWN
        )
    
    async def help_command(self, update: Update, context: ContextTypes.DEFAULT_TYPE):
        """Handle /help command - Simple help"""
        help_text = """
📚 **دليل استخدام LabPoint - Ashurix**

**كيفية الاستخدام:**
1. اضغط على "فتح LabPoint" لفتح التطبيق
2. كل شيء يحدث داخل التطبيق
3. لا حاجة لأوامر معقدة!

**ما يمكنك فعله:**
• نشر مهام تحتاج مساعدة فيها
• قبول مهام من زملائك وكسب ARI
• إدارة محفظتك ومعاملاتك
• عرض لوحة الشرف

**كيف يعمل النظام:**
• 1 ARI = 1.5 دقيقة من الجهد الدراسي
• كسب ARI من إنجاز المهام
• إنفاق ARI على المهام التي تحتاجها

**للتواصل والدعم:**
@labpoint_support
        """
        
        keyboard = [
            [InlineKeyboardButton("Open", web_app=WebAppInfo(url=WEB_APP_URL))]
        ]
        reply_markup = InlineKeyboardMarkup(keyboard)
        
        await update.message.reply_text(
            help_text, 
            reply_markup=reply_markup,
            parse_mode=ParseMode.MARKDOWN
        )
    
    async def button_callback(self, update: Update, context: ContextTypes.DEFAULT_TYPE):
        """Handle button callbacks"""
        query = update.callback_query
        await query.answer()
        
        data = query.data
        user_id = query.from_user.id
        
        if data == "open_app":
            # Redirect to app
            await query.edit_message_text(
                "🚀 **فتح التطبيق**\n\nاضغط على الزر أدناه لفتح LabPoint:",
                reply_markup=InlineKeyboardMarkup([[
                    InlineKeyboardButton("Open", web_app=WebAppInfo(url=WEB_APP_URL))
                ]]),
                parse_mode=ParseMode.MARKDOWN
            )
        else:
            # Default: redirect to app
            await query.edit_message_text(
                "🚀 **مرحباً بك في LabPoint!**\n\nاضغط على الزر أدناه لفتح التطبيق:",
                reply_markup=InlineKeyboardMarkup([[
                    InlineKeyboardButton("Open", web_app=WebAppInfo(url=WEB_APP_URL))
                ]]),
                parse_mode=ParseMode.MARKDOWN
            )
    
    async def handle_message(self, update: Update, context: ContextTypes.DEFAULT_TYPE):
        """Handle text messages - Always redirect to app"""
        user_id = update.effective_user.id
        message_text = update.message.text
        
        # Always redirect to app
        await update.message.reply_text(
            "🚀 **مرحباً بك في LabPoint!**\n\nكل شيء يحدث داخل التطبيق. اضغط على الزر أدناه لفتح LabPoint:",
                reply_markup=InlineKeyboardMarkup([[
                InlineKeyboardButton("Open", web_app=WebAppInfo(url=WEB_APP_URL))
            ]]),
            parse_mode=ParseMode.MARKDOWN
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