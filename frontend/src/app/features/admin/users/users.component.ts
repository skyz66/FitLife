import { Component, OnInit, AfterViewInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import * as feather from 'feather-icons';
import { User } from '../../../core/models';
import { AdminService } from '../../../core/services/admin.service';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';

@Component({ selector: 'app-admin-users', templateUrl: './users.component.html' })
export class AdminUsersComponent implements OnInit, AfterViewInit {
  users: User[] = [];
  filtered: User[] = [];
  search = '';
  filterRole = '';
  filterStatus = '';
  editingUser: User | null = null;
  deleteTargetId: number | null = null;
  showConfirm = false;
  form!: FormGroup;
  saving = false;
  page = 1;
  pageSize = 8;

  constructor(
    private readonly auth: AuthService,
    private readonly admin: AdminService,
    private readonly toast: ToastService,
    private readonly fb: FormBuilder
  ) {}

  ngOnInit(): void {
    this.form = this.fb.group({
      name: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      age: ['', [Validators.required, Validators.min(12)]],
      sex: ['male'],
      height: ['', Validators.required],
      weight: ['', Validators.required],
      goal: ['lose_weight'],
      activityLevel: ['moderate'],
      role: ['user'],
      active: [true]
    });

    this.loadUsers();
  }

  ngAfterViewInit(): void {
    setTimeout(() => feather.replace(), 50);
  }

  applyFilters(): void {
    this.filtered = this.users.filter(user => {
      const query = this.search.toLowerCase();
      const nameMatch = !query || user.name.toLowerCase().includes(query) || user.email.toLowerCase().includes(query);
      const roleMatch = !this.filterRole || user.role === this.filterRole;
      const statusMatch = this.filterStatus === '' || String(Boolean(user.active)) === this.filterStatus;
      return nameMatch && roleMatch && statusMatch;
    });
    this.page = 1;
  }

  get paged(): User[] {
    return this.filtered.slice((this.page - 1) * this.pageSize, this.page * this.pageSize);
  }

  get totalPages(): number {
    return Math.ceil(this.filtered.length / this.pageSize);
  }

  get pages(): number[] {
    return Array.from({ length: this.totalPages }, (_value, index) => index + 1);
  }

  openEdit(user: User): void {
    this.editingUser = user;
    this.form.patchValue(user);
    setTimeout(() => feather.replace(), 50);
  }

  closeEdit(): void {
    this.editingUser = null;
  }

  saveEdit(): void {
    if (this.form.invalid || !this.editingUser) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving = true;
    this.admin.updateUser(this.editingUser.id, this.form.value).subscribe({
      next: updated => {
        const index = this.users.findIndex(user => user.id === updated.id);
        if (index !== -1) {
          this.users[index] = { ...this.users[index], ...updated };
        }
        this.applyFilters();
        this.saving = false;
        this.editingUser = null;
        this.toast.success('User updated successfully.');
        setTimeout(() => feather.replace(), 50);
      },
      error: error => {
        this.saving = false;
        this.toast.error(error?.message || 'Unable to update user.');
      }
    });
  }

  confirmDelete(id: number): void {
    this.deleteTargetId = id;
    this.showConfirm = true;
  }

  doDelete(): void {
    if (!this.deleteTargetId) {
      return;
    }

    this.auth.deleteUser(this.deleteTargetId).subscribe({
      next: () => {
        this.users = this.users.filter(user => user.id !== this.deleteTargetId);
        this.applyFilters();
        this.showConfirm = false;
        this.deleteTargetId = null;
        this.toast.success('User deleted.');
        setTimeout(() => feather.replace(), 50);
      },
      error: error => {
        this.toast.error(error?.message || 'Unable to delete user.');
      }
    });
  }

  toggleStatus(user: User): void {
    this.auth.toggleUserStatus(user.id).subscribe({
      next: () => {
        user.active = !user.active;
        this.toast.info(`Account ${user.active ? 'enabled' : 'disabled'}.`);
      },
      error: error => {
        this.toast.error(error?.message || 'Unable to update status.');
      }
    });
  }

  getInitials(name: string): string {
    return name
      .split(' ')
      .map(part => part[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  }

  private loadUsers(): void {
    this.auth.refreshUsers().subscribe({
      next: users => {
        this.users = users;
        this.applyFilters();
      },
      error: error => {
        this.toast.error(error?.message || 'Unable to load users.');
      }
    });
  }
}

