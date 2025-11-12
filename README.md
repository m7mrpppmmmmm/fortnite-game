# 🎮 Fortnite-Style Battle Royale Game

وصف مختصر: لعبة Battle Royale ثلاثية الأبعاد تعمل على المتصفح، مستوحاة من Fortnite.

![Status](https://img.shields.io/badge/status-in%20development-yellow)

## ✨ الميزات
- رسومات 3D عالية الجودة باستخدام Three.js
- لعب متعدد اللاعبين في الوقت الفعلي (حتى 100 لاعب)
- نظام بناء متقدم (جدران، أرضيات، منحدرات، أسقف)
- نظام أسلحة متنوع (بنادق، بنادق قنص، مسدسات)
- منطقة آمنة تتقلص تدريجياً (Storm System)
- دعم متعدد المنصات (PC, Mobile, Tablet)
- نظام حسابات ومصادقة آمن
- نظام كود اللعب للانضمام للغرف

## 🛠️ التقنيات المستخدمة
- Frontend: React 18, TypeScript, Three.js, Vite, Socket.io-client, Zustand
- Backend: Python 3.10+, FastAPI, SQLAlchemy, WebSocket, bcrypt, JWT
- Database: SQLite (قابل للترقية لـ PostgreSQL)
- DevOps: Docker, Docker Compose

## 📋 المتطلبات
- Node.js 18+ و npm/yarn
- Python 3.10+
- Git
- Docker (اختياري)

## 🚀 التثبيت والتشغيل

الطريقة 1: تشغيل يدوي

Backend:
```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
# عدل .env وغير SECRET_KEY
uvicorn app.main:app --reload
```

Frontend:
```bash
cd frontend
npm install
npm run dev
```

الوصول: افتح http://localhost:3000

الطريقة 2: باستخدام Docker
```bash
docker-compose up --build
```

## 📁 هيكل المشروع
```
fortnite-game/
├── frontend/          # تطبيق React + Three.js
│   ├── src/
│   │   ├── components/  # مكونات React
│   │   ├── game/        # محرك اللعبة
│   │   ├── services/    # خدمات API
│   │   └── styles/      # ملفات CSS
│   └── public/          # ملفات ثابتة
├── backend/           # سيرفر FastAPI
│   ├── app/
│   │   ├── models/      # نماذج قاعدة البيانات
│   │   ├── routes/      # API endpoints
│   │   ├── services/    # منطق الأعمال
│   │   └── utils/       # وظائف مساعدة
│   └── database/        # ملفات قاعدة البيانات
└── shared/            # أنواع وثوابت مشتركة
```

## 🔧 التطوير
- إضافة ميزات جديدة: راجع الـ issues والـ project board
- معايير الكود:
  - Frontend: ESLint + TypeScript strict mode
  - Backend: Black formatter + Flake8
- الاختبارات: `npm test` للـ Frontend, `pytest` للـ Backend

## 🗺️ خارطة الطريق
- [x] إعداد البنية التحتية
- [ ] نظام المصادقة والحسابات
- [ ] محرك الرسومات 3D
- [ ] نظام الحركة والفيزياء
- [ ] نظام الأسلحة والقتال
- [ ] نظام البناء
- [ ] نظام العاصفة
- [ ] التحكم متعدد المنصات
- [ ] تحسينات الأداء
- [ ] نظام الإنجازات والمكافآت

## 📄 الترخيص
MIT License (أو حسب اختيارك)

## 👥 المساهمون
- قائمة بالمطورين

## 🙏 شكر وتقدير
- Three.js, FastAPI, React, وجميع المكتبات المستخدمة

## 📞 التواصل
- روابط للتواصل أو الإبلاغ عن مشاكل
