import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { jsPDF } from 'jspdf';
import {
  RestauranteService,
  Producto,
  Pedido,
  Estadisticas,
  ReporteFechas,
  Empleado,
  ResumenCaja,
  CierreCaja
} from './services/restaurante.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {
  private restauranteService = inject(RestauranteService);
  private cdr = inject(ChangeDetectorRef);

  // Autenticación
  logueado = false;
  loginUsuario = '';
  loginClave = '';
  errorLogin = '';

  // Datos POS
  menu: Producto[] = [];
  carrito: Producto[] = [];
  historial: Pedido[] = [];
  empleados: Empleado[] = [];
  estadisticas: Estadisticas = {
    totalPedidos: 0,
    ingresosTotales: 0,
    ticketPromedio: 0,
    ventasPorEmpleado: []
  };

  // Orden y Facturación Colombia
  clienteTipoDocumento = 'CC';
  clienteDocumento = '';
  clienteNombre = '';
  clienteTelefono = '';
  clienteCorreo = '';
  estadoClienteBusqueda = '';
  regimenImpuesto: 'INC' | 'NO_RESPONSABLE' = 'INC';
  metodoPago = 'EFECTIVO';
  incluirServicio = true;

  // Edición/Creación Producto e Inventario
  productoEditandoId: number | null = null;
  nuevoNombre = '';
  nuevoPrecio: number | null = null;
  nuevaCategoria = 'COMIDA';
  nuevoStock: number | null = 20;

  // Creación Empleado
  empUsername = '';
  empPassword = '';
  empRol = 'CAJERO';

  // Cierre y Arqueo de Caja Diario
  resumenCaja: ResumenCaja | null = null;
  cierresCaja: CierreCaja[] = [];
  efectivoContado: number | null = null;

  // Filtros
  fechaInicio = '';
  fechaFin = '';
  filtroActivo = false;

  ngOnInit(): void {
    this.logueado = this.restauranteService.estaAutenticado();
    if (this.logueado) {
      this.cargarTodo();
    }
  }

  iniciarSesion(): void {
    this.errorLogin = '';
    this.restauranteService.login(this.loginUsuario, this.loginClave).subscribe({
      next: () => {
        this.logueado = true;
        this.loginUsuario = '';
        this.loginClave = '';
        this.cargarTodo();
        this.cdr.detectChanges();
      },
      error: () => {
        this.errorLogin = 'Usuario o contraseña incorrectos.';
        this.cdr.detectChanges();
      }
    });
  }

  cerrarSesion(): void {
    this.restauranteService.logout();
    this.logueado = false;
    this.cdr.detectChanges();
  }

  get usuarioLogueado(): string {
    return this.restauranteService.obtenerUsuario();
  }

  get esAdmin(): boolean {
    return this.restauranteService.esAdmin();
  }

  cargarTodo(): void {
    this.restauranteService.obtenerMenu().subscribe(data => {
      this.menu = data;
      this.cdr.detectChanges();
    });
    this.restauranteService.obtenerHistorial().subscribe(data => {
      this.historial = data.reverse();
      this.cdr.detectChanges();
    });
    this.restauranteService.obtenerEstadisticas().subscribe(data => {
      this.estadisticas = data;
      this.cdr.detectChanges();
    });
    if (this.esAdmin) {
      this.restauranteService.obtenerEmpleados().subscribe(data => {
        this.empleados = data;
        this.cdr.detectChanges();
      });
      this.restauranteService.obtenerResumenCaja().subscribe(data => {
        this.resumenCaja = data;
        this.cdr.detectChanges();
      });
      this.restauranteService.obtenerCierresCaja().subscribe(data => {
        this.cierresCaja = data.reverse();
        this.cdr.detectChanges();
      });
    }
  }

  // --- AUTOCOMPLETADO DE COMENSALES ---
  buscarComensal(): void {
    const doc = this.clienteDocumento.trim();
    this.estadoClienteBusqueda = '';
    if (!doc || doc === '222222222222') {
      return;
    }
    this.restauranteService.buscarCliente(doc).subscribe({
      next: (cliente) => {
        this.clienteTipoDocumento = cliente.tipoDocumento || 'CC';
        this.clienteNombre = cliente.nombre || '';
        this.clienteTelefono = cliente.telefono || '';
        this.clienteCorreo = cliente.correo || '';
        this.estadoClienteBusqueda = 'Cliente frecuente cargado automáticamente.';
        this.cdr.detectChanges();
      },
      error: () => {
        this.estadoClienteBusqueda = 'Cliente nuevo: se guardará al facturar.';
        this.cdr.detectChanges();
      }
    });
  }

  // --- CÁLCULOS EN TIEMPO REAL ---
  get subtotal(): number {
    return this.carrito.reduce((sum, item) => sum + item.precio, 0);
  }

  get descuento(): number {
    return this.metodoPago === 'EFECTIVO' ? this.subtotal * 0.10 : 0;
  }

  get baseGravable(): number {
    return this.subtotal - this.descuento;
  }

  get valorIva(): number {
    return this.regimenImpuesto === 'NO_RESPONSABLE' ? 0 : this.baseGravable * 0.08;
  }

  get etiquetaImpuesto(): string {
    return this.regimenImpuesto === 'NO_RESPONSABLE' ? 'No responsable (0%)' : 'INC (8%)';
  }

  get servicioVoluntario(): number {
    return this.incluirServicio ? this.baseGravable * 0.10 : 0;
  }

  get totalFinal(): number {
    return this.baseGravable + this.valorIva + this.servicioVoluntario;
  }

  agregarAlCarrito(producto: Producto): void {
    const enCarrito = this.carrito.filter(item => item.id === producto.id).length;
    const disponible = producto.stock ?? 0;
    if (enCarrito >= disponible) {
      return alert(`No hay más unidades disponibles de ${producto.nombre} (stock: ${disponible}).`);
    }
    this.carrito.push(producto);
  }

  vaciarCarrito(): void {
    this.carrito = [];
  }

  confirmarPedido(): void {
    if (this.carrito.length === 0) return alert('Agrega al menos un producto.');

    const doc = this.clienteDocumento.trim();
    const nombre = this.clienteNombre.trim() || (doc && doc !== '222222222222' ? '' : 'Consumidor Final');
    if (!nombre) return alert('Escribe el nombre del cliente.');

    const ids = this.carrito.map(p => p.id!);
    this.restauranteService.crearPedido(
      nombre,
      doc,
      this.metodoPago,
      this.incluirServicio,
      ids,
      this.clienteTipoDocumento,
      this.clienteTelefono.trim(),
      this.clienteCorreo.trim(),
      this.regimenImpuesto
    ).subscribe({
      next: (pedido) => {
        alert(`¡Factura ${pedido.numeroFactura || '#' + pedido.id} registrada con éxito!`);
        this.clienteTipoDocumento = 'CC';
        this.clienteDocumento = '';
        this.clienteNombre = '';
        this.clienteTelefono = '';
        this.clienteCorreo = '';
        this.estadoClienteBusqueda = '';
        this.vaciarCarrito();
        this.cargarTodo();
      },
      error: (err) => {
        alert(err.error?.message || 'No se pudo facturar (verifica el stock disponible).');
        this.cargarTodo();
      }
    });
  }

  // --- CRUD PRODUCTOS E INVENTARIO ---
  seleccionarParaEditar(producto: Producto): void {
    this.productoEditandoId = producto.id!;
    this.nuevoNombre = producto.nombre;
    this.nuevoPrecio = producto.precio;
    this.nuevaCategoria = producto.categoria;
    this.nuevoStock = producto.stock ?? 0;
  }

  cancelarEdicion(): void {
    this.productoEditandoId = null;
    this.nuevoNombre = '';
    this.nuevoPrecio = null;
    this.nuevaCategoria = 'COMIDA';
    this.nuevoStock = 20;
  }

  guardarProducto(): void {
    if (!this.nuevoNombre.trim() || !this.nuevoPrecio || this.nuevoPrecio <= 0) {
      return alert('Ingresa un nombre y precio válidos.');
    }
    if (this.nuevoStock === null || this.nuevoStock < 0) {
      return alert('Ingresa un stock válido (0 o mayor).');
    }

    const datos: Producto = {
      nombre: this.nuevoNombre,
      precio: this.nuevoPrecio,
      categoria: this.nuevaCategoria,
      stock: this.nuevoStock
    };

    if (this.productoEditandoId) {
      this.restauranteService.editarProducto(this.productoEditandoId, datos).subscribe(() => {
        this.cancelarEdicion();
        this.cargarTodo();
      });
    } else {
      this.restauranteService.agregarProducto(datos).subscribe(() => {
        this.cancelarEdicion();
        this.cargarTodo();
      });
    }
  }

  borrarProducto(id: number): void {
    if (confirm('¿Seguro que deseas eliminar este producto del menú?')) {
      this.restauranteService.eliminarProducto(id).subscribe({
        next: () => this.cargarTodo(),
        error: () => alert('No se puede eliminar un producto que ya pertenece a pedidos registrados.')
      });
    }
  }

  // --- GESTIÓN EMPLEADOS ---
  registrarEmpleado(): void {
    if (!this.empUsername.trim() || !this.empPassword.trim()) {
      return alert('Completa usuario y contraseña del empleado.');
    }
    this.restauranteService.crearEmpleado(this.empUsername, this.empPassword, this.empRol).subscribe({
      next: () => {
        alert('Empleado creado correctamente.');
        this.empUsername = '';
        this.empPassword = '';
        this.empRol = 'CAJERO';
        this.cargarTodo();
      },
      error: () => alert('Error: El nombre de usuario ya existe.')
    });
  }

  borrarEmpleado(id: number, username: string): void {
    if (username === this.usuarioLogueado) return alert('No puedes eliminar tu propio usuario activo.');
    if (confirm(`¿Eliminar la cuenta de ${username}?`)) {
      this.restauranteService.eliminarEmpleado(id).subscribe(() => this.cargarTodo());
    }
  }

  // --- CIERRE Y ARQUEO DE CAJA DIARIO ---
  ejecutarCierreCaja(): void {
    if (this.efectivoContado === null || this.efectivoContado < 0) {
      return alert('Ingresa el efectivo físico contado en caja.');
    }
    this.restauranteService.cerrarCaja(this.efectivoContado).subscribe(cierre => {
      const estado = cierre.diferenciaEfectivo === 0
        ? 'Caja cuadrada'
        : (cierre.diferenciaEfectivo > 0 ? 'Sobrante' : 'Faltante');
      alert(`Cierre #${cierre.id} guardado (${estado}: $${cierre.diferenciaEfectivo.toLocaleString()}).`);
      this.efectivoContado = null;
      this.cargarTodo();
    });
  }

  // --- PEDIDOS, REPORTES Y PDF ---
  actualizarEstado(pedidoId: number, nuevoEstado: string): void {
    this.restauranteService.cambiarEstadoPedido(pedidoId, nuevoEstado).subscribe(() => this.cargarTodo());
  }

  filtrarPorFechas(): void {
    if (!this.fechaInicio || !this.fechaFin) return alert('Selecciona fecha inicial y final.');

    this.restauranteService.obtenerReportePorFechas(this.fechaInicio, this.fechaFin).subscribe((reporte: ReporteFechas) => {
      this.historial = reporte.pedidos.reverse();
      this.estadisticas = {
        ...this.estadisticas,
        totalPedidos: reporte.totalPedidos,
        ingresosTotales: reporte.ingresosTotales,
        ticketPromedio: reporte.ticketPromedio
      };
      this.filtroActivo = true;
      this.cdr.detectChanges();
    });
  }

  limpiarFiltroFechas(): void {
    this.fechaInicio = '';
    this.fechaFin = '';
    this.filtroActivo = false;
    this.cargarTodo();
  }

