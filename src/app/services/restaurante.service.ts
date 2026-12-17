import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, tap } from 'rxjs';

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
  estado: string;
  detalles: DetallePedido[];
  totalPagado: number;
  fecha: string;
}

export interface Estadisticas {
  totalPedidos: number;
  ingresosTotales: number;
  ticketPromedio: number;
}

export interface ReporteFechas {
  pedidos: Pedido[];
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
  private authToken: string | null = localStorage.getItem('pos_auth');

  private getHeaders(): HttpHeaders {
    return new HttpHeaders({
      Authorization: this.authToken ? `Basic ${this.authToken}` : ''
    });
  }

  estaAutenticado(): boolean {
    return !!this.authToken;
  }

  login(usuario: string, clave: string): Observable<any> {
    const token = btoa(`${usuario}:${clave}`);
    const headers = new HttpHeaders({ Authorization: `Basic ${token}` });

    return this.http.get(`${this.apiUrl}/auth/login`, { headers }).pipe(
      tap(() => {
        this.authToken = token;
        localStorage.setItem('pos_auth', token);
      })
    );
  }

  logout(): void {
    this.authToken = null;
    localStorage.removeItem('pos_auth');
  }

  obtenerMenu(): Observable<Producto[]> {
    return this.http.get<Producto[]>(`${this.apiUrl}/menu`, { headers: this.getHeaders() });
  }

  agregarProducto(producto: Producto): Observable<Producto> {
    return this.http.post<Producto>(`${this.apiUrl}/menu`, producto, { headers: this.getHeaders() });
  }

  editarProducto(id: number, producto: Producto): Observable<Producto> {
    return this.http.put<Producto>(`${this.apiUrl}/menu/${id}`, producto, { headers: this.getHeaders() });
  }

  eliminarProducto(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/menu/${id}`, { headers: this.getHeaders() });
  }

  crearPedido(cliente: string, metodoPago: string, idsProductos: number[]): Observable<Pedido> {
    return this.http.post<Pedido>(
      `${this.apiUrl}/pedidos?cliente=${encodeURIComponent(cliente)}&metodoPago=${metodoPago}`,
      idsProductos,
      { headers: this.getHeaders() }
    );
  }

  obtenerHistorial(): Observable<Pedido[]> {
    return this.http.get<Pedido[]>(`${this.apiUrl}/pedidos`, { headers: this.getHeaders() });
  }

  cambiarEstadoPedido(id: number, nuevoEstado: string): Observable<Pedido> {
    return this.http.put<Pedido>(
      `${this.apiUrl}/pedidos/${id}/estado?nuevoEstado=${nuevoEstado}`,
      {},
      { headers: this.getHeaders() }
    );
  }

  obtenerEstadisticas(): Observable<Estadisticas> {
    return this.http.get<Estadisticas>(`${this.apiUrl}/estadisticas`, { headers: this.getHeaders() });
  }

  obtenerReportePorFechas(inicio: string, fin: string): Observable<ReporteFechas> {
    return this.http.get<ReporteFechas>(
      `${this.apiUrl}/reportes?inicio=${inicio}&fin=${fin}`,
      { headers: this.getHeaders() }
    );
  }
}