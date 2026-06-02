import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

type UnitKind = 'length' | 'volume';
type PercentField = 'partial' | 'total' | 'percent';
type DesignUnit = 'px' | 'cm' | 'mm' | 'in' | 'pt' | 'rem' | 'em' | 'dp';

interface UnitDef {
  id: string;
  label: string;
  kind: UnitKind;
  toBase: number;
}

interface HistoryEntry<T> {
  id: string;
  label: string;
  payload: T;
}

interface UnitHistoryPayload {
  valueStr: string;
  from: string;
  to: string;
}

interface PercentHistoryPayload {
  partialStr: string;
  totalStr: string;
  percentStr: string;
}

interface DesignHistoryPayload {
  valueStr: string;
  unit: DesignUnit;
  dpi: number;
  rootFontPx: number;
}

interface NumeralHistoryPayload {
  input: string;
  fromBase: number;
}

interface StoredHistories {
  calculator: string[];
  unit: HistoryEntry<UnitHistoryPayload>[];
  percent: HistoryEntry<PercentHistoryPayload>[];
  design: HistoryEntry<DesignHistoryPayload>[];
  numeral: HistoryEntry<NumeralHistoryPayload>[];
}

@Component({
  selector: 'app-root',
  imports: [CommonModule, FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App implements OnInit {
  protected readonly title = 'Calcula';
  protected activeTab = 'calculadora';

  protected calculatorInput = '0';
  protected calculatorHistory: string[] = [];

  protected unitFrom = 'm';
  protected unitTo = 'l';
  protected unitValueStr = '1';
  protected unitResult = '1';
  protected unitHistory: HistoryEntry<UnitHistoryPayload>[] = [];

  protected pctPartialStr = '25';
  protected pctTotalStr = '100';
  protected pctPercentStr = '25';
  protected percentActiveField: PercentField = 'partial';
  protected percentPriorities: Record<PercentField, PercentField> = {
    partial: 'percent',
    total: 'percent',
    percent: 'partial',
  };
  protected percentHistory: HistoryEntry<PercentHistoryPayload>[] = [];
  protected readonly percentFields: PercentField[] = ['partial', 'total', 'percent'];

  protected designValueStr = '16';
  protected designUnit: DesignUnit = 'px';
  protected dpiValue = 96;
  protected rootFontPx = 16;
  protected designDensityOpen = false;
  protected designHistory: HistoryEntry<DesignHistoryPayload>[] = [];

  protected numeralHistory: HistoryEntry<NumeralHistoryPayload>[] = [];

  private historySeq = 0;
  private readonly historyStorageKey = 'calcula-histories-v1';
  protected readonly historyMax = 50;
  protected readonly numeralMinBase = 2;

  protected readonly designUnits: { id: DesignUnit; label: string; needsDpi: boolean }[] = [
    { id: 'px', label: 'Pixels (px)', needsDpi: true },
    { id: 'cm', label: 'Centímetros (cm)', needsDpi: true },
    { id: 'mm', label: 'Milímetros (mm)', needsDpi: true },
    { id: 'in', label: 'Polegadas (in)', needsDpi: true },
    { id: 'pt', label: 'Pontos (pt)', needsDpi: true },
    { id: 'dp', label: 'DP (Android)', needsDpi: true },
    { id: 'rem', label: 'REM (CSS)', needsDpi: false },
    { id: 'em', label: 'EM (CSS)', needsDpi: false },
  ];

  protected readonly dpiPresets = [
    {
      value: 96,
      label: '96',
      title: 'Web (Windows)',
      description:
        'Padrão em monitores e no CSS (1 polegada = 96 px). Use para layouts web, Figma em “Desktop” e a maioria dos protótipos de tela.',
    },
    {
      value: 72,
      label: '72',
      title: 'Impressão',
      description:
        'Clássico em gráficos e PDF: 1 ponto (pt) = 1/72 de polegada. Ideal para materiais gráficos, tipografia impressa e export para gráfica.',
    },
    {
      value: 144,
      label: '144',
      title: 'Retina / HiDPI',
      description:
        'O dobro do web padrão (2×). Comum em MacBooks e telas de alta densidade. Útil quando o design é entregue em resolução “@2x”.',
    },
    {
      value: 300,
      label: '300',
      title: 'Alta qualidade',
      description:
        'Impressão fina (flyers, fotos, cartões). Mais pixels por polegada = mais detalhe no papel; arquivos costumam ser maiores.',
    },
  ];

  protected numeralInput = '255';
  protected numeralFromBase = 10;
  protected readonly numeralMaxBase = 36;
  protected readonly numeralClassicBases = [2, 8, 10, 16];
  protected numeralOutputBases: number[] = [2, 8, 10, 16];
  protected numeralNewBase = 3;
  protected lastValidNumeralBase = 10;

  protected readonly tabs = [
    { id: 'calculadora', label: 'Calculadora' },
    { id: 'medidas', label: 'Medidas' },
    { id: 'porcentagem', label: 'Porcentagem' },
    { id: 'pixels', label: 'Unidades visuais' },
    { id: 'bases', label: 'Bases Numéricas' },
  ];

  protected readonly calculatorButtons = [
    '7',
    '8',
    '9',
    '/',
    '4',
    '5',
    '6',
    '*',
    '1',
    '2',
    '3',
    '-',
    '0',
    '.',
    '=',
    '+',
  ];

  protected readonly allUnits: UnitDef[] = [
    { id: 'mm', label: 'Milímetro (mm)', kind: 'length', toBase: 0.001 },
    { id: 'cm', label: 'Centímetro (cm)', kind: 'length', toBase: 0.01 },
    { id: 'm', label: 'Metro (m)', kind: 'length', toBase: 1 },
    { id: 'km', label: 'Quilômetro (km)', kind: 'length', toBase: 1000 },
    { id: 'ml', label: 'Mililitro (ml)', kind: 'volume', toBase: 0.001 },
    { id: 'l', label: 'Litro (l)', kind: 'volume', toBase: 1 },
  ];

  ngOnInit(): void {
    this.loadHistoriesFromStorage();
    this.convertUnitLive();
  }

  protected setTab(tabId: string): void {
    this.activeTab = tabId;
  }

  protected clearCalculator(): void {
    this.calculatorInput = '0';
  }

  protected removeLast(): void {
    if (this.calculatorInput.length <= 1) {
      this.calculatorInput = '0';
      return;
    }

    this.calculatorInput = this.calculatorInput.slice(0, -1);
  }

  protected pressCalculator(value: string): void {
    if (value === '=') {
      this.solveCalculator();
      return;
    }

    if (this.calculatorInput === '0' && /[0-9.]/.test(value)) {
      this.calculatorInput = value;
      return;
    }

    this.calculatorInput += value;
  }

  protected solveCalculator(): void {
    const expression = this.calculatorInput.replace(/,/g, '.');
    const allowedPattern = /^[0-9+\-*/().\s]+$/;
    if (!allowedPattern.test(expression)) {
      this.calculatorInput = 'Erro';
      return;
    }

    try {
      const result = Function(`"use strict"; return (${expression});`)();
      if (typeof result !== 'number' || !Number.isFinite(result)) {
        this.calculatorInput = 'Erro';
        return;
      }

      const resultString = Number(result.toFixed(8)).toString();
      this.calculatorHistory.unshift(`${this.calculatorInput} = ${resultString}`);
      this.trimCalculatorHistory();
      this.persistHistories();
      this.calculatorInput = resultString;
    } catch {
      this.calculatorInput = 'Erro';
    }
  }

  protected clearCalculatorHistory(): void {
    this.calculatorHistory = [];
    this.persistHistories();
  }

  protected onUnitInputChange(): void {
    this.convertUnitLive();
  }

  protected onUnitSelectChange(): void {
    this.convertUnitLive();
    this.recordUnitHistory();
  }

  protected swapUnits(): void {
    const previousFrom = this.unitFrom;
    this.unitFrom = this.unitTo;
    this.unitTo = previousFrom;
    this.convertUnitLive();
    this.recordUnitHistory();
  }

  protected recordUnitHistory(): void {
    const payload = this.buildUnitHistoryPayload();
    if (!payload) {
      return;
    }

    const label = `${payload.valueStr.trim()} ${payload.from}`;
    this.pushHistory(this.unitHistory, label, payload);
  }

  protected applyUnitHistory(entry: HistoryEntry<UnitHistoryPayload>): void {
    this.unitValueStr = entry.payload.valueStr;
    this.unitFrom = entry.payload.from;
    this.unitTo = entry.payload.to;
    this.convertUnitLive();
  }

  protected convertUnitLive(): void {
    const numericValue = this.parseInputNumber(this.unitValueStr);
    if (Number.isNaN(numericValue)) {
      this.unitResult = '—';
      return;
    }

    const converted = this.convertMeasure(numericValue, this.unitFrom, this.unitTo);
    if (!Number.isFinite(converted)) {
      this.unitResult = '—';
      return;
    }

    this.unitResult = this.formatNumber(converted, this.fractionDigits(this.unitValueStr));
  }

  protected clearUnitHistory(): void {
    this.unitHistory = [];
    this.persistHistories();
  }

  private buildUnitHistoryPayload(): UnitHistoryPayload | null {
    const numericValue = this.parseInputNumber(this.unitValueStr);
    if (Number.isNaN(numericValue) || this.unitResult === '—') {
      return null;
    }

    return {
      valueStr: this.unitValueStr,
      from: this.unitFrom,
      to: this.unitTo,
    };
  }

  private convertMeasure(value: number, fromId: string, toId: string): number {
    const from = this.allUnits.find((unit) => unit.id === fromId);
    const to = this.allUnits.find((unit) => unit.id === toId);
    if (!from || !to) {
      return NaN;
    }

    if (from.kind === to.kind) {
      const inBase = value * from.toBase;
      return inBase / to.toBase;
    }

    if (from.kind === 'length' && to.kind === 'volume') {
      const meters = value * from.toBase;
      const liters = Math.pow(meters, 3) * 1000;
      return liters / to.toBase;
    }

    const liters = value * from.toBase;
    const meters = Math.cbrt(liters / 1000);
    return meters / to.toBase;
  }

  private formatNumber(value: number, fractionDigits?: number): string {
    if (!Number.isFinite(value)) {
      return '—';
    }

    if (Math.abs(value) >= 1e9 || (Math.abs(value) > 0 && Math.abs(value) < 1e-6)) {
      return value.toExponential(4);
    }

    if (fractionDigits !== undefined && fractionDigits > 0) {
      return value.toFixed(fractionDigits);
    }

    return String(value);
  }

  private fractionDigits(value: string): number {
    const normalized = value.replace(',', '.').trim();
    const separatorIndex = normalized.indexOf('.');
    if (separatorIndex === -1) {
      return 0;
    }

    return normalized.length - separatorIndex - 1;
  }

  private parseInputNumber(value: string): number {
    const normalized = value.replace(',', '.').trim();
    if (normalized === '' || normalized === '-' || normalized === '.' || normalized === '-.') {
      return NaN;
    }

    return Number(normalized);
  }

  private percentFieldStr(field: PercentField): string {
    if (field === 'partial') {
      return this.pctPartialStr;
    }
    if (field === 'total') {
      return this.pctTotalStr;
    }
    return this.pctPercentStr;
  }

  private setPercentFieldStr(field: PercentField, value: number, fractionDigits: number): void {
    const formatted = this.formatNumber(value, fractionDigits);
    if (field === 'partial') {
      this.pctPartialStr = formatted;
    } else if (field === 'total') {
      this.pctTotalStr = formatted;
    } else {
      this.pctPercentStr = formatted;
    }
  }

  protected setPercentActive(field: PercentField): void {
    this.percentActiveField = field;
  }

  protected percentFieldLabel(field: PercentField): string {
    const labels: Record<PercentField, string> = {
      partial: 'Valor',
      total: 'Total',
      percent: 'Percentual',
    };
    return labels[field];
  }

  protected percentTargetOptions(source: PercentField): PercentField[] {
    return (['partial', 'total', 'percent'] as PercentField[]).filter((field) => field !== source);
  }

  protected setPercentPriority(source: PercentField, target: PercentField): void {
    if (source === target) {
      return;
    }

    this.percentPriorities[source] = target;
  }

  protected onPercentFieldChange(source: PercentField): void {
    const target = this.percentPriorities[source];
    const partial = this.parseInputNumber(this.pctPartialStr);
    const total = this.parseInputNumber(this.pctTotalStr);
    const percent = this.parseInputNumber(this.pctPercentStr);
    const sourceDigits = this.fractionDigits(this.percentFieldStr(source));

    if ([partial, total, percent].some((value) => Number.isNaN(value))) {
      return;
    }

    if (source === 'partial') {
      if (target === 'percent') {
        const value = total !== 0 ? (partial / total) * 100 : 0;
        this.setPercentFieldStr('percent', value, sourceDigits);
      } else {
        const value = percent !== 0 ? (partial / percent) * 100 : 0;
        this.setPercentFieldStr('total', value, sourceDigits);
      }
    } else if (source === 'total') {
      if (target === 'percent') {
        const value = total !== 0 ? (partial / total) * 100 : 0;
        this.setPercentFieldStr('percent', value, sourceDigits);
      } else {
        this.setPercentFieldStr('partial', (percent / 100) * total, sourceDigits);
      }
    } else if (target === 'partial') {
      this.setPercentFieldStr('partial', (percent / 100) * total, sourceDigits);
    } else {
      const value = percent !== 0 ? (partial / percent) * 100 : 0;
      this.setPercentFieldStr('total', value, sourceDigits);
    }
  }

  protected recordPercentHistory(): void {
    const payload = this.buildPercentHistoryPayload();
    if (!payload) {
      return;
    }

    const sourceStr = this.percentFieldStr(this.percentActiveField);
    const label = `${sourceStr.trim()} · ${this.percentFieldLabel(this.percentActiveField)}`;
    this.pushHistory(this.percentHistory, label, payload);
  }

  protected applyPercentHistory(entry: HistoryEntry<PercentHistoryPayload>): void {
    this.pctPartialStr = entry.payload.partialStr;
    this.pctTotalStr = entry.payload.totalStr;
    this.pctPercentStr = entry.payload.percentStr;
  }

  protected clearPercentHistory(): void {
    this.percentHistory = [];
    this.persistHistories();
  }

  private buildPercentHistoryPayload(): PercentHistoryPayload | null {
    const partial = this.parseInputNumber(this.pctPartialStr);
    const total = this.parseInputNumber(this.pctTotalStr);
    const percent = this.parseInputNumber(this.pctPercentStr);

    if ([partial, total, percent].some((value) => Number.isNaN(value))) {
      return null;
    }

    return {
      partialStr: this.pctPartialStr,
      totalStr: this.pctTotalStr,
      percentStr: this.pctPercentStr,
    };
  }

  protected toggleDesignDensity(): void {
    this.designDensityOpen = !this.designDensityOpen;
  }

  protected setDpiPreset(value: number): void {
    this.dpiValue = value;
  }

  protected recordDesignHistory(): void {
    const numericValue = this.parseInputNumber(this.designValueStr);
    if (Number.isNaN(numericValue)) {
      return;
    }

    const label = `${this.designValueStr.trim()} ${this.designUnit}`;
    const payload: DesignHistoryPayload = {
      valueStr: this.designValueStr,
      unit: this.designUnit,
      dpi: this.dpiValue,
      rootFontPx: this.rootFontPx,
    };
    this.pushHistory(this.designHistory, label, payload);
  }

  protected applyDesignHistory(entry: HistoryEntry<DesignHistoryPayload>): void {
    this.designValueStr = entry.payload.valueStr;
    this.designUnit = entry.payload.unit;
    this.dpiValue = entry.payload.dpi;
    this.rootFontPx = entry.payload.rootFontPx;
  }

  protected clearDesignHistory(): void {
    this.designHistory = [];
    this.persistHistories();
  }

  protected get numeralFromBaseError(): string | null {
    const base = Number(this.numeralFromBase);
    if (Number.isNaN(base)) {
      return 'Informe uma base válida.';
    }
    if (!Number.isInteger(base)) {
      return 'A base deve ser um número inteiro.';
    }
    if (base < this.numeralMinBase || base > this.numeralMaxBase) {
      return `Use uma base entre ${this.numeralMinBase} e ${this.numeralMaxBase}.`;
    }
    return null;
  }

  protected get numeralFromBaseInvalid(): boolean {
    return this.numeralFromBaseError !== null;
  }

  protected recordNumeralHistory(): void {
    const input = this.numeralInput.trim();
    if (!input || this.numeralFromBaseInvalid || this.getNumeralValidationError()) {
      return;
    }

    const baseLabel = this.numeralBaseLabel(this.numeralFromBase);
    const label = `${input} · ${baseLabel}`;
    const payload: NumeralHistoryPayload = {
      input,
      fromBase: this.numeralFromBase,
    };
    this.pushHistory(this.numeralHistory, label, payload);
  }

  protected applyNumeralHistory(entry: HistoryEntry<NumeralHistoryPayload>): void {
    this.numeralInput = entry.payload.input;
    this.numeralFromBase = entry.payload.fromBase;
    this.lastValidNumeralBase = entry.payload.fromBase;
  }

  protected clearNumeralHistory(): void {
    this.numeralHistory = [];
    this.persistHistories();
  }

  protected numeralBaseLabel(base: number): string {
    const labels: Record<number, string> = {
      2: 'Binário',
      8: 'Octal',
      10: 'Decimal',
      16: 'Hexadecimal',
    };
    return labels[base] ?? `Base ${base}`;
  }

  protected designResult(unit: DesignUnit): string {
    const pxBase = this.toPixels(this.parseInputNumber(this.designValueStr), this.designUnit);
    if (!Number.isFinite(pxBase)) {
      return '—';
    }

    const converted = this.fromPixels(pxBase, unit);
    if (!Number.isFinite(converted)) {
      return '—';
    }

    return this.formatNumber(converted, this.fractionDigits(this.designValueStr));
  }

  private toPixels(value: number, unit: DesignUnit): number {
    if (Number.isNaN(value)) {
      return NaN;
    }

    switch (unit) {
      case 'px':
        return value;
      case 'cm':
        return this.dpiValue > 0 ? (value / 2.54) * this.dpiValue : NaN;
      case 'mm':
        return this.dpiValue > 0 ? (value / 25.4) * this.dpiValue : NaN;
      case 'in':
        return this.dpiValue > 0 ? value * this.dpiValue : NaN;
      case 'pt':
        return this.dpiValue > 0 ? (value / 72) * this.dpiValue : NaN;
      case 'rem':
      case 'em':
        return this.rootFontPx > 0 ? value * this.rootFontPx : NaN;
      case 'dp':
        return this.dpiValue > 0 ? (value * this.dpiValue) / 160 : NaN;
    }
  }

  private fromPixels(px: number, unit: DesignUnit): number {
    switch (unit) {
      case 'px':
        return px;
      case 'cm':
        return this.dpiValue > 0 ? (px / this.dpiValue) * 2.54 : NaN;
      case 'mm':
        return this.dpiValue > 0 ? (px / this.dpiValue) * 25.4 : NaN;
      case 'in':
        return this.dpiValue > 0 ? px / this.dpiValue : NaN;
      case 'pt':
        return this.dpiValue > 0 ? (px / this.dpiValue) * 72 : NaN;
      case 'rem':
      case 'em':
        return this.rootFontPx > 0 ? px / this.rootFontPx : NaN;
      case 'dp':
        return this.dpiValue > 0 ? (px * 160) / this.dpiValue : NaN;
    }
  }

  protected clampNumeralBase(base: number): number {
    return Math.min(
      this.numeralMaxBase,
      Math.max(this.numeralMinBase, Math.floor(base) || this.numeralMinBase),
    );
  }

  protected onNumeralFromBaseChange(): void {
    if (this.numeralFromBaseInvalid) {
      return;
    }

    const newBase = this.numeralFromBase;
    this.convertNumeralInputToBase(newBase, this.lastValidNumeralBase);
    this.lastValidNumeralBase = newBase;
    this.recordNumeralHistory();
  }

  protected setNumeralFromBase(base: number): void {
    const fromBase = this.numeralFromBaseInvalid ? this.lastValidNumeralBase : this.numeralFromBase;
    this.convertNumeralInputToBase(base, fromBase);
    this.numeralFromBase = base;
    this.lastValidNumeralBase = base;
    this.recordNumeralHistory();
  }

  private convertNumeralInputToBase(newBase: number, fromBase: number): void {
    const parsed = this.parseNumeralInputWithBase(fromBase);
    if (parsed === null || !this.numeralInput.trim()) {
      return;
    }

    this.numeralInput = parsed.toString(newBase).toUpperCase();
  }

  protected addNumeralOutputBase(): void {
    const base = this.clampNumeralBase(this.numeralNewBase);
    if (this.numeralOutputBases.includes(base)) {
      return;
    }

    this.numeralOutputBases = [...this.numeralOutputBases, base].sort((a, b) => a - b);
  }

  protected removeNumeralOutputBase(base: number): void {
    if (this.numeralOutputBases.length <= 1) {
      return;
    }

    this.numeralOutputBases = this.numeralOutputBases.filter((item) => item !== base);
  }

  protected numeralToBase(base: number): string {
    const parsed = this.parseNumeralInput();
    if (parsed === null) {
      return 'Valor inválido';
    }

    return parsed.toString(this.clampNumeralBase(base)).toUpperCase();
  }

  private getNumeralValidationError(): string | null {
    if (this.numeralFromBaseInvalid) {
      return null;
    }

    return this.getNumeralValidationErrorForBase(this.numeralFromBase);
  }

  private getNumeralValidationErrorForBase(base: number): string | null {
    const input = this.numeralInput.trim();
    if (!input) {
      return null;
    }

    const normalizedBase = this.clampNumeralBase(base);
    const sign = input.startsWith('+') || input.startsWith('-') ? input[0] : '';
    const body = sign ? input.slice(1) : input;

    if (!body) {
      return 'Informe um valor válido para esta base.';
    }

    const validChars = '0123456789abcdefghijklmnopqrstuvwxyz'.slice(0, normalizedBase);
    for (const char of body.toLowerCase()) {
      if (!validChars.includes(char)) {
        const displayChar = char.toUpperCase();
        return `O caractere "${displayChar}" não é válido na base ${normalizedBase}.`;
      }
    }

    const parsed = parseInt(input, normalizedBase);
    if (Number.isNaN(parsed)) {
      return 'Valor inválido para esta base.';
    }

    return null;
  }

  private parseNumeralInput(): number | null {
    if (this.numeralFromBaseInvalid) {
      return null;
    }

    return this.parseNumeralInputWithBase(this.numeralFromBase);
  }

  private parseNumeralInputWithBase(fromBase: number): number | null {
    if (this.getNumeralValidationErrorForBase(fromBase)) {
      return null;
    }

    const input = this.numeralInput.trim();
    if (!input) {
      return null;
    }

    return parseInt(input, this.clampNumeralBase(fromBase));
  }

  private pushHistory<T>(list: HistoryEntry<T>[], label: string, payload: T): void {
    const duplicate =
      list[0] &&
      list[0].label === label &&
      JSON.stringify(list[0].payload) === JSON.stringify(payload);

    if (duplicate) {
      return;
    }

    list.unshift({
      id: `${Date.now()}-${++this.historySeq}`,
      label,
      payload,
    });

    list.splice(this.historyMax);
    this.persistHistories();
  }

  private loadHistoriesFromStorage(): void {
    try {
      const raw = localStorage.getItem(this.historyStorageKey);
      if (!raw) {
        return;
      }

      const data = JSON.parse(raw) as StoredHistories;
      if (Array.isArray(data.calculator)) {
        this.calculatorHistory = data.calculator.slice(0, this.historyMax);
      }
      if (Array.isArray(data.unit)) {
        this.unitHistory = data.unit.slice(0, this.historyMax);
      }
      if (Array.isArray(data.percent)) {
        this.percentHistory = data.percent.slice(0, this.historyMax);
      }
      if (Array.isArray(data.design)) {
        this.designHistory = data.design.slice(0, this.historyMax);
      }
      if (Array.isArray(data.numeral)) {
        this.numeralHistory = data.numeral.slice(0, this.historyMax);
      }
    } catch {
      // Ignora dados corrompidos no localStorage.
    }
  }

  private persistHistories(): void {
    const data: StoredHistories = {
      calculator: this.calculatorHistory,
      unit: this.unitHistory,
      percent: this.percentHistory,
      design: this.designHistory,
      numeral: this.numeralHistory,
    };

    localStorage.setItem(this.historyStorageKey, JSON.stringify(data));
  }

  private trimCalculatorHistory(): void {
    if (this.calculatorHistory.length > this.historyMax) {
      this.calculatorHistory.length = this.historyMax;
    }
  }
}
