import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  BOOKING_READ_THROTTLE,
  BOOKING_WRITE_THROTTLE,
} from '../../../config/throttling.js';
import { ApiErrorResponse } from '../../../shared/presentation/api-error.response.js';
import { BookSlot } from '../../application/use-cases/book-slot.use-case.js';
import { ListCustomerBookings } from '../../application/use-cases/list-customer-bookings.use-case.js';
import { ReadBookingPolicy } from '../../application/use-cases/read-booking-policy.use-case.js';
import type { BookingPolicyView } from '../../application/views/booking-policy.view.js';
import type { BookingView } from '../../application/views/booking.view.js';
import { BookingPolicyResponse } from './dto/booking-policy.response.js';
import { BookingResponse } from './dto/booking.response.js';
import { CreateBookingDto } from './dto/create-booking.dto.js';
import { ListBookingsQueryDto } from './dto/list-bookings.query-dto.js';

/**
 * Les deux routes exposent le nom, l'adresse e-mail et l'heure de rendez-vous
 * d'un client : rien de tout cela n'a à rester dans un cache intermédiaire ni
 * dans celui du navigateur.
 */
@ApiTags('Réservations')
@Controller('bookings')
export class BookingsController {
  constructor(
    private readonly bookSlot: BookSlot,
    private readonly listCustomerBookings: ListCustomerBookings,
    private readonly readBookingPolicy: ReadBookingPolicy,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @Throttle(BOOKING_WRITE_THROTTLE)
  @Header('Cache-Control', 'no-store')
  @ApiOperation({
    summary: 'Réserver un créneau',
    description:
      'La réservation est portée par une contrainte d’unicité en base : deux requêtes simultanées sur le même créneau donnent une création et un conflit, jamais deux créations.\n\nUn même client est par ailleurs limité à deux rendez-vous à venir : la troisième demande est refusée tant qu’il n’en a pas honoré ou annulé un. Les rendez-vous passés ne comptent pas, et la limite est lisible sur `GET /bookings/policy`.',
  })
  @ApiCreatedResponse({ type: BookingResponse })
  @ApiBadRequestResponse({ description: 'Champ manquant ou corps mal formé.', type: ApiErrorResponse })
  @ApiNotFoundResponse({ description: 'Aucun créneau ne porte cet identifiant.', type: ApiErrorResponse })
  @ApiConflictResponse({
    description:
      'Le créneau est déjà réservé (`SLOT_ALREADY_BOOKED`), ou le client a atteint son quota de rendez-vous à venir (`BOOKING_QUOTA_REACHED`).',
    type: ApiErrorResponse,
  })
  @ApiUnprocessableEntityResponse({
    description: 'Une règle du domaine refuse la demande : adresse invalide, nom hors bornes, créneau passé.',
    type: ApiErrorResponse,
  })
  @ApiTooManyRequestsResponse({ description: 'Quota d’écriture dépassé.', type: ApiErrorResponse })
  create(@Body() body: CreateBookingDto): Promise<BookingView> {
    return this.bookSlot.execute(body);
  }

  @Get('policy')
  @Throttle(BOOKING_READ_THROTTLE)
  @ApiOperation({
    summary: 'Lire la limite de rendez-vous à venir',
    description:
      'Permet à une interface d’avertir le client avant l’envoi plutôt que de le laisser se heurter à un refus. La règle reste appliquée par l’API : cette route l’expose, elle ne la délègue pas.',
  })
  @ApiOkResponse({ type: BookingPolicyResponse })
  @ApiTooManyRequestsResponse({ description: 'Quota de lecture dépassé.', type: ApiErrorResponse })
  policy(): BookingPolicyView {
    return this.readBookingPolicy.execute();
  }

  @Get()
  @Throttle(BOOKING_READ_THROTTLE)
  @Header('Cache-Control', 'no-store')
  @ApiOperation({
    summary: 'Lister les réservations d’un client',
    description: 'Les réservations sont triées de la plus proche à la plus lointaine.',
  })
  @ApiOkResponse({ type: [BookingResponse] })
  @ApiBadRequestResponse({ description: 'Paramètre `email` absent ou vide.', type: ApiErrorResponse })
  @ApiUnprocessableEntityResponse({ description: 'Adresse e-mail invalide.', type: ApiErrorResponse })
  @ApiTooManyRequestsResponse({ description: 'Quota de lecture dépassé.', type: ApiErrorResponse })
  list(@Query() query: ListBookingsQueryDto): Promise<BookingView[]> {
    return this.listCustomerBookings.execute(query.email);
  }
}
