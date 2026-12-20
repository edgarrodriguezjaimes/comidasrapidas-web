# 🖥️ Comidas Rápidas POS — Frontend Web (Angular)

SPA desarrollada en **Angular** para operación de Punto de Venta (POS), control visual de inventario, facturación con impuestos, arqueo diario de caja y administración de empleados, conectada a `comidasrapidas-api`.

## ✨ Funcionalidades Principales

* **Acceso y Vistas por Rol:** Inicio de sesión con persistencia en `localStorage` y vistas diferenciadas para `ADMIN` y `CAJERO` mediante `@if (esAdmin)`.
* **Control de Inventario en Vivo:** Indicador visual de `stock` por producto (alerta roja cuando quedan 5 unidades o menos), validación en carrito y bloqueo automático cuando un producto está agotado.
* **Facturación en Tiempo Real y PDF (`jsPDF`):** Registro de Cédula/NIT, cálculo instantáneo de subtotal, descuento por efectivo (10%), IVA (19%) y servicio voluntario opcional (10%), con descarga directa de factura PDF.
* **Arqueo y Cierre de Caja Diario:** Panel administrativo con ventas del día por medio de pago, impuestos recaudados, captura de efectivo físico contado, cálculo de sobrante/faltante e historial de cierres recientes.
* **Cocina, Empleados y Reportes:** Cambio de estado de pedidos (`PENDIENTE`, `EN_PREPARACION`, `ENTREGADO`), gestión de empleados, ranking de ventas por cajero y filtro por fechas.

## 🛠️ Stack Tecnológico

* **Framework:** Angular (Standalone Components, `@if` / `@for`, `ChangeDetectorRef`)
* **Lenguajes:** TypeScript, HTML5, CSS3
* **Documentos:** `jsPDF`
* **Comunicación HTTP:** `HttpClient` con autenticación HTTP Basic

## 🚀 Ejecución en Desarrollo

1. Clonar `https://github.com` e instalar dependencias con `npm install`.
2. Verificar `apiUrl` en `src/app/services/restaurante.service.ts` (`http://localhost:8080/api`).
3. Ejecutar `ng serve --port 4200 -o`.

## 🔗 Repositorio Backend Relacionado
* [comidasrapidas-api](https://github.com)

## 👨‍💻 Autor
**Edgar Rodríguez Jaimes** — Desarrollador Java Full Stack
