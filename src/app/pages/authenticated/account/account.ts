import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  imports: [RouterLink, RouterLinkActive],
  selector: 'app-account-page',
  templateUrl: './account.html',
  styleUrl: './account.css',
})
export class AccountPage {}
