import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { jsPDF } from 'jspdf';
import { RestauranteService, Producto, Pedido, Estadisticas, ReporteFechas } from './services/restaurante.service';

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

  // Variables de Autenticación
  logueado = false;
  loginUsuario = '';
  loginClave = '';
  errorLogin = '';

  // Variables del POS
  menu: Producto[] = [];
  carrito: Producto[] = [];
  historial: Pedido[] = [];
  estadisticas: Estadisticas = { totalPedidos: 0, ingresosTotales: 0, ticketPromedio: 0 };

  clienteNombre = '';
  metodoPago = 'EFECTIVO';

  productoEditandoId: number | null = null;
  nuevoNombre = '';
  nuevoPrecio: number | null = null;
  nuevaCategoria = 'COMIDA';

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
  }

  filtrarPorFechas(): void {
    if (!this.fechaInicio || !this.fechaFin) {
      return alert('Selecciona tanto la fecha inicial como la fecha final.');
    }

    this.restauranteService.obtenerReportePorFechas(this.fechaInicio, this.fechaFin).subscribe((reporte: ReporteFechas) => {
      this.historial = reporte.pedidos.reverse();
      this.estadisticas = {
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

  agregarAlCarrito(producto: Producto): void {
    this.carrito.push(producto);
  }

  vaciarCarrito(): void {
    this.carrito = [];
  }

  get subtotal(): number {
    return this.carrito.reduce((sum, item) => sum + item.precio, 0);
  }

  get totalFinal(): number {
    return this.metodoPago === 'EFECTIVO' ? this.subtotal * 0.90 : this.subtotal;
  }

  confirmarPedido(): void {
    if (!this.clienteNombre.trim()) return alert('Escribe el nombre del cliente.');
    if (this.carrito.length === 0) return alert('Agrega al menos un producto.');

    const ids = this.carrito.map(p => p.id!);
    this.restauranteService.crearPedido(this.clienteNombre, this.metodoPago, ids).subscribe(() => {
      alert('¡Pedido guardado en Spring Boot!');
      this.clienteNombre = '';
      this.vaciarCarrito();
      this.cargarTodo();
    });
  }

  seleccionarParaEditar(producto: Producto): void {
    this.productoEditandoId = producto.id!;
    this.nuevoNombre = producto.nombre;
    this.nuevoPrecio = producto.precio;
    this.nuevaCategoria = producto.categoria;
  }

  cancelarEdicion(): void {
    this.productoEditandoId = null;
    this.nuevoNombre = '';
    this.nuevoPrecio = null;
    this.nuevaCategoria = 'COMIDA';
  }

  guardarProducto(): void {
    if (!this.nuevoNombre.trim() || !this.nuevoPrecio || this.nuevoPrecio <= 0) {
      return alert('Ingresa un nombre y precio válidos.');
    }

    const datos: Producto = {
      nombre: this.nuevoNombre,
      precio: this.nuevoPrecio,
      categoria: this.nuevaCategoria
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

  actualizarEstado(pedidoId: number, nuevoEstado: string): void {
    this.restauranteService.cambiarEstadoPedido(pedidoId, nuevoEstado).subscribe(() => {
      this.cargarTodo();
    });
  }

  descargarRecibo(pedido: Pedido): void {
    const doc = new jsPDF();

    doc.setFontSize(18);
    doc.text('COMIDAS RAPIDAS POS', 20, 20);

    doc.setFontSize(11);
    doc.text(`Recibo de Venta #${pedido.id}`, 20, 30);
    doc.text(`Cliente: ${pedido.nombreCliente}`, 20, 37);
    doc.text(`Metodo de Pago: ${pedido.metodoPago}`, 20, 44);
    doc.text(`Estado: ${pedido.estado || 'PENDIENTE'}`, 20, 51);
    doc.text(`Fecha: ${new Date(pedido.fecha).toLocaleString()}`, 20, 58);

    doc.line(20, 63, 190, 63);
    doc.text('Productos:', 20, 71);

    let y = 79;
    pedido.detalles.forEach(d => {
      const subtotalItem = d.cantidad * d.producto.precio;
      doc.text(`${d.cantidad}x ${d.producto.nombre}`, 25, y);
      doc.text(`$${subtotalItem.toLocaleString()}`, 160, y);
      y += 8;
    });

    doc.line(20, y + 2, 190, y + 2);
    doc.setFontSize(13);
    doc.text(`TOTAL PAGADO: $${pedido.totalPagado.toLocaleString()}`, 20, y + 12);

    doc.save(`recibo-pedido-${pedido.id}.pdf`);
  }
}