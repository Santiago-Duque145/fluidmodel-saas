# Análisis Arquitectónico — FluidModel SaaS
## SAAM + ATAM — Métodos de Evaluación Arquitectónica

---

## 1. SAAM — Software Architecture Analysis Method

### Principios Fundamentales Aplicados

**Evaluación basada en escenarios:** Se definieron escenarios de uso concretos que prueban la arquitectura ante cambios y usos reales.

**Identificación de impacto:** Para cada escenario se identificó qué componentes deben cambiar y si la arquitectura los aísla correctamente.

---

### Conjunto de Escenarios de Prueba

| # | Escenario | Tipo | Descripción |
|---|-----------|------|-------------|
| S1 | Agregar un nuevo modelo de regresión (ej. Ridge) | Modificabilidad | Un nuevo desarrollador debe agregar una nueva técnica sin tocar código existente |
| S2 | Cambiar la base de datos de MongoDB a PostgreSQL | Modificabilidad | Migrar el storage sin afectar el dominio ni el frontend |
| S3 | Exportar PDF sin sesión activa | Seguridad | El sistema debe rechazar la exportación si no hay token válido |
| S4 | Cargar un archivo de 50.000 filas | Rendimiento | El parser y los modelos deben procesar sin bloquear el hilo principal |
| S5 | Agregar módulo EDA completo | Extensibilidad | Un módulo nuevo debe integrarse con solo agregar una ruta y una página |
| S6 | Falla del servidor Express | Disponibilidad | El frontend debe manejar el error gracefully sin romper toda la UI |

---

### Matriz de Impacto SAAM

