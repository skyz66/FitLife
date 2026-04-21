import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'titlecase' })
export class TitleCasePipe implements PipeTransform {
  transform(value: string): string {
    if (!value) return '';
    return value.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  }
}

@Pipe({ name: 'minWeight' })
export class MinWeightPipe implements PipeTransform {
  transform(entries: { weight: number }[]): number {
    if (!entries?.length) return 0;
    return Math.min(...entries.map(e => e.weight));
  }
}

@Pipe({ name: 'maxWeight' })
export class MaxWeightPipe implements PipeTransform {
  transform(entries: { weight: number }[]): number {
    if (!entries?.length) return 1;
    return Math.max(...entries.map(e => e.weight));
  }
}

@Pipe({ name: 'mealCount' })
export class MealCountPipe implements PipeTransform {
  transform(meals: any[], category: string): number {
    return meals?.filter(m => m.category === category).length || 0;
  }
}
