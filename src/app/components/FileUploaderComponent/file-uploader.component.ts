import { Component, EventEmitter, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SharedModule } from '../../shared/shared.module';
import { SaleRecord } from '../../shared/shared.model';


@Component({
  selector: 'app-file-uploader',
  standalone: true,
  imports: [CommonModule, SharedModule],
  templateUrl: './file-uploader.component.html',
  styleUrls: ['./file-uploader.component.scss'],
})
export class FileUploaderComponent {
  @Output() dataLoaded = new EventEmitter<SaleRecord[]>();

  private parseCsv(csv: string): any[] {
    const lines = csv.trim().split('\n');
    const rawHeaders = lines[0].split(',');
    const headers = rawHeaders.map(h => h.trim().toLowerCase().replace(/\s+/g, '')); // normalize headers

    return lines.slice(1).map(line => {
      const data = line.split(',');
      const obj: any = {};
      headers.forEach((header, i) => {
        obj[header] = data[i] ? data[i].trim() : '';
      });
      return obj;
    });
  }

  async processCsvFile(file: File): Promise<SaleRecord[]> {
    return new Promise<SaleRecord[]>((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = (e: any) => {
        try {
          const csv = e.target.result as string;
          const parsedData = this.parseCsv(csv);

          const dataWithDates = parsedData
            .map(record => {
              const fecha = new Date(record['fechadeventa']);
              if (isNaN(fecha.getTime())) {
                console.warn(`Fecha inválida: ${record['fechadeventa']}`);
                return null;
              }

              return {
                numeroDePedido: Number(record['númerodepedido']),
                fechaDeVenta: fecha,
                producto: record['producto'],
                cantidadVendida: Number(record['cantidadvendida']),
                ingreso: Number(record['ingreso']),
                tipoDeVenta: record['tipodeventa'] as 'caliente' | 'fría',
                idVendedor: Number(record['idvendedor']),
                nombre: record['nombre'],
                email: record['email'],
                idioma: record['idioma'],
                pais: record['país'],
                equipo: record['equipo'],
                status: record['status'] as 'activo' | 'baja',
                region: record['región'],
              } as SaleRecord;
            })
            .filter(r => r !== null) as SaleRecord[];

          resolve(dataWithDates);
        } catch (error) {
          reject(error);
        }
      };

      reader.onerror = error => reject(error);
      reader.readAsText(file);
    });
  }

  async onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (!input.files?.length) return;

    const file = input.files[0];
    try {
      const data = await this.processCsvFile(file);
      this.dataLoaded.emit(data);
    } catch (error) {
      console.error('Error al procesar el archivo:', error);
    }
  }
}
