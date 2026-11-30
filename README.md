# Sistema de Gestión — Reserva Nacional Pampa Galeras Bárbara D'Achille

Aplicación web transaccional y de inteligencia de reportes PDF para la Reserva Nacional Pampa Galeras Bárbara D'Achille:
React 18 (Vite) en `frontend/`, Express en `backend/` y Oracle Database (`21c XE` local / `26ai Autonomous Database` en Oracle Cloud).

## Cumplimiento del Proyecto (Curso: Administración de Base de Datos)

1. **Sistema Transaccional Funcionando y Desplegado**
   - Gestión integral de reservas de visita (`SELECT ... FOR UPDATE`, `MERGE`, `COMMIT` / `ROLLBACK`), actividades y horarios diarios (`08:00`, `11:00`, `14:00`), turistas, animales, especies (flora y fauna con categorías UICN), hatos, áreas protegidas, personal SERNANP y asignaciones.
   - Empaquetado en `Dockerfile` multi-etapa y desplegado en Render conectado por mTLS (`wallet`) a Oracle Autonomous Database.

2. **Módulo de Reportes PDF Incrustado (`/reportes`) — 35 Reportes Oficiales**
   - Todos los reportes se renderizan en un **documento PDF incrustado directamente en la aplicación** con **opción de descarga directa** (`?download=1`) y regeneración en vivo:
     - **10 Reportes Básicos (`B01` – `B10`)**: Consultas simples que involucran **1 sola tabla** y funciones SQL de Oracle (`UPPER`, `INITCAP`, `DECODE`, `NVL`, `ROUND`, `STDDEV`, `MONTHS_BETWEEN`, `EXTRACT`, `LISTAGG`, `LPAD`, `TRANSLATE`, `SQRT`, etc.).
     - **10 Reportes Específicos (`E01` – `E10`)**: Consultas analíticas sobre **múltiples tablas** (4 a 5 tablas) y lógica específica, incluyendo evaluación en los **últimos 5 años** de personal y actividades que superaron sus propias marcas (`WITH` CTEs, `LAG`, `DENSE_RANK`, `RANK`, `RATIO_TO_REPORT`, subconsultas).
     - **10 Reportes Complejos (`C01` – `C10`)**: Creados a partir de **programas PL/SQL** (`sp_rep_complejo_01` a `sp_rep_complejo_10`) y **funciones almacenadas** (`fn_peso_conservacion`, `fn_etiqueta_uicn`, `fn_categoria_turista`, `fn_ocupacion_actividad`, `fn_indice_desempeno_personal`, `fn_proyectar_poblacion_logistica`), empleando todos los controles vistos (`IF/ELSIF/ELSE`, `CASE`, `WHILE`, `FOR`, `LOOP ... EXIT WHEN`, cursores explícitos y parametrizados, `%TYPE`, `%ROWTYPE`, `RECORD`, `VARRAY`, colecciones SQL y manejo de `EXCEPTION`).
     - **5 Reportes de Control (`K01` – `K05`)**: Creados a partir de **7 disparadores (triggers)** (`trg_ctrl_*`), utilizando **tablas temporales globales (`GTT_CTRL_*`)**, **vistas de control (`VW_CTRL_*`)**, **procedimientos almacenados (`sp_rep_control_01` a `sp_rep_control_05`)** y **funciones PL/SQL** (`fn_nivel_riesgo_control`).

## Scripts de Base de Datos

- `proyecto_completo.sql`: Esquema base para Oracle XE local (perfiles, usuarios, roles, tablas, vistas y datos base).
- `plsql_reportes_control.sql`: Tablas de auditoría/control, 5 tablas temporales globales (`GTT`), 5 vistas de control, tipos SQL, 7 disparadores (`TRIGGER`), 7 funciones PL/SQL y 15 procedimientos almacenados.
- `datos_historicos_reportes.sql`: Categorización UICN y datos históricos multi-anuales (2022–2026) que disparan automáticamente los triggers de control.
- `backend/setup_adb.js`: Despliegue completo desde cero en Oracle Autonomous Database (incluye automáticamente `deploy_plsql_adb.js`).
- `backend/deploy_plsql_adb.js`: Despliega de forma aditiva (sin borrar datos previos) todos los objetos PL/SQL, triggers y datos históricos en la ADB.

## Ejecución Local

### Backend
```bash
cd backend
copy .env.example .env
# completar credenciales Oracle, ADMIN_USER, ADMIN_PASS y JWT_SECRET
npm install
npm run dev
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

## Actualizar el Despliegue en Render

La base de datos Oracle Autonomous Database ya cuenta con los nuevos objetos PL/SQL, triggers y datos históricos desplegados. Para actualizar la interfaz web y el motor PDF en Render:

```bash
git add .
git commit -m "feat: modulo de 35 reportes PDF incrustados, programas PL/SQL y triggers de control"
git push origin main
```