| Escenario | Capa Presentación | Capa Aplicación (Hooks) | Capa Dominio (Modelos ML) | Capa Infraestructura | Auth Transversal |
|-----------|:-----------------:|:----------------------:|:------------------------:|:-------------------:|:----------------:|
| S1 — Nuevo modelo | ✗ | Mínimo (hook lee factory) | **Solo agregar archivo** | ✗ | ✗ |
| S2 — Cambiar BD | ✗ | ✗ | ✗ | **Solo server/models/** | ✗ |
| S3 — PDF sin auth | ✗ | **usePDFExport guard** | ✗ | ✗ | **ProtectedRoute + JWT** |
| S4 — Archivo grande | Indicadores carga | **useFileParser async** | Algoritmos sincrónicos | **Parsers en Web Worker** | ✗ |
| S5 — Módulo nuevo | **Nueva página/ruta** | Hook nuevo o reusar | ✗ | ✗ | Reusar AuthContext |
| S6 — Error servidor | **Error banner** | **try/catch en hooks** | ✗ | ✗ | ✗ |

✗ = Sin impacto / sin cambios necesarios

---

### Puntuación de Modificabilidad

| Escenario | Componentes afectados | Puntuación (1=fácil, 5=difícil) | Justificación |
|-----------|----------------------|--------------------------------|---------------|
| S1 | 1 archivo nuevo en lib/models/ | **1** | Open/Closed: ModelFactory resuelve por nombre |
| S2 | server/models/ y server/services/ | **2** | Los servicios abstraen el acceso a datos |
| S3 | 0 cambios (ya implementado) | **1** | Guard centralizado en usePDFExport + ProtectedRoute |
| S4 | useFileParser (Web Worker) | **3** | Requiere refactorizar parser a worker thread |
| S5 | 1 página + 1 ruta en App.tsx | **1** | Router extensible, módulos independientes |
| S6 | try/catch en apiClient | **2** | Façade centralizado, un punto de cambio |

**Puntuación global de modificabilidad: 10/30 → Muy alta modificabilidad** ✅

---

## 2. ATAM — Architectural Tradeoff Analysis Method

### Propósito y Principios Fundamentales

El ATAM busca identificar, antes de que sea costoso, los puntos de riesgo, sensibilidad y trade-off entre atributos de calidad competidores en la arquitectura.

---

### Árbol de Utilidad (Quality Attribute Utility Tree)

```
Calidad del Sistema FluidModel
├── Modificabilidad
│   ├── [Alta] Agregar nuevo modelo ML sin tocar código existente
│   └── [Alta] Agregar nuevo módulo como ruta independiente
├── Seguridad
│   ├── [Alta] PDF solo descargable con sesión JWT activa
│   └── [Media] Contraseñas hasheadas con bcrypt (salt 12)
├── Rendimiento
│   ├── [Media] Parseo de archivos CSV/XLSX en browser (sin red)
│   └── [Media] Algoritmos ML ejecutados localmente
├── Disponibilidad
│   ├── [Media] Frontend funciona sin backend (excepto auth/PDF)
│   └── [Baja] Sin redundancia en servidor Express actual
└── Usabilidad
    ├── [Alta] Carga de archivo drag-drop + selección de columnas
    └── [Alta] Descarga PDF con un clic (cuando autenticado)
```

---

### Identificación de Riesgos y Puntos de Sensibilidad

| ID | Riesgo | Componente | Mitigación |
|----|--------|-----------|------------|
| R1 | Algoritmos ML sincrónicos bloquean el hilo UI en datasets grandes | useModelExecution | Mover a Web Worker o usar setTimeout chunking |
| R2 | JWT_SECRET en .env sin rotación | authService | Implementar rotación de tokens, blacklist JWT al logout |
| R3 | Parseo de XLSX en browser consume mucha memoria con archivos >5MB | xlsxParser | Limitar tamaño de archivo, procesar en chunks |
| R4 | Sin rate limiting en /api/auth/login (fuerza bruta) | auth route | Agregar express-rate-limit |
| R5 | MongoDB sin índices adicionales en análisis histórico | Analysis model | Índice compuesto userId + createdAt ya definido |

**Puntos de sensibilidad críticos:**
- La decisión de ejecutar ML en el **browser** (no en servidor) sacrifica rendimiento para ganar **independencia de red** y privacidad del dato.
- El uso de **JWT stateless** sacrifica la capacidad de invalidación inmediata de sesiones a cambio de **escalabilidad sin estado** en el servidor.

---

### Análisis de Trade-offs

| Trade-off | Atributo favorecido | Atributo sacrificado | Decisión |
|-----------|-------------------|---------------------|---------|
| ML en browser vs servidor | Privacidad, disponibilidad offline | Rendimiento en datasets grandes | **Browser** (datos del usuario no salen de su máquina) |
| JWT stateless vs sesiones BD | Escalabilidad, sin estado servidor | Revocación inmediata de sesiones | **JWT** (apropiado para SaaS single-instance actual) |
| MongoDB vs PostgreSQL | Flexibilidad de schema, rapidez de prototipado | Queries relacionales complejas | **MongoDB** (los análisis son documentos independientes) |
| Parseo sincrónico vs Web Workers | Simplicidad de código | Rendimiento UI con archivos grandes | **Sincrónico** (MVP; Web Workers en v2) |
| 4 capas vs microservicios | Simplicidad, despliegue único | Escalabilidad independiente por módulo | **4 capas** (apropiado para equipo pequeño/académico) |

---

### Escenarios de Atributos de Calidad — Base ATAM

| Escenario | Estímulo | Respuesta esperada | Atributo |
|-----------|----------|-------------------|---------|
| Un dev agrega Ridge Regression | Crea 1 archivo en lib/models/ y registra en factory | Sistema compila sin cambios en otros archivos | Modificabilidad |
| Usuario no autenticado hace POST /api/analysis | Envía request sin Bearer token | 401 Unauthorized, datos no guardados | Seguridad |
| Usuario carga CSV de 10.000 filas | Upload + parse completo | Respuesta < 3 segundos en hardware estándar | Rendimiento |
| Servidor caído durante análisis | Frontend llama a /api/analysis | Error capturado en hook, UI muestra aviso, análisis local continúa | Disponibilidad |

---

## Resumen de Decisiones Arquitectónicas

| Decisión | Patrón Aplicado | Principio |
|----------|----------------|-----------|
| IRegressionStrategy + ModelFactory | Strategy + Factory (creacional) | OCP, DIP |
| Capas unidireccionales | Layered Architecture | SoC, bajo acoplamiento |
| Hooks especializados | SRP por hook | SRP, alta cohesión |
| AuthContext + ProtectedRoute | Observer + Guard | DRY (un solo estado auth) |
| ApiClient Façade | Façade (estructural) | DRY, bajo acoplamiento |
| Reducer en AuthContext | State Pattern (comportamiento) | Predictibilidad de estado |
