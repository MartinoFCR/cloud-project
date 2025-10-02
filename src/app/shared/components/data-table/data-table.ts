import { Component, Input, Output, EventEmitter, OnInit, TemplateRef, ContentChild } from '@angular/core';

export interface TableColumn {
  key: string;
  label: string;
  sortable?: boolean;
  type?: 'text' | 'number' | 'date' | 'currency' | 'custom';
  width?: string;
  align?: 'left' | 'center' | 'right';
}

export interface TableConfig {
  selectable?: boolean;
  sortable?: boolean;
  paginated?: boolean;
  pageSize?: number;
  pageSizeOptions?: number[];
  showSearch?: boolean;
  showFilters?: boolean;
  exportable?: boolean;
}

@Component({
  selector: 'app-data-table',
  template: `
    <div class="data-table-container">
      <!-- Toolbar -->
      <div class="table-toolbar" *ngIf="config.showSearch || config.showFilters || config.exportable">
        <div class="toolbar-left">
          <div class="search-box" *ngIf="config.showSearch">
            <input
              type="text"
              class="form-control"
              placeholder="Buscar..."
              [(ngModel)]="searchTerm"
              (input)="onSearch()">
            <i class="icon-search search-icon"></i>
          </div>

          <button
            *ngIf="config.showFilters"
            class="btn btn-secondary"
            (click)="toggleFilters()">
            <i class="icon-filter"></i>
            Filtros
          </button>
        </div>

        <div class="toolbar-right">
          <app-report-generator
            *ngIf="config.exportable"
            [data]="filteredData"
            [availableColumns]="columns"
            [defaultTitle]="title || 'Reporte'"
            (reportGenerated)="onReportGenerated($event)">
          </app-report-generator>

          <select
            *ngIf="config.paginated"
            class="form-select form-select-sm"
            [value]="pageSize"
            (change)="onPageSizeChange(+$event.target.value)">
            <option *ngFor="let size of config.pageSizeOptions" [value]="size">
              {{ size }} por página
            </option>
          </select>
        </div>
      </div>

      <!-- Selección masiva -->
      <div class="bulk-actions" *ngIf="selectedItems.size > 0">
        <span class="selection-count">{{ selectedItems.size }} elemento(s) seleccionado(s)</span>
        <ng-content select="[slot=bulk-actions]"></ng-content>
      </div>

      <!-- Tabla -->
      <div class="table-wrapper">
        <div class="loading-overlay" *ngIf="loading">
          <div class="spinner"></div>
          <span>Cargando datos...</span>
        </div>

        <table class="table">
          <thead>
            <tr>
              <th *ngIf="config.selectable" class="select-column">
                <input
                  type="checkbox"
                  [checked]="allSelected"
                  (change)="toggleAllSelection()">
              </th>
              <th
                *ngFor="let column of columns"
                [class]="getColumnClass(column)"
                [style.width]="column.width"
                (click)="column.sortable ? onSort(column.key) : null">
                {{ column.label }}
                <i
                  *ngIf="column.sortable"
                  class="sort-icon"
                  [class]="getSortIconClass(column.key)"></i>
              </th>
              <th *ngIf="hasActions" class="actions-column">Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let item of paginatedData; trackBy: trackByFn; let i = index">
              <td *ngIf="config.selectable">
                <input
                  type="checkbox"
                  [checked]="selectedItems.has(getItemId(item))"
                  (change)="toggleItemSelection(item)">
              </td>
              <td
                *ngFor="let column of columns"
                [class]="getColumnClass(column)">
                <ng-container [ngSwitch]="column.type">
                  <span *ngSwitchCase="'currency'">
                    {{ getValue(item, column.key) | currency:'USD':'symbol':'1.2-2' }}
                  </span>
                  <span *ngSwitchCase="'date'">
                    {{ getValue(item, column.key) | date:'dd/MM/yyyy HH:mm' }}
                  </span>
                  <span *ngSwitchCase="'number'">
                    {{ getValue(item, column.key) | number:'1.0-2' }}
                  </span>
                  <ng-container *ngSwitchCase="'custom'">
                    <ng-container
                      *ngTemplateOutlet="customColumnTemplate; context: { $implicit: item, column: column, value: getValue(item, column.key) }">
                    </ng-container>
                  </ng-container>
                  <span *ngSwitchDefault>{{ getValue(item, column.key) }}</span>
                </ng-container>
              </td>
              <td *ngIf="hasActions" class="actions-column">
                <ng-content select="[slot=actions]"
                  *ngTemplateOutlet="actionsTemplate; context: { $implicit: item, index: i }">
                </ng-content>
              </td>
            </tr>

            <!-- Estado vacío -->
            <tr *ngIf="!loading && filteredData.length === 0">
              <td [attr.colspan]="totalColumns" class="text-center empty-state">
                <div class="empty-content">
                  <i class="icon-inbox empty-icon"></i>
                  <h4>No hay datos disponibles</h4>
                  <p class="text-muted">
                    {{ searchTerm ? 'No se encontraron resultados para tu búsqueda' : 'No hay elementos para mostrar' }}
                  </p>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Paginación -->
      <div class="pagination-container" *ngIf="config.paginated && totalPages > 1">
        <div class="pagination-info">
          Mostrando {{ startIndex + 1 }} - {{ endIndex }} de {{ filteredData.length }} elementos
        </div>

        <nav class="pagination-nav">
          <ul class="pagination">
            <li class="page-item" [class.disabled]="currentPage === 1">
              <button class="page-link" (click)="goToPage(1)" [disabled]="currentPage === 1">
                <i class="icon-chevrons-left"></i>
              </button>
            </li>

            <li class="page-item" [class.disabled]="currentPage === 1">
              <button class="page-link" (click)="goToPage(currentPage - 1)" [disabled]="currentPage === 1">
                <i class="icon-chevron-left"></i>
              </button>
            </li>

            <li
              *ngFor="let page of getVisiblePages()"
              class="page-item"
              [class.active]="page === currentPage">
              <button class="page-link" (click)="goToPage(page)">{{ page }}</button>
            </li>

            <li class="page-item" [class.disabled]="currentPage === totalPages">
              <button class="page-link" (click)="goToPage(currentPage + 1)" [disabled]="currentPage === totalPages">
                <i class="icon-chevron-right"></i>
              </button>
            </li>

            <li class="page-item" [class.disabled]="currentPage === totalPages">
              <button class="page-link" (click)="goToPage(totalPages)" [disabled]="currentPage === totalPages">
                <i class="icon-chevrons-right"></i>
              </button>
            </li>
          </ul>
        </nav>
      </div>
    </div>
  `,
  styleUrls: ['./data-table.component.scss']
})
export class DataTableComponent implements OnInit {
  @Input() data: any[] = [];
  @Input() columns: TableColumn[] = [];
  @Input() config: TableConfig = {};
  @Input() loading = false;
  @Input() title?: string;
  @Input() trackByFn: any = (index: number, item: any) => item.id || index;
  @Input() idField = 'id';

