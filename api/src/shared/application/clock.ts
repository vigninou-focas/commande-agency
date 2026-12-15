/**
 * Source de temps injectable : les cas d'usage ne lisent jamais l'horloge
 * directement, ce qui rend leurs tests déterministes.
 */
export abstract class Clock {
  abstract now(): Date;
}
