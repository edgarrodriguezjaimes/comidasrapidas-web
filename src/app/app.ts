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

  // Orden y Facturación
  clienteNombre = '';
  clienteDocumento = '';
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
    return this.baseGravable * 0.19;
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
    if (!this.clienteNombre.trim()) return alert('Escribe el nombre del cliente.');
    if (this.carrito.length === 0) return alert('Agrega al menos un producto.');

    const ids = this.carrito.map(p => p.id!);
    this.restauranteService.crearPedido(
      this.clienteNombre,
      this.clienteDocumento,
      this.metodoPago,
      this.incluirServicio,
      ids
    ).subscribe({
      next: () => {
        alert('¡Factura registrada con éxito!');
        this.clienteNombre = '';
        this.clienteDocumento = '';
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

  descargarRecibo(pedido: Pedido): void {
    const doc = new jsPDF();

    doc.setFontSize(18);
    doc.text('COMIDAS RAPIDAS POS - FACTURA DE VENTA', 20, 20);

    doc.setFontSize(10);
    doc.text(`Factura #: ${pedido.id}`, 20, 30);
    doc.text(`Fecha: ${new Date(pedido.fecha).toLocaleString()}`, 20, 36);
    doc.text(`Cliente: ${pedido.nombreCliente}`, 20, 42);
    doc.text(`CC / NIT: ${pedido.documentoCliente || '222222222222'}`, 20, 48);
    doc.text(`Atendido por: ${pedido.atendidoPor || 'Sistema'}`, 20, 54);
    doc.text(`Metodo de Pago: ${pedido.metodoPago} | Estado: ${pedido.estado}`, 20, 60);

    doc.line(20, 65, 190, 65);
    doc.setFontSize(11);
    doc.text('Detalle de Consumo:', 20, 72);

    let y = 80;
    pedido.detalles.forEach(d => {
      const subItem = d.cantidad * d.producto.precio;
      doc.text(`${d.cantidad}x ${d.producto.nombre}`, 25, y);
      doc.text(`$${subItem.toLocaleString()}`, 160, y);
      y += 7;
    });

    doc.line(20, y + 2, 190, y + 2);
    y += 10;

    doc.setFontSize(10);
    doc.text('Subtotal:', 120, y);
    doc.text(`$${(pedido.subtotal || pedido.totalPagado).toLocaleString()}`, 160, y);
    y += 6;
    if (pedido.descuento > 0) {
      doc.text('Descuento (10%):', 120, y);
      doc.text(`-$${pedido.descuento.toLocaleString()}`, 160, y);
      y += 6;
    }
    doc.text('IVA (19%):', 120, y);
    doc.text(`$${(pedido.valorIva || 0).toLocaleString()}`, 160, y);
    y += 6;
    doc.text('Servicio Voluntario (10%):', 120, y);
    doc.text(`$${(pedido.servicioVoluntario || 0).toLocaleString()}`, 160, y);
    y += 8;

    doc.setFontSize(13);
    doc.text('TOTAL PAGADO:', 110, y);
    doc.text(`$${pedido.totalPagado.toLocaleString()}`, 160, y);

    doc.save(`factura-pedido-${pedido.id}.pdf`);
  }
}