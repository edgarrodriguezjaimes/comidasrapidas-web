import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, tap } from 'rxjs';

export interface Producto {
  id?: number;
  nombre: string;
  precio: number;
  categoria: string;
  stock: number;
}

export interface DetallePedido {
  id: number;
  producto: Producto;
  cantidad: number;
}

export interface Pedido {
  id: number;
  nombreCliente: string;
  documentoCliente: string;
  metodoPago: string;
  estado: string;
  atendidoPor: string;
  detalles: DetallePedido[];
  subtotal: number;
  descuento: number;
  valorIva: number;
  servicioVoluntario: number;
  totalPagado: number;
  fecha: string;
}

export interface VentaEmpleado {
  empleado: string;
  cantidadPedidos: number;
  totalVendido: number;
}

export interface Estadisticas {
  totalPedidos: number;
  ingresosTotales: number;
  ticketPromedio: number;
  ventasPorEmpleado?: VentaEmpleado[];
}

export interface ReporteFechas {
  pedidos: Pedido[];
  totalPedidos: number;
  ingresosTotales: number;
  ticketPromedio: number;
}

export interface Empleado {
  id: number;
  username: string;
  rol: string;
}

export interface ResumenCaja {
  fecha: string;
  totalPedidos: number;
  totalEfectivoSistema: number;
  totalTarjetaSistema: number;
  totalIva: number;
  totalServicio: number;
  totalGeneral: number;
  [key: string]: any;
}

export interface CierreCaja {
  id?: number;
  fechaCaja: string;
  fechaHoraCierre: string;
  cerradoPor: string;
  totalPedidos: number;
  totalEfectivoSistema: number;
  totalTarjetaSistema: number;
  totalIva: number;
  totalServicio: number;
  efectivoContado: number;
  diferenciaEfectivo: number;
  [key: string]: any;
}

@Injectable({
  providedIn: 'root'
})
export class RestauranteService {
  private http = inject(HttpClient);
  private apiUrl = 'http://192.168.2.38:8080';
  private authToken: string | null = localStorage.getItem('pos_auth');
  private usuarioActual: string = localStorage.getItem('pos_user') || '';
  private rolActual: string = localStorage.getItem('pos_rol') || '';

  private getHeaders(): HttpHeaders {
    return new HttpHeaders({
      Authorization: this.authToken ? `Basic ${this.authToken}` : ''
    });
  }

  estaAutenticado(): boolean { return !!this.authToken; }
  obtenerUsuario(): string { return this.usuarioActual; }
  esAdmin(): boolean { return this.rolActual === 'ADMIN'; }

  login(usuario: string, clave: string): Observable<any> {
    const token = btoa(`${usuario}:${clave}`);
    const headers = new HttpHeaders({ Authorization: `Basic ${token}` });

    return this.http.get<any>(`${this.apiUrl}/auth/login`, { headers }).pipe(
      tap((res) => {
        this.authToken = token;
        this.usuarioActual = res.usuario;
        this.rolActual = res.rol;
        localStorage.setItem('pos_auth', token);
        localStorage.setItem('pos_user', res.usuario);
        localStorage.setItem('pos_rol', res.rol);
      })
    );
  }

  logout(): void {
    this.authToken = null;
    this.usuarioActual = '';
    this.rolActual = '';
    localStorage.removeItem('pos_auth');
    localStorage.removeItem('pos_user');
    localStorage.removeItem('pos_rol');
  }

  // --- MENÚ ---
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

  // --- PEDIDOS Y FACTURACIÓN ---
  crearPedido(cliente: string, documento: string, metodoPago: string, incluirServicio: boolean, idsProductos: number[]): Observable<Pedido> {
    const url = `${this.apiUrl}/pedidos?cliente=${encodeURIComponent(cliente)}&documento=${encodeURIComponent(documento)}&metodoPago=${metodoPago}&incluirServicio=${incluirServicio}`;
    return this.http.post<Pedido>(url, idsProductos, { headers: this.getHeaders() });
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

  // --- EMPLEADOS ---
  obtenerEmpleados(): Observable<Empleado[]> {
    return this.http.get<Empleado[]>(`${this.apiUrl}/empleados`, { headers: this.getHeaders() });
  }

  crearEmpleado(username: string, password: string, rol: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/empleados`, { username, password, rol }, { headers: this.getHeaders() });
  }

  eliminarEmpleado(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/empleados/${id}`, { headers: this.getHeaders() });
  }

  // --- ESTADÍSTICAS Y REPORTES ---
  obtenerEstadisticas(): Observable<Estadisticas> {
    return this.http.get<Estadisticas>(`${this.apiUrl}/estadisticas`, { headers: this.getHeaders() });
  }

  obtenerReportePorFechas(inicio: string, fin: string): Observable<ReporteFechas> {
    return this.http.get<ReporteFechas>(
      `${this.apiUrl}/reportes?inicio=${inicio}&fin=${fin}`,
      { headers: this.getHeaders() }
    );
  }

  // --- CAJA Y ARQUEO DIARIO ---
  obtenerResumenCaja(): Observable<ResumenCaja> {
    return this.http.get<ResumenCaja>(`${this.apiUrl}/caja/resumen`, { headers: this.getHeaders() });
  }

  obtenerCierresCaja(): Observable<CierreCaja[]> {
    return this.http.get<CierreCaja[]>(`${this.apiUrl}/caja/cierres`, { headers: this.getHeaders() });
  }

  cerrarCaja(efectivoContado: number): Observable<CierreCaja> {
    return this.http.post<CierreCaja>(
      `${this.apiUrl}/caja/cerrar`,
      { efectivoContado },
      { headers: this.getHeaders() }
    );
  }
}