  @Output() sort = new EventEmitter<{ field: string; direction: 'asc' | 'desc' }>();
  @Output() selectionChange = new EventEmitter<any[]>();
  @Output() pageChange = new EventEmitter<number>();
  @Output() pageSizeChange = new EventEmitter<number>();
  @Output() search = new EventEmitter<string>();

  @ContentChild('customColumn') customColumnTemplate?: TemplateRef<any>;
  @ContentChild('actions') actionsTemplate?: TemplateRef<any>;

  // Estado interno
  filteredData: any[] = [];
  paginatedData: any[] = [];
  searchTerm = '';
  sortField = '';
  sortDirection: 'asc' | 'desc' = 'asc';

  // Selección
  selectedItems = new Set<any>();
  allSelected = false;

  // Paginación
  currentPage = 1;
  pageSize = 10;
  totalPages = 0;
  startIndex = 0;
  endIndex = 0;

  ngOnInit(): void {
    this.initializeConfig();
    this.updateData();
  }

  ngOnChanges(): void {
    this.updateData();
  }

  private initializeConfig(): void {
    const defaultConfig: TableConfig = {
      selectable: false,
      sortable: true,
      paginated: true,
      pageSize: 10,
      pageSizeOptions: [5, 10, 25, 50],
      showSearch: true,
      showFilters: false,
      exportable: true
    };

    this.config = { ...defaultConfig, ...this.config };
    this.pageSize = this.config.pageSize || 10;
  }

  private updateData(): void {
    this.filteredData = this.filterData();
    this.updatePagination();
    this.updateSelection();
  }

  private filterData(): any[] {
    if (!this.searchTerm) {
      return [...this.data];
    }

    return this.data.filter(item => {
      return this.columns.some(column => {
        const value = this.getValue(item, column.key);
        return value?.toString().toLowerCase().includes(this.searchTerm.toLowerCase());
      });
    });
  }

