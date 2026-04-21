import { Component, AfterViewInit } from '@angular/core';
import * as feather from 'feather-icons';

@Component({
  selector: 'app-nutrition-tips',
  templateUrl: './tips.component.html',
})
export class NutritionTipsComponent implements AfterViewInit {
  ngAfterViewInit(): void { setTimeout(() => feather.replace(), 50); }

  tips = [
    {
      icon: '💧', title: 'Hydratation', color: 'from-blue-400 to-blue-600',
      items: [
        'Boire au moins 2L d\'eau par jour, davantage lors des efforts physiques.',
        'Commencer la journée par un grand verre d\'eau avant le café.',
        'Éviter les boissons sucrées : sodas, jus industriels, boissons énergisantes.',
        'Les thés et infusions comptent dans votre apport hydrique quotidien.',
      ]
    },
    {
      icon: '🥦', title: 'Équilibre alimentaire', color: 'from-green-400 to-green-600',
      items: [
        'Remplissez la moitié de votre assiette de légumes à chaque repas.',
        'Variez les sources de protéines : viandes, poissons, légumineuses, œufs.',
        'Préférez les glucides complexes : riz complet, patate douce, quinoa, avoine.',
        'Intégrez des bonnes graisses : avocat, noix, huile d\'olive, poisson gras.',
      ]
    },
    {
      icon: '⏰', title: 'Timing des repas', color: 'from-amber-400 to-amber-600',
      items: [
        'Mangez à heures régulières pour stabiliser la glycémie.',
        'Ne sautez pas le petit-déjeuner si votre objectif est la prise de masse.',
        'Prenez votre repas post-entraînement dans les 30–60 minutes après l\'effort.',
        'Évitez les repas lourds en soirée : privilégiez les protéines et légumes.',
      ]
    },
    {
      icon: '💪', title: 'Nutrition sportive', color: 'from-purple-400 to-purple-600',
      items: [
        'Consommez 1,6 à 2,2g de protéines par kilo de poids corporel en musculation.',
        'Avant l\'entraînement : glucides complexes pour l\'énergie (1–2h avant).',
        'Après l\'entraînement : protéines + glucides pour la récupération musculaire.',
        'La créatine monohydrate est le complément le mieux documenté pour la performance.',
      ]
    },
    {
      icon: '🧠', title: 'Bonnes pratiques', color: 'from-rose-400 to-rose-600',
      items: [
        'Mangez lentement et mâchez bien : la satiété arrive 20 minutes après le début du repas.',
        'Préparez vos repas à l\'avance (meal prep) pour éviter les écarts.',
        'Lisez les étiquettes : attention aux sucres cachés et additifs.',
        'Autorisez-vous des écarts raisonnables : la flexibilité est clé sur le long terme.',
      ]
    },
    {
      icon: '🎯', title: 'Selon votre objectif', color: 'from-teal-400 to-teal-600',
      items: [
        'Perte de poids : déficit de 300–500 kcal/jour sans descendre sous le métabolisme de base.',
        'Prise de masse : surplus de 200–400 kcal/jour avec entraînement intensif.',
        'Maintien : ajuster les apports selon le niveau d\'activité de la journée.',
        'Dans tous les cas, la régularité prime sur la perfection.',
      ]
    },
  ];
}
