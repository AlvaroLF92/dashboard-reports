import { Component, ChangeDetectorRef, ViewChild } from '@angular/core';
import { DataAnalysisService } from '../../services/data-analysis.service';
import { SaleRecord, ReportPage } from '../../shared/shared.model';
import { SharedModule } from '../../shared/shared.module';
import { CommonModule } from '@angular/common';
import { FileUploaderComponent } from '../FileUploaderComponent/file-uploader.component';
import { ReportGeneratorComponent } from '../ReportGeneratorComponent/report-generator.component';
import { TimerComponent } from '../TimerComponent/timer.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    SharedModule,
    CommonModule,
    FileUploaderComponent,
    ReportGeneratorComponent,
    TimerComponent,
  ],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss'],
})
export class DashboardComponent {
  @ViewChild(ReportGeneratorComponent)
  reportComponent!: ReportGeneratorComponent;
  dataSource: SaleRecord[] = [];
  reportPages: ReportPage[] = [];
  chartData: any[] = [];
  showNotification = false;
  selectedStartDate: Date | null = null;
  selectedEndDate: Date | null = null;
  minDate: Date | null = null; 
  maxDate: Date | null = null; 
  selectedYear: number = new Date().getFullYear();
  selectedMonth: number = new Date().getMonth();
  private availableDates = new Set<number>(); 
  selectedAnalysis: '' | 'country' | 'saleType' | 'team' | 'time' | 'language' =
    '';

  constructor(
    private analysisService: DataAnalysisService,
    private cdr: ChangeDetectorRef
  ) {}

  // CARGA DE DATOS Y CONFIGURACIÓN INICIAL

  onDataLoaded(data: SaleRecord[]) {
    // Transformar strings de fecha a objetos Date
    this.dataSource = data.map((record) => ({
      ...record,
      fechaDeVenta: new Date(record.fechaDeVenta),
    }));

    if (this.dataSource.length) {
      // Extraer el rango de fechas
      this.availableDates = new Set(
        this.dataSource.map((d) => d.fechaDeVenta.setHours(0, 0, 0, 0))
      );

      const times = [...this.availableDates];
      this.minDate = new Date(Math.min(...times));
      this.maxDate = new Date(Math.max(...times));
      this.selectedStartDate = this.maxDate;
      this.selectedEndDate = this.maxDate;
    } else {
      this.availableDates.clear();
      this.selectedStartDate = null;
      this.selectedEndDate = null;
      this.minDate = null;
      this.maxDate = null;
    }

    // Mostramos que se han cargado los datos
    this.showNotification = true;
    setTimeout(() => (this.showNotification = false), 3000);
    this.selectedAnalysis = '';
    this.chartData = [];
  }

  // Función para habilitar sólo fechas con datos de venta
  dateFilter = (date: Date | null): boolean => {
    if (!date) return false;
    const time = date.setHours(0, 0, 0, 0);
    return this.availableDates.has(time);
  };

  // -------------------------------------------
  // EJECUCIÓN DE ANÁLISIS SEGÚN EL TIPO SELECCIONADO
  // -------------------------------------------
  runAnalysis(
    type: 'country' | 'saleType' | 'team' | 'time' | 'language' | ''
  ) {
    this.selectedAnalysis = type;

    // Validaciones básicas antes de ejecutar análisis
    if (
      !this.selectedStartDate ||
      !this.selectedEndDate ||
      !this.dataSource.length ||
      this.selectedStartDate > this.selectedEndDate ||
      !type
    ) {
      this.chartData = [];
      return;
    }

    let datosAnalizados:
      | Record<string, { ingresos: number; cantidad: number }>
      | Record<'caliente' | 'fría', { ingresos: number; cantidad: number }> =
      {};

    // Ejecutar el análisis adecuado según tipo seleccionado
    switch (type) {
      case 'country':
        datosAnalizados = this.analysisService.salesByCountry(
          this.dataSource,
          this.selectedStartDate,
          this.selectedEndDate
        );
        break;

      case 'saleType':
        datosAnalizados = this.analysisService.salesByType(
          this.dataSource,
          this.selectedStartDate,
          this.selectedEndDate
        );
        break;

      case 'team':
        datosAnalizados = this.analysisService.salesByTeam(
          this.dataSource,
          this.selectedStartDate,
          this.selectedEndDate
        );
        break;

      case 'language':
        datosAnalizados = this.analysisService.salesByLanguage(
          this.dataSource,
          this.selectedStartDate,
          this.selectedEndDate
        );
        break;

      case 'time':
        datosAnalizados = this.analysisService.salesOverTime(
          this.dataSource,
          this.selectedStartDate,
          this.selectedEndDate
        );
        break;

      default:
        this.chartData = [];
        return;
    }

    // Formatear datos para que el componente gráfico pueda consumirlos
    this.chartData = this.formatChartData(type, datosAnalizados);
  }