  private updatePagination(): void {
    if (this.config.paginated) {
      this.totalPages = Math.ceil(this.filteredData.length / this.pageSize);
      this.startIndex = (this.currentPage - 1) * this.pageSize;
      this.endIndex = Math.min(this.startIndex + this.pageSize, this.filteredData.length);
      this.paginatedData = this.filteredData.slice(this.startIndex, this.endIndex);
    } else {
      this.paginatedData = this.filteredData;
      this.startIndex = 0;
      this.endIndex = this.filteredData.length;
    }
  }

  private updateSelection(): void {
    if (this.config.selectable) {
      // Mantener solo las selecciones válidas
      const validIds = new Set(this.paginatedData.map(item => this.getItemId(item)));
      this.selectedItems = new Set([...this.selectedItems].filter(id => validIds.has(id)));

      this.allSelected = this.paginatedData.length > 0 &&
        this.paginatedData.every(item => this.selectedItems.has(this.getItemId(item)));
    }
  }

  // Métodos públicos
  onSearch(): void {
    this.currentPage = 1;
    this.updateData();
    this.search.emit(this.searchTerm);
  }

  onSort(field: string): void {
    if (this.sortField === field) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortField = field;
      this.sortDirection = 'asc';
    }

    this.filteredData.sort((a, b) => {
      const aValue = this.getValue(a, field);
      const bValue = this.getValue(b, field);

      let comparison = 0;
      if (aValue < bValue) comparison = -1;
      if (aValue > bValue) comparison = 1;

      return this.sortDirection === 'asc' ? comparison : -comparison;
    });

    this.updatePagination();
    this.sort.emit({ field, direction: this.sortDirection });
  }

  toggleAllSelection(): void {
    if (this.allSelected) {
      this.paginatedData.forEach(item => {
        this.selectedItems.delete(this.getItemId(item));
      });
    } else {
      this.paginatedData.forEach(item => {
        this.selectedItems.add(this.getItemId(item));
      });
    }
    this.updateSelection();
    this.emitSelectionChange();
  }

  toggleItemSelection(item: any): void {
    const id = this.getItemId(item);
    if (this.selectedItems.has(id)) {
      this.selectedItems.delete(id);
    } else {
      this.selectedItems.add(id);
    }
    this.updateSelection();
    this.emitSelectionChange();
  }

  onPageSizeChange(size: number): void {
    this.pageSize = size;
    this.currentPage = 1;
    this.updatePagination();
    this.pageSizeChange.emit(size);
  }

  goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.updatePagination();
      this.updateSelection();
      this.pageChange.emit(page);
    }
  }

  getVisiblePages(): number[] {
    const pages: number[] = [];
    const maxVisible = 5;

    let start = Math.max(1, this.currentPage - Math.floor(maxVisible / 2));
    let end = Math.min(this.totalPages, start + maxVisible - 1);

    if (end - start + 1 < maxVisible) {
      start = Math.max(1, end - maxVisible + 1);
    }

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }

    return pages;
  }

  // Métodos de utilidad
  getValue(item: any, key: string): any {
    return key.split('.').reduce((obj, prop) => obj?.[prop], item);
  }

  getItemId(item: any): any {
    return this.getValue(item, this.idField);
  }

  getColumnClass(column: TableColumn): string {
    const classes = [];

    if (column.sortable) classes.push('sortable');
    if (column.align) classes.push(`text-${column.align}`);
    if (column.type === 'number' || column.type === 'currency') classes.push('text-right');

    return classes.join(' ');
  }

  getSortIconClass(field: string): string {
    if (this.sortField !== field) return 'icon-sort';
    return this.sortDirection === 'asc' ? 'icon-sort-up' : 'icon-sort-down';
  }

  get hasActions(): boolean {
    return !!this.actionsTemplate;
  }

  get totalColumns(): number {
    let count = this.columns.length;
    if (this.config.selectable) count++;
    if (this.hasActions) count++;
    return count;
  }

  private emitSelectionChange(): void {
    const selectedData = this.data.filter(item =>
      this.selectedItems.has(this.getItemId(item))
    );
    this.selectionChange.emit(selectedData);
  }

  toggleFilters(): void {
    // Implementar lógica de filtros
  }

  onReportGenerated(event: { format: string; blob: Blob }): void {
    // Manejar reporte generado
  }
}
