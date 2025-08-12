import { Injectable } from '@angular/core';
import { SaleRecord } from '../shared/shared.model';

@Injectable({
  providedIn: 'root',
})
export class DataAnalysisService {
  salesByCountry(
    sales: SaleRecord[],
    fechaInicio?: Date,
    fechaFin?: Date
  ): Record<string, { ingresos: number; cantidad: number }> {
    const filter = this.filterByDate(sales, fechaInicio, fechaFin);

    return filter.reduce((acc, sale) => {
      acc[sale.pais] = acc[sale.pais] || { ingresos: 0, cantidad: 0 };
      acc[sale.pais].ingresos += sale.ingreso;
      acc[sale.pais].cantidad += sale.cantidadVendida;
      return acc;
    }, {} as Record<string, { ingresos: number; cantidad: number }>);
  }

  salesByType(
    sales: SaleRecord[],
    fechaInicio?: Date,
    fechaFin?: Date
  ): Record<'caliente' | 'fría', { ingresos: number; cantidad: number }> {
    const filtrado = this.filterByDate(sales, fechaInicio, fechaFin);

    return filtrado.reduce((acc, sale) => {
      acc[sale.tipoDeVenta] = acc[sale.tipoDeVenta] || {
        ingresos: 0,
        cantidad: 0,
      };
      acc[sale.tipoDeVenta].ingresos += sale.ingreso;
      acc[sale.tipoDeVenta].cantidad += sale.cantidadVendida;
      return acc;
    }, {} as Record<'caliente' | 'fría', { ingresos: number; cantidad: number }>);
  }

  salesByTeam(
    sales: SaleRecord[],
    fechaInicio?: Date,
    fechaFin?: Date
  ): Record<string, { ingresos: number; cantidad: number }> {
    const filter = this.filterByDate(sales, fechaInicio, fechaFin);

    return filter.reduce((acc, sale) => {
      acc[sale.equipo] = acc[sale.equipo] || { ingresos: 0, cantidad: 0 };
      acc[sale.equipo].ingresos += sale.ingreso;
      acc[sale.equipo].cantidad += sale.cantidadVendida;
      return acc;
    }, {} as Record<string, { ingresos: number; cantidad: number }>);
  }

  salesByLanguage(
    sales: SaleRecord[],
    fechaInicio?: Date,
    fechaFin?: Date
  ): Record<string, { ingresos: number; cantidad: number }> {
    const filtrado = this.filterByDate(sales, fechaInicio, fechaFin);

    return filtrado.reduce((acc, sale) => {
      acc[sale.idioma] = acc[sale.idioma] || { ingresos: 0, cantidad: 0 };
      acc[sale.idioma].ingresos += sale.ingreso;
      acc[sale.idioma].cantidad += sale.cantidadVendida;
      return acc;
    }, {} as Record<string, { ingresos: number; cantidad: number }>);
  }

  salesOverTime(
    sales: SaleRecord[],
    fechaInicio?: Date,
    fechaFin?: Date
  ): Record<string, { ingresos: number; cantidad: number }> {
    const filtrado = this.filterByDate(sales, fechaInicio, fechaFin);

    return filtrado.reduce((acc, sale) => {
      const fechaKey = sale.fechaDeVenta.toISOString().split('T')[0];
      acc[fechaKey] = acc[fechaKey] || { ingresos: 0, cantidad: 0 };
      acc[fechaKey].ingresos += sale.ingreso;
      acc[fechaKey].cantidad += sale.cantidadVendida;
      return acc;
    }, {} as Record<string, { ingresos: number; cantidad: number }>);
  }
  
  private filterByDate(
    sales: SaleRecord[],
    fechaInicio?: Date,
    fechaFin?: Date
  ): SaleRecord[] {
    return sales.filter((sale) => {
      if (fechaInicio && sale.fechaDeVenta < fechaInicio) return false;
      if (fechaFin && sale.fechaDeVenta > fechaFin) return false;
      return true;
    });
  }
}
