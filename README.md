# 🖥️ Comidas Rápidas POS (La Flautería) — Frontend Web (Angular)

SPA desarrollada en **Angular** para la operación de Punto de Venta (POS) de **La Flautería** (NIT `63343698`, Bogotá D.C.), con control visual de inventario, alerta de stock bajo y reposición rápida, clientes frecuentes con autocompletado, facturación conforme al régimen colombiano (**INC 8 %** / **No responsable 0 %**), recibo PDF, envío por WhatsApp y arqueo diario de caja, conectada a `comidasrapidas-api`.

## ✨ Funcionalidades Principales

* **Acceso y Vistas por Rol:** Inicio de sesión con persistencia en `localStorage` (`pos_auth`, `pos_user`, `pos_rol`) y vistas diferenciadas para `ADMIN` y `CAJERO` mediante `@if (esAdmin)`.
* **Control de Inventario y Alerta de Stock Bajo:** Indicador visual de `stock` por producto, bloqueo automático al agotarse, banner superior de alerta para productos con `5` unidades o menos y botón de reposición rápida (`+10`) para `ADMIN`.
* **Comensales Frecuentes con Autocompletado:** Consulta automática al salir (`blur`) o presionar `Enter` en el campo de documento (`GET /api/clientes/{documento}`), cargando tipo de documento (`CC`, `NIT`, `CE`, `PP`), nombre o razón social, teléfono y correo electrónico.
* **Facturación Colombia, Recibo PDF (`jsPDF`) y WhatsApp (`WA`):**
  * Consecutivo de factura (`POS-000001`), soporte para `Consumidor Final` (`222222222222`), descuento por efectivo (10 %), impuesto sumado aparte sobre la base gravable con selector entre **INC 8 %** y **No responsable (0 %)**, y propina voluntaria opcional (10 %, no gravada).
  * Descarga directa de tirilla PDF (80 mm) con datos de **La Flautería** (`NIT: 63343698`, `Carrera 19A # 154-15 Int.1 - Bogotá D.C.`, `Resolución DIAN: GLORY63343698`).
  * Botón **WA** en el historial para abrir WhatsApp con el resumen de la factura dirigido al celular del comensal (prefijo `+57` automático para líneas móviles de 10 dígitos en Colombia).
* **Arqueo y Cierre de Caja Diario:** Panel administrativo con ventas del día por medio de pago, impuesto y propinas recaudadas, captura de efectivo físico contado, cálculo de sobrante/faltante e historial de cierres recientes.
* **Cocina, Empleados y Reportes:** Cambio de estado de pedidos (`PENDIENTE`, `EN_PREPARACION`, `ENTREGADO`), gestión de cuentas de empleados, ranking de ventas por cajero y filtro de historial por rango de fechas.

## 🛠️ Stack Tecnológico

* **Framework:** Angular (Standalone Components, `@if` / `@for`, `ChangeDetectorRef`)
* **Lenguajes:** TypeScript, HTML5, CSS3
* **Documentos:** `jsPDF`
* **Comunicación HTTP:** `HttpClient` con autenticación HTTP Basic

## 🚀 Ejecución en Desarrollo y Producción

1. Clonar el repositorio e instalar dependencias con `npm install`.
2. Para desarrollo local con backend en el puerto `8080`, configurar `apiUrl = 'http://localhost:8080/api'` en `src/app/services/restaurante.service.ts` y ejecutar `npx ng serve --port 4200 -o`.
3. Para producción integrada dentro del `.jar` en la Raspberry Pi 5 (`http://192.168.2.38:8080`), usar `apiUrl = '/api'`, compilar con `npx ng build` y copiar `dist/.../browser/` hacia `comidasrapidas-api/src/main/resources/static/` (automatizado con `deploy-pos.ps1`).

## 🔗 Repositorio Backend Relacionado

* [comidasrapidas-api](https://github.com/edgarrodriguezjaimes/comidasrapidas-api)

## 👨‍💻 Autor

**Edgar Rodríguez Jaimes** — Desarrollador Java Full Stack