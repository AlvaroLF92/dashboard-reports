import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { jsPDF } from 'jspdf';
import { SharedModule } from '../../shared/shared.module';
import { ReportPage } from '../../shared/shared.model';

declare let Email: any; // smtp.js global

@Component({
  selector: 'app-report',
  standalone: true,
  imports: [CommonModule, SharedModule],
  templateUrl: './report-generator.component.html',
  styleUrls: ['./report-generator.component.scss'],
})
export class ReportGeneratorComponent {
  @Input() pages: ReportPage[] = [];

  @Input() fullReportPeriod?: {
    period: 'day' | 'month';
    startDate: Date;
    endDate: Date;
  };

  isSendingEmail = false;

  private formatAnalysisType(
    type: 'country' | 'saleType' | 'team' | 'time' | 'language'
  ): string {
    switch (type) {
      case 'country':
        return 'Ventas por país';
      case 'saleType':
        return 'Ventas por tipo de venta';
      case 'team':
        return 'Ventas por equipo';
      case 'time':
        return 'Ventas a lo largo del tiempo';
      case 'language':
        return 'Ventas por idioma';
      default:
        return 'Análisis desconocido';
    }
  }

  private async addPageAnalysis(
    pdf: jsPDF,
    page: ReportPage,
    marginX: number,
    startY: number,
    maxWidth: number
  ) {
    const lineHeight = 10;
    pdf.setFontSize(12);

    if (!this.fullReportPeriod) {
      pdf.text(
        `Fecha inicio: ${
          page.startDate ? new Date(page.startDate).toLocaleDateString() : '-'
        }`,
        marginX,
        startY + 2 * lineHeight
      );
      pdf.text(
        `Fecha fin: ${
          page.endDate ? new Date(page.endDate).toLocaleDateString() : '-'
        }`,
        marginX,
        startY + 3 * lineHeight
      );
    }

    pdf.text(
      `Tipo de análisis: ${this.formatAnalysisType(page.analysisType)}`,
      marginX,
      startY + 4 * lineHeight
    );

    let currentY = startY + 5 * lineHeight;

    return new Promise<void>((resolve) => {
      if (!page.image) {
        resolve();
        return;
      }

      const img = new Image();
      img.src = page.image;
      img.onload = () => {
        const imgWidth = maxWidth;
        let imgHeight = (img.height * imgWidth) / img.width;
        const maxImgHeight =
          pdf.internal.pageSize.getHeight() / 2 - (currentY - startY) - 20;
        if (imgHeight > maxImgHeight) {
          imgHeight = maxImgHeight;
        }
        pdf.addImage(img, 'PNG', marginX, currentY, imgWidth, imgHeight);
        resolve();
      };
      img.onerror = () => resolve();
    });
  }

  private loadImage(url: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.src = url;
      img.onload = () => resolve(img);
      img.onerror = reject;
    });
  }

  async generatePDFBlob(): Promise<Blob> {
    if (this.pages.length === 0) {
      return new Blob();
    }

    const pdf = new jsPDF('p', 'mm', 'a4');
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();

    // --- Portada ---
    const logoUrl = '/logo_tech_transparente.png';
    const logo = await this.loadImage(logoUrl);
    const logoWidth = 80;
    const logoHeight = (logo.height * logoWidth) / logo.width;
    const logoX = (pageWidth - logoWidth) / 2;
    const logoY = 60;
    pdf.addImage(logo, 'PNG', logoX, logoY, logoWidth, logoHeight);

    pdf.setFontSize(22);
    pdf.text(
      'Informe de análisis de datos',
      pageWidth / 2,
      logoY + logoHeight + 20,
      { align: 'center' }
    );

    if (this.fullReportPeriod) {
      const { period, startDate, endDate } = this.fullReportPeriod;
      const formattedStart = new Date(startDate).toLocaleDateString();
      const formattedEnd = new Date(endDate).toLocaleDateString();
      const periodLabel = period === 'day' ? 'Diario' : 'Mensual';

      pdf.setFontSize(16);
      pdf.text(
        `Periodo: ${periodLabel} (${formattedStart} - ${formattedEnd})`,
        pageWidth / 2,
        logoY + logoHeight + 35,
        { align: 'center' }
      );
    }

    pdf.addPage();

    // --- Análisis ---
    const margin = 10;
    const usableWidth = pageWidth - margin * 2;

    for (let i = 0; i < this.pages.length; i += 2) {
      await this.addPageAnalysis(pdf, this.pages[i], margin, 10, usableWidth);

      if (i + 1 < this.pages.length) {
        await this.addPageAnalysis(
          pdf,
          this.pages[i + 1],
          margin,
          pageHeight / 2 + 10,
          usableWidth
        );
      }

      if (i + 2 < this.pages.length) {
        pdf.addPage();
      }
    }

    return pdf.output('blob');
  }

  // Métodos públicos para automatizar el proceso

  public async downloadPDF() {
    const blob = await this.generatePDFBlob();
    if (!blob.size) return;

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'informe.pdf';
    a.click();
    URL.revokeObjectURL(url);
  }

  public async sendReportByEmail() {
    if (this.pages.length === 0) return;

    this.isSendingEmail = true;

    try {
      const blob = await this.generatePDFBlob();
      if (!blob.size) {
        alert('No hay contenido para enviar.');
        this.isSendingEmail = false;
        return;
      }

      const base64Pdf = await this.blobToBase64(blob);

      await this.sendEmail(base64Pdf);

      alert('Correo enviado correctamente!');
    } catch (error) {
      console.error('Error enviando correo:', error);
      alert('Error enviando correo.');
    } finally {
      this.isSendingEmail = false;
    }
  }

  // Metodos privados de uso interno

  private blobToBase64(blob: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const dataUrl = reader.result as string;
        const base64 = dataUrl.split(',')[1];
        resolve(base64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  private sendEmail(base64Pdf: string): Promise<void> {
    return new Promise((resolve, reject) => {
      Email.send({
        Host: 'smtp.gmail.com',
        Username: 'alvarolopezfernandez1992@gmail.com',
        Password: 'wkzw nbvo ojxy wnfn', // Cambia por la contraseña de app generada
        To: 't72854249@gmail.com', 
        From: 'alvarolopezfernandez1992@gmail.com',
        Subject: 'Informe de Análisis (prueba técnica)',
        Body: 'Adjunto el informe generado automáticamente desde la app de pruebas.',
        Attachments: [
          {
            name: 'informe.pdf',
            data: 'data:application/pdf;base64,' + base64Pdf,
          },
        ],
      })
        .then(() => resolve())
        .catch((error: any) => reject(error));
    });
  }
}
