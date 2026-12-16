import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RestauranteService, Producto, Pedido, Estadisticas } from './services/restaurante.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.html', // Cambia a './app.component.html' si tu archivo se llama así
  styleUrl: './app.css'     // Cambia a './app.component.css' si tu archivo se llama así
})
export class App implements OnInit { // Cambia a AppComponent si tu clase se llamaba así
  private restauranteService = inject(RestauranteService);

  menu: Producto[] = [];
  carrito: Producto[] = [];
  historial: Pedido[] = [];
  estadisticas: Estadisticas = { totalPedidos: 0, ingresosTotales: 0, ticketPromedio: 0 };

  clienteNombre = '';
  metodoPago = 'EFECTIVO';

  nuevoNombre = '';
  nuevoPrecio: number | null = null;
  nuevaCategoria = 'COMIDA';

  ngOnInit(): void {
    this.cargarTodo();
  }

  cargarTodo(): void {
    this.restauranteService.obtenerMenu().subscribe(data => this.menu = data);
    this.restauranteService.obtenerHistorial().subscribe(data => this.historial = data.reverse());
    this.restauranteService.obtenerEstadisticas().subscribe(data => this.estadisticas = data);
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

  crearProducto(): void {
    if (!this.nuevoNombre.trim() || !this.nuevoPrecio || this.nuevoPrecio <= 0) {
      return alert('Ingresa un nombre y precio válidos.');
    }

    const nuevo: Producto = {
      nombre: this.nuevoNombre,
      precio: this.nuevoPrecio,
      categoria: this.nuevaCategoria
    };

    this.restauranteService.agregarProducto(nuevo).subscribe(() => {
      this.nuevoNombre = '';
      this.nuevoPrecio = null;
      this.cargarTodo();
    });
  }
}