  // Convierte el resultado de análisis en formato adecuado para gráficos
  private formatChartData(analysisType: string, data: Record<any, any>): any[] {
    if (analysisType === 'time') {
      return [
        {
          name: 'Ventas',
          series: Object.entries(data).map(([key, value]) => ({
            name: key,
            value: value.ingresos,
          })),
        },
      ];
    } else {
      return Object.entries(data).map(([name, value]) => {
        if (typeof value === 'number') {
          return { name, value };
        } else if ('ingresos' in value) {
          return { name, value: value.ingresos };
        } else {
          return { name, value: 0 };
        }
      });
    }
  }

  // -------------------------------------------
  // FUNCIONALIDAD DE GENERACIÓN Y CAPTURA DE INFORMES
  // -------------------------------------------
  captureActiveChartAndAddToReport() {
    if (!this.selectedAnalysis || this.chartData.length === 0) return;

    const chartContainerId = `chart-${this.selectedAnalysis}`;
    const container = document.getElementById(chartContainerId);

    if (!container) {
      console.warn('No se encontró el contenedor de la gráfica para capturar');
      return;
    }

    const svgElement = container.querySelector('svg');

    if (!svgElement) {
      console.warn(
        'No se encontró el elemento SVG dentro del contenedor de la gráfica'
      );
      return;
    }

    const serializer = new XMLSerializer();
    const svgString = serializer.serializeToString(svgElement);

    const canvas = document.createElement('canvas');
    const bbox = svgElement.getBoundingClientRect();
    canvas.width = bbox.width;
    canvas.height = bbox.height;
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      console.warn('No se pudo obtener contexto 2D del canvas');
      return;
    }

    const img = new Image();
    const svgBlob = new Blob([svgString], {
      type: 'image/svg+xml;charset=utf-8',
    });
    const url = URL.createObjectURL(svgBlob);

    img.onload = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);

      const imgBase64 = canvas.toDataURL('image/png');

      this.reportPages.push({
        title: `Análisis: ${this.selectedAnalysis}`,
        startDate: this.selectedStartDate,
        endDate: this.selectedEndDate,
        analysisType: this.selectedAnalysis as
          | 'country'
          | 'saleType'
          | 'team'
          | 'time',
        chartData: [...this.chartData],
        image: imgBase64,
        filtersApplied: {
          fechaInicio: this.selectedStartDate?.toISOString(),
          fechaFin: this.selectedEndDate?.toISOString(),
          tipoDeVenta:
            this.selectedAnalysis === 'saleType' ? 'ambos' : undefined,
          status: 'ambos',
        },
      });
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      console.error('Error cargando la imagen SVG para captura');
    };

    img.src = url;
  }

  private delay(ms: number) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async generateFullReport(period: 'day' | 'month', date: Date): Promise<void> {
    if (!this.dataSource.length) return;

    let startDate: Date;
    let endDate: Date;

    if (period === 'day') {
      startDate = new Date(date);
      startDate.setHours(0, 0, 0, 0);
      endDate = new Date(startDate);
    } else {
      // mes
      startDate = new Date(date.getFullYear(), date.getMonth(), 1);
      startDate.setHours(0, 0, 0, 0);
      endDate = new Date(date.getFullYear(), date.getMonth() + 1, 0);
      endDate.setHours(0, 0, 0, 0);
    }

    let tiposDeAnalisis: (
      | 'country'
      | 'saleType'
      | 'team'
      | 'language'
      | 'time'
    )[];

    if (period === 'day') {
      tiposDeAnalisis = ['country', 'saleType', 'team', 'language'];
    } else {
      tiposDeAnalisis = ['country', 'saleType', 'team', 'language', 'time'];
    }

    const processNext = async (index: number): Promise<void> => {
      if (index >= tiposDeAnalisis.length) return;

      const tipo = tiposDeAnalisis[index];
      this.selectedStartDate = startDate;
      this.selectedEndDate = endDate;

      this.selectedAnalysis = tipo;
      this.runAnalysis(tipo);

      this.cdr.detectChanges();

      await this.delay(850);

      this.captureActiveChartAndAddToReport();

      await this.delay(350);

      await processNext(index + 1);
    };

    return processNext(0);
  }

  async onTimerCompleted() {
    if (!this.selectedStartDate) {
      console.warn('No hay fecha seleccionada para generar el reporte');
      return;
    }
    await this.generateFullReport('day', this.selectedStartDate);
    await this.generateFullReport('month', this.selectedStartDate);
    await new Promise((resolve) => setTimeout(resolve, 100));
    await this.reportComponent.sendReportByEmail();

  }

  cleanReportPages() {
    this.reportPages = [];
  }
}
