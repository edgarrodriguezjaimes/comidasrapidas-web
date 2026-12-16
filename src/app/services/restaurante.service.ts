import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Producto {
  id?: number;
  nombre: string;
  precio: number;
  categoria: string;
}

export interface DetallePedido {
  id: number;
  producto: Producto;
  cantidad: number;
}

export interface Pedido {
  id: number;
  nombreCliente: string;
  metodoPago: string;
  detalles: DetallePedido[];
  totalPagado: number;
  fecha: string;
}

export interface Estadisticas {
  totalPedidos: number;
  ingresosTotales: number;
  ticketPromedio: number;
}

@Injectable({
  providedIn: 'root'
})
export class RestauranteService {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:8080/api';

  obtenerMenu(): Observable<Producto[]> {
    return this.http.get<Producto[]>(`${this.apiUrl}/menu`);
  }

  agregarProducto(producto: Producto): Observable<Producto> {
    return this.http.post<Producto>(`${this.apiUrl}/menu`, producto);
  }

  crearPedido(cliente: string, metodoPago: string, idsProductos: number[]): Observable<Pedido> {
    return this.http.post<Pedido>(
      `${this.apiUrl}/pedidos?cliente=${encodeURIComponent(cliente)}&metodoPago=${metodoPago}`,
      idsProductos
    );
  }

  obtenerHistorial(): Observable<Pedido[]> {
    return this.http.get<Pedido[]>(`${this.apiUrl}/pedidos`);
  }

  obtenerEstadisticas(): Observable<Estadisticas> {
    return this.http.get<Estadisticas>(`${this.apiUrl}/estadisticas`);
  }
}