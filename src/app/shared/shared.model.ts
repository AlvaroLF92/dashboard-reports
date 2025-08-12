export interface SaleRecord {
  numeroDePedido: number;
  fechaDeVenta: Date;    
  producto: string;
  cantidadVendida: number;
  ingreso: number;
  tipoDeVenta: 'caliente' | 'fría';  
  idVendedor: number;
  nombre: string;
  email: string;
  idioma: string;          
  pais: string;
  equipo: string;
  status: 'activo' | 'baja';
  region: string;
}

export interface ReportPage {
  title: string;                  
  startDate: Date | null;          
  endDate: Date | null;            
  analysisType: 'country' | 'saleType' | 'team' | 'time';  
  chartData: Array<{               
    name: string;                  
    value: number;                 
  }>;
  image: string;                   
  salesSummary?: {                
    totalCantidad: number;         
    totalIngreso: number;         
    equipos?: Record<string, number>; 
    idiomas?: Record<string, number>; 
    tiposDeVenta?: Record<'caliente' | 'fría', number>; 
  };
  filtersApplied?: {               
    paises?: string[];
    regiones?: string[];
    vendedores?: string[];
    fechaInicio?: string;          
    fechaFin?: string;             
    tipoDeVenta?: 'caliente' | 'fría' | 'ambos';
    status?: 'activo' | 'baja' | 'ambos';
  };
}
