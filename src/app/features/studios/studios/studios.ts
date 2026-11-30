import { Component, inject, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Studio, StudioRequest } from '../../../core/models/studio.model';
import { StudioService } from '../studio.service';

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-studios',
  styleUrl: './studios.scss',
  templateUrl: './studios.html',
})
export class Studios implements OnInit {
  private readonly studioService = inject(StudioService);

  readonly studios = signal<Studio[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly deletingId = signal<number | null>(null);
  readonly editingStudioId = signal<number | null>(null);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');

  readonly studioForm = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/\S/), Validators.maxLength(120)],
    }),
    country: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/\S/), Validators.maxLength(80)],
    }),
  });

  ngOnInit(): void {
    this.loadStudios();
  }

  loadStudios(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.studioService.findAll().subscribe({
      next: (studios) => {
        this.studios.set(studios);
        this.loading.set(false);
      },
      error: () => {
        this.errorMessage.set('Could not load studios. Check that the backend is running.');
        this.loading.set(false);
      },
    });
  }

  saveStudio(): void {
    if (this.studioForm.invalid) {
      this.studioForm.markAllAsTouched();
      return;
    }

    const request: StudioRequest = {
      name: this.studioForm.controls.name.value.trim(),
      country: this.studioForm.controls.country.value.trim(),
    };
    const studioId = this.editingStudioId();

    this.saving.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    const saveRequest = studioId === null
      ? this.studioService.create(request)
      : this.studioService.update(studioId, request);

    saveRequest.subscribe({
      next: (savedStudio) => {
        this.studios.update((current) => {
          if (studioId === null) {
            return [...current, savedStudio];
          }
          return current.map((studio) =>
            studio.id === savedStudio.id ? savedStudio : studio,
          );
        });
        this.finishEditing();
        this.successMessage.set(studioId === null ? 'Studio created.' : 'Studio updated.');
        this.saving.set(false);
      },
      error: () => {
        this.errorMessage.set('Could not save the studio. Please try again.');
        this.saving.set(false);
      },
    });
  }

  editStudio(studio: Studio): void {
    this.editingStudioId.set(studio.id);
    this.studioForm.setValue({
      name: studio.name,
      country: studio.country,
    });
    this.errorMessage.set('');
    this.successMessage.set('');
  }

  cancelEditing(): void {
    this.finishEditing();
    this.errorMessage.set('');
    this.successMessage.set('');
  }

  deleteStudio(studio: Studio): void {
    const confirmed = window.confirm(
      `Delete "${studio.name}"? This action cannot be undone.`,
    );
    if (!confirmed) {
      return;
    }

    this.deletingId.set(studio.id);
    this.errorMessage.set('');
    this.successMessage.set('');

    this.studioService.delete(studio.id).subscribe({
      next: () => {
        this.studios.update((current) =>
          current.filter((item) => item.id !== studio.id),
        );
        if (this.editingStudioId() === studio.id) {
          this.finishEditing();
        }
        this.successMessage.set('Studio deleted.');
        this.deletingId.set(null);
      },
      error: () => {
        this.errorMessage.set(
          'Could not delete this studio. It may still be linked to one or more games.',
        );
        this.deletingId.set(null);
      },
    });
  }

  private finishEditing(): void {
    this.editingStudioId.set(null);
    this.studioForm.reset();
  }
}
