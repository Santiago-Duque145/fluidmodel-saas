# FluidModel SaaS — Guía de Instalación y Despliegue

## Requisitos
- Node.js v20+
- npm v10+
- MongoDB (local o MongoDB Atlas)
- Git
- Cuenta en GitHub
- Cuenta en Vercel (vercel.com)

---

## PASO 1 — Instalar dependencias

```bash
npm install
```

---

## PASO 2 — Configurar variables de entorno

Crea el archivo `.env` en la raíz con:

```
MONGODB_URI=mongodb://localhost:27017/fluidmodel
JWT_SECRET=tu_secreto_muy_largo_aqui_cambiar_en_prod
JWT_EXPIRES_IN=7d
PORT=3001
VITE_API_URL=http://localhost:3001
NODE_ENV=development
```

> Si usas MongoDB Atlas, cambia MONGODB_URI por tu connection string.

---

## PASO 3 — Iniciar MongoDB local

### Con MongoDB Community (instalado localmente):
```bash
mongod
```
> En Windows: busca "MongoDB" en Servicios y actívalo, o ejecuta:
> `"C:\Program Files\MongoDB\Server\7.0\bin\mongod.exe" --dbpath C:\data\db`

### Con MongoDB Atlas (alternativa gratuita en la nube):
1. Ve a https://www.mongodb.com/atlas
2. Crea un cluster gratis
3. Copia el connection string y ponlo en MONGODB_URI

---

## PASO 4 — Levantar el proyecto en desarrollo

```bash
npm run dev
```

Esto inicia:
- Frontend React en http://localhost:3000
- API Express en http://localhost:3001

---

## PASO 5 — Subir a GitHub

```bash
git init
git add .
git commit -m "feat: FluidModel SaaS — arquitectura completa"
git remote add origin https://github.com/TU_USUARIO/fluidmodel-saas.git
git push -u origin main
```

---

## PASO 6 — Desplegar el Frontend en Vercel

### Opción A: Desde la web
1. Ve a https://vercel.com y crea una cuenta (usa tu GitHub)
2. "Add New Project" → importa tu repositorio
3. Vercel detecta Vite automáticamente
4. En "Environment Variables" agrega:
   - `VITE_API_URL` = URL de tu backend (ej. https://fluidmodel-api.onrender.com)
5. Haz clic en "Deploy"

### Opción B: Vercel CLI
```bash
npm i -g vercel
vercel login
vercel --prod
```

---

## PASO 7 — Desplegar el Backend en Render (gratis)

1. Ve a https://render.com y crea cuenta
2. "New Web Service" → conecta tu repositorio de GitHub
3. Configuración:
   - **Build Command**: `npm install && npm run build:server`
   - **Start Command**: `node dist-server/server/index.js`
4. En "Environment Variables" agrega:
   - `MONGODB_URI` = tu MongoDB Atlas connection string
   - `JWT_SECRET` = secreto seguro
   - `PORT` = 3001
   - `FRONTEND_URL` = URL de tu Vercel (ej. https://fluidmodel.vercel.app)
5. Deploy

---

## PASO 8 — Actualizar la URL del backend en Vercel

Vuelve a Vercel → tu proyecto → Settings → Environment Variables:
- Cambia `VITE_API_URL` = URL de Render (ej. https://fluidmodel-api.onrender.com)
- Redeploy

---

## Uso básico

1. Regístrate en `/register`
2. Ve al Hub (`/`) y abre el módulo de **Regresión**
3. Carga un CSV (puedes usar `sample_data.csv` de ejemplo)
4. Selecciona columnas X e Y
5. Elige técnicas y ejecuta
6. Descarga el PDF (requiere sesión activa)

### Cuenta demo
- Email: `demo@fluidmodel.com`
- Password: `demo1234`

> Crea este usuario manualmente la primera vez desde `/register`.

---

## Estructura del proyecto

```
fluidmodel-saas/
├── src/                     # Frontend React
│   ├── pages/               # Vistas (HomePage, RegressionPage, EDAPage...)
│   ├── components/          # UI components (Navbar, Sidebar, ModelChart...)
│   ├── hooks/               # Custom hooks (useFileParser, useModelExecution...)
│   ├── lib/models/          # Algoritmos ML (Strategy Pattern + Factory)
│   ├── lib/parsers/         # CSV / XLSX parsers
│   ├── context/             # AuthContext (JWT global state)
│   ├── services/            # API client
│   ├── types/               # TypeScript types
│   └── styles/              # CSS global
├── server/                  # Backend Express
│   ├── models/              # MongoDB Mongoose schemas
│   ├── services/            # Business logic (AuthService, AnalysisService)
│   ├── middleware/          # authMiddleware
│   ├── routes/              # REST endpoints (auth, analysis, health)
│   └── index.ts             # Express app entry
├── .env                     # Variables de entorno (no subir a Git)
├── vercel.json              # Config Vercel SPA
└── package.json
```

---

## API Endpoints

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| GET | /api/health | No | Estado del servidor |
| POST | /api/auth/register | No | Registro de usuario |
| POST | /api/auth/login | No | Login → JWT |
| GET | /api/analysis | Sí | Historial de análisis del usuario |
| POST | /api/analysis | Sí | Guardar nuevo análisis |
