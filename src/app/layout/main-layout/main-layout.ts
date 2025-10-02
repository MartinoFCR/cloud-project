import { Component } from '@angular/core';
import {Header} from '../header/header';
import {Footer} from '../footer/footer';
import {Sidebar} from '../sidebar/sidebar';
import {Products} from '../../features/products/components/products/products';

@Component({
  selector: 'app-main-layout',
  imports: [
    Products
  ],
  templateUrl: './main-layout.html',
  styleUrl: './main-layout.css'
})
export class MainLayout {

}
