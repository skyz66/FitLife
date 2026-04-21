import { Component, OnInit } from '@angular/core';
import { NutritionPlanService } from '../../../core/services/nutrition-plan.service';

interface NutritionTipCard {
  title: string;
  description: string;
  tips: string[];
  icon: string;
  accentClass: string;
}

@Component({
  selector: 'app-nutrition-tips-page',
  templateUrl: './nutrition-tips.component.html'
})
export class NutritionTipsPageComponent implements OnInit {
  readonly tipCards: NutritionTipCard[] = [
    {
      title: 'Hydration First',
      description: 'Hydration supports energy, digestion, and recovery.',
      icon: 'H2O',
      accentClass: 'from-sky-400 to-cyan-500',
      tips: [
        'Start the day with one large glass of water.',
        'Drink before you feel thirsty during training.',
        'Use low-calorie electrolyte drinks for long workouts.'
      ]
    },
    {
      title: 'Protein Distribution',
      description: 'Spread protein intake across meals to support muscle repair.',
      icon: 'PRO',
      accentClass: 'from-indigo-400 to-violet-500',
      tips: [
        'Include protein at breakfast, lunch, dinner, and snacks.',
        'Target high-quality protein sources first.',
        'Pair protein with vegetables and whole-food carbs.'
      ]
    },
    {
      title: 'Smart Meal Timing',
      description: 'Fuel around your workouts for better performance.',
      icon: 'TIME',
      accentClass: 'from-amber-400 to-orange-500',
      tips: [
        'Eat carbs 1-2 hours before training for energy.',
        'Add protein and carbs post-workout for recovery.',
        'Keep late-night meals lighter but protein-focused.'
      ]
    },
    {
      title: 'Sustainable Habits',
      description: 'Consistency beats perfection in nutrition.',
      icon: 'HABIT',
      accentClass: 'from-emerald-400 to-teal-500',
      tips: [
        'Use the 80/20 approach for flexibility and adherence.',
        'Prep meals ahead to avoid impulsive food choices.',
        'Track trends weekly instead of daily fluctuations.'
      ]
    }
  ];

  constructor(private readonly nutritionPlanService: NutritionPlanService) {}

  ngOnInit(): void {
    this.nutritionPlanService.getNutritionTips().subscribe({
      next: tips => {
        if (!tips.length) {
          return;
        }

        this.tipCards[0] = {
          ...this.tipCards[0],
          tips: [...tips]
        };
      }
    });
  }
}