// --- ALERTA DE STOCK BAJO Y REPOSICIÓN RÁPIDA ---
  get productosStockBajo(): Producto[] {
    return this.menu.filter(p => (p.stock ?? 0) <= 5);
  }

  reponerStock(producto: Producto, cantidad: number = 10): void {
    if (!producto.id) return;
    const actualizado: Producto = {
      nombre: producto.nombre,
      precio: producto.precio,
      categoria: producto.categoria,
      stock: (producto.stock ?? 0) + cantidad
    };
    this.restauranteService.editarProducto(producto.id, actualizado).subscribe({
      next: () => this.cargarTodo(),
      error: () => alert(`No se pudo reponer stock de ${producto.nombre}.`)
    });
  }

  // --- ENVÍO DE FACTURA POR WHATSAPP (COLOMBIA +57) ---
  enviarPorWhatsApp(ped: Pedido): void {
    let tel = (ped.telefonoCliente || '').replace(/\D/g, '');
    if (!tel) {
      const ingresado = prompt('Este pedido no tiene teléfono. Ingresa el celular (10 dígitos):', '');
      if (!ingresado) return;
      tel = ingresado.replace(/\D/g, '');
    }
    if (tel.length === 10 && tel.startsWith('3')) {
      tel = '57' + tel;
    }

    const numero = ped.numeroFactura || ('#' + ped.id);
    const impuestoLabel = ped.tipoImpuesto || 'INC 8%';
    const items = ped.detalles
      .map(d => '- ' + d.cantidad + 'x ' + d.producto.nombre + ': $' + (d.cantidad * d.producto.precio).toLocaleString('es-CO'))
      .join('\n');

    const lineas = [
      '*LA FLAUTERÍA*',
      'NIT: 63343698 | Res. DIAN: GLORY63343698',
      'Factura de Venta: ' + numero,
      'Fecha: ' + new Date(ped.fecha).toLocaleString('es-CO'),
      'Cliente: ' + ped.nombreCliente + ' (' + (ped.tipoDocumentoCliente || 'CC') + ' ' + ped.documentoCliente + ')',
      '',
      items,
      '',
      'Subtotal: $' + ped.subtotal.toLocaleString('es-CO'),
      ped.descuento > 0 ? 'Descuento Efectivo: -$' + ped.descuento.toLocaleString('es-CO') : '',
      impuestoLabel + ': $' + ped.valorIva.toLocaleString('es-CO'),
      'Propina voluntaria: $' + ped.servicioVoluntario.toLocaleString('es-CO'),
      '*TOTAL PAGADO: $' + ped.totalPagado.toLocaleString('es-CO') + '*'
    ].filter(Boolean);

    const host = ['api', 'whatsapp', 'com'].join('.');
    const base = 'https://' + host + '/send';
    const query = 'phone=' + encodeURIComponent(tel) + '&text=' + encodeURIComponent(lineas.join('\n'));
    const url = base + '?' + query;

    const a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }
  
  descargarRecibo(ped: Pedido): void {
    const doc = new jsPDF({ unit: 'mm', format: [80, 195] });
    let y = 10;
    const numero = ped.numeroFactura || `#${ped.id}`;
    const impuestoLabel = ped.tipoImpuesto || 'INC 8%';

    doc.setFontSize(11);
    doc.text('LA FLAUTERÍA', 40, y, { align: 'center' });
    y += 4.5;
    doc.setFontSize(8);
    doc.text('NIT: 63343698', 40, y, { align: 'center' });
    y += 3.8;
    doc.text('Carrera 19A # 154-15 Int.1 - Bogotá D.C.', 40, y, { align: 'center' });
    y += 3.8;
    doc.text('Resolución DIAN: GLORY63343698', 40, y, { align: 'center' });
    y += 4.2;
    doc.text(`Factura de Venta: ${numero}`, 40, y, { align: 'center' });
    y += 4;
    doc.line(5, y, 75, y);
    y += 4;

    doc.text(`Fecha: ${new Date(ped.fecha).toLocaleString('es-CO')}`, 5, y);
    y += 4;
    doc.text(`Cliente: ${ped.nombreCliente}`, 5, y);
    y += 4;
    doc.text(`${ped.tipoDocumentoCliente || 'CC'}: ${ped.documentoCliente}`, 5, y);
    y += 4;
    if (ped.telefonoCliente) {
      doc.text(`Tel: ${ped.telefonoCliente}`, 5, y);
      y += 4;
    }
    if (ped.correoCliente) {
      doc.text(`Correo: ${ped.correoCliente}`, 5, y);
      y += 4;
    }
    doc.text(`Pago: ${ped.metodoPago} | Cajero: ${ped.atendidoPor || 'admin'}`, 5, y);
    y += 4;
    doc.line(5, y, 75, y);
    y += 5;

    for (const d of ped.detalles) {
      const totalLinea = d.cantidad * d.producto.precio;
      doc.text(`${d.cantidad}x ${d.producto.nombre}`, 5, y);
      doc.text(`$${totalLinea.toLocaleString('es-CO')}`, 75, y, { align: 'right' });
      y += 4.5;
    }

    doc.line(5, y, 75, y);
    y += 5;
    doc.text('Subtotal:', 5, y);
    doc.text(`$${ped.subtotal.toLocaleString('es-CO')}`, 75, y, { align: 'right' });
    y += 4;
    if (ped.descuento > 0) {
      doc.text('Descuento Efectivo:', 5, y);
      doc.text(`-$${ped.descuento.toLocaleString('es-CO')}`, 75, y, { align: 'right' });
      y += 4;
    }
    doc.text(`${impuestoLabel}:`, 5, y);
    doc.text(`$${ped.valorIva.toLocaleString('es-CO')}`, 75, y, { align: 'right' });
    y += 4;
    doc.text('Propina voluntaria:', 5, y);
    doc.text(`$${ped.servicioVoluntario.toLocaleString('es-CO')}`, 75, y, { align: 'right' });
    y += 5;
    doc.setFontSize(10);
    doc.text('TOTAL:', 5, y);
    doc.text(`$${ped.totalPagado.toLocaleString('es-CO')}`, 75, y, { align: 'right' });

    doc.save(`factura-${numero}.pdf`);
  }
}