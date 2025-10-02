import { Component } from '@angular/core';
import {Button} from '../../../../shared/components/button/button';

@Component({
  selector: 'app-products',
  imports: [
    Button
  ],
  templateUrl: './products.html',
  styleUrl: './products.css'
})
export class Products {
  isLoading = false;

  onSave() {
    console.log('Guardado');
  }

  onCancel() {
    console.log('Cancelado');
  }

  onDelete() {
    console.log('Eliminado');
  }

  onSearch() {
    this.isLoading = true;
    console.log("Buscando...");

    setTimeout(() => {
      this.isLoading = false;
      console.log("Listo!");
    }, 2000);
  }

}

