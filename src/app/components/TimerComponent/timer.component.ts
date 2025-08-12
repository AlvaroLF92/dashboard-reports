import { Component, EventEmitter, Output, ChangeDetectorRef } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { SharedModule } from '../../shared/shared.module';

@Component({
  selector: 'app-timer',
  standalone: true,
  templateUrl: './timer.component.html',
  styleUrls: ['./timer.component.scss'],
  imports: [
        DecimalPipe , SharedModule
  ],
})
export class TimerComponent {
  timerMinutes = 24;
  timerSeconds = 0;
  timerRunning = false;
  private timerStopRequested = false;

  @Output() timerCompleted = new EventEmitter<void>();

  constructor(private cdr: ChangeDetectorRef) {}

  ngOnInit() {
    this.resetTimer();
    this.startTimer();
  }

  ngOnDestroy() {
    this.stopTimer();
  }

  private delayTimer(ms: number) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  private async runTimerLoop() {
    while (!this.timerStopRequested && (this.timerMinutes > 0 || this.timerSeconds > 0)) {
      await this.delayTimer(1000);

      if (this.timerSeconds === 0) {
        if (this.timerMinutes === 0) {
          break;
        } else {
          this.timerMinutes--;
          this.timerSeconds = 59;
        }
      } else {
        this.timerSeconds--;
      }

      this.cdr.detectChanges();
    }

    this.timerRunning = false;

    if (!this.timerStopRequested) {
      this.timerCompleted.emit();
    }
  }

  private stopTimer() {
    this.timerStopRequested = true;
    this.timerRunning = false;
  }

  private resetTimer() {
    this.timerMinutes = 24;
    this.timerSeconds = 0;
    this.timerStopRequested = false;
  }

  toggleTimer() {
    if (this.timerRunning) {
      this.stopTimer();
    } else {
      this.timerStopRequested = false;
      this.timerRunning = true;
      this.runTimerLoop();
    }
  }

  startTimer() {
    if (!this.timerRunning) {
      this.timerStopRequested = false;
      this.timerRunning = true;
      this.runTimerLoop();
    }
  }

  openSetTimerDialog() {
    const minutos = prompt(
      'Configura el tiempo en minutos para el informe diario:',
      this.timerMinutes.toString()
    );
    const minutosNum = minutos ? parseInt(minutos, 10) : NaN;

    if (!isNaN(minutosNum) && minutosNum > 0) {
      this.timerMinutes = minutosNum;
      this.timerSeconds = 0;
      alert(`Tiempo configurado a ${this.timerMinutes} minutos.`);
      this.cdr.detectChanges();
    } else {
      alert('Por favor ingresa un número válido mayor que cero.');
    }
  }
}
