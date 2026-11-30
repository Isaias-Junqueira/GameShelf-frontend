import { Component, inject, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Game, GameRequest } from '../../../core/models/game.model';
import { Studio } from '../../../core/models/studio.model';
import { GameService } from '../game.service';
import { StudioService } from '../../studios/studio.service';

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  selector: 'app-games',
  styleUrl: './games.scss',
  templateUrl: './games.html',
})
export class Games implements OnInit {
  private readonly playtimeStorageKey = 'gameshelf.playtime-hours.v1';
  private readonly gameService = inject(GameService);
  private readonly studioService = inject(StudioService);

  readonly games = signal<Game[]>([]);
  readonly studios = signal<Studio[]>([]);
  readonly playtimeHours = signal<Record<number, number>>({});
  readonly playtimeDrafts = signal<Record<number, string>>({});
  readonly playtimeStorageReady = signal(false);
  readonly loadingGames = signal(true);
  readonly loadingStudios = signal(true);
  readonly saving = signal(false);
  readonly deletingId = signal<number | null>(null);
  readonly editingGameId = signal<number | null>(null);
  readonly gamesError = signal('');
  readonly studiosError = signal('');
  readonly playtimeError = signal('');
  readonly successMessage = signal('');

  readonly gameForm = new FormGroup({
    title: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/\S/), Validators.maxLength(160)],
    }),
    releaseYear: new FormControl<number | null>(null, {
      validators: [Validators.required, Validators.min(1950), Validators.max(2100)],
    }),
    studioId: new FormControl<number | null>(null, {
      validators: [Validators.required],
    }),
  });

  ngOnInit(): void {
    this.loadPlaytime();
    this.loadGames();
    this.loadStudios();
  }

  playtimeInput(gameId: number): string {
    return this.playtimeDrafts()[gameId] ?? String(this.playtimeHours()[gameId] ?? '');
  }

  updatePlaytimeDraft(gameId: number, event: Event): void {
    const input = event.currentTarget;
    if (input instanceof HTMLInputElement) {
      this.playtimeDrafts.update((current) => ({
        ...current,
        [gameId]: input.value,
      }));
    }
  }

  savePlaytime(gameId: number): void {
    const rawValue = this.playtimeInput(gameId).trim();
    const hours = Number(rawValue);

    if (!this.playtimeStorageReady()) {
      this.playtimeError.set('Browser storage is unavailable. Play time cannot be saved.');
      return;
    }
    if (rawValue === '' || !Number.isFinite(hours) || hours < 0) {
      this.playtimeError.set('Enter a valid number of hours (zero or more).');
      return;
    }

    const updated = {
      ...this.playtimeHours(),
      [gameId]: hours,
    };

    try {
      localStorage.setItem(this.playtimeStorageKey, JSON.stringify(updated));
      this.playtimeHours.set(updated);
      this.playtimeError.set('');
      this.successMessage.set('Play time saved in this browser.');
    } catch {
      this.playtimeError.set('Could not save play time in this browser. Check available storage.');
    }
  }

  clearPlaytime(gameId: number): void {
    if (!this.playtimeStorageReady()) {
      this.playtimeError.set('Browser storage is unavailable. Play time cannot be changed.');
      return;
    }

    const updated = { ...this.playtimeHours() };
    delete updated[gameId];

    try {
      localStorage.setItem(this.playtimeStorageKey, JSON.stringify(updated));
      this.playtimeHours.set(updated);
      this.playtimeDrafts.update((current) => ({
        ...current,
        [gameId]: '',
      }));
      this.playtimeError.set('');
      this.successMessage.set('Play time cleared.');
    } catch {
      this.playtimeError.set('Could not clear play time in this browser. Check available storage.');
    }
  }

  loadGames(): void {
    this.loadingGames.set(true);
    this.gamesError.set('');

    this.gameService.findAll().subscribe({
      next: (games) => {
        this.games.set(games);
        this.loadingGames.set(false);
      },
      error: () => {
        this.gamesError.set('Could not load games. Check that the backend is running.');
        this.loadingGames.set(false);
      },
    });
  }

  loadStudios(): void {
    this.loadingStudios.set(true);
    this.studiosError.set('');

    this.studioService.findAll().subscribe({
      next: (studios) => {
        this.studios.set(studios);
        this.loadingStudios.set(false);
      },
      error: () => {
        this.studiosError.set('Could not load studios for the game form.');
        this.loadingStudios.set(false);
      },
    });
  }

  saveGame(): void {
    if (this.gameForm.invalid) {
      this.gameForm.markAllAsTouched();
      return;
    }

    const { title, releaseYear, studioId } = this.gameForm.getRawValue();
    if (releaseYear === null || studioId === null) {
      return;
    }

    const request: GameRequest = {
      title: title.trim(),
      releaseYear,
      studioId,
    };
    const gameId = this.editingGameId();

    this.saving.set(true);
    this.gamesError.set('');
    this.successMessage.set('');

    const saveRequest = gameId === null
      ? this.gameService.create(request)
      : this.gameService.update(gameId, request);

    saveRequest.subscribe({
      next: (savedGame) => {
        this.games.update((current) => {
          if (gameId === null) {
            return [...current, savedGame];
          }
          return current.map((game) =>
            game.id === savedGame.id ? savedGame : game,
          );
        });
        this.finishEditing();
        this.successMessage.set(gameId === null ? 'Game added to your library.' : 'Game updated.');
        this.saving.set(false);
      },
      error: () => {
        this.gamesError.set('Could not save the game. Check the information and try again.');
        this.saving.set(false);
      },
    });
  }

  editGame(game: Game): void {
    this.editingGameId.set(game.id);
    this.gameForm.setValue({
      title: game.title,
      releaseYear: game.releaseYear,
      studioId: game.studioId,
    });
    this.gamesError.set('');
    this.successMessage.set('');
  }

  cancelEditing(): void {
    this.finishEditing();
    this.gamesError.set('');
    this.successMessage.set('');
  }

  deleteGame(game: Game): void {
    const confirmed = window.confirm(
      `Remove "${game.title}" from your library? This action cannot be undone.`,
    );
    if (!confirmed) {
      return;
    }

    this.deletingId.set(game.id);
    this.gamesError.set('');
    this.successMessage.set('');

    this.gameService.delete(game.id).subscribe({
      next: () => {
        this.games.update((current) =>
          current.filter((item) => item.id !== game.id),
        );
        this.clearPlaytimeAfterGameDeletion(game.id);
        if (this.editingGameId() === game.id) {
          this.finishEditing();
        }
        this.successMessage.set('Game removed from your library.');
        this.deletingId.set(null);
      },
      error: () => {
        this.gamesError.set('Could not delete the game. Please try again.');
        this.deletingId.set(null);
      },
    });
  }

  private finishEditing(): void {
    this.editingGameId.set(null);
    this.gameForm.reset();
  }

  private loadPlaytime(): void {
    try {
      const saved = localStorage.getItem(this.playtimeStorageKey);
      if (saved === null) {
        this.playtimeStorageReady.set(true);
        return;
      }

      const parsed: unknown = JSON.parse(saved);
      if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
        this.playtimeError.set('Saved play time data is invalid. It was left unchanged.');
        return;
      }

      const playtime: Record<number, number> = {};
      for (const [rawGameId, hours] of Object.entries(parsed)) {
        const gameId = Number(rawGameId);
        if (
          !Number.isSafeInteger(gameId) ||
          gameId <= 0 ||
          typeof hours !== 'number' ||
          !Number.isFinite(hours) ||
          hours < 0
        ) {
          this.playtimeError.set('Saved play time data is invalid. It was left unchanged.');
          return;
        }
        playtime[gameId] = hours;
      }

      this.playtimeHours.set(playtime);
      this.playtimeStorageReady.set(true);
    } catch {
      this.playtimeError.set('Could not read saved play time from this browser.');
    }
  }

  private clearPlaytimeAfterGameDeletion(gameId: number): void {
    if (!this.playtimeStorageReady() || !(gameId in this.playtimeHours())) {
      return;
    }

    const updated = { ...this.playtimeHours() };
    delete updated[gameId];

    try {
      localStorage.setItem(this.playtimeStorageKey, JSON.stringify(updated));
      this.playtimeHours.set(updated);
    } catch {
      this.playtimeError.set('The game was deleted, but its saved play time could not be cleared.');
    }
  }
}
